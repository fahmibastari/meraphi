import { query, one, tx } from '../db.js';
import { assertCan } from '../rbac.js';
import { audit } from '../audit.js';
import { sha256 } from '../crypto.js';
import { orgId } from '../auth.js';
import { DomainError, invalid, notFound } from '../errors.js';
import { text, field, oneOf, uuid, UUID_RE, lockVersion, assertUpdated } from '../util.js';
import { copy } from '../../lib/content.js';

export const ENQUIRY_STATUSES = ['new', 'replied', 'qualified', 'closed'];
const PER_VISITOR = 5, PER_HOUR = 60; // messages per 15 minutes from one address, and per hour from everyone
const EMAIL_RE = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/;
/** The table arrives with migration 005. Until it is applied the site falls back to an email draft. */
const missing = e => e?.code === '42P01';

/** Public contact form. Returns { created } (false for a repeated send of the same message or a bot). */
export async function receiveEnquiry(input, { ip } = {}) {
  if (field(input, 'website')) return { created: false }; // hidden field: only bots fill it in
  const requestId = field(input, 'requestId');
  if (!UUID_RE.test(requestId)) throw invalid('Permintaan tidak valid.');
  const email = text(input, 'email', { required: true, max: 200, label: 'Email' });
  if (!EMAIL_RE.test(email)) throw invalid('Email tidak valid.');
  const area = Number(field(input, 'area') || NaN);
  if (!Number.isInteger(area) || !copy.id.formOptions[area]) throw invalid('Bidang tidak valid.');
  const v = {
    locale: oneOf(input, 'locale', ['en', 'id'], { label: 'Bahasa' }),
    name: text(input, 'name', { required: true, max: 100, label: 'Nama' }),
    business: text(input, 'business', { max: 150, label: 'Usaha' }) || null,
    area: copy.id.formOptions[area],
    details: text(input, 'details', { required: true, max: 1800, label: 'Ringkasan' }),
    budget: text(input, 'budget', { max: 100, label: 'Anggaran' }) || null,
  };
  const org = await orgId();
  // The address itself is not stored, only a code used for counting; codes older than a day are removed here.
  const key = 'enquiry:' + sha256(org + '|' + (ip || 'unknown'));
  await query(`DELETE FROM login_attempts WHERE key LIKE 'enquiry:%' AND created_at < now() - interval '1 day'`);
  const seen = await one(`SELECT count(*)::int AS n FROM login_attempts WHERE key = $1 AND created_at > now() - interval '15 minutes'`, [key]);
  const all = await one(`SELECT count(*)::int AS n FROM enquiries WHERE org_id = $1 AND created_at > now() - interval '1 hour'`, [org]);
  if (seen.n >= PER_VISITOR || all.n >= PER_HOUR) throw new DomainError(429, 'rate_limited', 'Terlalu banyak pesan. Coba lagi nanti.');
  return tx(async t => {
    const [row] = await t.query(
      `INSERT INTO enquiries (org_id, request_id, locale, name, email, business, area, details, budget)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT (request_id) DO NOTHING RETURNING id`,
      [org, requestId, v.locale, v.name, email, v.business, v.area, v.details, v.budget]);
    if (!row) return { created: false };
    await t.query('INSERT INTO login_attempts (key, success) VALUES ($1, true)', [key]);
    // The audit log keeps no visitor data, so deleting an enquiry removes it completely.
    await audit(t, { orgId: org }, 'enquiry.received', 'enquiry', row.id, { after: { area: v.area, locale: v.locale } });
    return { created: true, area: v.area };
  });
}

/** Rows, or null while the migration has not been applied. */
export async function listEnquiries(actor, input = {}) {
  assertCan(actor, 'enquiries.read');
  const status = ENQUIRY_STATUSES.includes(field(input, 'status')) ? field(input, 'status') : '';
  try {
    return await query(
      `SELECT id, name, business, email, area, locale, status, created_at FROM enquiries
        WHERE org_id = $1 AND ($2 = '' OR status = $2) ORDER BY created_at DESC LIMIT 300`, [actor.orgId, status]);
  } catch (e) { if (missing(e)) return null; throw e; }
}
export async function countNewEnquiries(actor) {
  assertCan(actor, 'enquiries.read');
  try { return (await one(`SELECT count(*)::int AS n FROM enquiries WHERE org_id = $1 AND status = 'new'`, [actor.orgId])).n; }
  catch (e) { if (missing(e)) return null; throw e; }
}
export async function getEnquiry(actor, id) {
  assertCan(actor, 'enquiries.read');
  const row = await one(
    `SELECT e.*, c.name AS client_name FROM enquiries e LEFT JOIN clients c ON c.id = e.client_id WHERE e.id = $1 AND e.org_id = $2`, [uuid(id), actor.orgId]);
  if (!row) throw notFound();
  return row;
}

export async function updateEnquiry(actor, id, input) {
  assertCan(actor, 'enquiries.edit');
  const status = oneOf(input, 'status', ENQUIRY_STATUSES, { label: 'Status' });
  const notes = text(input, 'notes', { max: 4000, label: 'Catatan' }) || null;
  const lock = lockVersion(input);
  return tx(async t => {
    const [before] = await t.query('SELECT id, status FROM enquiries WHERE id = $1 AND org_id = $2', [uuid(id), actor.orgId]);
    if (!before) throw notFound();
    const row = assertUpdated(await t.query(
      `UPDATE enquiries SET status=$3, notes=$4, updated_by=$5, updated_at=now(), lock_version=lock_version+1 WHERE id=$1 AND lock_version=$2 RETURNING id, status, lock_version`,
      [before.id, lock, status, notes, actor.userId]));
    await audit(t, actor, 'enquiry.updated', 'enquiry', row.id, { version: row.lock_version, before: { status: before.status }, after: { status } });
    return row;
  });
}

/** Turn an enquiry into a client with one contact. Works once; the enquiry then links to the client. */
export async function enquiryToClient(actor, id) {
  assertCan(actor, 'enquiries.edit');
  assertCan(actor, 'clients.edit');
  return tx(async t => {
    const [e] = await t.query('SELECT * FROM enquiries WHERE id = $1 AND org_id = $2 FOR UPDATE', [uuid(id), actor.orgId]);
    if (!e) throw notFound();
    if (e.client_id) return { id: e.client_id };
    const name = e.business || e.name;
    const [client] = await t.query('INSERT INTO clients (org_id, name, created_by, updated_by) VALUES ($1,$2,$3,$3) RETURNING id', [actor.orgId, name, actor.userId]);
    await t.query('INSERT INTO client_contacts (client_id, name, email) VALUES ($1,$2,$3)', [client.id, e.name, e.email]);
    await t.query(`UPDATE enquiries SET client_id=$2, status='qualified', updated_by=$3, updated_at=now(), lock_version=lock_version+1 WHERE id=$1`, [e.id, client.id, actor.userId]);
    await audit(t, actor, 'client.created', 'client', client.id, { after: { name, from_enquiry: e.id } });
    return client;
  });
}

/** Permanent, for spam and for people who ask for their message to be removed. */
export async function deleteEnquiry(actor, id) {
  assertCan(actor, 'enquiries.edit');
  return tx(async t => {
    const [row] = await t.query('DELETE FROM enquiries WHERE id = $1 AND org_id = $2 RETURNING id', [uuid(id), actor.orgId]);
    if (!row) throw notFound();
    await audit(t, actor, 'enquiry.deleted', 'enquiry', row.id);
    return row;
  });
}
