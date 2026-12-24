// Invoices (per milestone) and receipts (per verified payment): numbering, immutability, void, RBAC, paid rule.
import test from 'node:test';
import assert from 'node:assert/strict';

process.env.MERAPHI_PGLITE_DIR = 'memory';
const { query, closeDb } = await import('../src/server/db.js');
const auth = await import('../src/server/auth.js');
const admin = await import('../src/server/domain/admin.js');
const clients = await import('../src/server/domain/clients.js');
const quotations = await import('../src/server/domain/quotations.js');
const payments = await import('../src/server/domain/payments.js');
const invoices = await import('../src/server/domain/invoices.js');
const { terbilang } = await import('../src/lib/commercial/money.js');

const PW = 'correct horse battery staple';
const fd = obj => { const f = new FormData(); for (const [k, v] of Object.entries(obj)) f.append(k, v === null || v === undefined ? '' : String(v)); return f; };
const expectStatus = async (promise, status, re) => {
  await assert.rejects(promise, e => { assert.equal(e.status, status, `expected ${status}, got ${e.status}: ${e.message}`); if (re) assert.match(e.message, re); return true; });
};
const A = {};
let quotationId, milestones;

test.after(() => closeDb());

test('terbilang: Indonesian amount in words', () => {
  assert.equal(terbilang(0), 'nol rupiah');
  assert.equal(terbilang(11), 'sebelas rupiah');
  assert.equal(terbilang(115), 'seratus lima belas rupiah');
  assert.equal(terbilang(1000), 'seribu rupiah');
  assert.equal(terbilang(1_001_000), 'satu juta seribu rupiah');
  assert.equal(terbilang(2_100_000), 'dua juta seratus ribu rupiah');
  assert.equal(terbilang(12_500_750), 'dua belas juta lima ratus ribu tujuh ratus lima puluh rupiah');
  assert.equal(terbilang(1_000_000_000), 'satu miliar rupiah');
  assert.throws(() => terbilang(-1), RangeError);
});

test('setup: accepted quotation with three milestones', async () => {
  const token = await auth.bootstrapOwnerInvite('owner@inv.test');
  A.owner = await auth.resolveSession((await auth.acceptInvite({ token, name: 'Owner', password: PW, ip: '127.0.0.1' })).token);
  for (const role of ['commercial', 'finance', 'developer']) {
    const { token: t } = await auth.createInvite(A.owner, { email: `${role}@inv.test`, role });
    A[role] = await auth.resolveSession((await auth.acceptInvite({ token: t, name: role, password: PW })).token);
  }
  const client = await clients.createClient(A.commercial, fd({ name: 'PT Klien Invoice', address: 'Jl. Uji 1' }));
  await clients.addContact(A.commercial, client.id, fd({ name: 'Sari', email: 'sari@example.test', is_billing: 'on' }));
  const pol = await admin.effectivePolicy(A.owner.orgId);
  await admin.activatePolicy(A.owner, pol.id);
  const s = await admin.getSettings(A.owner.orgId);
  await admin.saveSettings(A.owner, fd({ ...s, tax_status: 'non_pkp', tax_rate: '', legal_name: 'Nama Legal Uji', payment_instructions: 'BCA 123 a.n. Nama Legal Uji', lock_version: s.version }));

  const q = await quotations.createQuotation(A.commercial, fd({ client_id: client.id, title: 'Website uji' }));
  let { quotation } = await quotations.getQuotation(A.commercial, q.id);
  await quotations.saveQuotation(A.commercial, q.id, fd({
    title: quotation.title, scope_reference: '', validity_days: 14, schedule_template: 'standard', warranty_text: '', exclusions_text: '', terms_text: 't',
    notes_internal: '', billing_contact_id: quotation.billing_contact_id ?? '', discount_rule: 'none', discount_pct: '0', lock_version: quotation.lock_version,
    line_count: 1, line_0_description: 'Company profile', line_0_qty: '1', line_0_unit: 'paket', line_0_unit_price: '10000000' }));
  await quotations.submitQuotation(A.commercial, q.id);
  await quotations.approveQuotation(A.owner, q.id, fd({ exception_note: 'Tanpa estimate; harga mengikuti harga mulai yang terbit.' }));
  await quotations.issueQuotation(A.commercial, q.id);
  ({ quotation } = await quotations.getQuotation(A.commercial, q.id));
  await quotations.acceptQuotation(A.commercial, q.id, fd({ idempotency_key: 'acc-inv', actor_name: 'Sari', channel: 'email', accepted_on: quotation.issue_date }));
  quotationId = q.id;
  ({ milestones } = await payments.quotationPayments(A.finance, q.id));
  assert.deepEqual(milestones.map(m => m.amount), [4_000_000, 3_000_000, 3_000_000]);
});

test('RBAC: finance/owner issue; commercial reads only; developer has no access', async () => {
  await expectStatus(invoices.issueInvoice(A.commercial, milestones[0].id, fd({})), 403);
  await expectStatus(invoices.issueInvoice(A.developer, milestones[0].id, fd({})), 403);
  await expectStatus(invoices.listInvoices(A.developer), 403);
  await expectStatus(invoices.invoiceDocument(A.developer, '00000000-0000-0000-0000-000000000000'), 403);
  assert.deepEqual((await invoices.listInvoices(A.commercial)).invoices, []);
});

