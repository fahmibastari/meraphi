import { requirePage } from '../../../../../server/session.js';
import { getSettings, listMembers } from '../../../../../server/domain/admin.js';
import { ROLE_LABELS } from '../../../../../server/rbac.js';
import { PageHeader, Notice, Input, Select, TextArea, Lock, DateText, Empty } from '../../../../../components/portal/ui.jsx';
import { ActionForm, Submit } from '../../../../../components/portal/action-form.jsx';
import { ROLE_OPTIONS } from '../../../../../components/portal/labels.js';
import { bpInput } from '../../../../../lib/commercial/money.js';
import { portalAction } from '../../actions.js';

export const metadata = { title: 'Pengaturan' };
const act = (op, id) => portalAction.bind(null, op, id);

export default async function Settings() {
  const actor = await requirePage('settings.manage');
  const s = await getSettings(actor.orgId);
  const { members, invites } = await listMembers(actor);
  return (
    <>
      <PageHeader crumbs={[['Dashboard', '/internal/'], ['Pengaturan']]} title="Pengaturan" meta="Identitas penerbit, pajak, penomoran dan akses staf." />
      <section className="section">
        <div className="section-head"><h2>Identitas & pajak</h2></div>
        {(s.tax_status === 'unknown' || !s.legal_name) && <Notice tone="warn">Quotation tidak dapat diterbitkan sebelum identitas legal dan status pajak diisi. Jangan mencantumkan status badan hukum yang belum ada.</Notice>}
        <ActionForm resetKey={s.version} action={act('settings.save', null)}>
          <Lock v={s.version} />
          <div className="form-grid">
            <Input label="Nama tampilan" name="display_name" defaultValue={s.display_name} required />
            <Input label="Nama legal penerbit" name="legal_name" defaultValue={s.legal_name ?? ''} hint="Tulis persis sesuai dokumen legal (mis. nama perorangan atau badan usaha yang sah)" />
            <Input label="NPWP penerbit" name="tax_id" defaultValue={s.tax_id ?? ''} />
            <Input label="Email penagihan" name="contact_email" type="email" defaultValue={s.contact_email ?? ''} />
            <Input label="Telepon" name="contact_phone" defaultValue={s.contact_phone ?? ''} />
            <TextArea label="Alamat legal" name="legal_address" defaultValue={s.legal_address ?? ''} rows={2} />
            <Select label="Status pajak" name="tax_status" defaultValue={s.tax_status} hint="Jangan asumsikan; isi sesuai status usaha" options={[['unknown', 'Belum dikonfigurasi'], ['non_pkp', 'Non-PKP (tanpa PPN)'], ['pkp', 'PKP (memungut PPN)']]} />
            <Input label="Label pajak" name="tax_label" defaultValue={s.tax_label} required />
            <Input label="Tarif pajak (%)" name="tax_rate" defaultValue={bpInput(s.tax_rate_bp)} inputMode="decimal" hint="Hanya dipakai bila PKP; isi sesuai ketentuan yang berlaku" />
            <Input label="Masa berlaku quotation (hari)" name="quotation_validity_days" type="number" min="1" max="365" defaultValue={s.quotation_validity_days} />
            <TextArea label="Teks persetujuan client (acceptance)" name="acceptance_consent_text" defaultValue={s.acceptance_consent_text} rows={3} />
            <TextArea label="Instruksi pembayaran (dicetak di invoice)" name="payment_instructions" defaultValue={s.payment_instructions ?? ''} rows={3} hint="Mis. nama bank, nomor rekening dan nama pemilik rekening. Dibekukan di setiap invoice saat terbit." />
          </div>
          <p className="hint">Penomoran otomatis dan atomik: MR-Q-YYYY-#### (quotation), MR-P-YYYY-#### (proposal), MR-E-YYYY-#### (estimate), MR-INV-YYYY-#### (invoice), MR-KW-YYYY-#### (kwitansi). Zona waktu: {s.timezone}.</p>
          <div className="form-actions"><Submit>Simpan pengaturan</Submit></div>
        </ActionForm>
      </section>
      <section className="section">
        <div className="section-head"><h2>Anggota</h2></div>
        <div className="table-wrap"><table className="cards">
          <thead><tr><th>Nama</th><th>MFA</th><th>Login terakhir</th><th className="r">Sesi aktif</th><th>Peran & izin</th><th>Aksi</th></tr></thead>
          <tbody>{members.map(m => (
            <tr key={m.id}>
              <td data-label="Nama">{m.name}<br /><span className="muted">{m.email}</span></td>
              <td data-label="MFA">{m.totp_enabled ? 'Aktif' : <span className="over">Belum</span>}</td>
              <td data-label="Login terakhir"><DateText value={m.last_login_at} time /></td>
              <td data-label="Sesi" className="r">{m.active_sessions}</td>
              <td data-label="Peran">{m.archived_at ? <span className="muted">Nonaktif ({ROLE_LABELS[m.role]})</span> : (
                <ActionForm action={act('member.update', m.id)} className="inline-form">
                  <select name="role" defaultValue={m.role} aria-label={`Peran ${m.name}`}>{ROLE_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
                  <label><input type="checkbox" name="can_view_costs" defaultChecked={m.can_view_costs} /> lihat biaya (commercial)</label>
                  <Submit variant="secondary" className="btn-small">Simpan</Submit>
                </ActionForm>)}</td>
              <td data-label="Aksi">{!m.archived_at && <div className="inline-form">
                <ActionForm action={act('member.sessions.revoke', m.user_id)}><Submit variant="secondary" className="btn-small" confirm={`Cabut semua sesi ${m.name}?`}>Cabut sesi</Submit></ActionForm>
                {m.user_id !== actor.userId && <ActionForm action={act('member.deactivate', m.id)}><Submit variant="danger" className="btn-small" confirm={`Nonaktifkan ${m.name}? Semua sesinya dicabut.`}>Nonaktifkan</Submit></ActionForm>}
              </div>}</td>
            </tr>))}</tbody>
        </table></div>
      </section>
      <section className="section">
        <div className="section-head"><h2>Undangan</h2></div>
        <p className="muted">Akses hanya dengan undangan; tidak ada pendaftaran publik. Tautan berlaku 72 jam, sekali pakai, dan hanya ditampilkan sekali.</p>
        <ActionForm action={act('invite.create', null)}>
          <div className="form-grid">
            <Input label="Email" name="email" type="email" required />
            <Select label="Peran" name="role" defaultValue="viewer" options={ROLE_OPTIONS} />
          </div>
          <div className="form-actions"><Submit>Buat undangan</Submit></div>
        </ActionForm>
        {invites.length ? (
          <div className="table-wrap"><table className="cards">
            <thead><tr><th>Email</th><th>Peran</th><th>Kedaluwarsa</th><th>Aksi</th></tr></thead>
            <tbody>{invites.map(i => (
              <tr key={i.id}>
                <td data-label="Email">{i.email}</td><td data-label="Peran">{ROLE_LABELS[i.role]}</td>
                <td data-label="Kedaluwarsa"><DateText value={i.expires_at} time /></td>
                <td data-label="Aksi"><ActionForm action={act('invite.revoke', i.id)}><Submit variant="danger" className="btn-small" confirm={`Cabut undangan ${i.email}?`}>Cabut</Submit></ActionForm></td>
              </tr>))}</tbody>
          </table></div>
        ) : <Empty>Tidak ada undangan tertunda.</Empty>}
      </section>
    </>
  );
}
