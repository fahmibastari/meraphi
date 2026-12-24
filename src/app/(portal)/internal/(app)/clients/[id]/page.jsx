import { requirePage, orNotFound } from '../../../../../../server/session.js';
import { can } from '../../../../../../server/rbac.js';
import { getClient } from '../../../../../../server/domain/clients.js';
import { PageHeader, Input, TextArea, Check, Lock, Empty } from '../../../../../../components/portal/ui.jsx';
import { ActionForm, Submit } from '../../../../../../components/portal/action-form.jsx';
import { portalAction } from '../../../actions.js';

export const metadata = { title: 'Detail client' };
const act = (op, id) => portalAction.bind(null, op, id);

export default async function ClientDetail({ params }) {
  const actor = await requirePage('clients.read');
  const { id } = await params;
  const { client: c, contacts } = await getClient(actor, id).catch(orNotFound);
  const edit = can(actor, 'clients.edit');
  return (
    <>
      <PageHeader crumbs={[['Dashboard', '/internal/'], ['Client', '/internal/clients/'], [c.name]]} title={c.name} meta={c.legal_name ?? undefined} />
      <section className="section">
        <div className="section-head"><h2>Profil</h2></div>
        <ActionForm resetKey={c.lock_version} action={act('client.update', c.id)}>
          <Lock v={c.lock_version} />
          <fieldset disabled={!edit}>
            <legend>Data client</legend>
            <div className="form-grid">
              <Input label="Nama client" name="name" defaultValue={c.name} required />
              <Input label="Nama legal" name="legal_name" defaultValue={c.legal_name ?? ''} />
              <Input label="Industri" name="industry" defaultValue={c.industry ?? ''} />
              <Input label="NPWP" name="tax_id" defaultValue={c.tax_id ?? ''} />
              <TextArea label="Alamat" name="address" defaultValue={c.address ?? ''} rows={2} />
              <TextArea label="Catatan internal" name="notes" defaultValue={c.notes ?? ''} rows={3} />
            </div>
          </fieldset>
          {edit && <div className="form-actions"><Submit>Simpan</Submit></div>}
        </ActionForm>
      </section>
      <section className="section">
        <div className="section-head"><h2>Kontak</h2></div>
        {contacts.length ? (
          <div className="table-wrap"><table className="cards">
            <thead><tr><th>Nama</th><th>Jabatan</th><th>Email</th><th>Telepon</th><th>Penagihan</th>{edit && <th><span className="sr-only">Aksi</span></th>}</tr></thead>
            <tbody>{contacts.map(k => (
              <tr key={k.id}>
                <td data-label="Nama">{k.name}</td><td data-label="Jabatan">{k.title ?? '—'}</td>
                <td data-label="Email">{k.email ? <a href={`mailto:${k.email}`}>{k.email}</a> : '—'}</td>
                <td data-label="Telepon">{k.phone ?? '—'}</td><td data-label="Penagihan">{k.is_billing ? 'Ya' : '—'}</td>
                {edit && <td data-label="Aksi"><ActionForm action={act('client.contact.archive', k.id)}><Submit variant="danger" className="btn-small" confirm={`Arsipkan kontak ${k.name}?`}>Arsipkan</Submit></ActionForm></td>}
              </tr>))}</tbody>
          </table></div>
        ) : <Empty>Belum ada kontak. Quotation membutuhkan kontak penagihan.</Empty>}
        {edit && (
          <details>
            <summary className="btn btn-secondary">Tambah kontak</summary>
            <ActionForm action={act('client.contact', c.id)}>
              <div className="form-grid">
                <Input label="Nama" name="name" required />
                <Input label="Jabatan" name="title" />
                <Input label="Email" name="email" type="email" />
                <Input label="Telepon" name="phone" type="tel" />
                <Check label="Kontak penagihan" name="is_billing" />
              </div>
              <div className="form-actions"><Submit>Tambah kontak</Submit></div>
            </ActionForm>
          </details>
        )}
      </section>
    </>
  );
}
