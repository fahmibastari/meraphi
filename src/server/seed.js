// Proposed seed data from internal/MERAPHI_COMMERCIAL_PORTAL_BLUEPRINT.md (v1.0, 24 Dec 2026).
// Everything here is inserted as DRAFT: these are proposals, not approved prices,
// not verified industry benchmarks. Internal cost rates are intentionally NOT seeded.

export const ORG_SLUG = 'meraphi';

export const seedRoles = [
  ['requirement_analysis', 'Requirement analysis', 150_000],
  ['uiux', 'UI/UX', 125_000],
  ['frontend', 'Frontend', 150_000],
  ['backend', 'Backend', 175_000],
  ['mobile', 'Mobile', 175_000],
  ['architecture', 'Architecture/database', 200_000],
  ['devops', 'DevOps', 175_000],
  ['qa', 'QA', 100_000],
  ['pm', 'Project management', 125_000],
  ['security', 'Security engineering', 250_000],
];

// [code, category, unit, price|null, en:{name, desc, deliverables[], exclusions[]}, id:{...}]
export const seedServices = [
  ['landing-page', 'website', 'project', 1_500_000,
    { name: 'Landing page', desc: 'One responsive page built around a single call to action.', deliverables: ['One responsive page', 'Call-to-action section', 'Basic on-page metadata'], exclusions: ['Copywriting and photography', 'Domain and hosting fees'] },
    { name: 'Landing page', desc: 'Satu halaman responsif yang dibangun di sekitar satu ajakan bertindak.', deliverables: ['Satu halaman responsif', 'Bagian ajakan bertindak (CTA)', 'Metadata dasar halaman'], exclusions: ['Penulisan konten dan fotografi', 'Biaya domain dan hosting'] }],
  ['company-profile', 'website', 'project', 3_500_000,
    { name: 'Company profile', desc: 'A business website of up to five standard pages.', deliverables: ['Up to 5 standard pages', 'Responsive layout', 'Contact call to action'], exclusions: ['Content management system', 'Copywriting and photography', 'Domain and hosting fees'] },
    { name: 'Company profile', desc: 'Website usaha hingga lima halaman standar.', deliverables: ['Hingga 5 halaman standar', 'Tata letak responsif', 'Ajakan kontak'], exclusions: ['Sistem manajemen konten', 'Penulisan konten dan fotografi', 'Biaya domain dan hosting'] }],
  ['product-catalog', 'website', 'project', 4_500_000,
    { name: 'Product catalogue', desc: 'A catalogue with product listing and product detail pages.', deliverables: ['Catalogue listing', 'Product detail pages', 'Enquiry call to action'], exclusions: ['Online checkout and payment', 'Product photography and data entry'] },
    { name: 'Katalog produk', desc: 'Katalog dengan daftar produk dan halaman detail produk.', deliverables: ['Daftar katalog', 'Halaman detail produk', 'Ajakan untuk bertanya'], exclusions: ['Checkout dan pembayaran online', 'Foto produk dan input data'] }],
  ['website-cms', 'website', 'project', 6_000_000,
    { name: 'Website with CMS', desc: 'A website whose content your team can manage.', deliverables: ['Basic content management', 'Editor access', 'Responsive public pages'], exclusions: ['Custom workflows and approvals', 'Content migration beyond the agreed scope'] },
    { name: 'Website dengan CMS', desc: 'Website yang kontennya dapat dikelola timmu.', deliverables: ['Manajemen konten dasar', 'Akses editor', 'Halaman publik responsif'], exclusions: ['Alur kerja dan persetujuan khusus', 'Migrasi konten di luar cakupan'] }],
  ['e-commerce', 'website', 'project', 8_000_000,
    { name: 'E-commerce', desc: 'Catalogue, cart and a basic checkout.', deliverables: ['Product catalogue', 'Cart', 'Basic checkout'], exclusions: ['Complex integrations are scoped separately', 'Payment gateway and marketplace fees'] },
    { name: 'E-commerce', desc: 'Katalog, keranjang dan checkout dasar.', deliverables: ['Katalog produk', 'Keranjang', 'Checkout dasar'], exclusions: ['Integrasi kompleks dihitung terpisah', 'Biaya payment gateway dan marketplace'] }],
  ['internal-tools', 'application', 'project', 7_500_000,
    { name: 'Internal business tool', desc: 'A tool for one straightforward internal workflow.', deliverables: ['One simple workflow', 'Records and basic roles', 'Handover guidance'], exclusions: ['Integrations with other systems', 'Data migration'] },
    { name: 'Tools internal bisnis', desc: 'Alat untuk satu alur kerja internal yang sederhana.', deliverables: ['Satu alur kerja sederhana', 'Pencatatan dan peran dasar', 'Panduan serah terima'], exclusions: ['Integrasi dengan sistem lain', 'Migrasi data'] }],
  ['custom-web-app', 'application', 'project', 12_000_000,
    { name: 'Custom web application', desc: 'Authentication, records and a basic dashboard.', deliverables: ['Authentication', 'Create, read, update and delete records', 'Basic dashboard'], exclusions: ['Advanced reporting', 'Third-party integrations beyond the agreed scope'] },
    { name: 'Aplikasi web kustom', desc: 'Autentikasi, pencatatan data dan dashboard dasar.', deliverables: ['Autentikasi', 'Kelola data (CRUD)', 'Dashboard dasar'], exclusions: ['Laporan lanjutan', 'Integrasi pihak ketiga di luar cakupan'] }],
  ['pwa', 'application', 'project', 15_000_000,
    { name: 'Progressive web app', desc: 'An installable web application with caching agreed in scope.', deliverables: ['Installability', 'Caching according to the agreed scope', 'Responsive interface'], exclusions: ['App store publication', 'Full offline data sync unless scoped'] },
    { name: 'Progressive web app', desc: 'Aplikasi web yang dapat dipasang dengan cache sesuai cakupan.', deliverables: ['Dapat dipasang (installable)', 'Cache sesuai cakupan yang disepakati', 'Antarmuka responsif'], exclusions: ['Publikasi ke app store', 'Sinkronisasi data offline penuh kecuali disepakati'] }],
  ['desktop-app', 'application', 'project', 15_000_000,
    { name: 'Desktop application', desc: 'An application for one target operating system, with an installer.', deliverables: ['One target operating system', 'Installer'], exclusions: ['Additional operating systems', 'Code-signing certificates'] },
    { name: 'Aplikasi desktop', desc: 'Aplikasi untuk satu sistem operasi target, dengan installer.', deliverables: ['Satu sistem operasi target', 'Installer'], exclusions: ['Sistem operasi tambahan', 'Sertifikat code signing'] }],
  ['mobile-app', 'application', 'project', 20_000_000,
    { name: 'Mobile application', desc: 'A mobile app with the platform and scope agreed in the proposal.', deliverables: ['Agreed platform(s)', 'Agreed feature scope'], exclusions: ['Store developer account fees', 'Backend services unless scoped'] },
    { name: 'Aplikasi mobile', desc: 'Aplikasi mobile dengan platform dan cakupan yang disepakati di proposal.', deliverables: ['Platform yang disepakati', 'Cakupan fitur yang disepakati'], exclusions: ['Biaya akun developer store', 'Layanan backend kecuali disepakati'] }],
  ['saas', 'application', 'project', 30_000_000,
    { name: 'Multi-tenant SaaS', desc: 'Tenant isolation, roles and a basic dashboard.', deliverables: ['Tenant isolation', 'Roles', 'Basic dashboard'], exclusions: ['Billing and subscription engine unless scoped', 'Compliance certification'] },
    { name: 'SaaS multi-tenant', desc: 'Isolasi tenant, peran pengguna dan dashboard dasar.', deliverables: ['Isolasi tenant', 'Peran pengguna', 'Dashboard dasar'], exclusions: ['Mesin tagihan/langganan kecuali disepakati', 'Sertifikasi kepatuhan'] }],
  ['erp', 'application', 'project', null,
    { name: 'ERP / enterprise system', desc: 'Priced after a required discovery phase.', deliverables: ['Discovery phase', 'Scope and delivery plan'], exclusions: ['Price is set after discovery'] },
    { name: 'ERP / sistem enterprise', desc: 'Harga ditentukan setelah tahap discovery yang wajib.', deliverables: ['Tahap discovery', 'Rencana cakupan dan pengerjaan'], exclusions: ['Harga ditetapkan setelah discovery'] }],
  ['api-integration', 'integration', 'project', 2_500_000,
    { name: 'API integration', desc: 'One straightforward integration between two systems.', deliverables: ['One simple integration'], exclusions: ['Third-party service fees', 'Changes on the third-party side'] },
    { name: 'Integrasi API', desc: 'Satu integrasi sederhana antara dua sistem.', deliverables: ['Satu integrasi sederhana'], exclusions: ['Biaya layanan pihak ketiga', 'Perubahan di sisi pihak ketiga'] }],
  ['automation', 'integration', 'project', 2_000_000,
    { name: 'Automation', desc: 'One straightforward automated workflow.', deliverables: ['One simple workflow'], exclusions: ['Third-party subscription fees'] },
    { name: 'Otomasi', desc: 'Satu alur kerja otomatis yang sederhana.', deliverables: ['Satu alur kerja sederhana'], exclusions: ['Biaya langganan pihak ketiga'] }],
  ['ui-ux', 'design', 'project', 2_500_000,
    { name: 'UI/UX design', desc: 'Interface design for an agreed set of screens.', deliverables: ['Agreed set of screens'], exclusions: ['Implementation in code', 'Brand identity design'] },
    { name: 'Desain UI/UX', desc: 'Desain antarmuka untuk sejumlah layar yang disepakati.', deliverables: ['Sejumlah layar yang disepakati'], exclusions: ['Implementasi ke kode', 'Desain identitas merek'] }],
  ['enhancement', 'support', 'hour', 150_000,
    { name: 'Enhancement', desc: 'Changes to an existing application, billed per hour with a minimum.', deliverables: ['Hourly development on an agreed change'], exclusions: ['A minimum billable time applies'] },
    { name: 'Enhancement', desc: 'Perubahan pada aplikasi yang sudah ada, ditagih per jam dengan minimum.', deliverables: ['Pengembangan per jam untuk perubahan yang disepakati'], exclusions: ['Berlaku minimum waktu yang ditagihkan'] }],
  ['consultation', 'support', 'hour', 250_000,
    { name: 'Consultation', desc: 'A technical or planning consultation session.', deliverables: ['Consultation session'], exclusions: ['Implementation work'] },
    { name: 'Konsultasi', desc: 'Sesi konsultasi teknis atau perencanaan.', deliverables: ['Sesi konsultasi'], exclusions: ['Pekerjaan implementasi'] }],
];

