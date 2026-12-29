# MERAPHI — SEO & ORGANIC LEAD GENERATION MASTERPLAN

**Tanggal baseline audit:** 29 Desember 2026  
**Target produksi:** https://www.meraphi.online/  
**Pemilik produk:** Meraphi / Fahmi Bastari  
**Status:** Planning — belum diimplementasikan  
**Sasaran dokumen:** Instruksi eksekusi end-to-end untuk coding agent dan panduan operasional SEO setelah rilis.

---

## 0. Instruksi utama untuk agent

Kerjakan seluruh prioritas dalam dokumen ini secara bertahap, mulai dari audit repository sampai pengujian dan handoff. Tujuan akhirnya bukan sekadar memperoleh skor SEO tinggi, tetapi membangun sistem akuisisi calon klien organik yang relevan dan dapat diukur.

### Aturan kerja

1. Temukan repository Meraphi yang benar. Baca `AGENTS.md`, README, dokumentasi, struktur route, deployment, konfigurasi i18n, analytics, konten, dan test suite sebelum mengedit. Jangan mengasumsikan path lokal, branch, framework version atau cara deployment. Situs publik menunjukkan penggunaan Next.js, tetapi implementasi aktual tetap menjadi sumber kebenaran.
2. Periksa `git status`, baseline build, lint, typecheck, test dan deployment target. Jangan menghapus atau menimpa perubahan pengguna. Catat kegagalan baseline yang sudah ada.
3. **Pertahankan identitas visual Meraphi yang sekarang**: tipografi, layout, warna, interaksi, animasi, grid portofolio, dan gaya editorial. Jangan redesign homepage, mengganti logo, menambahkan section filler, tulisan berulang, atau membuat landing page SEO generik. Gunakan design system dan komponen yang sudah ada; buat komponen reusable hanya bila diperlukan.
4. Pertahankan EN dan ID, URL lama, fitur kontak/form, pricing, produk, portofolio, dan seluruh workflow produksi. Jangan mengubah harga, cakupan layanan, kepemilikan proyek, fakta bisnis, atau janji layanan tanpa keputusan pemilik.
5. Bahasa konten harus natural; jangan keyword stuffing, doorway pages, konten duplikat antar kota, artikel massal tanpa nilai, backlink berbayar manipulatif, testimonial fiktif, atau klaim hasil yang tidak dapat dibuktikan. Jangan menyisipkan keyword tersembunyi.
6. Pilih target dan struktur berdasarkan search intent, peluang bisnis, bukti riset dan kapasitas tim. Jangan menetapkan volume, ranking, traffic atau conversion rate fiktif. Contoh dalam dokumen ini adalah proposal yang perlu divalidasi.
7. Kerjakan dalam perubahan kecil yang dapat direview, dengan commit logis dan dokumentasi yang diperbarui setiap fase. Jangan push, deploy production, mengubah DNS, mengaktifkan automation berbiaya, mendaftar layanan, atau mempublikasikan konten baru secara live tanpa otorisasi yang berlaku pada repository/turn. Preview/staging dulu.
8. Jangan mengakses atau menyimpan kredensial dalam repository, log, dokumen maupun analytics. Jangan menghapus data. Gunakan akses least privilege dan konfigurasi melalui environment yang terdokumentasi.
9. Jangan berhenti pada blueprint. Implementasikan perubahan yang dapat dilakukan dengan akses yang tersedia; jika akses eksternal atau keputusan owner dibutuhkan, catat blocker, lanjutkan bagian independen, dan buat handoff langkah konkret. Jangan menandai tugas yang belum diverifikasi sebagai selesai.
10. Semua aktivitas berulang (konten, backlink, review hasil pencarian) harus memiliki SOP dan pemilik proses. Infrastruktur dapat selesai secara teknis, tetapi SEO management sendiri adalah pekerjaan berkelanjutan.

---

## 1. Baseline audit publik dan batasan data

Audit dilakukan terhadap homepage EN dan ID, layanan EN dan ID, harga ID, produk ID, sampel studi kasus Flamboys, robots.txt, sitemap, dan URL discovery. Periksa ulang source/repository dan produksi sebelum menerapkan rekomendasi; temuan dapat berubah.

| Komponen | Observasi awal | Tindakan |
|---|---|---|
| Domain | Versi non-www mengarah ke www; homepage tujuan berstatus 200 saat diperiksa | Pertahankan host canonical; verifikasi redirect dan tidak ada chain |
| Sitemap | 38 URL publik (19 EN, 19 ID) saat audit | Pertahankan cakupan yang benar dan masukkan URL baru yang indexable |
| Robots | Website publik diizinkan; /internal/ dan /api/ dibatasi; sitemap ditunjuk | Audit kebijakan tanpa membuka halaman privat |
| Canonical | Self-referencing canonical pada sampel | Pertahankan pada semua template dan varian |
| Hreflang | EN, ID, x-default tersedia pada sampel | Uji reciprocity dan canonical target; extend ke route baru |
| Metadata | Homepage dengan branding, halaman layanan/harga/produk memakai judul umum | Buat title/description unik sesuai intent dan bahasa |
| Heading | Homepage H1 MERAPHI; layanan H1 editorial lalu H3 sebelum H2 | Perbaiki semantic hierarchy dan deskripsi layanan tanpa mengubah desain visual |
| Structured data | Homepage Organization + WebSite; harga memiliki OfferCatalog | Validasi, jaga fakta dan perluas jika relevan |
| Konten layanan | Lima kelompok layanan pada satu route | Jadikan hub; kembangkan page per intent yang sudah divalidasi |
| Gambar | 14/18 gambar homepage memiliki alt kosong | Bedakan dekoratif dengan gambar informatif; tambahkan accessible name untuk link visual jika perlu |
| Portofolio | 11 studi kasus tersedia per bahasa; title beberapa sampel berfokus pada nama proyek | Optimalkan judul, konteks, kontribusi, dan relasi layanan |
| Resource center | Tidak ditemukan dalam sitemap/map yang diperiksa | Bangun resource center jika editorial siap |
| Visibilitas | DataForSEO: tidak ada record ranked keyword pada query Indonesia/id; 2 backlink dari 2 referring domain di snapshot | Data terbatas, bukan bukti tidak terindeks atau nol traffic; utamakan GSC |
| Kecepatan | Belum diukur | Lighthouse/PageSpeed + field data jika tersedia |
| Konversi | Belum diverifikasi | Audit analytics dan implementasikan tracking yang diperlukan |

**Referensi kondisi publik:**

