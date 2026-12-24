import { query, one, tx } from '../db.js';
import { assertCan } from '../rbac.js';
import { audit } from '../audit.js';
import { invalid, notFound, policy } from '../errors.js';
import { text, date, uuid, lockVersion, assertUpdated, todayJakarta, addDays, nextNumber } from '../util.js';
import { divRound } from '../../lib/commercial/money.js';

// Invoices (one per payment milestone) and receipts / kwitansi (one per verified payment).
// Both are client-facing documents frozen at issue: an issued invoice is never edited, only voided
// with a reason (owner/finance); a receipt is never edited or voided. Payment verification stays in
// payments.js — a receipt only confirms a payment that finance/owner already verified.
//
// Paid rule (payments are recorded per quotation, not allocated per invoice): take the quotation's
// non-void invoices in milestone order. An invoice is "paid" when the cumulative amount of itself and
// every earlier invoice is covered by the cumulative verified payments of that quotation; otherwise
// it stays "issued". Recomputed whenever an invoice is issued/voided or a payment is verified.

const DEFAULT_DUE_DAYS = 7;

function issuerFrom(s) {
  return {
    display_name: s.display_name, legal_name: s.legal_name, address: s.legal_address, tax_id: s.tax_id,
    email: s.contact_email, phone: s.contact_phone, payment_instructions: s.payment_instructions ?? null, logo: 'MERAPHI',
  };
}

/** Recompute issued/paid for one quotation's invoices. Call inside a transaction. */
export async function recomputeInvoiceStatus(t, actor, quotationId) {
  const [{ verified }] = await t.query(
    `SELECT coalesce(sum(amount),0)::bigint AS verified FROM payment_records WHERE quotation_id = $1 AND status = 'verified'`, [quotationId]);
  const invoices = await t.query(
    `SELECT i.id, i.status, i.amount, i.number FROM invoices i JOIN payment_milestones m ON m.id = i.milestone_id
      WHERE i.quotation_id = $1 AND i.status IN ('issued','paid') ORDER BY m.sort_order, i.issued_at FOR UPDATE OF i`, [quotationId]);
  let cumulative = 0;
  for (const inv of invoices) {
    cumulative += Number(inv.amount);
    const want = cumulative <= Number(verified) ? 'paid' : 'issued';
    if (want === inv.status) continue;
    await t.query(`UPDATE invoices SET status = $2, paid_at = CASE WHEN $2 = 'paid' THEN now() ELSE NULL END, updated_at = now(), lock_version = lock_version + 1 WHERE id = $1`, [inv.id, want]);
    await audit(t, actor, want === 'paid' ? 'invoice.paid' : 'invoice.reopened', 'invoice', inv.id, { before: { status: inv.status }, after: { status: want, verified_total: Number(verified) } });
  }
}

export async function listInvoices(actor) {
  assertCan(actor, 'invoices.read', 'Invoice hanya untuk owner, finance dan commercial.');
  const invoices = await query(
    `SELECT i.id, i.number, i.status, i.issue_date, i.due_date, i.amount, i.void_reason, i.lock_version, q.id AS quotation_id, q.number AS quotation_number, q.revision,
            c.name AS client_name, m.label AS milestone_label
       FROM invoices i JOIN quotations q ON q.id = i.quotation_id JOIN clients c ON c.id = q.client_id JOIN payment_milestones m ON m.id = i.milestone_id
      WHERE i.org_id = $1 ORDER BY i.created_at DESC LIMIT 500`, [actor.orgId]);
  const receipts = await query(
    `SELECT r.id, r.number, r.amount, r.issued_at, p.paid_date, q.id AS quotation_id, q.number AS quotation_number, q.revision, c.name AS client_name, i.number AS invoice_number
       FROM receipts r JOIN payment_records p ON p.id = r.payment_record_id JOIN quotations q ON q.id = p.quotation_id JOIN clients c ON c.id = q.client_id
       LEFT JOIN invoices i ON i.id = r.invoice_id
      WHERE r.org_id = $1 ORDER BY r.issued_at DESC LIMIT 500`, [actor.orgId]);
  return { invoices, receipts };
}

/** Billing state of one quotation: each milestone with its current (non-void) invoice, plus receipts by payment. */
export async function quotationBilling(actor, quotationId) {
  assertCan(actor, 'invoices.read');
  const q = await one('SELECT id, status FROM quotations WHERE id = $1 AND org_id = $2', [uuid(quotationId), actor.orgId]);
  if (!q) throw notFound();
  const invoices = await query(
    `SELECT id, milestone_id, number, status, due_date, lock_version FROM invoices WHERE quotation_id = $1 AND status <> 'void'`, [q.id]);
  const receipts = await query(
    `SELECT r.id, r.number, r.payment_record_id FROM receipts r JOIN payment_records p ON p.id = r.payment_record_id WHERE p.quotation_id = $1`, [q.id]);
  return {
    quotationStatus: q.status,
    byMilestone: Object.fromEntries(invoices.map(i => [i.milestone_id, i])),
    byPayment: Object.fromEntries(receipts.map(r => [r.payment_record_id, r])),
  };
}

