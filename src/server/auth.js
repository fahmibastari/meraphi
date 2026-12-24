import { query, one, tx } from './db.js';
import { hashPassword, verifyPassword, validatePassword, randomToken, sha256, newTotpSecret, verifyTotp } from './crypto.js';
import { permissionsFor, assertCan, ROLES } from './rbac.js';
import { audit } from './audit.js';
import { DomainError, invalid, forbidden, notFound, unauthenticated, policy } from './errors.js';
import { ORG_SLUG } from './seed.js';

export const SESSION_HOURS = 12;
const MFA_PENDING_MINUTES = 10;
const INVITE_HOURS = 72;
const WINDOW_MINUTES = 15;
const MAX_FAILURES_PER_ACCOUNT = 5;
const MAX_FAILURES_PER_IP = 30;

const tooMany = () => new DomainError(429, 'rate_limited', 'Terlalu banyak percobaan. Tunggu 15 menit lalu coba lagi.');
const genericLoginError = () => new DomainError(401, 'invalid_credentials', 'Email atau password tidak cocok.');

export async function orgId() {
  const row = await one('SELECT id FROM organizations WHERE slug = $1', [ORG_SLUG]);
  if (!row) throw new Error('Organisation is not seeded');
  return row.id;
}

async function assertNotRateLimited(keys) {
  for (const [key, max] of keys) {
    const row = await one(
      `SELECT count(*)::int AS n FROM login_attempts WHERE key = $1 AND success = false AND created_at > now() - ($2 || ' minutes')::interval`,
      [key, String(WINDOW_MINUTES)]);
    if (row.n >= max) throw tooMany();
  }
}
async function recordAttempt(keys, success) {
  for (const [key] of keys) await query('INSERT INTO login_attempts (key, success) VALUES ($1, $2)', [key, success]);
}

async function createSession(t, { userId, orgId: org, ip, userAgent, mfaPending }) {
  const token = randomToken(32);
  const expires = mfaPending ? `${MFA_PENDING_MINUTES} minutes` : `${SESSION_HOURS} hours`;
  await t.query(
    `INSERT INTO sessions (user_id, org_id, token_hash, mfa_pending, ip, user_agent, expires_at) VALUES ($1,$2,$3,$4,$5,$6, now() + $7::interval)`,
    [userId, org, sha256(token), mfaPending, ip ?? null, (userAgent ?? '').slice(0, 300), expires]);
  return token;
}

/** Password step. Returns { token, mfaRequired }. Never reveals whether the email exists. */
export async function authenticate({ email, password, ip, userAgent }) {
  const normalized = String(email ?? '').trim().toLowerCase();
  if (!normalized || !password) throw invalid('Email dan password wajib diisi.');
  const keys = [['email:' + normalized, MAX_FAILURES_PER_ACCOUNT], ['ip:' + (ip || 'unknown'), MAX_FAILURES_PER_IP]];
  await assertNotRateLimited(keys);
  const org = await orgId();
  const user = await one(
    `SELECT u.id, u.password_hash, u.totp_enabled, u.status, m.role, m.archived_at
       FROM users u LEFT JOIN memberships m ON m.user_id = u.id AND m.org_id = $2
      WHERE u.email = $1`, [normalized, org]);
  const ok = await verifyPassword(password, user?.password_hash ?? null);
  if (!ok || !user || user.status !== 'active' || !user.role || user.archived_at) {
    await recordAttempt(keys, false);
    throw genericLoginError();
  }
  await recordAttempt(keys, true);
  return tx(async t => {
    const token = await createSession(t, { userId: user.id, orgId: org, ip, userAgent, mfaPending: user.totp_enabled });
    if (!user.totp_enabled) await t.query('UPDATE users SET last_login_at = now() WHERE id = $1', [user.id]);
    await audit(t, { orgId: org, userId: user.id, ip }, user.totp_enabled ? 'auth.password_ok_mfa_pending' : 'auth.login', 'user', user.id);
    return { token, mfaRequired: user.totp_enabled };
  });
}