test('issue invoice: numbered, snapshot frozen, idempotent per milestone, due date validated', async () => {
  await expectStatus(invoices.issueInvoice(A.finance, milestones[0].id, fd({ due_date: '2000-01-01' })), 400, /Jatuh tempo/);
  const r1 = await invoices.issueInvoice(A.finance, milestones[0].id, fd({}));
  const again = await invoices.issueInvoice(A.finance, milestones[0].id, fd({}));
  assert.equal(again.already, true);
  assert.equal(again.id, r1.id);
  const r2 = await invoices.issueInvoice(A.owner, milestones[1].id, fd({}));
  const doc1 = await invoices.invoiceDocument(A.commercial, r1.id);
  const doc2 = await invoices.invoiceDocument(A.commercial, r2.id);
  const year = doc1.issue_date.slice(0, 4);
  assert.equal(doc1.number, `MR-INV-${year}-0001`);
  assert.equal(doc2.number, `MR-INV-${year}-0002`);
  assert.equal(doc1.amount, 4_000_000);
  assert.equal(doc1.tax_amount, 0, 'non-PKP: no tax line');
  assert.equal(doc1.snapshot.issuer.legal_name, 'Nama Legal Uji');
  assert.equal(doc1.snapshot.issuer.payment_instructions, 'BCA 123 a.n. Nama Legal Uji');
  assert.equal(doc1.snapshot.client.name, 'PT Klien Invoice');
  assert.match(doc1.snapshot.quotation.number, /^MR-Q-\d{4}-\d{4}$/);
  // later settings changes do not alter an issued invoice
  const s = await admin.getSettings(A.owner.orgId);
  await admin.saveSettings(A.owner, fd({ ...s, tax_rate: '', legal_name: 'Nama Baru', payment_instructions: 'lain', lock_version: s.version }));
  assert.equal((await invoices.invoiceDocument(A.finance, r1.id)).snapshot.issuer.legal_name, 'Nama Legal Uji');
  const [{ n }] = await query(`SELECT count(*)::int AS n FROM audit_events WHERE action = 'invoice.issued'`);
  assert.equal(n, 2);
});

test('void: reason required, owner/finance only, frees the milestone for a new number', async () => {
  const { invoices: list } = await invoices.listInvoices(A.finance);
  const inv2 = list.find(i => i.number.endsWith('0002'));
  await expectStatus(invoices.voidInvoice(A.commercial, inv2.id, fd({ void_reason: 'salah tanggal', lock_version: inv2.lock_version })), 403);
  await expectStatus(invoices.voidInvoice(A.finance, inv2.id, fd({ void_reason: '', lock_version: inv2.lock_version })), 400);
  await expectStatus(invoices.voidInvoice(A.finance, inv2.id, fd({ void_reason: 'salah tanggal', lock_version: inv2.lock_version + 5 })), 409);
  await invoices.voidInvoice(A.finance, inv2.id, fd({ void_reason: 'Jatuh tempo salah', lock_version: inv2.lock_version }));
  const voided = await invoices.invoiceDocument(A.finance, inv2.id);
  assert.equal(voided.status, 'void');
  assert.equal(voided.void_reason, 'Jatuh tempo salah');
  const re = await invoices.issueInvoice(A.finance, milestones[1].id, fd({}));
  const reDoc = await invoices.invoiceDocument(A.finance, re.id);
  assert.match(reDoc.number, /-0003$/, 'numbers are never reused');
});

test('receipt only for a verified payment; paid status follows cumulative verified payments', async () => {
  const p = await payments.recordPayment(A.finance, fd({ idempotency_key: 'inv-pay-1', quotation_id: quotationId, milestone_id: milestones[0].id, amount: '4.000.000', paid_date: '2026-12-01', method: 'bank_transfer', reference: 'TRX-9' }));
  await expectStatus(invoices.issueReceipt(A.finance, p.id), 422, /diverifikasi/);
  let { invoices: list } = await invoices.listInvoices(A.finance);
  assert.equal(list.find(i => i.number.endsWith('0001')).status, 'issued');
  const [rec] = (await payments.paymentOverview(A.finance)).records;
  await payments.decidePayment(A.owner, p.id, fd({ decision: 'verified', lock_version: rec.lock_version }));
  ({ invoices: list } = await invoices.listInvoices(A.finance));
  assert.equal(list.find(i => i.number.endsWith('0001')).status, 'paid', 'first invoice covered');
  assert.equal(list.find(i => i.number.endsWith('0003')).status, 'issued', 'second invoice not yet covered');
  await expectStatus(invoices.issueReceipt(A.commercial, p.id), 403);
  const k = await invoices.issueReceipt(A.finance, p.id);
  assert.equal((await invoices.issueReceipt(A.finance, p.id)).already, true);
  const kdoc = await invoices.receiptDocument(A.commercial, k.id);
  assert.match(kdoc.number, /^MR-KW-\d{4}-0001$/);
  assert.equal(kdoc.amount, 4_000_000);
  assert.equal(kdoc.snapshot.invoice_number.endsWith('0001'), true);
  // a paid invoice cannot be voided
  const paid = list.find(i => i.number.endsWith('0001'));
  await expectStatus(invoices.voidInvoice(A.owner, paid.id, fd({ void_reason: 'coba batal', lock_version: paid.lock_version })), 422, /lunas/);
});
