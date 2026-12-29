// Public-site regression check against a running server (npm run build && npm run preview).
// The site now runs on the Next.js server runtime: public pages are prerendered, /pricing reads the
// published snapshot per request, and /internal is private. PREVIEW_URL defaults to http://127.0.0.1:4180.
import assert from 'node:assert/strict';
import { readdirSync, existsSync, writeFileSync } from 'node:fs';
import { resolve, join, relative } from 'node:path';
import { projects } from '../src/lib/projects.js';
import { copy, pathFor } from '../src/lib/content.js';
import { routes } from '../src/lib/routes.js';
import { detailPages, detailLabels } from '../src/lib/pages.js';
import { articles, insightsHub } from '../src/lib/insights.js';
import { coreSeo, projectSeo } from '../src/lib/seo.js';
import { analyticsText } from '../src/lib/analytics.js';

const root = resolve(import.meta.dirname, '..'), base = process.env.PREVIEW_URL || 'http://127.0.0.1:4180';
const results = [];
const check = (id, ok) => { assert.ok(ok, id); results.push(id); };
const walk = p => readdirSync(p, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(join(p, e.name)) : [join(p, e.name)]);
const get = async path => { const r = await fetch(base + path, { redirect: 'manual' }); return { status: r.status, headers: r.headers, text: await r.text() }; };

const titles = new Set(), assets = new Map();
for (const locale of ['en', 'id']) for (const route of routes) {
  const url = pathFor(locale, route), { status, text: html } = await get(url);
  check('route:' + url, status === 200);
  check('lang:' + url, html.includes('<html lang="' + locale + '"'));
  const title = html.match(/<title>(.*?)<\/title>/)?.[1];
  check('unique-title:' + url, title && !titles.has(title)); titles.add(title);
  check('description:' + url, /<meta name="description" content="[^"]+"/.test(html));
  check('single-h1:' + url, (html.match(/<h1(?:\s|>)/g) ?? []).length === 1);
  check('language-alternates:' + url, html.includes('hrefLang="en"') && html.includes('hrefLang="id"'));
  const stripped = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');
  for (const m of stripped.matchAll(/(?:href|src)="(\/[^"?#]*)(?:[?#][^"]*)?"/g)) assets.set(decodeURIComponent(m[1]), url);
  check('no-private-notes:' + url, !/C:\\|D:\\|localhost|internal\/|TODO|Lorem ipsum|placeholder-client/.test(stripped));
  check('no-portal-promotion:' + url, !/href="\/internal/.test(html));
  check('no-internal-pricing-fields:' + url, !/cost_rate|billing_rate|margin_bp|discount_rules|minimum_margin/.test(html));
}
for (const [path, from] of assets) { const r = await fetch(base + path, { method: 'HEAD' }); check('asset:' + from + ':' + path, r.status === 200); }
for (const file of walk(join(root, 'public'))) check('public-file:' + relative(root, file), !/(^|[\/\\])(internal|node_modules|\.env[^\/\\]*|AGENTS\.md|\.data)([\/\\]|$)/.test(relative(join(root, 'public'), file)));
for (const p of projects) for (const locale of ['en', 'id']) for (const field of ['summary', 'title', 'context', 'contribution', 'scope', 'note', 'role', 'type']) check('translation:' + p.id + ':' + locale + ':' + field, Boolean(p[field][locale]?.length));
function shape(value) { if (Array.isArray(value)) return value.map(shape); if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map(k => [k, shape(value[k])])); return typeof value; }
for (const [name, v] of Object.entries({ copy, coreSeo, insightsHub, detailLabels, analyticsText, ...detailPages, ...articles, ...projectSeo })) check('language-parity:' + name, JSON.stringify(shape(v.en)) === JSON.stringify(shape(v.id)));
check('project-seo-complete', projects.every(p => projectSeo[p.id]));
check('formOptions-cover-areas', Object.values(detailPages).every(p => copy.en.formOptions[p.area] && copy.id.formOptions[p.area]));
const missing = await get('/page-that-is-not-here/');
check('custom-404', missing.status === 404 && missing.text.includes('Meraphi'));
check('social-preview', existsSync(join(root, 'public/images/meraphi-social.png')));
check('touch-icon', existsSync(join(root, 'public/apple-touch-icon.png')));
check('no-artwork-from-previous-3d-batch', !walk(join(root, 'public/images')).some(p => /paper-flow|modular-tools|data-architecture|schedule-tiles/.test(p)));

// Private surfaces: unauthenticated access is refused and never cached or indexed.
const portal = await get('/internal/');
check('portal-requires-login', portal.status === 307 || portal.status === 308 ? /\/internal\/login\/?$/.test(portal.headers.get('location')) : false);
const login = await get('/internal/login/');
check('login-noindex', /noindex/.test(login.headers.get('x-robots-tag') || '') && /noindex/.test(login.text));
check('login-no-store', /no-store/.test(login.headers.get('cache-control') || ''));
check('login-csp', /default-src 'self'/.test(login.headers.get('content-security-policy') || ''));
check('login-no-signup', !/sign ?up|daftar akun/i.test(login.text));
for (const path of ['/api/internal/quotations/', '/api/internal/cost-rates/', '/api/internal/dashboard/']) check('api-401:' + path, (await get(path)).status === 401);
const post = await fetch(base + '/api/internal/quotations/', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://evil.example' }, body: '{}' });
check('api-cross-origin-refused', post.status === 403);
const pub = JSON.parse((await get('/api/public/pricing/?locale=id')).text);
const allowed = ['category', 'code', 'currency', 'deliverables', 'description', 'exclusions', 'name', 'priceType', 'publishedAt', 'slug', 'startingPrice', 'unit', 'version'];
check('public-api-allowlist', pub.services.every(s => Object.keys(s).every(k => allowed.includes(k))));

const result = { status: 'PASS', checkedOn: new Date().toISOString().slice(0, 10), base, checks: results.length, pages: routes.length * 2, projects: projects.length, publishedServices: pub.services.length, published: false };
writeFileSync(join(root, 'internal/evidence/static-check.json'), JSON.stringify(result, null, 2));
console.log(JSON.stringify(result));
