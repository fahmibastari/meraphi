import { query, tx } from '../db.js';
import { assertCan, can, canAny } from '../rbac.js';
import { audit } from '../audit.js';
import { forbidden, notFound, policy } from '../errors.js';
import { text, date, uuid, optionalUuid, field, lockVersion, assertUpdated, nextNumber, addDays, todayJakarta } from '../util.js';

// Proposal = solution document, not an invoice. Content is plain text (rendered escaped by React);
// no HTML is stored, so there is nothing to sanitise and no stored-XSS path.
export const PROPOSAL_SECTIONS = [
  ['client_background', 'Latar belakang client'],
  ['problem', 'Masalah'],
  ['objectives', 'Tujuan'],
  ['solution', 'Solusi'],
  ['scope_in', 'Dalam scope'],
  ['scope_out', 'Di luar scope'],
  ['deliverables', 'Deliverables'],
  ['architecture', 'Ringkasan arsitektur (non-sensitif)'],
  ['timeline', 'Timeline & milestone'],
  ['responsibilities', 'Tanggung jawab para pihak'],
  ['acceptance', 'Kriteria acceptance'],
  ['assumptions', 'Asumsi'],
  ['pricing_options', 'Opsi harga (opsional)'],
  ['warranty', 'Garansi'],
  ['maintenance', 'Maintenance'],
  ['ip', 'Hak kekayaan intelektual & source code'],
  ['validity', 'Masa berlaku'],
  ['next_steps', 'Langkah berikutnya'],
];
const LIMITED_VISIBLE = ['approved', 'shared', 'accepted', 'rejected', 'expired', 'superseded'];

function readAccess(actor) {
  if (can(actor, 'docs.read')) return 'full';
  if (can(actor, 'docs.read.limited')) return 'limited';
  throw forbidden();
}

export async function listProposals(actor) {
  const access = readAccess(actor);
  return query(
    `SELECT p.id, p.number, p.version, p.title, p.status, p.updated_at, p.valid_until, c.name AS client_name
       FROM proposals p JOIN clients c ON c.id = p.client_id
      WHERE p.org_id = $1 AND p.archived_at IS NULL AND ($2 = 'full' OR p.status = ANY($3::text[]))
      ORDER BY p.number DESC LIMIT 300`, [actor.orgId, access, LIMITED_VISIBLE]);
}

async function load(q, actor, id, { lock = false } = {}) {
  const [p] = await q(
    `SELECT p.*, c.name AS client_name, c.legal_name AS client_legal_name, c.address AS client_address, ap.name AS approved_by_name,
            e.number AS estimate_number, e.revision AS estimate_revision
       FROM proposals p JOIN clients c ON c.id = p.client_id LEFT JOIN users ap ON ap.id = p.approved_by LEFT JOIN estimates e ON e.id = p.estimate_id
      WHERE p.id = $1 AND p.org_id = $2 ${lock ? 'FOR UPDATE OF p' : ''}`, [uuid(id), actor.orgId]);
  if (!p) throw notFound();
  return p;
}

export async function getProposal(actor, id) {
  const access = readAccess(actor);
  const p = await load(query, actor, id);
  if (access === 'limited' && !LIMITED_VISIBLE.includes(p.status)) throw notFound();
  const versions = await query(`SELECT v.id, v.version, v.status, v.created_at, u.name AS created_by_name FROM proposal_versions v LEFT JOIN users u ON u.id = v.created_by WHERE v.proposal_id = $1 ORDER BY v.created_at DESC`, [p.id]);
  return { proposal: p, versions, access };
}

