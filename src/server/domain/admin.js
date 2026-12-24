import { query, one, tx } from '../db.js';
import { assertCan, ROLES } from '../rbac.js';
import { audit } from '../audit.js';
import { invalid, notFound, policy } from '../errors.js';
import { text, oneOf, percentBp, hoursC, int, uuid, lockVersion, assertUpdated, bool, field } from '../util.js';

// ---------- organisation settings ----------

export async function getSettings(orgId) {
  return one('SELECT * FROM org_settings WHERE org_id = $1', [orgId]);
}

export async function saveSettings(actor, input) {
  assertCan(actor, 'settings.manage');
  const lock = lockVersion(input);
  const taxStatus = oneOf(input, 'tax_status', ['unknown', 'pkp', 'non_pkp'], { label: 'Status pajak' });
  const taxRate = percentBp(input, 'tax_rate', { allowEmpty: true, label: 'Tarif pajak', max: 10000 });
  if (taxStatus === 'pkp' && taxRate === null) throw invalid('Isi tarif pajak untuk status PKP sesuai ketentuan yang berlaku bagi usaha Anda.');
  const values = {
    display_name: text(input, 'display_name', { required: true, max: 120, label: 'Nama tampilan' }),
    legal_name: text(input, 'legal_name', { max: 200, label: 'Nama legal' }) || null,
    legal_address: text(input, 'legal_address', { max: 600, label: 'Alamat' }) || null,
    tax_id: text(input, 'tax_id', { max: 60, label: 'NPWP' }) || null,
    contact_email: text(input, 'contact_email', { max: 200, label: 'Email' }) || null,
    contact_phone: text(input, 'contact_phone', { max: 60, label: 'Telepon' }) || null,
    tax_status: taxStatus,
    tax_label: text(input, 'tax_label', { required: true, max: 30, label: 'Label pajak' }),
    tax_rate_bp: taxStatus === 'pkp' ? taxRate : null,
    quotation_validity_days: int(input, 'quotation_validity_days', { min: 1, max: 365, label: 'Masa berlaku quotation' }),
    acceptance_consent_text: text(input, 'acceptance_consent_text', { required: true, max: 1000, label: 'Teks persetujuan' }),
    payment_instructions: text(input, 'payment_instructions', { max: 1000, label: 'Instruksi pembayaran' }) || null,
  };
  return tx(async t => {
    const [before] = await t.query('SELECT * FROM org_settings WHERE org_id = $1', [actor.orgId]);
    const row = assertUpdated(await t.query(
      `UPDATE org_settings SET display_name=$3, legal_name=$4, legal_address=$5, tax_id=$6, contact_email=$7, contact_phone=$8, tax_status=$9, tax_label=$10,
              tax_rate_bp=$11, quotation_validity_days=$12, acceptance_consent_text=$13, updated_by=$14, payment_instructions=$15, updated_at=now(), version=version+1
        WHERE org_id=$1 AND version=$2 RETURNING *`,
      [actor.orgId, lock, values.display_name, values.legal_name, values.legal_address, values.tax_id, values.contact_email, values.contact_phone,
        values.tax_status, values.tax_label, values.tax_rate_bp, values.quotation_validity_days, values.acceptance_consent_text, actor.userId, values.payment_instructions]));
    await audit(t, actor, 'settings.updated', 'org_settings', actor.orgId, { version: row.version, before, after: row });
    return row;
  });
}

// ---------- commercial policy (margin, discount, payment schedule, terms) ----------

export async function effectivePolicy(orgId) {
  const row = await one(`SELECT * FROM commercial_policies WHERE org_id = $1 AND status IN ('active','draft') ORDER BY (status = 'active') DESC, version DESC LIMIT 1`, [orgId]);
  return row ? { ...row, approved: row.status === 'active' } : null;
}

export async function listPolicies(actor) {
  assertCan(actor, 'policies.read');
  return query(`SELECT p.*, u.name AS approved_by_name FROM commercial_policies p LEFT JOIN users u ON u.id = p.approved_by WHERE p.org_id = $1 ORDER BY p.version DESC`, [actor.orgId]);
}

export async function getPolicy(actor, id) {
  assertCan(actor, 'policies.read');
  const row = await one(`SELECT p.*, u.name AS approved_by_name FROM commercial_policies p LEFT JOIN users u ON u.id = p.approved_by WHERE p.id = $1 AND p.org_id = $2`, [uuid(id), actor.orgId]);
  if (!row) throw notFound();
  return row;
}

