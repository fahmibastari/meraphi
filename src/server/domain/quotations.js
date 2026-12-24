import { randomUUID } from 'node:crypto';
import { query, tx } from '../db.js';
import { assertCan, can, canAny } from '../rbac.js';
import { audit } from '../audit.js';
import { forbidden, invalid, notFound, policy } from '../errors.js';
import { text, int, date, field, uuid, optionalUuid, lockVersion, assertUpdated, nextNumber, todayJakarta, addDays, rupiah, percentBp, hoursC, bool } from '../util.js';
import { quotationTotals, splitSchedule, priceOutcome } from '../../lib/commercial/money.js';
import { computeFor } from './estimates.js';
import { effectivePolicy } from './admin.js';

const OPEN = ['draft', 'review', 'approved'];
const LIMITED_VISIBLE = ['issued', 'accepted', 'declined', 'expired', 'superseded'];
const MAX_LINES = 60;
export const ACCEPT_CHANNELS = ['email', 'whatsapp', 'meeting', 'signed_document', 'other'];

function readAccess(actor) {
  if (can(actor, 'docs.read')) return 'full';
  if (can(actor, 'docs.read.limited')) return 'limited';
  throw forbidden();
}

export async function listQuotations(actor, input = {}) {
  const access = readAccess(actor);
  const status = field(input, 'status');
  const rows = await query(
    `SELECT q.id, q.number, q.revision, q.title, q.status, q.total, q.issue_date, q.expiry_date, q.updated_at, c.name AS client_name
       FROM quotations q JOIN clients c ON c.id = q.client_id
      WHERE q.org_id = $1 AND q.archived_at IS NULL AND ($2 = 'full' OR q.status = ANY($3::text[])) AND ($4 = '' OR q.status = $4)
      ORDER BY q.number DESC, q.revision DESC LIMIT 300`, [actor.orgId, access, LIMITED_VISIBLE, status]);
  if (!can(actor, 'dashboard.money')) for (const r of rows) r.total = undefined;
  return rows;
}

async function load(q, actor, id, { lock = false } = {}) {
  const [row] = await q(
    `SELECT q.*, c.name AS client_name, c.legal_name AS client_legal_name, c.address AS client_address, c.tax_id AS client_tax_id,
            bc.name AS contact_name, bc.email AS contact_email, bc.phone AS contact_phone, bc.title AS contact_title,
            ap.name AS approved_by_name, iss.name AS issued_by_name, p.number AS proposal_number, e.number AS estimate_number, e.revision AS estimate_revision
       FROM quotations q JOIN clients c ON c.id = q.client_id LEFT JOIN client_contacts bc ON bc.id = q.billing_contact_id
       LEFT JOIN users ap ON ap.id = q.approved_by LEFT JOIN users iss ON iss.id = q.issued_by
       LEFT JOIN proposals p ON p.id = q.proposal_id LEFT JOIN estimates e ON e.id = q.estimate_id
      WHERE q.id = $1 AND q.org_id = $2 ${lock ? 'FOR UPDATE OF q' : ''}`, [uuid(id), actor.orgId]);
  if (!row) throw notFound();
  const lines = await q('SELECT * FROM quotation_lines WHERE quotation_id = $1 ORDER BY sort_order', [row.id]);
  const milestones = await q('SELECT * FROM payment_milestones WHERE quotation_id = $1 ORDER BY sort_order', [row.id]);
  return { q: row, lines, milestones };
}

/** Margin analysis against the linked estimate's total cost. Unknown cost ⇒ unknown margin. */
async function marginAnalysis(qf, quotation, pol) {
  if (!quotation.estimate_id) return { costKnown: false, reason: 'Quotation tidak terhubung ke estimate.', cost: null, outcome: null };
  const [e] = await qf('SELECT * FROM estimates WHERE id = $1', [quotation.estimate_id]);
  const lines = await qf('SELECT * FROM estimate_lines WHERE estimate_id = $1', [e.id]);
  const s = computeFor(e, lines);
  if (!s.costKnown) return { costKnown: false, reason: 'Cost rate belum lengkap: ' + s.missingCostRoles.join(', '), cost: null, outcome: null, estimateStatus: e.status };
  const outcome = priceOutcome({ cost: s.totalCost, listPrice: quotation.list_subtotal, discountAmount: quotation.discount_amount, minimumMarginBp: pol?.minimum_margin_bp ?? 2000 });
  return { costKnown: true, cost: s.totalCost, outcome, estimateStatus: e.status };
}

