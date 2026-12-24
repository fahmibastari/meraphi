'use client';
import { createContext, Fragment, useContext, useState, useTransition } from 'react';

const Pending = createContext(false);

/**
 * Form that calls a Server Action without React's automatic form reset, so a validation
 * error never wipes what the user typed. Buttons with data-confirm ask before submitting.
 * Pass resetKey (the record's lock_version) so fields remount with fresh server values after a save
 * while the result message stays visible.
 */
export function ActionForm({ action, children, className, id, encType, resetKey }) {
  const [state, setState] = useState(null);
  const [pending, start] = useTransition();
  function onSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const submitter = event.nativeEvent.submitter;
    const question = submitter?.dataset?.confirm;
    if (question && !window.confirm(question)) return;
    const data = new FormData(form, submitter);
    start(async () => {
      try { setState((await action(data)) ?? null); }
      catch (e) { if (e?.digest?.startsWith?.('NEXT_')) throw e; setState({ error: 'Koneksi gagal. Coba lagi.' }); }
    });
  }
  return (
    <Pending.Provider value={pending}>
      <form onSubmit={onSubmit} className={className} id={id} encType={encType} aria-busy={pending || undefined}>
        <Fragment key={resetKey ?? 'form'}>{children}</Fragment>
        <Result state={state} />
      </form>
    </Pending.Provider>
  );
}

function Result({ state }) {
  if (!state) return null;
  if (state.error) return <p className="form-error" role="alert">{state.error}</p>;
  const origin = typeof window === 'undefined' ? '' : window.location.origin;
  return (
    <div className="form-ok" role="status">
      <p>{state.message}</p>
      {state.inviteToken && (
        <div className="reveal">
          <p>Tautan undangan sekali pakai (berlaku hingga {new Date(state.inviteExpires).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB). Kirim lewat kanal pribadi; tautan ini tidak ditampilkan lagi.</p>
          <code>{origin}/internal/invite/{state.inviteToken}/</code>
        </div>
      )}
      {state.mfaSecret && (
        <div className="reveal">
          <p>Masukkan kunci ini ke aplikasi authenticator (TOTP, 6 digit, 30 detik), lalu konfirmasi dengan kode di bawah.</p>
          <code>{state.mfaSecret.replace(/(.{4})/g, '$1 ').trim()}</code>
          <details><summary>URI otpauth</summary><code>{state.mfaUri}</code></details>
        </div>
      )}
    </div>
  );
}

export function Submit({ children, variant = 'primary', name, value, confirm, className = '' }) {
  const pending = useContext(Pending);
  return (
    <button type="submit" className={`btn btn-${variant} ${className}`} name={name} value={value} data-confirm={confirm} disabled={pending}>
      {children}
    </button>
  );
}

export function PendingNote() {
  const pending = useContext(Pending);
  return pending ? <span className="pending-note" role="status">Memproses…</span> : null;
}