- https://www.meraphi.online/
- https://www.meraphi.online/id/
- https://www.meraphi.online/services/
- https://www.meraphi.online/id/services/
- https://www.meraphi.online/id/pricing/
- https://www.meraphi.online/id/products/
- https://www.meraphi.online/id/work/flamboys/
- https://www.meraphi.online/robots.txt
- https://www.meraphi.online/sitemap.xml

Data pihak ketiga harus dicatat beserta tanggal, cakupan geografis/bahasa, dan limitasinya. Tidak boleh menjadi dasar klaim ranking atau traffic aktual tanpa verifikasi.

---

## 2. Tujuan bisnis, strategi, dan KPI

### 2.1 Sasaran bisnis

Prioritaskan lead yang memiliki kebutuhan nyata terhadap:

- Website perusahaan, company profile, katalog dan CMS.
- Aplikasi custom web/mobile serta tools internal.
- Digitalisasi atau otomasi alur kerja, integrasi API dan sistem bisnis.
- Solusi untuk industri yang sudah memiliki pengalaman/kasus nyata.
- Produk Phera POS lokal/source code, dipisahkan dari layanan pengembangan custom.

Hipotesis pasar: Indonesia nasional sebagai pasar utama versi ID; Lampung sebagai salah satu wilayah lokal yang layak diteliti. Versi EN tetap melayani audiens berbahasa Inggris; ekspansi luar negeri diputuskan berdasarkan strategi dan bukti, bukan sekadar terjemahan massal. Validasi dengan owner; jangan membatasi seluruh positioning brand hanya pada Lampung.

### 2.2 Ukuran keberhasilan

| KPI | Sumber | Pengukuran |
|---|---|---|
| Organic impressions, clicks, CTR, average position | GSC | Per halaman, query cluster, bahasa, periode |
| Indexing dan crawl issue | GSC + pemeriksaan teknis | URL penting, error, canonical terpilih |
| Organic sessions/landing page | Analytics yang disetujui | Per landing page dan source/medium |
| Klik kontak / mulai formulir | Analytics | Micro-conversion; bukan lead terkonfirmasi |
| Lead form terkirim berhasil | Event yang bersumber dari submission sukses | Conversion; deduplikasi |
| Lead berkualitas serta proposal/closing | CRM atau pencatatan owner | Outcome bisnis, tidak mencampur lead dengan klik |
| Referring domain relevan | GSC Links / tool backlink | Kualitas, relevansi, bukan jumlah saja |
| LCP, INP, CLS | CrUX/GSC jika tersedia; Lighthouse sebagai lab data | Baseline dan perubahan per template |

Jangan menjanjikan target ranking atau peningkatan traffic dalam jumlah tertentu. Ambil baseline saat akses data tersedia dan buat target realistis setelah periode observasi. Gunakan perbandingan 28 hari dengan konteks tanggal rilis/seasonality; jika data masih tipis, tandai eksploratif. Catat definisi metrik (average position bukan peringkat statis).

---

## 3. Roadmap dan dependensi

| Phase | Prioritas | Paket pekerjaan | Output utama |
|---|---|---|---|
| 0 | P0 | Discovery, baseline, GSC/indexing | Audit repo & laporan baseline |
| 1 | P0 | Keyword research, intent, mapping | Keyword map + architecture decision |
| 2 | P1 | Technical SEO, metadata, semantic, image | SEO foundation yang teruji |
| 3 | P1 | Service landing pages + local strategy | Halaman komersial terhubung |
| 4 | P1 | Tracking dan lead measurement | Events, verifikasi dan SOP |
| 5 | P2 | Portofolio, produk, industry solutions | Case studies dan pages bernilai |
| 6 | P2 | Off-page, local presence dan backlink | SOP dan aktivitas yang sah |
| 7 | P3 | Insights/content system & editorial | Konten awal + kalender berkelanjutan |
| 8 | All | QA, rollout, monitoring, handoff | Laporan kelulusan, checklist dan SOP |

Tracking dan performance baseline dapat berjalan paralel dengan phase 1–3. Jangan aktivasi tracking baru di produksi sebelum konfigurasi dan consent yang diperlukan disetujui. Jangan membuat banyak route sebelum keyword map disetujui atau asumsi yang digunakan dicatat jelas.

---

## PHASE 0 — Discovery, baseline dan Google Search Console (P0)

### 0.1 Repository audit

- [ ] Inventaris framework, routing, locale (default EN, ID di /id/ berdasarkan audit live), layout, data source, SEO helper, existing analytics, deployment/runtime, CMS jika ada.
- [ ] Daftar semua route publik, redirect, status code, metadata, canonical, hreflang, robots, sitemap, JSON-LD, H1/H2/H3, link navigasi, dan page template.
- [ ] Identifikasi route internal, API, preview, draft, query parameter, error page; pastikan tidak berpotensi bocor atau terindeks secara tidak sengaja.
- [ ] Catat baseline build, lint, typecheck, tests, accessibility, fungsi kontak/harga/produk, serta screenshot desktop dan mobile EN/ID untuk regresi desain.
- [ ] Catat ukuran transfer dan baseline Lighthouse mobile/desktop untuk homepage, layanan, harga, produk, studi kasus, kontak. Simpan hasil dan kondisi pengukuran. Pisahkan lab dari field data.
- [ ] Inventaris domain canonical dan versi http/https, www/non-www, trailing slash, URL parameter. Verifikasi redirect aktual di preview/live bila aman; jangan mengubah DNS tanpa izin.

### 0.2 GSC dan indexing

- [ ] Periksa apakah Google Search Console sudah terverifikasi; jika ada akses yang sah, prioritaskan Domain Property agar subdomain/protokol tercakup. Jangan buat property ganda tanpa alasan.
- [ ] Jika belum terverifikasi dan akses DNS/akun tidak tersedia, siapkan langkah manual pemilik (TXT verification bila diperlukan). Jangan meminta password atau memasukkan token rahasia dalam doc.
- [ ] Cek sitemap yang sudah dikirim. Submit sitemap produksi bila memiliki izin dan akses; jika tidak, buat langkah manual. Jangan submit staging.
- [ ] Periksa Page indexing, Sitemaps, Manual actions, Security issues, Core Web Vitals, Links, dan Performance. Tidak ada akses = belum terverifikasi.
- [ ] Sample URL Inspection untuk homepage EN/ID, layanan, harga, produk dan studi kasus; bandingkan canonical deklarasi vs yang dipilih Google; tandai alasan exclusion yang memang disengaja.
- [ ] Export baseline query/page bila tersedia (mis. 28/90 hari). Bedakan data kosong, property baru, dan data belum dapat diakses.
- [ ] Siapkan daftar halaman prioritas untuk inspeksi ulang setelah launch. Hindari request indexing massal; discovery utama lewat sitemap dan internal links.

