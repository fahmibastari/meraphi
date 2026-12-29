# Meraphi — company profile

Company profile Meraphi berbasis Next.js App Router. Bahasa Inggris berada di `/` dan bahasa Indonesia di `/id/`. Source memakai aset lokal dan sudah dilengkapi konfigurasi build untuk Vercel.

Sejak branch `feat/commercial-portal`, situs berjalan di server runtime Next.js: halaman publik tetap di-prerender statis, `/pricing` membaca harga yang sudah diterbitkan owner, dan `/internal` adalah portal komersial staf (login undangan). Detail: `docs/COMMERCIAL_IMPLEMENTATION_STATUS.md` dan `docs/COMMERCIAL_DEPLOYMENT.md`.

## Menjalankan

Gunakan Node.js 24.x. Pekerjaan ini diperiksa dengan Node.js 24.17.0.

```sh
npm ci
npm run dev
```

Development berjalan di http://127.0.0.1:4180. Jangan jalankan bersamaan dengan preview pada port yang sama. Untuk melihat hasil build:

```sh
npm run build
npm run preview
```

Preview (`next start`) juga memakai port 4180. Development dan preview lokal memakai PostgreSQL WASM (PGlite) di `.data/pglite`; untuk preview production lokal set `MERAPHI_ALLOW_PGLITE=1`. Owner pertama dibuat dengan `npm run portal:bootstrap-owner -- email@domain` (tautan undangan sekali pakai). Hentikan server sebelum menjalankan script database karena PGlite hanya boleh dibuka satu proses.

## Halaman

- Beranda, karya, produk, layanan, harga mulai, studio, kontak dan privasi.
- Lima halaman layanan, dua halaman solusi (pencatatan lapangan, roastery kopi) dan halaman produk Phera serta SPORTA, masing-masing dalam dua bahasa.
- Wawasan: artikel biaya website sudah terbit; artikel Excel masih draf dan belum punya alamat publik.
- Dua produk studio: Phera untuk kedai dan SPORTA untuk manajemen klub renang. Keduanya membuka beranda dengan cover masing-masing, dan halaman Produk memberi tiap produk satu bab dengan susunan yang sama.
- Tiga belas detail proyek: SPORTA, Trigon Swimming, Phera, PT Sinar Sakti Sampoerna, GJLS Entertainment, Flamboys, SiCater, Magic Pin, 2Watuju, DIGIVASS, World of Booth, DUZZ dan UBM Storage.
- Semua halaman konten memiliki pasangan Inggris/Indonesia. Pergantian bahasa mempertahankan halaman proyek yang sedang dibuka.
- Filter karya, galeri dengan pembesaran dan keyboard, FAQ, serta menu mobile.
- Halaman Tentang memperkenalkan Fahmi Bastari sebagai pendiri Meraphi.
- Form kontak mengirim pesan ke **Pesan masuk** di portal `/internal/`. Jika server atau database tidak tersedia, form menyiapkan draf email ke contactmeraphi@gmail.com supaya isinya tidak hilang.

## Mengubah isi

| Bagian | File |
| --- | --- |
| Teks antarmuka, layanan, kontak dan terjemahan | `src/lib/content.js` |
| Cerita proyek, peran dan kategori | `src/lib/projects.js` |
| Daftar gambar dan ukuran | `src/lib/media.json` |
| Alamat halaman per bahasa | `src/lib/slugs.js` |
| Judul dan deskripsi pencarian | `src/lib/seo.js` |
| Isi halaman layanan, solusi dan produk | `src/lib/pages.js` |
| Artikel dan status terbitnya | `src/lib/insights.js` |
| Teks privasi saat penghitungan kunjungan aktif | `src/lib/analytics.js` |
| Tema dan tampilan responsif | `src/app/globals.css` |
| Susunan halaman | `src/components/site.jsx`, bagian bersama di `parts.jsx`, halaman detail di `detail.jsx`, artikel di `article.jsx` |
| Pembuka beranda (scroll sinematik) | `src/components/pull-back.jsx`, `src/components/pull-back.css` |
| Animasi bersama, transisi halaman, cover dan proses layanan | `src/components/motion.css`, `src/components/motion.jsx` |
| Adegan scroll di halaman Produk: lintasan SPORTA, lapisan Phera | `src/components/sporta-lane.jsx`, `src/components/phera-stack.jsx` |
| Potret pendiri dan prinsip di halaman Tentang | `src/components/founder.jsx`, `src/components/founder.css` |
| Tangkapan layar tiap adegan | `node scripts/motion-capture.mjs <folder> 390x844 .55 home products` |
| Form kontak | `src/components/contact-form.jsx`, `src/app/api/enquiry/route.js`, `src/server/domain/enquiries.js` |
| Berkas gambar | `public/images/` |
| Gambar pratinjau saat tautan dibagikan | `npm run assets:og` (jalankan setelah mengganti cover) |
| Versi kecil gambar untuk HP, foto pendiri | `npm run assets:small` (jalankan setelah mengganti cover, thumbnail atau `PP.png`) |

