import { requirePage } from '../../../../../server/session.js';
import { listSessions } from '../../../../../server/auth.js';
import { ROLE_LABELS } from '../../../../../server/rbac.js';
import { PageHeader, Notice, Input, DateText } from '../../../../../components/portal/ui.jsx';
import { ActionForm, Submit } from '../../../../../components/portal/action-form.jsx';
import { portalAction } from '../../actions.js';

export const metadata = { title: 'Akun saya' };
const act = (op, id = null) => portalAction.bind(null, op, id);

export default async function Account({ searchParams }) {
  const actor = await requirePage('portal.access');
  const { welcome } = await searchParams;
  const sessions = await listSessions(actor);
  return (
    <>
      <PageHeader crumbs={[['Dashboard', '/internal/'], ['Akun saya']]} title="Akun saya" meta={`${actor.name} · ${actor.email} · ${ROLE_LABELS[actor.role]}`} />
      {welcome === '1' && <Notice tone="ok" title="Akun aktif.">Aktifkan verifikasi dua langkah (MFA) sekarang, terutama untuk peran owner dan finance.</Notice>}
      <div className="cols">
        <section className="section">
          <div className="section-head"><h2>Verifikasi dua langkah</h2></div>
          {actor.totpEnabled ? (
            <>
              <p>MFA (TOTP) <strong>aktif</strong>.</p>
              <ActionForm action={act('mfa.disable')}>
                <Input label="Password untuk menonaktifkan" name="password" type="password" autoComplete="current-password" required />
                <div className="form-actions"><Submit variant="danger" confirm="Nonaktifkan MFA? Akun hanya dilindungi password.">Nonaktifkan MFA</Submit></div>
              </ActionForm>
            </>
          ) : (
            <>
              <p className="over">MFA belum aktif.</p>
              <ActionForm action={act('mfa.start')}>
                <p className="hint">Langkah 1: buat kunci rahasia, lalu masukkan ke aplikasi authenticator.</p>
                <Submit variant="secondary">Buat kunci MFA</Submit>
              </ActionForm>
              <ActionForm action={act('mfa.confirm')}>
                <Input label="Langkah 2: kode 6 digit dari aplikasi" name="code" inputMode="numeric" autoComplete="one-time-code" required />
                <div className="form-actions"><Submit>Aktifkan MFA</Submit></div>
              </ActionForm>
            </>
          )}
        </section>
        <section className="section">
          <div className="section-head"><h2>Ganti password</h2></div>
          <ActionForm action={act('account.password')}>
            <input type="email" name="username" value={actor.email} autoComplete="username" readOnly hidden />
            <Input label="Password saat ini" name="current" type="password" autoComplete="current-password" required />
            <Input label="Password baru (min. 12 karakter)" name="next" type="password" autoComplete="new-password" minLength={12} required />
            <div className="form-actions"><Submit>Ganti password</Submit></div>
          </ActionForm>
        </section>
      </div>
      <section className="section">
        <div className="section-head"><h2>Sesi aktif</h2>
          {sessions.length > 1 && <ActionForm action={act('sessions.revoke_others')}><Submit variant="secondary" className="btn-small" confirm="Keluarkan semua perangkat lain?">Cabut sesi lain</Submit></ActionForm>}
        </div>
        <div className="table-wrap"><table className="cards">
          <thead><tr><th>Perangkat</th><th>IP</th><th>Mulai</th><th>Terakhir aktif</th><th>Berakhir</th><th>Aksi</th></tr></thead>
          <tbody>{sessions.map(s => (
            <tr key={s.id}>
              <td data-label="Perangkat">{(s.user_agent || '—').slice(0, 80)}{s.id === actor.sessionId && <><br /><strong>Sesi ini</strong></>}</td>
              <td data-label="IP">{s.ip ?? '—'}</td>
              <td data-label="Mulai"><DateText value={s.created_at} time /></td>
              <td data-label="Terakhir aktif"><DateText value={s.last_seen_at} time /></td>
              <td data-label="Berakhir"><DateText value={s.expires_at} time /></td>
              <td data-label="Aksi">{s.id === actor.sessionId ? '—' : <ActionForm action={act('session.revoke', s.id)}><Submit variant="danger" className="btn-small">Cabut</Submit></ActionForm>}</td>
            </tr>))}</tbody>
        </table></div>
      </section>
    </>
  );
}
