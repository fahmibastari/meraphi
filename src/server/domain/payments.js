import { createHash } from 'node:crypto';
import { query, one, tx } from '../db.js';
import { assertCan } from '../rbac.js';
import { audit } from '../audit.js';
import { invalid, notFound, policy, forbidden } from '../errors.js';
import { text, date, field, uuid, optionalUuid, rupiah, lockVersion, assertUpdated } from '../util.js';
import { recomputeInvoiceStatus } from './invoices.js';

export const METHODS = ['bank_transfer', 'cash', 'qris', 'other'];
const MAX_EVIDENCE = 5 * 1024 * 1024;

/** Accept only PDF / PNG / JPEG / WEBP, identified by content (magic bytes), not by the browser's claim. */
export function sniffEvidence(bytes) {
  const b = bytes;
  if (b.length >= 5 && b.subarray(0, 5).toString('latin1') === '%PDF-') return 'application/pdf';
  if (b.length >= 8 && b[0] === 0x89 && b.subarray(1, 4).toString('latin1') === 'PNG') return 'image/png';
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.length >= 12 && b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP') return 'image/webp';
  return null;
}

export async function paymentOverview(actor) {
  assertCan(actor, 'payments.read', 'Pembayaran hanya untuk finance/owner.');
  const quotations = await query(
    `SELECT q.id, q.number, q.revision, q.title, q.status, q.total, c.name AS client_name,
            coalesce((SELECT sum(p.amount) FROM payment_records p WHERE p.quotation_id = q.id AND p.status = 'verified'),0)::bigint AS verified,
            coalesce((SELECT sum(p.amount) FROM payment_records p WHERE p.quotation_id = q.id AND p.status = 'submitted'),0)::bigint AS submitted
       FROM quotations q JOIN clients c ON c.id = q.client_id WHERE q.org_id = $1 AND q.status = 'accepted' ORDER BY q.number DESC`, [actor.orgId]);
  const records = await query(
    `SELECT p.id, p.amount, p.paid_date, p.method, p.reference, p.status, p.note, p.created_at, p.verified_at, p.evidence_id, p.lock_version,
            q.number, q.revision, m.label AS milestone_label, cu.name AS created_by_name, vu.name AS verifier_name, p.created_by
       FROM payment_records p JOIN quotations q ON q.id = p.quotation_id LEFT JOIN payment_milestones m ON m.id = p.milestone_id
       LEFT JOIN users cu ON cu.id = p.created_by LEFT JOIN users vu ON vu.id = p.verifier_id
      WHERE p.org_id = $1 ORDER BY p.created_at DESC LIMIT 300`, [actor.orgId]);
  return { quotations: quotations.map(q => ({ ...q, outstanding: q.total - q.verified })), records };
}

export async function quotationPayments(actor, quotationId) {
  assertCan(actor, 'payments.read');
  const q = await one(`SELECT id, number, revision, total, status FROM quotations WHERE id = $1 AND org_id = $2`, [uuid(quotationId), actor.orgId]);
  if (!q) throw notFound();
  const milestones = await query(
    `SELECT m.*, coalesce((SELECT sum(p.amount) FROM payment_records p WHERE p.milestone_id = m.id AND p.status = 'verified'),0)::bigint AS verified
       FROM payment_milestones m WHERE m.quotation_id = $1 ORDER BY m.sort_order`, [q.id]);
  return { quotation: q, milestones };
}