**Acceptance:** baseline tercatat, route dan risiko terpetakan, GSC terverifikasi atau langkah owner jelas, status indeks tidak diklaim tanpa bukti.

---

## PHASE 1 — Keyword research, keyword mapping dan SEO architecture (P0)

### 1.1 Riset

- [ ] Konfirmasi layanan yang benar-benar dijual, profil klien ideal, wilayah, bahasa, nilai proyek, kapasitas delivery, conversion action.
- [ ] Gunakan data GSC existing dan sumber riset yang tersedia/diizinkan (Keyword Planner, Trends, DataForSEO, Semrush, Ahrefs, atau pemeriksaan SERP manual). Catat source, tanggal, lokasi/bahasa, dan definisi metrik.
- [ ] Kelompokkan query berdasarkan intent: transactional/commercial, informational, navigational, local.
- [ ] Review kompetitor organik untuk cluster utama: tipe page yang muncul, penawaran, bukti, kelengkapan konten, format dan peluang diferensiasi. Jangan menyalin desain atau isi kompetitor.
- [ ] Tentukan prioritas melalui relevansi bisnis, intent, bukti demand, kompetisi, aset/keahlian yang tersedia, effort dan peluang konversi. Jika volume tidak tersedia, isi N/A dan beri confidence; jangan mengarang angka.
- [ ] Untuk EN, riset keyword berbahasa Inggris secara independen; jangan mengasumsikan padanan literal ID memiliki intent/volume identik.

### 1.2 Kandidat awal (belum tervalidasi)

| Cluster | Contoh primary query | Supporting query / intent | Kandidat target |
|---|---|---|---|
| Brand | Meraphi / Meraphi software studio | Brand discovery | Homepage existing |
| Website | jasa pembuatan website | jasa website perusahaan, company profile, website UMKM | /id/services/pembuatan-website/ |
| Custom app | jasa pembuatan aplikasi custom | web app, sistem informasi, aplikasi internal | /id/services/pembuatan-aplikasi-custom/ |
| Business systems | jasa digitalisasi bisnis | otomasi proses, sistem operasional, pengganti Excel manual | /id/services/digitalisasi-bisnis/ |
| API | jasa integrasi API | integrasi sistem, integrasi aplikasi | /id/services/integrasi-api/ |
| Mobile | jasa pembuatan aplikasi mobile | Android, iOS | /id/services/pembuatan-aplikasi-mobile/ |
| Local | jasa pembuatan website Lampung / software house Bandar Lampung | local service | halaman website/hub atau page lokal jika intent dan fakta mendukung |
| Pricing | harga pembuatan website | biaya aplikasi custom, harga company profile | /id/pricing/ + penjelasan terkait di landing pages |
| Sports club | aplikasi manajemen klub olahraga | jadwal, anggota, administrasi klub | /id/solutions/klub-olahraga/ jika bukti dan penawaran siap |
| F&B | sistem manajemen coffee shop | inventori, roasting, kasir | /id/solutions/coffee-shop/ jika scope berbeda dari Phera |
| Logistics | website perusahaan logistik | digitalisasi operasional logistik | /id/solutions/logistik/ jika penawaran mampu |
| Travel | aplikasi manajemen travel | booking, administrasi perjalanan | /id/solutions/travel/ jika penawaran mampu |
| POS product | aplikasi kasir offline Windows | source code aplikasi kasir, POS lokal | /id/products/phera-pos/ |

### 1.3 Keyword mapping

Buat dokumen/tabel `docs/seo/KEYWORD_MAP.md` dengan kolom:

- ID cluster, locale, target market, primary query, supporting queries, intent.
- Search volume, difficulty, SERP evidence, sumber/tanggal (jika ada).
- Target URL canonical, action (reuse/expand/create/merge/defer), page type.
- Unique value, related proof/case study, CTA, priority, owner, status/validation.
- Overlap risk, notes, alasan jika target ditunda.

Satu intent utama memiliki satu target canonical ideal; satu halaman boleh menargetkan banyak variasi yang serupa. Audit overlap dengan existing /services/, /pricing/, /work/ dan /products/; jangan membuat halaman berbeda hanya karena ejaan, lokasi tanpa diferensiasi, atau variasi sinonim.

### 1.4 Information architecture usulan

```text
/                          EN homepage (existing)
/id/                       ID homepage (existing)
/{locale}/services/        existing hub
  pembuatan-website/
  pembuatan-aplikasi-custom/
  digitalisasi-bisnis/
  integrasi-api/
  pembuatan-aplikasi-mobile/
/{locale}/solutions/       hub hanya jika ada cukup halaman bernilai
  klub-olahraga/
  coffee-shop/
  logistik/
  travel/
/{locale}/products/        existing hub
  phera-pos/
/{locale}/work/            existing hub + case studies
/{locale}/pricing/         existing
/{locale}/insights/        resource center
/{locale}/contact/         existing
```

Notasi di atas konseptual: gunakan struktur route dan slug alami tiap bahasa (default EN tanpa prefiks /en/ jika sesuai repository); jangan migrasi URL existing untuk sekadar menyesuaikan contoh.

**Acceptance:** mapping terdokumentasi dan berbasis data atau confidence yang transparan; tidak ada cluster yang duplikatif tanpa alasan. Page yang belum layak disimpan sebagai backlog/draft, bukan dipublish. Pastikan minimal keputusan produksi untuk tiap cluster prioritas jelas.

---

## PHASE 2 — Technical & on-page SEO (P1)

### 2.1 SEO metadata dan semantic structure

