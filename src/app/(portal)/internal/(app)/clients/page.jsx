import { requirePage } from '../../../../../server/session.js';
import { can } from '../../../../../server/rbac.js';
import { listClients } from '../../../../../server/domain/clients.js';
import { PageHeader, Input, TextArea, DateText, Empty } from '../../../../../components/portal/ui.jsx';
import { ActionForm, Submit } from '../../../../../components/portal/action-form.jsx';
import { portalAction } from '../../actions.js';

export const metadata = { title: 'Client' };

export default async function Clients({ searchParams }) {
  const actor = await requirePage('clients.read');
  const sp = await searchParams;
  const q = typeof sp.q === 'string' ? sp.q : '';
  const rows = await listClients(actor, { q });
  return (
    <>
      <PageHeader crumbs={[['Dashboard', '/internal/'], ['Client']]} title="Client" meta={`${rows.length} client${q ? ` cocok dengan “${q}”` : ''}`} />
      <form className="filter-form" method="get" role="search">
        <div className="field"><label htmlFor="q">Cari nama</label><input id="q" name="q" defaultValue={q} /></div>
        <button className="btn btn-secondary" type="submit">Cari</button>
        {q && <a className="btn btn-secondary" href="/internal/clients/">Reset</a>}
      </form>
      {rows.length ? (
        <div className="table-wrap"><table className="cards">
          <thead><tr><th>Nama</th><th>Nama legal</th><th>Industri</th><th>Kontak utama</th><th className="r">Quotation</th><th>Diperbarui</th></tr></thead>
          <tbody>{rows.map(r => (
            <tr key={r.id}>
              <td data-label="Nama"><a href={`/internal/clients/${r.id}/`}>{r.name}</a></td>
              <td data-label="Nama legal">{r.legal_name ?? '—'}</td>
              <td data-label="Industri">{r.industry ?? '—'}</td>
              <td data-label="Kontak">{r.primary_contact ?? '—'}</td>
              <td data-label="Quotation" className="r">{r.quotation_count}</td>
              <td data-label="Diperbarui"><DateText value={r.updated_at} /></td>
            </tr>))}</tbody>
        </table></div>
      ) : <Empty>{q ? 'Tidak ada client yang cocok.' : 'Belum ada client.'}</Empty>}
      {can(actor, 'clients.edit') && (
        <section className="section">
          <details open={sp?.new === '1'}>
            <summary className="btn btn-secondary">Tambah client</summary>
            <ActionForm action={portalAction.bind(null, 'client.create', null)}>
              <div className="form-grid">
                <Input label="Nama client" name="name" required />
                <Input label="Nama legal" name="legal_name" />
                <Input label="Industri" name="industry" />
                <Input label="NPWP" name="tax_id" />
                <TextArea label="Alamat" name="address" rows={2} />
                <TextArea label="Catatan internal" name="notes" rows={2} />
              </div>
              <div className="form-actions"><Submit>Simpan client</Submit></div>
            </ActionForm>
          </details>
        </section>
      )}
    </>
  );
}
