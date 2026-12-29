# QA dan rilis

SEO dirilis 29 Desember 2026 (`dab4e62`). Hasil di bawah berasal dari build production lokal pada hari yang sama, kecuali disebut lain.

## Hasil pemeriksaan

| Perintah | Sebelum | Sesudah |
|---|---|---|
| `npm test` | 31/31 | 38/38 (7 untuk form kontak) |
| `npm run build` | Berhasil | Berhasil |
| `npm run check` (HTTP, isi, dua bahasa, pengaman portal) | 827 | 1.061 lulus, 60 halaman |
| `npm run check:seo` | Belum ada | 1.299 lulus, 60 URL |
| `npm run test:browser` | 533 | 764 lulus, 360/768/1440 px |
| `npm run check:analytics` | Belum ada | Lulus, nonaktif dan aktif (Umami tiruan) |
| `node scripts/phera-preview-check.mjs` | 25 | 25 |
| `node scripts/portal-browser-check.mjs` | | 40/40 termasuk form ke portal, database sekali pakai. Jalankan sendirian; bersama suite lain bisa melewati batas waktu |
| Lint, typecheck | Tidak ada di repository | Tidak ada |

`check:seo` juga dijalankan ke production lama dan benar menemukan masalah di sana (judul generik, urutan heading, breadcrumb), jadi pemeriksanya memang bisa gagal.

Diperiksa terpisah:

- Deployment preview Vercel menghasilkan `noindex` dan `robots.txt` tertutup. Diuji lewat environment lokal, belum pada deployment sebenarnya.
- Fokus keyboard terlihat dan setiap tautan bernama pada tiga template baru; FAQ terbuka dengan Enter; tidak ada teks tersembunyi pada reduced motion.
- JSON-LD diuji dapat dibaca dan cocok dengan isi. Validator Google belum dijalankan karena butuh alamat publik.

## Production

| Pemeriksaan setelah rilis `dab4e62` | Hasil |
|---|---|
| CI dan deployment Vercel | Berhasil |
| `check:seo` ke https://www.meraphi.online | 1.299 lulus, semua kategori harga tersedia |
| `/api/health/` | Database terhubung |
| `/internal/` | Mengarah ke login |

## Tampilan

Screenshot 1440 dan 390 px dibandingkan dengan baseline. Harga, kontak, studio dan karya: 0% piksel berubah. Beranda: 0,1%. Hub layanan, produk dan studi kasus bertambah tautan sesuai rencana. Bukti di `internal/evidence/seo/before/` dan `after/`, tidak ikut Git.

## Lighthouse (lab)

Lighthouse 13, median tiga kali jalan, satu per satu, database harga lokal kosong.

| Halaman | Bentuk | Perf | A11y | SEO | LCP ms | TBT ms | CLS | KB |
|---|---|---|---|---|---|---|---|---|
| `/` | mobile | 94 → 97 | 100 | 100 | 915 → 764 | 280 → 196 | 0 | 760 → 726 |
| `/id/` | mobile | 95 → 96 | 100 | 100 | 961 → 974 | 260 → 223 | 0 | 760 → 726 |
| `/id/services/` | mobile | 88 → 98 ¹ | 98 → 100 | 100 | 986 → 869 | 467 → 329 | 0 | 399 → 365 |
| `/id/pricing/` | mobile | 80 → 93 | 100 | 91 → 100 ² | 2977 → 2570 | 586 → 238 | 0 | 276 → 242 |
| `/id/products/` | mobile | 87 → 94 | 96 ³ | 100 | 2693 → 2616 | 244 → 183 | 0 | 492 → 457 |
| `/id/work/flamboys/` | mobile | 94 → 99 ¹ | 100 | 100 | 1439 → 1439 | 284 → 199 | 0 | 452 → 418 |
| `/id/contact/` | mobile | 94 → 96 | 100 | 100 | 945 → 772 | 293 → 214 | 0,027 | 275 → 240 |
| `/id/services/pembuatan-website/` | mobile | baru: 97 | 100 | 100 | 762 | 209 | 0 | 358 |
| `/id/products/phera-pos/` | mobile | baru: 93 | 100 | 100 | 849 | 316 | 0,002 | 383 |
| Lima halaman | desktop | 100 | 96 sampai 100 | 100 | 243 sampai 651 | 4 sampai 12 | 0 | |

¹ Dua kali jalan; satu gagal karena koneksi ke Chrome habis waktu. ² Skor 91 lama berasal dari server uji tanpa `SITE_URL`, bukan masalah production. ³ Teks SPORTA di luar layar, lihat `BASELINE_AUDIT.md`.