export async function getQuotation(actor, id) {
  const access = readAccess(actor);
  const { q, lines, milestones } = await load(query, actor, id);
  if (access === 'limited' && !LIMITED_VISIBLE.includes(q.status)) throw notFound();
  const pol = await effectivePolicy(actor.orgId);
  const margin = can(actor, 'costs.read') ? await marginAnalysis(query, q, pol) : undefined;
  const revisions = await query('SELECT id, revision, status, total, issue_date FROM quotations WHERE root_id = $1 ORDER BY revision DESC', [q.root_id]);
  const [acceptance] = await query('SELECT a.*, u.name AS recorded_by_name FROM quotation_acceptances a LEFT JOIN users u ON u.id = a.recorded_by WHERE a.quotation_id = $1', [q.id]);
  const approvals = await query(`SELECT a.kind, a.status, a.note, a.decided_at, u.name AS decided_by_name FROM approval_requests a LEFT JOIN users u ON u.id = a.decided_by WHERE a.entity_type = 'quotation' AND a.entity_id = $1 ORDER BY a.created_at`, [q.id]);
  const safe = { ...q };
  if (access === 'limited') { safe.notes_internal = undefined; safe.exception_note = undefined; }
  const money = can(actor, 'dashboard.money');
  if (!money) {
    for (const k of ['list_subtotal', 'discount_amount', 'net_amount', 'tax_amount', 'total', 'snapshot']) safe[k] = undefined;
    for (const l of lines) { l.unit_price = undefined; l.amount = undefined; }
    for (const m of milestones) m.amount = undefined;
    for (const r of revisions) r.total = undefined;
  }
  return { quotation: safe, lines, milestones, margin, revisions, acceptance: acceptance ?? null, approvals, policy: can(actor, 'policies.read') ? pol : null, access };
}

export async function createQuotation(actor, input) {
  assertCan(actor, 'docs.draft');
  const clientId = uuid(field(input, 'client_id'), 'Client');
  const title = text(input, 'title', { required: true, max: 200, label: 'Judul' });
  const estimateId = optionalUuid(field(input, 'estimate_id'));
  const proposalId = optionalUuid(field(input, 'proposal_id'));
  const pol = await effectivePolicy(actor.orgId);
  return tx(async t => {
    const [c] = await t.query('SELECT id FROM clients WHERE id = $1 AND org_id = $2 AND archived_at IS NULL', [clientId, actor.orgId]);
    if (!c) throw notFound('Client tidak ditemukan.');
    const [settings] = await t.query('SELECT quotation_validity_days FROM org_settings WHERE org_id = $1', [actor.orgId]);
    const [contact] = await t.query('SELECT id FROM client_contacts WHERE client_id = $1 AND archived_at IS NULL ORDER BY is_billing DESC, created_at LIMIT 1', [c.id]);
    let firstLine = null, scopeRef = '';
    if (estimateId) {
      const [e] = await t.query('SELECT * FROM estimates WHERE id = $1 AND org_id = $2 AND client_id = $3', [estimateId, actor.orgId, c.id]);
      if (!e) throw notFound('Estimate tidak ditemukan untuk client ini.');
      const s = computeFor(e, await t.query('SELECT * FROM estimate_lines WHERE estimate_id = $1', [e.id]));
      const price = e.list_price ?? s.suggestedPrice;
      if (price) firstLine = { description: e.project_name, detail: e.scope_summary.slice(0, 2000), unit_price: price };
      scopeRef = `${e.number} rev.${e.revision}`;
    }
    if (proposalId) {
      const [p] = await t.query('SELECT id, number, version FROM proposals WHERE id = $1 AND org_id = $2 AND client_id = $3', [proposalId, actor.orgId, c.id]);
      if (!p) throw notFound('Proposal tidak ditemukan untuk client ini.');
      scopeRef = `Proposal ${p.number} v${p.version}` + (scopeRef ? ` · Estimate ${scopeRef}` : '');
    }
    const id = randomUUID();
    const number = await nextNumber(t, actor.orgId, 'Q');
    await t.query(
      `INSERT INTO quotations (id, org_id, number, revision, root_id, client_id, billing_contact_id, proposal_id, estimate_id, title, status, scope_reference, validity_days,
         warranty_text, terms_text, exclusions_text, created_by, updated_by)
       VALUES ($1,$2,$3,1,$1,$4,$5,$6,$7,$8,'draft',$9,$10,$11,$12,$13,$14,$14)`,
      [id, actor.orgId, number, c.id, contact?.id ?? null, proposalId, estimateId, title, scopeRef, settings.quotation_validity_days,
        pol ? `Garansi bug ${pol.warranty_days} hari setelah acceptance untuk defect terhadap scope. Tidak mencakup feature request atau perubahan pihak ketiga.` : '',
        pol?.terms_text ?? '', '', actor.userId]);
    if (firstLine) await t.query(`INSERT INTO quotation_lines (quotation_id, sort_order, description, detail, qty_c, unit, unit_price, amount) VALUES ($1,0,$2,$3,100,'paket',$4,$4)`, [id, firstLine.description, firstLine.detail, firstLine.unit_price]);
    await recalc(t, id, pol);
    await audit(t, actor, 'quotation.created', 'quotation', id, { version: 1, after: { number, title } });
    return { id };
  });
}

