// Portal end-to-end check through the real UI (Chrome via Playwright) against a running preview
// that uses a throwaway database. Usage:
//   MERAPHI_PGLITE_DIR=.data/e2e npm run portal:bootstrap-owner -- owner@e2e.test   (copy the token)
//   MERAPHI_PGLITE_DIR=.data/e2e MERAPHI_ALLOW_PGLITE=1 npm run preview
//   OWNER_INVITE=<token> node scripts/portal-browser-check.mjs
// All data created here is test data in a disposable database.
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { chromium, expect } from '@playwright/test';

const root = resolve(import.meta.dirname, '..'), base = process.env.PREVIEW_URL || 'http://127.0.0.1:4180';
const shots = join(root, 'internal/evidence/portal'); mkdirSync(shots, { recursive: true });
const PW = 'e2e-only-passphrase-2026', checks = [], errors = [], result = { checkedOn: new Date().toISOString(), base, published: false };
const check = (id, ok) => { assert.ok(ok, id); checks.push(id); console.log('✓', id); };
const token = process.env.OWNER_INVITE; if (!token) throw Error('Set OWNER_INVITE');

const browser = await chromium.launch({ channel: 'chrome' });
async function session(name) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await context.newPage();
  page.on('dialog', d => d.accept());
  page.on('pageerror', e => errors.push(`${name}: ${e.message}`));
  page.on('console', m => { if (m.type() === 'error' && !/404 \(Not Found\)|401 \(Unauthorized\)/.test(m.text())) errors.push(`${name} ${page.url()}: ${m.text()}`); });
  return page;
}
const ok = async (page, text) => expect(page.locator('.form-ok, .notice-ok').filter({ hasText: text }).first()).toBeVisible();
const openAll = page => page.evaluate(() => document.querySelectorAll('main details').forEach(d => { d.open = true; }));
const shot = async (page, file, full = true) => page.screenshot({ path: join(shots, file), fullPage: full });
async function acceptInvite(page, url, name) {
  await page.goto(url);
  await page.fill('#name', name); await page.fill('#password', PW); await page.fill('#confirm', PW);
  await page.click('button:has-text("Aktifkan akun")');
  await page.waitForURL(/\/internal\/account\/\?welcome=1/);
}
async function invite(owner, email, role) {
  await owner.goto(base + '/internal/settings/'); await openAll(owner);
  const form = owner.locator('form').filter({ has: owner.locator('button:has-text("Buat undangan")') });
  await form.locator('[name=email]').fill(email); await form.locator('[name=role]').selectOption(role);
  await form.locator('button:has-text("Buat undangan")').click();
  const code = await form.locator('.reveal code').innerText();
  return code.trim();
}