/** Receipts keyed by payment id for the given payments (payments page). */
export async function receiptsForPayments(actor, paymentIds) {
  assertCan(actor, 'invoices.read');
  if (!paymentIds.length) return {};
  const rows = await query(`SELECT id, number, payment_record_id FROM receipts WHERE org_id = $1 AND payment_record_id = ANY($2::uuid[])`, [actor.orgId, paymentIds]);
  return Object.fromEntries(rows.map(r => [r.payment_record_id, r]));
}

export async function issueInvoice(actor, milestoneId, input = {}) {
  assertCan(actor, 'invoices.issue', 'Hanya finance/owner yang menerbitkan invoice.');
  const mid = uuid(milestoneId, 'Milestone');
  const issueDate = todayJakarta();
  const dueDate = date(input, 'due_date', { label: 'Jatuh tempo' }) || addDays(issueDate, DEFAULT_DUE_DAYS);
  if (dueDate < issueDate) throw invalid('Jatuh tempo tidak boleh sebelum tanggal terbit.');
  return tx(async t => {
    const [m] = await t.query(
      `SELECT m.*, q.id AS q_id, q.status AS q_status, q.snapshot, q.number AS q_number, q.revision AS q_revision, q.title AS q_title,
              q.total AS q_total, q.tax_amount AS q_tax, q.tax_status AS q_tax_status, q.tax_label AS q_tax_label, q.tax_rate_bp AS q_tax_rate_bp
         FROM payment_milestones m JOIN quotations q ON q.id = m.quotation_id WHERE m.id = $1 AND q.org_id = $2 FOR UPDATE OF q`, [mid, actor.orgId]);
    if (!m) throw notFound('Milestone tidak ditemukan.');
    const [existing] = await t.query(`SELECT id FROM invoices WHERE milestone_id = $1 AND status <> 'void'`, [m.id]);
    if (existing) return { id: existing.id, already: true }; // idempotent: one live invoice per milestone
    if (m.q_status !== 'accepted') throw policy('Invoice hanya diterbitkan untuk quotation yang sudah disetujui client.');
    if (!m.snapshot) throw policy('Quotation belum memiliki snapshot terbit.');
    if (Number(m.amount) <= 0) throw policy('Nilai termin nol; tidak ada yang ditagihkan.');
    const [s] = await t.query('SELECT * FROM org_settings WHERE org_id = $1', [actor.orgId]);
    if (!s.legal_name) throw policy('Isi identitas legal penerbit di Pengaturan sebelum menerbitkan invoice.');
    // Tax already sits inside the quotation total; show the milestone's share of it (PKP only).
    const taxAmount = m.q_tax_status === 'pkp' && Number(m.q_total) > 0
      ? Number(divRound(BigInt(m.amount) * BigInt(m.q_tax), BigInt(m.q_total))) : 0;
    const number = await nextNumber(t, actor.orgId, 'INV');
    const snapshot = {
      issuer: issuerFrom(s),
      client: m.snapshot.client, contact: m.snapshot.contact,
      quotation: { number: m.q_number, revision: m.q_revision, title: m.q_title, total: Number(m.q_total) },
      milestone: { label: m.label, trigger: m.trigger, percent_bp: m.percent_bp, amount: Number(m.amount) },
      tax: { status: m.q_tax_status, label: m.q_tax_label, rate_bp: m.q_tax_rate_bp, amount: taxAmount },
      number, issue_date: issueDate, due_date: dueDate, amount: Number(m.amount),
    };
    const [row] = await t.query(
      `INSERT INTO invoices (org_id, quotation_id, milestone_id, number, status, issue_date, due_date, amount, tax_amount, snapshot, created_by, issued_by, issued_at)
       VALUES ($1,$2,$3,$4,'issued',$5,$6,$7,$8,$9,$10,$10,now()) RETURNING id`,
      [actor.orgId, m.q_id, m.id, number, issueDate, dueDate, m.amount, taxAmount, JSON.stringify(snapshot), actor.userId]);
    await audit(t, actor, 'invoice.issued', 'invoice', row.id, { after: { number, quotation: m.q_number, milestone: m.label, amount: Number(m.amount), due_date: dueDate } });
    await recomputeInvoiceStatus(t, actor, m.q_id);
    return { id: row.id };
  });
}