Build tidak membutuhkan folder referensi di komputer pembuat. Gambar serta font yang diperlukan sudah tersedia di proyek ini. `npm run assets` adalah alat persiapan ulang dari folder referensi lokal; tidak perlu dijalankan di Vercel atau komputer lain. Lokasi referensi mesin pembuat disimpan pada `internal/source-config.json`, yang tidak ikut Git.

Thumbnail Phera mempunyai tiga komposisi layar dalam dua bahasa. `npm run assets:phera` membangun ulang keenam thumbnail dari screenshot yang sudah ada dalam proyek. Preview Work memakai transisi saat pointer berpindah. Keyboard pada tautan Work tetap dapat membuka detail proyek dan memilih preview dengan tombol arah.

Repository lokal memakai identitas khusus folder: `fahmibastari` / `fahmibastari549@gmail.com`, dengan remote `https://github.com/fahmibastari/meraphi.git`. Config global tidak diubah. Gunakan config lokal folder saat membuat commit.

## SEO

Rencana ada di `docs/MERAPHI_SEO_MASTERPLAN.md` dan `docs/MERAPHI_SEO_KEYWORD_MASTERPLAN.md`. Mulai dari `docs/seo/STATUS.md` untuk progres dan tindakan pemilik, lalu `docs/seo/QA_AND_RELEASE.md` sebelum merilis. Penghitungan kunjungan nonaktif sampai `UMAMI_SRC` dan `UMAMI_WEBSITE_ID` diisi; lihat `docs/seo/ANALYTICS_TRACKING.md`.

## Vercel nanti

1. Masukkan source proyek ini ke repository pilihanmu. `node_modules`, `.next`, `out`, `.env` dan `internal` sudah diabaikan oleh `.gitignore`.
2. Import repository di Vercel dan gunakan preset **Next.js**. Pilih folder ini sebagai Root Directory jika repository berisi beberapa proyek.
3. Build Command `npm run build`. Biarkan **Output Directory mengikuti default Next.js**. Isi `DATABASE_URL` (PostgreSQL, server-only) dan jalankan `npm run db:migrate` sebelum deploy; lihat `docs/COMMERCIAL_DEPLOYMENT.md`.
4. Tentukan `SITE_URL` memakai alamat produksi sebenarnya agar canonical URL, sitemap dan metadata sosial menggunakan domain yang benar. Jika tersedia, alamat produksi proyek dari environment Vercel dipakai otomatis.
5. Setelah deploy, periksa halaman Inggris/Indonesia, URL detail proyek, gambar, 404 dan alur kontak pada domain tersebut.

Portal komersial membutuhkan `DATABASE_URL` di production. Tanpa itu, halaman publik tetap tampil, `/pricing` menampilkan pesan netral dan portal menampilkan status belum dikonfigurasi. Lihat `.env.example`.

## Pemeriksaan

```sh
npm test                 # unit + integrasi (PostgreSQL in-memory)
npm run build
npm run preview          # lalu, di terminal lain:
npm run check
npm run test:browser
npm run check:seo        # sitemap, canonical, hreflang, judul, tautan, JSON-LD, draf
npm run check:analytics  # butuh build dengan konfigurasi tiruan; lihat komentar di file
node scripts/portal-browser-check.mjs   # E2E portal, butuh database uji; lihat komentar di file
```

Pemeriksaan browser memakai Google Chrome yang terpasang. Bukti pengujian dan screenshot berada di `internal/evidence/`, yang tidak dipublikasikan. Font Barlow dan Barlow Condensed disertakan bersama lisensi OFL di `public/fonts/`.
