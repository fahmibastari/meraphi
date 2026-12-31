# Outreach WhatsApp

Menu Outreach di /internal/outreach/ menggunakan login portal. Owner dan Commercial dapat membaca dan memperbarui prospek organisasi mereka. Hanya Owner dapat mengimpor progres lama dari JSON. Pengunjung publik tidak mendapat daftar kontak atau template.

## Pemasangan

Simpan HTML katalog privat di luar repositori. Jalankan dari root proyek dengan Node 24 dan konfigurasi koneksi migrasi Supabase yang sesuai untuk lingkungan tujuan.

```powershell
node --env-file=.env.supabase.local --conditions=react-server scripts/import-outreach.mjs "PATH_TO_PRIVATE_HTML"
```

Perintah membaca blok JSON lead-data tanpa menjalankan kode HTML. Ia menjalankan migrasi portal yang tertunda, termasuk 006_outreach, lalu menambah prospek ke organisasi Meraphi. Impor berulang mempertahankan semua prospek yang sudah ada. Jika pasangan ID dan nomor berubah, seluruh transaksi impor dibatalkan. Periksa jumlah terverifikasi dan pastikan DATABASE_URL di Vercel menuju proyek PostgreSQL yang sama. Situs tidak membutuhkan HTML atau kredensial migrasi saat dijalankan.

Untuk pengujian terisolasi tanpa kredensial PostgreSQL, gunakan database PGlite uji dengan MERAPHI_PGLITE_DIR terpisah dan tambahkan --local pada perintah impor tanpa --env-file. Jalankan npm test untuk uji izin, transaksi, konflik dan impor.

## Alur kerja

Baris yang belum dihubungi selalu berada di atas. Prioritas mengurutkan masing-masing kelompok. Saat kontak pertama disimpan, editor memilih prospek baru berikutnya dalam hasil filter. Gunakan Lihat sebelumnya untuk membuka kembali data yang baru disimpan. Catatan bisa ditandai dengan warna, dicari lewat kotak pencarian atau disaring melalui Ada catatan. Catatan lama tanpa pilihan warna berwarna kuning.

- Pilih usaha. Periksa catatan sumber dan nomor, terutama kontak berlabel Cek ulang.
- Pilih katalog Inggris, katalog Indonesia atau demo pilihan. Baca kembali draf sebelum menyalin. Buka WhatsApp tidak mengirim ataupun mengubah status.
- Tandai sudah dikirim hanya setelah pengiriman manual. Untuk perubahan lain gunakan Simpan perubahan. Catatan internal dan jadwal follow-up tidak ikut disalin.
- Filter jatuh tempo memakai hari kalender WIB dan mengecualikan penolakan serta prospek yang dilewati. Kosongkan atau pindahkan jadwal setelah ditindaklanjuti.
- Bila ada konflik versi, salin draf yang diperlukan, muat ulang, lalu cocokkan dengan hasil kerja terbaru. Penyimpanan hanya dilakukan di database.
- Jika ada status atau pesan khusus di HTML lama, ekspor Backup JSON dari perangkat asal. Impor progres JSON hanya mengisi baris yang belum pernah diedit di portal, berdasarkan kode prospek dari daftar yang sama. Periksa kembali tautan dalam pesan kustom lama. Jangan memasukkan HTML atau backup ke Git.

## Transfer JSON untuk Owner

Ekspor JSON membaca ulang seluruh prospek organisasi dari PostgreSQL, termasuk yang tidak terlihat karena filter. File mencakup nomor, pesan, catatan, warna, status, jadwal, sumber, dan tautan. Simpan file secara privat. Ekspor CLI yang sama tersedia untuk pemilik koneksi database.

```powershell
node --env-file=.env.supabase.local --conditions=react-server scripts/export-outreach.mjs
```

Perintah menjalankan transaksi baca saja dan membuat file baru di Downloads. Tidak ada migrasi yang diperlukan untuk perubahan ini.

Untuk batch baru, pilih Unduh template. Pertahankan format meraphi-outreach, version 1, dan daftar leads. Isi minimal name, phone, dan sector sebagai teks. Gunakan nomor Indonesia dengan awalan 0, 62 atau +62. Kolom city, pitch, source (HTTPS), notes, dan template opsional. Pesan kosong menghasilkan draf otomatis. Untuk bidang baru yang belum punya contoh, gunakan katalog umum. Kolom note_color menerima amber, rose, green atau blue.

Pilih Impor JSON untuk memeriksa file sebelum menyimpan. Hanya baris baru yang ditambahkan. Nomor berulang dalam satu file diambil dari baris pertama. Nomor yang ada di database dilewati, tanpa menimpa catatan atau status apa pun. Hapus code jika menyalin data lama untuk bisnis baru. File yang gagal validasi tidak menambahkan sebagian data. Per unggahan maksimal 1.000 baris dan 3,6 MB. Backup progres HTML lama tetap diterima lewat tombol yang sama.
