import { requirePage, orNotFound } from '../../../../../../server/session.js';
import { can } from '../../../../../../server/rbac.js';
import { getPolicy } from '../../../../../../server/domain/admin.js';
import { PageHeader, Status, Notice, Input, TextArea, Lock, Pct, DateText } from '../../../../../../components/portal/ui.jsx';
import { ActionForm, Submit } from '../../../../../../components/portal/action-form.jsx';
import { bpInput, formatHours } from '../../../../../../lib/commercial/money.js';
import { portalAction } from '../../../actions.js';

export const metadata = { title: 'Detail kebijakan' };
const act = (op, id) => portalAction.bind(null, op, id);

export default async function Policy({ params }) {
  const actor = await requirePage('policies.read');
  const { id } = await params;
  const p = await getPolicy(actor, id).catch(orNotFound);
  const editable = p.status === 'draft' && can(actor, 'policies.manage');
  return (
    <>
      <PageHeader crumbs={[['Dashboard', '/internal/'], ['Kebijakan', '/internal/policies/'], [`v${p.version}`]]} title={`Kebijakan komersial v${p.version}`}
        meta={<><Status value={p.status} />{p.approved_by_name ? <> · disahkan {p.approved_by_name}, <DateText value={p.approved_at} /></> : null}</>}>
        {can(actor, 'policies.manage') && p.status === 'draft' && <ActionForm action={act('policy.activate', p.id)}><Submit confirm="Aktifkan kebijakan ini? Kebijakan aktif sebelumnya di-retire dan quotation baru memakai nilai ini.">Aktifkan (owner)</Submit></ActionForm>}
      </PageHeader>
      <Notice tone="warn" title="Semua nilai adalah usulan sampai owner mengaktifkan.">
        <ul>
          <li>Diskon tidak pernah digabung (no stacking); satu jenis per quotation, dengan alasan dan approver tercatat. Batas diskon bukan hak client.</li>
          <li>Perubahan scope diproses sebagai change request, bukan diskon terselubung.</li>
          <li>Harga di bawah cost floor hanya dengan keputusan investasi eksplisit owner.</li>
        </ul>
      </Notice>
      {p.notes && <p className="muted">{p.notes}</p>}
      <ActionForm resetKey={p.lock_version} action={act('policy.save', p.id)}>
        <Lock v={p.lock_version} />
        <fieldset disabled={!editable}>
          <legend>Margin</legend>
          <div className="form-grid">
            <Input label="Margin target (%)" name="target_margin" defaultValue={bpInput(p.target_margin_bp)} inputMode="decimal" required />
            <Input label="Margin minimum (%)" name="minimum_margin" defaultValue={bpInput(p.minimum_margin_bp)} inputMode="decimal" required hint="Di bawah ini perlu keputusan owner" />
            <Input label="Garansi bug (hari setelah acceptance)" name="warranty_days" type="number" min="0" defaultValue={p.warranty_days} />
            <Input label="Minimum billing enhancement (jam)" name="enhancement_minimum_hours" defaultValue={formatHours(p.enhancement_minimum_hours_c)} inputMode="decimal" />
          </div>
        </fieldset>
        <fieldset disabled={!editable}>
          <legend>Aturan diskon</legend>
          <div className="table-wrap"><table className="cards">
            <thead><tr><th>Jenis</th><th className="r">Min (%)</th><th className="r">Maks (%)</th><th>Butuh owner</th></tr></thead>
            <tbody>{p.discount_rules.map(r => (
              <tr key={r.code}>
                <td data-label="Jenis">{r.label}{r.requiresContract ? <><br /><span className="muted">wajib kontrak + risk review</span></> : null}</td>
                <td data-label="Min" className="r">{editable ? <input className="cell-input" name={`rule_${r.code}_min`} defaultValue={bpInput(r.minBp)} inputMode="decimal" aria-label={`Minimum ${r.label}`} /> : <Pct bp={r.minBp} />}</td>
                <td data-label="Maks" className="r">{editable ? <input className="cell-input" name={`rule_${r.code}_max`} defaultValue={bpInput(r.maxBp)} inputMode="decimal" aria-label={`Maksimum ${r.label}`} /> : <Pct bp={r.maxBp} />}</td>
                <td data-label="Owner">{r.code === 'strategic' ? 'Selalu' : (editable ? <input type="checkbox" name={`rule_${r.code}_owner`} defaultChecked={r.ownerApproval} aria-label={`Butuh owner untuk ${r.label}`} /> : (r.ownerApproval ? 'Ya' : 'Tidak'))}</td>
              </tr>))}</tbody>
          </table></div>
        </fieldset>
        <fieldset disabled={!editable}>
          <legend>Template termin pembayaran (harus total 100%)</legend>
          {p.payment_templates.map(tp => (
            <div key={tp.code} className="section">
              <h3>{tp.label}{tp.ownerApproval ? ' — butuh approval owner' : ''}</h3>
              <div className="form-grid">
                {tp.milestones.map((m, i) => (
                  <Input key={i} label={`${i + 1}. ${m.label} (%)`} name={`tpl_${tp.code}_${i}`} defaultValue={bpInput(m.percentBp)} inputMode="decimal" hint={m.trigger} />
                ))}
              </div>
            </div>
          ))}
        </fieldset>
        <fieldset disabled={!editable}>
          <legend>Syarat & catatan</legend>
          <div className="form-grid">
            <TextArea label="Syarat standar quotation (satu poin per baris)" name="terms_text" defaultValue={p.terms_text} rows={7} />
            <TextArea label="Catatan internal" name="notes" defaultValue={p.notes ?? ''} rows={2} />
          </div>
        </fieldset>
        {editable && <div className="form-actions"><Submit>Simpan draft</Submit></div>}
        {!editable && p.status !== 'draft' && <p className="hint">Kebijakan aktif/retired tidak diubah. Buat draft baru untuk revisi.</p>}
      </ActionForm>
    </>
  );
}