/** Server-side recalculation of totals, tax and milestones. Clients never send totals. */
async function recalc(t, id, pol) {
  const [q] = await t.query('SELECT * FROM quotations WHERE id = $1', [id]);
  const [settings] = await t.query('SELECT tax_status, tax_rate_bp, tax_label FROM org_settings WHERE org_id = $1', [q.org_id]);
  const lines = await t.query('SELECT id, qty_c, unit_price FROM quotation_lines WHERE quotation_id = $1 ORDER BY sort_order', [id]);
  const totals = quotationTotals({ lines: lines.map(l => ({ qtyC: l.qty_c, unitPrice: l.unit_price })), discountBp: q.discount_bp, taxApplies: settings.tax_status === 'pkp', taxRateBp: settings.tax_rate_bp });
  for (const [i, l] of lines.entries()) await t.query('UPDATE quotation_lines SET amount = $2 WHERE id = $1', [l.id, totals.amounts[i]]);
  await t.query(`UPDATE quotations SET list_subtotal=$2, discount_amount=$3, net_amount=$4, tax_amount=$5, total=$6, tax_status=$7, tax_rate_bp=$8, tax_label=$9 WHERE id=$1`,
    [id, totals.listSubtotal, totals.discount, totals.net, totals.tax, totals.total, settings.tax_status, settings.tax_status === 'pkp' ? settings.tax_rate_bp : null, settings.tax_label]);
  const template = (pol?.payment_templates ?? []).find(tp => tp.code === q.schedule_template) ?? (pol?.payment_templates ?? [])[0];
  await t.query('DELETE FROM payment_milestones WHERE quotation_id = $1', [id]);
  if (template) {
    const amounts = splitSchedule(totals.total, template.milestones.map(m => m.percentBp));
    for (const [i, m] of template.milestones.entries())
      await t.query('INSERT INTO payment_milestones (quotation_id, sort_order, label, trigger, percent_bp, amount) VALUES ($1,$2,$3,$4,$5,$6)', [id, i, m.label, m.trigger, m.percentBp, amounts[i]]);
  }
  return totals;
}

function parseLines(input) {
  const count = int(input, 'line_count', { max: MAX_LINES, label: 'Jumlah baris' });
  const rows = [];
  for (let i = 0; i < count; i++) {
    const p = n => `line_${i}_${n}`;
    rows.push({
      service_code: text(input, p('service_code'), { max: 60, label: `Kode layanan baris ${i + 1}` }) || null,
      description: text(input, p('description'), { max: 300, label: `Deskripsi baris ${i + 1}` }),
      detail: text(input, p('detail'), { max: 2000, label: `Detail baris ${i + 1}` }),
      qty_c: hoursC(input, p('qty'), { allowEmpty: true, label: `Qty baris ${i + 1}` }) ?? 100,
      unit: text(input, p('unit'), { max: 30, label: `Unit baris ${i + 1}` }) || 'paket',
      unit_price: rupiah(input, p('unit_price'), { allowEmpty: true, label: `Harga satuan baris ${i + 1}` }) ?? 0,
    });
  }
  const [op, raw] = field(input, 'intent').split(':');
  const i = Number(raw), ok = Number.isInteger(i) && i >= 0 && i < rows.length;
  if (op === 'add') rows.push({ service_code: null, description: '', detail: '', qty_c: 100, unit: 'paket', unit_price: 0 });
  else if (op === 'remove' && ok) rows.splice(i, 1);
  else if (op === 'up' && ok && i > 0) [rows[i - 1], rows[i]] = [rows[i], rows[i - 1]];
  else if (op === 'down' && ok && i < rows.length - 1) [rows[i + 1], rows[i]] = [rows[i], rows[i + 1]];
  if (rows.length > MAX_LINES) throw invalid(`Maksimal ${MAX_LINES} baris.`);
  if (rows.some(r => r.qty_c <= 0)) throw invalid('Qty harus lebih dari 0.');
  return rows;
}