export async function createProposal(actor, input) {
  assertCan(actor, 'docs.draft');
  const clientId = uuid(field(input, 'client_id'), 'Client');
  const estimateId = optionalUuid(field(input, 'estimate_id'));
  const title = text(input, 'title', { required: true, max: 200, label: 'Judul' });
  return tx(async t => {
    const [c] = await t.query('SELECT id FROM clients WHERE id = $1 AND org_id = $2 AND archived_at IS NULL', [clientId, actor.orgId]);
    if (!c) throw notFound('Client tidak ditemukan.');
    let sections = Object.fromEntries(PROPOSAL_SECTIONS.map(([k]) => [k, '']));
    if (estimateId) {
      const [e] = await t.query('SELECT id, scope_summary, assumptions, exclusions FROM estimates WHERE id = $1 AND org_id = $2 AND client_id = $3', [estimateId, actor.orgId, c.id]);
      if (!e) throw notFound('Estimate tidak ditemukan untuk client ini.');
      // Only scope text is carried over; internal costing never enters the proposal.
      sections = { ...sections, scope_in: e.scope_summary, assumptions: e.assumptions, scope_out: e.exclusions };
    }
    const [pol] = await t.query(`SELECT warranty_days FROM commercial_policies WHERE org_id = $1 AND status IN ('active','draft') ORDER BY (status='active') DESC, version DESC LIMIT 1`, [actor.orgId]);
    if (pol) sections.warranty = `Garansi bug ${pol.warranty_days} hari setelah acceptance untuk defect terhadap scope yang disepakati. Tidak mencakup feature request atau perubahan pihak ketiga.`;
    const number = await nextNumber(t, actor.orgId, 'P');
    const [row] = await t.query(
      `INSERT INTO proposals (org_id, number, client_id, estimate_id, title, status, sections, valid_until, created_by, updated_by) VALUES ($1,$2,$3,$4,$5,'draft',$6,$7,$8,$8) RETURNING id`,
      [actor.orgId, number, c.id, estimateId, title, JSON.stringify(sections), addDays(todayJakarta(), 14), actor.userId]);
    await audit(t, actor, 'proposal.created', 'proposal', row.id, { version: 1, after: { number, title } });
    return row;
  });
}

export async function saveProposal(actor, id, input) {
  assertCan(actor, 'docs.draft');
  const lock = lockVersion(input);
  const title = text(input, 'title', { required: true, max: 200, label: 'Judul' });
  const validUntil = date(input, 'valid_until', { label: 'Berlaku sampai' });
  const sections = Object.fromEntries(PROPOSAL_SECTIONS.map(([k, label]) => [k, text(input, 's_' + k, { max: 12000, label })]));
  return tx(async t => {
    const before = await load(t.query, actor, id);
    if (before.status !== 'draft') throw policy('Proposal hanya dapat diubah saat draft. Gunakan revisi.');
    const row = assertUpdated(await t.query(
      `UPDATE proposals SET title=$3, sections=$4, valid_until=$5, updated_by=$6, updated_at=now(), lock_version=lock_version+1 WHERE id=$1 AND lock_version=$2 AND status='draft' RETURNING id, version`,
      [before.id, lock, title, JSON.stringify(sections), validUntil, actor.userId]));
    await audit(t, actor, 'proposal.saved', 'proposal', row.id, { version: row.version });
    return row;
  });
}

async function snapshot(t, actor, p, status) {
  await t.query(
    `INSERT INTO proposal_versions (proposal_id, version, status, title, sections, client_snapshot, created_by) VALUES ($1,$2,$3,$4,$5,$6,$7)
     ON CONFLICT (proposal_id, version, status) DO NOTHING`,
    [p.id, p.version, status, p.title, JSON.stringify(p.sections), JSON.stringify({ name: p.client_name, legal_name: p.client_legal_name, address: p.client_address }), actor.userId]);
}