export async function voidInvoice(actor, id, input) {
  assertCan(actor, 'invoices.issue', 'Hanya finance/owner yang membatalkan invoice.');
  const reason = text(input, 'void_reason', { required: true, min: 5, max: 500, label: 'Alasan pembatalan' });
  const lock = lockVersion(input);
  return tx(async t => {
    const [inv] = await t.query('SELECT * FROM invoices WHERE id = $1 AND org_id = $2 FOR UPDATE', [uuid(id), actor.orgId]);
    if (!inv) throw notFound();
    if (inv.status === 'void') return { id: inv.id, already: true };
    if (inv.status === 'paid') throw policy('Invoice yang sudah lunas tidak dibatalkan. Koreksi melalui revisi quotation atau refund sesuai kontrak.');
    if ((await t.query('SELECT 1 FROM receipts WHERE invoice_id = $1', [inv.id])).length) throw policy('Invoice sudah memiliki kwitansi; tidak dibatalkan.');
    assertUpdated(await t.query(
      `UPDATE invoices SET status = 'void', void_reason = $3, voided_by = $4, voided_at = now(), updated_at = now(), lock_version = lock_version + 1
        WHERE id = $1 AND lock_version = $2 AND status = 'issued' RETURNING id`, [inv.id, lock, reason, actor.userId]));
    await audit(t, actor, 'invoice.voided', 'invoice', inv.id, { before: { status: inv.status }, after: { status: 'void', reason } });
    await recomputeInvoiceStatus(t, actor, inv.quotation_id);
    return { id: inv.id };
  });
}

export async function issueReceipt(actor, paymentId) {
  assertCan(actor, 'invoices.issue', 'Hanya finance/owner yang menerbitkan kwitansi.');
  return tx(async t => {
    const [p] = await t.query(
      `SELECT p.*, q.number AS q_number, q.revision AS q_revision, q.title AS q_title, q.snapshot, m.label AS milestone_label
         FROM payment_records p JOIN quotations q ON q.id = p.quotation_id LEFT JOIN payment_milestones m ON m.id = p.milestone_id
        WHERE p.id = $1 AND p.org_id = $2 FOR UPDATE OF p`, [uuid(paymentId, 'Pembayaran'), actor.orgId]);
    if (!p) throw notFound('Pembayaran tidak ditemukan.');
    const [existing] = await t.query('SELECT id FROM receipts WHERE payment_record_id = $1', [p.id]);
    if (existing) return { id: existing.id, already: true };
    if (p.status !== 'verified') throw policy('Kwitansi hanya untuk pembayaran yang sudah diverifikasi.');
    const [s] = await t.query('SELECT * FROM org_settings WHERE org_id = $1', [actor.orgId]);
    if (!s.legal_name) throw policy('Isi identitas legal penerbit di Pengaturan sebelum menerbitkan kwitansi.');
    const [inv] = p.milestone_id ? await t.query(`SELECT id, number FROM invoices WHERE milestone_id = $1 AND status <> 'void'`, [p.milestone_id]) : [];
    const number = await nextNumber(t, actor.orgId, 'KW');
    const snapshot = {
      issuer: issuerFrom(s),
      client: p.snapshot?.client ?? null, contact: p.snapshot?.contact ?? null,
      quotation: { number: p.q_number, revision: p.q_revision, title: p.q_title },
      invoice_number: inv?.number ?? null, milestone_label: p.milestone_label ?? null,
      payment: { paid_date: p.paid_date, method: p.method, reference: p.reference, amount: Number(p.amount) },
      number, issue_date: todayJakarta(), amount: Number(p.amount),
    };
    const [row] = await t.query(
      `INSERT INTO receipts (org_id, payment_record_id, invoice_id, number, amount, snapshot, issued_by) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
      [actor.orgId, p.id, inv?.id ?? null, number, p.amount, JSON.stringify(snapshot), actor.userId]);
    await audit(t, actor, 'receipt.issued', 'receipt', row.id, { after: { number, payment_record_id: p.id, amount: Number(p.amount), invoice: inv?.number ?? null } });
    return { id: row.id };
  });
}

/** Client-facing invoice document (frozen snapshot). Logged as a client export. */
export async function invoiceDocument(actor, id) {
  assertCan(actor, 'invoices.read');
  const inv = await one('SELECT * FROM invoices WHERE id = $1 AND org_id = $2', [uuid(id), actor.orgId]);
  if (!inv) throw notFound();
  await query(`INSERT INTO document_exports (org_id, entity_type, entity_id, entity_version, audience, exported_by) VALUES ($1,'invoice',$2,$3,'client',$4)`, [actor.orgId, inv.id, inv.lock_version, actor.userId]);
  return inv;
}

export async function receiptDocument(actor, id) {
  assertCan(actor, 'invoices.read');
  const r = await one('SELECT * FROM receipts WHERE id = $1 AND org_id = $2', [uuid(id), actor.orgId]);
  if (!r) throw notFound();
  await query(`INSERT INTO document_exports (org_id, entity_type, entity_id, entity_version, audience, exported_by) VALUES ($1,'receipt',$2,1,'client',$3)`, [actor.orgId, r.id, actor.userId]);
  return r;
}