export async function createPolicyDraft(actor) {
  assertCan(actor, 'policies.manage');
  return tx(async t => {
    const [open] = await t.query(`SELECT id FROM commercial_policies WHERE org_id = $1 AND status = 'draft' ORDER BY version DESC LIMIT 1`, [actor.orgId]);
    if (open) return open;
    const [row] = await t.query(
      `INSERT INTO commercial_policies (org_id, version, status, target_margin_bp, minimum_margin_bp, discount_rules, payment_templates, warranty_days, enhancement_minimum_hours_c, terms_text, notes, created_by, updated_by)
       SELECT org_id, (SELECT max(version) + 1 FROM commercial_policies WHERE org_id = $1), 'draft', target_margin_bp, minimum_margin_bp, discount_rules, payment_templates, warranty_days, enhancement_minimum_hours_c, terms_text, notes, $2, $2
         FROM commercial_policies WHERE org_id = $1 ORDER BY (status = 'active') DESC, version DESC LIMIT 1 RETURNING id, version`, [actor.orgId, actor.userId]);
    await audit(t, actor, 'policy.draft_created', 'commercial_policy', row.id, { version: row.version });
    return row;
  });
}

export async function savePolicyDraft(actor, id, input) {
  assertCan(actor, 'policies.manage');
  const lock = lockVersion(input);
  const target = percentBp(input, 'target_margin', { label: 'Margin target', max: 9500 });
  const minimum = percentBp(input, 'minimum_margin', { label: 'Margin minimum', max: 9500 });
  if (minimum > target) throw invalid('Margin minimum tidak boleh melebihi margin target.');
  return tx(async t => {
    const [before] = await t.query('SELECT * FROM commercial_policies WHERE id = $1 AND org_id = $2', [uuid(id), actor.orgId]);
    if (!before) throw notFound();
    if (before.status !== 'draft') throw policy('Kebijakan aktif tidak diubah. Buat draft versi baru.');
    const rules = before.discount_rules.map(r => {
      const minBp = percentBp(input, `rule_${r.code}_min`, { label: `Minimum ${r.label}` });
      const maxBp = percentBp(input, `rule_${r.code}_max`, { label: `Maksimum ${r.label}` });
      if (minBp > maxBp) throw invalid(`Rentang diskon ${r.label} tidak valid.`);
      return { ...r, minBp, maxBp, ownerApproval: r.code === 'strategic' ? true : bool(input, `rule_${r.code}_owner`) };
    });
    const templates = before.payment_templates.map(tp => {
      const milestones = tp.milestones.map((m, i) => ({ ...m, percentBp: percentBp(input, `tpl_${tp.code}_${i}`, { label: `${tp.label} termin ${i + 1}` }) }));
      if (milestones.reduce((a, m) => a + m.percentBp, 0) !== 10000) throw invalid(`Termin ${tp.label} harus berjumlah 100%.`);
      return { ...tp, milestones };
    });
    const row = assertUpdated(await t.query(
      `UPDATE commercial_policies SET target_margin_bp=$3, minimum_margin_bp=$4, discount_rules=$5, payment_templates=$6, warranty_days=$7, enhancement_minimum_hours_c=$8,
              terms_text=$9, notes=$10, updated_by=$11, updated_at=now(), lock_version=lock_version+1
        WHERE id=$1 AND lock_version=$2 AND status='draft' RETURNING *`,
      [before.id, lock, target, minimum, JSON.stringify(rules), JSON.stringify(templates),
        int(input, 'warranty_days', { min: 0, max: 3650, label: 'Garansi (hari)' }),
        hoursC(input, 'enhancement_minimum_hours', { label: 'Minimum jam enhancement' }),
        text(input, 'terms_text', { max: 8000, label: 'Syarat' }), text(input, 'notes', { max: 2000, label: 'Catatan' }), actor.userId]));
    await audit(t, actor, 'policy.draft_saved', 'commercial_policy', row.id, { version: row.version, before, after: row });
    return row;
  });
}

export async function activatePolicy(actor, id) {
  assertCan(actor, 'policies.manage');
  return tx(async t => {
    const [p] = await t.query('SELECT * FROM commercial_policies WHERE id = $1 AND org_id = $2 FOR UPDATE', [uuid(id), actor.orgId]);
    if (!p) throw notFound();
    if (p.status !== 'draft') throw policy('Hanya draft yang dapat diaktifkan.');
    await t.query(`UPDATE commercial_policies SET status = 'retired', updated_at = now(), lock_version = lock_version + 1 WHERE org_id = $1 AND status = 'active'`, [actor.orgId]);
    await t.query(`UPDATE commercial_policies SET status = 'active', approved_by = $2, approved_at = now(), effective_at = now(), updated_at = now(), lock_version = lock_version + 1 WHERE id = $1`, [p.id, actor.userId]);
    await audit(t, actor, 'policy.activated', 'commercial_policy', p.id, { version: p.version });
  });
}

