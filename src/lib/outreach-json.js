export const format = 'meraphi-outreach';
export const noteColors = { amber:'Kuning', blue:'Biru', rose:'Merah', green:'Hijau' };

export function exportLeads(rows) {
  return {
    format, version: 1, exported_at: new Date().toISOString(),
    leads: rows.map(r => ({
      code:r.code, name:r.profile.name, phone:r.phone, sector:r.profile.sector, city:r.profile.city,
      loc:r.profile.loc, batch:r.profile.batch, priority:r.profile.priority, caution:r.profile.caution,
      pitch:r.profile.pitch, source:r.profile.source, extra:r.profile.extra, contact:r.profile.contact,
      added:r.profile.added, catalog:r.profile.catalog, template:r.template, draft:r.draft,
      link_mode:r.link_mode, status:r.status, status_at:r.status_at, notes:r.notes,
      note_color:r.profile.note_color || 'amber', follow_up:r.follow_up, updated_at:r.updated_at,
    })),
  };
}

export const exampleFile = { format, version:1, leads:[{
  name:'Ganti dengan nama usaha', phone:'08XXXXXXXXXX', sector:'Travel', city:'Bandar Lampung',
  pitch:'Katalog paket wisata dan pengelolaan jadwal keberangkatan', priority:'Menengah',
  source:'', notes:'', note_color:'amber', template:'', status:'new',
}] };
