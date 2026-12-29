import { formatIDR, formatBp, formatHours } from '../../lib/commercial/money.js';

export const STATUS = {
  draft: 'Draft', review: 'Review', published: 'Terbit', retired: 'Ditarik', approved: 'Disetujui', active: 'Aktif',
  issued: 'Terbit', accepted: 'Diterima', declined: 'Ditolak', rejected: 'Ditolak', expired: 'Kedaluwarsa', superseded: 'Digantikan',
  shared: 'Dibagikan', submitted: 'Menunggu verifikasi', verified: 'Terverifikasi', ended: 'Selesai', cancelled: 'Dibatalkan', pending: 'Menunggu',
  paid: 'Lunas', void: 'Batal', new: 'Baru', replied: 'Dibalas', qualified: 'Prospek', closed: 'Selesai',
};
const TONE = { draft: 'muted', review: 'warn', submitted: 'warn', published: 'ok', approved: 'ok', active: 'ok', issued: 'ok', verified: 'ok', accepted: 'ok', shared: 'ok', rejected: 'bad', declined: 'bad', expired: 'bad', cancelled: 'bad', paid: 'ok', void: 'bad', new: 'warn', replied: 'ok', qualified: 'ok' };

export function Status({ value }) {
  return <span className={`chip chip-${TONE[value] ?? 'muted'}`}>{STATUS[value] ?? value}</span>;
}

export function PageHeader({ crumbs = [], title, children, meta }) {
  return (
    <header className="page-head">
      {crumbs.length > 0 && (
        <nav aria-label="Breadcrumb" className="crumbs">
          <ol>{crumbs.map(([label, href]) => <li key={label}>{href ? <a href={href}>{label}</a> : <span aria-current="page">{label}</span>}</li>)}</ol>
        </nav>
      )}
      <div className="page-head-row">
        <div><h1>{title}</h1>{meta && <p className="page-meta">{meta}</p>}</div>
        {children && <div className="toolbar">{children}</div>}
      </div>
    </header>
  );
}

export function Notice({ tone = 'info', title, children }) {
  return <div className={`notice notice-${tone}`} role={tone === 'bad' ? 'alert' : undefined}>{title && <strong>{title}</strong>}<div>{children}</div></div>;
}

export function Empty({ children }) { return <p className="empty">{children}</p>; }

export const Money = ({ value }) => <span className="num">{formatIDR(value)}</span>;
export const Pct = ({ bp }) => <span className="num">{formatBp(bp)}</span>;
export const Hours = ({ c }) => <span className="num">{formatHours(c)} j</span>;

export function DateText({ value, time = false }) {
  if (!value) return <span className="muted">—</span>;
  const d = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(value + 'T00:00:00+07:00') : new Date(value);
  const text = d.toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', year: 'numeric', ...(time ? { hour: '2-digit', minute: '2-digit' } : {}) });
  return <time dateTime={d.toISOString()}>{text}{time ? ' WIB' : ''}</time>;
}

export function Field({ label, name, hint, children, wide = false, required = false }) {
  const id = 'f-' + name;
  return (
    <div className={'field' + (wide ? ' field-wide' : '')}>
      <label htmlFor={id}>{label}{required && <span aria-hidden="true"> *</span>}</label>
      {children ?? null}
      {hint && <p className="hint" id={id + '-hint'}>{hint}</p>}
    </div>
  );
}

export function Input({ label, name, hint, wide, required, defaultValue, type = 'text', ...rest }) {
  return (
    <Field label={label} name={name} hint={hint} wide={wide} required={required}>
      <input id={'f-' + name} name={name} type={type} defaultValue={defaultValue ?? ''} required={required} aria-describedby={hint ? `f-${name}-hint` : undefined} {...rest} />
    </Field>
  );
}
export function TextArea({ label, name, hint, wide = true, required, defaultValue, rows = 4, ...rest }) {
  return (
    <Field label={label} name={name} hint={hint} wide={wide} required={required}>
      <textarea id={'f-' + name} name={name} rows={rows} defaultValue={defaultValue ?? ''} required={required} aria-describedby={hint ? `f-${name}-hint` : undefined} {...rest} />
    </Field>
  );
}
export function Select({ label, name, hint, wide, required, defaultValue, options, ...rest }) {
  return (
    <Field label={label} name={name} hint={hint} wide={wide} required={required}>
      <select id={'f-' + name} name={name} defaultValue={defaultValue ?? ''} required={required} {...rest}>
        {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
      </select>
    </Field>
  );
}
export function Check({ label, name, defaultChecked, hint }) {
  return (
    <div className="field field-check">
      <label><input type="checkbox" name={name} defaultChecked={Boolean(defaultChecked)} /> {label}</label>
      {hint && <p className="hint">{hint}</p>}
    </div>
  );
}

export function Stat({ label, value, href, note }) {
  const body = <><span className="stat-label">{label}</span><strong className="stat-value">{value}</strong>{note && <span className="stat-note">{note}</span>}</>;
  return href ? <a className="stat" href={href}>{body}</a> : <div className="stat">{body}</div>;
}

/** Hidden inputs a mutation form needs. */
export const Lock = ({ v }) => <input type="hidden" name="lock_version" value={v} readOnly />;
export const Hidden = ({ name, value }) => <input type="hidden" name={name} value={value ?? ''} readOnly />;
