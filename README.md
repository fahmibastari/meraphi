# Meraphi — company profile

Company profile Meraphi berbasis Next.js App Router. Bahasa Inggris berada di `/` dan bahasa Indonesia di `/id/`. Source memakai aset lokal dan sudah dilengkapi konfigurasi build untuk Vercel.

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

Preview juga memakai port 4180. `PORT` dapat ditentukan untuk preview bila diperlukan. Build menghasilkan folder `out/`.

## Halaman

- Beranda, karya, produk, layanan, studio, kontak dan privasi.
- Sebelas detail proyek: Phera, PT Sinar Sakti Sampoerna, GJLS Entertainment, Flamboys, SiCater, Magic Pin, 2Watuju, DIGIVASS, World of Booth, DUZZ dan UBM Storage.
- Semua halaman konten memiliki pasangan Inggris/Indonesia. Pergantian bahasa mempertahankan halaman proyek yang sedang dibuka.
- Filter karya, galeri dengan pembesaran dan keyboard, FAQ, serta menu mobile.
- Halaman Tentang memperkenalkan Fahmi Bastari sebagai pendiri Meraphi.
- Form kontak menyiapkan draf secara lokal untuk dibuka di aplikasi email. Pesan dikirim pengunjung ke contactmeraphi@gmail.com dari aplikasi emailnya.

## Mengubah isi

| Bagian | File |
| --- | --- |
| Teks antarmuka, layanan, kontak dan terjemahan | `src/lib/content.js` |
| Cerita proyek, peran dan kategori | `src/lib/projects.js` |
| Daftar gambar dan ukuran | `src/lib/media.json` |
| Tema dan tampilan responsif | `src/app/globals.css` |
| Susunan halaman | `src/components/site.jsx` |
| Form kontak | `src/components/contact-form.jsx` |
| Berkas gambar | `public/images/` |

Build tidak membutuhkan folder referensi di komputer pembuat. Gambar serta font yang diperlukan sudah tersedia di proyek ini. `npm run assets` adalah alat persiapan ulang dari folder referensi lokal; tidak perlu dijalankan di Vercel atau komputer lain. Lokasi referensi mesin pembuat disimpan pada `internal/source-config.json`, yang tidak ikut Git.

Thumbnail Phera mempunyai tiga komposisi layar dalam dua bahasa. `npm run assets:phera` membangun ulang keenam thumbnail dari screenshot yang sudah ada dalam proyek. Preview Work, hero dan Products memakai transisi saat pointer berpindah; Products juga menyediakan tombol layar untuk sentuhan. Keyboard pada tautan Work tetap dapat membuka detail proyek dan memilih preview dengan tombol arah.

Repository lokal memakai identitas khusus folder: `fahmibastari` / `fahmibastari549@gmail.com`, dengan remote `https://github.com/fahmibastari/meraphi.git`. Config global tidak diubah. Gunakan config lokal folder saat membuat commit.

## Vercel nanti

1. Masukkan source proyek ini ke repository pilihanmu. `node_modules`, `.next`, `out`, `.env` dan `internal` sudah diabaikan oleh `.gitignore`.
2. Import repository di Vercel dan gunakan preset **Next.js**. Pilih folder ini sebagai Root Directory jika repository berisi beberapa proyek.
3. Build Command `npm run build`. Biarkan **Output Directory mengikuti default Next.js**; matikan override jika sebelumnya diisi `out`. Integrasi Vercel membaca manifest build di `.next`, kemudian menangani static export ke `out` secara otomatis. Folder `out` tetap dipakai oleh preview lokal; jangan memindahkannya ke `distDir`.
4. Tentukan `SITE_URL` memakai alamat produksi sebenarnya agar canonical URL, sitemap dan metadata sosial menggunakan domain yang benar. Jika tersedia, alamat produksi proyek dari environment Vercel dipakai otomatis.
5. Setelah deploy, periksa halaman Inggris/Indonesia, URL detail proyek, gambar, 404 dan alur kontak pada domain tersebut.

Tidak ada database, kunci layanan atau akun pusat yang perlu diisi untuk versi ini.

## Pemeriksaan

```sh
npm run build
npm run check
npm run test:browser
```

Pemeriksaan browser memakai Google Chrome yang terpasang. Bukti pengujian dan screenshot berada di `internal/evidence/`, yang tidak dipublikasikan. Font Barlow dan Barlow Condensed disertakan bersama lisensi OFL di `public/fonts/`.
