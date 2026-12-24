import { requirePage } from '../../../../../server/session.js';
import { can } from '../../../../../server/rbac.js';
import { listPlans, listContracts } from '../../../../../server/domain/maintenance.js';
import { clientOptions } from '../../../../../server/domain/clients.js';
import { listQuotations } from '../../../../../server/domain/quotations.js';
import { PageHeader, Status, Money, Notice, DateText, Empty, Input, Select, TextArea, Check, Hours } from '../../../../../components/portal/ui.jsx';
import { ActionForm, Submit } from '../../../../../components/portal/action-form.jsx';
import { todayJakarta } from '../../../../../server/util.js';
import { portalAction } from '../../actions.js';

export const metadata = { title: 'Maintenance' };

export default async function Maintenance() {
  const actor = await requirePage('maintenance.read');
  const [plans, contracts] = await Promise.all([listPlans(actor), listContracts(actor)]);
  const edit = can(actor, 'maintenance.edit');
  const clients = edit ? await clientOptions(actor) : [];
  const quotes = edit && can(actor, 'docs.read') ? (await listQuotations(actor)).filter(q => ['issued', 'accepted'].includes(q.status)) : [];
  return (
    <>
      <PageHeader crumbs={[['Dashboard', '/internal/'], ['Maintenance']]} title="Maintenance & SLA" meta={`${plans.length} paket · ${contracts.filter(k => k.status === 'active').length} kontrak aktif`} />
      <Notice tone="warn" title="Batas layanan">
        <ul>
          <li>Tidak ada janji 24/7 tanpa staf yang tersedia. Response target bukan jaminan waktu penyelesaian.</li>
          <li>Paket hanya diterbitkan owner setelah kapasitas disetujui. Infrastruktur, lisensi dan downtime pihak ketiga di luar paket.</li>
          <li>Garansi bug 90 hari setelah acceptance terpisah dari maintenance; bonus maintenance wajib menyebut tier, periode, batas jam, exclusions dan biaya internal.</li>
        </ul>
      </Notice>
      <section className="section">
        <div className="section-head"><h2>Paket</h2></div>
        <div className="table-wrap"><table className="cards">
          <thead><tr><th>Paket</th><th>Status</th><th className="r">Bulanan</th><th className="r">Jam termasuk</th><th>Publik</th></tr></thead>
          <tbody>{plans.map(p => (
            <tr key={p.id}>
              <td data-label="Paket"><a href={`/internal/maintenance/plans/${p.id}/`}>{p.name}</a></td>
              <td data-label="Status"><Status value={p.status} /></td>
              <td data-label="Bulanan" className="r">{can(actor, 'dashboard.money') ? (p.monthly_price === null ? '—' : <><Money value={p.monthly_price} />{p.price_is_minimum ? '+' : ''}</>) : '—'}</td>
              <td data-label="Jam termasuk" className="r"><Hours c={p.included_hours_c} /></td>
              <td data-label="Publik">{p.public_visibility ? 'Ya' : 'Tidak'}</td>
            </tr>))}</tbody>
        </table></div>
      </section>
      <section className="section">
        <div className="section-head"><h2>Kontrak</h2></div>
        {contracts.length ? (
          <div className="table-wrap"><table className="cards">
            <thead><tr><th>Client</th><th>Paket</th><th>Status</th><th>Periode</th><th>Renewal</th><th className="r">Jam bulan ini</th><th className="r">Biaya/bulan</th></tr></thead>
            <tbody>{contracts.map(k => (
              <tr key={k.id}>
                <td data-label="Client"><a href={`/internal/maintenance/contracts/${k.id}/`}>{k.client_name}</a></td>
                <td data-label="Paket">{k.plan_name}{k.is_bonus ? ' (bonus)' : ''}</td>
                <td data-label="Status"><Status value={k.status} /></td>
                <td data-label="Periode"><DateText value={k.start_date} /> – <DateText value={k.end_date} /></td>
                <td data-label="Renewal"><DateText value={k.renewal_date} /></td>
                <td data-label="Jam bulan ini" className={'r' + (k.hours_this_month > k.included_hours_c ? ' over' : '')}><Hours c={k.hours_this_month} /> / <Hours c={k.included_hours_c} /></td>
                <td data-label="Biaya/bulan" className="r">{k.monthly_fee === undefined ? '—' : <Money value={k.monthly_fee} />}</td>
              </tr>))}</tbody>
          </table></div>
        ) : <Empty>Belum ada kontrak maintenance.</Empty>}
      </section>
      {edit && (
        <section className="section">
          <details>
            <summary className="btn btn-secondary">Buat kontrak</summary>
            <ActionForm action={portalAction.bind(null, 'contract.create', null)}>
              <div className="form-grid">
                <Select label="Client" name="client_id" required options={[['', '— pilih —'], ...clients.map(c => [c.id, c.name])]} />
                <Select label="Paket" name="plan_id" required options={[['', '— pilih —'], ...plans.filter(p => p.status !== 'retired').map(p => [p.id, `${p.name} (${p.status})`])]} />
                <Select label="Quotation (opsional)" name="quotation_id" options={[['', '— tidak ada —'], ...quotes.map(q => [q.id, `${q.number} rev.${q.revision} · ${q.client_name}`])]} />
                <Input label="Mulai" name="start_date" type="date" defaultValue={todayJakarta()} required />
                <Input label="Durasi (bulan)" name="months" type="number" min="1" max="60" defaultValue="12" required />
                <TextArea label="Catatan" name="notes" rows={2} />
              </div>
              <fieldset>
                <legend>Bonus maintenance (opsional)</legend>
                <Check label="Kontrak ini adalah bonus (tanpa biaya bulanan)" name="is_bonus" hint="Wajib isi batas jam, exclusions dan biaya internal bonus." />
                <div className="form-grid">
                  <Input label="Batas jam bonus / bulan" name="bonus_cap_hours" inputMode="decimal" />
                  <Input label="Biaya internal bonus (IDR)" name="bonus_internal_cost" inputMode="numeric" />
                  <TextArea label="Exclusions bonus" name="bonus_exclusions" rows={2} />
                </div>
              </fieldset>
              <div className="form-actions"><Submit>Buat kontrak</Submit></div>
            </ActionForm>
          </details>
        </section>
      )}
    </>
  );
}
