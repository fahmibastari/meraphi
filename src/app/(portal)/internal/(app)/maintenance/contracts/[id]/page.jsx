import { requirePage, orNotFound } from '../../../../../../../server/session.js';
import { can } from '../../../../../../../server/rbac.js';
import { getContract, SEVERITIES } from '../../../../../../../server/domain/maintenance.js';
import { PageHeader, Status, Money, DateText, Empty, Input, Select, TextArea, Hours, Notice } from '../../../../../../../components/portal/ui.jsx';
import { ActionForm, Submit } from '../../../../../../../components/portal/action-form.jsx';
import { todayJakarta } from '../../../../../../../server/util.js';
import { portalAction } from '../../../../actions.js';

export const metadata = { title: 'Kontrak maintenance' };
const act = (op, id) => portalAction.bind(null, op, id);

export default async function Contract({ params }) {
  const actor = await requirePage('maintenance.read');
  const { id } = await params;
  const { contract: k, usage, monthly } = await getContract(actor, id).catch(orNotFound);
  const edit = can(actor, 'maintenance.edit') && k.status === 'active';
  return (
    <>
      <PageHeader crumbs={[['Dashboard', '/internal/'], ['Maintenance', '/internal/maintenance/'], [k.client_name]]} title={`${k.plan_name} · ${k.client_name}`}
        meta={<><Status value={k.status} /> · <DateText value={k.start_date} /> – <DateText value={k.end_date} /></>}>
        {edit && <ActionForm action={act('contract.ended', k.id)}><Submit variant="secondary" confirm="Tandai kontrak selesai?">Tandai selesai</Submit></ActionForm>}
        {edit && <ActionForm action={act('contract.cancelled', k.id)}><Submit variant="danger" confirm="Batalkan kontrak ini?">Batalkan</Submit></ActionForm>}
      </PageHeader>
      <div className="cols">
        <section className="section">
          <div className="section-head"><h2>Ketentuan</h2></div>
          <dl className="facts">
            <dt>Versi kontrak</dt><dd>{k.contract_version}</dd>
            <dt>Biaya bulanan</dt><dd>{k.monthly_fee === undefined ? '—' : <Money value={k.monthly_fee} />}</dd>
            <dt>Jam termasuk</dt><dd><Hours c={k.included_hours_c} /> / bulan</dd>
            <dt>Tarif overage</dt><dd>{k.overage_rate === undefined || k.overage_rate === null ? '—' : <Money value={k.overage_rate} />}</dd>
            <dt>Renewal</dt><dd><DateText value={k.renewal_date} /></dd>
            <dt>Quotation</dt><dd>{k.quotation_number ?? '—'}</dd>
            {k.notes && <><dt>Catatan</dt><dd>{k.notes}</dd></>}
          </dl>
        </section>
        {k.is_bonus && (
          <section className="section">
            <div className="section-head"><h2>Bonus maintenance</h2></div>
            <dl className="facts">
              <dt>Tier</dt><dd>{k.plan_name}</dd>
              <dt>Periode</dt><dd><DateText value={k.start_date} /> – <DateText value={k.end_date} /></dd>
              <dt>Batas jam</dt><dd>{k.bonus_cap_hours_c === null ? '—' : <Hours c={k.bonus_cap_hours_c} />} / bulan</dd>
              <dt>Exclusions</dt><dd>{k.bonus_exclusions}</dd>
              {k.bonus_internal_cost !== undefined && <><dt>Biaya internal</dt><dd><Money value={k.bonus_internal_cost} /></dd></>}
            </dl>
          </section>
        )}
      </div>
      <section className="section">
        <div className="section-head"><h2>Pemakaian per bulan</h2></div>
        {monthly.length ? (
          <div className="table-wrap"><table className="cards">
            <thead><tr><th>Bulan</th><th className="r">Jam terpakai</th><th className="r">Termasuk</th><th className="r">Selisih</th><th className="r">Entri</th></tr></thead>
            <tbody>{monthly.map(m => {
              const over = m.hours_c - k.included_hours_c;
              return (
                <tr key={m.month}>
                  <td data-label="Bulan">{m.month}</td>
                  <td data-label="Terpakai" className="r"><Hours c={m.hours_c} /></td>
                  <td data-label="Termasuk" className="r"><Hours c={k.included_hours_c} /></td>
                  <td data-label="Selisih" className={'r' + (over > 0 ? ' over' : '')}>{over > 0 ? <>+<Hours c={over} /> overage</> : 'dalam kuota'}</td>
                  <td data-label="Entri" className="r">{m.entries}</td>
                </tr>);
            })}</tbody>
          </table></div>
        ) : <Empty>Belum ada pemakaian tercatat.</Empty>}
      </section>
      <section className="section">
        <div className="section-head"><h2>Log pekerjaan & tiket</h2></div>
        {usage.length > 0 && (
          <div className="table-wrap"><table className="cards">
            <thead><tr><th>Tanggal</th><th className="r">Jam</th><th>Severity</th><th>Tiket</th><th>Deskripsi</th><th>Oleh</th></tr></thead>
            <tbody>{usage.map(u => (
              <tr key={u.id}>
                <td data-label="Tanggal"><DateText value={u.work_date} /></td>
                <td data-label="Jam" className="r"><Hours c={u.hours_c} /></td>
                <td data-label="Severity">{u.severity ?? '—'}</td>
                <td data-label="Tiket">{u.ticket_ref || '—'}</td>
                <td data-label="Deskripsi">{u.description}</td>
                <td data-label="Oleh">{u.created_by_name ?? '—'}</td>
              </tr>))}</tbody>
          </table></div>
        )}
        {edit ? (
          <ActionForm action={act('contract.usage', k.id)}>
            <div className="form-grid">
              <Input label="Tanggal" name="work_date" type="date" defaultValue={todayJakarta()} required />
              <Input label="Jam" name="hours" inputMode="decimal" required hint="mis. 1,5" />
              <Select label="Severity" name="severity" options={[['', '—'], ...SEVERITIES.map(s => [s, s])]} />
              <Input label="Referensi tiket" name="ticket_ref" />
              <TextArea label="Deskripsi pekerjaan" name="description" rows={2} required />
            </div>
            <div className="form-actions"><Submit>Catat pemakaian</Submit></div>
          </ActionForm>
        ) : k.status !== 'active' && <Notice>Kontrak tidak aktif; pemakaian baru tidak dicatat.</Notice>}
      </section>
    </>
  );
}