- [ ] Audit helper metadata per locale/template; ganti judul generik dengan title yang spesifik, alami, unik, sesuai konten. Prioritaskan homepage, services, pricing, products, work dan case studies.
- [ ] Tulis description unik dengan layanan dan nilai bisnis sesuai halaman. Jangan hardcode panjang mutlak atau menganggap Google pasti memakai description.
- [ ] Pertahankan pengenalan brand dari UI. Jika H1 hanya nama Meraphi, evaluasi H1/heading utama yang deskriptif melalui komponen existing tanpa hidden keyword atau mengubah desain. H1 tunggal yang jelas secara praktis, struktur H2/H3 masuk akal.
- [ ] Pastikan konten penting dan link dapat dibaca crawler dari HTML server/static render, tidak hanya setelah interaksi JS. Uji runtime dan hasil HTML produksi/staging.
- [ ] Gunakan link internal dengan href dan anchor text deskriptif pada kartu/CTA. Untuk kartu ikon/tumbnail-only, verifikasi accessible name selain alt. Jangan menambah teks yang tidak perlu terlihat di UI.
- [ ] Tambahkan OG title, description, image yang valid, Twitter metadata dan locale di template. Gunakan absolute canonical di production; jangan point ke localhost/staging.
- [ ] Pertahankan structured data yang akurat: Organization, WebSite, OfferCatalog; evaluasi Service, BreadcrumbList, WebPage/Article atau SoftwareApplication apabila sesuai fakta dan konten visible. Jangan menambahkan rating/testimoni/author/price palsu atau markup hanya untuk mengincar rich result. Validasi schema dan kelayakan Google secara terpisah.
- [ ] Jaga halaman pricing dan data canonical pricing sebagai sumber harga. Konten dapat menautkan ke pricing atau membaca data sumber yang sama supaya tidak drift. Harga mulai yang terlihat saat audit (landing page Rp2,5 juta, company profile Rp5 juta, aplikasi web custom Rp20 juta, SEO dasar/GBP Rp1,5 juta) wajib dicek lagi; jangan ubah tanpa izin.

### 2.2 Contoh draft metadata (validasi terhadap keyword map)

| Page | Saat audit | Draft rekomendasi |
|---|---|---|
| /id/ | Website, produk & sistem bisnis — Meraphi | Jasa Pembuatan Website, Aplikasi & Sistem Bisnis \| Meraphi |
| /id/services/ | Layanan — Meraphi | Jasa Pembuatan Website & Aplikasi Custom \| Meraphi |
| /id/pricing/ | Harga — Meraphi | Harga Pembuatan Website, Aplikasi & Sistem Bisnis \| Meraphi |
| /id/products/ | Produk — Meraphi | Produk Digital & Aplikasi Kasir Offline \| Meraphi |
| /id/work/flamboys/ | Flamboys / Karya pilihan — Meraphi | Flamboys — Sistem Manajemen Roasting & Inventori Kopi \| Meraphi |

**Draft description ID homepage:** “Jasa pengembangan website perusahaan, aplikasi custom, dan sistem digital mengikuti kebutuhan operasional bisnis. Diskusikan proyek Anda bersama Meraphi.” Sesuaikan copy dengan gaya brand, kata sapaan, market, dan fakta.

### 2.3 Crawl, index, canonical dan i18n

- [ ] Terapkan self-canonical URL valid pada page indexable; query parameter tracking/form tidak menciptakan target canonical yang salah.
- [ ] Uji www/non-www, http/https, trailing slash, alias route, query parameter, status code, chain/loop dan soft 404. Redirect permanen hanya untuk URL yang benar-benar dipindah; target relevan, bukan semua 404 ke homepage.
- [ ] Pastikan robots.txt valid dan sitemap hanya memuat URL canonical, publik, berstatus 200, indexable. Jangan pakai robots.txt sebagai kontrol akses atau pengganti noindex. Audit apakah URL privacy memang perlu dimasukkan; jangan menghapus tanpa alasan.
- [ ] Private/admin/internal/API harus tetap dilindungi autentikasi/otorisasi. Jangan membuka crawl endpoint privat demi SEO. Pastikan preview/draft/staging tidak terindeks (akses terbatas dan/atau noindex sesuai kebutuhan).
- [ ] Hreflang tepat untuk EN/ID, reciprocal, self-referencing, x-default sesuai existing strategy; alternate hanya jika pasangan konten benar-benar tersedia. Jangan menunjuk halaman tidak setara atau belum terbit.
- [ ] Pertahankan lang attribute, locale switch dengan link aktual, dan akses versi bahasa tanpa redirect otomatis yang menghalangi crawler/pengguna.
- [ ] Gunakan mekanisme sitemap yang cocok dengan repo (generate saat build atau dinamis sesuai kebutuhan), update lastmod hanya untuk perubahan konten material jika dipakai.
- [ ] Audit og:url, breadcrumb, canonical dan hreflang memakai sumber route yang konsisten.

### 2.4 Image, speed & accessibility

- [ ] Bedakan gambar dekoratif (alt kosong tepat) dengan gambar informatif (deskripsi spesifik, terutama screenshot produk/portofolio); pastikan link berbasis gambar punya label accessible.
- [ ] Periksa srcset/sizes yang tepat, width/height, responsive asset, format modern, loading lazy untuk below-fold, preload/fetchpriority hanya untuk kandidat LCP yang benar. Jangan preload semua gambar atau menurunkan kualitas visual tanpa pembandingan.
- [ ] Audit animation, font preload, ukuran JS/CSS, hydration, scrolling, layout shift, bundle, third-party script, cache CDN. Pertahankan karakter motion; optimalkan delivery, dukung prefers-reduced-motion.
- [ ] Ukur ulang Lighthouse mobile/desktop dengan metode yang konsisten, minimal beberapa run untuk membatasi noise; gunakan median, catat tanggal dan kondisi. Jalankan checks terhadap LCP, INP bila field tersedia, CLS. Jika tidak ada CrUX/GSC field data, catat N/A, jangan menyamakan TBT/hasil lab dengan INP aktual.
- [ ] Target kualitas apabila field data tersedia: LCP <=2,5 s, INP <=200 ms, CLS <=0,1 pada persentil 75; jika belum dapat dicapai, jelaskan tradeoff dan bottleneck, jangan klaim lulus. Untuk lab, laporkan delta aktual dan regresi.

**Acceptance:** tidak ada error metadata/route utama, canonical dan hreflang sesuai, sitemap dan robots valid, halaman baru/yang berubah unik, schema yang dipakai valid, hasil HTML bisa ditemukan, desain/fungsi tidak regresi, performance baseline dan after terukur. Tidak ada private page/secret terekspos.

---

## PHASE 3 — Service landing pages dan local SEO architecture (P1)

### 3.1 Implementasi