function validateDiscount(pol, rule, bp, reason) {
  if (rule === 'none') { if (bp !== 0) throw invalid('Pilih jenis diskon untuk memberikan diskon.'); return null; }
  const r = (pol?.discount_rules ?? []).find(x => x.code === rule);
  if (!r) throw invalid('Jenis diskon tidak dikenal.');
  if (bp < r.minBp || bp > r.maxBp) throw policy(`Diskon ${r.label} harus di antara ${r.minBp / 100}% dan ${r.maxBp / 100}%. Batas diskon bukan hak client.`);
  if (!reason) throw invalid('Alasan diskon wajib dicatat.');
  return r;
}

export async function saveQuotation(actor, id, input) {
  assertCan(actor, 'docs.draft');
  const lock = lockVersion(input);
  const pol = await effectivePolicy(actor.orgId);
  const rule = field(input, 'discount_rule') || 'none';
  const discountBp = percentBp(input, 'discount_pct', { allowEmpty: true, label: 'Diskon %' }) ?? 0;
  const reason = text(input, 'discount_reason', { max: 600, label: 'Alasan diskon' });
  validateDiscount(pol, rule, discountBp, reason);
  const template = field(input, 'schedule_template');
  if (!(pol?.payment_templates ?? []).some(tp => tp.code === template)) throw invalid('Template termin tidak dikenal.');
  const values = {
    title: text(input, 'title', { required: true, max: 200, label: 'Judul' }),
    scope_reference: text(input, 'scope_reference', { max: 300, label: 'Referensi scope' }),
    validity_days: int(input, 'validity_days', { min: 1, max: 365, label: 'Masa berlaku' }),
    discount_consideration: text(input, 'discount_consideration', { max: 600, label: 'Pertimbangan komersial' }),
    discount_valid_until: date(input, 'discount_valid_until', { label: 'Diskon berlaku sampai' }),
    warranty_text: text(input, 'warranty_text', { max: 2000, label: 'Garansi' }),
    exclusions_text: text(input, 'exclusions_text', { max: 4000, label: 'Exclusions' }),
    terms_text: text(input, 'terms_text', { max: 8000, label: 'Syarat' }),
    notes_internal: text(input, 'notes_internal', { max: 4000, label: 'Catatan internal' }),
    billing_contact_id: optionalUuid(field(input, 'billing_contact_id')),
  };
  const lines = parseLines(input);
  return tx(async t => {
    const { q: before } = await load(t.query, actor, id, { lock: true });
    if (before.status !== 'draft') throw policy('Quotation hanya dapat diubah saat draft. Quotation yang terbit tidak diubah; buat revisi.');
    if (values.billing_contact_id) {
      const [ok] = await t.query('SELECT 1 FROM client_contacts WHERE id = $1 AND client_id = $2 AND archived_at IS NULL', [values.billing_contact_id, before.client_id]);
      if (!ok) throw invalid('Kontak penagihan bukan milik client ini.');
    }
    assertUpdated(await t.query(
      `UPDATE quotations SET title=$3, scope_reference=$4, validity_days=$5, discount_rule=$6, discount_bp=$7, discount_reason=$8, discount_consideration=$9, discount_valid_until=$10,
              schedule_template=$11, warranty_text=$12, exclusions_text=$13, terms_text=$14, notes_internal=$15, billing_contact_id=$16, updated_by=$17, updated_at=now(), lock_version=lock_version+1
        WHERE id=$1 AND lock_version=$2 AND status='draft' RETURNING id`,
      [before.id, lock, values.title, values.scope_reference, values.validity_days, rule, discountBp, reason, values.discount_consideration, values.discount_valid_until,
        template, values.warranty_text, values.exclusions_text, values.terms_text, values.notes_internal, values.billing_contact_id, actor.userId]));
    await t.query('DELETE FROM quotation_lines WHERE quotation_id = $1', [before.id]);
    for (const [i, l] of lines.entries())
      await t.query('INSERT INTO quotation_lines (quotation_id, sort_order, service_code, description, detail, qty_c, unit, unit_price, amount) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,0)',
        [before.id, i, l.service_code, l.description || '(tanpa deskripsi)', l.detail, l.qty_c, l.unit, l.unit_price]);
    const totals = await recalc(t, before.id, pol);
    await audit(t, actor, 'quotation.saved', 'quotation', before.id, { version: before.revision, before: { total: before.total, discount_bp: before.discount_bp }, after: { total: totals.total, discount_bp: discountBp, rule } });
    return { id: before.id };
  });
}

