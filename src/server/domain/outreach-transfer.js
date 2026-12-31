import { randomUUID } from 'node:crypto';
import { tx } from '../db.js';
import { assertCan } from '../rbac.js';
import { invalid, isDomainError } from '../errors.js';
import { audit } from '../audit.js';
import { oneOf, text, todayJakarta } from '../util.js';
import { listLeads } from './outreach.js';
import { modes, passage, statuses } from '../../lib/outreach.js';
import { exportLeads, format, noteColors } from '../../lib/outreach-json.js';
import { sectors, localDemos, inSector } from '../../concepts/collection.js';

function requireOwner(actor) {
  assertCan(actor, 'outreach.manage');
  assertCan(actor, 'settings.manage');
}

export async function exportOutreach(actor) {
  requireOwner(actor);
  const rows = await listLeads(actor);
  if (!rows) throw invalid('Tabel outreach belum tersedia.');
  return exportLeads(rows);
}

function groupFor(sector) {
  const id = sector.toLowerCase();
  const aliases = { olahraga:'sports', hospitality:'hotel', villa:'hotel', renang:'swim', padel:'sports', tenis:'sports', badminton:'sports', wisata:'tour', travel:'tour', logistik:'freight' };
  if (Object.hasOwn(aliases,id)) return aliases[id];
  return Object.keys(sectors).find(k=>k===id || sectors[k].some(v=>v.toLowerCase()===id)) || 'all';
}

function catalogFor(row, sector) {
  const c = row.catalog || {};
  const group = oneOf(c,'group',Object.keys(sectors),{fallback:groupFor(sector),label:'Grup katalog'});
  const fallback = sector.toLowerCase()==='tenis' ? 'temu' : sector.toLowerCase()==='badminton' ? 'smash' : '';
  const slug = text(c,'slug',{max:60}) || fallback;
  const matches = localDemos.filter(d=>inSector(d,group));
  const demo = slug ? matches.find(d=>d.id===slug) : group==='all' ? null : matches[0];
  if (slug && !demo) throw invalid('Demo tidak cocok dengan grup katalog.');
  return {
    group, slug:demo?.id || '', name:demo?.name || 'Katalog',
    intro:text(c,'intro') || 'Sebagai gambaran, Kakak bisa lihat contoh desain website dari Meraphi di sini.',
    demo:text(c,'demo') || 'Kakak juga bisa mencoba demo '+(demo?.name || 'Meraphi')+' di sini.',
  };
}