Cara membacanya:

- **Penurunan 34 KB per halaman adalah hasil pasti** (font WOFF2 dan teks browser yang lebih kecil).
- **Kenaikan skor, LCP dan TBT belum bisa disebut perbaikan.** Kecepatan komputer uji berubah-ubah (indeks 1.089 sampai 1.343 sebelum, 1.287 sampai 1.784 sesudah). Yang dapat disimpulkan: tidak terlihat regresi.
- Pengukuran yang sempat bertabrakan dengan proses lain dibuang dan diulang.
- LCP mobile harga dan produk masih sedikit di atas 2,5 detik pada simulasi. Ini bukan data pengunjung; periksa Core Web Vitals di GSC setelah rilis.

## Sebelum rilis

- [ ] Pemilik menyetujui isi 9 halaman baru (`CONTENT_BRIEFS.md`)
- [ ] `SITE_URL=https://www.meraphi.online` tersedia di Vercel Production untuk build **dan** runtime
- [ ] `MERAPHI_PREVIEW_DRAFTS` tidak diisi di Production
- [ ] `UMAMI_*` kosong, kecuali sudah disetujui
- [ ] CI hijau dan preview ditinjau di ponsel dan desktop, EN dan ID
- [ ] Catat deployment production yang sedang aktif untuk rollback

Rilis SEO tidak memakai migrasi database. Form kontak memakai migrasi `005_enquiries`, yang hanya menambah tabel. Tidak ada alamat yang dihapus atau dipindah. Alamat baru: 18 (9 per bahasa). Redirect baru: `/solutions/` dan `/id/solutions/` ke layanan (307).

## Setelah deploy

- [ ] `PREVIEW_URL=https://www.meraphi.online npm run check:seo` lulus dari commit yang dirilis
- [ ] Buka `/id/`, satu layanan, harga, satu produk dan kontak di ponsel
- [ ] Tombol di halaman layanan mengisi form; pesan uji masuk ke **Pesan masuk** (sebelum migrasi: draf email terbuka)
- [ ] `/internal/` tetap meminta login
- [ ] Uji satu layanan dan produk Phera di [Rich Results Test](https://search.google.com/test/rich-results)
- [ ] Catat tanggal rilis di `STATUS.md`

**Rollback:** di Vercel, buka Deployments, pilih deployment sebelumnya, lalu Promote to Production. Lakukan bila form atau tautan utama rusak, halaman mengirim `noindex`, canonical salah host, atau portal terbuka tanpa login. Setelah itu perbaiki di branch baru.

## Google Search Console (pemilik)

1. Buka [Search Console](https://search.google.com/search-console) dan tambahkan **Domain property** `meraphi.online`.
2. Salin TXT record ke pengelola DNS, tunggu, lalu verifikasi. Alternatif tanpa DNS: URL prefix `https://www.meraphi.online/` dan isi `GOOGLE_SITE_VERIFICATION` di Vercel, lalu deploy ulang.
3. Sitemaps: kirim `https://www.meraphi.online/sitemap.xml`. Jangan mengirim alamat preview.
4. Sebelum rilis, ekspor Performance 28 dan 90 hari serta Page indexing sebagai baseline. Properti baru wajar masih kosong.
5. Periksa Manual actions, Security issues, Links dan Core Web Vitals.
6. Setelah rilis, gunakan URL Inspection untuk delapan alamat ini, dan bandingkan canonical pilihan Google:
   `/`, `/id/`, `/id/services/`, `/id/services/pembuatan-website/`, `/id/services/pembuatan-aplikasi-custom/`, `/id/pricing/`, `/id/products/phera-pos/`, `/id/products/sporta/`
7. Halaman lain ditemukan lewat sitemap dan tautan. Tidak perlu meminta indeks satu per satu.

Jangan membagikan password. Bila perlu bantuan, tambahkan pengguna dengan akses terbatas.

## Pemeliharaan

| Waktu | Pekerjaan |
|---|---|
| Mingguan | Error indeks GSC, query baru, email masuk, tautan utama |
| Bulanan | Laporan 28 hari, satu atau dua perbaikan berdasarkan data, dependensi |
| Setiap mengubah halaman | `npm test`, build, `check`, `check:seo`, `test:browser` |
| Tiap kuartal | Tumpang tindih halaman, kandidat yang ditunda, fakta produk dan harga |