try {
  const owner = await session('owner');
  await acceptInvite(owner, `${base}/internal/invite/${token}/`, 'Owner Uji');
  check('owner-invite-accepted', true);
  await owner.goto(base + '/internal/');
  await shot(owner, 'dashboard-initial-1440.png');
  check('dashboard-setup-checklist', await owner.locator('text=Status pajak').count() > 0);

  // Owner gates: legal identity + tax status, policy activation, publish one price
  await owner.goto(base + '/internal/settings/'); await openAll(owner);
  await owner.fill('[name=legal_name]', 'Penerbit Uji (data uji)');
  await owner.selectOption('[name=tax_status]', 'non_pkp');
  await owner.click('button:has-text("Simpan pengaturan")'); await ok(owner, 'Pengaturan disimpan');
  check('settings-saved', true);
  await owner.goto(base + '/internal/policies/');
  await owner.locator('main a[href^="/internal/policies/"]').first().click();
  await owner.click('button:has-text("Aktifkan (owner)")');
  await expect(owner.locator('.chip', { hasText: 'Aktif' }).first()).toBeVisible();
  check('policy-activated', true);
  await owner.goto(base + '/internal/services/');
  await owner.click('a:has-text("company-profile")');
  await owner.click('button:has-text("Ajukan review")');
  await owner.click('button:has-text("Setujui & terbitkan")');
  await expect(owner.locator('text=terbit v1').first()).toBeVisible();
  check('price-published', true);
  for (const [path, text] of [['/pricing/', 'Company profile'], ['/id/pricing/', 'Mulai']]) {
    await owner.goto(base + path);
    await expect(owner.locator('.pricing-row').first()).toContainText(text);
    check('public-pricing:' + path, (await owner.locator('.pricing-row').count()) === 1);
  }
  await shot(owner, 'pricing-en-1440.png');
  await owner.setViewportSize({ width: 360, height: 800 }); await owner.goto(base + '/id/pricing/'); await shot(owner, 'pricing-id-360.png'); await owner.setViewportSize({ width: 1440, height: 1000 });

  // Staff invites
  const commercial = await session('commercial'), finance = await session('finance'), developer = await session('developer');
  await acceptInvite(commercial, await invite(owner, 'commercial@e2e.test', 'commercial'), 'Commercial Uji');
  await acceptInvite(finance, await invite(owner, 'finance@e2e.test', 'finance'), 'Finance Uji');
  await acceptInvite(developer, await invite(owner, 'developer@e2e.test', 'developer'), 'Developer Uji');
  check('staff-invited', true);

  // Role boundaries enforced server-side (pages answer 404)
  for (const [page, path] of [[finance, '/internal/settings/'], [commercial, '/internal/cost-rates/'], [developer, '/internal/payments/'], [developer, '/internal/audit/'], [commercial, '/internal/audit/']]) {
    const r = await page.goto(base + path);
    check(`forbidden:${path}`, r.status() === 404 && /tidak ditemukan/i.test(await page.locator('h1').innerText()));
  }
  check('developer-nav-has-no-money', !(await developer.locator('nav >> text=Pembayaran').count()));

  // Commercial: client + billing contact, quotation draft
  await commercial.goto(base + '/internal/clients/'); await openAll(commercial);
  await commercial.fill('[name=name]', 'PT Klien Uji (data uji)');
  await commercial.click('button:has-text("Simpan client")');
  await commercial.waitForURL(/\/internal\/clients\/[0-9a-f-]+\/$/);
  const contact = commercial.locator('form').filter({ has: commercial.locator('button:has-text("Tambah kontak")') });
  await openAll(commercial); await contact.locator('[name=name]').fill('Budi Uji'); await contact.locator('[name=email]').fill('budi@e2e.test'); await contact.locator('[name=is_billing]').check();
  await contact.locator('button:has-text("Tambah kontak")').click(); await expect(commercial.locator('td', { hasText: 'Budi Uji' })).toBeVisible();
  await commercial.goto(base + '/internal/quotations/'); await openAll(commercial);
  await commercial.selectOption('[name=client_id]', { label: 'PT Klien Uji (data uji)' });
  await commercial.fill('[name=title]', 'Company profile — uji');
  await commercial.click('button:has-text("Buat draft quotation")');
  await commercial.waitForURL(/\/internal\/quotations\/[0-9a-f-]+\/$/);
  const qUrl = commercial.url();
  await openAll(commercial); await commercial.click('button:has-text("Tambah baris")');
  await openAll(commercial); await commercial.locator('[name=line_0_description]').fill('Company profile 5 halaman');
  await commercial.locator('[name=line_0_unit_price]').fill('3.500.000');
  await commercial.click('button:has-text("Simpan quotation")'); await ok(commercial, 'Quotation disimpan');
  await expect(commercial.locator('body')).toContainText('1.400.000'); // 40% DP computed server-side
  check('quotation-saved-with-schedule', true);
  await commercial.click('button:has-text("Ajukan review")');
  await expect(commercial.locator('.chip', { hasText: 'Review' }).first()).toBeVisible();
  check('commercial-cannot-approve', !(await commercial.locator('button:has-text("Setujui quotation")').count()));

  // Owner approves with a documented exception (no estimate ⇒ margin unknown), then issues
  await owner.goto(qUrl);
  await shot(owner, 'quotation-review-owner-1440.png');
  await openAll(owner); await owner.fill('[name=exception_note]', 'Uji: margin unknown karena tanpa estimate, disetujui sebagai pengecualian tercatat.');
  await owner.click('button:has-text("Setujui quotation")');
  await expect(owner.locator('.chip', { hasText: 'Disetujui' }).first()).toBeVisible();
  await owner.click('button:has-text("Terbitkan")');
  await expect(owner.locator('.chip', { hasText: 'Terbit' }).first()).toBeVisible();
  check('quotation-approved-and-issued', true);
  check('issued-is-read-only', !(await owner.locator('button:has-text("Simpan quotation")').count()));

  // Commercial records client acceptance
  await commercial.goto(qUrl);
  await openAll(commercial); await commercial.fill('[name=actor_name]', 'Budi Uji');
  await commercial.click('button:has-text("Catat persetujuan")');
  await expect(commercial.locator('.chip', { hasText: 'Diterima' }).first()).toBeVisible();
  check('acceptance-recorded', true);
  const id = qUrl.match(/quotations\/([0-9a-f-]+)\//)[1];
  await commercial.goto(`${base}/internal/print/quotations/${id}/`);
  await expect(commercial.locator('.doc')).toContainText('3.500.000');
  check('print-has-no-internal-notes', !(await commercial.locator('.doc').innerText()).match(/margin|cost rate|catatan internal/i));
  await shot(commercial, 'quotation-print-1440.png');

  // Finance records DP, owner verifies (recorder cannot self-verify)
  await finance.goto(base + '/internal/payments/'); await openAll(finance);
  const pay = finance.locator('form').filter({ has: finance.locator('button:has-text("Catat (menunggu verifikasi)")') });
  await pay.locator('[name=quotation_id]').selectOption({ index: 1 });
  const milestone = await pay.locator('[name=milestone_id] option[value]:not([value=""])').first().getAttribute('value');
  await pay.locator('[name=milestone_id]').selectOption(milestone);
  await pay.locator('[name=amount]').fill('1.400.000');
  await pay.locator('[name=reference]').fill('TRX-UJI-1');
  await pay.locator('[name=evidence]').setInputFiles({ name: 'bukti.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n% test evidence\n') });
  await pay.locator('button:has-text("Catat (menunggu verifikasi)")').click();
  await expect(finance.locator('.chip', { hasText: 'Menunggu verifikasi' }).first()).toBeVisible();
  check('payment-recorded-submitted', true);
  await owner.goto(base + '/internal/payments/');
  await owner.click('button[name=decision][value=verified]');
  await expect(owner.locator('.chip', { hasText: 'Terverifikasi' }).first()).toBeVisible();
  check('payment-verified-by-owner', true);
  const evidence = await owner.locator('a[href*="/internal/payments/evidence/"]').first().getAttribute('href');
  const ev = await owner.request.get(base + evidence);
  check('evidence-download-private', ev.status() === 200 && /no-store/.test(ev.headers()['cache-control']) && /attachment/.test(ev.headers()['content-disposition']));
  check('evidence-requires-session', (await (await browser.newContext()).request.get(base + evidence, { maxRedirects: 0 })).status() !== 200);
  await owner.goto(base + '/internal/');
  await expect(owner.locator('body')).toContainText('2.100.000'); // outstanding verified balance 3.5M − 1.4M
  check('dashboard-outstanding-from-real-data', true);
  await shot(owner, 'dashboard-after-flow-1440.png');

  // Developer estimates effort without seeing money
  await developer.goto(base + '/internal/estimates/'); await openAll(developer);
  await developer.selectOption('[name=client_id]', { label: 'PT Klien Uji (data uji)' });
  await developer.fill('[name=project_name]', 'Estimasi uji');
  await developer.click('button[type=submit]:has-text("Buat")');
  await developer.waitForURL(/\/internal\/estimates\/[0-9a-f-]+\/$/);
  await developer.click('button[name=intent][value=add]');
  await openAll(developer); await developer.locator('[name=line_0_hours]').fill('12');
  await developer.locator('[name=line_0_task]').fill('Halaman beranda');
  await developer.click('button:has-text("Simpan")');
  await ok(developer, 'Estimate disimpan');
  check('developer-sees-no-money', !(await developer.locator('main').innerText()).match(/Rp\s?\d/));
  await shot(developer, 'estimate-developer-1440.png');
  const estUrl = developer.url();
  await owner.goto(estUrl);
  await shot(owner, 'estimate-owner-1440.png');
  check('owner-sees-margin-unknown', /unknown|belum/i.test(await owner.locator('main').innerText()));
  await owner.setViewportSize({ width: 390, height: 844 });
  for (const [path, file] of [['/internal/', 'dashboard-390.png'], [estUrl.replace(base, ''), 'estimate-owner-390.png'], [qUrl.replace(base, ''), 'quotation-390.png'], ['/internal/payments/', 'payments-390.png']]) {
    await owner.goto(base + path); await shot(owner, file);
    const overflow = await owner.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    check('mobile-no-page-overflow:' + path, overflow <= 1);
  }

  // Session revoke takes effect immediately
  await owner.setViewportSize({ width: 1440, height: 1000 });
  await owner.goto(base + '/internal/settings/'); await openAll(owner);
  const devRow = owner.locator('tr', { hasText: 'developer@e2e.test' });
  await devRow.locator('button:has-text("Cabut sesi")').click();
  await ok(owner, 'Semua sesi pengguna dicabut');
  await developer.goto(base + '/internal/');
  await developer.waitForURL(/\/internal\/login\//);
  check('revoked-session-logged-out', true);

  // Public contact form → inbox → client, with the real endpoint and database
  const visitor = await session('visitor');
  await visitor.goto(base + '/id/contact/?service=Aplikasi%20kasir&area=2');
  await visitor.fill('#brief-name', 'Ayu <b>Uji</b>'); await visitor.fill('#brief-email', 'ayu@example.test'); await visitor.fill('#brief-business', 'Kedai Uji');
  await visitor.locator('#brief-details').press('End'); await visitor.locator('#brief-details').pressSequentially('Catat pesanan.');
  await visitor.click('.enquiry-form button[type=submit]');
  await expect(visitor.locator('.message-sent')).toBeVisible();
  await visitor.setViewportSize({ width: 390, height: 844 }); await visitor.screenshot({ path: join(shots, 'contact-sent-390.png') });
  check('contact-form-stored', true);
  const cross = await fetch(base + '/api/enquiry/', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://evil.test' }, body: '{}' });
  const none = await fetch(base + '/api/enquiry/', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
  const plain = await fetch(base + '/api/enquiry/', { method: 'POST', headers: { 'content-type': 'text/plain', origin: base }, body: '{}' });
  const broken = await fetch(base + '/api/enquiry/', { method: 'POST', headers: { 'content-type': 'application/json', origin: base }, body: '{"name":' });
  const large = await fetch(base + '/api/enquiry/', { method: 'POST', headers: { 'content-type': 'application/json', origin: base }, body: JSON.stringify({ details: 'x'.repeat(20000) }) });
  const get = await fetch(base + '/api/enquiry/');
  check('contact-endpoint-refuses', [cross, none, plain, broken, large, get].map(r => r.status).join() === '403,403,415,400,413,405');
  await owner.goto(base + '/internal/');
  await owner.click('a:has-text("1 pesan baru")');
  await owner.click('td a:has-text("Ayu")');
  const inbox = await owner.locator('main').innerText();
  check('inbox-shows-message-as-text', inbox.includes('Ayu <b>Uji</b>') && inbox.includes('Catat pesanan.') && inbox.includes('Aplikasi operasional') && inbox.includes('ayu@example.test'));
  check('reply-link', (await owner.locator('a:has-text("Balas lewat email")').getAttribute('href')).startsWith('mailto:ayu%40example.test?subject=Re'));
  await shot(owner, 'enquiry-1440.png');
  await owner.selectOption('[name=status]', 'replied'); await owner.click('button:has-text("Simpan")'); await ok(owner, 'Pesan diperbarui');
  const enquiryUrl = owner.url();
  await owner.click('button:has-text("Jadikan client")'); await owner.waitForURL(/\/internal\/clients\/[0-9a-f-]+\/$/);
  check('enquiry-becomes-client', (await owner.locator('main').innerText()).includes('ayu@example.test'));
  await owner.setViewportSize({ width: 390, height: 844 }); await owner.goto(enquiryUrl); await shot(owner, 'enquiry-390.png');
  check('enquiry-mobile-no-overflow', await owner.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 1);
  await owner.click('button:has-text("Hapus permanen")'); await owner.waitForURL(/deleted=1/);
  check('enquiry-deleted', (await owner.locator('main').innerText()).includes('Belum ada pesan'));

  check('no-browser-or-csp-errors', errors.length === 0 || (() => { throw Error(errors.join('\n')); })());
  result.status = 'PASS';
} catch (e) {
  result.status = 'FAIL'; result.error = e.message; result.browserErrors = errors; process.exitCode = 1;
} finally {
  await browser.close();
  result.checks = checks;
  writeFileSync(join(root, 'internal/evidence/portal-browser-check.json'), JSON.stringify(result, null, 2));
  console.log(JSON.stringify({ status: result.status, checks: checks.length, error: result.error }, null, 1));
}