export const seedMaintenance = [
  ['basic', 'Basic', 500_000, false, 'Monitoring dasar, update terjadwal, support standar. Tanpa feature hours.', 0,
    { P1: '—', P2: '—', P3: '—', P4: '—' }],
  ['business', 'Business', 1_500_000, false, 'Monitoring, review backup, security updates, hingga 4 jam minor improvements per bulan.', 400,
    { P1: '4 jam kerja', P2: '1 hari kerja', P3: '2 hari kerja', P4: 'Dijadwalkan' }],
  ['managed', 'Managed', 3_000_000, true, 'Infrastructure management sesuai scope, hingga 10 jam minor improvements per bulan.', 1000,
    { P1: '—', P2: '—', P3: '—', P4: '—' }],
];

export const defaultDiscountRules = [
  { code: 'referral', label: 'Referral', minBp: 500, maxBp: 1000, ownerApproval: false },
  { code: 'preferred', label: 'Friends / preferred', minBp: 1000, maxBp: 1500, ownerApproval: false },
  { code: 'founding', label: 'Founding partner', minBp: 2000, maxBp: 3000, ownerApproval: true },
  { code: 'strategic', label: 'Strategic partnership (kontrak + risk review)', minBp: 0, maxBp: 5000, ownerApproval: true, requiresContract: true },
];

