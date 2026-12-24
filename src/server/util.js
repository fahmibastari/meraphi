import { invalid, conflict, notFound } from './errors.js';
import { parseRupiah, parsePercentBp, parseHoursC } from '../lib/commercial/money.js';

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function uuid(value, label = 'ID') {
  const s = String(value ?? '');
  if (!UUID_RE.test(s)) throw notFound(`${label} tidak ditemukan.`);
  return s.toLowerCase();
}
export function optionalUuid(value) {
  const s = String(value ?? '').trim();
  if (!s) return null;
  if (!UUID_RE.test(s)) throw invalid('Referensi tidak valid.');
  return s.toLowerCase();
}

/** Read a trimmed string from FormData or a plain object. */
export function field(input, name) {
  const v = typeof input?.get === 'function' ? input.get(name) : input?.[name];
  if (v === null || v === undefined) return '';
  if (typeof v !== 'string' && typeof v !== 'number' && typeof v !== 'boolean') return '';
  return String(v).trim();
}
export function text(input, name, { required = false, max = 2000, label = name, min = 0 } = {}) {
  const v = field(input, name).replace(/\r\n/g, '\n');
  if (required && !v) throw invalid(`${label} wajib diisi.`);
  if (v.length > max) throw invalid(`${label} maksimal ${max} karakter.`);
  if (v && v.length < min) throw invalid(`${label} minimal ${min} karakter.`);
  return v;
}
export function lines(input, name, { max = 30, label = name } = {}) {
  const list = text(input, name, { max: 6000, label }).split('\n').map(s => s.replace(/^[-•*]\s*/, '').trim()).filter(Boolean);
  if (list.length > max) throw invalid(`${label} maksimal ${max} baris.`);
  return list;
}
export function oneOf(input, name, allowed, { label = name, fallback } = {}) {
  const v = field(input, name) || fallback;
  if (!allowed.includes(v)) throw invalid(`${label} tidak valid.`);
  return v;
}
export function bool(input, name) {
  const v = field(input, name);
  return v === 'on' || v === 'true' || v === '1' || v === 'yes';
}
const wrap = (fn, label) => { try { return fn(); } catch (e) { throw invalid(`${label}: ${e.message === 'Amount is required' ? 'wajib diisi' : 'format tidak valid'}.`); } };
export const rupiah = (input, name, { allowEmpty = false, label = name } = {}) => wrap(() => parseRupiah(field(input, name), { allowEmpty }), label);
export const percentBp = (input, name, { allowEmpty = false, label = name, max = 10000 } = {}) => wrap(() => parsePercentBp(field(input, name), { allowEmpty, max }), label);
export const hoursC = (input, name, { allowEmpty = false, label = name } = {}) => wrap(() => parseHoursC(field(input, name), { allowEmpty }), label);
export function int(input, name, { min = 0, max = 1_000_000, label = name, fallback } = {}) {
  const raw = field(input, name);
  if (!raw && fallback !== undefined) return fallback;
  if (!/^\d+$/.test(raw)) throw invalid(`${label} harus berupa bilangan bulat.`);
  const n = Number(raw);
  if (n < min || n > max) throw invalid(`${label} harus di antara ${min} dan ${max}.`);
  return n;
}
export function date(input, name, { required = false, label = name } = {}) {
  const v = field(input, name);
  if (!v) { if (required) throw invalid(`${label} wajib diisi.`); return null; }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v + 'T00:00:00Z'))) throw invalid(`${label} harus berupa tanggal (YYYY-MM-DD).`);
  return v;
}
export function lockVersion(input) {
  const v = field(input, 'lock_version');
  if (!/^\d+$/.test(v)) throw invalid('Versi data tidak dikirim. Muat ulang halaman.');
  return Number(v);
}
/** Assert an UPDATE ... WHERE lock_version = $n affected a row; otherwise it is a 409. */
export function assertUpdated(rows) {
  if (!rows.length) throw conflict();
  return rows[0];
}

export function todayJakarta(d = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}
export function addDays(isoDate, days) {
  const d = new Date(isoDate + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Atomic document number: MR-{Q|P|E}-YYYY-####. Must run inside a transaction. */
export async function nextNumber(t, orgId, kind) {
  const year = Number(todayJakarta().slice(0, 4));
  const [row] = await t.query(
    `INSERT INTO numbering_sequences (org_id, kind, year, last_value) VALUES ($1,$2,$3,1)
     ON CONFLICT (org_id, kind, year) DO UPDATE SET last_value = numbering_sequences.last_value + 1
     RETURNING last_value`, [orgId, kind, year]);
  return `MR-${kind}-${year}-${String(row.last_value).padStart(4, '0')}`;
}
