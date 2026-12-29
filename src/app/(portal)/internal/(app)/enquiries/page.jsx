import { requirePage } from '../../../../../server/session.js';
import { listEnquiries, ENQUIRY_STATUSES } from '../../../../../server/domain/enquiries.js';
import { PageHeader, Status, STATUS, DateText, Empty, Notice } from '../../../../../components/portal/ui.jsx';

export const metadata = { title: 'Pesan masuk' };

export default async function Enquiries({ searchParams }) {
  const actor = await requirePage('enquiries.read');
  const sp = await searchParams;
  const status = ENQUIRY_STATUSES.includes(sp.status) ? sp.status : '';
  const rows = await listEnquiries(actor, { status });
  return (
    <>
      <PageHeader crumbs={[['Dashboard', '/internal/'], ['Pesan masuk']]} title="Pesan masuk" meta={rows ? `${rows.length} pesan dari form kontak` : undefined} />
      {sp.deleted === '1' && <Notice tone="ok">Pesan dihapus permanen.</Notice>}
      <form className="filter-form" method="get">
        <div className="field"><label htmlFor="status">Status</label>
          <select id="status" name="status" defaultValue={status}><option value="">Semua</option>{ENQUIRY_STATUSES.map(s => <option key={s} value={s}>{STATUS[s]}</option>)}</select></div>
        <button className="btn btn-secondary" type="submit">Tampilkan</button>
      </form>
      {!rows ? <Notice tone="warn" title="Belum aktif">Tabel pesan belum dibuat. Jalankan migrasi database (docs/COMMERCIAL_DEPLOYMENT.md). Sementara itu, form kontak menyiapkan draf email.</Notice>
        : rows.length ? (
          <div className="table-wrap"><table className="cards">
            <thead><tr><th>Nama</th><th>Usaha</th><th>Bidang</th><th>Bahasa</th><th>Status</th><th>Masuk</th></tr></thead>
            <tbody>{rows.map(r => (
              <tr key={r.id}>
                <td data-label="Nama"><a href={`/internal/enquiries/${r.id}/`}>{r.name}</a></td>
                <td data-label="Usaha">{r.business ?? '—'}</td>
                <td data-label="Bidang">{r.area}</td>
                <td data-label="Bahasa">{r.locale.toUpperCase()}</td>
                <td data-label="Status"><Status value={r.status} /></td>
                <td data-label="Masuk"><DateText value={r.created_at} time /></td>
              </tr>))}</tbody>
          </table></div>
        ) : <Empty>{status ? 'Tidak ada pesan dengan status ini.' : 'Belum ada pesan.'}</Empty>}
    </>
  );
}
