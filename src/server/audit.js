// Audit log: actor / action / entity / version / timestamp, with redacted before/after.
const SECRET_KEYS = /password|token|secret|totp|hash|data|evidence_bytes/i;

export function redact(value) {
  if (value === null || value === undefined) return null;
  if (Array.isArray(value)) return value.map(redact);
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, SECRET_KEYS.test(k) ? '[redacted]' : redact(v)]));
  }
  return value;
}

/** Write an audit event inside the caller's transaction (t) so it commits with the change. */
export async function audit(t, actor, action, entityType, entityId, { version = null, before = null, after = null } = {}) {
  await t.query(
    `INSERT INTO audit_events (org_id, actor_id, action, entity_type, entity_id, entity_version, before, after, ip)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    [actor?.orgId ?? null, actor?.userId ?? null, action, entityType, entityId ? String(entityId) : null, version,
      before ? JSON.stringify(redact(before)) : null, after ? JSON.stringify(redact(after)) : null, actor?.ip ?? null]);
}
