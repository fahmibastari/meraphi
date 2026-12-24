import { TableFilter } from '../../../../../components/portal/table-filter.jsx';
import { requirePage } from '../../../../../server/session.js';
import { can } from '../../../../../server/rbac.js';
import { listEstimates } from '../../../../../server/domain/estimates.js';
import { clientOptions } from '../../../../../server/domain/clients.js';
import { PageHeader, Status, Money, Hours, DateText, Empty, Input, Select, TextArea } from '../../../../../components/portal/ui.jsx';
import { ActionForm, Submit } from '../../../../../components/portal/action-form.jsx';
import { portalAction } from '../../actions.js';

export const metadata = { title: 'Estimate' };

export default async function Estimates({ searchParams }) {
  const sp = await searchParams;
  const actor = await requirePage('estimates.read');
  const rows = await listEstimates(actor);
  const money = rows.some(r => r.list_price !== undefined) || can(actor, 'estimates.money');
  const canEdit = can(actor, 'estimates.edit');
  const clients = canEdit ? await clientOptions(actor) : [];
  return (
    <>
      <PageHeader crumbs={[['Dashboard', '/internal/'], ['Estimate']]} title="Estimate / cost sheet" meta="RAB internal per project. Tidak pernah dikirim ke client." />
      {rows.length === 0 ? <Empty>Belum ada estimate.</Empty> : (
        <div className="table-wrap">
          <TableFilter target="estimates-table" />
          <table id="estimates-table" className="cards">
            <thead><tr><th>Nomor</th><th>Project</th><th>Client</th><th>Status</th><th className="r">Jam</th>{money && <th className="r">List price</th>}<th>Estimator</th><th>Diubah</th></tr></thead>
            <tbody>{rows.map(r => (
              <tr key={r.id}>
                <td data-label="Nomor"><a href={`/internal/estimates/${r.id}/`}>{r.number} rev.{r.revision}</a></td>
                <td data-label="Project">{r.project_name}</td>
                <td data-label="Client">{r.client_name}</td>
                <td data-label="Status"><Status value={r.status} /></td>
                <td data-label="Jam" className="r"><Hours c={r.hours_c} /></td>
                {money && <td data-label="List price" className="r">{r.list_price === null || r.list_price === undefined ? <span className="muted">—</span> : <Money value={r.list_price} />}</td>}
                <td data-label="Estimator">{r.estimator_name ?? '—'}</td>
                <td data-label="Diubah"><DateText value={r.updated_at} /></td>
              </tr>))}</tbody>
          </table>
        </div>
      )}
      {canEdit && (
        <section className="section">
          <details open={sp?.new === '1'}>
            <summary className="btn btn-secondary">Buat estimate</summary>
            {clients.length === 0 ? <p className="hint">Tambahkan client terlebih dahulu di menu Client.</p> : (
              <ActionForm action={portalAction.bind(null, 'estimate.create', null)}>
                <div className="form-grid">
                  <Select label="Client" name="client_id" required options={clients.map(c => [c.id, c.name])} />
                  <Input label="Nama project" name="project_name" required />
                  <TextArea label="Ringkasan scope" name="scope_summary" rows={3} />
                </div>
                <div className="form-actions"><Submit>Buat draft estimate</Submit></div>
              </ActionForm>
            )}
          </details>
        </section>
      )}
    </>
  );
}
