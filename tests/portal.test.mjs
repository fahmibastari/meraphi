// Integration tests against a real PostgreSQL engine (PGlite, in memory).
// Run: npm test  (uses --conditions=react-server so `server-only` resolves as on the server)
import test from 'node:test';
import assert from 'node:assert/strict';

process.env.MERAPHI_PGLITE_DIR = 'memory';
const { query, closeDb } = await import('../src/server/db.js');
const auth = await import('../src/server/auth.js');
const catalog = await import('../src/server/domain/catalog.js');
const rates = await import('../src/server/domain/rates.js');
const admin = await import('../src/server/domain/admin.js');
const clients = await import('../src/server/domain/clients.js');
const estimates = await import('../src/server/domain/estimates.js');
const proposals = await import('../src/server/domain/proposals.js');
const quotations = await import('../src/server/domain/quotations.js');
const payments = await import('../src/server/domain/payments.js');
const maintenance = await import('../src/server/domain/maintenance.js');
const dashboardMod = await import('../src/server/domain/dashboard.js');
const { totpAt } = await import('../src/server/crypto.js');

const PW = 'correct horse battery staple';
const fd = obj => { const f = new FormData(); for (const [k, v] of Object.entries(obj)) f.append(k, v === null || v === undefined ? '' : String(v)); return f; };
const expectStatus = async (promise, status, re) => {
  await assert.rejects(promise, e => { assert.equal(e.status, status, `expected ${status}, got ${e.status}: ${e.message}`); if (re) assert.match(e.message, re); return true; });
};

const actors = {};
async function login(email) { const { token } = await auth.authenticate({ email, password: PW, ip: '10.0.0.' + Math.floor(Math.random() * 200) }); return auth.resolveSession(token); }

test.after(async () => { await closeDb(); });

test('bootstrap owner via one-time invite; no default accounts exist', async () => {
  const [{ n }] = await query('SELECT count(*)::int AS n FROM users');
  assert.equal(n, 0, 'no seeded users or hardcoded passwords');
  const token = await auth.bootstrapOwnerInvite('owner@example.test');
  await expectStatus(auth.acceptInvite({ token, name: 'Owner', password: 'short' }), 400);
  const { token: session } = await auth.acceptInvite({ token, name: 'Owner', password: PW, ip: '127.0.0.1' });
  actors.owner = await auth.resolveSession(session);
  assert.equal(actors.owner.role, 'owner');
  await expectStatus(auth.acceptInvite({ token, name: 'Again', password: PW }), 404); // single use
  await expectStatus(auth.bootstrapOwnerInvite('second@example.test'), 403); // only while no owner exists
});

test('invite-only staff accounts for each role', async () => {
  for (const role of ['commercial', 'finance', 'developer', 'viewer']) {
    const { token } = await auth.createInvite(actors.owner, { email: `${role}@example.test`, role });
    const { token: s } = await auth.acceptInvite({ token, name: role, password: PW });
    actors[role] = await auth.resolveSession(s);
    assert.equal(actors[role].role, role);
  }
  await expectStatus(auth.createInvite(actors.commercial, { email: 'x@example.test', role: 'owner' }), 403);
});

test('login: generic errors, rate limit, session revoke', async () => {
  await expectStatus(auth.authenticate({ email: 'nobody@example.test', password: PW, ip: '1.1.1.1' }), 401, /tidak cocok/);
  for (let i = 0; i < 5; i++) await expectStatus(auth.authenticate({ email: 'viewer@example.test', password: 'wrong password!!', ip: '2.2.2.2' }), 401);
  await expectStatus(auth.authenticate({ email: 'viewer@example.test', password: PW, ip: '2.2.2.3' }), 429);
  const a = await login('developer@example.test');
  await auth.revokeAllSessions(actors.owner, a.userId);
  assert.equal(await auth.resolveSession('not-a-real-token'), null);
  actors.developer = await login('developer@example.test');
});

