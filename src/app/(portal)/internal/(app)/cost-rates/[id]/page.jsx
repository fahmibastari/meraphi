import { requirePage, orNotFound } from '../../../../../../server/session.js';
import { can } from '../../../../../../server/rbac.js';
import { getCostVersion } from '../../../../../../server/domain/rates.js';
import { PageHeader, Status, Notice, Input, TextArea, Lock, DateText, Money } from '../../../../../../components/portal/ui.jsx';
import { ActionForm, Submit } from '../../../../../../components/portal/action-form.jsx';
import { portalAction } from '../../../actions.js';

export const metadata = { title: 'Detail cost rate' };
const act = (op, id) => portalAction.bind(null, op, id);

export default async function CostVersion({ params }) {
  const actor = await requirePage('costs.read');
  const { id } = await params;
  const { version: v, lines } = await getCostVersion(actor, id).catch(orNotFound);
  const editable = v.status === 'draft' && can(actor, 'costs.edit');
  return (
    <>
      <PageHeader crumbs={[['Dashboard', '/internal/'], ['Cost rate', '/internal/cost-rates/'], [`v${v.version}`]]} title={`Biaya internal v${v.version}`}
        meta={<><Status value={v.status} /> · berlaku <DateText value={v.effective_from} /></>}>
        {can(actor, 'costs.approve') && v.status === 'draft' && <ActionForm action={act('cost.activate', v.id)}><Submit confirm="Aktifkan versi biaya ini? Versi aktif sebelumnya di-retire.">Aktifkan (owner)</Submit></ActionForm>}
      </PageHeader>
      <Notice tone="info">Estimate yang sudah ada tidak berubah otomatis; snapshot diperbarui eksplisit dari halaman estimate. Nominal biaya tidak disalin ke audit log.</Notice>
      <ActionForm resetKey={v.lock_version} action={act('cost.save', v.id)}>
        <Lock v={v.lock_version} />
        <fieldset disabled={!editable}>
          <legend>Masa berlaku</legend>
          <div className="form-grid">
            <Input label="Berlaku mulai" name="effective_from" type="date" defaultValue={v.effective_from ?? ''} />
            <TextArea label="Catatan" name="notes" defaultValue={v.notes ?? ''} rows={2} />
          </div>
        </fieldset>
        <div className="table-wrap"><table className="cards">
          <thead><tr><th>Peran</th><th className="r">Biaya (IDR/jam)</th><th>Dasar perhitungan</th></tr></thead>
          <tbody>{lines.map(l => (
            <tr key={l.role_code}>
              <td data-label="Peran">{l.role_name}</td>
              <td data-label="Biaya" className="r">{editable
                ? <input className="cell-input" name={'cost_' + l.role_code} defaultValue={l.amount ?? ''} inputMode="numeric" aria-label={'Biaya ' + l.role_name} />
                : (l.amount === null ? <span className="muted">belum diisi</span> : <Money value={l.amount} />)}</td>
              <td data-label="Dasar">{editable
                ? <input name={'basis_' + l.role_code} defaultValue={l.basis_note ?? ''} aria-label={'Dasar ' + l.role_name} placeholder="mis. gaji + BPJS + overhead / jam efektif" />
                : (l.basis_note ?? '—')}</td>
            </tr>))}</tbody>
        </table></div>
        {editable && <div className="form-actions"><Submit>Simpan draft</Submit><span className="hint">Kosongkan biaya untuk peran yang belum diketahui.</span></div>}
      </ActionForm>
    </>
  );
}
