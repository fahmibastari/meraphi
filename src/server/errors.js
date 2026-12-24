// Domain errors carry an HTTP status so the same service layer serves Server Actions and the JSON API.
// 400 invalid input, 401 unauthenticated, 403 forbidden, 404 inaccessible, 409 version conflict, 422 policy violation.
export class DomainError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.name = 'DomainError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}
export const invalid = (message, details) => new DomainError(400, 'invalid_input', message, details);
export const unauthenticated = (message = 'Silakan login terlebih dahulu.') => new DomainError(401, 'unauthenticated', message);
export const forbidden = (message = 'Peran Anda tidak memiliki izin untuk tindakan ini.') => new DomainError(403, 'forbidden', message);
export const notFound = (message = 'Data tidak ditemukan atau tidak dapat diakses.') => new DomainError(404, 'not_found', message);
export const conflict = (message = 'Data telah diubah orang lain. Muat ulang halaman lalu ulangi perubahan.') => new DomainError(409, 'version_conflict', message);
export const policy = (message, details) => new DomainError(422, 'policy_violation', message, details);

export function isDomainError(e) { return e instanceof DomainError || e?.name === 'DomainError'; }

/** Map PostgreSQL constraint errors to domain errors; rethrow anything else. */
export function mapDbError(e) {
  if (isDomainError(e)) return e;
  if (e?.code === '23505') return new DomainError(409, 'duplicate', 'Data dengan nilai unik yang sama sudah ada.');
  if (e?.code === '23514' || e?.code === '22P02' || e?.code === '23502') return invalid('Nilai yang dikirim tidak valid.');
  if (e?.code === '23503') return invalid('Data yang dirujuk tidak ditemukan.');
  return e;
}
