import { notFound } from 'next/navigation';
import { requirePage } from '../../../../../../server/session.js';
import { can } from '../../../../../../server/rbac.js';
import { getEstimate } from '../../../../../../server/domain/estimates.js';
import { PageHeader, Status, Money, Pct, Hours, Notice, Input, Select, TextArea, Lock, DateText, Hidden } from '../../../../../../components/portal/ui.jsx';
import { ActionForm, Submit } from '../../../../../../components/portal/action-form.jsx';
import { portalAction } from '../../../actions.js';
import { formatHours, bpInput } from '../../../../../../lib/commercial/money.js';

export const metadata = { title: 'Detail estimate' };
// Unknown or inaccessible ids render the portal 404 instead of an error page.
const miss = e => (e?.status === 404 ? notFound() : Promise.reject(e));
const act = (op, id) => portalAction.bind(null, op, id);
const has = v => v !== undefined;
const hrs = v => (v === null || v === undefined ? '' : formatHours(v));
const BASE = { labor: 'basis: labor', direct: 'basis: biaya langsung', amount: 'nominal tetap' };
const SCENARIO = { hours_opt_c: 'Optimis', hours_likely_c: 'Likely', hours_pess_c: 'Pesimis' };

function Row({ label, children, className }) {
  return <><dt>{label}</dt><dd className={className}>{children}</dd></>;
}

