import { TableFilter } from '../../../../../components/portal/table-filter.jsx';
import { requirePage } from '../../../../../server/session.js';
import { can } from '../../../../../server/rbac.js';
import { listInvoices } from '../../../../../server/domain/invoices.js';
import { PageHeader, Status, Money, Notice, DateText, Empty, Lock } from '../../../../../components/portal/ui.jsx';
import { ActionForm, Submit } from '../../../../../components/portal/action-form.jsx';
import { portalAction } from '../../actions.js';

export const metadata = { title: 'Invoice & kwitansi' };

export default async function Invoices() {
  const actor = await requirePage('invoices.read');
  const { invoices, receipts } = await listInvoices(actor);
  const canIssue = can(actor, 'invoices.issue');
  const open = invoices.filter(i => i.status === 'issued');
  return (
    <>
      <PageHeader crumbs={[['Dashboard', '/internal/'], ['Invoice & kwitansi']]} title="Invoice & kwitansi"
        meta={`${invoices.length} invoice · ${open.length} belum lunas · ${receipts.length} kwitansi`} />
      <Notice title="Dokumen tagihan, bukan pembukuan.">
        Invoice diterbitkan per termin dari quotation yang sudah diterima client (tombol di halaman quotation). Kwitansi diterbitkan per pembayaran yang sudah diverifikasi (halaman Pembayaran).
        Status lunas dihitung otomatis: invoice diurutkan per termin dan dianggap lunas bila total pembayaran terverifikasi quotation tersebut menutup invoice itu dan semua invoice sebelumnya.
        Invoice yang sudah terbit tidak diubah; batalkan dengan alasan lalu terbitkan ulang.
      </Notice>

      <section className="section">
        <div className="section-head"><h2>Invoice</h2></div>
        {invoices.length ? (
          <div className="table-wrap"><TableFilter target="invoices-table" />
          <table id="invoices-table" className="cards">
            <thead><tr><th>Nomor</th><th>Quotation</th><th>Client</th><th>Termin</th><th>Terbit</th><th>Jatuh tempo</th><th className="r">Jumlah</th><th>Status</th>{canIssue && <th>Aksi</th>}</tr></thead>
            <tbody>{invoices.map(i => (
              <tr key={i.id}>
                <td data-label="Nomor"><a href={`/internal/print/invoices/${i.id}/`}>{i.number}</a></td>
                <td data-label="Quotation"><a href={`/internal/quotations/${i.quotation_id}/`}>{i.quotation_number} rev.{i.revision}</a></td>
                <td data-label="Client">{i.client_name}</td>
                <td data-label="Termin">{i.milestone_label}</td>
                <td data-label="Terbit"><DateText value={i.issue_date} /></td>
                <td data-label="Jatuh tempo"><DateText value={i.due_date} /></td>
                <td data-label="Jumlah" className="r"><Money value={i.amount} /></td>
                <td data-label="Status"><Status value={i.status} />{i.void_reason && <><br /><span className="muted">{i.void_reason}</span></>}</td>
                {canIssue && <td data-label="Aksi">{i.status === 'issued' ? (
                  <ActionForm action={portalAction.bind(null, 'invoice.void', i.id)} className="inline-form">
                    <Lock v={i.lock_version} />
                    <input name="void_reason" aria-label={`Alasan membatalkan ${i.number}`} placeholder="Alasan pembatalan" required minLength={5} />
                    <Submit className="btn-small" variant="danger" confirm={`Batalkan ${i.number}? Nomor tidak dipakai ulang.`}>Batalkan</Submit>
                  </ActionForm>) : '—'}</td>}
              </tr>))}</tbody>
          </table></div>
        ) : <Empty>Belum ada invoice. Terbitkan dari termin pembayaran di halaman quotation yang sudah diterima client.</Empty>}
      </section>

      <section className="section">
        <div className="section-head"><h2>Kwitansi</h2></div>
        {receipts.length ? (
          <div className="table-wrap"><TableFilter target="receipts-table" />
          <table id="receipts-table" className="cards">
            <thead><tr><th>Nomor</th><th>Quotation</th><th>Client</th><th>Invoice</th><th>Tanggal bayar</th><th className="r">Jumlah</th></tr></thead>
            <tbody>{receipts.map(r => (
              <tr key={r.id}>
                <td data-label="Nomor"><a href={`/internal/print/receipts/${r.id}/`}>{r.number}</a></td>
                <td data-label="Quotation"><a href={`/internal/quotations/${r.quotation_id}/`}>{r.quotation_number} rev.{r.revision}</a></td>
                <td data-label="Client">{r.client_name}</td>
                <td data-label="Invoice">{r.invoice_number ?? '—'}</td>
                <td data-label="Tanggal bayar"><DateText value={r.paid_date} /></td>
                <td data-label="Jumlah" className="r"><Money value={r.amount} /></td>
              </tr>))}</tbody>
          </table></div>
        ) : <Empty>Belum ada kwitansi. Terbitkan dari pembayaran terverifikasi di halaman Pembayaran.</Empty>}
      </section>
    </>
  );
}
