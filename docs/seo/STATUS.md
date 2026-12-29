# Status SEO

Diperbarui 30 Desember 2026. Pekerjaan `MERAPHI_SEO_KEYWORD_MASTERPLAN.md` selesai di repository dan dirilis ke `main` pada hari yang sama; rinciannya di `SEO_IMPLEMENTATION_REPORT.md`.

**Pekerjaan SEO dirilis ke production 29 Desember 2026** (`dab4e62`, atas permintaan pemilik). `check:seo` terhadap https://www.meraphi.online: 1.299 lulus, 60 halaman. Form kontak ke portal menyusul pada hari yang sama dan baru aktif setelah migrasi `005_enquiries` dijalankan.

| Fase | Status | Bukti | Yang tersisa |
|---|---|---|---|
| 0 Audit dan baseline | DONE untuk repository dan situs; **BLOCKED** untuk GSC | `BASELINE_AUDIT.md`, commit `3d6a763` | Pemilik membuka akses GSC |
| 1 Riset dan arsitektur | DONE dengan data terbatas | `KEYWORD_MAP.md`, `ARCHITECTURE.md` | Volume `N/A` sampai ada GSC atau Keyword Planner |
| 2 Teknis dan on-page | DONE | `npm run check:seo`, `QA_AND_RELEASE.md` | Data lapangan Core Web Vitals setelah rilis |
| 3 Halaman layanan | IN PROGRESS: sudah live | 6 layanan dan halaman Lampung × 2 bahasa | Tinjauan isi oleh pemilik |
| 4 Pengukuran | IN PROGRESS: terpasang nonaktif dan diuji dengan pengganti | `ANALYTICS_TRACKING.md`, `npm run check:analytics` | **BLOCKED:** akun Umami dan migrasi database untuk form |
| 5 Karya, produk, solusi | IN PROGRESS: sudah live | 13 studi kasus, 2 produk, hub solusi dengan 7 solusi, 13 demo konsep | Tinjauan pemilik; travel DEFERRED |
| 6 Off-page | IN PROGRESS: playbook siap | `OFFPAGE_PLAYBOOK.md` | **BLOCKED:** kelayakan GBP, izin menghubungi pihak lain |
| 7 Wawasan | IN PROGRESS: artikel biaya terbit, artikel Excel masih draf | `EDITORIAL_CALENDAR.md` | Persetujuan artikel Excel |
| 8 QA dan rilis | IN PROGRESS: dirilis, `check:seo` live lulus | `QA_AND_RELEASE.md` | Kirim sitemap di GSC, Rich Results Test, uji form setelah migrasi |

## Keputusan yang ditunggu dari pemilik

| No | Keputusan | Menghambat |
|---|---|---|
| 1 | Isi 9 halaman baru, EN dan ID: cakupan, FAQ, fakta produk, izin proyek | Halaman sudah live tanpa tinjauan terpisah; koreksi secepatnya bila ada yang keliru |
| 2 | Jalankan migrasi `005_enquiries` (`docs/COMMERCIAL_DEPLOYMENT.md`) | Pesan form masuk ke portal; sampai itu form memakai draf email |
| 3 | Verifikasi GSC, langkah di `QA_AND_RELEASE.md` | Data query dan indeks |
| 4 | Memakai Umami atau tidak, dan teks privasinya | Pengukuran |
| 5 | Notifikasi pesan baru (`ENQUIRY_WEBHOOK_URL`) atau cukup melihat dashboard | Kecepatan membalas |
| 6 | Artikel Excel: setujui, ubah, atau simpan | Artikel kedua |
| 7 | Status Sinar Sakti Sampoerna: masih konsep atau sudah pesanan | Label di studi kasus dan halaman Lampung |
| 8 | Siapa yang boleh dihubungi untuk tautan | Off-page |

## Ditunda

| Pekerjaan | Alasan | Dibuka lagi bila |
|---|---|---|
| Solusi travel | Tidak ada bukti | Ada proyek |
| ERP, CRM, booking, kota lain | Tidak ada bukti; lihat `CONTENT_GAP_ANALYSIS.md` | Ada proyek yang boleh ditampilkan |
| Lint dan typecheck | Tidak pernah ada di repository; di luar cakupan SEO | Pemilik menginginkannya |

## Risiko yang diketahui

- `SITE_URL` atau alamat produksi Vercel harus tersedia saat runtime, bukan hanya saat build. Lihat `ARCHITECTURE.md`.
- Tautan "Lihat harga mulai" menuju kategori harga. Jika semua layanan dalam satu kategori berhenti diterbitkan, tautan tetap membuka halaman harga tetapi tidak berhenti di kategorinya. `check:seo` melaporkannya sebagai `unpublishedPriceCategories`.
- Sebelum GSC aktif, tidak ada yang boleh menyimpulkan kenaikan atau penurunan peringkat.

## 30 hari setelah rilis

| Waktu | Pekerjaan |
|---|---|
| Hari 0 | Smoke test, kirim sitemap, inspeksi 8 URL prioritas |
| Minggu 1 | Periksa indeks dan error GSC; catat baseline |
| Minggu 2 | Terbitkan artikel pertama bila disetujui; profil dan tautan milik sendiri |
| Minggu 3 | Periksa query yang muncul dan halaman yang saling tumpang tindih |
| Minggu 4 | Laporan pertama memakai `MONTHLY_REPORT_TEMPLATE.md`; ubah satu atau dua halaman berdasarkan data |