/** Second step for accounts with TOTP. Upgrades the pending session. */
export async function completeMfa({ token, code, ip }) {
  const session = await one(
    `SELECT s.id, s.user_id, s.org_id, u.totp_secret, u.totp_last_step FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = $1 AND s.mfa_pending AND s.revoked_at IS NULL AND s.expires_at > now()`, [sha256(String(token ?? ''))]);
  if (!session) throw unauthenticated('Sesi verifikasi telah berakhir. Login ulang.');
  const keys = [['mfa:' + session.user_id, MAX_FAILURES_PER_ACCOUNT], ['ip:' + (ip || 'unknown'), MAX_FAILURES_PER_IP]];
  await assertNotRateLimited(keys);
  const step = verifyTotp(session.totp_secret, code, { lastStep: session.totp_last_step });
  if (step === null) { await recordAttempt(keys, false); throw new DomainError(401, 'invalid_mfa', 'Kode verifikasi tidak valid.'); }
  await recordAttempt(keys, true);
  return tx(async t => {
    // Rotate the token on privilege change: revoke the pending session, issue a full one.
    await t.query('UPDATE sessions SET revoked_at = now() WHERE id = $1', [session.id]);
    await t.query('UPDATE users SET totp_last_step = $2, last_login_at = now() WHERE id = $1', [session.user_id, step]);
    const full = await createSession(t, { userId: session.user_id, orgId: session.org_id, ip, mfaPending: false });
    await audit(t, { orgId: session.org_id, userId: session.user_id, ip }, 'auth.login', 'user', session.user_id);
    return { token: full };
  });
}

/** Resolve a session token into an actor, or null. */
export async function resolveSession(token, { allowMfaPending = false, ip = null } = {}) {
  if (!token) return null;
  const row = await one(
    `SELECT s.id AS session_id, s.mfa_pending, s.expires_at, u.id AS user_id, u.email, u.name, u.totp_enabled, m.org_id, m.role, m.can_view_costs
       FROM sessions s
       JOIN users u ON u.id = s.user_id AND u.status = 'active'
       JOIN memberships m ON m.user_id = u.id AND m.org_id = s.org_id AND m.archived_at IS NULL
      WHERE s.token_hash = $1 AND s.revoked_at IS NULL AND s.expires_at > now()`, [sha256(String(token))]);
  if (!row) return null;
  if (row.mfa_pending && !allowMfaPending) return null;
  await query('UPDATE sessions SET last_seen_at = now() WHERE id = $1 AND last_seen_at < now() - interval \'5 minutes\'', [row.session_id]);
  return actorFrom(row, ip);
}

export function actorFrom(row, ip = null) {
  return {
    userId: row.user_id, orgId: row.org_id, role: row.role, email: row.email, name: row.name,
    canViewCosts: row.can_view_costs, totpEnabled: row.totp_enabled, sessionId: row.session_id, mfaPending: row.mfa_pending ?? false,
    permissions: permissionsFor(row.role, { canViewCosts: row.can_view_costs }), ip,
  };
}

export async function logout(token) {
  if (!token) return;
  await query('UPDATE sessions SET revoked_at = now() WHERE token_hash = $1 AND revoked_at IS NULL', [sha256(String(token))]);
}

export async function listSessions(actor, userId = actor.userId) {
  if (userId !== actor.userId) assertCan(actor, 'users.manage');
  return query(
    `SELECT id, ip, user_agent, created_at, last_seen_at, expires_at FROM sessions
      WHERE user_id = $1 AND org_id = $2 AND revoked_at IS NULL AND expires_at > now() AND NOT mfa_pending ORDER BY last_seen_at DESC`, [userId, actor.orgId]);
}

export async function revokeSession(actor, sessionId) {
  return tx(async t => {
    const [s] = await t.query('SELECT id, user_id FROM sessions WHERE id = $1 AND org_id = $2', [sessionId, actor.orgId]);
    if (!s) throw notFound();
    if (s.user_id !== actor.userId) assertCan(actor, 'users.manage');
    await t.query('UPDATE sessions SET revoked_at = now() WHERE id = $1 AND revoked_at IS NULL', [sessionId]);
    await audit(t, actor, 'auth.session_revoked', 'session', sessionId, { after: { user_id: s.user_id } });
  });
}

export async function revokeAllSessions(actor, userId, { exceptCurrent = false } = {}) {
  if (userId !== actor.userId) assertCan(actor, 'users.manage');
  return tx(async t => {
    await t.query(`UPDATE sessions SET revoked_at = now() WHERE user_id = $1 AND org_id = $2 AND revoked_at IS NULL AND ($3::uuid IS NULL OR id <> $3)`,
      [userId, actor.orgId, exceptCurrent ? actor.sessionId : null]);
    await audit(t, actor, 'auth.sessions_revoked_all', 'user', userId);
  });
}