function normalize(row) {
  if (!row || typeof row!=='object' || Array.isArray(row)) throw invalid('Data harus berbentuk objek.');
  for (const key of ['name','phone','sector','city','template','draft','notes','status','follow_up','pitch','code','note_color','link_mode']) {
    if (row[key]!=null && typeof row[key]!=='string') throw invalid(key+' harus berupa teks.');
  }
  const phone=text(row,'phone',{max:32}).replace(/[\s().-]/g,'').replace(/^\+?62/,'0');
  if (!/^0[1-9]\d{7,13}$/.test(phone)) throw invalid('Periksa nomor WhatsApp, misalnya 08… atau +628….');
  const name=text(row,'name',{required:true,max:200,label:'Nama'});
  const sector=text(row,'sector',{required:true,max:100,label:'Bidang'});
  const city=text(row,'city',{max:100}) || 'Belum diketahui';
  const profile = {
    name,sector,city,loc:text(row,'loc'),pitch:text(row,'pitch'),contact:text(row,'contact'),
    batch:text(row,'batch') || (city.toLowerCase().includes('lampung')?'Lampung':'Luar Lampung'),
    priority:text(row,'priority',{max:40}) || 'Menengah',caution:row.caution===true,
    added:row.added == null ? todayJakarta() : text(row,'added',{max:32}),catalog:catalogFor(row,sector),
    note_color:oneOf(row,'note_color',Object.keys(noteColors),{fallback:'amber',label:'Warna'}),
  };
  for(const key of ['source','extra']){
    const url=text(row,key,{max:2048});
    if(url && (!URL.canParse(url)||new URL(url).protocol!=='https:')) throw invalid('Sumber harus berupa URL HTTPS.');
    profile[key]=url;
  }
  const mode=oneOf(row,'link_mode',Object.keys(modes),{fallback:'catalog'});
  if(mode==='demo'&&!profile.catalog.slug) throw invalid('Pilih demo katalog yang tersedia.');
  const template=text(row,'template',{max:12000}) || [
    'Halo Kak, salam kenal ya Kak. 🙏🏻',
    'Perkenalkan, saya Fahmi dari Meraphi. Mohon izin sebelumnya, Kak. Barangkali '+name+' sedang mempertimbangkan pengembangan website, kami bisa membantu memperkenalkan layanan dan memudahkan calon pelanggan menghubungi tim Kakak.',
    profile.pitch ? 'Untuk '+name+', salah satu ide yang bisa kita bahas adalah '+profile.pitch.replace(/[.]+$/,'')+'.' : '',
    'Selain website, kami juga terbuka untuk membuat aplikasi custom atau sistem digital sesuai alur kerja yang sudah berjalan.',
    passage(profile,mode),
    'Kalau berkenan, boleh dibantu diarahkan ke pihak yang menangani hal ini ya, Kak?',
    'Terima kasih banyak sebelumnya, Kak. 😊',
  ].filter(Boolean).join('\n\n');
  const follow=text(row,'follow_up');
  if(follow && (!/^\d{4}-\d\d-\d\d$/.test(follow)||!Number.isFinite(Date.parse(follow))||new Date(follow).toISOString().slice(0,10)!==follow)) throw invalid('Tanggal follow-up tidak valid.');
  const at=text(row,'status_at',{max:48});
  if(at && !Number.isFinite(Date.parse(at))) throw invalid('Waktu status tidak valid.');
  const code=text(row,'code',{max:60});
  if(code&&!/^[\w-]+$/.test(code)) throw invalid('Kode prospek tidak valid.');
  return {code:code || 'WA-'+randomUUID(),phone,profile,template,link_mode:mode,
    status:oneOf(row,'status',Object.keys(statuses),{fallback:'new',label:'Status'}),
    notes:text(row,'notes',{max:4000}),draft:text(row,'draft',{max:12000}) || null,
    follow_up:follow || null,status_at:at ? new Date(at).toISOString() : null};
}

export async function importOutreach(actor, input) {
  requireOwner(actor);
  const file=input.file;
  if(file?.format!==format || file.version!==1 || !Array.isArray(file.leads) || !file.leads.length ||
    file.leads.length>1000 || Buffer.byteLength(JSON.stringify(file))>3600000 || typeof input.preview!=='boolean')
    throw invalid('Gunakan template JSON Meraphi dengan 1–1.000 prospek, maksimal 3,6 MB.');
  const parsed=file.leads.map((r,i)=>{
    try{return normalize(r)}
    catch(e){throw invalid('Prospek ke-'+(i+1)+' · '+(isDomainError(e)?e.message:'Format tidak sesuai.'))}
  });
  return tx(async t=>{
    const existing=await t.query('SELECT phone,code FROM outreach_leads WHERE org_id=$1',[actor.orgId]);
    const phones=new Set(existing.map(r=>r.phone)), codes=new Set(existing.map(r=>r.code));
    const fresh=[];
    for(const r of parsed){
      if(phones.has(r.phone)) continue;
      if(codes.has(r.code)) r.code='WA-'+randomUUID();
      fresh.push(r);
      phones.add(r.phone);
      codes.add(r.code);
    }
    const total=parsed.length;
    if(input.preview) return {total,added:fresh.length,skipped:total-fresh.length,names:fresh.slice(0,4).map(r=>r.profile.name)};
    if(!fresh.length) return {total,added:0,skipped:total};
    const added=await t.query(`INSERT INTO outreach_leads
      (org_id,code,phone,profile,template,draft,link_mode,status,status_at,notes,follow_up,updated_by)
      SELECT $1,code,phone,profile,template,draft,link_mode,status,status_at,notes,follow_up,$2
      FROM jsonb_to_recordset($3::jsonb) AS x(code text,phone text,profile jsonb,template text,draft text,
        link_mode text,status text,status_at timestamptz,notes text,follow_up date)
      ON CONFLICT (org_id,phone) DO NOTHING RETURNING id`, [actor.orgId,actor.userId,JSON.stringify(fresh)]);
    const counts={total,added:added.length,skipped:total-added.length};
    if(added.length) await audit(t,actor,'outreach.import','outreach',null,{after:counts});
    return counts;
  });
}
