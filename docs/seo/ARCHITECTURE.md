# Arsitektur SEO

## Alamat

| Kunci | EN | ID |
|---|---|---|
| (beranda) | `/` | `/id/` |
| `services` | `/services/` | `/id/services/` |
| `services/website` | `/services/website-development/` | `/id/services/pembuatan-website/` |
| `services/custom-app` | `/services/custom-web-applications/` | `/id/services/pembuatan-aplikasi-custom/` |
| `services/process` | `/services/business-process-digitalisation/` | `/id/services/digitalisasi-bisnis/` |
| `services/api` | `/services/api-integration/` | `/id/services/integrasi-api/` |
| `services/mobile` | `/services/mobile-app-development/` | `/id/services/pembuatan-aplikasi-mobile/` |
| `solutions/field` | `/solutions/field-data-collection/` | `/id/solutions/pencatatan-lapangan/` |
| `solutions/roastery` | `/solutions/coffee-roastery/` | `/id/solutions/roastery-kopi/` |
| `solutions` | `/solutions/` | `/id/solutions/` |
| `services/maintenance` | `/services/website-maintenance/` | `/id/services/maintenance-website/` |
| `solutions/pos` | `/solutions/custom-pos/` | `/id/solutions/aplikasi-kasir-custom/` |
| `solutions/coffee` | `/solutions/coffee-shop/` | `/id/solutions/coffee-shop/` |
| `solutions/sports` | `/solutions/sports-club/` | `/id/solutions/klub-olahraga/` |
| `solutions/logistics` | `/solutions/logistics/` | `/id/solutions/logistik/` |
| `solutions/hotel` | `/solutions/hotel/` | `/id/solutions/hotel/` |
| `locations/lampung` | `/locations/lampung/` | `/id/lokasi/lampung/` |
| `products` | `/products/` | `/id/products/` |
| `products/phera` | `/products/phera-pos/` | `/id/products/phera-pos/` |
| `products/sporta` | `/products/sporta/` | `/id/products/sporta/` |
| `work`, `work/<proyek>` | `/work/…` | `/id/work/…` |
| `pricing`, `studio`, `contact`, `privacy` | sama | `/id/…` |
| `insights`, `insights/<artikel>` | hanya jika terbit | hanya jika terbit |

Semua alamat lama tetap. Tidak ada URL yang dipindah, jadi tidak ada redirect konten baru. Pengalihan sementara (307) dari `/solutions/` sudah dicabut karena hub solusi sekarang ada.

## Satu sumber untuk semua sinyal

`src/lib/slugs.js` menerjemahkan kunci menjadi alamat per bahasa. Navigasi, tombol bahasa, canonical, `og:url`, hreflang, breadcrumb, JSON-LD, sitemap dan `generateStaticParams` memakai `pathFor`/`keyFor`. Alamat milik bahasa lain atau kunci internal menghasilkan 404, bukan halaman ganda.

| File | Tugas |
|---|---|
| `src/lib/slugs.js` | Kunci dan alamat |
| `src/lib/routes.js` | Daftar route, `pageMetadata`, breadcrumb |
| `src/lib/seo.js` | Judul dan deskripsi halaman inti serta studi kasus, tautan studi kasus ke layanan |
| `src/lib/pages.js` | Isi halaman layanan, solusi dan produk |
| `src/lib/insights.js` | Artikel dan status terbit |
| `src/components/detail.jsx` | Tampilan halaman detail |
| `src/components/structured-data.jsx` | JSON-LD |

`seo.js`, `pages.js` dan `insights.js` hanya untuk server. Jangan diimpor komponen `'use client'`.

## Canonical, hreflang, indeks

- Canonical selalu alamat sendiri tanpa query. `?service=&area=` pada kontak tetap menunjuk `/contact/`.
- Pasangan EN dan ID selalu lengkap. hreflang `en`, `id` dan `x-default` (EN), timbal balik.
- Tidak ada pengalihan bahasa otomatis.
- `robots.txt` mengizinkan situs publik, menutup `/internal/` dan `/api/`. Itu bukan pengaman: portal tetap dilindungi login dan mengirim `X-Robots-Tag: noindex`.
- Deployment selain production (`VERCEL_ENV` bukan `production`) mengirim `noindex` di metadata dan `robots.txt` menutup semuanya.
- `/pricing/` dirender per permintaan, jadi `SITE_URL` (atau `VERCEL_PROJECT_PRODUCTION_URL`) harus tersedia saat **runtime**, bukan hanya saat build. Tanpa itu canonical hilang dan hreflang menjadi relatif.
- Sitemap tidak memakai `lastmod` untuk halaman inti karena tidak ada tanggal perubahan yang dapat dipercaya. Artikel memakai tanggal terbit atau pembaruan yang sebenarnya.

## Tautan internal

- Beranda: baris layanan menuju halaman detail; kartu produk menuju halaman produk.
- Hub layanan: setiap layanan menuju detail, studi kasus dan harga; bagian solusi menautkan semua solusi dan hub `/solutions/`. Hub mengelompokkan menurut bidang usaha dan jenis pekerjaan. Halaman Lampung ditautkan dari footer; demo katalog menautkan layanan dan bidang usahanya.
- Halaman detail: breadcrumb, dua studi kasus, harga, halaman terkait, kontak dengan konteks.
- Studi kasus: tautan ke layanan atau solusi yang didukungnya. Eksperimen tidak dipaksakan punya tautan layanan.

## Structured data

| Halaman | Tipe |
|---|---|
| Beranda | Organization, WebSite |
| Layanan, solusi | BreadcrumbList, Service |
| Produk Phera | BreadcrumbList, SoftwareApplication + Offer (harga dari `copy.productPrice`) |
| Produk SPORTA | BreadcrumbList, SoftwareApplication tanpa harga |
| Studi kasus | BreadcrumbList |
| Harga | OfferCatalog |
| Artikel terbit | BreadcrumbList, Article |

Tidak ada rating, ulasan, alamat atau FAQPage. FAQ tetap tampil sebagai isi halaman saja. Google mensyaratkan ulasan atau rating untuk rich result aplikasi; markup produk dipakai untuk kejelasan entitas, bukan untuk mengejar rich result.

## Draf

Artikel berstatus `draft` tidak punya route, tautan atau entri sitemap. `MERAPHI_PREVIEW_DRAFTS=1` membukanya untuk peninjauan dan selalu `noindex`. Jangan isi variabel ini di production.
