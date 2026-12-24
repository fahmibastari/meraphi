import { requirePage } from '../../../../../server/session.js';
import { can } from '../../../../../server/rbac.js';
import { listCostVersions } from '../../../../../server/domain/rates.js';
import { PageHeader, Status, Notice, DateText, Empty } from '../../../../../components/portal/ui.jsx';
import { ActionForm, Submit } from '../../../../../components/portal/action-form.jsx';
import { portalAction } from '../../actions.js';

export const metadata = { title: 'Cost rate' };

export default async function CostRates() {
  const actor = await requirePage('costs.read');
  const rows = await listCostVersions(actor);
  return (
    <>
      <PageHeader crumbs={[['Dashboard', '/internal/'], ['Cost rate']]} title="Biaya internal (cost rate)" meta="Rahasia: hanya owner, finance dan commercial yang diberi izin.">
        {can(actor, 'costs.edit') && <ActionForm action={portalAction.bind(null, 'cost.create', null)}><Submit>Buat versi draft</Submit></ActionForm>}
      </PageHeader>
      <Notice tone="warn" title="Sengaja kosong sampai owner memasukkan biaya aktual.">
        Isi hanya biaya nyata (tenaga kerja + overhead per jam), bukan tarif penjualan dan bukan angka perkiraan. Tanpa cost rate, margin estimate tercatat sebagai unknown dan approval terblokir.
      </Notice>
      {rows.length ? (
        <div className="table-wrap"><table className="cards">
          <thead><tr><th>Versi</th><th>Status</th><th>Berlaku mulai</th><th className="r">Peran terisi</th><th>Diaktifkan</th></tr></thead>
          <tbody>{rows.map(r => (
            <tr key={r.id}>
              <td data-label="Versi"><a href={`/internal/cost-rates/${r.id}/`}>v{r.version}</a></td>
              <td data-label="Status"><Status value={r.status} /></td>
              <td data-label="Berlaku"><DateText value={r.effective_from} /></td>
              <td data-label="Peran" className="r">{r.line_count}</td>
              <td data-label="Diaktifkan">{r.approved_by_name ? <>{r.approved_by_name}, <DateText value={r.approved_at} /></> : '—'}</td>
            </tr>))}</tbody>
        </table></div>
      ) : <Empty>Belum ada versi biaya internal.</Empty>}
    </>
  );
}
