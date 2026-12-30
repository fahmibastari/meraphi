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

- Pilih usaha. Periksa catatan sumber dan nomor, terutama kontak berlabel Cek ulang.
- Pilih katalog Inggris, katalog Indonesia atau demo pilihan. Baca kembali draf sebelum menyalin. Buka WhatsApp tidak mengirim ataupun mengubah status.
- Tandai sudah dikirim hanya setelah pengiriman manual. Untuk perubahan lain gunakan Simpan perubahan. Catatan internal dan jadwal follow-up tidak ikut disalin.
- Filter jatuh tempo memakai hari kalender WIB dan mengecualikan penolakan serta prospek yang dilewati. Kosongkan atau pindahkan jadwal setelah ditindaklanjuti.
- Bila ada konflik versi, salin draf yang diperlukan, muat ulang, lalu cocokkan dengan hasil kerja terbaru. Penyimpanan hanya dilakukan di database.
- Jika ada status atau pesan khusus di HTML lama, ekspor Backup JSON dari perangkat asal. Impor progres JSON hanya mengisi baris yang belum pernah diedit di portal, berdasarkan kode prospek dari daftar yang sama. Periksa kembali tautan dalam pesan kustom lama. Jangan memasukkan HTML atau backup ke Git.
