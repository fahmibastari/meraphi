// Measurement check in a real browser with a stand-in for Umami, so nothing is sent anywhere.
// Build and serve with a fictitious configuration, then run:
//   UMAMI_SRC=https://umami.test/script.js UMAMI_WEBSITE_ID=00000000-0000-4000-8000-000000000000 npm run build && (same variables) npm run preview
//   npm run check:analytics          with OFF=1 against a normal build: proves that nothing is loaded
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium, expect } from '@playwright/test';
import { copy } from '../src/lib/content.js';
import { analyticsText } from '../src/lib/analytics.js';

const base = process.env.PREVIEW_URL || 'http://127.0.0.1:4180', off = process.env.OFF === '1', passed = [], errors = [];
const check = (id, ok, info) => { assert.ok(ok, id + ' ' + JSON.stringify(info ?? '')); passed.push(id); };
const SECRET = ['Ayu Rahasia', 'Kedai Rahasia', 'isi rahasia 08123456789', 'Rp99 juta'];
const browser = await chromium.launch({ channel: 'chrome' });
/** One visitor. script: 'ok' | 'blocked' | 'slow'. Calls are kept outside the page, so they survive navigation. */
async function visitor({ script = 'ok', init, mobile = false, server = 503 } = {}) {
  const context = await browser.newContext(mobile ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } : {}), page = await context.newPage(), events = [], outside = [];
  await page.exposeFunction('__record', (name, data) => events.push({ name, data }));
  if (init) await page.addInitScript(init);
  // Links to other websites are counted but not opened.
  await context.route(u => !u.href.startsWith(base), async route => {
    outside.push(route.request().url());
    if (!route.request().url().startsWith('https://umami.test/') || script === 'blocked') return route.abort();
    if (script === 'slow') await new Promise(r => setTimeout(r, 700));
    return route.fulfill({ contentType: 'text/javascript', body: 'window.umami={track:(n,d)=>window.__record(n,d)};' });
  });
  // Stand-in for the contact endpoint: accepts the message or is unavailable.
  await page.route('**/api/enquiry/', route => route.fulfill({ status: server, json: server === 201 ? { ok: true, created: true } : { error: { code: 'unavailable' } } }));
  page.on('pageerror', e => errors.push(e.message));
  return { page, events, outside, count: n => events.filter(e => e.name === n).length, go: async p => { await page.goto(base + p, { waitUntil: 'load' }); await page.waitForTimeout(250); }, done: () => context.close() };
}
const stay = page => page.evaluate(() => document.addEventListener('click', e => { if (e.target.closest('a')) e.preventDefault(); }));
async function fill(page, t) {
  await page.getByLabel(t.formName, { exact: true }).fill(SECRET[0]); await page.getByLabel(t.formBusiness, { exact: true }).fill(SECRET[1]); await page.getByLabel(t.formEmail, { exact: true }).fill('ayu@rahasia.test');
  await page.getByLabel(t.formService, { exact: true }).selectOption(t.formOptions[2]); await page.getByLabel(t.formDetails, { exact: true }).fill(SECRET[2]); await page.getByLabel(t.formBudget, { exact: true }).fill(SECRET[3]);
}
const prepare = (page, t) => page.getByRole('button', { name: t.formSubmit, exact: true }).click();
try {
  if (off) {
    const v = await visitor(), t = copy.id;
    for (const p of ['/id/', '/id/services/pembuatan-website/', '/id/pricing/', '/id/privacy/']) await v.go(p);
    check('off-privacy-text', (await v.page.locator('main').innerText()).includes(t.privacySections[0][1]));
    await v.go('/id/contact/'); await fill(v.page, t); await prepare(v.page, t); await expect(v.page.locator('.message-preview')).toBeVisible();
    check('off-nothing-loaded', v.outside.length === 0 && v.events.length === 0 && await v.page.locator('script[data-website-id]').count() === 0, v.outside);
  } else await Promise.all([
    async () => {
      const v = await visitor(), t = copy.id;
      await v.go('/id/services/pembuatan-website/');
      check('service-view-once', v.count('service_view') === 1 && v.events[0].data.service_id === 'services/website' && v.events[0].data.locale === 'id', v.events);
      const set = await v.page.locator('script[data-website-id]').evaluateAll(s => s.map(x => ({ ...x.dataset })));
      check('script-once-with-private-settings', set.length === 1 && set[0].excludeSearch === 'true' && set[0].excludeHash === 'true' && set[0].doNotTrack === 'true', set);
      await v.page.reload(); await v.page.waitForTimeout(250); check('reload-is-a-new-view', v.count('service_view') === 2);
      await v.go('/id/pricing/'); check('pricing-view', v.count('pricing_view') === 1);
      await v.go('/id/work/'); check('no-view-event-elsewhere', v.events.length === 3, v.events);
      await v.go('/id/services/pembuatan-website/'); await stay(v.page);
      await v.page.locator('.detail-masthead .button').click(); await v.page.locator('.contact-strip .button').click(); await v.page.locator('.header-contact').click();
      await expect.poll(() => v.count('contact_cta_click')).toBe(3);
      check('cta-locations', JSON.stringify(v.events.filter(e => e.name === 'contact_cta_click').map(e => e.data.cta_location)) === '["page-masthead","contact-strip","header"]', v.events.slice(-3));
      await v.page.locator('footer a[href^="mailto:"]').click(); await expect.poll(() => v.count('email_click')).toBe(1);
      await v.go('/id/products/phera-pos/'); await stay(v.page); await v.page.locator('.detail-masthead .button').click(); await expect.poll(() => v.count('product_outbound_click')).toBe(1);
      check('product-outbound', v.events.at(-1).data.product_id === 'phera');
      await v.done();
    },
    async () => {
      const v = await visitor({ mobile: true }), t = copy.id;
      await v.go('/id/contact/?service=Uji%20Rahasia&area=1&utm_source=x');
      check('prefill-is-not-a-start', v.count('contact_form_start') === 0);
      await v.page.locator('.enquiry-form').evaluate(f => { f.noValidate = true; f.elements.details.value = ''; }); await prepare(v.page, t); await expect(v.page.locator('.enquiry-form [role=alert]')).toBeVisible();
      check('failed-form-not-counted', v.count('contact_form_prepared') === 0);
      await fill(v.page, t); await prepare(v.page, t); await expect(v.page.locator('.message-preview')).toBeVisible();
      await expect.poll(() => v.count('contact_form_prepared')).toBe(1);
      check('form-start-once', v.count('contact_form_start') === 1);
      check('failed-send-is-not-a-lead', v.count('contact_form_submit') === 0);
      await stay(v.page); await v.page.locator('[data-email=draft]').click(); await expect.poll(() => v.count('email_click')).toBe(1);
      check('draft-click-location', v.events.at(-1).data.cta_location === 'form_draft');
      const sent = JSON.stringify(v.events); check('nothing-personal-sent', ![...SECRET, 'Uji Rahasia', 'utm_', '@'].some(s => sent.includes(s)), v.events);
      check('only-known-fields', v.events.every(e => Object.keys(e.data).every(k => ['locale', 'service_id', 'product_id', 'cta_location', 'area'].includes(k))));
      await v.done();
    },
    async () => {
      const v = await visitor({ server: 201 }), t = copy.en;
      await v.go('/contact/'); await fill(v.page, t); await prepare(v.page, t); await expect(v.page.locator('.message-sent')).toBeVisible();
      await expect.poll(() => v.count('contact_form_submit')).toBe(1); await v.page.waitForTimeout(200);
      check('stored-message-is-one-lead', v.count('contact_form_submit') === 1 && v.count('contact_form_prepared') === 0 && v.events.at(-1).data.area === 2);
      check('nothing-personal-in-lead', !/ahasia|@/.test(JSON.stringify(v.events))); await v.done();
    },
    ...[['gpc', () => Object.defineProperty(navigator, 'globalPrivacyControl', { value: true })], ['dnt', () => Object.defineProperty(navigator, 'doNotTrack', { value: '1' })]].map(([name, init]) => async () => {
      const v = await visitor({ init }); await v.go('/services/api-integration/'); check(name + '-not-counted', v.outside.length === 0 && v.events.length === 0, v.outside); await v.done();
    }),
    async () => {
      const v = await visitor(), a = analyticsText.en; await v.go('/privacy/');
      const words = await v.page.locator('main').innerText(); check('on-privacy-text', words.includes(a.privacy[1]) && !words.includes(copy.en.privacySections[0][1]));
      await v.page.getByRole('button', { name: a.off, exact: true }).click(); await expect(v.page.getByText(a.stateOff)).toBeVisible();
      const before = v.outside.length; await v.go('/services/api-integration/'); check('opt-out-holds', v.count('service_view') === 0 && v.outside.length === before);
      await v.go('/privacy/'); await v.page.getByRole('button', { name: a.on, exact: true }).click(); await v.go('/services/api-integration/'); check('opt-in-again', v.count('service_view') === 1); await v.done();
    },
    async () => {
      const v = await visitor({ script: 'blocked' }), t = copy.en; await v.go('/contact/'); await fill(v.page, t); await prepare(v.page, t);
      await expect(v.page.locator('.message-preview pre')).toContainText(SECRET[0]); check('form-works-when-blocked', true);
      await v.page.locator('footer a[href="/privacy/"]').click(); await expect(v.page).toHaveURL(base + '/privacy/'); check('links-work-when-blocked', true); await v.done();
    },
    async () => { const v = await visitor({ script: 'slow' }); await v.go('/services/api-integration/'); await expect.poll(() => v.count('service_view')).toBe(1); check('late-script-keeps-event', true); await v.done(); },
  ].map(run => run()));
  check('no-page-errors', errors.length === 0, errors);
  const result = { status: 'PASS', mode: off ? 'off' : 'on', checkedOn: new Date().toISOString(), passed };
  const out = resolve(import.meta.dirname, '../internal/evidence/seo'); mkdirSync(out, { recursive: true }); writeFileSync(out + '/analytics-' + result.mode + '.json', JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result));
} catch (e) { console.log('FAIL', e.message); process.exitCode = 1; } finally { await browser.close(); }
