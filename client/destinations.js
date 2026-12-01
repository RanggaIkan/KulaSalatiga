// client/destinations.js
// Single source of truth for KulaSalatiga catalog cards, detail modal, and pure filter/escape helpers.

export const DESTINATIONS = [
  {
    id: 'mata-air-senjoyo',
    category: 'alam',
    title: 'Mata Air Senjoyo',
    image: 'assets/mata-air-senjoyo.webp',
    alt: 'Mata Air Senjoyo Salatiga',
    badgeLeft: '🌿 Mata Air Alami',
    badgeLeftTone: 'gold',
    badgeRight: 'Gratis',
    badgeRightTone: 'green',
    rating: '4.8',
    reviews: '1.4k Ulasan',
    cardHours: '06.00 - 17.30 WIB',
    openingHours: '06.00 - 17.30 WIB',
    bestTime: 'Pagi hari (06.00 - 09.00 WIB) saat udara segar dan air masih tenang',
    location: 'Tingkir, Perbatasan Salatiga',
    shortDescription:
      'Pemandian sumber mata air jernih dengan pohon beringin raksasa ratusan tahun dan ribuan ikan jinak yang bisa diajak berenang.',
    fullDescription:
      'Sumber mata air alami yang sangat jernih di bawah naungan pohon beringin raksasa berusia ratusan tahun. Terdapat ribuan ikan mas dan nila jinak yang hidup bebas, cocok untuk berenang alami, terapi ikan, dan piknik keluarga.',
    tags: ['Berenang Alami', 'Spot Keluarga'],
    priceLabel: 'Parkir',
    cardPrice: 'Rp 3.000 - 5.000',
    priceRange: 'Tiket Gratis (Parkir Motor Rp 3.000, Mobil Rp 5.000)',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Mata+Air+Senjoyo+Salatiga',
    aiPrompt: 'Info tiket, waktu terbaik renang bersama ikan, dan rute ke Mata Air Senjoyo Salatiga',
    ctaTone: 'green',
  },
  {
    id: 'pohon-pengantin-pulutan',
    category: 'alam',
    title: 'Pohon Pengantin Pulutan',
    image: 'assets/pohon-pengantin.webp',
    alt: 'Pohon Pengantin Pulutan Salatiga',
    badgeLeft: '🌾 Sawah & Senja',
    badgeLeftTone: 'gold',
    badgeRight: 'Spot Senja',
    badgeRightTone: 'amber',
    rating: '4.7',
    reviews: '850 Ulasan',
    cardHours: '16.00 - 18.00 (Golden Hour)',
    openingHours: 'Terbuka 24 Jam (Area persawahan terbuka)',
    bestTime: 'Golden Hour / Senja (16.00 - 18.00 WIB) untuk foto siluet sunset',
    location: 'Pulutan, Sidorejo, Salatiga',
    shortDescription:
      'Pohon tunggal artistik di pematang sawah hijau dengan panorama siluet Gunung Merbabu saat matahari terbenam.',
    fullDescription:
      'Pohon tunggal artistik berbatang meliuk di tengah pematang sawah hijau dengan latar belakang siluet megah Gunung Merbabu. Dipercaya oleh masyarakat lokal sebagai simbol cinta abadi dan kesetiaan.',
    tags: ['Fotografi', 'Sunset Merbabu'],
    priceLabel: 'Biaya',
    cardPrice: 'Gratis / Sukarela',
    priceRange: 'Gratis / Sukarela',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Pohon+Pengantin+Pulutan+Salatiga',
    aiPrompt: 'Mitos romantis dan tips foto golden hour di Pohon Pengantin Salatiga',
    ctaTone: 'green',
  },
  {
    id: 'taman-pemandian-kalitaman',
    category: 'alam',
    title: 'Taman Pemandian Kalitaman',
    image: 'assets/kalitaman-pemandian.webp',
    alt: 'Taman Pemandian Kalitaman Salatiga',
    badgeLeft: '🏛️ Kolam Heritage',
    badgeLeftTone: 'gold',
    badgeRight: 'Rp 5.000',
    badgeRightTone: 'green',
    rating: '4.6',
    reviews: '920 Ulasan',
    cardHours: '05.00 - 17.00 WIB',
    openingHours: '05.00 - 17.00 WIB',
    bestTime: 'Pagi hari (05.00 - 08.00 WIB), favorit warga untuk olahraga renang',
    location: 'Sidorejo Lor, Salatiga',
    shortDescription:
      'Kolam renang bersejarah di pusat kota dengan sirkulasi air mata air alami tanpa kaporit yang dingin dan segar.',
    fullDescription:
      'Kolam pemandian legendaris heritage di jantung Kota Salatiga. Airnya mengalir langsung dari sumber mata air alami tanpa kaporit sehingga terasa dingin, bersih, dan menyegarkan.',
    tags: ['Bebas Kaporit', 'Olahraga Pagi'],
    priceLabel: 'Tiket Masuk',
    cardPrice: 'Rp 5.000 / orang',
    priceRange: 'Rp 5.000 / orang',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Pemandian+Kalitaman+Salatiga',
    aiPrompt: 'Info tiket, kedalaman kolam, dan fasilitas di Pemandian Kalitaman Salatiga',
    ctaTone: 'green',
  },
  {
    id: 'wedang-ronde-jago',
    category: 'kuliner',
    title: 'Wedang Ronde Jago',
    image: 'assets/wedang-ronde-jago.webp',
    alt: 'Wedang Ronde Jago Salatiga',
    badgeLeft: '🥣 Wedang Hangat',
    badgeLeftTone: 'terracotta',
    badgeRight: 'Legendaris 1964',
    badgeRightTone: 'terracotta',
    rating: '4.9',
    reviews: '3.2k Ulasan',
    cardHours: '13.00 - 21.30 WIB',
    openingHours: '13.00 - 21.30 WIB',
    bestTime: 'Sore hingga malam hari saat hawa dingin Salatiga mulai turun',
    location: 'Kompleks Pasar Raya Salatiga',
    shortDescription:
      'Racikan kuah jahe wangi penghangat malam dengan bulatan ronde sekoteng, kacang gurih, dan kulit jeruk kering.',
    fullDescription:
      'Kuliner legendaris sejak 1964 dengan kuah jahe hangat wangi pekat, isian ronde kenyal berisi kacang tanah manis gurih, ronde sekoteng warna-warni, manisan kulit jeruk kering, agar-agar, dan kacang sangrai renyah. Tersedia juga varian Ronde Kering.',
    tags: ['Ronde Sekoteng', 'Ronde Kering'],
    priceLabel: 'Harga Mulai',
    cardPrice: 'Rp 10.000 - 18.000',
    priceRange: 'Rp 10.000 - Rp 18.000 / porsi',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Wedang+Ronde+Jago+Salatiga',
    aiPrompt: 'Daftar menu lengkap di Ronde Jago Salatiga dan rekomendasinya',
    ctaTone: 'terracotta',
  },
  {
    id: 'tumpang-koyor-mbah-unggung',
    category: 'kuliner',
    title: 'Tumpang Koyor Mbah Unggung',
    image: 'assets/tumpang-koyor.webp',
    alt: 'Tumpang Koyor Mbah Unggung Salatiga',
    badgeLeft: '🍛 Sarapan Khas',
    badgeLeftTone: 'orange',
    badgeRight: 'Khas Otentik',
    badgeRightTone: 'amber',
    rating: '4.8',
    reviews: '1.8k Ulasan',
    cardHours: '06.00 - 13.00 WIB',
    openingHours: '06.00 - 13.00 WIB',
    bestTime: 'Pagi hari (06.30 - 09.00 WIB) untuk sarapan otentik selagi lengkap',
    location: 'Jl. Nakula Sadewa, Sidorejo',
    shortDescription:
      'Kuah sambal tempe semangit gurih berempah dengan potongan koyor (urat sapi) tebal yang dimasak hingga lembut lumer.',
    fullDescription:
      'Sambal tumpang berbahan dasar tempe semangit berkuah santan gurih dengan rempah kencur dan daun salam, disajikan bersama potongan koyor (urat sapi) tebal empuk lumer. Nikmat dipadukan dengan bubur beras hangat, nasi liwet, atau krecek tahu.',
    tags: ['Koyor Sapi Empuk', 'Tempe Semangit'],
    priceLabel: 'Harga Porsi',
    cardPrice: 'Rp 15.000 - 30.000',
    priceRange: 'Rp 15.000 - Rp 30.000 / porsi',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Tumpang+Koyor+Mbah+Unggung+Salatiga',
    aiPrompt: 'Rekomendasi porsi sarapan Tumpang Koyor Mbah Unggung Salatiga dan tips datangnya',
    ctaTone: 'green',
  },
  {
    id: 'sate-sapi-suruh',
    category: 'kuliner',
    title: 'Sate Sapi Suruh',
    image: 'assets/sate-sapi-suruh.webp',
    alt: 'Sate Sapi Suruh Salatiga',
    badgeLeft: '🍢 Sate Daging Sapi',
    badgeLeftTone: 'terracotta',
    badgeRight: 'Favorit Turis',
    badgeRightTone: 'terracotta',
    rating: '4.8',
    reviews: '2.1k Ulasan',
    cardHours: '10.00 - 21.30 WIB',
    openingHours: '10.00 - 21.30 WIB',
    bestTime: 'Makan siang atau makan malam (12.00 - 20.00 WIB)',
    location: 'Jl. Jend. Sudirman, Salatiga',
    shortDescription:
      'Potongan daging sapi tanpa lemak yang dimarinasi rempah manis gurih, disajikan dengan bumbu kacang lembut dan lontong.',
    fullDescription:
      'Sate daging sapi empuk tanpa lemak yang dimarinasi bumbu rempah manis gurih khas Jawa, lalu disiram bumbu kacang lembut beraroma kayu manis dan kecap manis bersama potongan lontong hangat.',
    tags: ['Bumbu Rempah Manis', 'Daging Empuk'],
    priceLabel: 'Harga / 10 Tusuk',
    cardPrice: 'Rp 35.000 - 50.000',
    priceRange: 'Rp 35.000 - Rp 50.000 / 10 tusuk',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Sate+Sapi+Suruh+Salatiga',
    aiPrompt: 'Harga satu porsi Sate Sapi Suruh dan menu kuah yang enak di sana',
    ctaTone: 'terracotta',
  },
  {
    id: 'gethuk-kethek-salatiga',
    category: 'underrated',
    title: 'Gethuk Kethek Salatiga',
    image: 'assets/gethuk-kethek.webp',
    alt: 'Gethuk Kethek Salatiga',
    badgeLeft: '✨ Hidden Gem Kuliner',
    badgeLeftTone: 'gold',
    badgeRight: 'Lumer Hangat',
    badgeRightTone: 'amber',
    rating: '4.9',
    reviews: '1.1k Ulasan',
    cardHours: '07.30 - 15.00 (Cepat Habis)',
    openingHours: '07.30 - 15.00 WIB (Sering habis lebih awal)',
    bestTime: 'Pagi sebelum pukul 13.00 WIB agar kebagian gethuk yang masih hangat',
    location: 'Jl. Argotunggal, Kutowinangun',
    shortDescription:
      'Olahan singkong kukus super lembut dan lumer tanpa pengawet, ditaburi parutan kelapa gurih segar. Wajib pesan sebelum jam 1 siang!',
    fullDescription:
      'Kudapan tradisional berbahan singkong kukus pulen yang dihaluskan hingga super lumer di mulut tanpa bahan pengawet, disajikan dengan taburan parutan kelapa segar gurih.',
    tags: ['Oleh-oleh Alami', 'Singkong Lumer'],
    priceLabel: 'Harga / Kotak',
    cardPrice: 'Rp 17.000 - 25.000',
    priceRange: 'Rp 17.000 - Rp 25.000 / kotak',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Gethuk+Kethek+Salatiga',
    aiPrompt: 'Tips beli Gethuk Kethek Salatiga agar dapat yang fresh dan hangat',
    ctaTone: 'green',
  },
  {
    id: 'soto-esto-kerupuk-karak',
    category: 'underrated',
    title: 'Soto Esto Kerupuk Karak',
    image: 'assets/soto-esto-salatiga.webp',
    alt: 'Soto Esto Kuah Santan Salatiga',
    badgeLeft: '✨ Soto Santan Khas',
    badgeLeftTone: 'gold',
    badgeRight: 'Legendaris Bus Esto',
    badgeRightTone: 'green',
    rating: '4.8',
    reviews: '1.6k Ulasan',
    cardHours: '06.00 - 12.00 WIB',
    openingHours: '06.00 - 12.00 WIB',
    bestTime: 'Sarapan pagi (06.30 - 10.00 WIB) sebelum kuah habis',
    location: 'Jl. Langensuko (Dekat Kantor Pos)',
    shortDescription:
      'Soto ayam kuah santan kuning gurih dengan taburan suwiran ayam kampung dan kerupuk karak (nasi kering) yang renyah.',
    fullDescription:
      'Soto ayam berkuah santan kuning gurih lembut peninggalan era garasi Bus Esto sejak tahun 1940-an. Ciri khasnya berupa taburan remahan kerupuk karak (kerupuk beras renyah) yang disiram kuah hangat.',
    tags: ['Kuah Santan Kuning', 'Kerupuk Karak'],
    priceLabel: 'Harga / Porsi',
    cardPrice: 'Rp 14.000 - 22.000',
    priceRange: 'Rp 14.000 - Rp 22.000 / mangkuk',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Soto+Esto+Salatiga',
    aiPrompt: 'Kenapa dinamakan Soto Esto dan apa keunikan kerupuk karaknya?',
    ctaTone: 'green',
  },
  {
    id: 'kedai-kafe-lereng-jls',
    category: 'underrated',
    title: 'Kedai & Kafe Lereng JLS',
    image: 'assets/kedai-kafe.webp',
    alt: 'Kedai dan Kafe Lereng JLS View Merbabu',
    badgeLeft: '✨ Spot Senja & Kopi',
    badgeLeftTone: 'gold',
    badgeRight: 'View 3 Gunung',
    badgeRightTone: 'green',
    rating: '4.8',
    reviews: '740 Ulasan',
    cardHours: '14.00 - 22.00 WIB',
    openingHours: '14.00 - 22.00 WIB',
    bestTime: 'Sore menjelang senja (16.00 - 18.30 WIB) saat udara sejuk dan gunung terlihat jelas',
    location: 'Jalur Lingkar Salatiga (JLS)',
    shortDescription:
      'Deretan tempat ngopi outdoor di pinggir sawah dengan panorama Gunung Merbabu, Telomoyo, dan Gajah Mungkur berudara dingin.',
    fullDescription:
      'Deretan spot ngopi santai outdoor di tepi sawah kawasan Jalur Lingkar Salatiga (seperti Kafe Langit Senja dan Sokowolu Coffee) dengan pemandangan langsung tiga gunung sekaligus: Merbabu, Telomoyo, dan Gajah Mungkur.',
    tags: ['View Merbabu', 'Kopi Tubruk & Tempe'],
    priceLabel: 'Harga Menu',
    cardPrice: 'Rp 15.000 - 35.000',
    priceRange: 'Rp 15.000 - Rp 35.000',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Kafe+Jalur+Lingkar+Salatiga',
    aiPrompt: 'Rekomendasi kafe di Jalur Lingkar Salatiga (JLS) dengan view sunset paling bagus',
    ctaTone: 'green',
  },
];

