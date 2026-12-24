import { notFound } from 'next/navigation';
import { requirePage } from '../../../../../../server/session.js';
import { can, canAny } from '../../../../../../server/rbac.js';
import { getProposal, PROPOSAL_SECTIONS } from '../../../../../../server/domain/proposals.js';
import { PageHeader, Status, Notice, Input, TextArea, Lock, DateText } from '../../../../../../components/portal/ui.jsx';
import { ActionForm, Submit } from '../../../../../../components/portal/action-form.jsx';
import { portalAction } from '../../../actions.js';

export const metadata = { title: 'Detail proposal' };
// Unknown or inaccessible ids render the portal 404 instead of an error page.
const miss = e => (e?.status === 404 ? notFound() : Promise.reject(e));
const act = (op, id) => portalAction.bind(null, op, id);

export default async function ProposalDetail({ params }) {
  const actor = await requirePage(null);
  if (!canAny(actor, 'docs.read', 'docs.read.limited')) notFound();
  const { id } = await params;
  const { proposal: p, versions } = await getProposal(actor, id).catch(miss);
  const canDraft = can(actor, 'docs.draft'), canIssue = can(actor, 'docs.issue');
  const editable = canDraft && p.status === 'draft';
  return (
    <>
      <PageHeader crumbs={[['Dashboard', '/internal/'], ['Proposal', '/internal/proposals/'], [`${p.number} v${p.version}`]]} title={p.title}
        meta={<>{p.client_name} · <Status value={p.status} />{p.estimate_number && <> · estimate {p.estimate_number} rev.{p.estimate_revision}</>}</>}>
        <a className="btn btn-secondary" href={`/internal/print/proposals/${p.id}/`}>Pratinjau / cetak</a>
        {editable && <ActionForm action={act('proposal.submit', p.id)}><Submit>Ajukan review</Submit></ActionForm>}
        {p.status === 'review' && canAny(actor, 'docs.review', 'docs.approve') && <ActionForm action={act('proposal.return', p.id)}><Submit variant="secondary">Kembalikan ke draft</Submit></ActionForm>}
        {p.status === 'review' && can(actor, 'docs.approve') && <ActionForm action={act('proposal.approve', p.id)}><Submit confirm="Setujui proposal ini?">Setujui</Submit></ActionForm>}
        {p.status === 'approved' && canIssue && <ActionForm action={act('proposal.share', p.id)}><Submit>Tandai dibagikan ke client</Submit></ActionForm>}
        {p.status === 'shared' && canIssue && <>
          <ActionForm action={act('proposal.accepted', p.id)}><Submit variant="secondary">Diterima client</Submit></ActionForm>
          <ActionForm action={act('proposal.rejected', p.id)}><Submit variant="danger" confirm="Tandai proposal ditolak client?">Ditolak</Submit></ActionForm>
          <ActionForm action={act('proposal.expired', p.id)}><Submit variant="danger" confirm="Tandai proposal kedaluwarsa?">Kedaluwarsa</Submit></ActionForm>
        </>}
        {canDraft && !['draft', 'review'].includes(p.status) && <ActionForm action={act('proposal.revise', p.id)}><Submit variant="secondary" confirm="Buat versi draft baru? Versi saat ini disimpan sebagai riwayat.">Buat revisi</Submit></ActionForm>}
      </PageHeader>
      <Notice>Proposal bukan invoice; approval proposal bukan kontrak. Nilai dan termin mengikat ada di quotation dan kontrak.</Notice>
      {p.approved_by_name && <p className="muted">Disetujui {p.approved_by_name}, <DateText value={p.approved_at} time /></p>}

      <section className="section">
        <ActionForm resetKey={p.lock_version} action={act('proposal.save', p.id)}>
          <Lock v={p.lock_version} />
          <fieldset disabled={!editable}>
            <legend>Isi proposal (teks biasa; baris baru dipertahankan)</legend>
            <div className="form-grid">
              <Input label="Judul" name="title" defaultValue={p.title} required />
              <Input label="Berlaku sampai" name="valid_until" type="date" defaultValue={p.valid_until ?? ''} />
              {PROPOSAL_SECTIONS.map(([key, label]) => (
                <TextArea key={key} label={label} name={'s_' + key} defaultValue={p.sections?.[key] ?? ''} rows={key === 'solution' ? 6 : 3} />
              ))}
            </div>
          </fieldset>
          {editable && <div className="form-actions"><Submit>Simpan proposal</Submit></div>}
        </ActionForm>
      </section>

      <section className="section">
        <div className="section-head"><h2>Snapshot versi</h2></div>
        {versions.length === 0 ? <p className="empty">Snapshot dibuat saat diajukan, disetujui atau dibagikan.</p> : (
          <div className="table-wrap">
            <table className="cards">
              <thead><tr><th>Versi</th><th>Status</th><th>Oleh</th><th>Waktu</th><th>Dokumen</th></tr></thead>
              <tbody>{versions.map(v => (
                <tr key={v.id}>
                  <td data-label="Versi">v{v.version}</td>
                  <td data-label="Status"><Status value={v.status} /></td>
                  <td data-label="Oleh">{v.created_by_name ?? '—'}</td>
                  <td data-label="Waktu"><DateText value={v.created_at} time /></td>
                  <td data-label="Dokumen"><a href={`/internal/print/proposals/${p.id}/?version=${v.id}`}>Lihat</a></td>
                </tr>))}</tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
