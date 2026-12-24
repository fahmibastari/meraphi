import { TableFilter } from '../../../../../components/portal/table-filter.jsx';
import { randomUUID } from 'node:crypto';
import { requirePage } from '../../../../../server/session.js';
import { can } from '../../../../../server/rbac.js';
import { paymentOverview, quotationPayments, METHODS } from '../../../../../server/domain/payments.js';
import { receiptsForPayments } from '../../../../../server/domain/invoices.js';
import { PageHeader, Status, Money, Notice, DateText, Empty, Input, Select, TextArea, Lock, Pct } from '../../../../../components/portal/ui.jsx';
import { ActionForm, Submit } from '../../../../../components/portal/action-form.jsx';
import { METHOD_LABELS } from '../../../../../components/portal/labels.js';
import { todayJakarta } from '../../../../../server/util.js';
import { formatIDR, formatBp } from '../../../../../lib/commercial/money.js';
import { portalAction } from '../../actions.js';

export const metadata = { title: 'Pembayaran' };

export default async function Payments() {
  const actor = await requirePage('payments.read');
  const { quotations, records } = await paymentOverview(actor);
  const schedules = await Promise.all(quotations.map(q => quotationPayments(actor, q.id)));
  const canRecord = can(actor, 'payments.record'), canVerify = can(actor, 'payments.verify');
  const showReceipts = can(actor, 'invoices.read'), canReceipt = can(actor, 'invoices.issue');
  const receipts = showReceipts ? await receiptsForPayments(actor, records.filter(r => r.status === 'verified').map(r => r.id)) : {};
  const idempotencyKey = randomUUID(); // new key per render; the form remounts after each successful record
  return (
    <>
      <PageHeader crumbs={[['Dashboard', '/internal/'], ['Pembayaran']]} title="Pembayaran & milestone" meta={`${quotations.length} quotation diterima · ${records.filter(r => r.status === 'submitted').length} catatan menunggu verifikasi`} />
      <Notice tone="warn" title="Pencatatan manual, tanpa payment gateway.">
        Screenshot bukan bukti pembayaran terverifikasi: status baru menjadi terverifikasi setelah finance/owner mencocokkan mutasi. DP tidak otomatis non-refundable; pembatalan dan refund mengikuti kontrak. Kickoff setelah kontrak dan DP terverifikasi.
      </Notice>
      <section className="section">
        <div className="section-head"><h2>Saldo per quotation</h2></div>
        {quotations.length ? (
          <div className="table-wrap"><TableFilter target="milestones-table" />
          <table id="milestones-table" className="cards">
            <thead><tr><th>Quotation</th><th>Client</th><th className="r">Total</th><th className="r">Terverifikasi</th><th className="r">Menunggu</th><th className="r">Outstanding</th></tr></thead>
            <tbody>{quotations.map((q, i) => (
              <tr key={q.id}>
                <td data-label="Quotation"><a href={`/internal/quotations/${q.id}/`}>{q.number} rev.{q.revision}</a>
                  <details><summary className="muted">Milestone</summary>
                    <ul className="plain-list">{schedules[i].milestones.map(m => <li key={m.id}>{m.label} · <Pct bp={m.percent_bp} /> · <Money value={m.amount} /> · terverifikasi <Money value={m.verified} /></li>)}</ul>
                  </details></td>
                <td data-label="Client">{q.client_name}</td>
                <td data-label="Total" className="r"><Money value={q.total} /></td>
                <td data-label="Terverifikasi" className="r"><Money value={q.verified} /></td>
                <td data-label="Menunggu" className="r"><Money value={q.submitted} /></td>
                <td data-label="Outstanding" className="r"><strong><Money value={q.outstanding} /></strong></td>
              </tr>))}</tbody>
          </table></div>
        ) : <Empty>Belum ada quotation yang diterima client.</Empty>}
      </section>
      {canRecord && quotations.length > 0 && (
        <section className="section">
          <div className="section-head"><h2>Catat pembayaran masuk</h2></div>
          <ActionForm resetKey={idempotencyKey} action={portalAction.bind(null, 'payment.record', null)} encType="multipart/form-data">
            <input type="hidden" name="idempotency_key" value={idempotencyKey} readOnly />
            <div className="form-grid">
              <Select label="Quotation" name="quotation_id" required options={[['', '— pilih —'], ...quotations.map(q => [q.id, `${q.number} rev.${q.revision} · ${q.client_name} · sisa ${formatIDR(q.outstanding)}`])]} />
              <div className="field">
                <label htmlFor="f-milestone_id">Milestone</label>
                <select id="f-milestone_id" name="milestone_id" defaultValue="">
                  <option value="">— tanpa milestone —</option>
                  {quotations.map((q, i) => (
                    <optgroup key={q.id} label={`${q.number} rev.${q.revision}`}>
                      {schedules[i].milestones.map(m => <option key={m.id} value={m.id}>{m.label} ({formatBp(m.percent_bp)} · {formatIDR(m.amount)})</option>)}
                    </optgroup>
                  ))}
                </select>
                <p className="hint">Milestone harus milik quotation yang dipilih.</p>
              </div>
              <Input label="Jumlah (IDR)" name="amount" inputMode="numeric" required hint="Pembayaran parsial diperbolehkan" />
              <Input label="Tanggal bayar" name="paid_date" type="date" defaultValue={todayJakarta()} required />
              <Select label="Metode" name="method" options={METHODS.map(m => [m, METHOD_LABELS[m]])} />
              <Input label="Referensi (no. transaksi)" name="reference" />
              <div className="field">
                <label htmlFor="f-evidence">Bukti (PDF/PNG/JPEG/WEBP, maks. 5 MB)</label>
                <input id="f-evidence" name="evidence" type="file" accept="application/pdf,image/png,image/jpeg,image/webp" />
                <p className="hint">Disimpan privat; hanya finance/owner yang dapat mengunduh.</p>
              </div>
              <TextArea label="Catatan" name="note" rows={2} />
            </div>
            <div className="form-actions"><Submit>Catat (menunggu verifikasi)</Submit></div>
          </ActionForm>
        </section>
      )}
      <section className="section">
        <div className="section-head"><h2>Catatan pembayaran</h2></div>
        {records.length ? (
          <div className="table-wrap"><TableFilter target="payments-table" />
          <table id="payments-table" className="cards">
            <thead><tr><th>Tanggal</th><th>Quotation</th><th>Milestone</th><th className="r">Jumlah</th><th>Metode</th><th>Status</th><th>Bukti</th><th>Keputusan</th>{showReceipts && <th>Kwitansi</th>}</tr></thead>
            <tbody>{records.map(r => (
              <tr key={r.id}>
                <td data-label="Tanggal"><DateText value={r.paid_date} /></td>
                <td data-label="Quotation">{r.number} rev.{r.revision}<br /><span className="muted">dicatat {r.created_by_name}</span></td>
                <td data-label="Milestone">{r.milestone_label ?? '—'}</td>
                <td data-label="Jumlah" className="r"><Money value={r.amount} /></td>
                <td data-label="Metode">{METHOD_LABELS[r.method] ?? r.method}{r.reference ? <><br /><span className="muted">{r.reference}</span></> : null}</td>
                <td data-label="Status"><Status value={r.status} />{r.verifier_name && <><br /><span className="muted">{r.verifier_name}, <DateText value={r.verified_at} /></span></>}{r.note && <><br /><span className="muted">{r.note}</span></>}</td>
                <td data-label="Bukti">{r.evidence_id ? <a href={`/internal/payments/evidence/${r.evidence_id}/`}>Unduh</a> : <span className="muted">tidak ada</span>}</td>
                <td data-label="Keputusan">{canVerify && r.status === 'submitted' ? (
                  r.created_by === actor.userId && actor.role !== 'owner' ? <span className="muted">Diverifikasi orang lain</span> : (
                    <ActionForm action={portalAction.bind(null, 'payment.decide', r.id)} className="inline-form">
                      <Lock v={r.lock_version} />
                      <input name="note" aria-label="Catatan keputusan" placeholder="Catatan (wajib jika ditolak)" />
                      <Submit name="decision" value="verified" className="btn-small" confirm="Saya sudah mencocokkan dana masuk pada mutasi rekening. Verifikasi?">Verifikasi</Submit>
                      <Submit name="decision" value="rejected" variant="danger" className="btn-small">Tolak</Submit>
                    </ActionForm>)
                ) : '—'}</td>
                {showReceipts && <td data-label="Kwitansi">{receipts[r.id] ? <a href={`/internal/print/receipts/${receipts[r.id].id}/`}>{receipts[r.id].number}</a>
                  : r.status === 'verified' && canReceipt ? (
                    <ActionForm action={portalAction.bind(null, 'receipt.issue', r.id)} className="inline-form">
                      <Submit className="btn-small" variant="secondary" confirm="Terbitkan kwitansi untuk pembayaran terverifikasi ini?">Terbitkan kwitansi</Submit>
                    </ActionForm>) : '—'}</td>}
              </tr>))}</tbody>
          </table></div>
        ) : <Empty>Belum ada catatan pembayaran.</Empty>}
      </section>
    </>
  );
}