- [ ] Pertahankan /services/ sebagai hub yang menjelaskan layanan dan menautkan page detail dengan anchor deskriptif. Ubah link kartu homepage dari semuanya ke hub menjadi link relevan jika page detail sudah siap.
- [ ] Bangun landing page reusable sesuai gaya Meraphi (editorial, tipografi dan project visuals existing), bukan kumpulan kartu generik. Gunakan aset yang dimiliki/diizinkan; jangan menyalin website kompetitor.
- [ ] MVP page setelah riset: website, aplikasi custom, digitalisasi bisnis; integrasi API dan mobile sebagai page terpisah hanya jika intent dan scope layak. Implementasikan pasangan EN/ID yang berkualitas serta hreflang bila kedua versi tersedia.
- [ ] Setiap page harus menjawab pertanyaan calon klien:
  - Untuk siapa layanan ini dan masalah apa yang diselesaikan.
  - Lingkup deliverable yang benar-benar ditawarkan, termasuk batasan.
  - Alur kerja, estimasi atau faktor biaya (tanpa menjanjikan angka/timeline yang belum disetujui).
  - Bukti berupa studi kasus relevan, dengan role/atribusi yang jujur.
  - FAQ nyata yang lahir dari pencarian/pertanyaan pelanggan.
  - CTA konsultasi/contact dengan konteks layanan, mempertahankan fungsi form dan prefill yang ada.
- [ ] Link ke pricing, related work, solusi industri, dan contact; pastikan tidak orphan dan navigasinya wajar. Hub dan detail menyasar intent berbeda.
- [ ] Buat strategi page lokal Lampung berbasis data. Prioritaskan optimasi halaman yang sudah relevan dahulu. Page lokal khusus hanya jika ada nilai unik (target area nyata, proses layanan, bukti lokal yang berizin, pertanyaan pelanggan lokal). Jangan membuat ratusan page kota seragam.
- [ ] Klaim alamat kantor, local presence, cakupan, respon, layanan onsite/remote hanya sesuai kenyataan dan persetujuan owner.

### 3.2 Content brief awal

| Landing page | Masalah pengguna | Bukti kandidat | CTA |
|---|---|---|---|
| Website perusahaan | Butuh profil usaha yang kredibel, katalog, inquiry | 2Watuju, konsep Sinar Sakti Sampoerna (label konsep) | Diskusikan website |
| Aplikasi custom | Proses manual/Excel, role/data, laporan | Flamboys, SiCater (scope dan role aktual) | Ceritakan workflow |
| Digitalisasi bisnis | Pencatatan tersebar, koordinasi, kebutuhan otomasi | Flamboys, SiCater | Konsultasi proses |
| Integrasi API | Data tidak sinkron, sistem terpisah | Hanya studi kasus yang boleh dipublikasikan | Diskusikan integrasi |
| Mobile | Kebutuhan operasional lapangan/aplikasi mobile | Flamboys, Magic Pin jika relevan dan izin jelas | Diskusikan aplikasi |

**Acceptance:** page yang siap terbit punya konten yang berbeda dan substansial, metadata unik, canonical, hreflang bila punya alternate, internal links, CTA berhasil, tampilan desktop/mobile sesuai desain. Semua klaim/price/atribusi diverifikasi. Tidak ada landing page tipis atau placeholder di sitemap produksi.

---

## PHASE 4 — Analytics, conversion tracking dan lead funnel (P1)

### 4.1 Baseline dan konfigurasi

- [ ] Audit analytics yang sudah ada (mis. GA4, Cloudflare Web Analytics atau lainnya), consent flow, tag yang terpasang, tujuan tracking, dan aturan privasi yang berlaku. Jangan memasang duplikat tracker atau mencatat dua pageview per navigasi client-side.
- [ ] Gunakan fasilitas existing jika dapat memenuhi kebutuhan; jika tidak, usulkan platform dan konfigurasi minimal sebelum mengaktifkan. Konfirmasi ID properti serta akses owner, jangan gunakan dummy ID production.
- [ ] Pastikan tracking bersifat proporsional, sesuai consent/opt-out dan kebijakan privasi yang berlaku. Jangan mengirim nama, email, nomor telepon, isi formulir, atau data pribadi dalam event, URL, maupun log analytics. Audit URL query yang dapat mengandung data.
- [ ] Setup event pada jalur nyata, bukan sekadar semua klik. Dokumentasikan definisi dan kondisi trigger.
- [ ] Hubungkan GSC dengan analytics bila platform mendukung dan owner mengizinkan (opsional). Siapkan laporan per landing page, locale, source/medium.

### 4.2 Event contract usulan (sesuaikan dengan tracker)

| Event | Trigger | Jenis |
|---|---|---|
| service_view | Layanan detail benar-benar dibuka | Engagement |
| pricing_view | Halaman pricing dibuka | Engagement |
| contact_cta_click | CTA kontak diklik | Micro-conversion |
| contact_form_start | Interaksi valid pertama pada form | Micro-conversion |
| contact_form_submit | Backend/handler memberi bukti sukses; bukan klik tombol | Lead conversion |
| whatsapp_click | Klik outbound WhatsApp jika fitur/kontak resmi tersedia | Micro-conversion |
| email_click | Klik mailto yang aktual | Micro-conversion |
| product_outbound_click | Pengunjung menuju halaman pembelian Phera | Micro-conversion |

Parameter minimal yang tidak sensitif: service_id, page_path aman (tanpa query sensitif), locale, cta_location, category, dan konteks yang perlu. Attribution mengikuti kemampuan tracker; simpan UTM hanya jika sesuai kebijakan dan kebutuhan. Jangan pakai event submission palsu atau menganggap outbound click sebagai pembelian.

- [ ] Verifikasi event di debug/test dengan consent yang sesuai, sukses/gagal form, duplicate submit, client-side navigation, reload, disabled tracking, mobile.
- [ ] Pastikan form tetap berfungsi jika analytics gagal atau diblokir.
- [ ] Buat SOP mencatat qualified lead dan closing secara terpisah di sistem owner/CRM jika tersedia. Jangan menambah CRM besar di scope tanpa kebutuhan nyata.

**Acceptance:** event matrix teruji tanpa PII, sukses form hanya dihitung saat benar-benar sukses, kegagalan tidak dihitung, tidak ada double counting yang diketahui, laporan bisa dipakai owner atau setup manual jelas. Jika akses analytics belum tersedia, ship wiring aman nonaktif dan status "menunggu konfigurasi", bukan lulus penuh.

---

## PHASE 5 — Portofolio, produk, dan industry pages (P2)

### 5.1 Case study optimization

