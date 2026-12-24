import { requirePage, orNotFound } from '../../../../../../server/session.js';
import { can } from '../../../../../../server/rbac.js';
import { getRateCard } from '../../../../../../server/domain/rates.js';
import { PageHeader, Status, Notice, Input, TextArea, Lock, DateText, Money, Hours } from '../../../../../../components/portal/ui.jsx';
import { ActionForm, Submit } from '../../../../../../components/portal/action-form.jsx';
import { formatHours } from '../../../../../../lib/commercial/money.js';
import { portalAction } from '../../../actions.js';

export const metadata = { title: 'Detail rate card' };
const act = (op, id) => portalAction.bind(null, op, id);

export default async function RateCard({ params }) {
  const actor = await requirePage('rates.read');
  const { id } = await params;
  const { card, lines } = await getRateCard(actor, id).catch(orNotFound);
  const editable = card.status === 'draft' && can(actor, 'rates.draft');
  return (
    <>
      <PageHeader crumbs={[['Dashboard', '/internal/'], ['Rate card', '/internal/rate-cards/'], [`v${card.version}`]]} title={card.name}
        meta={<><Status value={card.status} /> · berlaku <DateText value={card.effective_from} /> – {card.effective_to ? <DateText value={card.effective_to} /> : 'sekarang'}{card.approved_by_name ? ` · disetujui ${card.approved_by_name}` : ''}</>}>
        {can(actor, 'rates.draft') && <ActionForm action={act('rate.duplicate', card.id)}><Submit variant="secondary">Duplikasi jadi versi baru</Submit></ActionForm>}
        {can(actor, 'rates.approve') && card.status === 'draft' && <ActionForm action={act('rate.approve', card.id)}><Submit confirm="Setujui rate card ini? Rate card approved sebelumnya akan di-retire (tidak ditimpa).">Setujui (owner)</Submit></ActionForm>}
      </PageHeader>
      <Notice tone={card.status === 'draft' ? 'warn' : 'info'} title={card.status === 'draft' ? 'Draft — usulan, belum disahkan.' : 'Versi historis tidak diubah.'}>
        Billing rate adalah tarif penjualan, bukan gaji dan bukan cost rate. {card.status !== 'draft' && 'Untuk perubahan, duplikasi menjadi versi baru.'}
      </Notice>
      {card.notes && <p className="muted">{card.notes}</p>}
      <ActionForm resetKey={card.lock_version} action={act('rate.save', card.id)}>
        <Lock v={card.lock_version} />
        <fieldset disabled={!editable}>
          <legend>Identitas & masa berlaku</legend>
          <div className="form-grid">
            <Input label="Nama" name="name" defaultValue={card.name} required />
            <Input label="Berlaku mulai" name="effective_from" type="date" defaultValue={card.effective_from ?? ''} hint="Wajib sebelum approval" />
            <Input label="Berlaku sampai" name="effective_to" type="date" defaultValue={card.effective_to ?? ''} />
            <TextArea label="Catatan" name="notes" defaultValue={card.notes ?? ''} rows={2} />
          </div>
        </fieldset>
        <div className="table-wrap">
          <table className="cards">
            <thead><tr><th>Peran</th><th className="r">Tarif (IDR/jam)</th><th className="r">Minimum (jam)</th></tr></thead>
            <tbody>{lines.map(l => (
              <tr key={l.role_code}>
                <td data-label="Peran">{l.role_name}</td>
                <td data-label="Tarif" className="r">{editable
                  ? <input className="cell-input" name={'amount_' + l.role_code} defaultValue={l.amount ?? ''} inputMode="numeric" aria-label={'Tarif ' + l.role_name} />
                  : <Money value={l.amount} />}</td>
                <td data-label="Minimum" className="r">{editable
                  ? <input className="cell-input" name={'min_' + l.role_code} defaultValue={l.minimum_qty_c === null || l.minimum_qty_c === undefined ? '1' : formatHours(l.minimum_qty_c)} inputMode="decimal" aria-label={'Minimum jam ' + l.role_name} />
                  : (l.minimum_qty_c !== null && l.minimum_qty_c !== undefined ? <Hours c={l.minimum_qty_c} /> : '—')}</td>
              </tr>))}</tbody>
          </table>
        </div>
        {editable && <div className="form-actions"><Submit>Simpan draft</Submit><span className="hint">Kosongkan tarif untuk menghapus peran dari rate card.</span></div>}
      </ActionForm>
    </>
  );
}
