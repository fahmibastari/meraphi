import { randomUUID } from 'node:crypto';
import { notFound } from 'next/navigation';
import { requirePage } from '../../../../../../server/session.js';
import { can, canAny } from '../../../../../../server/rbac.js';
import { getQuotation, quotationApprovalPreview, ACCEPT_CHANNELS } from '../../../../../../server/domain/quotations.js';
import { getClient } from '../../../../../../server/domain/clients.js';
import { quotationBilling } from '../../../../../../server/domain/invoices.js';
import { todayJakarta } from '../../../../../../server/util.js';
import { PageHeader, Status, Money, Pct, Notice, Input, Select, TextArea, Check, Lock, DateText, Hidden } from '../../../../../../components/portal/ui.jsx';
import { ActionForm, Submit } from '../../../../../../components/portal/action-form.jsx';
import { portalAction } from '../../../actions.js';
import { CHANNEL_LABELS } from '../../../../../../components/portal/labels.js';
import { formatHours, bpInput } from '../../../../../../lib/commercial/money.js';

export const metadata = { title: 'Detail quotation' };
// Unknown or inaccessible ids render the portal 404 instead of an error page.
const miss = e => (e?.status === 404 ? notFound() : Promise.reject(e));
const act = (op, id) => portalAction.bind(null, op, id);

function taxText(status, label, rateBp) {
  if (status === 'pkp') return `${label} ${(rateBp ?? 0) / 100}%`;
  if (status === 'non_pkp') return 'Tidak dikenakan PPN (non-PKP)';
  return 'Status pajak belum dikonfigurasi';
}