- [ ] Inventaris semua studi kasus existing EN/ID; audit title, description, headings, context, role, contribution, screenshots, dan related service.
- [ ] Ubah metadata naratif agar mencerminkan masalah dan jenis solusi, bukan hanya nama proyek; pertahankan URL existing.
- [ ] Jika data tersedia, tambah konteks masalah, pendekatan, fitur, cakupan, dampak yang faktual dan aman dipublikasikan. Tidak boleh membuat angka/capaian/klien fiktif. Jika metrik tidak boleh dibuka, gunakan deskripsi kualitatif yang faktual.
- [ ] Pertahankan label proyek konsep, eksperimen, kontribusi tim dan pengalaman klien dengan atribusi yang akurat; tidak semua karya berarti kontrak Meraphi.
- [ ] Tambahkan related service dan CTA kontekstual. Verifikasi case study tidak bersaing langsung dengan landing page transaksi.
- [ ] Review izin publikasi, NDA, screenshot, metadata gambar dan data sensitif sebelum menampilkan detail.

### 5.2 Dedicated product page

- [ ] Jadikan /products/ sebagai hub; buat landing page detail Phera jika mapping menunjukkan intent berbeda dari case study /work/phera/. Pertahankan tujuan masing-masing (produk = evaluasi/pembelian; case study = konteks pengerjaan).
- [ ] Jelaskan dengan akurat sistem kasir lokal, Windows x64, akses LAN, source code/panduan, syarat host, pembayaran yang dicatat manual, batas dukungan dan biaya yang ada.
- [ ] Gunakan informasi harga/produk yang saat ini berlaku pada sumber resmi; audit link ke situs produk eksternal, jangan mengganti flow pembelian tanpa persetujuan.
- [ ] Hindari klaim SaaS, sinkronisasi cloud, QRIS otomatis, lifetime update, atau fitur yang belum ada.
- [ ] Jika page eksternal dan internal overlap besar, tentukan page tujuan utama berdasarkan strategi produk; hindari duplicate copy atau cross-domain canonical yang keliru.

### 5.3 Industry solutions

Buat page dengan workflow, masalah, target buyer dan solusi **khusus industri**, bukan copy layanan yang berganti kata. Kandidat:

- Klub olahraga: membership, jadwal, administrasi, operasional. SPORTA bisa menjadi bukti pengalaman jika pemilik mengizinkan publikasi; jangan mengekspos kontrak, data klien, merek atau detail yang rahasia. Jangan mengklaim fitur live/availability jika belum rilis.
- Coffee shop/roastery: log roasting, inventori, operasional dan POS; bedakan solusi custom dan produk Phera.
- Logistik: company profile, katalog layanan, inquiry, opsi digitalisasi sesuai kemampuan yang nyata; label konsep Sinar Sakti Sampoerna secara tepat.
- Travel/hospitality: booking, pengelolaan pelanggan dan administrasi hanya sesuai layanan yang sanggup diberikan. Jika belum ada proof atau demand, buat brief dan tunda publikasi daripada menulis klaim fiktif.

- [ ] Prioritaskan 1–2 vertical terbaik setelah mapping, lalu perluas berdasarkan hasil. Implementasikan page kandidat yang layak; sisanya tetap backlog dengan alasan/criteria unlock.
- [ ] Hubungkan industry page ke layanan, case study relevan, harga (jika tepat) dan contact; gunakan template yang mendukung konten unik per vertical.
- [ ] Review owner terhadap konten dan fakta, termasuk EN/ID.

**Acceptance:** portofolio existing sudah direview, produk dan industry page yang layak siap dengan informasi benar/izin jelas dan tidak overlap. Kandidat yang belum layak memiliki backlog eksplisit.

---

## PHASE 6 — Off-page, Google Business Profile dan authority (P2)

Ini gabungan operational work dan technical support, bukan semuanya dapat dilakukan dengan commit kode.

- [ ] Review backlink baseline dari GSC dan tool pihak ketiga. Nilai relevance, kualitas dan keaslian; jangan menggunakan satu skor spam pihak ketiga sebagai alasan otomatis disavow. Tidak perlu beli backlink atau deposit apa pun.
- [ ] Audit status Google Business Profile Meraphi jika akses tersedia. Verifikasi eligibility, model bisnis, lokasi/service area yang benar dan kebijakan Google; jika bisnis tidak memenuhi syarat, jangan membuat listing palsu/virtual address. Jangan biarkan alamat rumah pribadi terekspos tanpa persetujuan.
- [ ] Bila eligible, susun checklist klaim/verification, nama resmi, kategori relevan, website, kontak, jam layanan, deskripsi, foto nyata dan area layanan yang benar. Lakukan perubahan listing hanya dengan persetujuan dan akses sah.
- [ ] Audit konsistensi informasi bisnis di website, social profile dan direktori yang relevan. Pertahankan informasi resmi.
- [ ] Buat daftar peluang backlink yang relevan: profile kolaborator, client/vendor partner, direktori bisnis yang wajar, komunitas developer, organisasi industri, publikasi studi kasus yang diperbolehkan.
- [ ] Siapkan aturan outreach yang personal dan jujur, tracking status, alasan relevansi dan proposed target URL; jangan meminta backlink secara spam, menawarkan tukar link massal, menyamar, atau menghubungi pihak eksternal otomatis tanpa instruksi owner.
- [ ] Siapkan SOP meminta ulasan dari pelanggan nyata tanpa insentif manipulatif maupun filtering ulasan negatif.
- [ ] Gunakan pengalaman proyek Meraphi sebagai materi publikasi dengan izin. Tidak perlu membuat listing atau akun semu.

**Output:** `docs/seo/OFFPAGE_PLAYBOOK.md` dan daftar prospek yang bersumber/diteliti atau template worksheet jika belum ada izin riset/outreach.

**Acceptance:** peluang relevan terdokumentasi, GBP diverifikasi atau langkah/eligibility blocker jelas, tidak ada tindakan eksternal tanpa izin, SOP tracking dan kualitas tersedia. Jumlah backlink atau kenaikan ranking bukan syarat kelulusan kode.

---

## PHASE 7 — Insights & editorial system (P3)

### 7.1 Infrastruktur

- [ ] Evaluasi content model existing. Untuk situs kecil, pilih pendekatan paling sederhana yang sesuai repo (data file/MDX/static content atau CMS existing). Jangan memasang CMS/database baru tanpa alasan teknis dan kebutuhan editorial yang jelas.
- [ ] Buat route /insights/ (dan versi locale yang tepat), article detail, breadcrumb, status draft/publish, author/reviewer, tanggal publikasi/updated yang nyata, metadata canonical, hreflang bila ada padanan, Article schema bila relevan, related service, dan CTA.
- [ ] Sitemap hanya untuk artikel published & indexable; jangan list draft/empty index, category/filter yang tipis, atau alternate belum tersedia.
- [ ] Perhatikan aksesibilitas, heading, code snippets/tabel, mobile readability, dan image optimization. Pertahankan gaya desain Meraphi.
- [ ] Buat template editorial dan workflow draft -> review fakta -> review SEO -> approved -> publish -> update. Catat sumber, izin aset dan pengalaman nyata.
- [ ] Implementasikan konten awal yang bernilai setelah review; jangan menunda halaman komersial karena terlalu fokus membuat blog.