test('TOTP MFA enrollment and second factor', async () => {
  const fin = await login('finance@example.test');
  const { secret } = await auth.startMfaEnrollment(fin);
  await auth.confirmMfaEnrollment(fin, totpAt(secret, Math.floor(Date.now() / 30000)));
  const { token, mfaRequired } = await auth.authenticate({ email: 'finance@example.test', password: PW, ip: '3.3.3.3' });
  assert.equal(mfaRequired, true);
  assert.equal(await auth.resolveSession(token), null, 'pending session grants no access');
  await expectStatus(auth.completeMfa({ token, code: '000000', ip: '3.3.3.3' }), 401);
  const step = Math.floor(Date.now() / 30000) + 1; // the enrollment step is consumed; use the next window
  const { token: full } = await auth.completeMfa({ token, code: totpAt(secret, step), ip: '3.3.3.3' });
  actors.finance = await auth.resolveSession(full);
  assert.equal(actors.finance.role, 'finance');
});

test('pricing: draft → review → published; only owner publishes; public allowlist', async () => {
  assert.equal((await catalog.publicCatalog('en')).length, 0, 'seed is draft, nothing public');
  const list = await catalog.listServices(actors.commercial);
  const company = list.find(s => s.code === 'company-profile');
  await catalog.submitForReview(actors.commercial, company.open_id);
  await expectStatus(catalog.publishVersion(actors.commercial, company.open_id), 403);
  await expectStatus(catalog.publishVersion(actors.finance, company.open_id), 403);
  await catalog.publishVersion(actors.owner, company.open_id);
  const pub = await catalog.publicCatalog('id');
  assert.equal(pub.length, 1);
  assert.deepEqual(Object.keys(pub[0]).sort(), ['category', 'code', 'currency', 'deliverables', 'description', 'exclusions', 'name', 'priceType', 'publishedAt', 'slug', 'startingPrice', 'unit', 'version'].sort());
  assert.equal(pub[0].startingPrice, 3_500_000);
  // a new draft does not change the published snapshot
  const { versionId } = await catalog.startRevision(actors.commercial, company.id);
  const v = (await catalog.getService(actors.commercial, company.id)).versions.find(x => x.id === versionId);
  await catalog.saveDraft(actors.commercial, versionId, fd({ ...v, deliverables_en: 'a', deliverables_id: 'b', exclusions_en: '', exclusions_id: '', starting_price: '4.000.000', public_visibility: 'on', lock_version: v.lock_version }));
  assert.equal((await catalog.publicCatalog('en'))[0].startingPrice, 3_500_000);
  await expectStatus(catalog.saveDraft(actors.commercial, versionId, fd({ ...v, starting_price: '1', lock_version: v.lock_version })), 409); // stale version
  await expectStatus(catalog.listServices({ permissions: new Set() }), 403);
});

test('rate card approval is versioned; cost rates are owner/finance only', async () => {
  await expectStatus(rates.listRateCards(actors.viewer), 403);
  const [card] = await rates.listRateCards(actors.commercial);
  await expectStatus(rates.approveRateCard(actors.commercial, card.id), 403);
  await expectStatus(rates.approveRateCard(actors.owner, card.id), 422, /berlaku/);
  const { card: c, lines } = await rates.getRateCard(actors.owner, card.id);
  const input = { name: c.name, notes: '', effective_from: '2027-01-01', effective_to: '', lock_version: c.lock_version };
  for (const l of lines) { input['amount_' + l.role_code] = l.amount; input['min_' + l.role_code] = '1'; }
  await rates.saveRateCardDraft(actors.finance, card.id, fd(input));
  await rates.approveRateCard(actors.owner, card.id);
  const approved = await rates.getRateCard(actors.owner, card.id);
  await expectStatus(rates.saveRateCardDraft(actors.owner, card.id, fd({ ...input, lock_version: approved.card.lock_version })), 422);
  await expectStatus(rates.listCostVersions(actors.commercial), 403);
  await expectStatus(rates.listCostVersions(actors.developer), 403);
  assert.equal((await rates.listCostVersions(actors.finance)).length, 0, 'no fictitious cost seed');
});