export default async function QuotationDetail({ params }) {
  const actor = await requirePage(null);
  if (!canAny(actor, 'docs.read', 'docs.read.limited')) notFound();
  const { id } = await params;
  const { quotation: q, lines, milestones, margin, revisions, acceptance, approvals, policy } = await getQuotation(actor, id).catch(miss);
  const canDraft = can(actor, 'docs.draft'), canIssue = can(actor, 'docs.issue'), canApprove = can(actor, 'docs.approve');
  const editable = canDraft && q.status === 'draft';
  const money = q.total !== undefined;
  const contacts = editable ? (await getClient(actor, q.client_id)).contacts : [];
  const checks = canApprove && q.status === 'review' ? await quotationApprovalPreview(actor, q.id) : [];
  const needsStrategic = checks.some(c => c.confirm);
  const rules = policy?.discount_rules ?? [], templates = policy?.payment_templates ?? [];
  const billing = can(actor, 'invoices.read') && ['accepted'].includes(q.status) ? await quotationBilling(actor, q.id) : null;
  const canInvoice = can(actor, 'invoices.issue');
  return (
    <>
      <PageHeader crumbs={[['Dashboard', '/internal/'], ['Quotation', '/internal/quotations/'], [`${q.number} rev.${q.revision}`]]} title={q.title}
        meta={<>{q.client_name} · <Status value={q.status} />{q.scope_reference && <> · {q.scope_reference}</>}</>}>
        {money && <a className="btn btn-secondary" href={`/internal/print/quotations/${q.id}/`}>{q.snapshot ? 'Dokumen / cetak PDF' : 'Pratinjau draft'}</a>}
        {editable && <ActionForm action={act('quotation.submit', q.id)}><Submit>Ajukan review</Submit></ActionForm>}
        {(q.status === 'review' && canAny(actor, 'docs.review', 'docs.approve') || q.status === 'approved' && canApprove) &&
          <ActionForm action={act('quotation.return', q.id)}><Submit variant="secondary">Kembalikan ke draft</Submit></ActionForm>}
        {q.status === 'approved' && canIssue && <ActionForm action={act('quotation.issue', q.id)}><Submit confirm="Terbitkan quotation? Isi akan dibekukan sebagai snapshot dan tidak dapat diubah.">Terbitkan</Submit></ActionForm>}
        {q.status === 'issued' && canIssue && <>
          <ActionForm action={act('quotation.declined', q.id)}><Submit variant="danger" confirm="Tandai quotation ditolak client?">Ditolak</Submit></ActionForm>
          <ActionForm action={act('quotation.expired', q.id)}><Submit variant="danger" confirm="Tandai quotation kedaluwarsa?">Kedaluwarsa</Submit></ActionForm>
        </>}
        {canDraft && ['issued', 'declined', 'expired'].includes(q.status) && <ActionForm action={act('quotation.revise', q.id)}><Submit variant="secondary">Buat revisi</Submit></ActionForm>}
      </PageHeader>

      <section className="section cols">
        <dl className="facts">
          <dt>Client</dt><dd>{q.client_name}{q.client_legal_name && <> ({q.client_legal_name})</>}</dd>
          <dt>Kontak penagihan</dt><dd>{q.contact_name ? <>{q.contact_name}{q.contact_email && <> · {q.contact_email}</>}</> : <span className="muted">Belum dipilih</span>}</dd>
          <dt>Proposal / estimate</dt><dd>{q.proposal_number ?? '—'} / {q.estimate_number ? `${q.estimate_number} rev.${q.estimate_revision}` : '—'}</dd>
          <dt>Masa berlaku</dt><dd>{q.validity_days} hari{q.issue_date && <> · <DateText value={q.issue_date} /> s.d. <DateText value={q.expiry_date} /></>}</dd>
          {q.approved_by_name && <><dt>Disetujui</dt><dd>{q.approved_by_name}, <DateText value={q.approved_at} time /></dd></>}
          {q.issued_by_name && <><dt>Diterbitkan</dt><dd>{q.issued_by_name}, <DateText value={q.issued_at} time /></dd></>}
        </dl>
        <div>
          <h3>Revisi</h3>
          <ul>{revisions.map(r => (
            <li key={r.id}>{r.id === q.id ? <strong>rev.{r.revision}</strong> : <a href={`/internal/quotations/${r.id}/`}>rev.{r.revision}</a>} <Status value={r.status} />{r.total !== undefined && <> · <Money value={r.total} /></>}</li>
          ))}</ul>
        </div>
      </section>

      {q.status === 'issued' && q.expiry_date && q.expiry_date < todayJakarta() && <Notice tone="warn" title="Lewat masa berlaku.">Tandai kedaluwarsa atau buat revisi baru.</Notice>}

      <div className="split">
        <ActionForm resetKey={q.lock_version} action={act('quotation.save', q.id)}>
          <Lock v={q.lock_version} />
          <Hidden name="line_count" value={lines.length} />
          <fieldset disabled={!editable}>
            <legend>Baris penawaran</legend>
            <div className="table-wrap">
              <table className="wbs cards">
                <thead><tr><th>#</th><th>Deskripsi</th><th>Qty</th><th>Unit</th>{money && <th>Harga satuan</th>}{money && <th className="r">Jumlah</th>}{editable && <th>Aksi</th>}</tr></thead>
                <tbody>{lines.map((l, i) => (
                  <tr key={l.id}>
                    <td data-label="#">{i + 1}</td>
                    <td data-label="Deskripsi">
                      <input aria-label={`Deskripsi baris ${i + 1}`} name={`line_${i}_description`} defaultValue={l.description} />
                      <textarea aria-label={`Detail baris ${i + 1}`} placeholder="Detail scope" name={`line_${i}_detail`} defaultValue={l.detail} rows={2} />
                      <input aria-label={`Kode layanan baris ${i + 1}`} placeholder="Kode layanan (opsional)" name={`line_${i}_service_code`} defaultValue={l.service_code ?? ''} />
                    </td>
                    <td data-label="Qty"><input className="q" aria-label={`Qty baris ${i + 1}`} name={`line_${i}_qty`} defaultValue={formatHours(l.qty_c)} inputMode="decimal" /></td>
                    <td data-label="Unit"><input className="q" aria-label={`Unit baris ${i + 1}`} name={`line_${i}_unit`} defaultValue={l.unit} /></td>
                    {money && <td data-label="Harga satuan"><input aria-label={`Harga satuan baris ${i + 1}`} name={`line_${i}_unit_price`} defaultValue={l.unit_price} inputMode="numeric" /></td>}
                    {money && <td data-label="Jumlah" className="r"><Money value={l.amount} /></td>}
                    {editable && <td data-label="Aksi" className="ops">
                      <Submit variant="secondary" className="btn-small" name="intent" value={`up:${i}`}>Naik</Submit>
                      <Submit variant="secondary" className="btn-small" name="intent" value={`down:${i}`}>Turun</Submit>
                      <Submit variant="danger" className="btn-small" name="intent" value={`remove:${i}`} confirm={`Hapus baris ${i + 1}?`}>Hapus</Submit>
                    </td>}
                  </tr>))}</tbody>
              </table>
            </div>
            {lines.length === 0 && <p className="empty">Belum ada baris.</p>}
            {editable && <div className="form-actions"><Submit variant="secondary" name="intent" value="add">Tambah baris</Submit></div>}
          </fieldset>

          <fieldset disabled={!editable}>
            <legend>Ketentuan</legend>
            <div className="form-grid">
              <Input label="Judul" name="title" defaultValue={q.title} required />
              <Input label="Referensi scope" name="scope_reference" defaultValue={q.scope_reference} />
              <Input label="Masa berlaku (hari)" name="validity_days" defaultValue={q.validity_days} inputMode="numeric" />
              {editable
                ? <Select label="Kontak penagihan" name="billing_contact_id" defaultValue={q.billing_contact_id ?? ''} options={[['', '— Pilih kontak —'], ...contacts.map(c => [c.id, `${c.name}${c.is_billing ? ' (penagihan)' : ''}${c.email ? ' · ' + c.email : ''}`])]} />
                : <Hidden name="billing_contact_id" value={q.billing_contact_id ?? ''} />}
              <Select label="Jenis diskon" name="discount_rule" defaultValue={q.discount_rule}
                options={[['none', 'Tanpa diskon'], ...rules.map(r => [r.code, `${r.label} (${r.minBp / 100}–${r.maxBp / 100}%${r.ownerApproval ? ', approval owner' : ''})`])]}
                hint="Diskon tidak stack. Batas diskon bukan hak client." />
              <Input label="Diskon %" name="discount_pct" defaultValue={bpInput(q.discount_bp)} inputMode="decimal" />
              <Input label="Diskon berlaku sampai" name="discount_valid_until" type="date" defaultValue={q.discount_valid_until ?? ''} />
              <TextArea label="Alasan diskon" name="discount_reason" defaultValue={q.discount_reason} rows={2} wide={false} />
              <TextArea label="Pertimbangan komersial" name="discount_consideration" defaultValue={q.discount_consideration} rows={2} wide={false} />
              <Select label="Termin pembayaran" name="schedule_template" defaultValue={q.schedule_template}
                options={templates.map(t => [t.code, t.label])} hint="DP bukan otomatis non-refundable; kickoff setelah kontrak dan DP terverifikasi." />
              <TextArea label="Garansi" name="warranty_text" defaultValue={q.warranty_text} rows={2} />
              <TextArea label="Exclusions" name="exclusions_text" defaultValue={q.exclusions_text} rows={3} />
              <TextArea label="Syarat & ketentuan" name="terms_text" defaultValue={q.terms_text} rows={5} />
              {q.notes_internal !== undefined && <TextArea label="Catatan internal (tidak dicetak)" name="notes_internal" defaultValue={q.notes_internal} rows={2} />}
            </div>
          </fieldset>
          {editable && <div className="form-actions"><Submit>Simpan quotation</Submit></div>}
        </ActionForm>

        <aside className="summary sticky" aria-label="Ringkasan quotation">
          <h2>Nilai</h2>
          {money ? (
            <dl>
              <dt>Subtotal list</dt><dd><Money value={q.list_subtotal} /></dd>
              <dt>Diskon {q.discount_bp > 0 && <Pct bp={q.discount_bp} />}</dt><dd><Money value={q.discount_amount} /></dd>
              <dt>Net</dt><dd><Money value={q.net_amount} /></dd>
              <dt>{taxText(q.tax_status, q.tax_label, q.tax_rate_bp)}</dt><dd><Money value={q.tax_amount} /></dd>
              <dt className="total">Total</dt><dd className="total"><Money value={q.total} /></dd>
            </dl>
          ) : <p className="muted">Nilai tidak ditampilkan untuk peran Anda.</p>}
          {q.tax_status === 'unknown' && <Notice tone="warn">Status pajak belum dikonfigurasi di Pengaturan; quotation belum dapat diterbitkan.</Notice>}
          {margin !== undefined && (
            <>
              <h2>Margin (internal)</h2>
              {margin.costKnown ? (
                <dl>
                  <dt>Total biaya C</dt><dd><Money value={margin.cost} /></dd>
                  <dt>Gross profit</dt><dd><Money value={margin.outcome.grossProfit} /></dd>
                  <dt>Margin</dt><dd>{margin.outcome.marginBp === null ? '—' : <Pct bp={margin.outcome.marginBp} />}</dd>
                  <dt>Plafon diskon</dt><dd><Pct bp={margin.outcome.discountCeilingBp} /></dd>
                </dl>
              ) : <Notice tone="bad" title="Margin unknown">{margin.reason}</Notice>}
              {margin.costKnown && margin.outcome.belowFloor && <Notice tone="bad">List price di bawah price floor minimum: pertimbangkan reprice.</Notice>}
            </>
          )}
        </aside>
      </div>

      <section className="section">
        <div className="section-head"><h2>Termin pembayaran</h2></div>
        <div className="table-wrap">
          <table className="cards">
            <thead><tr><th>Termin</th><th>Pemicu</th><th className="r">%</th>{money && <th className="r">Jumlah</th>}{billing && <th>Invoice</th>}</tr></thead>
            <tbody>{milestones.map(m => {
              const inv = billing?.byMilestone[m.id];
              return (
              <tr key={m.id}>
                <td data-label="Termin">{m.label}</td><td data-label="Pemicu">{m.trigger}</td>
                <td data-label="%" className="r"><Pct bp={m.percent_bp} /></td>
                {money && <td data-label="Jumlah" className="r"><Money value={m.amount} /></td>}
                {billing && <td data-label="Invoice">{inv ? (
                  <><a href={`/internal/print/invoices/${inv.id}/`}>{inv.number}</a> <Status value={inv.status} /></>
                ) : canInvoice && m.amount > 0 ? (
                  <ActionForm action={act('invoice.issue', m.id)} className="inline-form">
                    <input name="due_date" type="date" aria-label={`Jatuh tempo ${m.label}`} title="Jatuh tempo (kosong = 7 hari)" />
                    <Submit className="btn-small" confirm={`Terbitkan invoice untuk termin "${m.label}"? Invoice dibekukan setelah terbit.`}>Terbitkan invoice</Submit>
                  </ActionForm>
                ) : <span className="muted">—</span>}</td>}
              </tr>);
            })}</tbody>
          </table>
        </div>
        <p className="hint">Termin terakhir menyerap selisih pembulatan rupiah.</p>
      </section>

      {canApprove && q.status === 'review' && (
        <section className="section">
          <div className="section-head"><h2>Keputusan owner</h2></div>
          {checks.length === 0 ? <Notice tone="ok">Tidak ada exception: kebijakan, diskon, margin dan termin sesuai.</Notice> : (
            <Notice tone={checks.some(c => c.blocking) ? 'bad' : 'warn'} title="Pemeriksaan approval">
              <ul>{checks.map((c, i) => <li key={i}>{c.blocking ? <strong>Memblokir: </strong> : null}{c.message}</li>)}</ul>
            </Notice>
          )}
          <ActionForm action={act('quotation.approve', q.id)}>
            <TextArea label="Catatan keputusan owner" name="exception_note" rows={3} hint="Wajib (min. 10 karakter) bila ada exception. Disimpan sebagai approval terdokumentasi." />
            {needsStrategic && <Check label="Kontrak dan risk review strategic partnership sudah ada" name="confirm_strategic" />}
            <div className="form-actions"><Submit confirm="Setujui quotation ini?">Setujui quotation</Submit></div>
          </ActionForm>
        </section>
      )}

      {q.status === 'issued' && canIssue && (
        <section className="section">
          <div className="section-head"><h2>Catat persetujuan client</h2></div>
          <p className="muted">Teks persetujuan pada dokumen: “{q.snapshot?.consent_text}” Catatan ini bukan tanda tangan elektronik tersertifikasi.</p>
          <ActionForm action={act('quotation.accept', q.id)}>
            <Hidden name="idempotency_key" value={randomUUID()} />
            <div className="form-grid">
              <Input label="Nama pihak client" name="actor_name" required />
              <Input label="Email" name="actor_email" type="email" />
              <Input label="Jabatan" name="actor_title" />
              <Select label="Kanal persetujuan" name="channel" options={ACCEPT_CHANNELS.map(c => [c, CHANNEL_LABELS[c]])} />
              <Input label="Tanggal persetujuan" name="accepted_on" type="date" defaultValue={todayJakarta()} required />
            </div>
            <div className="form-actions"><Submit confirm="Catat bahwa client menyetujui quotation versi ini?">Catat persetujuan</Submit></div>
          </ActionForm>
        </section>
      )}

      {acceptance && (
        <section className="section">
          <div className="section-head"><h2>Persetujuan client</h2></div>
          <dl className="facts">
            <dt>Oleh</dt><dd>{acceptance.actor_name}{acceptance.actor_title && <>, {acceptance.actor_title}</>}{acceptance.actor_email && <> · {acceptance.actor_email}</>}</dd>
            <dt>Revisi</dt><dd>rev.{acceptance.revision}</dd>
            <dt>Kanal</dt><dd>{CHANNEL_LABELS[acceptance.channel] ?? acceptance.channel}</dd>
            <dt>Tanggal</dt><dd><DateText value={acceptance.accepted_at} /></dd>
            <dt>Dicatat</dt><dd>{acceptance.recorded_by_name}, <DateText value={acceptance.created_at} time /></dd>
            <dt>Teks persetujuan</dt><dd>{acceptance.consent_text}</dd>
          </dl>
        </section>
      )}

      {approvals.length > 0 && (
        <section className="section">
          <div className="section-head"><h2>Riwayat approval & exception</h2></div>
          <div className="table-wrap">
            <table className="cards">
              <thead><tr><th>Jenis</th><th>Status</th><th>Keputusan</th><th>Oleh</th><th>Waktu</th></tr></thead>
              <tbody>{approvals.map((a, i) => (
                <tr key={i}>
                  <td data-label="Jenis">{a.kind}</td><td data-label="Status"><Status value={a.status} /></td>
                  <td data-label="Keputusan">{a.note}</td><td data-label="Oleh">{a.decided_by_name}</td>
                  <td data-label="Waktu"><DateText value={a.decided_at} time /></td>
                </tr>))}</tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