export const defaultPaymentTemplates = [
  { code: 'standard', label: 'Standar 40/30/30', ownerApproval: false, milestones: [
    { label: 'DP saat kontrak/kickoff', trigger: 'Kontrak ditandatangani dan DP terverifikasi', percentBp: 4000 },
    { label: 'Milestone UAT-ready', trigger: 'Build siap UAT', percentBp: 3000 },
    { label: 'Sebelum handover', trigger: 'Setelah acceptance, sebelum handover', percentBp: 3000 }] },
  { code: 'high_risk', label: 'Risiko tinggi 50/30/20', ownerApproval: false, milestones: [
    { label: 'DP saat kontrak/kickoff', trigger: 'Kontrak ditandatangani dan DP terverifikasi', percentBp: 5000 },
    { label: 'Milestone UAT-ready', trigger: 'Build siap UAT', percentBp: 3000 },
    { label: 'Sebelum handover', trigger: 'Setelah acceptance, sebelum handover', percentBp: 2000 }] },
  { code: 'light_dp', label: '30/40/30 (approval owner)', ownerApproval: true, milestones: [
    { label: 'DP saat kontrak/kickoff', trigger: 'Kontrak ditandatangani dan DP terverifikasi', percentBp: 3000 },
    { label: 'Milestone UAT-ready', trigger: 'Build siap UAT', percentBp: 4000 },
    { label: 'Sebelum handover', trigger: 'Setelah acceptance, sebelum handover', percentBp: 3000 }] },
];