test('estimate: missing cost ⇒ unknown margin and approval blocked; field visibility per role', async () => {
  const client = await clients.createClient(actors.commercial, fd({ name: 'PT Contoh Uji' }));
  await clients.addContact(actors.commercial, client.id, fd({ name: 'Budi', email: 'budi@example.test', is_billing: 'on' }));
  actors.clientId = client.id;
  const est = await estimates.createEstimate(actors.developer, fd({ client_id: client.id, project_name: 'Portal uji', scope_summary: 'Auth dan dashboard' }));
  let { estimate: e } = await estimates.getEstimate(actors.developer, est.id);
  await estimates.saveEstimate(actors.developer, est.id, fd({ project_name: 'Portal uji', scope_summary: 'Auth dan dashboard', assumptions: '', exclusions: '', lock_version: e.lock_version, line_count: 0, intent: 'add' }));
  ({ estimate: e } = await estimates.getEstimate(actors.developer, est.id));
  const { lines } = await estimates.getEstimate(actors.developer, est.id);
  await estimates.saveEstimate(actors.developer, est.id, fd({ project_name: 'Portal uji', scope_summary: 'Auth dan dashboard', assumptions: '', exclusions: '', lock_version: e.lock_version, line_count: 1,
    line_0_id: lines[0].id, line_0_module: 'Auth', line_0_task: 'Login', line_0_role_code: 'backend', line_0_hours: '40', line_0_quantity: '1' }));
  const devView = await estimates.getEstimate(actors.developer, est.id);
  assert.equal(devView.summary.totalCost, undefined, 'developer does not see cost');
  assert.equal(devView.summary.billingBaseline, undefined, 'developer does not see money');
  assert.equal(devView.lines[0].billing_rate, undefined);
  const ownerView = await estimates.getEstimate(actors.owner, est.id);
  assert.equal(ownerView.summary.costKnown, false);
  assert.equal(ownerView.summary.pricing.marginBp, null, 'unknown, not 0');
  assert.equal(ownerView.summary.billingBaseline, 40 * 175_000);
  await estimates.submitEstimate(actors.developer, est.id);
  await expectStatus(estimates.approveEstimate(actors.owner, est.id), 422, /margin unknown/);
  actors.estimateId = est.id;
});

test('cost rates activated by owner make margin computable after explicit snapshot refresh', async () => {
  const v = await rates.createCostVersion(actors.finance);
  const { version } = await rates.getCostVersion(actors.finance, v.id);
  await rates.saveCostDraft(actors.finance, v.id, fd({ notes: 'uji', effective_from: '2027-01-01', lock_version: version.lock_version, cost_backend: '80.000' }));
  await expectStatus(rates.activateCostVersion(actors.finance, v.id), 403);
  await rates.activateCostVersion(actors.owner, v.id);
  await estimates.returnEstimate(actors.owner, actors.estimateId);
  await estimates.refreshRates(actors.commercial, actors.estimateId);
  const s = (await estimates.getEstimate(actors.owner, actors.estimateId)).summary;
  assert.equal(s.costKnown, true);
  assert.equal(s.labor, 40 * 80_000);
  await estimates.submitEstimate(actors.commercial, actors.estimateId);
  await estimates.approveEstimate(actors.owner, actors.estimateId);
  const csv = await estimates.exportEstimateCsv(actors.developer, actors.estimateId);
  assert.doesNotMatch(csv.body, /cost_rate|total_cost/, 'developer export has no cost columns');
});

