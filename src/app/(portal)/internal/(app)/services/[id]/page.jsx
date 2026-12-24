import { requirePage, orNotFound } from '../../../../../../server/session.js';
import { can } from '../../../../../../server/rbac.js';
import { getService, UNITS } from '../../../../../../server/domain/catalog.js';
import { PageHeader, Status, Money, Notice, Input, Select, TextArea, Check, Lock, DateText } from '../../../../../../components/portal/ui.jsx';
import { ActionForm, Submit } from '../../../../../../components/portal/action-form.jsx';
import { portalAction } from '../../../actions.js';
import { CATEGORY_LABELS, UNIT_LABELS } from '../../../../../../components/portal/labels.js';

export const metadata = { title: 'Detail layanan' };
const act = (op, id) => portalAction.bind(null, op, id);
const list = v => (v ?? []).join('\n');

export default async function ServiceDetail({ params }) {
  const actor = await requirePage('services.read');
  const { id } = await params;
  const { service, versions } = await getService(actor, id).catch(orNotFound);
  const open = versions.find(v => ['draft', 'review'].includes(v.status));
  const published = versions.find(v => v.status === 'published');
  const canDraft = can(actor, 'services.draft'), canPublish = can(actor, 'pricing.publish');
  const shown = open ?? published ?? versions[0];
  return (
    <>
      <PageHeader crumbs={[['Dashboard', '/internal/'], ['Layanan & harga', '/internal/services/'], [service.code]]} title={shown.name_id}
        meta={`${CATEGORY_LABELS[service.category]} · ${published ? `terbit v${published.version}` : 'belum terbit'}`}>
        {canDraft && !open && !service.archived_at && <ActionForm action={act('service.revise', service.id)}><Submit variant="secondary">Buat revisi draft</Submit></ActionForm>}
        {canPublish && published && <ActionForm action={act('service.retire', service.id)}><Submit variant="danger" confirm="Tarik layanan ini dari halaman pricing publik?">Tarik dari publik</Submit></ActionForm>}
      </PageHeader>

      {open && (
        <section className="section">
          <div className="section-head"><h2>Versi {open.version} <Status value={open.status} /></h2>
            <div className="toolbar">
              {canDraft && open.status === 'draft' && <ActionForm action={act('service.submit', open.id)}><Submit variant="secondary">Ajukan review</Submit></ActionForm>}
              {canPublish && open.status === 'review' && <>
                <ActionForm action={act('service.return', open.id)}><Submit variant="secondary">Kembalikan ke draft</Submit></ActionForm>
                <ActionForm action={act('service.publish', open.id)}><Submit confirm="Terbitkan harga ini ke halaman pricing publik?">Setujui & terbitkan</Submit></ActionForm>
              </>}
            </div>
          </div>
          {open.status === 'review' && <Notice tone="warn">Menunggu keputusan owner. Draft terkunci selama review.</Notice>}
          <ActionForm resetKey={open.lock_version} action={act('service.save', open.id)}>
            <Lock v={open.lock_version} />
            <fieldset disabled={!canDraft || open.status !== 'draft'}>
              <legend>Konten publik (dua bahasa)</legend>
              <div className="form-grid">
                <Select label="Unit" name="unit" defaultValue={open.unit} options={UNITS.map(u => [u, UNIT_LABELS[u]])} />
                <Input label="Harga mulai (IDR)" name="starting_price" defaultValue={open.starting_price ?? ''} inputMode="numeric" hint="Kosongkan untuk harga custom (discovery wajib)" />
                <Input label="Nama (EN)" name="name_en" defaultValue={open.name_en} required />
                <Input label="Nama (ID)" name="name_id" defaultValue={open.name_id} required />
                <TextArea label="Deskripsi (EN)" name="description_en" defaultValue={open.description_en} rows={2} wide={false} />
                <TextArea label="Deskripsi (ID)" name="description_id" defaultValue={open.description_id} rows={2} wide={false} />
                <TextArea label="Deliverables (EN)" name="deliverables_en" defaultValue={list(open.deliverables_en)} rows={4} wide={false} hint="Satu per baris" />
                <TextArea label="Deliverables (ID)" name="deliverables_id" defaultValue={list(open.deliverables_id)} rows={4} wide={false} hint="Satu per baris" />
                <TextArea label="Exclusions (EN)" name="exclusions_en" defaultValue={list(open.exclusions_en)} rows={3} wide={false} />
                <TextArea label="Exclusions (ID)" name="exclusions_id" defaultValue={list(open.exclusions_id)} rows={3} wide={false} />
                <Check label="Tampilkan di /pricing setelah terbit" name="public_visibility" defaultChecked={open.public_visibility} />
              </div>
            </fieldset>
            {canDraft && open.status === 'draft' && <div className="form-actions"><Submit>Simpan draft</Submit></div>}
          </ActionForm>
        </section>
      )}

      <section className="section">
        <div className="section-head"><h2>Riwayat versi</h2></div>
        <div className="table-wrap">
          <table className="cards">
            <thead><tr><th>Versi</th><th>Status</th><th className="r">Harga</th><th>Unit</th><th>Diajukan</th><th>Terbit</th></tr></thead>
            <tbody>{versions.map(v => (
              <tr key={v.id}>
                <td data-label="Versi">v{v.version}</td><td data-label="Status"><Status value={v.status} /></td>
                <td data-label="Harga" className="r">{v.starting_price === null ? 'Custom' : <Money value={v.starting_price} />}</td>
                <td data-label="Unit">{UNIT_LABELS[v.unit]}</td>
                <td data-label="Diajukan">{v.submitted_by_name ? <>{v.submitted_by_name}, <DateText value={v.submitted_at} /></> : '—'}</td>
                <td data-label="Terbit">{v.published_by_name ? <>{v.published_by_name}, <DateText value={v.published_at} time /></> : '—'}</td>
              </tr>))}</tbody>
          </table>
        </div>
      </section>
    </>
  );
}