async function move(t, actor, q, to, action, extraSql = '', extraParams = []) {
  await t.query(`UPDATE quotations SET status = $2, updated_at = now(), lock_version = lock_version + 1 ${extraSql} WHERE id = $1`, [q.id, to, ...extraParams]);
  await audit(t, actor, action, 'quotation', q.id, { version: q.revision, before: { status: q.status }, after: { status: to } });
}

export async function submitQuotation(actor, id) {
  assertCan(actor, 'docs.draft');
  return tx(async t => {
    const { q, lines, milestones } = await load(t.query, actor, id, { lock: true });
    if (q.status !== 'draft') throw policy('Hanya draft yang dapat diajukan.');
    if (!lines.length || q.total <= 0) throw policy('Quotation belum memiliki nilai.');
    if (!milestones.length || milestones.reduce((a, m) => a + m.percent_bp, 0) !== 10000) throw policy('Termin pembayaran harus berjumlah 100%.');
    if (!q.billing_contact_id) throw policy('Pilih kontak penagihan client.');
    await move(t, actor, q, 'review', 'quotation.submitted');
  });
}

export async function returnQuotation(actor, id) {
  if (!canAny(actor, 'docs.review', 'docs.approve')) throw forbidden();
  return tx(async t => {
    const { q } = await load(t.query, actor, id, { lock: true });
    if (!['review', 'approved'].includes(q.status)) throw policy('Hanya quotation review/approved yang dapat dikembalikan ke draft.');
    if (q.status === 'approved') assertCan(actor, 'docs.approve');
    await move(t, actor, q, 'draft', 'quotation.returned', ', approved_by = NULL, approved_at = NULL');
  });
}

/** Approval checks (blueprint §7, §8, §10): policy approved, discount, margin, unknown cost, schedule. */
export async function approvalChecks(qf, q, pol) {
  const issues = [];
  if (!pol?.approved) issues.push({ kind: 'policy', blocking: true, message: 'Kebijakan komersial belum disahkan owner (masih draft).' });
  const rule = (pol?.discount_rules ?? []).find(r => r.code === q.discount_rule);
  if (q.discount_bp > 0 && rule?.ownerApproval) issues.push({ kind: 'discount', blocking: false, message: `Diskon ${rule.label} ${q.discount_bp / 100}% memerlukan keputusan owner.` });
  if (rule?.requiresContract) issues.push({ kind: 'strategic', blocking: false, confirm: true, message: 'Strategic partnership: wajib kontrak dan risk review.' });
  const tpl = (pol?.payment_templates ?? []).find(tp => tp.code === q.schedule_template);
  if (tpl?.ownerApproval) issues.push({ kind: 'schedule', blocking: false, message: `Termin ${tpl.label} memerlukan approval owner.` });
  const m = await marginAnalysis(qf, q, pol);
  if (!m.costKnown) issues.push({ kind: 'cost_unknown', blocking: false, message: `Margin unknown — ${m.reason} Approval memerlukan exception owner.` });
  else {
    if (m.outcome.belowFloor) issues.push({ kind: 'reprice', blocking: false, message: 'List price di bawah price floor minimum margin: pertimbangkan reprice.' });
    if (m.outcome.marginBp === null || m.outcome.marginBp < (pol?.minimum_margin_bp ?? 2000))
      issues.push({ kind: 'margin', blocking: false, message: `Margin ${m.outcome.marginBp === null ? 'tidak terhitung' : m.outcome.marginBp / 100 + '%'} di bawah minimum ${(pol?.minimum_margin_bp ?? 2000) / 100}%.` });
    if (m.outcome.grossProfit !== null && m.outcome.grossProfit < 0) issues.push({ kind: 'below_cost', blocking: false, message: 'Harga net di bawah total biaya: hanya dengan keputusan investasi eksplisit, bukan profit normal.' });
  }
  return { issues, margin: m };
}

