// Search titles and descriptions for the core pages and case studies. Detail pages (pages.js) and articles
// (insights.js) carry their own. Server only: never import this from a client component.
// Targets per page are recorded in docs/seo/KEYWORD_MAP.md; keep one main intent per address.
export const coreSeo={
 en:{
  '':['Business Websites, Custom Apps & Internal Tools','Meraphi is a software studio in Bandar Lampung, Indonesia. We build business websites, custom web and mobile applications, and internal tools around how your team works.'],
  work:['Website, App & Operations Projects','Company website concepts, operational systems, mobile apps and studio products. Each case study states the role, the scope and what was built.'],
  products:['SPORTA & Phera: Software for Swim Clubs and Cafés','Two products by Meraphi: SPORTA manages a swimming club’s schedules, attendance and payments, and Phera is an offline point of sale for a single café.'],
  services:['Website & Custom Application Development Services','Company websites, custom web applications, mobile apps, API integration and process digitalisation, with the scope agreed in writing before the build.'],
  solutions:['Website & Software Solutions by Industry','Websites and custom systems for coffee shops, sports clubs, logistics, hotels, cashiers, roasteries and field teams, with concepts and case studies you can open.'],
  pricing:['Website & Application Development Pricing','Starting prices in rupiah for websites, custom applications, integrations and maintenance, with what each one includes and leaves out.'],
  studio:['About the Studio & Fahmi Bastari','Meraphi is an independent software studio founded by Fahmi Bastari, a full-stack developer working on business websites, web platforms, mobile apps and operational tools.'],
  contact:['Discuss a Website or Application Project','Tell Meraphi what you are making, who will use it and what needs to change. The message goes straight to the studio.'],
  privacy:['Privacy','How this site, the contact flow and client projects handle personal information.'],
 },
 id:{
  '':['Jasa Pembuatan Website, Aplikasi & Sistem Bisnis','Meraphi mengembangkan website perusahaan, aplikasi custom, aplikasi mobile dan sistem internal mengikuti cara kerja usahamu. Software studio di Bandar Lampung.'],
  work:['Portofolio Website, Aplikasi & Sistem Operasional','Konsep website perusahaan, sistem operasional, aplikasi mobile dan produk studio. Setiap studi kasus menjelaskan peran, cakupan dan yang dikerjakan.'],
  products:['SPORTA & Phera: Aplikasi Klub Renang dan Kasir Kedai','Dua produk Meraphi: SPORTA untuk jadwal, absensi dan pembayaran klub renang, serta Phera, aplikasi kasir offline untuk satu kedai.'],
  services:['Jasa Pembuatan Website & Aplikasi Custom','Website perusahaan, aplikasi web custom, aplikasi mobile, integrasi API dan digitalisasi proses bisnis. Cakupan disepakati tertulis sebelum pengerjaan.'],
  solutions:['Solusi Website & Aplikasi per Bidang Usaha','Website dan aplikasi custom untuk coffee shop, klub olahraga, logistik, hotel, kasir, roastery dan tim lapangan, lengkap dengan konsep dan studi kasusnya.'],
  pricing:['Harga Pembuatan Website, Aplikasi & Sistem Bisnis','Harga mulai pembuatan website, aplikasi custom, integrasi dan maintenance dalam rupiah, lengkap dengan yang termasuk dan tidak termasuk.'],
  studio:['Tentang Studio & Fahmi Bastari','Meraphi adalah studio software independen yang didirikan Fahmi Bastari, developer full-stack untuk website usaha, platform web, aplikasi mobile dan tools operasional.'],
  contact:['Konsultasi Proyek Website atau Aplikasi','Ceritakan yang ingin dibuat, siapa yang memakai dan apa yang perlu berubah. Pesannya langsung masuk ke studio.'],
  privacy:['Privasi','Cara website ini, alur kontak dan proyek client menangani informasi pribadi.'],
 },
};

