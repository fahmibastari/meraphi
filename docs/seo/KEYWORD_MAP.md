# Keyword map

Dokumen ini adalah `KEYWORD_URL_MAPPING` dari masterplan keyword. Semua kandidat, termasuk yang ditunda, ada di `KEYWORD_MASTERLIST.csv`; alasannya di `CONTENT_GAP_ANALYSIS.md`.

Riset: 29 Desember 2026. Metode: pemeriksaan hasil pencarian web (query berbahasa Indonesia dan Inggris) ditambah data harga serta proyek yang sudah terbit di situs.

**Batas data.** Google Search Console, Keyword Planner, DataForSEO, Semrush dan Ahrefs tidak dapat diakses saat riset. Volume dan difficulty karena itu ditulis `N/A` untuk semua baris; tidak ada angka perkiraan. Hasil pencarian yang dilihat tidak mewakili lokasi atau riwayat pengguna tertentu. Confidence: **T** tinggi (intent terlihat jelas di SERP dan layanan sudah dijual), **S** sedang, **R** rendah.

Asumsi yang dipakai sampai pemilik memutuskan lain: pasar utama Indonesia nasional untuk versi ID; versi EN untuk pembaca berbahasa Inggris tanpa target negara tertentu.

## Peta query ke halaman

Satu intent utama memiliki satu halaman tujuan. Alamat EN dan ID berasal dari `src/lib/slugs.js`.