export async function approveQuotation(actor, id, input) {
  assertCan(actor, 'docs.approve', 'Hanya owner yang menyetujui quotation.');
  const note = text(input, 'exception_note', { max: 1500, label: 'Catatan keputusan owner' });
  const confirmStrategic = bool(input, 'confirm_strategic');
  const pol = await effectivePolicy(actor.orgId);
  return tx(async t => {
    const { q } = await load(t.query, actor, id, { lock: true });
    if (q.status !== 'review') throw policy('Hanya quotation berstatus review yang dapat disetujui.');
    const { issues } = await approvalChecks(t.query, q, pol);
    const blocking = issues.filter(i => i.blocking);
    if (blocking.length) throw policy(blocking.map(i => i.message).join(' '));
    const exceptions = issues.filter(i => !i.blocking);
    if (exceptions.length && note.length < 10) throw policy('Catat alasan keputusan owner (min. 10 karakter) untuk: ' + exceptions.map(i => i.message).join(' '));
    if (exceptions.some(i => i.confirm) && !confirmStrategic) throw policy('Konfirmasi bahwa kontrak dan risk review strategic partnership sudah ada.');
    for (const ex of exceptions)
      await t.query(`INSERT INTO approval_requests (org_id, entity_type, entity_id, kind, status, requested_by, decided_by, decided_at, note) VALUES ($1,'quotation',$2,$3,'approved',$4,$5,now(),$6)`,
        [actor.orgId, q.id, ex.kind, q.updated_by, actor.userId, `${ex.message} — ${note}`]);
    await move(t, actor, q, 'approved', 'quotation.approved', ', approved_by = $3, approved_at = now(), exception_note = $4', [actor.userId, note || null]);
    return { exceptions: exceptions.length };
  });
}

export async function issueQuotation(actor, id) {
  assertCan(actor, 'docs.issue');
  const pol = await effectivePolicy(actor.orgId);
  return tx(async t => {
    const { q, lines } = await load(t.query, actor, id, { lock: true });
    if (q.status === 'issued') return { id: q.id, already: true }; // idempotent
    if (q.status !== 'approved') throw policy('Quotation harus disetujui owner sebelum diterbitkan.');
    const [s] = await t.query('SELECT * FROM org_settings WHERE org_id = $1', [actor.orgId]);
    if (s.tax_status === 'unknown') throw policy('Status pajak belum dikonfigurasi di Pengaturan. Quotation tidak diterbitkan dengan asumsi pajak.');
    if (!s.legal_name) throw policy('Identitas legal penerbit belum diisi di Pengaturan.');
    if (!pol?.approved) throw policy('Kebijakan komersial belum disahkan owner.');
    const totals = await recalc(t, q.id, pol); // tax configuration may have changed since approval
    if (totals.total !== q.total) throw policy('Nilai berubah sejak approval (konfigurasi pajak/termin). Kembalikan ke draft dan ajukan ulang.');
    const issueDate = todayJakarta();
    const expiry = addDays(issueDate, q.validity_days);
    const freshMilestones = await t.query('SELECT label, trigger, percent_bp, amount FROM payment_milestones WHERE quotation_id = $1 ORDER BY sort_order', [q.id]);
    const snapshot = {
      issuer: { display_name: s.display_name, legal_name: s.legal_name, address: s.legal_address, tax_id: s.tax_id, email: s.contact_email, phone: s.contact_phone, logo: 'MERAPHI' },
      client: { name: q.client_name, legal_name: q.client_legal_name, address: q.client_address, tax_id: q.client_tax_id },
      contact: { name: q.contact_name, email: q.contact_email, phone: q.contact_phone, title: q.contact_title },
      number: q.number, revision: q.revision, title: q.title, scope_reference: q.scope_reference, issue_date: issueDate, expiry_date: expiry,
      lines: lines.map(l => ({ description: l.description, detail: l.detail, qty_c: l.qty_c, unit: l.unit, unit_price: l.unit_price, amount: l.amount })),
      totals: { list_subtotal: q.list_subtotal, discount_bp: q.discount_bp, discount_amount: q.discount_amount, net: q.net_amount, tax_status: s.tax_status, tax_label: s.tax_label, tax_rate_bp: s.tax_status === 'pkp' ? s.tax_rate_bp : null, tax: q.tax_amount, total: q.total, currency: q.currency },
      milestones: freshMilestones, warranty: q.warranty_text, exclusions: q.exclusions_text, terms: q.terms_text, consent_text: s.acceptance_consent_text,
      policy_version: pol.version, issued_at: new Date().toISOString(),
    };
    await move(t, actor, q, 'issued', 'quotation.issued', ', issue_date = $3, expiry_date = $4, snapshot = $5, issued_by = $6, issued_at = now()', [issueDate, expiry, JSON.stringify(snapshot), actor.userId]);
    // Issuing a revision supersedes the earlier issued revision of the same quotation.
    const old = await t.query(`UPDATE quotations SET status = 'superseded', updated_at = now(), lock_version = lock_version + 1 WHERE root_id = $1 AND id <> $2 AND status = 'issued' RETURNING id, revision`, [q.root_id, q.id]);
    for (const o of old) await audit(t, actor, 'quotation.superseded', 'quotation', o.id, { version: o.revision, after: { superseded_by: q.revision } });
    return { id: q.id };
  });
}