test('E2E: commercial drafts quote, owner approves with documented exception, issue, accept, finance verifies DP', async () => {
  const q = await quotations.createQuotation(actors.commercial, fd({ client_id: actors.clientId, title: 'Portal uji', estimate_id: actors.estimateId }));
  let { quotation, lines } = await quotations.getQuotation(actors.commercial, q.id);
  const base = { title: quotation.title, scope_reference: quotation.scope_reference, validity_days: 14, schedule_template: 'standard', warranty_text: 'x', exclusions_text: '', terms_text: 't', notes_internal: 'internal only', billing_contact_id: quotation.billing_contact_id, line_count: lines.length };
  lines.forEach((l, i) => Object.assign(base, { [`line_${i}_description`]: l.description, [`line_${i}_qty`]: '1', [`line_${i}_unit`]: 'paket', [`line_${i}_unit_price`]: '41500000' }));
  await expectStatus(quotations.saveQuotation(actors.commercial, q.id, fd({ ...base, lock_version: quotation.lock_version, discount_rule: 'referral', discount_pct: '30', discount_reason: 'ref' })), 422, /hak client/);
  await expectStatus(quotations.saveQuotation(actors.commercial, q.id, fd({ ...base, lock_version: quotation.lock_version, discount_rule: 'referral', discount_pct: '10', discount_reason: '' })), 400);
  await quotations.saveQuotation(actors.commercial, q.id, fd({ ...base, lock_version: quotation.lock_version, discount_rule: 'founding', discount_pct: '30', discount_reason: 'Founding partner pertama', discount_consideration: 'Studi kasus' }));
  ({ quotation } = await quotations.getQuotation(actors.commercial, q.id));
  assert.equal(quotation.net_amount, 29_050_000);
  await quotations.submitQuotation(actors.commercial, q.id);
  await expectStatus(quotations.approveQuotation(actors.commercial, q.id, fd({})), 403);
  await expectStatus(quotations.approveQuotation(actors.finance, q.id, fd({})), 403);
  await expectStatus(quotations.approveQuotation(actors.owner, q.id, fd({})), 422, /belum disahkan/); // policy still draft
  const pol = await admin.effectivePolicy(actors.owner.orgId);
  await admin.activatePolicy(actors.owner, pol.id);
  await expectStatus(quotations.approveQuotation(actors.owner, q.id, fd({})), 422, /keputusan owner/);
  const r = await quotations.approveQuotation(actors.owner, q.id, fd({ exception_note: 'Diskon founding partner disetujui untuk referensi publik.' }));
  assert.ok(r.exceptions >= 1);
  await expectStatus(quotations.issueQuotation(actors.commercial, q.id), 422, /pajak/);
  const settings = await admin.getSettings(actors.owner.orgId);
  await admin.saveSettings(actors.owner, fd({ ...settings, tax_status: 'non_pkp', tax_rate: '', legal_name: 'Nama Legal Uji', lock_version: settings.version }));
  await quotations.issueQuotation(actors.commercial, q.id);
  assert.equal((await quotations.issueQuotation(actors.commercial, q.id)).already, true, 'issue is idempotent');
  ({ quotation } = await quotations.getQuotation(actors.commercial, q.id));
  assert.equal(quotation.snapshot.totals.total, 29_050_000);
  await expectStatus(quotations.saveQuotation(actors.commercial, q.id, fd({ ...base, lock_version: quotation.lock_version, discount_rule: 'none', discount_pct: '0' })), 422, /revisi/);
  // limited readers: see issued doc, never internal notes or drafts
  const devQ = await quotations.getQuotation(actors.developer, q.id);
  assert.equal(devQ.quotation.notes_internal, undefined);
  assert.equal(devQ.margin, undefined);
  const key = 'accept-' + q.id;
  const acc = { idempotency_key: key, actor_name: 'Budi', channel: 'email', accepted_on: quotation.issue_date };
  await quotations.acceptQuotation(actors.commercial, q.id, fd(acc));
  assert.equal((await quotations.acceptQuotation(actors.commercial, q.id, fd(acc))).already, true);
  // payments
  const { milestones } = await payments.quotationPayments(actors.finance, q.id);
  assert.deepEqual(milestones.map(m => m.amount), [11_620_000, 8_715_000, 8_715_000]);
  await expectStatus(payments.recordPayment(actors.commercial, fd({})), 403);
  const pay = { idempotency_key: 'pay-1', quotation_id: q.id, milestone_id: milestones[0].id, amount: '11.620.000', paid_date: quotation.issue_date, method: 'bank_transfer', reference: 'TRX-1' };
  const p1 = await payments.recordPayment(actors.finance, fd(pay));
  const p1again = await payments.recordPayment(actors.finance, fd(pay));
  assert.equal(p1again.already, true, 'duplicate submit is idempotent');
  const [rec] = (await payments.paymentOverview(actors.finance)).records;
  await expectStatus(payments.decidePayment(actors.finance, p1.id, fd({ decision: 'verified', lock_version: rec.lock_version })), 403, /sendiri/);
  await payments.decidePayment(actors.owner, p1.id, fd({ decision: 'verified', lock_version: rec.lock_version }));
  const ov = (await payments.paymentOverview(actors.finance)).quotations[0];
  assert.equal(ov.outstanding, 29_050_000 - 11_620_000);
  const big = await payments.recordPayment(actors.finance, fd({ ...pay, idempotency_key: 'pay-2', amount: '20.000.000' }));
  const [bigRec] = (await payments.paymentOverview(actors.finance)).records;
  await expectStatus(payments.decidePayment(actors.owner, big.id, fd({ decision: 'verified', lock_version: bigRec.lock_version })), 422, /melebihi/);
  const d = await dashboardMod.dashboard(actors.owner);
  assert.equal(d.outstanding.balance, 29_050_000 - 11_620_000);
  // revision supersedes on issue
  const rev = await quotations.reviseQuotation(actors.commercial, q.id).catch(e => e);
  assert.equal(rev.status, 422, 'accepted quotation is not revised in place');
});

