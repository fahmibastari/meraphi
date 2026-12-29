# Status SEO

Diperbarui 29 Desember 2026. Branch `seo-masterplan`. **Belum di-push, belum di-deploy.** Production masih versi sebelumnya.

| Fase | Status | Bukti | Yang tersisa |
|---|---|---|---|
| 0 Audit dan baseline | DONE untuk repository dan situs; **BLOCKED** untuk GSC | `BASELINE_AUDIT.md`, commit `3d6a763` | Pemilik membuka akses GSC |
| 1 Riset dan arsitektur | DONE dengan data terbatas | `KEYWORD_MAP.md`, `ARCHITECTURE.md` | Volume `N/A` sampai ada GSC atau Keyword Planner |
| 2 Teknis dan on-page | DONE | `npm run check:seo`, `QA_AND_RELEASE.md` | Data lapangan Core Web Vitals setelah rilis |
| 3 Halaman layanan | IN PROGRESS: dibuat dan diuji | 5 layanan × 2 bahasa | Tinjauan pemilik; halaman Lampung DEFERRED |
| 4 Pengukuran | IN PROGRESS: terpasang nonaktif dan diuji dengan pengganti | `ANALYTICS_TRACKING.md`, `npm run check:analytics` | **BLOCKED:** akun Umami. Lead terkirim butuh form server |
| 5 Karya, produk, solusi | IN PROGRESS: dibuat dan diuji | 13 studi kasus, 2 produk, 2 solusi | Tinjauan pemilik; logistik dan travel DEFERRED |
| 6 Off-page | IN PROGRESS: playbook siap | `OFFPAGE_PLAYBOOK.md` | **BLOCKED:** kelayakan GBP, izin menghubungi pihak lain |
| 7 Wawasan | IN PROGRESS: sistem siap, 2 artikel draf | `EDITORIAL_CALENDAR.md` | Persetujuan artikel |
| 8 QA dan rilis | IN PROGRESS: QA lokal lulus | `QA_AND_RELEASE.md` | Preview, rilis dan smoke test setelah izin |

## Keputusan yang ditunggu dari pemilik

| No | Keputusan | Menghambat |
|---|---|---|
| 1 | Isi 9 halaman baru, EN dan ID: cakupan, FAQ, fakta produk, izin proyek | Rilis |
| 2 | Push dan deploy | Semua hasil |
| 3 | Verifikasi GSC, langkah di `QA_AND_RELEASE.md` | Data query dan indeks |
| 4 | Memakai Umami atau tidak, dan teks privasinya | Pengukuran |
| 5 | Form dikirim lewat server atau tetap email | Menghitung lead terkirim |
| 6 | Dua artikel: setujui, ubah, atau simpan | Bagian Wawasan |
| 7 | Bertemu klien langsung atau tidak, dan di kota mana | GBP dan halaman Lampung |
| 8 | Siapa yang boleh dihubungi untuk tautan | Off-page |

## Ditunda

| Pekerjaan | Alasan | Dibuka lagi bila |
|---|---|---|
| Halaman Lampung | Belum ada fakta lokal | Keputusan 7 dan satu bukti lokal |
| Solusi logistik | Hanya ada konsep | Ada sistem nyata yang boleh ditampilkan |
| Solusi travel | Tidak ada bukti | Ada proyek |
| Hub `/solutions/` | Baru dua halaman | Empat solusi atau lebih |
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