export async function recordPayment(actor, input, file = null) {
  assertCan(actor, 'payments.record', 'Hanya finance/owner yang mencatat pembayaran.');
  const key = text(input, 'idempotency_key', { required: true, max: 80, label: 'Kunci idempotensi' });
  const quotationId = uuid(field(input, 'quotation_id'), 'Quotation');
  const milestoneId = optionalUuid(field(input, 'milestone_id'));
  const amount = rupiah(input, 'amount', { label: 'Jumlah' });
  if (amount <= 0) throw invalid('Jumlah harus lebih dari 0.');
  const paidDate = date(input, 'paid_date', { required: true, label: 'Tanggal bayar' });
  const method = field(input, 'method');
  if (!METHODS.includes(method)) throw invalid('Metode pembayaran tidak valid.');
  const reference = text(input, 'reference', { max: 200, label: 'Referensi' });
  const note = text(input, 'note', { max: 1000, label: 'Catatan' });
  let evidence = null;
  if (file && typeof file.arrayBuffer === 'function' && file.size > 0) {
    if (file.size > MAX_EVIDENCE) throw invalid('Bukti maksimal 5 MB.');
    const bytes = Buffer.from(await file.arrayBuffer());
    const mime = sniffEvidence(bytes);
    if (!mime) throw invalid('Bukti harus PDF, PNG, JPEG atau WEBP.');
    const name = String(file.name || 'bukti').replace(/[^\w.\- ]+/g, '_').slice(0, 120);
    evidence = { bytes, mime, name, sha256: createHash('sha256').update(bytes).digest('hex') };
  }
  return tx(async t => {
    const [dup] = await t.query('SELECT id FROM payment_records WHERE idempotency_key = $1 AND org_id = $2', [key, actor.orgId]);
    if (dup) return { id: dup.id, already: true };
    const [q] = await t.query(`SELECT id, status FROM quotations WHERE id = $1 AND org_id = $2 FOR UPDATE`, [quotationId, actor.orgId]);
    if (!q) throw notFound('Quotation tidak ditemukan.');
    if (q.status !== 'accepted') throw policy('Pembayaran hanya dicatat untuk quotation yang telah disetujui client.');
    if (milestoneId) {
      const [m] = await t.query('SELECT id FROM payment_milestones WHERE id = $1 AND quotation_id = $2', [milestoneId, q.id]);
      if (!m) throw invalid('Milestone bukan milik quotation ini.');
    }
    let evidenceId = null;
    if (evidence) {
      const [a] = await t.query(`INSERT INTO attachments (org_id, purpose, filename, mime, size, sha256, data, created_by) VALUES ($1,'payment_evidence',$2,$3,$4,$5,$6,$7) RETURNING id`,
        [actor.orgId, evidence.name, evidence.mime, evidence.bytes.length, evidence.sha256, evidence.bytes, actor.userId]);
      evidenceId = a.id;
    }
    const [row] = await t.query(
      `INSERT INTO payment_records (org_id, quotation_id, milestone_id, amount, paid_date, method, reference, evidence_id, status, note, idempotency_key, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'submitted',$9,$10,$11) RETURNING id`,
      [actor.orgId, q.id, milestoneId, amount, paidDate, method, reference, evidenceId, note, key, actor.userId]);
    await audit(t, actor, 'payment.recorded', 'payment_record', row.id, { after: { quotation_id: q.id, amount, paid_date: paidDate, method, has_evidence: Boolean(evidenceId) } });
    return { id: row.id };
  });
}

/** Verification is a separate, explicit step. A screenshot alone never marks a payment verified. */
export async function decidePayment(actor, id, input) {
  assertCan(actor, 'payments.verify', 'Hanya finance/owner yang memverifikasi pembayaran.');
  const decision = field(input, 'decision');
  if (!['verified', 'rejected'].includes(decision)) throw invalid('Keputusan tidak valid.');
  const note = text(input, 'note', { max: 1000, label: 'Catatan' });
  if (decision === 'rejected' && !note) throw invalid('Catat alasan penolakan.');
  const lock = lockVersion(input);
  return tx(async t => {
    const [p] = await t.query('SELECT * FROM payment_records WHERE id = $1 AND org_id = $2 FOR UPDATE', [uuid(id), actor.orgId]);
    if (!p) throw notFound();
    if (p.status === decision) return { id: p.id, already: true }; // idempotent repeat
    if (p.status !== 'submitted') throw policy('Pembayaran ini sudah diputuskan.');
    if (p.created_by === actor.userId && actor.role !== 'owner') throw forbidden('Pencatat pembayaran tidak dapat memverifikasi catatannya sendiri.');
    if (decision === 'verified') {
      const [{ total, verified }] = await t.query(
        `SELECT q.total, coalesce((SELECT sum(amount) FROM payment_records WHERE quotation_id = q.id AND status = 'verified'),0)::bigint AS verified FROM quotations q WHERE q.id = $1 FOR UPDATE`, [p.quotation_id]);
      if (verified + p.amount > total) throw policy('Total pembayaran terverifikasi akan melebihi nilai quotation.');
    }
    assertUpdated(await t.query(
      `UPDATE payment_records SET status = $3, verifier_id = $4, verified_at = now(), note = CASE WHEN $5 = '' THEN note ELSE $5 END, lock_version = lock_version + 1
        WHERE id = $1 AND lock_version = $2 AND status = 'submitted' RETURNING id`, [p.id, lock, decision, actor.userId, note]));
    await audit(t, actor, 'payment.' + decision, 'payment_record', p.id, { before: { status: p.status }, after: { status: decision, amount: p.amount } });
    if (decision === 'verified') await recomputeInvoiceStatus(t, actor, p.quotation_id);
    return { id: p.id };
  });
}

export async function evidenceFile(actor, attachmentId) {
  assertCan(actor, 'payments.read');
  const a = await one(`SELECT id, filename, mime, size, data FROM attachments WHERE id = $1 AND org_id = $2 AND purpose = 'payment_evidence'`, [uuid(attachmentId), actor.orgId]);
  if (!a) throw notFound();
  return a;
}
