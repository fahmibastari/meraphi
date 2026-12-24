import { requirePage } from '../../../../../server/session.js';
import { can } from '../../../../../server/rbac.js';
import { listServices, CATEGORIES, UNITS } from '../../../../../server/domain/catalog.js';
import { PageHeader, Status, Money, Notice, Input, Select, TextArea, Check } from '../../../../../components/portal/ui.jsx';
import { ActionForm, Submit } from '../../../../../components/portal/action-form.jsx';
import { portalAction } from '../../actions.js';
import { CATEGORY_LABELS, UNIT_LABELS } from '../../../../../components/portal/labels.js';

export const metadata = { title: 'Layanan & harga' };

export default async function Services() {
  const actor = await requirePage('services.read');
  const rows = await listServices(actor);
  const published = rows.filter(r => r.published_version).length;
  return (
    <>
      <PageHeader crumbs={[['Dashboard', '/internal/'], ['Layanan & harga']]} title="Layanan & harga publik" meta={`${rows.length} layanan · ${published} terbit di /pricing`} />
      <Notice tone="warn" title="Harga mulai = starting price, bukan harga final.">
        Seed awal berstatus draft (usulan blueprint, belum disahkan dan bukan benchmark industri). Publik hanya melihat versi yang diterbitkan owner. Perubahan harga tidak mengubah quotation yang sudah terbit.
      </Notice>
      <div className="table-wrap">
        <table className="cards">
          <thead><tr><th>Kode</th><th>Layanan</th><th>Kategori</th><th className="r">Harga terbit</th><th>Versi terbuka</th><th className="r">Harga draft</th></tr></thead>
          <tbody>
            {rows.map(r => (
              <tr key={r.id}>
                <td data-label="Kode"><a href={`/internal/services/${r.id}/`}>{r.code}</a></td>
                <td data-label="Layanan">{r.published_name ?? r.open_name}</td>
                <td data-label="Kategori">{CATEGORY_LABELS[r.category]}</td>
                <td data-label="Harga terbit" className="r">{r.published_version ? <>{r.published_price === null ? 'Custom' : <Money value={r.published_price} />} <span className="muted">{UNIT_LABELS[r.published_unit]} · v{r.published_version}</span></> : <span className="muted">Belum terbit</span>}</td>
                <td data-label="Versi terbuka">{r.open_status ? <><Status value={r.open_status} /> v{r.open_version}</> : <span className="muted">—</span>}</td>
                <td data-label="Harga draft" className="r">{r.open_status ? (r.open_price === null ? 'Custom' : <Money value={r.open_price} />) : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {can(actor, 'services.draft') && (
        <section className="section">
          <details>
            <summary className="btn btn-secondary">Tambah layanan</summary>
            <ActionForm action={portalAction.bind(null, 'service.create', null)}>
              <div className="form-grid">
                <Input label="Kode (slug)" name="code" required hint="huruf kecil, angka, tanda hubung" />
                <Select label="Kategori" name="category" options={CATEGORIES.map(c => [c, CATEGORY_LABELS[c]])} />
                <Select label="Unit" name="unit" options={UNITS.map(u => [u, UNIT_LABELS[u]])} />
                <Input label="Harga mulai (IDR)" name="starting_price" inputMode="numeric" hint="Kosongkan untuk harga custom" />
                <Input label="Nama (EN)" name="name_en" required />
                <Input label="Nama (ID)" name="name_id" required />
                <TextArea label="Deskripsi (EN)" name="description_en" rows={2} wide={false} />
                <TextArea label="Deskripsi (ID)" name="description_id" rows={2} wide={false} />
                <TextArea label="Deliverables (EN), satu per baris" name="deliverables_en" rows={3} wide={false} />
                <TextArea label="Deliverables (ID), satu per baris" name="deliverables_id" rows={3} wide={false} />
                <TextArea label="Exclusions (EN), satu per baris" name="exclusions_en" rows={3} wide={false} />
                <TextArea label="Exclusions (ID), satu per baris" name="exclusions_id" rows={3} wide={false} />
                <Check label="Tampilkan di /pricing setelah terbit" name="public_visibility" defaultChecked />
              </div>
              <div className="form-actions"><Submit>Buat draft layanan</Submit></div>
            </ActionForm>
          </details>
        </section>
      )}
    </>
  );
}