| ID | Locale | Query utama | Query pendukung | Intent | Vol / KD | Halaman tujuan | Tindakan | Bukti | Prioritas | Conf. |
|---|---|---|---|---|---|---|---|---|---|---|
| B1 | id, en | meraphi | meraphi software studio, fahmi bastari developer | Navigasi | N/A | `/id/`, `/` | Perkuat | Semua karya | P0 | T |
| W1 | id | jasa pembuatan website perusahaan | jasa company profile, jasa landing page, website katalog, website CMS | Komersial | N/A | `/id/services/pembuatan-website/` | Buat | 2Watuju, Sinar Sakti Sampoerna (konsep) | P0 | T |
| W1 | en | company website development | company profile website, landing page development | Komersial | N/A | `/services/website-development/` | Buat | sama | P1 | S |
| A1 | id | jasa pembuatan aplikasi custom | aplikasi web custom, aplikasi internal perusahaan, sistem informasi | Komersial | N/A | `/id/services/pembuatan-aplikasi-custom/` | Buat | Flamboys, SPORTA | P0 | T |
| A1 | en | custom web application development | custom software small business, internal tools development | Komersial | N/A | `/services/custom-web-applications/` | Buat | sama | P0 | S |
| D1 | id | jasa digitalisasi bisnis | digitalisasi proses bisnis, otomasi proses kerja, dari Excel ke aplikasi | Sadar masalah | N/A | `/id/services/digitalisasi-bisnis/` | Buat | SiCater, Flamboys | P1 | S |
| D1 | en | business process digitalisation | workflow automation service, replace spreadsheets | Sadar masalah | N/A | `/services/business-process-digitalisation/` | Buat | sama | P2 | R |
| I1 | id | jasa integrasi API | integrasi sistem, sinkronisasi aplikasi | Komersial | N/A | `/id/services/integrasi-api/` | Buat | Magic Pin (kontribusi), GJLS (konsep) | P1 | S |
| I1 | en | API integration services | connect two systems, webhook integration | Komersial | N/A | `/services/api-integration/` | Buat | sama | P2 | R |
| M1 | id | jasa pembuatan aplikasi mobile | jasa aplikasi Android, jasa aplikasi iOS | Komersial | N/A | `/id/services/pembuatan-aplikasi-mobile/` | Buat | SiCater, DIGIVASS | P0 | T |
| M1 | en | mobile app development for business | field team app development | Komersial | N/A | `/services/mobile-app-development/` | Buat | sama | P1 | S |
| H1 | id | harga pembuatan website | biaya aplikasi custom, harga company profile | Komersial | N/A | `/id/pricing/` | Perkuat metadata | Daftar harga terbit | P0 | T |
| H2 | id, en | jasa pembuatan website dan aplikasi | layanan software studio | Komersial luas | N/A | `/id/services/`, `/services/` | Jadikan hub | Lima layanan | P0 | S |
| P1 | id | aplikasi kasir offline Windows | source code aplikasi kasir, POS lokal | Produk | N/A | `/id/products/phera-pos/` | Buat | Phera | P0 | S |
| P1 | en | offline Windows POS with source code | self-hosted cafe POS | Produk | N/A | `/products/phera-pos/` | Buat | Phera | P1 | S |
| P2 | id | aplikasi manajemen klub renang | aplikasi absensi klub renang, aplikasi les renang | Produk | N/A | `/id/products/sporta/` | Buat | SPORTA | P0 | S |
| P2 | en | swimming club management software | swim school attendance app | Produk | N/A | `/products/sporta/` | Buat | SPORTA | P2 | S |
| S1 | id | aplikasi catat meter | aplikasi survei lapangan, aplikasi pendataan offline | Vertikal | N/A | `/id/solutions/pencatatan-lapangan/` | Buat | SiCater, DIGIVASS | P1 | S |
| S1 | en | field data collection app development | meter reading app | Vertikal | N/A | `/solutions/field-data-collection/` | Buat | sama | P2 | R |
| S2 | id | aplikasi manajemen roastery kopi | log roasting, stok green bean | Vertikal | N/A | `/id/solutions/roastery-kopi/` | Buat | Flamboys | P1 | S |
| S2 | en | coffee roastery management software | custom roasting log | Vertikal | N/A | `/solutions/coffee-roastery/` | Buat | Flamboys | P2 | R |
| T1 | id, en | solusi website dan aplikasi per bidang usaha | solusi operasional bisnis | Komersial luas | N/A | `/id/solutions/`, `/solutions/` | Buat | Tujuh halaman solusi | P0 | S |
| L1 | id, en | software house Lampung | bikin aplikasi di Lampung, jasa pembuatan aplikasi Bandar Lampung, jasa website Lampung | Lokal | N/A | `/id/lokasi/lampung/`, `/locations/lampung/` | Buat | Lokasi studio, Flamboys, UBM Storage | P0 | S |
| S3 | id, en | jasa pembuatan aplikasi kasir | aplikasi POS custom, sistem kasir UMKM | Komersial | N/A | `/id/solutions/aplikasi-kasir-custom/`, `/solutions/custom-pos/` | Buat | Phera, Flamboys | P0 | S |
| S4 | id, en | jasa website coffee shop | desain website cafe, aplikasi kasir coffee shop | Bidang usaha | N/A | `/id/solutions/coffee-shop/`, `/solutions/coffee-shop/` | Buat | Phera, Takar (konsep) | P1 | S |
| S5 | id, en | jasa website klub olahraga | website akademi olahraga, aplikasi manajemen member | Bidang usaha | N/A | `/id/solutions/klub-olahraga/`, `/solutions/sports-club/` | Buat | Trigon, SPORTA | P1 | S |
| S6 | id, en | jasa website perusahaan logistik | website freight forwarding, website ekspedisi | Bidang usaha | N/A | `/id/solutions/logistik/`, `/solutions/logistics/` | Buat | Konsep saja, ditulis di halaman | P1 | R |
| S7 | id, en | jasa website hotel | website boutique hotel, website penginapan | Bidang usaha | N/A | `/id/solutions/hotel/`, `/solutions/hotel/` | Buat | 2Watuju, Sela (konsep) | P1 | S |
| N1 | id, en | jasa maintenance website | maintenance aplikasi, perbaikan software | Komersial | N/A | `/id/services/maintenance-website/`, `/services/website-maintenance/` | Buat | Paket terbit | P1 | S |
| C1 | id, en | katalog desain website perusahaan | contoh website company profile, desain website [bidang] | Inspirasi | N/A | `/id/katalog/`, `/concepts/` dan 13 demo | Perkuat | Demo fiktif berlabel | P1 | S |
| R1 | id, en | biaya pembuatan website perusahaan | faktor harga website, biaya tahunan website | Informasi menuju komersial | N/A | `insights/website-cost` | Draf | Daftar harga | P1 | T |
| R2 | id, en | kapan beralih dari Excel ke aplikasi | tanda perlu sistem, pengganti Excel | Informasi | N/A | `insights/excel-to-app` | Draf | Flamboys, SiCater | P2 | S |

