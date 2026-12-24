import { TableFilter } from '../../../../../components/portal/table-filter.jsx';
import { notFound } from 'next/navigation';
import { requirePage } from '../../../../../server/session.js';
import { can, canAny } from '../../../../../server/rbac.js';
import { listQuotations } from '../../../../../server/domain/quotations.js';
import { clientOptions } from '../../../../../server/domain/clients.js';
import { estimateOptions } from '../../../../../server/domain/estimates.js';
import { proposalOptions } from '../../../../../server/domain/proposals.js';
import { PageHeader, Status, Money, DateText, Empty, Input, Select, Notice, STATUS } from '../../../../../components/portal/ui.jsx';
import { ActionForm, Submit } from '../../../../../components/portal/action-form.jsx';
import { portalAction } from '../../actions.js';

export const metadata = { title: 'Quotation' };
const FILTERS = ['', 'draft', 'review', 'approved', 'issued', 'accepted', 'declined', 'expired', 'superseded'];

export default async function Quotations({ searchParams }) {
  const actor = await requirePage(null);
  if (!canAny(actor, 'docs.read', 'docs.read.limited')) notFound();
  const sp = await searchParams;
  const status = FILTERS.includes(sp?.status) ? sp.status : '';
  const rows = await listQuotations(actor, { status });
  const canDraft = can(actor, 'docs.draft');
  const clients = canDraft ? await clientOptions(actor) : [];
  const estimates = canDraft && can(actor, 'estimates.read') ? await estimateOptions(actor) : [];
  const proposals = canDraft ? await proposalOptions(actor) : [];
  const money = can(actor, 'dashboard.money');
  return (
    <>
      <PageHeader crumbs={[['Dashboard', '/internal/'], ['Quotation']]} title="Quotation" meta="Nomor MR-Q-YYYY-####. Quotation terbit tidak diubah; perubahan dibuat sebagai revisi." />
      {!can(actor, 'docs.read') && <Notice>Akses terbatas: hanya quotation yang sudah terbit ditampilkan.</Notice>}
      <nav aria-label="Filter status" className="toolbar section">
        {FILTERS.map(f => <a key={f || 'all'} className={'btn btn-small ' + (f === status ? 'btn-primary' : 'btn-secondary')} aria-current={f === status ? 'page' : undefined} href={f ? `/internal/quotations/?status=${f}` : '/internal/quotations/'}>{f ? STATUS[f] : 'Semua'}</a>)}
      </nav>
      {rows.length === 0 ? <Empty>Tidak ada quotation{status ? ' dengan status ini' : ''}.</Empty> : (
        <div className="table-wrap">
          <TableFilter target="quotations-table" />
          <table id="quotations-table" className="cards">
            <thead><tr><th>Nomor</th><th>Judul</th><th>Client</th><th>Status</th>{money && <th className="r">Total</th>}<th>Terbit</th><th>Berlaku sampai</th></tr></thead>
            <tbody>{rows.map(r => (
              <tr key={r.id}>
                <td data-label="Nomor"><a href={`/internal/quotations/${r.id}/`}>{r.number} rev.{r.revision}</a></td>
                <td data-label="Judul">{r.title}</td>
                <td data-label="Client">{r.client_name}</td>
                <td data-label="Status"><Status value={r.status} /></td>
                {money && <td data-label="Total" className="r"><Money value={r.total} /></td>}
                <td data-label="Terbit"><DateText value={r.issue_date} /></td>
                <td data-label="Berlaku sampai"><DateText value={r.expiry_date} /></td>
              </tr>))}</tbody>
          </table>
        </div>
      )}
      {canDraft && (
        <section className="section">
          <details open={sp?.new === '1'}>
            <summary className="btn btn-secondary">Buat quotation</summary>
            {clients.length === 0 ? <p className="hint">Tambahkan client terlebih dahulu.</p> : (
              <ActionForm action={portalAction.bind(null, 'quotation.create', null)}>
                <div className="form-grid">
                  <Select label="Client" name="client_id" required options={clients.map(c => [c.id, c.name])} />
                  <Input label="Judul" name="title" required />
                  <Select label="Estimate (opsional)" name="estimate_id" hint="Baris pertama memakai list/suggested price estimate. Harus milik client yang sama."
                    options={[['', '— Tanpa estimate —'], ...estimates.map(e => [e.id, `${e.number} rev.${e.revision} · ${e.project_name}`])]} />
                  <Select label="Proposal (opsional)" name="proposal_id" options={[['', '— Tanpa proposal —'], ...proposals.map(p => [p.id, `${p.number} · ${p.title}`])]} />
                </div>
                <div className="form-actions"><Submit>Buat draft quotation</Submit></div>
              </ActionForm>
            )}
          </details>
        </section>
      )}
    </>
  );
}