export async function reviseQuotation(actor, id) {
  assertCan(actor, 'docs.draft');
  return tx(async t => {
    const { q } = await load(t.query, actor, id, { lock: true });
    if (!['issued', 'declined', 'expired'].includes(q.status)) throw policy('Revisi dibuat dari quotation yang sudah terbit, ditolak atau kedaluwarsa.');
    const [open] = await t.query(`SELECT id FROM quotations WHERE root_id = $1 AND status = ANY($2::text[])`, [q.root_id, OPEN]);
    if (open) return open;
    const [{ rev }] = await t.query('SELECT max(revision) + 1 AS rev FROM quotations WHERE root_id = $1', [q.root_id]);
    const newId = randomUUID();
    await t.query(
      `INSERT INTO quotations (id, org_id, number, revision, root_id, supersedes_id, client_id, billing_contact_id, proposal_id, estimate_id, title, status, scope_reference, validity_days,
         discount_rule, discount_bp, discount_reason, discount_consideration, discount_valid_until, schedule_template, warranty_text, exclusions_text, terms_text, notes_internal, created_by, updated_by)
       SELECT $2, org_id, number, $3, root_id, id, client_id, billing_contact_id, proposal_id, estimate_id, title, 'draft', scope_reference, validity_days,
         discount_rule, discount_bp, discount_reason, discount_consideration, discount_valid_until, schedule_template, warranty_text, exclusions_text, terms_text, notes_internal, $4, $4
         FROM quotations WHERE id = $1`, [q.id, newId, rev, actor.userId]);
    await t.query(`INSERT INTO quotation_lines (quotation_id, sort_order, service_code, description, detail, qty_c, unit, unit_price, amount)
                   SELECT $2, sort_order, service_code, description, detail, qty_c, unit, unit_price, amount FROM quotation_lines WHERE quotation_id = $1`, [q.id, newId]);
    await recalc(t, newId, await effectivePolicy(actor.orgId));
    await audit(t, actor, 'quotation.revision_created', 'quotation', newId, { version: rev, after: { from_revision: q.revision } });
    return { id: newId };
  });
}

