# Katalog konsep Meraphi

Katalog menyajikan kemungkinan desain website sebelum calon klien mengisi formulir. Buka melalui menu Catalog atau Katalog, tautan beranda setelah karya pilihan, atau footer. Katalog memakai komponen dan rute publik Meraphi. Daftar proyek dan portal tidak berubah.

| Halaman | Indonesia | Inggris | Interaksi |
| --- | --- | --- | --- |
| Katalog | /id/katalog/ | /concepts/ | Pilih sektor atau gaya, simpan favorit dan bahas hingga empat konsep |
| Laju Motorworks | /id/katalog/laju/ | /concepts/laju/ | Uji panel instrumen dengan mengubah gigi dan RPM |
| Nadi Parfum | /id/katalog/nadi/ | /concepts/nadi/ | Telusuri tiga fase aroma melalui ilustrasi kelopak |
| Timur Trips | /id/katalog/timur/ | /concepts/timur/ | Geser waktu untuk melihat empat perhentian tur Bromo |
| Sumi Robata | /id/katalog/sumi/ | /concepts/sumi/ | Susun set menu dan hitung total per meja |
| Raut Studio | /id/katalog/raut/ | /concepts/raut/ | Ganti bahan dan tampilkan ukuran kursi |
| Nara Asri | /id/katalog/nara/ | /concepts/nara/ | Bandingkan luas dan skema ruang tiga hunian |
| Sesaat Weddings | /id/katalog/sesaat/ | /concepts/sesaat/ | Atur jam upacara untuk membuat susunan acara |
| Pilar Konstruksi | /id/katalog/pilar/ | /concepts/pilar/ | Buka catatan tiap tahap pembangunan gudang |
| Lumi Skin Studio | /id/katalog/lumi/ | /concepts/lumi/ | Simulasikan pemilihan hari dan jam kunjungan |
| Praba & Rekan | /id/katalog/praba/ | /concepts/praba/ | Cocokkan topik dengan layanan dan agenda pertemuan |
| Sela Villas | /id/katalog/sela/ | /concepts/sela/ | Pilih kamar dan jumlah malam untuk menghitung total |
| Lintas Kargo | /id/katalog/lintas/ | /concepts/lintas/ | Pilih rute, tingkat layanan dan berat untuk membandingkan biaya |
| Takar Coffee | /id/katalog/takar/ | /concepts/takar/ | Pilih profil rasa untuk melihat rekomendasi dan cara seduh |

Lima arah Trigon memakai gambar proposal yang sudah ada di portofolio. Tautan membuka demo berbahasa Indonesia pada tab baru. URL dasar mengikuti data proyek Trigon di src/lib/projects.js. Formulir Bahas konsep tetap menuju Meraphi.

Tiga belas demo lokal adalah contoh fiktif. Sebanyak 32 gambar WebP di public/images/concepts berasal dari ilustrasi fotorealistis yang dibuat untuk demonstrasi ini. Harga, spesifikasi, layanan dan jadwal hanya data simulasi. Denah dan gambar teknik berupa ilustrasi tanpa skala. Demo tidak membuat transaksi atau meminta data kontak. Tombol Bahas konsep mengisi bidang website dan nama konsep di formulir yang ada. Pengunjung tetap perlu mengirim formulir sendiri.

Favorit hanya menyimpan ID konsep pada localStorage meraphi.concepts. Saat penyimpanan diblokir, pilihan berlaku sampai halaman dimuat ulang. Tombol di #saved mengisi formulir dengan empat pilihan pertama sesuai urutan katalog. Daftar favorit tetap pada browser pengunjung.

Untuk membagikan sektor gunakan akhiran #property, #wedding, #building, #clinic, #law, #hotel, #freight, #coffee, #swim, #garage, #scent, #tour, #dining atau #furniture. Filter gaya memakai #cinematic, #soft, #editorial, #bold atau #playful. Memilih gaya akan menghapus filter sektor dan sebaliknya.

## Gerak saat digulir

Halaman katalog dibuka dengan adegan terbang melewati website: lima konsep, satu untuk tiap gaya, berhenti di depan pengunjung lalu berjejer menjadi pilihan gaya. Tautan "Langsung ke semua konsep" melewatinya, dan alamat dengan akhiran filter langsung menuju daftar. Demo dibuka dengan sampul yang bergerak sesuai isinya, lalu ditutup dengan penjelasan konsep dan pratinjau demo berikutnya.

Kode ada di src/concepts/flight.jsx dan cinema.css. Panjang adegan (LENGTH) harus cocok dengan tinggi .flight di cinema.css. Dengan pengaturan gerak dikurangi, tanpa JavaScript, atau browser tanpa scroll timeline, halaman tampil diam dan lengkap.

Tujuan, fitur, judul pencarian dan tautan layanan tiap demo ada di src/concepts/briefs.js. Gambar pratinjau media sosial dibuat dengan node scripts/concept-og.mjs saat build produksi berjalan di port 4180.

## Perluasan

1. Tambah nama, sektor, satu grup gaya di moods, dan deskripsi dua bahasa di src/concepts/collection.js. Pertahankan ID yang sudah terbit agar favorit dan tautan lama tetap berfungsi. Lima konsep terbaru terdaftar di additions dan memakai studio.jsx serta studio.css.
2. Untuk demo baru, isi src/concepts/briefs.js, buat gambar pratinjaunya, lalu daftarkan slug EN dan ID di src/lib/slugs.js. Hubungkan tampilan pembuka dan simulasi di src/concepts/sectors.jsx dan src/concepts/pages.jsx. Gunakan komponen hero yang sama untuk pratinjau dan demo. Batasi gaya ke komponen di src/concepts/sectors.css. Tiga konsep awal dan galeri ada di showcase.jsx dan catalog.css.
3. Periksa metadata, sitemap, tampilan desktop dan ponsel, serta alur ke formulir tanpa mengirim pesan. Jalankan npm test, npm run build, lalu node scripts/catalog-check.mjs dengan Chromium Playwright tersedia atau BROWSER_BIN mengarah ke Chromium lokal. Bukti pengujian tersimpan di internal/catalog dan tidak dipublikasikan.
