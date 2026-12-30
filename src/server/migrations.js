import { seedProposedDrafts } from './seed.js';

// Ordered, append-only migrations. Never edit an applied migration; add a new one.
// Money: BIGINT rupiah. Percentages: INTEGER basis points. Hours/quantities: INTEGER hundredths.
export const migrations = [
  {
    id: '001_commercial_foundation',
    sql: `
CREATE TABLE organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE CHECK (email = lower(email)),
  name text NOT NULL,
  password_hash text,
  totp_secret text,
  totp_enabled boolean NOT NULL DEFAULT false,
  totp_last_step bigint,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','disabled')),
  last_login_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE memberships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id),
  user_id uuid NOT NULL REFERENCES users(id),
  role text NOT NULL CHECK (role IN ('owner','commercial','finance','developer','viewer')),
  can_view_costs boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES users(id),
  updated_by uuid REFERENCES users(id),
  archived_at timestamptz,
  UNIQUE (org_id, user_id)
);

CREATE TABLE invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id),
  email text NOT NULL CHECK (email = lower(email)),
  role text NOT NULL CHECK (role IN ('owner','commercial','finance','developer','viewer')),
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  revoked_at timestamptz,
  created_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  org_id uuid NOT NULL REFERENCES organizations(id),
  token_hash text NOT NULL UNIQUE,
  mfa_pending boolean NOT NULL DEFAULT false,
  ip text,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz
);
CREATE INDEX sessions_user_idx ON sessions(user_id);

CREATE TABLE login_attempts (
  id bigserial PRIMARY KEY,
  key text NOT NULL,
  success boolean NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX login_attempts_key_idx ON login_attempts(key, created_at);

CREATE TABLE numbering_sequences (
  org_id uuid NOT NULL REFERENCES organizations(id),
  kind text NOT NULL CHECK (kind IN ('Q','P','E')),
  year integer NOT NULL,
  last_value integer NOT NULL DEFAULT 0,
  PRIMARY KEY (org_id, kind, year)
);

CREATE TABLE org_settings (
  org_id uuid PRIMARY KEY REFERENCES organizations(id),
  display_name text NOT NULL DEFAULT 'Meraphi',
  legal_name text,
  legal_address text,
  tax_id text,
  contact_email text,
  contact_phone text,
  tax_status text NOT NULL DEFAULT 'unknown' CHECK (tax_status IN ('unknown','pkp','non_pkp')),
  tax_label text NOT NULL DEFAULT 'PPN',
  tax_rate_bp integer CHECK (tax_rate_bp IS NULL OR (tax_rate_bp >= 0 AND tax_rate_bp <= 10000)),
  quotation_validity_days integer NOT NULL DEFAULT 14 CHECK (quotation_validity_days BETWEEN 1 AND 365),
  default_currency text NOT NULL DEFAULT 'IDR' CHECK (default_currency = 'IDR'),
  timezone text NOT NULL DEFAULT 'Asia/Jakarta',
  acceptance_consent_text text NOT NULL DEFAULT 'Klien menyetujui quotation ini sesuai versi, ruang lingkup, nilai dan syarat yang tercantum. Persetujuan ini bukan tanda tangan elektronik tersertifikasi.',
  version integer NOT NULL DEFAULT 1,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES users(id)
);

CREATE TABLE commercial_policies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id),
  version integer NOT NULL,
  status text NOT NULL CHECK (status IN ('draft','active','retired')),
  target_margin_bp integer NOT NULL CHECK (target_margin_bp BETWEEN 0 AND 9500),
  minimum_margin_bp integer NOT NULL CHECK (minimum_margin_bp BETWEEN 0 AND 9500),
  discount_rules jsonb NOT NULL,
  payment_templates jsonb NOT NULL,
  warranty_days integer NOT NULL DEFAULT 90,
  enhancement_minimum_hours_c integer NOT NULL DEFAULT 100,
  terms_text text NOT NULL DEFAULT '',
  notes text,
  effective_at timestamptz,
  approved_by uuid REFERENCES users(id),
  approved_at timestamptz,
  created_by uuid REFERENCES users(id),
  updated_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  lock_version integer NOT NULL DEFAULT 1,
  UNIQUE (org_id, version),
  CHECK (minimum_margin_bp <= target_margin_bp)
);
CREATE UNIQUE INDEX commercial_policies_one_active ON commercial_policies(org_id) WHERE status = 'active';

CREATE TABLE services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id),
  code text NOT NULL,
  slug text NOT NULL,
  category text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  created_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  archived_at timestamptz,
  UNIQUE (org_id, code),
  UNIQUE (org_id, slug)
);

CREATE TABLE service_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  service_id uuid NOT NULL REFERENCES services(id),
  version integer NOT NULL,
  status text NOT NULL CHECK (status IN ('draft','review','published','retired')),
  name_en text NOT NULL,
  name_id text NOT NULL,
  description_en text NOT NULL DEFAULT '',
  description_id text NOT NULL DEFAULT '',
  deliverables_en jsonb NOT NULL DEFAULT '[]',
  deliverables_id jsonb NOT NULL DEFAULT '[]',
  exclusions_en jsonb NOT NULL DEFAULT '[]',
  exclusions_id jsonb NOT NULL DEFAULT '[]',
  unit text NOT NULL CHECK (unit IN ('project','hour','month')),
  starting_price bigint CHECK (starting_price IS NULL OR starting_price >= 0),
  currency text NOT NULL DEFAULT 'IDR' CHECK (currency = 'IDR'),
  public_visibility boolean NOT NULL DEFAULT true,
  effective_at timestamptz,
  submitted_by uuid REFERENCES users(id),
  submitted_at timestamptz,
  published_by uuid REFERENCES users(id),
  published_at timestamptz,
  created_by uuid REFERENCES users(id),
  updated_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  lock_version integer NOT NULL DEFAULT 1,
  UNIQUE (service_id, version)
);
CREATE UNIQUE INDEX service_versions_one_published ON service_versions(service_id) WHERE status = 'published';
CREATE UNIQUE INDEX service_versions_one_open ON service_versions(service_id) WHERE status IN ('draft','review');

CREATE TABLE roles_catalog (
  org_id uuid NOT NULL REFERENCES organizations(id),
  code text NOT NULL,
  name text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  PRIMARY KEY (org_id, code)
);

CREATE TABLE rate_cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id),
  version integer NOT NULL,
  name text NOT NULL,
  status text NOT NULL CHECK (status IN ('draft','approved','retired')),
  effective_from date,
  effective_to date,
  notes text,
  source_id uuid REFERENCES rate_cards(id),
  approved_by uuid REFERENCES users(id),
  approved_at timestamptz,
  created_by uuid REFERENCES users(id),
  updated_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  lock_version integer NOT NULL DEFAULT 1,
  UNIQUE (org_id, version)
);

CREATE TABLE rate_lines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rate_card_id uuid NOT NULL REFERENCES rate_cards(id),
  role_code text NOT NULL,
  unit text NOT NULL DEFAULT 'hour' CHECK (unit IN ('hour','day','project')),
  currency text NOT NULL DEFAULT 'IDR' CHECK (currency = 'IDR'),
  amount bigint NOT NULL CHECK (amount >= 0),
  minimum_qty_c integer NOT NULL DEFAULT 100 CHECK (minimum_qty_c >= 0),
  sort_order integer NOT NULL DEFAULT 0,
  UNIQUE (rate_card_id, role_code)
);

CREATE TABLE cost_rate_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id),
  version integer NOT NULL,
  status text NOT NULL CHECK (status IN ('draft','active','retired')),
  effective_from date,
  notes text,
  approved_by uuid REFERENCES users(id),
  approved_at timestamptz,
  created_by uuid REFERENCES users(id),
  updated_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  lock_version integer NOT NULL DEFAULT 1,
  UNIQUE (org_id, version)
);
CREATE UNIQUE INDEX cost_rate_versions_one_active ON cost_rate_versions(org_id) WHERE status = 'active';

CREATE TABLE cost_rate_lines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  version_id uuid NOT NULL REFERENCES cost_rate_versions(id),
  role_code text NOT NULL,
  amount bigint NOT NULL CHECK (amount >= 0),
  basis_note text,
  UNIQUE (version_id, role_code)
);

CREATE TABLE clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id),
  name text NOT NULL,
  legal_name text,
  industry text,
  address text,
  tax_id text,
  notes text,
  created_by uuid REFERENCES users(id),
  updated_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  archived_at timestamptz,
  lock_version integer NOT NULL DEFAULT 1
);

CREATE TABLE client_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES clients(id),
  name text NOT NULL,
  title text,
  email text,
  phone text,
  is_billing boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  archived_at timestamptz
);

CREATE TABLE estimates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id),
  number text NOT NULL,
  revision integer NOT NULL DEFAULT 1,
  parent_id uuid REFERENCES estimates(id),
  client_id uuid NOT NULL REFERENCES clients(id),
  project_name text NOT NULL,
  scope_summary text NOT NULL DEFAULT '',
  status text NOT NULL CHECK (status IN ('draft','review','approved','superseded')),
  currency text NOT NULL DEFAULT 'IDR' CHECK (currency = 'IDR'),
  assumptions text NOT NULL DEFAULT '',
  exclusions text NOT NULL DEFAULT '',
  estimator_id uuid REFERENCES users(id),
  rate_card_id uuid REFERENCES rate_cards(id),
  cost_version_id uuid REFERENCES cost_rate_versions(id),
  vendor_cost bigint NOT NULL DEFAULT 0 CHECK (vendor_cost >= 0),
  infra_cost bigint NOT NULL DEFAULT 0 CHECK (infra_cost >= 0),
  other_direct_cost bigint NOT NULL DEFAULT 0 CHECK (other_direct_cost >= 0),
  chargeable_expenses bigint NOT NULL DEFAULT 0 CHECK (chargeable_expenses >= 0),
  overhead_mode text NOT NULL DEFAULT 'percent' CHECK (overhead_mode IN ('percent','amount')),
  overhead_bp integer NOT NULL DEFAULT 0 CHECK (overhead_bp BETWEEN 0 AND 10000),
  overhead_amount bigint NOT NULL DEFAULT 0 CHECK (overhead_amount >= 0),
  overhead_base text NOT NULL DEFAULT 'labor' CHECK (overhead_base IN ('labor','direct')),
  contingency_bp integer NOT NULL DEFAULT 1000 CHECK (contingency_bp BETWEEN 0 AND 10000),
  target_margin_bp integer NOT NULL,
  minimum_margin_bp integer NOT NULL,
  list_price bigint CHECK (list_price IS NULL OR list_price >= 0),
  discount_bp integer NOT NULL DEFAULT 0 CHECK (discount_bp BETWEEN 0 AND 10000),
  cost_exception_note text,
  cost_exception_by uuid REFERENCES users(id),
  approved_by uuid REFERENCES users(id),
  approved_at timestamptz,
  snapshot jsonb,
  created_by uuid REFERENCES users(id),
  updated_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  archived_at timestamptz,
  lock_version integer NOT NULL DEFAULT 1,
  UNIQUE (org_id, number, revision)
);

CREATE TABLE estimate_lines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  estimate_id uuid NOT NULL REFERENCES estimates(id),
  sort_order integer NOT NULL,
  module text NOT NULL DEFAULT '',
  task text NOT NULL DEFAULT '',
  role_code text NOT NULL,
  hours_opt_c integer CHECK (hours_opt_c IS NULL OR hours_opt_c >= 0),
  hours_likely_c integer CHECK (hours_likely_c IS NULL OR hours_likely_c >= 0),
  hours_pess_c integer CHECK (hours_pess_c IS NULL OR hours_pess_c >= 0),
  hours_c integer NOT NULL DEFAULT 0 CHECK (hours_c >= 0),
  quantity integer NOT NULL DEFAULT 1 CHECK (quantity >= 1),
  cost_rate bigint CHECK (cost_rate IS NULL OR cost_rate >= 0),
  billing_rate bigint CHECK (billing_rate IS NULL OR billing_rate >= 0),
  direct_expense bigint NOT NULL DEFAULT 0 CHECK (direct_expense >= 0),
  dependency text NOT NULL DEFAULT '',
  acceptance text NOT NULL DEFAULT '',
  risk_note text NOT NULL DEFAULT ''
);
CREATE INDEX estimate_lines_estimate_idx ON estimate_lines(estimate_id, sort_order);

CREATE TABLE proposals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id),
  number text NOT NULL,
  version integer NOT NULL DEFAULT 1,
  client_id uuid NOT NULL REFERENCES clients(id),
  estimate_id uuid REFERENCES estimates(id),
  title text NOT NULL,
  status text NOT NULL CHECK (status IN ('draft','review','approved','shared','accepted','rejected','expired','superseded')),
  sections jsonb NOT NULL DEFAULT '{}',
  valid_until date,
  approved_by uuid REFERENCES users(id),
  approved_at timestamptz,
  created_by uuid REFERENCES users(id),
  updated_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  archived_at timestamptz,
  lock_version integer NOT NULL DEFAULT 1,
  UNIQUE (org_id, number)
);

CREATE TABLE proposal_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  proposal_id uuid NOT NULL REFERENCES proposals(id),
  version integer NOT NULL,
  status text NOT NULL,
  title text NOT NULL,
  sections jsonb NOT NULL,
  client_snapshot jsonb NOT NULL,
  created_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (proposal_id, version, status)
);

CREATE TABLE quotations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id),
  number text NOT NULL,
  revision integer NOT NULL DEFAULT 1,
  root_id uuid REFERENCES quotations(id),
  supersedes_id uuid REFERENCES quotations(id),
  client_id uuid NOT NULL REFERENCES clients(id),
  billing_contact_id uuid REFERENCES client_contacts(id),
  proposal_id uuid REFERENCES proposals(id),
  estimate_id uuid REFERENCES estimates(id),
  title text NOT NULL,
  status text NOT NULL CHECK (status IN ('draft','review','approved','issued','accepted','declined','expired','superseded')),
  scope_reference text NOT NULL DEFAULT '',
  validity_days integer NOT NULL DEFAULT 14 CHECK (validity_days BETWEEN 1 AND 365),
  issue_date date,
  expiry_date date,
  currency text NOT NULL DEFAULT 'IDR' CHECK (currency = 'IDR'),
  discount_rule text NOT NULL DEFAULT 'none',
  discount_bp integer NOT NULL DEFAULT 0 CHECK (discount_bp BETWEEN 0 AND 10000),
  discount_reason text NOT NULL DEFAULT '',
  discount_consideration text NOT NULL DEFAULT '',
  discount_valid_until date,
  schedule_template text NOT NULL DEFAULT 'standard',
  warranty_text text NOT NULL DEFAULT '',
  exclusions_text text NOT NULL DEFAULT '',
  terms_text text NOT NULL DEFAULT '',
  notes_internal text NOT NULL DEFAULT '',
  list_subtotal bigint NOT NULL DEFAULT 0,
  discount_amount bigint NOT NULL DEFAULT 0,
  net_amount bigint NOT NULL DEFAULT 0,
  tax_amount bigint NOT NULL DEFAULT 0,
  total bigint NOT NULL DEFAULT 0,
  tax_status text,
  tax_rate_bp integer,
  tax_label text,
  snapshot jsonb,
  exception_note text,
  approved_by uuid REFERENCES users(id),
  approved_at timestamptz,
  issued_by uuid REFERENCES users(id),
  issued_at timestamptz,
  created_by uuid REFERENCES users(id),
  updated_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  archived_at timestamptz,
  lock_version integer NOT NULL DEFAULT 1,
  UNIQUE (org_id, number, revision)
);
CREATE UNIQUE INDEX quotations_one_open_revision ON quotations(root_id) WHERE status IN ('draft','review','approved');

CREATE TABLE quotation_lines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quotation_id uuid NOT NULL REFERENCES quotations(id),
  sort_order integer NOT NULL,
  service_code text,
  description text NOT NULL,
  detail text NOT NULL DEFAULT '',
  qty_c integer NOT NULL CHECK (qty_c > 0),
  unit text NOT NULL DEFAULT 'paket',
  unit_price bigint NOT NULL CHECK (unit_price >= 0),
  amount bigint NOT NULL CHECK (amount >= 0)
);

CREATE TABLE payment_milestones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quotation_id uuid NOT NULL REFERENCES quotations(id),
  sort_order integer NOT NULL,
  label text NOT NULL,
  trigger text NOT NULL DEFAULT '',
  percent_bp integer NOT NULL CHECK (percent_bp > 0 AND percent_bp <= 10000),
  amount bigint NOT NULL CHECK (amount >= 0)
);

CREATE TABLE quotation_acceptances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quotation_id uuid NOT NULL REFERENCES quotations(id),
  revision integer NOT NULL,
  actor_name text NOT NULL,
  actor_email text,
  actor_title text,
  channel text NOT NULL,
  consent_text text NOT NULL,
  accepted_at timestamptz NOT NULL,
  recorded_by uuid REFERENCES users(id),
  idempotency_key text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX quotation_acceptances_one ON quotation_acceptances(quotation_id);

CREATE TABLE attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id),
  purpose text NOT NULL,
  filename text NOT NULL,
  mime text NOT NULL,
  size integer NOT NULL CHECK (size > 0),
  sha256 text NOT NULL,
  data bytea NOT NULL,
  created_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE payment_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id),
  quotation_id uuid NOT NULL REFERENCES quotations(id),
  milestone_id uuid REFERENCES payment_milestones(id),
  amount bigint NOT NULL CHECK (amount > 0),
  paid_date date NOT NULL,
  method text NOT NULL,
  reference text NOT NULL DEFAULT '',
  evidence_id uuid REFERENCES attachments(id),
  status text NOT NULL CHECK (status IN ('submitted','verified','rejected')),
  verifier_id uuid REFERENCES users(id),
  verified_at timestamptz,
  note text NOT NULL DEFAULT '',
  idempotency_key text NOT NULL UNIQUE,
  created_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  lock_version integer NOT NULL DEFAULT 1
);

CREATE TABLE maintenance_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id),
  code text NOT NULL,
  name text NOT NULL,
  status text NOT NULL CHECK (status IN ('draft','published','retired')),
  monthly_price bigint CHECK (monthly_price IS NULL OR monthly_price >= 0),
  price_is_minimum boolean NOT NULL DEFAULT false,
  scope text NOT NULL DEFAULT '',
  included_hours_c integer NOT NULL DEFAULT 0,
  overage_rate bigint,
  service_hours text NOT NULL DEFAULT '',
  timezone text NOT NULL DEFAULT 'Asia/Jakarta',
  response_targets jsonb NOT NULL DEFAULT '{}',
  backup_frequency text NOT NULL DEFAULT '',
  rpo_rto text NOT NULL DEFAULT '',
  exclusions text NOT NULL DEFAULT '',
  public_visibility boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  created_by uuid REFERENCES users(id),
  updated_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  lock_version integer NOT NULL DEFAULT 1,
  UNIQUE (org_id, code)
);

CREATE TABLE maintenance_contracts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id),
  client_id uuid NOT NULL REFERENCES clients(id),
  plan_id uuid NOT NULL REFERENCES maintenance_plans(id),
  quotation_id uuid REFERENCES quotations(id),
  contract_version text NOT NULL DEFAULT '1',
  status text NOT NULL CHECK (status IN ('draft','active','ended','cancelled')),
  start_date date NOT NULL,
  end_date date NOT NULL,
  renewal_date date,
  monthly_fee bigint NOT NULL CHECK (monthly_fee >= 0),
  included_hours_c integer NOT NULL DEFAULT 0,
  overage_rate bigint,
  is_bonus boolean NOT NULL DEFAULT false,
  bonus_cap_hours_c integer,
  bonus_exclusions text,
  bonus_internal_cost bigint,
  notes text NOT NULL DEFAULT '',
  created_by uuid REFERENCES users(id),
  updated_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  lock_version integer NOT NULL DEFAULT 1,
  CHECK (end_date >= start_date)
);

CREATE TABLE support_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_id uuid NOT NULL REFERENCES maintenance_contracts(id),
  work_date date NOT NULL,
  hours_c integer NOT NULL CHECK (hours_c > 0),
  severity text CHECK (severity IN ('P1','P2','P3','P4')),
  ticket_ref text NOT NULL DEFAULT '',
  description text NOT NULL,
  created_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE approval_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id),
  entity_type text NOT NULL,
  entity_id uuid NOT NULL,
  kind text NOT NULL,
  status text NOT NULL CHECK (status IN ('pending','approved','rejected','withdrawn')),
  requested_by uuid REFERENCES users(id),
  decided_by uuid REFERENCES users(id),
  decided_at timestamptz,
  note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX approval_requests_entity_idx ON approval_requests(entity_type, entity_id);

CREATE TABLE document_exports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id),
  entity_type text NOT NULL,
  entity_id uuid NOT NULL,
  entity_version integer NOT NULL,
  audience text NOT NULL CHECK (audience IN ('client','internal')),
  exported_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE audit_events (
  id bigserial PRIMARY KEY,
  org_id uuid REFERENCES organizations(id),
  actor_id uuid REFERENCES users(id),
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text,
  entity_version integer,
  before jsonb,
  after jsonb,
  ip text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX audit_events_created_idx ON audit_events(org_id, created_at DESC);
`,
  },
  {
    // Organisation, settings and proposed (unapproved) commercial drafts. No users, no cost rates.
    id: '002_seed_proposed_drafts',
    run: seedProposedDrafts,
  },
  {
    // Invoices per payment milestone and receipts (kwitansi) per verified payment. Both are immutable
    // once issued: an invoice is voided with a reason instead of edited; a receipt is never edited.
    id: '003_invoices_receipts',
    sql: `
ALTER TABLE numbering_sequences DROP CONSTRAINT numbering_sequences_kind_check;
ALTER TABLE numbering_sequences ADD CONSTRAINT numbering_sequences_kind_check CHECK (kind IN ('Q','P','E','INV','KW'));
ALTER TABLE org_settings ADD COLUMN payment_instructions text;

CREATE TABLE invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id),
  quotation_id uuid NOT NULL REFERENCES quotations(id),
  milestone_id uuid NOT NULL REFERENCES payment_milestones(id),
  number text NOT NULL,
  status text NOT NULL CHECK (status IN ('draft','issued','paid','void')),
  issue_date date,
  due_date date,
  amount bigint NOT NULL CHECK (amount > 0),
  tax_amount bigint NOT NULL DEFAULT 0 CHECK (tax_amount >= 0),
  snapshot jsonb NOT NULL,
  void_reason text,
  voided_by uuid REFERENCES users(id),
  voided_at timestamptz,
  paid_at timestamptz,
  created_by uuid REFERENCES users(id),
  issued_by uuid REFERENCES users(id),
  issued_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  lock_version integer NOT NULL DEFAULT 1,
  UNIQUE (org_id, number),
  CHECK (due_date IS NULL OR issue_date IS NULL OR due_date >= issue_date)
);
CREATE UNIQUE INDEX invoices_one_per_milestone ON invoices(milestone_id) WHERE status <> 'void';
CREATE INDEX invoices_quotation_idx ON invoices(quotation_id);

CREATE TABLE receipts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id),
  payment_record_id uuid NOT NULL UNIQUE REFERENCES payment_records(id),
  invoice_id uuid REFERENCES invoices(id),
  number text NOT NULL,
  amount bigint NOT NULL CHECK (amount > 0),
  snapshot jsonb NOT NULL,
  issued_by uuid REFERENCES users(id),
  issued_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (org_id, number)
);
`,
  },
  {
    // Bilingual public text for maintenance plans. Seeded wording (unchanged by the owner) gets the reviewed ID/EN copy.
    id: '004_maintenance_plan_english',
    sql: `
ALTER TABLE maintenance_plans ADD COLUMN scope_en text;
ALTER TABLE maintenance_plans ADD COLUMN exclusions_en text;
UPDATE maintenance_plans SET scope = 'Monitoring dasar, update terjadwal dan support standar. Tidak termasuk jam perbaikan.', scope_en = 'Basic monitoring, scheduled updates and standard support. No improvement hours included.' WHERE code = 'basic' AND scope = 'Monitoring dasar, update terjadwal, support standar. Tanpa feature hours.';
UPDATE maintenance_plans SET scope = 'Monitoring, pengecekan backup dan update keamanan, dengan hingga 4 jam perbaikan minor per bulan.', scope_en = 'Monitoring, backup review and security updates, with up to 4 hours of minor improvements per month.' WHERE code = 'business' AND scope = 'Monitoring, review backup, security updates, hingga 4 jam minor improvements per bulan.';
UPDATE maintenance_plans SET scope = 'Pengelolaan infrastruktur sesuai scope yang disepakati, dengan hingga 10 jam perbaikan minor per bulan.', scope_en = 'Infrastructure management within the agreed scope, with up to 10 hours of minor improvements per month.' WHERE code = 'managed' AND scope = 'Infrastructure management sesuai scope, hingga 10 jam minor improvements per bulan.';
UPDATE maintenance_plans SET exclusions = 'Gangguan layanan pihak ketiga, biaya infrastruktur dan lisensi di luar paket. Tidak ada paket yang menjamin keamanan absolut.', exclusions_en = 'Third-party downtime, infrastructure and licence costs are outside the plans. No plan guarantees absolute security.' WHERE exclusions = 'Bukan layanan 24/7. Response target bukan jaminan waktu penyelesaian. Downtime pihak ketiga, infrastruktur dan lisensi di luar paket. Tidak ada jaminan keamanan absolut.';
`,
  },
  {
    // Messages from the public contact form. request_id makes a repeated send harmless.
    id: '005_enquiries',
    sql: `
CREATE TABLE enquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id),
  request_id uuid NOT NULL UNIQUE,
  locale text NOT NULL CHECK (locale IN ('en','id')),
  name text NOT NULL,
  email text NOT NULL,
  business text,
  area text NOT NULL,
  details text NOT NULL,
  budget text,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','replied','qualified','closed')),
  notes text,
  client_id uuid REFERENCES clients(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES users(id),
  lock_version integer NOT NULL DEFAULT 1
);
CREATE INDEX enquiries_inbox_idx ON enquiries(org_id, status, created_at DESC);
`,
  },
  {
    id: '006_outreach',
    sql: `
CREATE TABLE outreach_leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id),
  code text NOT NULL,
  phone text NOT NULL,
  profile jsonb NOT NULL,
  template text NOT NULL,
  draft text,
  link_mode text NOT NULL DEFAULT 'catalog' CHECK (link_mode IN ('catalog','id','demo')),
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','sent','replied','followup','interested','declined','skip')),
  status_at timestamptz,
  notes text NOT NULL DEFAULT '',
  follow_up date,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES users(id),
  lock_version integer NOT NULL DEFAULT 1,
  UNIQUE (org_id, code),
  UNIQUE (org_id, phone)
);
ALTER TABLE outreach_leads ENABLE ROW LEVEL SECURITY;
`,
  },
];