export async function acceptQuotation(actor, id, input) {
  assertCan(actor, 'docs.issue');
  const key = text(input, 'idempotency_key', { required: true, max: 80, label: 'Kunci idempotensi' });
  const actorName = text(input, 'actor_name', { required: true, max: 160, label: 'Nama pihak client' });
  const actorEmail = text(input, 'actor_email', { max: 200, label: 'Email' }) || null;
  const actorTitle = text(input, 'actor_title', { max: 120, label: 'Jabatan' }) || null;
  const channel = field(input, 'channel');
  if (!ACCEPT_CHANNELS.includes(channel)) throw invalid('Kanal persetujuan tidak valid.');
  const acceptedOn = date(input, 'accepted_on', { required: true, label: 'Tanggal persetujuan' });
  return tx(async t => {
    const [dup] = await t.query('SELECT quotation_id FROM quotation_acceptances WHERE idempotency_key = $1', [key]);
    if (dup) { if (dup.quotation_id !== uuid(id)) throw invalid('Kunci idempotensi sudah dipakai.'); return { id: dup.quotation_id, already: true }; }
    const { q } = await load(t.query, actor, id, { lock: true });
    if (q.status === 'accepted') return { id: q.id, already: true };
    if (q.status !== 'issued') throw policy('Hanya quotation terbit yang dapat dicatat persetujuannya.');
    if (acceptedOn > q.expiry_date) throw policy('Tanggal persetujuan melewati masa berlaku. Buat revisi quotation.');
    if (acceptedOn < q.issue_date) throw invalid('Tanggal persetujuan sebelum tanggal terbit.');
    await t.query(
      `INSERT INTO quotation_acceptances (quotation_id, revision, actor_name, actor_email, actor_title, channel, consent_text, accepted_at, recorded_by, idempotency_key)
       VALUES ($1,$2,$3,$4,$5,$6,$7,($8::date + time '12:00') AT TIME ZONE 'Asia/Jakarta',$9,$10)`,
      [q.id, q.revision, actorName, actorEmail, actorTitle, channel, q.snapshot?.consent_text ?? '', acceptedOn, actor.userId, key]);
    await move(t, actor, q, 'accepted', 'quotation.accepted');
    return { id: q.id };
  });
}

export async function closeQuotation(actor, id, outcome) {
  assertCan(actor, 'docs.issue');
  if (!['declined', 'expired'].includes(outcome)) throw invalid('Status tidak dikenal.');
  return tx(async t => {
    const { q } = await load(t.query, actor, id, { lock: true });
    if (q.status !== 'issued') throw policy('Hanya quotation terbit yang dapat ditutup.');
    await move(t, actor, q, outcome, 'quotation.' + outcome);
  });
}

/** Client-facing document: frozen snapshot when issued, otherwise a watermarked preview. Never includes internal costing. */
export async function quotationDocument(actor, id) {
  const data = await getQuotation(actor, id);
  const { quotation: q, lines, milestones } = data;
  if (q.total === undefined) throw forbidden('Peran Anda tidak dapat melihat nilai dokumen.');
  let doc;
  if (q.snapshot) doc = q.snapshot;
  else {
    const [s] = await query('SELECT * FROM org_settings WHERE org_id = $1', [actor.orgId]);
    doc = {
      issuer: { display_name: s.display_name, legal_name: s.legal_name, address: s.legal_address, tax_id: s.tax_id, email: s.contact_email, phone: s.contact_phone, logo: 'MERAPHI' },
      client: { name: q.client_name, legal_name: q.client_legal_name, address: q.client_address, tax_id: q.client_tax_id },
      contact: { name: q.contact_name, email: q.contact_email, phone: q.contact_phone, title: q.contact_title },
      number: q.number, revision: q.revision, title: q.title, scope_reference: q.scope_reference, issue_date: null, expiry_date: null,
      lines, totals: { list_subtotal: q.list_subtotal, discount_bp: q.discount_bp, discount_amount: q.discount_amount, net: q.net_amount, tax_status: q.tax_status, tax_label: q.tax_label, tax_rate_bp: q.tax_rate_bp, tax: q.tax_amount, total: q.total, currency: q.currency },
      milestones, warranty: q.warranty_text, exclusions: q.exclusions_text, terms: q.terms_text, consent_text: s.acceptance_consent_text,
    };
  }
  await query(`INSERT INTO document_exports (org_id, entity_type, entity_id, entity_version, audience, exported_by) VALUES ($1,'quotation',$2,$3,'client',$4)`, [actor.orgId, q.id, q.revision, actor.userId]);
  return { quotation: q, doc, draft: !q.snapshot, acceptance: data.acceptance };
}

/** Owner-only preview of the approval checks shown before approving a quotation in review. */
export async function quotationApprovalPreview(actor, id) {
  assertCan(actor, 'docs.approve');
  const { q } = await load(query, actor, id);
  const pol = await effectivePolicy(actor.orgId);
  const { issues } = await approvalChecks(query, q, pol);
  return issues;
}