test('evidence uploads are content-sniffed', async () => {
  assert.equal(payments.sniffEvidence(Buffer.from('%PDF-1.7 ...')), 'application/pdf');
  assert.equal(payments.sniffEvidence(Buffer.from('<svg onload=alert(1)>')), null);
  assert.equal(payments.sniffEvidence(Buffer.from([0xff, 0xd8, 0xff, 0xe0])), 'image/jpeg');
});

test('proposal workflow and limited visibility; IDOR returns 404', async () => {
  const p = await proposals.createProposal(actors.commercial, fd({ client_id: actors.clientId, title: 'Proposal uji', estimate_id: actors.estimateId }));
  await expectStatus(proposals.getProposal(actors.viewer, p.id), 404, /tidak ditemukan/);
  await expectStatus(proposals.submitProposal(actors.commercial, p.id), 422, /Solusi/);
  const { proposal } = await proposals.getProposal(actors.commercial, p.id);
  const input = { title: proposal.title, valid_until: '', lock_version: proposal.lock_version };
  for (const [k] of proposals.PROPOSAL_SECTIONS) input['s_' + k] = proposal.sections[k] ?? '';
  input.s_solution = '<script>alert(1)</script> Portal internal';
  await proposals.saveProposal(actors.commercial, p.id, fd(input));
  await proposals.submitProposal(actors.commercial, p.id);
  await expectStatus(proposals.approveProposal(actors.finance, p.id), 403);
  await proposals.approveProposal(actors.owner, p.id);
  await proposals.shareProposal(actors.commercial, p.id);
  const doc = await proposals.proposalDocument(actors.viewer, p.id);
  assert.equal(doc.draft, false);
  assert.ok(!JSON.stringify(doc.doc).includes('cost'), 'no internal costing in proposal output');
  await expectStatus(proposals.getProposal(actors.owner, '00000000-0000-4000-8000-000000000000'), 404);
  await expectStatus(quotations.getQuotation(actors.owner, 'not-a-uuid'), 404);
});

test('maintenance: bonus requires cap/exclusions/internal cost; usage tracked; publish owner-only', async () => {
  const plans = await maintenance.listPlans(actors.commercial);
  const business = plans.find(p => p.code === 'business');
  await expectStatus(maintenance.setPlanStatus(actors.commercial, business.id, 'published'), 403);
  await expectStatus(maintenance.createContract(actors.commercial, fd({ client_id: actors.clientId, plan_id: business.id, start_date: '2027-01-01', months: 6, is_bonus: 'on' })), 400);
  const k = await maintenance.createContract(actors.commercial, fd({ client_id: actors.clientId, plan_id: business.id, start_date: '2027-01-31', months: 6, is_bonus: 'on', bonus_cap_hours: '2', bonus_exclusions: 'Fitur baru', bonus_internal_cost: '500000' }));
  const { contract } = await maintenance.getContract(actors.owner, k.id);
  assert.equal(contract.end_date, '2027-07-30');
  assert.equal((await maintenance.getContract(actors.viewer, k.id)).contract.bonus_internal_cost, undefined);
  await maintenance.logUsage(actors.commercial, k.id, fd({ work_date: '2027-02-01', hours: '1,5', severity: 'P3', description: 'Perbaikan minor' }));
  assert.equal((await maintenance.getContract(actors.owner, k.id)).monthly[0].hours_c, 150);
});

test('last owner cannot be demoted; audit trail redacts secrets', async () => {
  const { members } = await admin.listMembers(actors.owner);
  const ownerM = members.find(m => m.role === 'owner');
  await expectStatus(admin.updateMember(actors.owner, ownerM.id, fd({ role: 'viewer' })), 422);
  const { rows } = await admin.listAudit(actors.owner);
  assert.ok(rows.length > 20);
  assert.ok(!JSON.stringify(rows).includes(PW));
  const cost = rows.find(r => r.action === 'cost_rates.draft_saved');
  assert.ok(!JSON.stringify(cost.after).includes('80000'), 'cost amounts are not copied into the audit log');
  await expectStatus(admin.listAudit(actors.finance), 403);
});
