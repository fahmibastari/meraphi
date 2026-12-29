# Baseline audit

Tanggal: 29 Desember 2026. Kondisi sebelum pekerjaan SEO: commit `54b9e26`, production https://www.meraphi.online/.

## Repository

| Bagian | Kondisi |
|---|---|
| Framework | Next.js 16.4 App Router, React 19, JavaScript, Node 24 |
| Render | Halaman publik statis; `/pricing/` per permintaan dari harga yang diterbitkan; portal `/internal/` dinamis |
| Bahasa | EN di `/`, ID di `/id/`, layout akar terpisah sehingga `lang` benar |
| Konten | Data file JavaScript: `content.js`, `projects.js`, `media.json`. Tidak ada CMS |
| SEO | `pageMetadata()` di `routes.js`, `sitemap.js`, `robots.js`, Organization + WebSite di beranda, OfferCatalog di harga |
| Analytics | Tidak ada. Halaman privasi menyatakan demikian |
| Deployment | Vercel. CI: test, build, pemeriksaan HTTP |
| Lint / typecheck | Tidak dikonfigurasi di repository |

## Route publik

42 URL di sitemap (21 per bahasa): beranda, `work`, `products`, `services`, `pricing`, `studio`, `contact`, `privacy` dan 13 studi kasus. Masterplan mencatat 38; selisihnya SPORTA dan Trigon yang ditambahkan setelah audit itu.

| Pemeriksaan production | Hasil |
|---|---|
| `http://meraphi.online/` | 308 ke `https://meraphi.online/`, lalu 308 ke `https://www.meraphi.online/` (dua lompatan, diatur Vercel) |
| `http://www.meraphi.online/` | 308 ke https |
| Tanpa garis miring akhir (`/id`, `/services`) | 308 ke versi dengan garis miring |
| Kontak dengan query | 200, canonical tanpa query |
| `/internal/` | 307 ke login; login `noindex`, `no-store` |
| Alamat tidak dikenal, `/en/` | 404 sebenarnya |
| `robots.txt`, `sitemap.xml` | Valid, host www |
| Canonical, hreflang, `x-default` | Ada dan absolut di sampel, termasuk `/id/pricing/` |

## Temuan

| Temuan | Prioritas | Tindakan |
|---|---|---|
| Judul generik (`Layanan — Meraphi`) | P1 | Judul dan deskripsi per halaman |
| Lima layanan berbagi satu halaman | P1 | Hub dan halaman detail |
| H1 beranda hanya "MERAPHI" | P1 | Kalimat hero menjadi H1, wordmark tetap tampil sama |
| Hub layanan melompat dari H1 ke H3 | P1 | Nama layanan menjadi H2 |
| Semua baris layanan di beranda menuju `/services/` | P1 | Tautan ke halaman detail |
| 13 gambar dinding beranda beralt kosong | P2 | Kontainer `aria-hidden`, tautan yang sama tersedia di halaman karya. Alt diisi nama proyek supaya gambar punya konteks |
| Seluruh teks EN dan ID dikirim ke browser lewat komponen klien | P2 | Kirim hanya teks yang dipakai |
| Gambar Open Graph sama untuk semua halaman | P2 | Gambar per proyek dan produk |
| Form kontak hanya menyiapkan email | P1 | Lead terkirim tidak dapat diukur; lihat `ANALYTICS_TRACKING.md` |

## Pemeriksaan otomatis sebelum perubahan

`npm test` 31/31, build berhasil, `check.mjs` 827 lulus, `browser-check.mjs` 533 lulus, `phera-preview-check.mjs` 25 lulus.

## Lighthouse (lab)

Build production lokal, Lighthouse 13, Chrome headless, median tiga kali jalan, 29 Desember 2026. Mobile memakai simulasi bawaan Lighthouse. Harga diuji dengan database lokal kosong.

| Halaman | Bentuk | Perf | A11y | BP | SEO | LCP ms | TBT ms | CLS | KB |
|---|---|---|---|---|---|---|---|---|---|
| `/` | mobile | 94 | 100 | 100 | 100 | 915 | 280 | 0 | 760 |
| `/id/` | mobile | 95 | 100 | 100 | 100 | 961 | 260 | 0 | 760 |
| `/id/services/` | mobile | 88 | 98 | 100 | 100 | 986 | 467 | 0 | 399 |
| `/id/pricing/` | mobile | 80 | 100 | 100 | 91 | 2977 | 586 | 0 | 276 |
| `/id/products/` | mobile | 87 | 96 | 100 | 100 | 2693 | 244 | 0 | 492 |
| `/id/work/flamboys/` | mobile | 94 | 100 | 100 | 100 | 1439 | 284 | 0 | 452 |
| `/id/contact/` | mobile | 94 | 100 | 100 | 100 | 945 | 293 | 0,027 | 275 |
| `/id/` | desktop | 100 | 100 | 100 | 100 | 272 | 23 | 0 | 760 |
| `/id/services/` | desktop | 100 | 98 | 100 | 100 | 255 | 7 | 0 | 399 |
| `/id/products/` | desktop | 100 | 96 | 100 | 100 | 255 | 5 | 0 | 584 |
| `/id/work/flamboys/` | desktop | 100 | 100 | 100 | 100 | 502 | 27 | 0 | 581 |

Catatan:

- Skor SEO 91 di harga berasal dari server uji yang dijalankan tanpa `SITE_URL` saat runtime. Di production hreflang halaman itu absolut.
- Kontras 96 di produk adalah teks jalur SPORTA yang masih berada di luar layar; alat menghitungnya terhadap latar halaman, sedangkan saat tampil latarnya biru tua.
- Satu dari tiga pengujian kontak gagal pada `ard-schema` (berkas tidak dapat dimuat), bukan masalah halaman.
- TBT adalah angka lab dan bukan INP.
- Data lapangan (CrUX) dan INP: **N/A**, tidak ada akses GSC dan belum diperiksa di PageSpeed Insights.

## Yang belum bisa diverifikasi

| Data | Status |
|---|---|
| Kepemilikan GSC, status indeks, query, manual action, tautan | BLOCKED, butuh akses pemilik |
| Google Business Profile | BLOCKED |
| Backlink | Masterplan mencatat 2 backlink dari 2 domain (DataForSEO); tidak dapat diperiksa ulang |

Langkah GSC untuk pemilik ada di `QA_AND_RELEASE.md`. Tidak ada klaim tentang status indeks atau peringkat di dokumen ini.

Bukti: `internal/evidence/seo/before/` (screenshot desktop 1440 dan mobile 390, ringkasan Lighthouse), tidak ikut Git.