### 7.2 Kalender editorial awal (hipotesis, sesuaikan riset)

| Urutan | Topik | Intent | Hub yang dituju |
|---|---|---|---|
| 1 | Berapa biaya pembuatan website perusahaan? | Commercial/informational | Website + pricing |
| 2 | Kapan operasional bisnis perlu beralih dari Excel ke aplikasi custom? | Problem-aware | Digitalisasi + aplikasi |
| 3 | Website company profile vs landing page: apa bedanya? | Evaluasi | Website |
| 4 | Apa saja tahapan pengembangan aplikasi bisnis? | Evaluasi | Aplikasi custom |
| 5 | Cara menentukan kebutuhan aplikasi manajemen klub olahraga | Vertical commercial | Klub olahraga (jika approved) |
| 6 | POS offline vs online untuk kedai: kebutuhan dan trade-off | Evaluasi produk | Phera |

Terbitkan sesuai kapasitas review; misalnya mulai dari dua artikel mendalam yang benar-benar berguna, bukan komitmen frekuensi yang tidak realistis. Pastikan setiap artikel unique, menjelaskan trade-off dan fakta, memiliki sumber jika diperlukan, dan mengaitkan layanan secara natural.

### 7.3 SOP editorial

- [ ] Content brief per artikel: target audience, query/intent, outline, primary/secondary keyword, sumber, bukti pengalaman, visual berizin, link internal, CTA, slug, locale, reviewer.
- [ ] Review terhadap cannibalization, accuracy, style, accessibility dan manfaat pengguna.
- [ ] Publikasi hanya setelah approval yang berlaku; periksa indexing, impresi dan engagement setelah publish.
- [ ] Refresh berdasarkan query yang muncul, outdated facts, CTR, engagement dan lead; jangan membuat artikel baru jika memperbaiki halaman existing lebih cocok.

**Acceptance:** sistem konten siap dipakai, editorial template dan kalender tersedia; artikel awal yang diizinkan lolos review dan validasi. Yang belum disetujui tetap draft.

---

## PHASE 8 — Quality assurance, rollout dan maintenance

### 8.1 Automated checks dan regression

Gunakan tooling existing bila tersedia. Tambahkan script/test SEO yang berjalan pada hasil build atau preview HTTP, bukan hanya unit test yang membaca konfigurasi. Pisahkan test eksternal yang flaky dari gate deterministik.

- [ ] Build, lint, typecheck, unit/integration test existing dan baru.
- [ ] Crawler terhadap URL sitemap production-like: status 200, canonical sendiri atau alasan eksplisit, noindex yang disengaja, title/deskripsi tidak kosong dan unik per locale, heading utama, lang attribute.
- [ ] Hreflang reciprocal dan target URL valid; tidak ada alternate ke draft/404/redirect chain.
- [ ] Sitemap XML valid, tanpa URL staging/dev/privat/query tracking; robots benar.
- [ ] Internal link valid, anchor/link accessibility, pages indexable tidak orphan, screenshot/gallery dan external links dicek sesuai prioritas.
- [ ] JSON-LD valid parse dan struktur; review sesuai konten visible. Gunakan validator yang sesuai.
- [ ] Redirect/404 behavior, query parameter untuk pricing->contact, language switch, navigation, form validation/success/failure, CTA produk.
- [ ] Test analytics event sesuai Phase 4 tanpa PII dan double count; consent/opt-out (jika berlaku).
- [ ] Screenshot mobile/desktop EN/ID: hero, work gallery, layanan, harga, produk, kontak dan semua template baru. Bandingkan baseline visual; tidak ada clipping/overlap, scroll rusak, warna/typographic drift atau perubahan tanpa izin.
- [ ] Audit accessibility utama: keyboard focus, heading, accessible names, contrast dan reduced motion; optimasi SEO tidak boleh merusak fungsi.
- [ ] Lighthouse run sebelum/sesudah untuk template yang berubah; catat kondisi dan delta, investigasi regresi yang material. Tidak memakai score tunggal sebagai bukti ranking.
- [ ] Crawl staging diizinkan hanya untuk pengujian internal; pastikan staging tetap tidak indexable secara publik.

### 8.2 Rollout plan

1. Simpan daftar perubahan, URL additions/redirects, konfigurasi env, rollback procedure dan QA evidence sebelum deploy.
2. Jalankan preview/staging dan review owner untuk desain, fakta, bahasa, harga, legal/privasi dan CTA.
3. Production deployment mengikuti otorisasi/release process repository. Jangan mengubah production jika approval belum ada.
4. Setelah deploy yang disetujui, smoke test production (termasuk canonical, sitemap, hreflang, robots, security access, form, analytics).
5. Submit/refresh sitemap pada GSC bila diperlukan dan memiliki izin. Inspeksi URL komersial prioritas dan dokumentasikan hasil.
6. Catat tanggal deploy, baseline sebelum release dan isu yang ditemukan. Jika terjadi broken CTA, index directives salah, masalah keamanan, redirect loop atau regresi kritis, hentikan rollout/rollback sesuai prosedur dan perbaiki.
7. Jika belum diberi akses produksi, hasilkan release checklist yang dapat owner jalankan sendiri, termasuk langkah rollback.

### 8.3 SOP maintenance

| Frekuensi | Pekerjaan |
|---|---|
| Mingguan | GSC indexing anomaly, query/landing page, lead/CTA, broken link kritis, cek feedback pelanggan |
| Bulanan | Perbandingan 28 hari, prioritas query/CTR, performance, konten refresh, backlink relevansi, kompetitor dan qualified leads |
| Tiap perubahan konten/route | QA metadata/canonical/hreflang/link/sitemap, fungsi kontak, schema jika relevan |
| Tiap kuartal | Review cluster, page overlap, strategi industri, produk, konversi, dan peluang lokal/internasional |

Prioritaskan tindakan berdasarkan bukti: halaman impressions tinggi CTR rendah → review intent/title; halaman klik tinggi lead rendah → evaluasi pesan, bukti/CTA, funnel; halaman tidak terindeks → periksa alasan GSC/status/canonical; traffic rendah → evaluasi demand, relevansi, kompetisi dan authority. Jangan mengubah seluruh website setiap kali posisi naik/turun.

