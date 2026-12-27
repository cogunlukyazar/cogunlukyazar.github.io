/*
  ÇOĞUNLUK YAZAR · oylama sayfası ayarları
  Bir kez doldur, sonra dokunma: yeni bölümler ve yorum oyları otomatik gelir (data.json).
*/
window.CONFIG = {
  // Supabase bağlantısı (README.md'deki adımlarla doldur). Boş kalırsa site oylaması kapalı olur,
  // sayfa sadece yorum sayılarını gösterir ve butonlar seni bölüme yönlendirir.
  supabase: {
    url: '',      // örn: 'https://abcdxyz.supabase.co'
    anonKey: ''   // Project Settings → API Keys → "publishable" (sb_publishable_…) ya da eski "anon public" anahtarı
  },

  // Otomatik güncelleme
  auto: {
    channelId: 'UC86kLTI8ddtVP-KErzX2XRg',
    series: 'Çalan Koli',
    closeHour: 9,   // oylama her gün bu saatte kapanır (Türkiye saati, akşam 9 için 21)
    minHours: 6     // video bu saate çok yakın atılırsa oylama ertesi güne sarkar
  },

  // İSTEĞE BAĞLI: Instagram anahtarı bağlamazsan yorum sayısını elle yaz (bölüm numarasına göre)
  manualComments: {
    // 4: { instagram: { imza: 6, koru: 9 } }
  },

  // Başlangıç bölümü (sonrakiler otomatik gelir)
  current: {
    series: 'Çalan Koli',
    episode: 4,
    // *yıldız arası* sarı vurgulanır
    question: 'Barış *imzayı* alacak mı, yoksa *teyzeyi* mi koruyacak?',
    recap: 'Kırmızı kapının ardında yaşlı bir teyze onu üç gündür bekliyormuş. Kapı dışarıdan kilitlendi, ev sahibi tapuyu istiyor.',
    image: 'assets/bolum4.jpg',
    // Oylamanın kapanacağı an (Türkiye saati için sonu +03:00 kalsın)
    closesAt: '2026-12-28T09:00:00+03:00',
    options: [
      { id: 'imza', label: 'İMZA' },
      { id: 'koru', label: 'KORU' }
    ],
    videoId: '4SdxIbXxuPo',
    comments: {},
    // Bölümü izle butonları
    watch: {
      youtube: 'https://youtube.com/shorts/4SdxIbXxuPo',
      instagram: 'https://www.instagram.com/cogunlukyazarr/reel/DhdQ93YCqWm/'
    }
  },

  // Geçmiş seçimler (en yeni en üstte)
  history: [
    { episode: 3, question: 'Barış içeri girecek mi, yoksa polisi mi arayacak?', winner: 'GİR', loser: 'POLİS', pct: 100 },
    { episode: 2, question: 'Barış cevap verecek mi, yoksa kaçacak mı?', winner: 'CEVAPLA', loser: 'KAÇ', pct: 75 },
    { episode: 1, question: 'Barış koliyi açacak mı, yoksa teslim mi edecek?', winner: 'AÇ', loser: 'TESLİM', pct: 88 }
  ],

  links: {
    youtube: 'https://www.youtube.com/channel/UC86kLTI8ddtVP-KErzX2XRg',
    instagram: 'https://www.instagram.com/cogunlukyazarr/',
    tiktok: 'https://www.tiktok.com/@cogunlukyazarr'
  }
};
