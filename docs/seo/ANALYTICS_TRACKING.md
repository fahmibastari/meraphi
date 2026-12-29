# Pengukuran

**Status: terpasang tetapi nonaktif, menunggu konfigurasi pemilik.** Tanpa dua variabel di bawah, situs tidak memuat script pihak ketiga dan halaman privasi tetap menyatakan tidak ada analytics.

## Pilihan

Situs sebelumnya tidak punya analytics. Usulan: [Umami](https://umami.is/), karena tanpa cookie dan tidak membuat profil iklan, sesuai janji halaman privasi. GA4 tidak dipilih karena membutuhkan persetujuan cookie dan perubahan halaman privasi yang lebih besar. Pemilik memutuskan layanan, paket (cloud atau server sendiri) dan biayanya.

## Mengaktifkan

1. Buat akun Umami dan tambahkan website `www.meraphi.online`.
2. Di Vercel, environment **Production** saja: `UMAMI_SRC` (alamat https script dari Umami) dan `UMAMI_WEBSITE_ID`.
3. Baca teks privasi versi aktif di `src/lib/analytics.js`, dalam dua bahasa. Setujui sebelum mengaktifkan.
4. Deploy ulang. Nilai dibaca saat build.
5. Buka satu halaman layanan, lalu pastikan satu pageview dan satu `service_view` tercatat.

Mematikan: hapus kedua variabel, lalu deploy ulang. Jangan memasang pelacak kedua.

## Event

| Event | Kapan | Data | Arti |
|---|---|---|---|
| pageview | Otomatis dari Umami, sekali per halaman | Alamat tanpa query dan hash | Kunjungan |
| `service_view` | Halaman layanan atau solusi detail dibuka | `service_id` | Minat |
| `pricing_view` | Halaman harga dibuka | | Minat |
| `contact_cta_click` | Tautan ke kontak diklik | `cta_location` | Langkah awal |
| `contact_form_start` | Isian pertama pada form, sekali per halaman | | Langkah awal |
| `contact_form_submit` | Server menyatakan pesan baru tersimpan. Kirim ulang pesan yang sama tidak dihitung | `area` | **Lead** |
| `contact_form_prepared` | Pengiriman gagal dan draf email ditampilkan | `area` | Bukan lead. Bila sering muncul, periksa server |
| `email_click` | Tautan email diklik; `form_draft` jika dari draf form | `cta_location` | Langkah awal |
| `product_outbound_click` | Menuju situs Phera atau SPORTA | `product_id`, `cta_location` | Bukan pembelian |

Semua event membawa `locale`. `src/components/analytics.jsx` membuang data lain di luar daftar itu.

Tidak ada:

- `whatsapp_click`: tidak ada nomor WhatsApp resmi di situs.

## Privasi

- Nama, usaha, detail, anggaran dan query kontak tidak pernah dikirim.
- Browser dengan Do Not Track atau Global Privacy Control tidak memuat script.
- Halaman privasi menyediakan tombol berhenti dan mulai lagi untuk browser itu.
- Portal `/internal/` tidak memuat analytics.

## Pengujian

`npm run check:analytics` memakai pengganti Umami di browser, jadi tidak ada data yang keluar. Cara menjalankan ada di awal `scripts/analytics-check.mjs`.

| Kasus | Hasil 29 Desember 2026 |
|---|---|
| Nonaktif: tidak ada permintaan ke luar, teks privasi lama | Lulus |
| Satu event per halaman; muat ulang dihitung sebagai kunjungan baru | Lulus |
| Form gagal tidak dihitung sebagai lead; mulai mengisi hanya sekali | Lulus |
| Pesan tersimpan dihitung tepat satu kali | Lulus |
| Tidak ada isi form, query atau UTM di event (mobile) | Lulus |
| DNT, GPC, tombol berhenti dan mulai lagi | Lulus |
| Script diblokir: form dan tautan tetap bekerja | Lulus |
| Script lambat: event tidak hilang | Lulus |
| Data masuk ke Umami sebenarnya | **Belum diuji**, menunggu akun |

## Mencatat lead

Sumber lead yang benar adalah **Pesan masuk** di portal, ditambah email yang datang langsung ke contactmeraphi@gmail.com. Pakai status Baru, Dibalas, Prospek dan Selesai, dan tulis sisanya di catatan internal pesan:

| Kolom | Isi |
|---|---|
| Tanggal, bahasa | Dari email |
| Layanan | Bidang yang dipilih di form |
| Sumber | Jawaban atas "tahu Meraphi dari mana?" |
| Kualifikasi | Ya jika ada kebutuhan nyata, sesuai layanan, dan orangnya bisa mengambil keputusan |
| Tahap | Baru, dibalas, penawaran, menang, tidak lanjut (dengan alasan) |

Laporan bulanan: halaman masuk, bahasa, sumber dan event dari Umami; query dan klik dari Search Console; lead dari catatan ini. Jangan menjumlahkan klik CTA sebagai lead.
