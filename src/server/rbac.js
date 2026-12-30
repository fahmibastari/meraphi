import { forbidden } from './errors.js';

// Role → capability matrix (blueprint §4). Enforced on every server read and mutation.
// "Draft" capabilities let a role prepare changes; only the owner approves/publishes.
export const ROLES = ['owner', 'commercial', 'finance', 'developer', 'viewer'];
export const ROLE_LABELS = { owner: 'Owner', commercial: 'Commercial', finance: 'Finance', developer: 'Developer', viewer: 'Viewer' };

const base = ['portal.access', 'services.read', 'clients.read', 'maintenance.read'];
const matrix = {
  owner: [
    'outreach.manage',
    ...base, 'dashboard.money', 'services.draft', 'pricing.publish', 'rates.read', 'rates.draft', 'rates.approve',
    'costs.read', 'costs.edit', 'costs.approve', 'estimates.read', 'estimates.money', 'estimates.edit', 'estimates.approve',
    'clients.edit', 'docs.read', 'docs.draft', 'docs.review', 'docs.approve', 'docs.issue', 'payments.read', 'payments.record',
    'payments.verify', 'invoices.read', 'invoices.issue', 'maintenance.edit', 'enquiries.read', 'enquiries.edit', 'policies.read', 'policies.manage', 'audit.read', 'settings.manage', 'users.manage',
  ],
  commercial: [
    'outreach.manage',
    ...base, 'dashboard.money', 'services.draft', 'rates.read', 'rates.draft', 'estimates.read', 'estimates.money', 'estimates.edit',
    'clients.edit', 'docs.read', 'docs.draft', 'docs.issue', 'invoices.read', 'maintenance.edit', 'enquiries.read', 'enquiries.edit', 'policies.read',
  ],
  finance: [
    ...base, 'dashboard.money', 'rates.read', 'rates.draft', 'costs.read', 'costs.edit', 'estimates.read', 'estimates.money',
    'docs.read', 'docs.review', 'payments.read', 'payments.record', 'payments.verify', 'invoices.read', 'invoices.issue', 'policies.read',
  ],
  // Developer: effort estimation; no money unless explicitly granted cost visibility.
  developer: [...base, 'estimates.read', 'estimates.edit', 'docs.read.limited'],
  viewer: [...base, 'estimates.read', 'docs.read.limited'],
};

export function permissionsFor(role, { canViewCosts = false } = {}) {
  const set = new Set(matrix[role] ?? []);
  // "Sesuai izin": owner may grant cost/margin visibility to commercial staff per membership.
  if (canViewCosts && role === 'commercial') set.add('costs.read');
  return set;
}

export function can(actor, permission) {
  return Boolean(actor?.permissions?.has(permission));
}
export function assertCan(actor, permission, message) {
  if (!can(actor, permission)) throw forbidden(message);
}
export function canAny(actor, ...permissions) { return permissions.some(p => can(actor, p)); }
