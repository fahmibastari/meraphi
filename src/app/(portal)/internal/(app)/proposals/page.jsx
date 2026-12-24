import { TableFilter } from '../../../../../components/portal/table-filter.jsx';
import { notFound } from 'next/navigation';
import { requirePage } from '../../../../../server/session.js';
import { can } from '../../../../../server/rbac.js';
import { listProposals } from '../../../../../server/domain/proposals.js';
import { clientOptions } from '../../../../../server/domain/clients.js';
import { estimateOptions } from '../../../../../server/domain/estimates.js';
import { PageHeader, Status, DateText, Empty, Input, Select, Notice } from '../../../../../components/portal/ui.jsx';
import { ActionForm, Submit } from '../../../../../components/portal/action-form.jsx';
import { portalAction } from '../../actions.js';

export const metadata = { title: 'Proposal' };

export default async function Proposals({ searchParams }) {
  const sp = await searchParams;
  const actor = await requirePage(null);
  if (!can(actor, 'docs.read') && !can(actor, 'docs.read.limited')) notFound();
  const rows = await listProposals(actor);
  const canDraft = can(actor, 'docs.draft');
  const clients = canDraft ? await clientOptions(actor) : [];
  const estimates = canDraft && can(actor, 'estimates.read') ? await estimateOptions(actor) : [];
  return (
    <>
      <PageHeader crumbs={[['Dashboard', '/internal/'], ['Proposal']]} title="Proposal" meta="Dokumen solusi untuk client — bukan invoice." />
      {!can(actor, 'docs.read') && <Notice>Akses terbatas: hanya proposal yang sudah disetujui ditampilkan.</Notice>}
      {rows.length === 0 ? <Empty>Belum ada proposal.</Empty> : (
        <div className="table-wrap">
          <TableFilter target="proposals-table" />
          <table id="proposals-table" className="cards">
            <thead><tr><th>Nomor</th><th>Judul</th><th>Client</th><th>Status</th><th>Berlaku sampai</th><th>Diubah</th></tr></thead>
            <tbody>{rows.map(r => (
              <tr key={r.id}>
                <td data-label="Nomor"><a href={`/internal/proposals/${r.id}/`}>{r.number} v{r.version}</a></td>
                <td data-label="Judul">{r.title}</td>
                <td data-label="Client">{r.client_name}</td>
                <td data-label="Status"><Status value={r.status} /></td>
                <td data-label="Berlaku sampai"><DateText value={r.valid_until} /></td>
                <td data-label="Diubah"><DateText value={r.updated_at} /></td>
              </tr>))}</tbody>
          </table>
        </div>
      )}
      {canDraft && (
        <section className="section">
          <details open={sp?.new === '1'}>
            <summary className="btn btn-secondary">Buat proposal</summary>
            {clients.length === 0 ? <p className="hint">Tambahkan client terlebih dahulu.</p> : (
              <ActionForm action={portalAction.bind(null, 'proposal.create', null)}>
                <div className="form-grid">
                  <Select label="Client" name="client_id" required options={clients.map(c => [c.id, c.name])} />
                  <Input label="Judul" name="title" required />
                  <Select label="Estimate (opsional)" name="estimate_id" hint="Hanya teks scope, asumsi dan exclusions yang disalin. Biaya internal tidak pernah masuk proposal."
                    options={[['', '— Tanpa estimate —'], ...estimates.map(e => [e.id, `${e.number} rev.${e.revision} · ${e.project_name}`])]} />
                </div>
                <div className="form-actions"><Submit>Buat draft proposal</Submit></div>
              </ActionForm>
            )}
          </details>
        </section>
      )}
    </>
  );
}
