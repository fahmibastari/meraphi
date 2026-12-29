export const sectors = {
  all: ['All', 'Semua'],
  hotel: ['Hotels', 'Hotel'],
  freight: ['Logistics', 'Logistik'],
  coffee: ['Coffee shops', 'Kedai kopi'],
  property: ['Property', 'Properti'],
  clinic: ['Aesthetic clinics', 'Klinik kecantikan'],
  building: ['Construction', 'Konstruksi'],
  wedding: ['Weddings', 'Pernikahan'],
  law: ['Law firms', 'Firma hukum'],
  swim: ['Swim schools', 'Sekolah renang'],
  garage: ['Automotive', 'Otomotif'],
  scent: ['Fragrance', 'Parfum'],
  tour: ['Travel', 'Wisata'],
  dining: ['Restaurants', 'Restoran'],
  furniture: ['Furniture', 'Furnitur'],
}

export const moods = {
  cinematic: ['Cinematic', 'Sinematik', ['laju', 'timur', 'arus', 'sumi']],
  soft: ['Natural', 'Natural', ['nara', 'sela', 'hening', 'raut']],
  editorial: ['Editorial', 'Editorial', ['lumi', 'nadi', 'sesaat', 'praba']],
  bold: ['Bold', 'Tegas', ['pilar', 'lintas', 'takar']],
  playful: ['Playful', 'Ceria', ['jelajah', 'ciprat', 'misi']],
}
export const moodFor = (code) => Object.keys(moods).find((key) => moods[key][2].includes(code))
export const additions = ['laju', 'nadi', 'timur', 'sumi', 'raut']
export const collection = [
  [
    'laju',
    'Laju Motorworks',
    'garage',
    'A classic coupé restoration told through the driver’s instruments. Change gears and watch the gauges respond.',
    'Restorasi mobil klasik dari balik kemudi. Geser putaran mesin dan pindah gigi untuk menguji panel instrumen.',
  ],
  [
    'nadi',
    'Nadi Parfum',
    'scent',
    'A perfume in three acts. Follow the scent from the first citrus note to the last hint of sandalwood.',
    'Satu parfum, tiga babak. Telusuri perubahan wanginya dari segarnya jeruk hingga hangatnya cendana.',
  ],
  [
    'nara',
    'Nara Asri',
    'property',
    'A home for each stage of life. Compare three illustrated floor plans, from a first home to a larger family house.',
    'Rumah untuk setiap tahap hidup. Bandingkan tiga denah, dari rumah pertama hingga hunian keluarga besar.',
  ],
  [
    'timur',
    'Timur Trips',
    'tour',
    'Cross Bromo before sunrise. Scrub through the trip to find the mountain lookout, the sea of sand and breakfast.',
    'Ke Bromo sebelum fajar. Geser waktu perjalanan dari titik jemput hingga sarapan di lereng gunung.',
  ],
  [
    'sesaat',
    'Sesaat Weddings',
    'wedding',
    'An outdoor wedding told through film photographs. Set your ceremony time and build a timeline for the day.',
    'Pernikahan di taman dalam bingkai foto analog. Pilih waktu upacara dan susun jadwal hari pernikahan.',
  ],
  [
    'sumi',
    'Sumi Robata',
    'dining',
    'A seat by the charcoal grill. Choose your main course and drinks, then preview the bill for your table.',
    'Duduk di tepi panggangan arang. Pilih hidangan utama dan minuman, lalu lihat perkiraan tagihan untuk satu meja.',
  ],
  [
    'sela',
    'Sela Villas',
    'hotel',
    'A quiet retreat in Bali. Compare two rooms and plan the cost of a stay.',
    'Vila di Bali dengan suasana tenang. Bandingkan dua tipe kamar dan hitung biaya menginap.',
  ],
  [
    'pilar',
    'Pilar Konstruksi',
    'building',
    'Follow a warehouse build from groundwork to handover through a field journal and project timeline.',
    'Ikuti pembangunan gudang dari pekerjaan tanah hingga serah terima lewat jurnal proyek interaktif.',
  ],
  [
    'raut',
    'Raut Studio',
    'furniture',
    'One chair, two textiles. Switch the upholstery and check the dimensions before placing it in your reading nook.',
    'Satu kursi, dua bahan. Ganti pelapis dan periksa ukurannya untuk sudut baca di rumahmu.',
  ],
  [
    'lumi',
    'Lumi Skin Studio',
    'clinic',
    'A calm clinic visit. Explore the space and try choosing an appointment without sharing personal details.',
    'Kunjungi ruang klinik dan coba pilih jadwal konsultasi tanpa memasukkan data pribadi.',
  ],
  [
    'lintas',
    'Lintas Kargo',
    'freight',
    'A freight desk for businesses. Pick a route, check the transit time and estimate the cost.',
    'Meja pengiriman untuk bisnis. Pilih rute, cek lama perjalanan dan hitung perkiraan ongkir.',
  ],
  [
    'praba',
    'Praba & Rekan',
    'law',
    'From a business question to the right practice area. Create an agenda for a first conversation.',
    'Dari pertanyaan bisnis ke bidang layanan. Pilih topik dan siapkan agenda untuk pertemuan pertama.',
  ],
  [
    'misi',
    'Trigon / Misi',
    'swim',
    'A 16-bit pool adventure. Pick a swimming goal and race a duck down the lanes.',
    'Petualangan kolam 16-bit. Pilih target latihan dan ajak si bebek balapan di lintasan.',
  ],
  [
    'takar',
    'Takar Coffee',
    'coffee',
    'A coffee counter in bold blue and yellow. Find a house blend by taste and see how to brew it.',
    'Kedai biru dan kuning. Temukan kopi sesuai selera dan lihat cara menyeduhnya.',
  ],
  [
    'arus',
    'Trigon / Arus',
    'swim',
    'An underwater opening leads to a close look at how a swimmer moves.',
    'Dari permukaan kolam ke bawah air, lalu amati teknik renang lewat penanda gerak.',
  ],
  [
    'hening',
    'Trigon / Hening',
    'swim',
    'A photo essay for hesitant swimmers. Meet the coach before choosing a class.',
    'Esai foto bagi yang masih ragu masuk air. Kenali pelatih sebelum memilih kelas.',
  ],
  [
    'ciprat',
    'Trigon / Ciprat',
    'swim',
    'A family scrapbook of first lessons, playful illustrations and a swim quiz.',
    'Album keluarga berisi cerita latihan pertama, ilustrasi ceria dan kuis gaya renang.',
  ],
  [
    'jelajah',
    'Trigon / Jelajah',
    'swim',
    'Vintage travel posters turn a search for a nearby pool into a trip across town.',
    'Poster wisata lawas mengajak pengunjung menjelajahi kota untuk menemukan kolam terdekat.',
  ],
].map(([id, name, sector, en, idText]) => ({ id, name, sector, en, idText }))

export const localDemos = collection.filter((c) => c.sector !== 'swim')
export const catalogRoutes = ['concepts', ...localDemos.map((c) => 'concepts/' + c.id)]
export const catalogSeo = {
  en: [
    'Company Website Concept Catalog',
    'Explore interactive company website concepts by industry or visual style. Save your favourites and discuss your selection with Meraphi.',
  ],
  id: [
    'Katalog Konsep Website Perusahaan',
    'Cari inspirasi website perusahaan berdasarkan sektor atau gaya visual. Coba demonya, simpan favoritmu dan diskusikan pilihanmu dengan Meraphi.',
  ],
}
export function demoSeo(locale, route) {
  const item = localDemos.find((c) => route === 'concepts/' + c.id)
  if (!item) return catalogSeo[locale]
  return [
    item.name + (locale === 'id' ? ' — Demo website' : ' — Website demo'),
    locale === 'id' ? item.idText : item.en,
  ]
}