CTA semua halaman komersial: form kontak dengan layanan dan bidang yang sudah terisi. CTA produk: website produk (Phera: halaman pembelian; SPORTA: website produk). Pemilik proses konten dan persetujuan: Fahmi Bastari.

## Yang terlihat di hasil pencarian

| Cluster | Jenis halaman yang dominan | Contoh situs yang muncul | Arti untuk Meraphi |
|---|---|---|---|
| W1 | Halaman layanan dan artikel harga | webnesia.co.id, resolusiweb.com, futuralabs.id, jagoweb.com, solusitech.com | Halaman layanan terpisah dari halaman harga; artikel biaya punya ruang sendiri |
| A1 | Halaman layanan | sasanadigital, digisentra, jogjasoftware, rajacoding | Intent komersial kuat. Pembeda: alur nyata dan peran yang jujur di studi kasus |
| D1 | Campuran artikel, produk SaaS dan jasa | Jurnal, Avara Digital, Flowdi, AppSheet | Halaman harus mulai dari proses, bukan mengulang aplikasi custom |
| I1 | Halaman layanan | smartsistem.id, prilude.id, solusidev.com, kodingin.id | Intent berbeda dari aplikasi custom |
| M1 | Halaman layanan | sekawanmedia, layana, mediatechindo, dlabs | Pembeda: pekerjaan lapangan dan offline |
| P2 | Situs produk | klubrenang.com, sporttrack.life, bukujanji.com | Cocok untuk halaman produk, bukan layanan |
| P1 | Repository dan toko source code | HeePOS, SakuPOS, KasirQu | Pembeda: paket siap jalan, lisensi, panduan |
| S1 | Aplikasi Play Store, produk untuk pengelola air | meterpams.com | Permintaan sempit, bukti Meraphi kuat |
| S2 | Produk roasting | Clorofile, Roasters Pal, greenbean.solutions, Cropster | Halaman harus jujur bahwa ini pengerjaan custom |
| A1 en | Halaman studio kecil | 0arch.io, grindstonedesign.com, scalix.studio | Halaman layanan EN masuk akal |

## Risiko tumpang tindih dan pemisahnya

| Pasangan | Pemisah |
|---|---|
| Layanan (hub) dan halaman detail | Hub menjelaskan pilihan; detail menjawab satu kebutuhan |
| Aplikasi custom dan digitalisasi | Aplikasi: sudah tahu yang dibuat. Digitalisasi: mulai dari proses, hasil bisa tanpa aplikasi. Kedua halaman menyebut perbedaan ini |
| Mobile dan pencatatan lapangan | Mobile: platform dan perangkat. Lapangan: validasi, rute dan tinjauan kantor |
| Produk Phera/SPORTA dan studi kasusnya | Produk: fitur, syarat dan pembelian. Studi kasus: konteks dan pengerjaan |
| Halaman Phera dan situs phera-whitelabel | Teks ditulis ulang, tujuan utama halaman ini adalah evaluasi lalu menuju pembelian. Tidak memakai canonical lintas domain |
| Phera, kasir custom dan coffee shop | Phera: produk jadi dengan harga dan lisensi. Kasir custom: dibuat dari alur sendiri. Coffee shop: website lebih dulu, kasir menjadi bagian kedua |
| Halaman bidang usaha dan demo katalog | Bidang usaha menjelaskan masalah dan cakupan; demo menunjukkan tampilan dan diberi label fiktif |
| Beranda dan Lampung | Beranda: brand dan software house nasional. Lampung: intent lokal |
| Artikel biaya dan halaman harga | Artikel menjelaskan faktor; angka dibaca dari daftar harga yang sama |

## Ditunda

| Cluster | Alasan | Syarat membuka kembali |
|---|---|---|
| Sistem operasional logistik (pelacakan, armada) | Hanya ada konsep website; halaman logistik membatasi diri pada website | Proyek logistik nyata yang boleh ditampilkan |
| Solusi travel | Tidak ada bukti proyek | Proyek atau penawaran yang disetujui |
| Halaman SaaS, ERP, desktop, UI/UX | Tidak ada bukti cukup atau tumpang tindih dengan aplikasi custom | Data query dari GSC |

## Validasi berikutnya

Setelah GSC aktif 28 hari: cocokkan query nyata dengan tabel di atas, isi kolom volume dari sumber yang punya tanggal, dan gabungkan halaman yang menerima query sama.