// ---------- invites (invite-only; there is no public signup) ----------

export async function createInvite(actor, { email, role }) {
  assertCan(actor, 'users.manage');
  const normalized = String(email ?? '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) throw invalid('Email tidak valid.');
  if (!ROLES.includes(role)) throw invalid('Peran tidak dikenal.');
  const token = randomToken(32);
  return tx(async t => {
    const [existing] = await t.query(
      `SELECT 1 FROM users u JOIN memberships m ON m.user_id = u.id AND m.org_id = $2 AND m.archived_at IS NULL WHERE u.email = $1`, [normalized, actor.orgId]);
    if (existing) throw policy('Email ini sudah menjadi anggota aktif.');
    await t.query(`UPDATE invites SET revoked_at = now() WHERE org_id = $1 AND email = $2 AND used_at IS NULL AND revoked_at IS NULL`, [actor.orgId, normalized]);
    const [inv] = await t.query(
      `INSERT INTO invites (org_id, email, role, token_hash, expires_at, created_by) VALUES ($1,$2,$3,$4, now() + $5::interval, $6) RETURNING id, expires_at`,
      [actor.orgId, normalized, role, sha256(token), `${INVITE_HOURS} hours`, actor.userId]);
    await audit(t, actor, 'user.invited', 'invite', inv.id, { after: { email: normalized, role } });
    return { token, id: inv.id, expiresAt: inv.expires_at };
  });
}

export async function revokeInvite(actor, inviteId) {
  assertCan(actor, 'users.manage');
  return tx(async t => {
    const rows = await t.query(`UPDATE invites SET revoked_at = now() WHERE id = $1 AND org_id = $2 AND used_at IS NULL AND revoked_at IS NULL RETURNING id`, [inviteId, actor.orgId]);
    if (!rows.length) throw notFound();
    await audit(t, actor, 'user.invite_revoked', 'invite', inviteId);
  });
}

export async function inspectInvite(token) {
  return one(`SELECT id, email, role, expires_at FROM invites WHERE token_hash = $1 AND used_at IS NULL AND revoked_at IS NULL AND expires_at > now()`, [sha256(String(token ?? ''))]);
}

export async function acceptInvite({ token, name, password, ip, userAgent }) {
  const keys = [['invite-ip:' + (ip || 'unknown'), MAX_FAILURES_PER_IP]];
  await assertNotRateLimited(keys);
  const cleanName = String(name ?? '').trim();
  if (cleanName.length < 2 || cleanName.length > 120) throw invalid('Nama wajib diisi (2–120 karakter).');
  const pwError = validatePassword(password);
  if (pwError) throw invalid(pwError);
  const hash = await hashPassword(password);
  const result = await tx(async t => {
    const [inv] = await t.query(
      `SELECT id, org_id, email, role FROM invites WHERE token_hash = $1 AND used_at IS NULL AND revoked_at IS NULL AND expires_at > now() FOR UPDATE`,
      [sha256(String(token ?? ''))]);
    if (!inv) return null;
    await t.query('UPDATE invites SET used_at = now() WHERE id = $1', [inv.id]);
    let [user] = await t.query('SELECT id, status FROM users WHERE email = $1', [inv.email]);
    if (user) {
      await t.query(`UPDATE users SET name = $2, password_hash = $3, status = 'active', updated_at = now() WHERE id = $1`, [user.id, cleanName, hash]);
    } else {
      [user] = await t.query('INSERT INTO users (email, name, password_hash) VALUES ($1,$2,$3) RETURNING id', [inv.email, cleanName, hash]);
    }
    await t.query(
      `INSERT INTO memberships (org_id, user_id, role, created_by) VALUES ($1,$2,$3,$2)
       ON CONFLICT (org_id, user_id) DO UPDATE SET role = EXCLUDED.role, archived_at = NULL, updated_at = now()`,
      [inv.org_id, user.id, inv.role]);
    await audit(t, { orgId: inv.org_id, userId: user.id, ip }, 'user.invite_accepted', 'user', user.id, { after: { email: inv.email, role: inv.role } });
    const sessionToken = await createSession(t, { userId: user.id, orgId: inv.org_id, ip, userAgent, mfaPending: false });
    return { token: sessionToken };
  });
  if (!result) { await recordAttempt(keys, false); throw new DomainError(404, 'invite_invalid', 'Undangan tidak valid, sudah dipakai atau kedaluwarsa.'); }
  return result;
}

/**
 * Owner bootstrap: only possible while the organisation has no active owner.
 * Returns a one-time invite token (printed by the CLI; never stored in plain text).
 */
export async function bootstrapOwnerInvite(email) {
  const normalized = String(email ?? '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) throw invalid('Email tidak valid.');
  const org = await orgId();
  const token = randomToken(32);
  await tx(async t => {
    const [owner] = await t.query(`SELECT 1 FROM memberships WHERE org_id = $1 AND role = 'owner' AND archived_at IS NULL`, [org]);
    if (owner) throw forbidden('Organisasi sudah memiliki owner aktif. Gunakan undangan dari portal.');
    await t.query(`UPDATE invites SET revoked_at = now() WHERE org_id = $1 AND role = 'owner' AND used_at IS NULL AND revoked_at IS NULL`, [org]);
    await t.query(`INSERT INTO invites (org_id, email, role, token_hash, expires_at) VALUES ($1,$2,'owner',$3, now() + interval '24 hours')`, [org, normalized, sha256(token)]);
    await audit(t, { orgId: org }, 'user.owner_bootstrap_invite', 'invite', null, { after: { email: normalized } });
  });
  return token;
}

// ---------- account security ----------

export async function startMfaEnrollment(actor) {
  const secret = newTotpSecret();
  await query('UPDATE users SET totp_secret = $2, totp_enabled = false, totp_last_step = NULL, updated_at = now() WHERE id = $1 AND totp_enabled = false', [actor.userId, secret]);
  const row = await one('SELECT totp_secret, totp_enabled FROM users WHERE id = $1', [actor.userId]);
  if (row.totp_enabled) throw policy('MFA sudah aktif.');
  return { secret: row.totp_secret, uri: `otpauth://totp/Meraphi:${encodeURIComponent(actor.email)}?secret=${row.totp_secret}&issuer=Meraphi&digits=6&period=30` };
}

export async function confirmMfaEnrollment(actor, code) {
  const row = await one('SELECT totp_secret, totp_enabled FROM users WHERE id = $1', [actor.userId]);
  if (!row?.totp_secret || row.totp_enabled) throw policy('Mulai pendaftaran MFA terlebih dahulu.');
  const step = verifyTotp(row.totp_secret, code);
  if (step === null) throw invalid('Kode tidak cocok. Periksa jam perangkat lalu coba lagi.');
  await tx(async t => {
    await t.query('UPDATE users SET totp_enabled = true, totp_last_step = $2, updated_at = now() WHERE id = $1', [actor.userId, step]);
    await audit(t, actor, 'auth.mfa_enabled', 'user', actor.userId);
  });
}

export async function disableMfa(actor, password) {
  const row = await one('SELECT password_hash FROM users WHERE id = $1', [actor.userId]);
  if (!(await verifyPassword(password, row.password_hash))) throw invalid('Password tidak cocok.');
  await tx(async t => {
    await t.query('UPDATE users SET totp_enabled = false, totp_secret = NULL, totp_last_step = NULL, updated_at = now() WHERE id = $1', [actor.userId]);
    await audit(t, actor, 'auth.mfa_disabled', 'user', actor.userId);
  });
}

export async function changePassword(actor, { current, next }) {
  const row = await one('SELECT password_hash FROM users WHERE id = $1', [actor.userId]);
  if (!(await verifyPassword(current, row.password_hash))) throw invalid('Password saat ini tidak cocok.');
  const pwError = validatePassword(next);
  if (pwError) throw invalid(pwError);
  const hash = await hashPassword(next);
  await tx(async t => {
    await t.query('UPDATE users SET password_hash = $2, updated_at = now() WHERE id = $1', [actor.userId, hash]);
    await t.query('UPDATE sessions SET revoked_at = now() WHERE user_id = $1 AND id <> $2 AND revoked_at IS NULL', [actor.userId, actor.sessionId]);
    await audit(t, actor, 'auth.password_changed', 'user', actor.userId);
  });
}
