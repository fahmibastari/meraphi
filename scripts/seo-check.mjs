// Search checks against a running production build: npm run build && npm run preview, then npm run check:seo.
// Everything is read over HTTP, starting from the sitemap. No outside requests. Build and server need the same SITE_URL;
// PREVIEW_URL is where the server answers (default http://127.0.0.1:4180).
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { routes } from '../src/lib/routes.js';
import { pathFor, SLUGS } from '../src/lib/slugs.js';
import { articles, isPublished } from '../src/lib/insights.js';

const root = resolve(import.meta.dirname, '..'), base = process.env.PREVIEW_URL || 'http://127.0.0.1:4180';
const problems = [], passed = []; const check = (id, ok, info = '') => ok ? passed.push(id) : problems.push(id + (info ? ' — ' + info : ''));
const get = async (path, options) => { const r = await fetch(base + path, { redirect: 'manual', ...options }); return { status: r.status, headers: r.headers, text: await r.text() }; };
const text = s => s.replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const attrs = tag => Object.fromEntries([...tag.matchAll(/([\w:-]+)="([^"]*)"/g)].map(m => [m[1].toLowerCase(), text(m[2])]));
const tags = (html, name) => [...html.matchAll(new RegExp('<' + name + '\\b[^>]*>', 'g'))].map(m => attrs(m[0]));

const robots = await get('/robots.txt'), sitemap = await get('/sitemap.xml');
check('robots-ok', robots.status === 200 && /Allow: \/\n/.test(robots.text) && /Disallow: \/internal\//.test(robots.text) && /Disallow: \/api\//.test(robots.text));
const entries = [...sitemap.text.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(m => ({ loc: text(m[1].match(/<loc>(.*?)<\/loc>/)[1]), alternates: Object.fromEntries(tags(m[1], 'xhtml:link').map(a => [a.hreflang, a.href])) }));
check('sitemap-has-urls', entries.length > 0, 'set SITE_URL for the build');
if (!entries.length) { console.log(problems.join('\n')); process.exit(1); }
const site = new URL(entries[0].loc).origin, path = url => url.slice(site.length);
check('robots-names-sitemap', robots.text.includes('Sitemap: ' + site + '/sitemap.xml'));
check('sitemap-complete', entries.length === routes.length * 2 && ['en', 'id'].every(l => routes.every(r => entries.some(e => e.loc === site + pathFor(l, r)))));
check('sitemap-clean', entries.every(e => e.loc.startsWith(site + '/') && e.loc.endsWith('/') && !/[?#]|\/internal|\/api\//.test(e.loc)) && new Set(entries.map(e => e.loc)).size === entries.length);

// Twelve at a time, so a busy computer does not drop connections.
const pages = new Map();
for (let i = 0; i < entries.length; i += 12) for (const p of await Promise.all(entries.slice(i, i + 12).map(async e => [e.loc, { ...e, ...await get(path(e.loc)) }]))) pages.set(...p);
const seen = { title: new Map(), description: new Map(), h1: new Map() }, linked = new Map(), images = new Set();
for (const [url, p] of pages) {
  const at = path(url), head = p.text.split('</head>')[0], locale = at === '/id/' || at.startsWith('/id/') ? 'id' : 'en';
  const meta = Object.fromEntries(tags(head, 'meta').filter(m => m.name || m.property).map(m => [m.name ?? m.property, m.content])), links = tags(head, 'link');
  const title = text(head.match(/<title>(.*?)<\/title>/)?.[1] ?? ''), body = p.text.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');
  check('status:' + at, p.status === 200, String(p.status));
  check('lang:' + at, p.text.includes('<html lang="' + locale + '"'));
  check('canonical:' + at, links.filter(l => l.rel === 'canonical').length === 1 && links.find(l => l.rel === 'canonical').href === url);
  check('indexable:' + at, !/noindex/.test((meta.robots ?? '') + (p.headers.get('x-robots-tag') ?? '')));
  check('title:' + at, title.endsWith(' | Meraphi') && title.length > 15); check('description:' + at, (meta.description ?? '').length > 40);
  check('og:' + at, meta['og:url'] === url && meta['og:title'] === title && meta['og:description'] === meta.description && meta['og:locale'] === (locale === 'id' ? 'id_ID' : 'en_US') && meta['twitter:card'] === 'summary_large_image');
  if (meta['og:image']?.startsWith(site)) images.add(path(meta['og:image'])); else check('og-image:' + at, false, meta['og:image']);
  // hreflang: complete, equal to the sitemap, and confirmed by the page it points to.
  const alt = Object.fromEntries(links.filter(l => l.rel === 'alternate' && l.hreflang).map(l => [l.hreflang, l.href]));
  check('hreflang:' + at, alt[locale] === url && alt['x-default'] === alt.en && ['en', 'id'].every(l => pages.has(alt[l]) && p.alternates[l] === alt[l]), JSON.stringify(alt));
  const other = pages.get(alt[locale === 'en' ? 'id' : 'en']);
  check('hreflang-reciprocal:' + at, Boolean(other) && tags(other.text.split('</head>')[0], 'link').some(l => l.hreflang === locale && l.href === url));
  // Headings: one h1, no skipped level.
  const levels = [...body.matchAll(/<h([1-6])\b/g)].map(m => Number(m[1]));
  check('one-h1:' + at, levels.filter(n => n === 1).length === 1); check('heading-order:' + at, levels.every((n, i) => i === 0 ? n === 1 : n <= levels[i - 1] + 1), levels.join(''));
  const h1 = text(body.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1].replace(/<[^>]+>/g, '') ?? '').trim();
  for (const [kind, value] of [['title', title], ['description', meta.description], ['h1', h1]]) { const key = kind === 'h1' ? locale + value : value; check('unique-' + kind + ':' + at, value && !seen[kind].has(key), 'same as ' + seen[kind].get(key)); seen[kind].set(key, at); }
  check('image-alt:' + at, tags(body, 'img').every(i => i.alt !== undefined));
  check('link-names:' + at, [...body.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)].every(([, a, inner]) => /aria-hidden="true"/.test(a) || /aria-label="[^"]+"/.test(a) || inner.replace(/<span[^>]*aria-hidden="true"[^>]*>[\s\S]*?<\/span>/g, '').replace(/<[^>]+>/g, '').trim() || /alt="[^"]+"/.test(inner)));
  check('no-private-address:' + at, !/href="[^"]*(?:\/internal|vercel\.app\/_|localhost)/.test(body));
  const ids = new Set([...body.matchAll(/\sid="([^"]+)"/g)].map(m => m[1])); p.ids = ids;
  for (const a of tags(body, 'a')) { if (!a.href || /^(mailto:|https?:)/.test(a.href) && !a.href.startsWith(site)) continue; const u = new URL(a.href, url); if (u.origin !== site) continue; const to = u.origin + u.pathname; if (!linked.has(to)) linked.set(to, []); linked.get(to).push({ from: at, hash: u.hash, query: u.search, alternate: a.hreflang }); }
  // Structured data parses and only names addresses and prices that exist on the site.
  const data = [...p.text.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => { try { return JSON.parse(m[1]); } catch { return null; } });
  check('json-ld-parses:' + at, data.every(Boolean)); const nodes = data.filter(Boolean).flatMap(d => d['@graph'] ?? [d]);
  if (at.replace('/id/', '/').split('/').length > 3) {
    const crumb = nodes.find(n => n['@type'] === 'BreadcrumbList')?.itemListElement ?? [];
    check('breadcrumb:' + at, crumb.length === 2 && crumb[1].item === url && pages.has(crumb[0].item));
    if (/\/(services|solutions|locations|lokasi)\//.test(at)) check('service-schema:' + at, nodes.some(n => n['@type'] === 'Service' && n.url === url && n.provider.name === 'Meraphi'));
    if (/\/products\//.test(at)) check('product-schema:' + at, nodes.some(n => n['@type'] === 'SoftwareApplication' && n.url === url && (!n.offers || body.includes(new Intl.NumberFormat(locale === 'id' ? 'id-ID' : 'en-US').format(n.offers.price)))));
  }
  check('no-invented-ratings:' + at, !/AggregateRating|"Review"|streetAddress/.test(JSON.stringify(nodes)));
}
// Price categories appear only when the owner has published a service in them, so a missing one is reported, not failed.
const emptyPrices = new Set();
// Internal links: every target answers, every #anchor exists, every page can be reached by a normal link.
await Promise.all([...linked].map(async ([to, uses]) => {
  const p = pages.get(to);
  if (!p) { const r = await get(path(to)); check('link:' + path(to), r.status === 200, r.status + ' from ' + uses[0].from); return; }
  for (const u of uses) if (u.hash && u.hash !== '#main') { const id = decodeURIComponent(u.hash.slice(1)); if (p.ids.has(id)) continue; if (/^pricing-(website|application|integration|design|support|maintenance)$/.test(id)) emptyPrices.add(id); else check('anchor:' + path(to) + u.hash, false, 'from ' + u.from); }
}));
for (const url of pages.keys()) check('not-orphan:' + path(url), (linked.get(url) ?? []).some(u => !u.alternate && u.from !== path(url)));
for (const image of images) check('og-file:' + image, (await get(image, { method: 'HEAD' })).status === 200);

// Addresses that must not exist, and drafts that must not be public.
const gone = ['/en/', '/id/page-that-is-not-here/', '/services/pembuatan-website/', '/id/services/website-development/', '/services/website/', '/id/services/website/', '/products/phera/', ...Object.keys(articles).filter(k => !isPublished(k)).flatMap(k => ['en', 'id'].map(l => pathFor(l, k)))];
for (const at of gone) { const r = await get(at); const draft = Object.keys(articles).some(k => ['en', 'id'].some(l => pathFor(l, k) === at)); check('not-public:' + at, r.status === 404 || (draft && process.env.MERAPHI_PREVIEW_DRAFTS === '1' && /<meta name="robots" content="noindex/.test(r.text)), String(r.status)); }
const query = await get('/id/contact/?service=Uji&area=1&utm_source=x'); check('query-canonical', query.status === 200 && query.text.includes('rel="canonical" href="' + site + '/id/contact/"'));
const slash = await get('/id/services/pembuatan-website'); check('trailing-slash', slash.status === 308 && slash.headers.get('location').endsWith('/id/services/pembuatan-website/'));
const portal = await get('/internal/login/'); check('portal-noindex', /noindex/.test(portal.headers.get('x-robots-tag') ?? '')); check('slugs-differ', Object.values(SLUGS).every(s => s.en && s.id));

const result = { status: problems.length ? 'FAIL' : 'PASS', checkedOn: new Date().toISOString(), base, site, pages: pages.size, passed: passed.length, unpublishedPriceCategories: [...emptyPrices].sort(), problems };
mkdirSync(join(root, 'internal/evidence/seo'), { recursive: true }); if (existsSync(join(root, 'internal'))) writeFileSync(join(root, 'internal/evidence/seo/seo-check.json'), JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, problems.length ? 1 : 0)); process.exitCode = problems.length ? 1 : 0;
