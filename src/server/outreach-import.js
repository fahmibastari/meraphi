import { tx } from './db.js';
import { audit } from './audit.js';
import { orgId } from './auth.js';
import { invalid } from './errors.js';
import { text, oneOf } from './util.js';
import { passage } from '../lib/outreach.js';

function source(url) {
  if (!url) return '';
  if (typeof url !== 'string' || url.length > 2048 || !URL.canParse(url) || new URL(url).protocol !== 'https:')
    throw invalid('Sumber tidak valid.');
  return url;
}

// Data only. Never evaluate scripts or render imported markup.
export function parseLeads(html) {
  const raw = html.match(/<script type="application\/json" id="lead-data">([\s\S]*?)<\/script>/)?.[1];
  if (!raw) throw invalid('Data katalog tidak ditemukan.');
  const leads = JSON.parse(raw);
  if (!Array.isArray(leads) || !leads.length || leads.length > 500) throw invalid('Jumlah prospek tidak sesuai.');
  const ids = new Set(), numbers = new Set();
  return leads.map(l => {
    const code = text(l, 'id'), phone = text(l, 'number');
    if (!/^[SHT]\d{2,5}$/.test(code) || !/^0\d{8,14}$/.test(phone) || ids.has(code) || numbers.has(phone))
      throw invalid('ID atau nomor ganda atau tidak valid.');
    ids.add(code); numbers.add(phone);
    const profile = {
      sector: oneOf(l, 'sector', ['Olahraga','Travel','Hospitality']),
      name: text(l,'name',{ required:true, max:200 }), city: text(l,'city',{ required:true, max:100 }),
      loc: text(l,'loc'), contact: text(l,'contact'), pitch: text(l,'pitch'), batch: text(l,'batch'),
      priority: text(l,'priority'), caution: l.caution === true, added: text(l,'added'),
      source: source(l.source), extra: source(l.extra),
      catalog: {
        group: oneOf(l.catalog,'group',['sports','swim','tour','hotel']),
        slug: text(l.catalog,'slug'), name: text(l.catalog,'name',{required:true}),
        intro: text(l.catalog,'intro',{required:true}), demo: text(l.catalog,'demo',{required:true}),
      },
    };
    const template = text(l,'message',{ required:true, max:12000 });
    if (!/^[a-z0-9-]{1,60}$/.test(profile.catalog.slug) || !template.includes(passage(profile,'catalog')))
      throw invalid('Tautan katalog tidak cocok.');
    return { code, phone, profile, template };
  });
}

export async function seedLeads(rows) {
  const org = await orgId();
  return tx(async t => {
    const added = await t.query(`INSERT INTO outreach_leads (org_id,code,phone,profile,template)
      SELECT $1, code, phone, profile, template FROM jsonb_to_recordset($2::jsonb)
      AS l(code text,phone text,profile jsonb,template text)
      ON CONFLICT DO NOTHING RETURNING id`, [org, JSON.stringify(rows)]);
    const [check] = await t.query(`SELECT count(*)::int AS total FROM outreach_leads o
      JOIN jsonb_to_recordset($2::jsonb) AS l(code text,phone text) USING(code,phone)
      WHERE o.org_id=$1`, [org, JSON.stringify(rows)]);
    if (check.total !== rows.length) throw invalid('Konflik ID dan nomor. Impor dibatalkan.');
    if (added.length) await audit(t, {orgId:org}, 'outreach.import', 'outreach', null, {after:{ count:added.length }});
    return { added:added.length, total:check.total };
  });
}