export const defaultTerms = [
  'Harga belum final sampai quotation diterbitkan; harga mengikuti scope, estimasi effort, risiko dan biaya.',
  'Perubahan scope diproses sebagai change request terpisah, bukan diskon.',
  'Garansi bug 90 hari setelah acceptance untuk defect terhadap scope yang disepakati; tidak mencakup feature request atau perubahan pihak ketiga.',
  'Infrastruktur, domain, lisensi dan layanan pihak ketiga ditagihkan terpisah kecuali tercantum.',
  'DP tidak otomatis non-refundable; pembatalan dan refund mengikuti kontrak dan pekerjaan yang telah dilakukan.',
  'Kickoff dilakukan setelah kontrak dan DP terverifikasi. Serah terima source code mengikuti kontrak.',
].join('\n');

export async function seedProposedDrafts(t) {
  const [org] = await t.query(`INSERT INTO organizations (slug, name) VALUES ($1, 'Meraphi') ON CONFLICT (slug) DO UPDATE SET slug = EXCLUDED.slug RETURNING id`, [ORG_SLUG]);
  const orgId = org.id;
  await t.query(`INSERT INTO org_settings (org_id) VALUES ($1) ON CONFLICT DO NOTHING`, [orgId]);

  for (const [i, [code, name]] of seedRoles.entries())
    await t.query(`INSERT INTO roles_catalog (org_id, code, name, sort_order) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING`, [orgId, code, name, i]);

  const [card] = await t.query(
    `INSERT INTO rate_cards (org_id, version, name, status, notes) VALUES ($1, 1, 'Billing rate card — usulan awal', 'draft', $2) RETURNING id`,
    [orgId, 'Seed usulan dari blueprint v1.0. Belum disahkan; bukan benchmark industri terverifikasi.']);
  for (const [i, [code, , amount]] of seedRoles.entries())
    await t.query(`INSERT INTO rate_lines (rate_card_id, role_code, amount, sort_order) VALUES ($1,$2,$3,$4)`, [card.id, code, amount, i]);

  for (const [i, [code, category, unit, price, en, id]] of seedServices.entries()) {
    const [svc] = await t.query(`INSERT INTO services (org_id, code, slug, category, sort_order) VALUES ($1,$2,$2,$3,$4) RETURNING id`, [orgId, code, category, i * 10]);
    await t.query(
      `INSERT INTO service_versions (service_id, version, status, name_en, name_id, description_en, description_id, deliverables_en, deliverables_id, exclusions_en, exclusions_id, unit, starting_price)
       VALUES ($1, 1, 'draft', $2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [svc.id, en.name, id.name, en.desc, id.desc, JSON.stringify(en.deliverables), JSON.stringify(id.deliverables), JSON.stringify(en.exclusions), JSON.stringify(id.exclusions), unit, price]);
  }

  for (const [i, [code, name, price, minimum, scope, hours, targets]] of seedMaintenance.entries())
    await t.query(
      `INSERT INTO maintenance_plans (org_id, code, name, status, monthly_price, price_is_minimum, scope, included_hours_c, overage_rate, service_hours, response_targets, backup_frequency, rpo_rto, exclusions, sort_order)
       VALUES ($1,$2,$3,'draft',$4,$5,$6,$7,150000,'Senin–Jumat 09.00–17.00 WIB (usulan)',$8,'Sesuai kapasitas (belum ditetapkan)','Sesuai kemampuan infrastruktur (belum ditetapkan)',$9,$10)`,
      [orgId, code, name, price, minimum, scope, hours, JSON.stringify(targets),
        'Bukan layanan 24/7. Response target bukan jaminan waktu penyelesaian. Downtime pihak ketiga, infrastruktur dan lisensi di luar paket. Tidak ada jaminan keamanan absolut.', i]);

  await t.query(
    `INSERT INTO commercial_policies (org_id, version, status, target_margin_bp, minimum_margin_bp, discount_rules, payment_templates, warranty_days, enhancement_minimum_hours_c, terms_text, notes)
     VALUES ($1, 1, 'draft', 3000, 2000, $2, $3, 90, 100, $4, $5)`,
    [orgId, JSON.stringify(defaultDiscountRules), JSON.stringify(defaultPaymentTemplates), defaultTerms,
      'Seed usulan blueprint v1.0: margin target 30%, minimum 20%. Diskon tidak stack. Wajib disahkan owner sebelum dipakai untuk menerbitkan quotation.']);
}
