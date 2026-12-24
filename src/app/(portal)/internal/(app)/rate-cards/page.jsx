import { requirePage } from '../../../../../server/session.js';
import { listRateCards } from '../../../../../server/domain/rates.js';
import { PageHeader, Status, Notice, DateText, Empty } from '../../../../../components/portal/ui.jsx';

export const metadata = { title: 'Rate card' };

export default async function RateCards() {
  const actor = await requirePage('rates.read');
  const rows = await listRateCards(actor);
  return (
    <>
      <PageHeader crumbs={[['Dashboard', '/internal/'], ['Rate card']]} title="Billing rate card" meta="Tarif penjualan per peran (IDR/jam). Bukan gaji dan bukan biaya internal." />
      <Notice tone="warn" title="Tarif adalah usulan sampai disetujui owner.">
        Rate card yang sudah disetujui tidak pernah ditimpa; revisi dibuat dengan menduplikasi menjadi versi baru. Estimate menyimpan snapshot tarif per baris.
      </Notice>
      {rows.length ? (
        <div className="table-wrap"><table className="cards">
          <thead><tr><th>Versi</th><th>Nama</th><th>Status</th><th>Berlaku</th><th className="r">Peran</th><th>Disetujui</th></tr></thead>
          <tbody>{rows.map(r => (
            <tr key={r.id}>
              <td data-label="Versi"><a href={`/internal/rate-cards/${r.id}/`}>v{r.version}</a></td>
              <td data-label="Nama">{r.name}</td>
              <td data-label="Status"><Status value={r.status} /></td>
              <td data-label="Berlaku"><DateText value={r.effective_from} /> – {r.effective_to ? <DateText value={r.effective_to} /> : 'sekarang'}</td>
              <td data-label="Peran" className="r">{r.line_count}</td>
              <td data-label="Disetujui">{r.approved_by_name ? <>{r.approved_by_name}, <DateText value={r.approved_at} /></> : '—'}</td>
            </tr>))}</tbody>
        </table></div>
      ) : <Empty>Belum ada rate card.</Empty>}
    </>
  );
}
