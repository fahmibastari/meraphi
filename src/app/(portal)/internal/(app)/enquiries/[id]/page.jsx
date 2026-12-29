import { requirePage, orNotFound } from '../../../../../../server/session.js';
import { can } from '../../../../../../server/rbac.js';
import { getEnquiry, ENQUIRY_STATUSES } from '../../../../../../server/domain/enquiries.js';
import { copy } from '../../../../../../lib/content.js';
import { PageHeader, Select, TextArea, Lock, Status, STATUS, DateText } from '../../../../../../components/portal/ui.jsx';
import { ActionForm, Submit } from '../../../../../../components/portal/action-form.jsx';
import { portalAction } from '../../../actions.js';

export const metadata = { title: 'Detail pesan' };
const act = (op, id) => portalAction.bind(null, op, id);

export default async function EnquiryDetail({ params }) {
  const actor = await requirePage('enquiries.read');
  const { id } = await params;
  const e = await getEnquiry(actor, id).catch(orNotFound);
  const edit = can(actor, 'enquiries.edit');
  const reply = `mailto:${encodeURIComponent(e.email)}?subject=${encodeURIComponent('Re: ' + copy[e.locale].briefTitle)}`;
  return (
    <>
      <PageHeader crumbs={[['Dashboard', '/internal/'], ['Pesan masuk', '/internal/enquiries/'], [e.name]]} title={e.name} meta={e.business ?? undefined}>
        <a className="btn btn-primary" href={reply}>Balas lewat email</a>
      </PageHeader>
      <section className="section">
        <div className="section-head"><h2>Pesan</h2><Status value={e.status} /></div>
        <dl className="facts">
          <dt>Email</dt><dd>{e.email}</dd>
          <dt>Bidang</dt><dd>{e.area}</dd>
          <dt>Anggaran</dt><dd>{e.budget ?? '—'}</dd>
          <dt>Bahasa</dt><dd>{e.locale === 'id' ? 'Indonesia' : 'Inggris'}</dd>
          <dt>Masuk</dt><dd><DateText value={e.created_at} time /></dd>
          {e.client_id && <><dt>Client</dt><dd><a href={`/internal/clients/${e.client_id}/`}>{e.client_name}</a></dd></>}
        </dl>
        <p className="enquiry-text">{e.details}</p>
      </section>
      {edit && (
        <section className="section">
          <div className="section-head"><h2>Tindak lanjut</h2></div>
          <ActionForm resetKey={e.lock_version} action={act('enquiry.update', e.id)}>
            <Lock v={e.lock_version} />
            <div className="form-grid">
              <Select label="Status" name="status" defaultValue={e.status} options={ENQUIRY_STATUSES.map(s => [s, STATUS[s]])} />
              <TextArea label="Catatan internal" name="notes" defaultValue={e.notes ?? ''} rows={3} />
            </div>
            <div className="form-actions"><Submit>Simpan</Submit></div>
          </ActionForm>
          <div className="toolbar enquiry-actions">
            {!e.client_id && can(actor, 'clients.edit') && <ActionForm action={act('enquiry.client', e.id)}><Submit variant="secondary">Jadikan client</Submit></ActionForm>}
            <ActionForm action={act('enquiry.delete', e.id)}><Submit variant="danger" confirm={`Hapus permanen pesan dari ${e.name}?`}>Hapus permanen</Submit></ActionForm>
          </div>
        </section>
      )}
    </>
  );
}
