'use client';

import { useEffect, useRef, useState } from 'react';
import { contacted, linkFor, modes, passage, statuses, switchLink } from '../../lib/outreach.js';
import { exampleFile, noteColors } from '../../lib/outreach-json.js';
import { PageHeader } from './ui.jsx';

const sectors = { Olahraga: 'Olahraga', Hospitality: 'Hotel & vila', Travel: 'Travel' };
const sectorLabel = key => Object.hasOwn(sectors,key) ? sectors[key] : key;
const empty = { q: '', sector: '', city: '', status: '', priority: false };
const sortScore = lead => Number(lead.profile.priority === 'Tinggi') - 2 * Number(lead.profile.caution);
const formFor = lead => ({
  status: lead.status, notes: lead.notes, note_color:lead.profile.note_color || 'amber', draft: lead.draft ?? lead.template,
  follow_up: lead.follow_up || '', link_mode: lead.link_mode,
});

async function request(path = '', data) {
  const response = await fetch('/api/internal/outreach/' + path, {
    cache: 'no-store',
    ...(data && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }),
  });
  const result = await response.json();
  if (!response.ok) throw Error(result.error?.message || 'Periksa sesi dan koneksi Anda.');
  return result.data;
}

function download(data, name) {
  const blob = new Blob([JSON.stringify(data,null,2)+'\n'],{type:'application/json'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url; a.download=name+'.json'; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}

function StatusLabel({ status }) {
  return <span className="wa-state" data-status={status}>{status==='sent'?'✓ ':''}{statuses[status]}</span>;
}
function Options({ items }) {
  return Object.entries(items).map(([key, label]) => <option key={key} value={key}>{label}</option>);
}

function Editor({ lead, onSaved, back, busy, setBusy, setDirty }) {
  const [form, setForm] = useState(() => formFor(lead));
  const [feedback, setFeedback] = useState('');
  const [manual, setManual] = useState('');
  const profile = lead.profile;
  const url = linkFor(profile, form.link_mode);
  const dirty = Object.keys(form).some(k => form[k] !== formFor(lead)[k]);
  const change = fields => {
    const next = { ...form, ...fields };
    setForm(next);
    setDirty(Object.keys(next).some(k => next[k] !== formFor(lead)[k]));
    setFeedback('');
  };
  async function copy(value, label) {
    try {
      await navigator.clipboard.writeText(value);
      setManual('');
      setFeedback(label + ' disalin.');
    } catch {
      setManual(value);
      setFeedback('Pilih teks di bawah dan salin manual.');
    }
  }
  function chooseMode(mode) {
    let draft = switchLink(profile, form.draft, mode);
    if (!draft) {
      if (!confirm('Tautan standar tidak ditemukan. Tambahkan tautan baru di akhir pesan?')) return;
      draft = form.draft.trimEnd() + '\n\n' + passage(profile, mode);
    }
    change({ draft, link_mode: mode });
  }
  async function save(status) {
    setBusy(true);
    setFeedback('');
    try {
      const row = await request(lead.id + '/', { ...form, status, lock_version: lead.lock_version });
      setForm(formFor(row));
      setDirty(false);
      setFeedback('Tersimpan di database.');
      onSaved(row);
    } catch (e) {
      setFeedback('Belum tersimpan. ' + e.message);
    } finally { setBusy(false); }
  }
  const catalogOK = form.draft.split(/\s+/).includes(url);
  return <section className="wa-editor" aria-label="Detail prospek">
    <button type="button" className="linkish wa-back" onClick={back}>← Daftar prospek</button>
    <div className="wa-context">
      <span>{sectorLabel(profile.sector)} · {profile.city}</span>
      <StatusLabel status={lead.status} />
    </div>
    <h2>{profile.name}</h2>
    <p className="wa-address">{lead.phone} · {profile.loc}</p>
    {profile.caution && <p className="wa-alert">Cek ulang nomor atau lokasi sebelum menghubungi.</p>}
    <div className="wa-actions">
      <button className="btn btn-secondary" onClick={() => copy(profile.name+'\n'+lead.phone,'Nama dan nomor')}>Salin nama + nomor</button>
      <button className="btn btn-secondary" onClick={() => copy(form.draft,'Pesan')}>Salin pesan</button>
      <a className="btn btn-primary" href={'https://wa.me/62'+lead.phone.slice(1)} target="_blank" rel="noopener noreferrer">Buka WhatsApp ↗</a>
    </div>
    <div className="wa-result" role="status">{feedback}</div>
    {manual && <textarea aria-label="Salin manual" readOnly onFocus={e => e.target.select()} value={manual} />}
    <fieldset disabled={busy}>
      <div className="wa-progress">
        <label>Status kontak<select value={form.status} onChange={e => change({ status:e.target.value })}>
          <Options items={statuses} />
        </select></label>
        <label>Jadwal follow-up<input type="date" value={form.follow_up} onChange={e => change({ follow_up:e.target.value })} /></label>
      </div>
      <div className="wa-sticky" data-color={form.note_color}>
        <div className="wa-note-bar">
          <label htmlFor="wa-note">Catatan internal</label>
          <div role="group" aria-label="Warna catatan">
            {Object.entries(noteColors).map(([id,label])=><button type="button" key={id} title={label} aria-label={label}
              data-color={id} aria-pressed={form.note_color===id} onClick={()=>change({note_color:id})}>{form.note_color===id?'✓':''}</button>)}
          </div>
        </div>
        <textarea id="wa-note" rows={2} maxLength={4000} placeholder="Misalnya, hubungi kembali setelah rapat tim." value={form.notes} onChange={e => change({ notes:e.target.value })} />
      </div>
      <div className="wa-actions wa-save">
        {lead.status === 'new' && form.status === 'new' && <button className="btn btn-primary" onClick={() => save('sent')}>Tandai sudah dikirim</button>}
        <button className={'btn '+(dirty ? 'btn-primary' : 'btn-secondary')} disabled={!dirty} onClick={() => save(form.status)}>{busy ? 'Menyimpan…' : 'Simpan perubahan'}</button>
        {dirty && <span className="wa-alert">Belum disimpan</span>}
      </div>
      {lead.status_at && <p className="hint">Status terakhir · {new Date(lead.status_at).toLocaleString('id-ID',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Jakarta'})} WIB</p>}
      <div className="wa-message-head">
        <h3>Pesan WhatsApp</h3>
        <button className="linkish" onClick={() => {
          if (confirm('Kembalikan isi pesan ke template untuk tautan ini?')) change({ draft:switchLink(profile,lead.template,form.link_mode) ?? lead.template });
        }}>Pulihkan template</button>
      </div>
      <div className="wa-links">
        <select aria-label="Tautan penawaran" value={form.link_mode} onChange={e => chooseMode(e.target.value)}><Options items={profile.catalog.slug ? modes : {catalog:modes.catalog,id:modes.id}} /></select>
        <a href={url} target="_blank" rel="noopener noreferrer">{form.link_mode === 'demo' ? profile.catalog.name : 'Lihat katalog'} ↗</a>
      </div>
      {!catalogOK && <p className="wa-alert">Pesan kustom. Periksa kembali tautan di pesan.</p>}
      <textarea className="wa-draft" aria-label="Pesan WhatsApp" rows={12} maxLength={12000} value={form.draft} onChange={e => change({ draft:e.target.value })} />
    </fieldset>
    <p className="hint">Buka WhatsApp hanya membuka chat. Tandai setelah pesan benar-benar dikirim.</p>
    <details><summary>Sumber dan peluang</summary>
      <p>{profile.pitch}</p><p>{profile.contact}</p>
      <div className="wa-actions">
        {profile.source && <a href={profile.source} target="_blank" rel="noopener noreferrer">Sumber kontak ↗</a>}
        {profile.extra && <a href={profile.extra} target="_blank" rel="noopener noreferrer">Profil tambahan ↗</a>}
      </div>
    </details>
  </section>;
}

export default function Outreach({ initial, owner }) {
  const [rows, setRows] = useState(initial);
  const [preview, setPreview] = useState(null);
  const [previous, setPrevious] = useState(null);
  const queue = useRef(null);
  const [filters, setFilters] = useState(empty);
  const [selected, setSelected] = useState(initial.find(r=>r.status==='new')?.id ?? initial[0]?.id);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [info, setInfo] = useState('');
  const backup = useRef(null);
  const panel = useRef(null);
  const today = new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta'}).format(new Date());
  const due = r => r.follow_up && r.follow_up <= today && !['declined','skip'].includes(r.status);
  const stats = [
    ['', 'Total prospek', rows.length],
    ['new','Belum dihubungi',rows.filter(r => r.status === 'new').length],
    ['contacted','Sudah dihubungi',rows.filter(contacted).length],
    ['due','Follow-up jatuh tempo',rows.filter(due).length],
  ];
  function match(row) {
    const p = row.profile, f = filters.status;
    const matches = !f || (f === 'due' ? due(row) : f === 'contacted' ? contacted(row) : f === 'verify' ? p.caution : f === 'noted' ? !!row.notes.trim() : f === 'batchnew' ? !!p.added : row.status === f);
    return matches && (!filters.sector || filters.sector === p.sector)
      && (!filters.city || filters.city === p.city || filters.city === p.batch)
      && [row.phone,p.name,p.city,p.pitch,p.loc,p.catalog.name,row.notes].join(' ').toLowerCase().includes(filters.q.toLowerCase().trim());
  }
  const visible = rows.filter(match);
  visible.sort((a,b) => Number(b.status==='new')-Number(a.status==='new') ||
    (filters.priority ? sortScore(b)-sortScore(a) : 0));
  const fields = Object.fromEntries(rows.map(r=>[r.profile.sector,sectorLabel(r.profile.sector)]));
  const current = rows.find(row => row.id === selected);
  const cities = [...new Set(rows.map(row => row.profile.city))].sort();
  useEffect(() => {
    if (!dirty && !busy) return;
    function warn(e) { e.preventDefault(); e.returnValue = ''; }
    window.addEventListener('beforeunload',warn);
    return () => window.removeEventListener('beforeunload',warn);
  },[dirty,busy]);
  function select(id) {
    if (busy || (dirty && selected !== id && !confirm('Pindah prospek dan buang perubahan yang belum disimpan?'))) return;
    if (selected !== id) setDirty(false);
    setSelected(id);
    setPrevious(null);
    setMobileOpen(!!id);
    setInfo('');
    if (id && window.innerWidth < 1001) requestAnimationFrame(() => panel.current?.scrollIntoView({block:'start'}));
  }
  function filter(fields) {
    if (dirty || busy) return;
    setFilters({ ...filters, ...fields });
    setPrevious(null);
    setInfo('');
    if (queue.current) queue.current.scrollTop=0;
    if (!dirty && !busy) setSelected(null);
    setMobileOpen(false);
  }
  async function exportAll() {
    setBusy(true);
    try {
      const file=await request('export/');
      download(file,'Meraphi-Outreach-'+file.exported_at.replace(/[:.]/g,'-'));
      setInfo(file.leads.length+' prospek diekspor, termasuk catatan dan draf. Simpan file secara privat.');
    } catch(e){ setInfo('Ekspor gagal. '+e.message); }
    finally{setBusy(false)}
  }
  async function inspect(file) {
    if (!file || busy || dirty) return;
    setPreview(null);setInfo('');setPrevious(null);setBusy(true);
    try {
      if(file.size>3600000) throw Error('File melebihi 3,6 MB.');
      const input=JSON.parse((await file.text()).replace(/^\uFEFF/,''));
      if(input?.format==='meraphi-wa-outreach-backup'){
        if (!confirm('Impor progres lama hanya ke prospek yang belum diedit di admin?')) return;
        const {changed}=await request('progress/',input);
        setRows(await request());setSelected(null);setMobileOpen(false);
        setInfo(changed+' progres lama diimpor.');
        return;
      }
      const summary=await request('import/',{preview:true,file:input});
      setPreview({file:input,...summary});
    } catch(e){setInfo(e instanceof SyntaxError?'Format JSON tidak valid. Periksa koma dan tanda kutip.':e.message)}
    finally{setBusy(false)}
  }
  async function install(){
    setBusy(true);
    try {
      const result=await request('import/',{preview:false,file:preview.file});
      setPreview(null);
      const latest=await request();
      setRows(latest);setFilters(empty);setMobileOpen(false);
      setSelected(latest.find(r=>r.status==='new')?.id ?? null);
      if(queue.current) queue.current.scrollTop=0;
      setInfo(result.added+' prospek baru masuk. '+result.skipped+' duplikat dilewati.');
    } catch(e){setInfo('Periksa hasil impor dengan memuat ulang. '+e.message)}
    finally{setBusy(false)}
  }
  function savedLead(saved) {
    const firstContact=current.status==='new' && saved.status!=='new';
    const next=visible.find(row=>row.id!==saved.id && row.status==='new');
    setRows(rows.map(r=>r.id===saved.id?saved:r));
    setInfo(saved.profile.name+' · '+statuses[saved.status]+' · Tersimpan');
    setPrevious(firstContact?saved.id:null);
    if(!firstContact)return;
    setSelected(next?.id ?? null);
    setMobileOpen(!!next);
    requestAnimationFrame(()=>{
      if(queue.current) queue.current.scrollTop=0;
      if(next)panel.current?.scrollIntoView({block:'start'});
      else document.querySelector('.wa-info')?.scrollIntoView({block:'center'});
    });
  }
  return <div className={'wa-page'+(mobileOpen ? ' wa-open' : '')}>
    <PageHeader crumbs={[[ 'Dashboard','/internal/' ],['Outreach']]} title="Outreach WhatsApp">
      {owner && <>
        <input ref={backup} hidden type="file" accept=".json,application/json" aria-label="File prospek" onChange={e => {inspect(e.target.files?.[0]);e.target.value='';}} />
        <button className="btn btn-secondary" disabled={busy || dirty} onClick={exportAll}>Ekspor JSON</button>
        <button className="btn btn-secondary" onClick={()=>download(exampleFile,'Meraphi-Template')}>Unduh template</button>
        <button className="btn btn-primary" disabled={busy || dirty} onClick={() => backup.current.click()}>Impor JSON</button>
      </>}
    </PageHeader>
    {preview && <section className="wa-preview">
      <h2>Pratinjau impor</h2>
      <p>{preview.total} baris · <b>{preview.added} baru</b> · {preview.skipped} duplikat dilewati</p>
      <p>{preview.names.join(' · ')}{preview.added>4?' …':''}</p>
      <p>Nomor yang sudah ada beserta status dan catatannya tetap dipertahankan.</p>
      <div className="wa-actions">
        {preview.added>0 && <button className="btn btn-primary" disabled={busy || dirty} onClick={install}>Impor {preview.added} prospek</button>}
        <button className="btn" disabled={busy} onClick={()=>setPreview(null)}>Tutup</button>
      </div>
    </section>}
    <div className="wa-stats">
      {stats.map(([key,label,count]) => <button key={key} disabled={busy || dirty} aria-pressed={key === filters.status} onClick={() => filter({...empty,status:key})}>
        <strong>{count}</strong>{label}
      </button>)}
    </div>
    <fieldset className="wa-filters" disabled={busy || dirty}>
      <input type="search" aria-label="Cari prospek" placeholder="Cari usaha, nomor, atau catatan" value={filters.q} onChange={e => filter({q:e.target.value})} />
      <select aria-label="Bidang" value={filters.sector} onChange={e => filter({sector:e.target.value})}><option value="">Semua bidang</option><Options items={fields} /></select>
      <select aria-label="Wilayah" value={filters.city} onChange={e => filter({city:e.target.value})}><option value="">Semua wilayah</option><option>Luar Lampung</option>{cities.map(c => <option key={c}>{c}</option>)}</select>
      <select aria-label="Filter status" value={filters.status} onChange={e => filter({status:e.target.value})}>
        <option value="">Semua status</option>
        <Options items={{...statuses,contacted:'Sudah dihubungi',due:'Jatuh tempo',verify:'Cek ulang',noted:'Ada catatan',batchnew:'Batch baru'}} />
      </select>
    </fieldset>
    <div ref={panel} className="wa-notice">
      <div className="wa-info" role="status">{info}</div>
      {previous && <button className="linkish" onClick={()=>select(previous)}>Lihat sebelumnya</button>}
    </div>
    <div className="wa-work">
      <section className="wa-list" aria-label="Daftar prospek">
        <div className="wa-list-head"><strong>{visible.length} prospek</strong>
          <button className="linkish" onClick={() => filter({priority:!filters.priority})}>{filters.priority ? 'Urutan awal' : 'Prioritas dahulu'}</button>
        </div>
        <div className="wa-queue" ref={queue}>
          {visible.map(r => <button key={r.id} aria-pressed={selected===r.id} onClick={() => select(r.id)}>
            <span>{sectorLabel(r.profile.sector)} · {r.profile.city}{r.profile.priority==='Tinggi' && ' · ★'}</span>
            <strong>{r.profile.name}</strong>
            <div className="wa-flags"><StatusLabel status={r.status} />
              {r.profile.caution && <b>Cek ulang</b>}{due(r) && <b>Jatuh tempo</b>}
            </div>
            {r.notes && <span className="wa-excerpt" data-color={r.profile.note_color||'amber'}>{r.notes}</span>}
          </button>)}
          {!visible.length && <p className="wa-blank">Tidak ada hasil. <button className="linkish" onClick={() => filter(empty)}>Reset filter</button></p>}
        </div>
      </section>
      {current ? <Editor key={current.id} lead={current} busy={busy} setBusy={setBusy} setDirty={setDirty}
        back={() => select(null)} onSaved={savedLead} /> : <p className="wa-blank wa-placeholder">Pilih prospek untuk melihat pesan dan catatan.</p>}
    </div>
  </div>;
}
