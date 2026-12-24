import { requirePage, orNotFound } from '../../../../../../../server/session.js';
import { can } from '../../../../../../../server/rbac.js';
import { getPlan, SEVERITIES } from '../../../../../../../server/domain/maintenance.js';
import { PageHeader, Status, Notice, Input, TextArea, Check, Lock } from '../../../../../../../components/portal/ui.jsx';
import { ActionForm, Submit } from '../../../../../../../components/portal/action-form.jsx';
import { formatHours } from '../../../../../../../lib/commercial/money.js';
import { portalAction } from '../../../../actions.js';

export const metadata = { title: 'Paket maintenance' };
const act = (op, id) => portalAction.bind(null, op, id);

export default async function Plan({ params }) {
  const actor = await requirePage('maintenance.read');
  const { id } = await params;
  const p = await getPlan(actor, id).catch(orNotFound);
  const editable = p.status === 'draft' && can(actor, 'maintenance.edit');
  const owner = can(actor, 'pricing.publish');
  const money = can(actor, 'dashboard.money');
  return (
    <>
      <PageHeader crumbs={[['Dashboard', '/internal/'], ['Maintenance', '/internal/maintenance/'], [p.name]]} title={`Paket ${p.name}`} meta={<Status value={p.status} />}>
        {owner && p.status === 'draft' && <ActionForm action={act('plan.publish', p.id)}><Submit confirm="Terbitkan paket ini? Pastikan kapasitas tim sudah disetujui.">Terbitkan (owner)</Submit></ActionForm>}
        {owner && p.status === 'published' && <ActionForm action={act('plan.draft', p.id)}><Submit variant="secondary">Kembalikan ke draft</Submit></ActionForm>}
        {owner && p.status !== 'retired' && <ActionForm action={act('plan.retire', p.id)}><Submit variant="danger" confirm="Tarik paket ini? Kontrak berjalan tidak berubah.">Tarik paket</Submit></ActionForm>}
      </PageHeader>
      {p.status === 'draft' && <Notice tone="warn">Usulan blueprint — belum disahkan. Response target hanya diterbitkan setelah kapasitas disetujui; bukan jaminan penyelesaian.</Notice>}
      <ActionForm resetKey={p.lock_version} action={act('plan.save', p.id)}>
        <Lock v={p.lock_version} />
        <fieldset disabled={!editable}>
          <legend>Paket</legend>
          <div className="form-grid">
            <Input label="Nama" name="name" defaultValue={p.name} required />
            <Input label="Harga bulanan (IDR)" name="monthly_price" defaultValue={money ? (p.monthly_price ?? '') : ''} inputMode="numeric" />
            <Check label="Harga adalah minimum (+)" name="price_is_minimum" defaultChecked={p.price_is_minimum} />
            <Input label="Jam minor improvement / bulan" name="included_hours" defaultValue={formatHours(p.included_hours_c)} inputMode="decimal" />
            <Input label="Tarif overage (IDR/jam)" name="overage_rate" defaultValue={money ? (p.overage_rate ?? '') : ''} inputMode="numeric" />
            <Input label="Jam layanan & timezone" name="service_hours" defaultValue={p.service_hours} />
            <TextArea label="Scope (ID)" name="scope" defaultValue={p.scope} rows={3} />
            <TextArea label="Scope (EN, untuk /pricing bahasa Inggris)" name="scope_en" defaultValue={p.scope_en ?? ''} rows={3} />
          </div>
        </fieldset>
        <fieldset disabled={!editable}>
          <legend>Response target per severity (bukan jaminan penyelesaian)</legend>
          <div className="form-grid">
            {SEVERITIES.map(s => <Input key={s} label={s} name={'target_' + s} defaultValue={p.response_targets?.[s] ?? ''} />)}
          </div>
        </fieldset>
        <fieldset disabled={!editable}>
          <legend>Backup, pemulihan & batasan</legend>
          <div className="form-grid">
            <Input label="Frekuensi backup" name="backup_frequency" defaultValue={p.backup_frequency} />
            <Input label="RPO / RTO" name="rpo_rto" defaultValue={p.rpo_rto} hint="Sesuai kemampuan nyata infrastruktur" />
            <TextArea label="Exclusions (ID)" name="exclusions" defaultValue={p.exclusions} rows={3} />
            <TextArea label="Exclusions (EN)" name="exclusions_en" defaultValue={p.exclusions_en ?? ''} rows={3} />
            <Check label="Tampilkan di /pricing setelah terbit" name="public_visibility" defaultChecked={p.public_visibility} />
          </div>
        </fieldset>
        {editable && <div className="form-actions"><Submit>Simpan paket</Submit></div>}
        {!editable && p.status !== 'draft' && <p className="hint">Paket terbit tidak diubah langsung. Owner dapat mengembalikannya ke draft.</p>}
      </ActionForm>
    </>
  );
}