export default async function EstimateDetail({ params }) {
  const actor = await requirePage('estimates.read');
  const { id } = await params;
  const { estimate: e, lines, summary: s, scenarios, revisions, roles } = await getEstimate(actor, id).catch(miss);
  const canEdit = can(actor, 'estimates.edit'), canApprove = can(actor, 'estimates.approve');
  const editable = canEdit && e.status === 'draft';
  const costs = has(e.vendor_cost), money = has(e.list_price);
  const roleName = Object.fromEntries(roles.map(r => [r.code, r.name]));
  const p = s.pricing;
  return (
    <>
      <PageHeader crumbs={[['Dashboard', '/internal/'], ['Estimate', '/internal/estimates/'], [`${e.number} rev.${e.revision}`]]}
        title={e.project_name} meta={<>{e.client_name} · <Status value={e.status} /> · estimator {e.estimator_name ?? '—'}</>}>
        <a className="btn btn-secondary" href={`/internal/estimates/${e.id}/export/`}>Ekspor CSV internal</a>
        {editable && <ActionForm action={act('estimate.refresh', e.id)}><Submit variant="secondary" confirm="Perbarui snapshot billing/cost rate semua baris dari rate card dan cost rate terkini?">Perbarui snapshot tarif</Submit></ActionForm>}
        {editable && <ActionForm action={act('estimate.submit', e.id)}><Submit>Ajukan review</Submit></ActionForm>}
        {canApprove && e.status === 'review' && <>
          <ActionForm action={act('estimate.return', e.id)}><Submit variant="secondary">Kembalikan ke draft</Submit></ActionForm>
          <ActionForm action={act('estimate.approve', e.id)}><Submit confirm="Setujui estimate ini? Revisi sebelumnya akan digantikan.">Setujui estimate</Submit></ActionForm>
        </>}
        {canEdit && ['approved', 'superseded'].includes(e.status) && <ActionForm action={act('estimate.revise', e.id)}><Submit variant="secondary">Buat revisi</Submit></ActionForm>}
      </PageHeader>

      <section className="section">
        <dl className="facts">
          <dt>Rate card</dt><dd>{e.rate_card_version ? <>v{e.rate_card_version} {e.rate_card_name} <Status value={e.rate_card_status} /></> : 'Belum ada rate card'}</dd>
          <dt>Cost rate</dt><dd>{e.cost_version ? <>v{e.cost_version} <Status value={e.cost_version_status} /></> : 'Cost rate belum aktif'}</dd>
          <dt>Margin target / minimum</dt><dd><Pct bp={e.target_margin_bp} /> / <Pct bp={e.minimum_margin_bp} /></dd>
          {e.approved_by_name && <><dt>Disetujui</dt><dd>{e.approved_by_name}, <DateText value={e.approved_at} time /></dd></>}
          {e.cost_exception_note && <><dt>Exception owner</dt><dd>{e.cost_exception_note} ({e.cost_exception_by_name})</dd></>}
        </dl>
        {e.rate_card_version && e.rate_card_status !== 'approved' && <Notice tone="warn" title="Rate card belum disetujui.">Billing rate pada estimate ini berasal dari draft rate card (usulan) dan dapat berubah.</Notice>}
      </section>

      {canApprove && ['draft', 'review'].includes(e.status) && (
        <section className="section">
          <details>
            <summary className="btn btn-secondary">Catat exception owner (biaya/margin)</summary>
            <ActionForm action={act('estimate.exception', e.id)}>
              <TextArea label="Alasan keputusan owner" name="cost_exception_note" required rows={3} defaultValue={e.cost_exception_note ?? ''} hint="Wajib bila cost rate belum lengkap atau margin di bawah minimum. Dicatat di audit log." />
              <div className="form-actions"><Submit>Simpan exception</Submit></div>
            </ActionForm>
          </details>
        </section>
      )}

      <div className="split">
        <div>
          <ActionForm resetKey={e.lock_version} action={act('estimate.save', e.id)}>
            <Lock v={e.lock_version} />
            <Hidden name="line_count" value={lines.length} />
            <fieldset disabled={!editable}>
              <legend>Scope</legend>
              <div className="form-grid">
                <Input label="Nama project" name="project_name" defaultValue={e.project_name} required wide />
                <TextArea label="Ringkasan scope" name="scope_summary" defaultValue={e.scope_summary} rows={3} />
                <TextArea label="Asumsi" name="assumptions" defaultValue={e.assumptions} rows={3} wide={false} />
                <TextArea label="Exclusions" name="exclusions" defaultValue={e.exclusions} rows={3} wide={false} />
              </div>
            </fieldset>

            <fieldset disabled={!editable}>
              <legend>WBS</legend>
              <div className="table-wrap">
                <table className="wbs cards">
                  <thead><tr><th>#</th><th>Modul</th><th>Task</th><th>Peran</th><th>Opt</th><th>Likely</th><th>Pes</th><th>Jam</th><th>Qty</th>{costs && <th>Biaya langsung</th>}<th>Detail</th>{editable && <th>Aksi</th>}</tr></thead>
                  <tbody>{lines.map((l, i) => (
                    <tr key={l.id}>
                      <td data-label="#">{i + 1}<Hidden name={`line_${i}_id`} value={l.id} /></td>
                      <td data-label="Modul"><input aria-label={`Modul baris ${i + 1}`} name={`line_${i}_module`} defaultValue={l.module} /></td>
                      <td data-label="Task"><input aria-label={`Task baris ${i + 1}`} name={`line_${i}_task`} defaultValue={l.task} /></td>
                      <td data-label="Peran"><select aria-label={`Peran baris ${i + 1}`} name={`line_${i}_role_code`} defaultValue={l.role_code}>{roles.map(r => <option key={r.code} value={r.code}>{r.name}</option>)}</select></td>
                      <td data-label="Opt"><input className="h" aria-label={`Jam optimis baris ${i + 1}`} name={`line_${i}_hours_opt`} defaultValue={hrs(l.hours_opt_c)} inputMode="decimal" /></td>
                      <td data-label="Likely"><input className="h" aria-label={`Jam likely baris ${i + 1}`} name={`line_${i}_hours_likely`} defaultValue={hrs(l.hours_likely_c)} inputMode="decimal" /></td>
                      <td data-label="Pes"><input className="h" aria-label={`Jam pesimis baris ${i + 1}`} name={`line_${i}_hours_pess`} defaultValue={hrs(l.hours_pess_c)} inputMode="decimal" /></td>
                      <td data-label="Jam"><input className="h" aria-label={`Jam terpilih baris ${i + 1}`} name={`line_${i}_hours`} defaultValue={hrs(l.hours_c)} inputMode="decimal" /></td>
                      <td data-label="Qty"><input className="q" aria-label={`Qty baris ${i + 1}`} name={`line_${i}_quantity`} defaultValue={l.quantity} inputMode="numeric" /></td>
                      {costs && <td data-label="Biaya langsung"><input aria-label={`Biaya langsung baris ${i + 1}`} name={`line_${i}_direct_expense`} defaultValue={l.direct_expense || ''} inputMode="numeric" /></td>}
                      <td data-label="Detail">
                        <details>
                          <summary>Dependensi, acceptance, risiko</summary>
                          <input aria-label={`Dependensi baris ${i + 1}`} placeholder="Dependensi" name={`line_${i}_dependency`} defaultValue={l.dependency} />
                          <textarea aria-label={`Acceptance baris ${i + 1}`} placeholder="Kriteria acceptance" name={`line_${i}_acceptance`} defaultValue={l.acceptance} rows={2} />
                          <textarea aria-label={`Risiko baris ${i + 1}`} placeholder="Catatan risiko" name={`line_${i}_risk_note`} defaultValue={l.risk_note} rows={2} />
                        </details>
                        {(has(l.billing_rate) || has(l.cost_rate)) && <p className="hint">
                          {has(l.billing_rate) && <>Billing {l.billing_rate === null ? 'kosong' : <Money value={l.billing_rate} />}/j</>}
                          {has(l.cost_rate) && <> · Cost {l.cost_rate === null ? <strong>belum ada</strong> : <Money value={l.cost_rate} />}/j</>}
                        </p>}
                      </td>
                      {editable && <td data-label="Aksi" className="ops">
                        <Submit variant="secondary" className="btn-small" name="intent" value={`up:${i}`}>Naik</Submit>
                        <Submit variant="secondary" className="btn-small" name="intent" value={`down:${i}`}>Turun</Submit>
                        <Submit variant="secondary" className="btn-small" name="intent" value={`duplicate:${i}`}>Duplikat</Submit>
                        <Submit variant="danger" className="btn-small" name="intent" value={`remove:${i}`} confirm={`Hapus baris ${i + 1}?`}>Hapus</Submit>
                      </td>}
                    </tr>))}</tbody>
                </table>
              </div>
              {lines.length === 0 && <p className="empty">Belum ada baris WBS.</p>}
              {editable && <div className="form-actions"><Submit variant="secondary" name="intent" value="add">Tambah baris</Submit></div>}
            </fieldset>

            {costs && (
              <fieldset disabled={!editable}>
                <legend>Biaya internal (owner/finance)</legend>
                <div className="form-grid">
                  <Input label="Biaya vendor" name="vendor_cost" defaultValue={e.vendor_cost} inputMode="numeric" />
                  <Input label="Infrastruktur project" name="infra_cost" defaultValue={e.infra_cost} inputMode="numeric" />
                  <Input label="Biaya langsung lain" name="other_direct_cost" defaultValue={e.other_direct_cost} inputMode="numeric" />
                  <Select label="Mode overhead" name="overhead_mode" defaultValue={e.overhead_mode} options={[['percent', 'Persentase × basis'], ['amount', 'Nominal teralokasi']]} />
                  <Input label="Overhead %" name="overhead_pct" defaultValue={bpInput(e.overhead_bp)} inputMode="decimal" />
                  <Input label="Overhead nominal" name="overhead_amount" defaultValue={e.overhead_amount} inputMode="numeric" />
                  <Select label="Basis overhead %" name="overhead_base" defaultValue={e.overhead_base} options={[['labor', 'Labor'], ['direct', 'Biaya langsung']]} hint="Pilih satu basis; hindari double counting." />
                  <Input label="Contingency %" name="contingency_pct" defaultValue={bpInput(e.contingency_bp)} inputMode="decimal" hint="× (biaya langsung + overhead)" />
                </div>
              </fieldset>
            )}
            {money && (
              <fieldset disabled={!editable}>
                <legend>Harga</legend>
                <div className="form-grid">
                  <Input label="Biaya yang ditagihkan" name="chargeable_expenses" defaultValue={e.chargeable_expenses} inputMode="numeric" />
                  <Input label="List price" name="list_price" defaultValue={e.list_price ?? ''} inputMode="numeric" hint="Kosongkan untuk memakai suggested price" />
                  <Input label="Diskon % (skenario)" name="discount_pct" defaultValue={bpInput(e.discount_bp)} inputMode="decimal" />
                </div>
              </fieldset>
            )}
            {editable && <div className="form-actions"><Submit>Simpan estimate</Submit></div>}
          </ActionForm>
        </div>

        <aside className="summary sticky" aria-label="Ringkasan estimate">
          <h2>Ringkasan</h2>
          {!s.costKnown && (has(s.totalCost) || has(s.billingBaseline)) && (
            <Notice tone="bad" title="Margin unknown">Cost rate belum ada untuk: {s.missingCostRoles.map(r => roleName[r] ?? r).join(', ')}. Approval diblokir sampai diisi atau owner mencatat exception.</Notice>
          )}
          <dl>
            <Row label="Total jam"><Hours c={s.hoursC} /></Row>
            {has(s.billingBaseline) && <Row label="Billing baseline"><Money value={s.billingBaseline} /></Row>}
            {has(s.totalCost) && <>
              <Row label="Labor"><Money value={s.labor} /></Row>
              <Row label="Biaya langsung"><Money value={s.direct} /></Row>
              <Row label={`Overhead (${BASE[s.overheadBaseLabel]})`}><Money value={s.overhead} /></Row>
              <Row label="Contingency (basis langsung + overhead)"><Money value={s.contingency} /></Row>
              <Row label="Total biaya C" className="total"><Money value={s.totalCost} /></Row>
              <Row label="Price floor (target margin)"><Money value={s.priceFloor} /></Row>
            </>}
            {has(s.suggestedPrice) && <Row label="Suggested price"><Money value={s.suggestedPrice} /></Row>}
          </dl>
          {p && (
            <dl>
              <Row label="List price"><Money value={p.listPrice} /></Row>
              <Row label="Diskon"><Money value={p.discount} /></Row>
              <Row label="Net (sebelum pajak)" className="total"><Money value={p.net} /></Row>
              {has(p.grossProfit) && <>
                <Row label="Gross profit"><Money value={p.grossProfit} /></Row>
                <Row label="Margin">{p.marginBp === null ? 'unknown' : <Pct bp={p.marginBp} />} <span className="muted">min. <Pct bp={e.minimum_margin_bp} /></span></Row>
                <Row label="Plafon diskon (margin min.)">{p.discountCeilingBp === null ? '—' : <Pct bp={p.discountCeilingBp} />}</Row>
              </>}
            </dl>
          )}
          {p?.belowFloor && <Notice tone="bad" title="Reprice">List price di bawah price floor margin minimum (<Money value={p.minimumFloor} />).</Notice>}
          {p?.marginBp !== null && p?.marginBp !== undefined && p.marginBp < e.minimum_margin_bp && <Notice tone="warn">Margin di bawah minimum kebijakan.</Notice>}
          <p className="hint">Semua angka dihitung ulang di server dari baris tersimpan.</p>
        </aside>
      </div>

      <div className="cols">
        {[['Subtotal per modul', s.byModule, k => k], ['Subtotal per peran', s.byRole, k => roleName[k] ?? k]].map(([title, groups, label]) => (
          <section className="section" key={title}>
            <div className="section-head"><h2>{title}</h2></div>
            <div className="table-wrap">
              <table className="cards">
                <thead><tr><th>Grup</th><th className="r">Jam</th>{has(groups[0]?.billing) && <th className="r">Billing</th>}{has(groups[0]?.cost) && <th className="r">Biaya</th>}</tr></thead>
                <tbody>{groups.map(g => (
                  <tr key={g.key}>
                    <td data-label="Grup">{label(g.key)}</td>
                    <td data-label="Jam" className="r"><Hours c={g.hoursC} /></td>
                    {has(g.billing) && <td data-label="Billing" className="r"><Money value={g.billing} /></td>}
                    {has(groups[0]?.cost) && <td data-label="Biaya" className="r">{g.cost === null ? 'unknown' : <Money value={g.cost} />}</td>}
                  </tr>))}</tbody>
              </table>
            </div>
          </section>
        ))}
      </div>

      <div className="cols">
        <section className="section">
          <div className="section-head"><h2>Perbandingan skenario</h2></div>
          <div className="table-wrap">
            <table className="cards">
              <thead><tr><th>Skenario</th><th className="r">Jam</th>{has(scenarios[0]?.totalCost) && <th className="r">Total biaya</th>}{has(scenarios[0]?.suggestedPrice) && <th className="r">Suggested</th>}</tr></thead>
              <tbody>{scenarios.map(sc => (
                <tr key={sc.key}>
                  <td data-label="Skenario">{SCENARIO[sc.key]}</td>
                  <td data-label="Jam" className="r"><Hours c={sc.hoursC} /></td>
                  {has(sc.totalCost) && <td data-label="Total biaya" className="r">{sc.totalCost === null ? 'unknown' : <Money value={sc.totalCost} />}</td>}
                  {has(sc.suggestedPrice) && <td data-label="Suggested" className="r"><Money value={sc.suggestedPrice} /></td>}
                </tr>))}</tbody>
            </table>
          </div>
          <p className="hint">Baris tanpa jam skenario memakai jam terpilih.</p>
        </section>
        <section className="section">
          <div className="section-head"><h2>Revisi</h2></div>
          <ul>{revisions.map(r => (
            <li key={r.id}>{r.id === e.id ? <strong>rev.{r.revision}</strong> : <a href={`/internal/estimates/${r.id}/`}>rev.{r.revision}</a>} <Status value={r.status} /> <DateText value={r.updated_at} /></li>
          ))}</ul>
        </section>
      </div>
    </>
  );
}