// ---------- members ----------

export async function listMembers(actor) {
  assertCan(actor, 'users.manage');
  const members = await query(
    `SELECT m.id, m.role, m.can_view_costs, m.archived_at, m.created_at, u.id AS user_id, u.email, u.name, u.totp_enabled, u.last_login_at, u.status,
            (SELECT count(*)::int FROM sessions s WHERE s.user_id = u.id AND s.revoked_at IS NULL AND s.expires_at > now() AND NOT s.mfa_pending) AS active_sessions
       FROM memberships m JOIN users u ON u.id = m.user_id WHERE m.org_id = $1 ORDER BY m.archived_at NULLS FIRST, u.name`, [actor.orgId]);
  const invites = await query(
    `SELECT id, email, role, expires_at, created_at FROM invites WHERE org_id = $1 AND used_at IS NULL AND revoked_at IS NULL AND expires_at > now() ORDER BY created_at DESC`, [actor.orgId]);
  return { members, invites };
}

async function assertAnotherOwner(t, orgId, membershipId) {
  const [{ n }] = await t.query(`SELECT count(*)::int AS n FROM memberships WHERE org_id = $1 AND role = 'owner' AND archived_at IS NULL AND id <> $2`, [orgId, membershipId]);
  if (!n) throw policy('Organisasi harus tetap memiliki minimal satu owner aktif.');
}

export async function updateMember(actor, membershipId, input) {
  assertCan(actor, 'users.manage');
  const role = oneOf(input, 'role', ROLES, { label: 'Peran' });
  const canViewCosts = role === 'commercial' && bool(input, 'can_view_costs');
  return tx(async t => {
    const [m] = await t.query('SELECT * FROM memberships WHERE id = $1 AND org_id = $2 FOR UPDATE', [uuid(membershipId), actor.orgId]);
    if (!m || m.archived_at) throw notFound();
    if (m.role === 'owner' && role !== 'owner') await assertAnotherOwner(t, actor.orgId, m.id);
    await t.query('UPDATE memberships SET role = $2, can_view_costs = $3, updated_by = $4, updated_at = now() WHERE id = $1', [m.id, role, canViewCosts, actor.userId]);
    // Role change takes effect immediately: active sessions resolve permissions per request.
    await audit(t, actor, 'user.role_changed', 'membership', m.id, { before: { role: m.role, can_view_costs: m.can_view_costs }, after: { role, can_view_costs: canViewCosts } });
  });
}

export async function deactivateMember(actor, membershipId) {
  assertCan(actor, 'users.manage');
  return tx(async t => {
    const [m] = await t.query('SELECT * FROM memberships WHERE id = $1 AND org_id = $2 FOR UPDATE', [uuid(membershipId), actor.orgId]);
    if (!m || m.archived_at) throw notFound();
    if (m.role === 'owner') await assertAnotherOwner(t, actor.orgId, m.id);
    await t.query('UPDATE memberships SET archived_at = now(), updated_by = $2, updated_at = now() WHERE id = $1', [m.id, actor.userId]);
    await t.query('UPDATE sessions SET revoked_at = now() WHERE user_id = $1 AND org_id = $2 AND revoked_at IS NULL', [m.user_id, actor.orgId]);
    await audit(t, actor, 'user.deactivated', 'membership', m.id, { before: { role: m.role } });
  });
}

// ---------- audit log ----------

export async function listAudit(actor, input = {}) {
  assertCan(actor, 'audit.read');
  const page = Math.max(1, Number(field(input, 'page')) || 1);
  const entity = field(input, 'entity');
  const rows = await query(
    `SELECT a.id, a.action, a.entity_type, a.entity_id, a.entity_version, a.before, a.after, a.ip, a.created_at, u.name AS actor_name, u.email AS actor_email
       FROM audit_events a LEFT JOIN users u ON u.id = a.actor_id
      WHERE (a.org_id = $1 OR a.org_id IS NULL) AND ($2 = '' OR a.entity_type = $2)
      ORDER BY a.id DESC LIMIT 51 OFFSET $3`, [actor.orgId, entity, (page - 1) * 50]);
  return { rows: rows.slice(0, 50), page, hasNext: rows.length > 50 };
}