export function escapeHTML(str = '') {
  return String(str).replace(/[&<>'"]/g, (tag) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#39;',
    '"': '&quot;',
  }[tag] || tag));
}

export function filterDestinations(destinations = DESTINATIONS, category = 'all', query = '') {
  const normalizedCat = String(category || 'all').toLowerCase();
  const normalizedQuery = String(query || '').trim().toLowerCase();

  return destinations.filter((spot) => {
    const matchesCategory = normalizedCat === 'all' || spot.category === normalizedCat;
    if (!matchesCategory) return false;
    if (!normalizedQuery) return true;

    const searchable = [
      spot.title,
      spot.location,
      spot.shortDescription,
      spot.fullDescription,
      spot.badgeLeft,
      spot.badgeRight,
      ...(spot.tags || []),
    ]
      .join(' ')
      .toLowerCase();

    return searchable.includes(normalizedQuery);
  });
}

export function buildMultimodalHistoryTurn(fileType, fileName, promptText = '') {
  const safeName = String(fileName || 'lampiran').trim();
  const cleanPrompt = String(promptText || '').trim();
  const labelMap = {
    image: 'gambar',
    document: 'dokumen',
    audio: 'audio',
  };
  const typeLabel = labelMap[fileType] || 'file';
  return cleanPrompt
    ? `[Ngirim file ${typeLabel}: ${safeName}] ${cleanPrompt}`
    : `[Ngirim file ${typeLabel}: ${safeName}]`;
}
