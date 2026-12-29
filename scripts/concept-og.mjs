// Social pictures of the fictional demos: each cover rendered at 1200 x 630 from a running production build.
// npm run build && npm run preview, then node scripts/concept-og.mjs. Writes public/images/og/concept-<id>.jpg.
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { localDemos } from '../src/concepts/collection.js';
import { pathFor } from '../src/lib/slugs.js';

const base = process.env.PREVIEW_URL || 'http://127.0.0.1:4180', browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1296, height: 900 }, reducedMotion: 'reduce' });
for (const { id } of localDemos) {
  await page.goto(base + pathFor('id', 'concepts/' + id));
  await page.addStyleTag({ content: '.sample{width:1200px!important}.sample>:is(.concept-hero,.atelier,.edition){height:630px!important;max-height:none!important}.demo-rail{display:none!important}' });
  await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.querySelectorAll('.sample > :first-child img')].map(i => i.decode())); });
  const shot = await page.locator('.sample > :first-child').screenshot();
  await sharp(shot).resize(1200, 630).jpeg({ quality: 82, mozjpeg: true }).toFile('public/images/og/concept-' + id + '.jpg');
}
await browser.close(); console.log(localDemos.length + ' pictures');