async function move(actor, id, from, to, action, { snap = false, extra = '' } = {}) {
  return tx(async t => {
    const p = await load(t.query, actor, id, { lock: true });
    if (!from.includes(p.status)) throw policy(`Proposal berstatus ${p.status}; tindakan ini tidak tersedia.`);
    if (to === 'review' && !p.sections.solution?.trim()) throw policy('Isi bagian Solusi sebelum mengajukan review.');
    await t.query(`UPDATE proposals SET status = $2, updated_at = now(), lock_version = lock_version + 1 ${extra} WHERE id = $1`, extra ? [p.id, to, actor.userId] : [p.id, to]);
    if (snap) await snapshot(t, actor, p, to);
    await audit(t, actor, action, 'proposal', p.id, { version: p.version, before: { status: p.status }, after: { status: to } });
    return p;
  });
}

export async function submitProposal(actor, id) { assertCan(actor, 'docs.draft'); return move(actor, id, ['draft'], 'review', 'proposal.submitted', { snap: true }); }
export async function returnProposal(actor, id) {
  if (!canAny(actor, 'docs.review', 'docs.approve')) throw forbidden();
  return move(actor, id, ['review'], 'draft', 'proposal.returned');
}
export async function approveProposal(actor, id) {
  assertCan(actor, 'docs.approve', 'Hanya owner yang menyetujui proposal.');
  return move(actor, id, ['review'], 'approved', 'proposal.approved', { snap: true, extra: ', approved_by = $3, approved_at = now()' });
}
export async function shareProposal(actor, id) { assertCan(actor, 'docs.issue'); return move(actor, id, ['approved'], 'shared', 'proposal.shared', { snap: true }); }
export async function closeProposal(actor, id, outcome) {
  assertCan(actor, 'docs.issue');
  if (!['accepted', 'rejected', 'expired'].includes(outcome)) throw policy('Hasil tidak dikenal.');
  // Accepting a proposal is not a signed contract; quotations and contracts carry the commitment.
  return move(actor, id, ['shared'], outcome, 'proposal.' + outcome);
}

export async function reviseProposal(actor, id) {
  assertCan(actor, 'docs.draft');
  return tx(async t => {
    const p = await load(t.query, actor, id, { lock: true });
    if (['draft', 'review'].includes(p.status)) throw policy('Proposal masih terbuka; ubah draft yang ada.');
    await snapshot(t, actor, p, 'superseded');
    await t.query(`UPDATE proposals SET status = 'draft', version = version + 1, approved_by = NULL, approved_at = NULL, updated_by = $2, updated_at = now(), lock_version = lock_version + 1 WHERE id = $1`, [p.id, actor.userId]);
    await audit(t, actor, 'proposal.revised', 'proposal', p.id, { version: p.version + 1, before: { status: p.status, version: p.version } });
  });
}

/** Printable document: the approved/shared snapshot when one exists, otherwise a watermarked draft preview. */
export async function proposalDocument(actor, id, versionId = null) {
  const { proposal: p, access } = await getProposal(actor, id);
  let doc = { title: p.title, sections: p.sections, version: p.version, status: p.status, client: { name: p.client_name, legal_name: p.client_legal_name, address: p.client_address } };
  if (versionId) {
    const [v] = await query('SELECT * FROM proposal_versions WHERE id = $1 AND proposal_id = $2', [uuid(versionId), p.id]);
    if (!v) throw notFound();
    if (access === 'limited' && !LIMITED_VISIBLE.includes(v.status)) throw notFound();
    doc = { title: v.title, sections: v.sections, version: v.version, status: v.status, client: v.client_snapshot };
  }
  await query(`INSERT INTO document_exports (org_id, entity_type, entity_id, entity_version, audience, exported_by) VALUES ($1,'proposal',$2,$3,'client',$4)`, [actor.orgId, p.id, doc.version, actor.userId]);
  return { proposal: p, doc, draft: ['draft', 'review'].includes(doc.status) };
}

export async function proposalOptions(actor) {
  readAccess(actor);
  return query(`SELECT id, number, title, client_id FROM proposals WHERE org_id = $1 AND archived_at IS NULL ORDER BY number DESC`, [actor.orgId]);
}
