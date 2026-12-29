# Laporan implementasi keyword masterplan

30 Desember 2026. Dirilis ke `main` 30 Desember 2026 atas permintaan pemilik. Tidak ada data peringkat, volume, atau status indeks di laporan ini karena Search Console, Keyword Planner, Umami dan Google Business Profile tidak dapat diakses.

## Halaman baru

| Halaman | Indonesia | Inggris | Query utama |
|---|---|---|---|
| Hub solusi | `/id/solutions/` | `/solutions/` | solusi website dan aplikasi per bidang usaha |
| Lampung | `/id/lokasi/lampung/` | `/locations/lampung/` | software house Lampung |
| Kasir custom | `/id/solutions/aplikasi-kasir-custom/` | `/solutions/custom-pos/` | jasa pembuatan aplikasi kasir |
| Coffee shop | `/id/solutions/coffee-shop/` | `/solutions/coffee-shop/` | jasa website coffee shop |
| Klub olahraga | `/id/solutions/klub-olahraga/` | `/solutions/sports-club/` | jasa website klub olahraga |
| Logistik | `/id/solutions/logistik/` | `/solutions/logistics/` | jasa website perusahaan logistik |
| Hotel | `/id/solutions/hotel/` | `/solutions/hotel/` | jasa website hotel |
| Maintenance | `/id/services/maintenance-website/` | `/services/website-maintenance/` | jasa maintenance website |

Tidak ada URL yang dihapus atau dipindah. Pengalihan sementara `/solutions/` ke layanan dicabut.

## Halaman yang diubah

- Beranda dan footer: nama Meraphi Software Studio, Bandar Lampung, tautan Solusi dan Lampung.
- Aplikasi custom: judul memuat software custom; FAQ baru tentang jenis sistem yang pernah dikerjakan.
- Layanan: baris perencanaan menautkan maintenance; daftar solusi diringkas dengan tautan ke hub.
- Katalog: judul dan deskripsi baru, adegan pembuka, filter gaya dapat ditautkan.
- 13 demo: judul per bidang, tujuan, tiga fitur, tautan layanan, gambar pratinjau 1200×630, breadcrumb, label konsep fiktif.
- Data terstruktur: `alternateName`, kota dan provinsi pada Organization; `areaServed` Lampung pada halaman Lampung. Tidak ada rating, ulasan atau alamat jalan.

## Perbaikan teknis

- CI pada `5c4a156` gagal karena 26 alamat demo tidak memiliki breadcrumb. Sudah diperbaiki.
- `check:seo` membuka 12 halaman sekaligus, bukan semuanya, agar koneksi tidak putus di komputer yang sibuk.
- Gerak gulir tidak lagi bisa melewati batas awal; nama transisi antarhalaman tidak lagi ganda pada demo.

## Padanan dokumen

| Diminta masterplan | Yang dipakai |
|---|---|
| SEO_BASELINE, TECHNICAL_SEO_AUDIT | `BASELINE_AUDIT.md`, `ARCHITECTURE.md`, `QA_AND_RELEASE.md` |
| KEYWORD_MASTERLIST.csv | `KEYWORD_MASTERLIST.csv`, 407 keyword |
| KEYWORD_URL_MAPPING | `KEYWORD_MAP.md` |
| SERP_COMPETITOR_ANALYSIS | `SERP_COMPETITOR_ANALYSIS.md` |
| CONTENT_GAP_ANALYSIS | `CONTENT_GAP_ANALYSIS.md` |
| CONTENT_CALENDAR | `EDITORIAL_CALENDAR.md` |
| LOCAL_SEO_PLAN | `LOCAL_SEO_PLAN.md` |
| SEO_TRACKING_PLAN | `ANALYTICS_TRACKING.md` |

Di CSV, `implemented` berarti halaman tujuannya ada di repository. Itu tidak berarti terindeks atau berperingkat. Kolom volume dan difficulty kosong karena sumbernya tidak tersedia.

## Berbeda dari usulan masterplan

- Alamat memakai struktur yang sudah ada (`/id/services/`, `/id/solutions/`), bukan `/layanan/` dan `/solusi/`, supaya URL lama tidak dipindah.
- Bidang usaha masuk ke `/solutions/`, tanpa hub `/industri/` terpisah.
- Company profile dan landing page tetap di halaman pembuatan website; Android dan iOS di halaman mobile.
- ERP, CRM, booking dan kota lain ditunda karena belum ada bukti.

## Pengujian

Build produksi lokal, 30 Desember 2026. Pemeriksaan ini dijalankan sebelum rilis.

| Pemeriksaan | Hasil |
|---|---|
| `npm test` | 38 lulus |
| `check:seo` | 2.324 lulus, 108 halaman |
| `check` | 1.627 lulus |
| `test:browser` (360, 768, 1440 px) | 1.347 lulus, tanpa error browser |
| `check:analytics` (aktif dan nonaktif) | Lulus |
| `catalog-check` | Lulus |
| `portal-browser-check` | 40 lulus, database sementara |
| Lighthouse ponsel, katalog | Performa 82, aksesibilitas 100, SEO 100, CLS 0 |
| Lighthouse ponsel, halaman Lampung | Performa 83, aksesibilitas 100, SEO 100, CLS 0 |
| Lighthouse ponsel, demo Sela | Performa 87, aksesibilitas 96 (teks terukur saat animasi berjalan), SEO 100 |

Lint tidak tersedia di repository. Pemeriksaan browser berjalan terpisah; `test:browser` pernah gagal membaca gambar saat dijalankan bersamaan dengan browser lain.

## Setelah rilis

1. Kirim ulang sitemap di Search Console dan minta pengindeksan `/id/lokasi/lampung/`, `/id/solutions/` dan `/id/katalog/`.
2. Lihat query yang muncul setelah 28 hari, lalu ubah satu atau dua halaman berdasarkan data itu.
3. Kerjakan daftar pemilik di `LOCAL_SEO_PLAN.md`.