export const projectSeo={
 sporta:{en:['SPORTA Case Study: Swimming Club Management App','How Meraphi built SPORTA with React and Go: a club workspace, coach attendance and a parent portal that share schedules, session packages and payments.'],id:['Studi Kasus SPORTA: Aplikasi Manajemen Klub Renang','Cara Meraphi membangun SPORTA dengan React dan Go: ruang kerja pengelola, absensi pelatih dan portal wali yang berbagi jadwal, paket sesi serta pembayaran.']},
 trigon:{en:['Trigon Swimming: Five Swimming Club Website Concepts','Five company profile proposals for one swimming club, each with its own identity and way to explore classes, coaches and training areas.'],id:['Trigon Swimming: Lima Konsep Website Klub Renang','Lima usulan company profile untuk satu klub renang, masing-masing dengan identitas dan cara menjelajahi kelas, pelatih serta wilayah latihan.']},
 phera:{en:['Phera Case Study: Building a Local Café POS','The thinking behind Phera: cashier, recipes, shifts and reports on one Windows host, with source code and offline guidance handed over.'],id:['Studi Kasus Phera: Membangun POS Lokal untuk Kedai','Di balik Phera: kasir, resep, shift dan laporan dalam satu komputer host Windows, dengan source code serta panduan offline yang diserahkan.']},
 'sinar-sakti-sampoerna':{en:['PT Sinar Sakti Sampoerna: Freight Company Website Concept','A company profile concept for road freight, vehicle sales and truck maintenance, with a scroll-driven journey and interactive 3D truck anatomy.'],id:['PT Sinar Sakti Sampoerna: Konsep Website Perusahaan Angkutan','Konsep company profile untuk angkutan darat, jual beli kendaraan dan perawatan truk, dengan simulasi perjalanan dan anatomi truk 3D interaktif.']},
 'gjls-concept':{en:['GJLS Entertainment: Unofficial Website Redesign Concept','An unofficial redesign with a reusable design system for profiles, events, videos and merchandise, built as a responsive Next.js prototype.'],id:['GJLS Entertainment: Konsep Redesign Website Tidak Resmi','Konsep redesign tidak resmi dengan design system untuk profil, acara, video dan merchandise, dibangun sebagai prototipe Next.js responsif.']},
 flamboys:{en:['Flamboys: Coffee Roasting & Inventory System','A mobile roasting log connected to administrative views for production, inventory, equipment and analysis. Client project led by Fahmi Bastari.'],id:['Flamboys: Sistem Manajemen Roasting & Inventori Kopi','Log roasting mobile yang terhubung ke administrasi produksi, inventori, peralatan dan analisis. Proyek klien yang dipimpin Fahmi Bastari.']},
 sicater:{en:['SiCater: Offline Meter Reading & Utility Reporting','Offline-first mobile meter capture with OCR-assisted reading, NFC validation and management reporting. A contribution to a client system.'],id:['SiCater: Aplikasi Catat Meter Offline & Pelaporan','Pencatatan meter di ponsel dengan dukungan offline, pembacaan berbantuan OCR, validasi NFC dan laporan manajemen. Kontribusi pada sistem klien.']},
 magicpin:{en:['Magic Pin: Mobile & Web Platform for Collectors','Full-stack contribution to a collector platform: mobile collection tools, maps, real-time communication and image-processing workflows.'],id:['Magic Pin: Platform Mobile & Web untuk Kolektor','Kontribusi full-stack pada platform kolektor: pengelolaan koleksi mobile, peta, komunikasi real-time dan pemrosesan gambar.']},
 '2watuju':{en:['2Watuju: Architecture Portfolio Website with 360° Views','Front-end development of an architecture practice’s profile, project catalogue and Panolens-powered 360° room exploration.'],id:['2Watuju: Website Portofolio Arsitektur dengan Tampilan 360°','Pengembangan front-end profil studio arsitektur, katalog proyek dan penjelajahan ruang 360° berbasis Panolens.']},
 digivass:{en:['DIGIVASS: Mobile Field Survey & Validation System','Mobile survey records, location checks and team management connected to administrative validation and reporting for distributed teams.'],id:['DIGIVASS: Sistem Survei Lapangan & Validasi Data','Catatan survei mobile, pemeriksaan lokasi dan pengelolaan tim yang terhubung dengan validasi serta pelaporan administrasi.']},
 worldofbooth:{en:['World of Booth: Browser Photobooth Experiment','An independent experiment: walk or drive through a small 3D city, find themed booths, take webcam photos and keep them locally.'],id:['World of Booth: Eksperimen Photobooth di Browser','Eksperimen independen: jelajahi kota 3D kecil, temukan booth bertema, ambil foto webcam dan simpan secara lokal.']},
 duzz:{en:['DUZZ: Analog Camera Lab in the Browser','An independent camera experiment with film recipes, a Canvas 2D image pipeline and a photo library kept on the device.'],id:['DUZZ: Laboratorium Kamera Analog di Browser','Eksperimen kamera independen dengan resep film, pemrosesan gambar Canvas 2D dan galeri foto yang tersimpan di perangkat.']},
 ubmstorage:{en:['UBM Storage: Interactive Product Catalogue Website','Front-end development of a store catalogue inside a handheld-console interface, with a browser-based 3D object and custom shaders.'],id:['UBM Storage: Website Katalog Produk Interaktif','Pengembangan front-end katalog toko dalam antarmuka bergaya konsol genggam, dengan objek 3D di browser dan shader khusus.']},
};

// Service or solution pages a case study supports. Experiments without a matching offer stay unlinked.
export const relatedPages={
 sporta:['products/sporta','solutions/sports'],trigon:['solutions/sports','services/website'],phera:['products/phera','solutions/pos'],
 'sinar-sakti-sampoerna':['solutions/logistics','services/website'],'gjls-concept':['services/website','services/api'],
 flamboys:['solutions/roastery','locations/lampung'],sicater:['solutions/field','services/mobile'],magicpin:['services/mobile'],
 '2watuju':['services/website'],digivass:['solutions/field','services/mobile'],ubmstorage:['services/website','locations/lampung'],
};
