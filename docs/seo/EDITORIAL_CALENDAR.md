# Kalender editorial

| Urutan | Topik | Intent | Mendukung | Status | Syarat |
|---|---|---|---|---|---|
| 1 | Berapa biaya pembuatan website perusahaan? | Membandingkan biaya | Website, harga | **Terbit 29 Desember 2026**, EN + ID, penulis Fahmi Bastari | Tinjau data GSC setelah 28 hari |
| 2 | Kapan beralih dari Excel ke aplikasi? | Sadar masalah | Digitalisasi, aplikasi custom | Draf EN + ID siap ditinjau | Persetujuan pemilik |
| 3 | POS offline atau online untuk kedai | Evaluasi produk | Phera | Belum ditulis | Fakta produk terbaru |
| 4 | Company profile atau landing page | Evaluasi | Website | Ditunda | Sudah dijawab FAQ halaman website; tulis hanya jika GSC menunjukkan query tersendiri |
| 5 | Tahapan pengembangan aplikasi bisnis | Evaluasi | Aplikasi custom | Belum ditulis | Contoh nyata yang boleh ditampilkan |
| 6 | Kebutuhan aplikasi klub renang | Vertikal | SPORTA | Belum ditulis | Masukan dari pengelola klub |

Mulai dengan dua artikel, lalu paling banyak satu per bulan sesuai waktu tinjauan. Tidak menulis artikel jika memperbaiki halaman yang ada sudah cukup.

## Alur

1. **Brief**, memakai template di bawah.
2. **Draf** di `src/lib/insights.js`, dua bahasa, `status:'draft'`.
3. **Tinjauan fakta** oleh orang selain penulis bila memungkinkan: angka, sumber, klaim pengalaman.
4. **Tinjauan SEO:** satu intent, tidak menabrak `KEYWORD_MAP.md`, tautan ke halaman layanan.
5. **Persetujuan pemilik.**
6. **Terbit:** isi `status:'published'`, `reviewer`, dan `published` dengan tanggal sebenarnya. Setelah deploy, route, tautan Wawasan di footer, dan sitemap muncul otomatis.
7. **Perbarui:** isi `updated` hanya jika isi berubah berarti.

Meninjau draf di komputer: `MERAPHI_PREVIEW_DRAFTS=1 npm run build`, lalu `MERAPHI_PREVIEW_DRAFTS=1 npm run preview`, buka `/id/insights/`. Draf bertanda "Belum diterbitkan" dan `noindex`.

## Template brief

| Bagian | Isi |
|---|---|
| Pembaca dan situasinya | |
| Pertanyaan utama, query pendukung | |
| Halaman yang mungkin tumpang tindih | |
| Kerangka H2 | |
| Pengalaman Meraphi yang relevan dan izinnya | |
| Sumber luar (tautan, tanggal dibaca) | |
| Gambar dan izinnya | |
| Tautan internal dan CTA | |
| Slug EN / ID | |
| Penulis, peninjau, tanggal | |

## Pemeriksaan sebelum terbit

- [ ] Menjawab judul di paragraf awal
- [ ] Setiap angka punya sumber; harga memakai blok `prices`, bukan diketik
- [ ] Menyebut kapan pembaca **tidak** membutuhkan jasa ini
- [ ] EN dan ID sama lengkap dan ditulis alami
- [ ] `npm test`, build, `npm run check`, `npm run check:seo` lulus
- [ ] Setelah 28 hari: lihat status indeks, query, klik, dan lead