---

## 4. Struktur dokumentasi deliverables

Gunakan `docs/seo/` jika repository tidak memiliki lokasi dokumentasi SEO existing; sesuaikan tanpa menduplikasi sumber kebenaran.

| File | Isi wajib |
|---|---|
| `SEO_MASTERPLAN.md` | Salinan plan aktual dengan penyesuaian yang disetujui |
| `BASELINE_AUDIT.md` | Route inventory, bukti source, status, metrik, screenshot/referensi dan batasan |
| `KEYWORD_MAP.md` | Query cluster, data, intent, URL, locale, priority, overlap |
| `ARCHITECTURE.md` | Route tree, canonical/hreflang, linking, draft/index policy |
| `CONTENT_BRIEFS.md` | Metadata, page copy/outline, evidence, approval status, artikel awal |
| `ANALYTICS_TRACKING.md` | Event contract, consent handling, debug/test dan laporan |
| `OFFPAGE_PLAYBOOK.md` | GBP/eligibility, backlink, outreach dan review SOP |
| `EDITORIAL_CALENDAR.md` | Topik, intent, page target, status, review cadence |
| `QA_AND_RELEASE.md` | Baseline vs final, test results, screenshot, preview/deploy/rollback checklist |
| `STATUS.md` | Checklist per fase, evidence, commit, blocker, owner actions, keputusan dan next steps |
| `MONTHLY_REPORT_TEMPLATE.md` | Periode, perbandingan, KPI, perubahan, isu, rekomendasi berikutnya |

Jika site menggunakan docs/status.md, decision log atau handoff existing, integrasikan tautan/status sesuai standar repo. Jangan menulis secret, data pribadi, atau materi NDA ke docs publik.

### Status convention

- **DONE:** diimplementasikan dan acceptance criteria terverifikasi dengan bukti.
- **BLOCKED:** akses/keputusan dibutuhkan; tulis siapa, apa, alasan, dan langkah manual.
- **DEFERRED:** tidak layak saat ini berdasarkan bukti (contoh query overlap/vertical tanpa proof); tulis alasan, syarat untuk membuka kembali, prioritas.
- **IN PROGRESS:** pengerjaan belum lulus seluruh acceptance.
- **NOT STARTED:** belum dikerjakan.

---

## 5. Definition of Done (DoD) keseluruhan

- [ ] Semua phase P0–P3 telah ditinjau dan task yang layak telah diimplementasikan.
- [ ] GSC, sitemap dan indexing baseline diverifikasi atau ada blocker spesifik dan handoff; tidak ada klaim indeks/traffic/ranking tanpa data.
- [ ] Keyword map tervalidasi sejauh akses memungkinkan; tidak ada angka yang dikarang atau halaman duplikatif tanpa alasan.
- [ ] Metadata, headings, canonical, hreflang, structured data, sitemap/robots, internal links, accessibility dan performance telah diuji.
- [ ] Service landing pages prioritas, product/industry pages layak serta artikel awal yang disetujui telah siap; pemetaan EN/ID konsisten; tidak ada draft terindeks.
- [ ] Portofolio existing ditingkatkan dengan atribusi benar dan kaitan layanan yang relevan.
- [ ] Lead measurement tersedia, atau wiring nonaktif dan setup external terdokumentasi; privacy, consent, PII, dan duplicate event teruji.
- [ ] Strategi off-page/local dan editorial/maintenance executable oleh owner; bukan janji hasil ranking.
- [ ] Tidak ada perubahan brand, harga, fitur, fungsi form, URL existing atau akses produksi tanpa alasan dan otorisasi.
- [ ] Build/lint/typecheck/test dan pemeriksaan preview lulus, atau failure baseline/known issue dijelaskan secara jelas; masalah kritis diperbaiki sebelum release.
- [ ] Dokumentasi konsisten dengan implementasi, bukan sekadar rencana.
- [ ] Owner dapat melanjutkan pekerjaan tanpa harus mengulang discovery; manual tasks dan rollback steps tersedia.

### Final handoff yang diberikan agent

Laporkan dalam format ringkas:

1. **Apa yang diimplementasikan** (phase, URL, files/modules, commit refs).
2. **Apa yang diuji** (command, pass/fail, before-after, link/screenshot preview bila ada).
3. **Data aktual** (jika tersedia) dan limitasi audit.
4. **Apa yang belum selesai dan kenapa** (blocker/keputusan, deferred SEO work, estimasi langkah berikutnya tanpa janji berlebihan).
5. **Manual actions pemilik** (GSC, analytics, persetujuan konten/GBP/outreach/deploy sesuai kebutuhan).
6. **Status production:** belum deploy / preview siap / deployed secara sah dan smoke test; jangan mengasumsikan push/deploy sudah dilakukan.
7. **Next 30 days:** daftar optimasi berdasar data, kalender konten, cadence monitoring, dan indikator lead.

---

## 6. Owner decision register (jangan mengarang)

| Keputusan | Default perencanaan | Kapan perlu owner |
|---|---|---|
| Fokus market | Nasional ID + uji peluang Lampung; EN dipertahankan | Sebelum menetapkan target lokal/internasional yang eksklusif |
| Target layanan | Website, aplikasi custom, digitalisasi bisnis sebagai kandidat awal | Saat validation scope, harga dan positioning |
| INDUSTRY/Sporta | Kandidat berdasarkan pengalaman bidang olahraga | Sebelum mempublikasikan identitas klien, proyek atau fitur tersendiri |
| GSC/analytics | Pakai existing jika tersedia, akses least privilege | Untuk verifikasi/konfigurasi properti jika belum tersedia |
| Google Business Profile | Audit eligibility terlebih dahulu | Sebelum listing dibuat/diubah atau alamat dipublikasikan |
| Konten & backlink | Berkualitas, natural, tanpa klaim palsu | Approval publikasi, pengiriman outreach, dan biaya |
| Deployment | Preview/staging, commit sesuai repo policy | Sebelum tindakan production/push jika belum diizinkan |

**Instruksi terakhir:** mulai dengan PHASE 0. Jangan langsung mengganti metadata atau membuat banyak landing page tanpa keyword mapping. Implementasikan dan verifikasi satu fase demi satu fase, teruskan pekerjaan yang independen jika ada blocker, dan pastikan prioritas bisnis (leads yang berkualitas) tetap menjadi tujuan utama.
