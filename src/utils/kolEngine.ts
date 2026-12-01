import type {
  CalculatedKolMetrics,
  CampaignInputForm,
  KolProfile,
  PerformanceWeights,
  SentimentType,
  SocialPlatform,
  ValidationCheckItem,
} from '../types/kol';

// Kamus leksikon sentimen Bahasa Indonesia (lokal, tanpa API eksternal)
const POSITIVE_WORDS: Record<string, number> = {
  bagus: 0.75,
  keren: 0.8,
  cocok: 0.85,
  suka: 0.7,
  cinta: 0.9,
  recommended: 0.9,
  rekomendasi: 0.85,
  worth: 0.8,
  mantap: 0.8,
  juara: 0.85,
  halus: 0.7,
  ringan: 0.65,
  wangi: 0.7,
  nyaman: 0.75,
  jujur: 0.8,
  informatif: 0.8,
  jelas: 0.7,
  rapi: 0.65,
  estetik: 0.75,
  elegan: 0.75,
  terbaik: 0.9,
  ampuh: 0.85,
  glowing: 0.8,
  lembut: 0.7,
  enak: 0.8,
  nagih: 0.8,
  cepat: 0.65,
  ramah: 0.7,
  asli: 0.65,
  berkualitas: 0.85,
  puas: 0.85,
  langganan: 0.8,
  beli: 0.55,
  checkout: 0.65,
  keranjang: 0.55,
  favorit: 0.85,
  racun: 0.6, // istilah positif belanja Indonesia ("racun banget")
  membantu: 0.75,
  terbukti: 0.8,
  oke: 0.5,
  aman: 0.65,
};

const NEGATIVE_WORDS: Record<string, number> = {
  jelek: 0.85,
  buruk: 0.85,
  kecewa: 0.9,
  mahal: 0.65,
  overpriced: 0.8,
  bohong: 0.95,
  palsu: 0.95,
  tipu: 0.95,
  gimmick: 0.75,
  lengket: 0.65,
  bau: 0.7,
  iritasi: 0.9,
  breakout: 0.85,
  lama: 0.6,
  lambat: 0.7,
  rusak: 0.9,
  bocor: 0.8,
  kurang: 0.55,
  rugi: 0.85,
  nyesel: 0.9,
  menyesal: 0.9,
  aneh: 0.6,
  norak: 0.7,
  membosankan: 0.75,
  lebay: 0.65,
  ribet: 0.65,
  panas: 0.55,
  kasar: 0.7,
  mengecewakan: 0.9,
  zonk: 0.9,
  endorse: 0.35,
  berlebihan: 0.65,
};

const NEGATION_WORDS = new Set(['tidak', 'nggak', 'enggak', 'gak', 'ga', 'kurang', 'bukan', 'belum', 'jangan']);
const INTENSIFIERS = new Set(['sangat', 'banget', 'sekali', 'beneran', 'super', 'parah', 'terlalu', 'paling']);

const TOPIC_KEYWORDS: Array<{ topic: string; keywords: string[] }> = [
  {
    topic: 'Kualitas Produk',
    keywords: ['kualitas', 'tekstur', 'ringan', 'halus', 'lembut', 'ampuh', 'glowing', 'enak', 'bahan', 'hasil', 'awet', 'wangi', 'lengket', 'iritasi'],
  },
  {
    topic: 'Harga & Nilai',
    keywords: ['harga', 'mahal', 'murah', 'worth', 'diskon', 'promo', 'budget', 'terjangkau', 'overpriced', 'rugi'],
  },
  {
    topic: 'Niat Pembelian',
    keywords: ['beli', 'checkout', 'keranjang', 'order', 'cobain', 'coba', 'langganan', 'wishlist', 'link', 'racun'],
  },
  {
    topic: 'Kredibilitas Konten',
    keywords: ['jujur', 'review', 'informatif', 'jelas', 'detail', 'estetik', 'endorse', 'gimmick', 'lebay', 'percaya'],
  },
  {
    topic: 'Pengiriman & Layanan',
    keywords: ['kirim', 'pengiriman', 'paket', 'packing', 'admin', 'cs', 'respon', 'lama', 'cepat', 'bocor'],
  },
];

const SPAM_PATTERNS: Array<{ regex: RegExp; reason: string }> = [
  { regex: /(cek\s*bio|link\s*di\s*bio|klik\s*profil|mampir\s*ig)/i, reason: 'Tautan promosi eksternal / pengalihan profil' },
  { regex: /(folback|follback|follow\s*back|lfl|fff|lb\s*dong|sfs)/i, reason: 'Pola engagement pod / minta timbal balik pengikut' },
  { regex: /(slot|gacor|maxwin|jackpot|togel|pinjol|dana\s*cepat|cair\s*kilat)/i, reason: 'Kata kunci spam terlarang / promosi ilegal' },
  { regex: /(dm\s*for\s*collab|paid\s*promote\s*murah|jual\s*followers|jasa\s*tambah)/i, reason: 'Penawaran jasa bot / akun komersial otomatis' },
  { regex: /(giveaway|bagi\s*bagi\s*uang|saldo\s*gratis|dana\s*kaget)/i, reason: 'Pemburu giveaway / bot komentar undian' },
  { regex: /^(nice|keren|mantap|wow|first|hadir|👍+|🔥+|❤️+)$/i, reason: 'Komentar generik satu kata / banjir emoji bot' },
];

export function detectSpamComment(author: string, text: string): { isSpam: boolean; spamReason?: string } {
  const cleanText = text.trim();
  if (cleanText.length < 4) {
    return { isSpam: true, spamReason: 'Komentar terlalu singkat (indikasi akun otomatis)' };
  }

  for (const pattern of SPAM_PATTERNS) {
    if (pattern.regex.test(cleanText)) {
      return { isSpam: true, spamReason: pattern.reason };
    }
  }

  // Deteksi pola username bot (banyak angka acak atau kata promo)
  if (/\d{5,}/.test(author) || /(promo|shop_id|bot|giveaway|real_akun)/i.test(author)) {
    return { isSpam: true, spamReason: 'Pola nama akun mencurigakan (angka acak / akun kloning)' };
  }

  // Deteksi banjir emoji berulang (>= 5 emoji tanpa substansi)
  const emojiMatches = cleanText.match(/[\u{1F300}-\u{1FAFF}]/gu) ?? [];
  const words = cleanText.replace(/[\u{1F300}-\u{1FAFF}]/gu, '').trim().split(/\s+/).filter(Boolean);
  if (emojiMatches.length >= 5 && words.length <= 2) {
    return { isSpam: true, spamReason: 'Banjir emoji tanpa konteks percakapan' };
  }

  return { isSpam: false };
}

export interface LocalSentimentResult {
  sentiment: SentimentType;
  score: number; // -1 to 1
  confidence: number; // 55 to 98
  topics: string[];
  matchedSignals: string[];
}

export function analyzeIndonesianSentiment(text: string): LocalSentimentResult {
  const normalized = text
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const tokens = normalized.split(' ').filter(Boolean);
  let totalScore = 0;
  let signalCount = 0;
  const matchedSignals: string[] = [];

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    const prev = i > 0 ? tokens[i - 1] : '';
    const prev2 = i > 1 ? tokens[i - 2] : '';

    const isNegated = NEGATION_WORDS.has(prev) || NEGATION_WORDS.has(prev2);
    const hasIntensifier = INTENSIFIERS.has(prev) || (i + 1 < tokens.length && INTENSIFIERS.has(tokens[i + 1]));
    const multiplier = hasIntensifier ? 1.25 : 1.0;

    if (POSITIVE_WORDS[token] !== undefined) {
      const val = POSITIVE_WORDS[token] * multiplier;
      if (isNegated) {
        totalScore -= val * 0.9;
        matchedSignals.push(`negasi + "${token}"`);
      } else {
        totalScore += val;
        matchedSignals.push(`+"${token}"`);
      }
      signalCount++;
    } else if (NEGATIVE_WORDS[token] !== undefined) {
      const val = NEGATIVE_WORDS[token] * multiplier;
      if (isNegated) {
        totalScore += val * 0.55;
        matchedSignals.push(`negasi + "${token}"`);
      } else {
        totalScore -= val;
        matchedSignals.push(`-"${token}"`);
      }
      signalCount++;
    }
  }

  // Clamp -1..1
  const clampedScore = signalCount > 0 ? Math.max(-1, Math.min(1, totalScore / Math.max(1, Math.sqrt(signalCount)))) : 0;

  let sentiment: SentimentType = 'Netral';
  if (clampedScore >= 0.18) {
    sentiment = 'Positif';
  } else if (clampedScore <= -0.18) {
    sentiment = 'Negatif';
  }

  const confidence = Math.min(
    97,
    Math.round(62 + Math.abs(clampedScore) * 26 + Math.min(signalCount, 4) * 3)
  );

  const detectedTopics = TOPIC_KEYWORDS.filter((entry) =>
    entry.keywords.some((kw) => normalized.includes(kw))
  ).map((entry) => entry.topic);

  if (detectedTopics.length === 0) {
    detectedTopics.push('Diskusi Umum');
  }

  return {
    sentiment,
    score: Number(clampedScore.toFixed(2)),
    confidence,
    topics: detectedTopics.slice(0, 3),
    matchedSignals: matchedSignals.slice(0, 4),
  };
}

export function validateKolAccount(
  username: string,
  platform: SocialPlatform,
  followers: number,
  engagementRate: number,
  accountAgeMonths: number,
  postsPerWeek: number,
  followerSpikeDetected: boolean
): ValidationCheckItem[] {
  const cleanHandle = username.trim().replace(/^@/, '');
  const handleValid = /^[a-zA-Z0-9._]{3,30}$/.test(cleanHandle);
  const erHealthy =
    platform === 'TikTok'
      ? engagementRate >= 2.2 && engagementRate <= 18
      : platform === 'YouTube'
        ? engagementRate >= 1.5 && engagementRate <= 14
        : engagementRate >= 1.4 && engagementRate <= 12;

  return [
    {
      id: 'handle_format',
      label: 'Format Handle & Identitas Akun',
      passed: handleValid,
      detail: handleValid
        ? `Handle @${cleanHandle} memenuhi standar penamaan ${platform}.`
        : 'Format username mengandung karakter tidak standar atau terlalu pendek.',
    },
    {
      id: 'account_maturity',
      label: 'Usia & Kematangan Akun',
      passed: accountAgeMonths >= 12,
      detail:
        accountAgeMonths >= 12
          ? `Akun aktif selama ${accountAgeMonths} bulan dengan histori konten konsisten.`
          : `Akun relatif baru (${accountAgeMonths} bulan), perlu pemantauan stabilitas.`,
    },
    {
      id: 'posting_cadence',
      label: 'Konsistensi Frekuensi Unggahan',
      passed: postsPerWeek >= 2,
      detail:
        postsPerWeek >= 2
          ? `Rata-rata ${postsPerWeek} unggahan per minggu menjaga retensi algoritma.`
          : `Frekuensi rendah (${postsPerWeek}x/minggu), berisiko menurunkan jangkauan organik.`,
    },
    {
      id: 'er_anomaly',
      label: 'Kewajaran Rasio Interaksi (ER)',
      passed: erHealthy,
      detail: erHealthy
        ? `Engagement rate ${engagementRate.toFixed(2)}% berada pada rentang organik wajar untuk ${platform}.`
        : `Engagement rate ${engagementRate.toFixed(2)}% di luar rentang normal kategori — indikasi pod atau audiens pasif.`,
    },
    {
      id: 'follower_growth_check',
      label: 'Pemeriksaan Lonjakan Pengikut Mendadak',
      passed: !followerSpikeDetected && followers >= 5000,
      detail: !followerSpikeDetected
        ? 'Pertumbuhan pengikut 6 bulan terakhir stabil tanpa lonjakan artifisial.'
        : 'Terdeteksi lonjakan pengikut tidak wajar dalam 14 hari terakhir (perlu filter audiens).',
    },
  ];
}

export function calculateKolMetrics(
  kol: KolProfile,
  weights: PerformanceWeights,
  strictSpamFilter: boolean
): CalculatedKolMetrics {
  const spamComments = kol.comments.filter((c) => c.isSpam);
  const cleanComments = kol.comments.filter((c) => !c.isSpam);
  const activeComments = strictSpamFilter ? cleanComments : kol.comments;

  const totalCommentsCount = Math.max(1, kol.comments.length);
  const cleanDataRatioPct = Math.round((cleanComments.length / totalCommentsCount) * 100);

  // Jika filter spam ketat aktif, engagement rate disesuaikan dari rasio interaksi bersih + penalti bot
  const spamRatio = spamComments.length / totalCommentsCount;
  const activeEngagementRate = strictSpamFilter
    ? Number((kol.rawEngagementRate * (1 - spamRatio * 0.65)).toFixed(2))
    : kol.rawEngagementRate;

  const positiveCount = activeComments.filter((c) => c.sentiment === 'Positif').length;
  const neutralCount = activeComments.filter((c) => c.sentiment === 'Netral').length;
  const negativeCount = activeComments.filter((c) => c.sentiment === 'Negatif').length;
  const activeTotal = Math.max(1, activeComments.length);

  const positiveSentimentPct = Math.round((positiveCount / activeTotal) * 100);
  const negativeSentimentPct = Math.round((negativeCount / activeTotal) * 100);
  const neutralSentimentPct = Math.max(0, 100 - positiveSentimentPct - negativeSentimentPct);

  const avgSentimentScore =
    activeComments.reduce((sum, c) => sum + c.sentimentScore, 0) / activeTotal;

  // Normalisasi sub-skor 0-100
  const erRatioToBenchmark = activeEngagementRate / Math.max(0.5, kol.categoryBenchmarkEr);
  const engagementScore = Math.min(100, Math.round(erRatioToBenchmark * 62));

  const authenticityScore = Math.min(
    100,
    Math.round(
      kol.audience.realFollowerPct * 0.65 +
        kol.audience.engagementAuthenticityIndex * 0.35 -
        (strictSpamFilter ? 0 : spamRatio * 12)
    )
  );

  const sentimentScore = Math.min(
    100,
    Math.max(15, Math.round(positiveSentimentPct * 0.85 + neutralSentimentPct * 0.35 - negativeSentimentPct * 0.5))
  );

  const relevanceScore = kol.contentRelevanceScore;
  const conversionScore = kol.conversionPotentialScore;

  const weightSum = Math.max(
    1,
    weights.engagement + weights.authenticity + weights.sentiment + weights.relevance + weights.conversion
  );

  const compositeScore = Math.round(
    (engagementScore * weights.engagement +
      authenticityScore * weights.authenticity +
      sentimentScore * weights.sentiment +
      relevanceScore * weights.relevance +
      conversionScore * weights.conversion) /
      weightSum
  );

  let tierLabel = 'Tier C · Perlu Evaluasi';
  let recommendationSummary =
    'Perlu negosiasi ulang berbasis performa dan pembersihan audiens sebelum aktivasi penuh.';
  if (compositeScore >= 84) {
    tierLabel = 'Tier A · Sangat Direkomendasikan';
    recommendationSummary =
      'Kualitas audiens sangat autentik, sentimen positif kuat, dan efisiensi biaya sangat kompetitif untuk skala utama.';
  } else if (compositeScore >= 70) {
    tierLabel = 'Tier B · Direkomendasikan';
    recommendationSummary =
      'Performa solid dengan keseimbangan jangkauan dan kepercayaan audiens yang baik untuk kampanye tematik.';
  } else if (compositeScore < 55) {
    tierLabel = 'Tier D · Risiko Tinggi';
    recommendationSummary =
      'Indikasi spam komentar dan proporsi akun tidak aktif tinggi. Disarankan mencari alternatif KOL lain.';
  }

  const totalInteractionsPerPost = Math.max(
    100,
    Math.round((kol.followers * activeEngagementRate) / 100)
  );
  const estimatedCpeIdr = Math.round(kol.estimatedFeeIdr / totalInteractionsPerPost);
  const estimatedCpmIdr = Math.round((kol.estimatedFeeIdr / Math.max(1000, kol.estimatedReach)) * 1000);
  // Estimated Media Value (EMV) berbasis jangkauan bersih & interaksi
  const estimatedEmvIdr = Math.round(
    kol.estimatedReach * 115 + totalInteractionsPerPost * 2600 + kol.avgShares * 4500
  );
  const projectedRoiMultiple = Number((estimatedEmvIdr / Math.max(1, kol.estimatedFeeIdr)).toFixed(2));

  const negotiationLow = Math.round((kol.estimatedFeeIdr * (compositeScore >= 80 ? 0.9 : 0.72)) / 100000) * 100000;
  const negotiationHigh = Math.round((kol.estimatedFeeIdr * (compositeScore >= 80 ? 1.02 : 0.88)) / 100000) * 100000;

  const topFormat = [...kol.contentFormats].sort((a, b) => b.avgEr - a.avgEr)[0];

  const actionableRecommendations: string[] = [
    `Prioritaskan format ${topFormat?.format ?? 'Video Pendek'} yang mencatat rata-rata ER ${topFormat?.avgEr.toFixed(1) ?? activeEngagementRate}% pada audiens ${kol.niche}.`,
    `Jadwalkan penayangan pada jam puncak audiens (${kol.optimalPostingHours.join(' dan ')} WIB) untuk memaksimalkan jangkauan organik awal.`,
    `Tetapkan rentang negosiasi tarif di ${formatRupiah(negotiationLow)} – ${formatRupiah(negotiationHigh)} dengan klausul garansi penayangan minimal ${formatCompactNumber(Math.round(kol.estimatedReach * 0.8))}.`,
    positiveSentimentPct >= 70
      ? `Manfaatkan sentimen positif (${positiveSentimentPct}%) dengan menyertakan tautan afiliasi atau kode promo khusus untuk melacak konversi langsung.`
      : `Siapkan panduan narasi (talking points) yang lebih terstruktur untuk menekan keraguan audiens terkait harga dan pembuktian manfaat produk.`,
  ];

  const riskWarnings: string[] = [];
  if (kol.followerSpikeDetected) {
    riskWarnings.push('Terdeteksi lonjakan pengikut tidak organik dalam periode terakhir; wajib minta tangkapan layar insight jangkauan asli.');
  }
  if (kol.audience.suspiciousBotPct >= 15) {
    riskWarnings.push(`Proporsi akun mencurigakan/bot mencapai ${kol.audience.suspiciousBotPct}%, berpotensi menurunkan konversi aktual.`);
  }
  if (spamComments.length / totalCommentsCount >= 0.25) {
    riskWarnings.push(`${Math.round((spamComments.length / totalCommentsCount) * 100)}% komentar sampel teridentifikasi sebagai spam atau giveaway hunter.`);
  }
  if (negativeSentimentPct >= 20) {
    riskWarnings.push(`Sentimen negatif sebesar ${negativeSentimentPct}% membutuhkan penyesuaian pesan kampanye sebelum tayang.`);
  }

  const validationPassedCount = kol.validationChecks.filter((v) => v.passed).length;

  return {
    activeEngagementRate,
    cleanCommentCount: cleanComments.length,
    spamCommentCount: spamComments.length,
    cleanDataRatioPct,
    positiveSentimentPct,
    neutralSentimentPct,
    negativeSentimentPct,
    avgSentimentScore: Number(avgSentimentScore.toFixed(2)),
    engagementScore,
    authenticityScore,
    sentimentScore,
    relevanceScore,
    conversionScore,
    compositeScore,
    tierLabel,
    recommendationSummary,
    estimatedCpeIdr,
    estimatedCpmIdr,
    estimatedEmvIdr,
    projectedRoiMultiple,
    negotiationRangeIdr: [negotiationLow, negotiationHigh],
    actionableRecommendations,
    riskWarnings,
    validationPassedCount,
    validationTotalCount: kol.validationChecks.length,
  };
}

// Generator simulasi deterministik lokal saat user menambah username & kampanye baru
function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function simulateNewKolAnalysis(form: CampaignInputForm): KolProfile {
  const cleanHandle = form.username.trim().replace(/^@/, '') || 'kreator.baru';
  const seed = hashString(`${cleanHandle}-${form.platform}-${form.niche}`);
  const displayName =
    form.fullName.trim() ||
    cleanHandle
      .split(/[._]/)
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');

  const followers =
    form.followersOverride && form.followersOverride > 0
      ? form.followersOverride
      : 45000 + (seed % 320) * 1000;

  const isRiskyPattern = /(spam|bot|promo|test|fake|giveaway)/i.test(cleanHandle);
  const rawEr = isRiskyPattern
    ? Number((1.1 + (seed % 14) * 0.1).toFixed(2))
    : Number((3.1 + (seed % 36) * 0.12).toFixed(2));

  const realFollowerPct = isRiskyPattern ? 58 + (seed % 10) : 78 + (seed % 14);
  const suspiciousBotPct = isRiskyPattern ? 24 + (seed % 10) : 4 + (seed % 7);
  const massFollowerPct = Math.max(2, 100 - realFollowerPct - suspiciousBotPct);

  const avgLikes = Math.round((followers * rawEr * 0.84) / 100);
  const avgComments = Math.round((followers * rawEr * 0.11) / 100);
  const avgShares = Math.round((followers * rawEr * 0.05) / 100);
  const avgViews = Math.round(followers * (form.platform === 'TikTok' ? 0.68 : 0.42));
  const estimatedReach = Math.round(avgViews * 0.88);
  const accountAgeMonths = isRiskyPattern ? 8 + (seed % 5) : 24 + (seed % 36);
  const postsPerWeek = isRiskyPattern ? 1 + (seed % 2) : 3 + (seed % 4);
  const followerSpikeDetected = isRiskyPattern || seed % 11 === 0;

  const rawCommentsPool = [
    { author: 'sinta_pratiwi', text: `Review dari @${cleanHandle} selalu jujur dan detail banget, langsung masuk keranjang!` },
    { author: 'nadya.kusuma', text: 'Cocok banget untuk pemakaian harian, teksturnya ringan dan hasilnya kelihatan rapi.' },
    { author: 'bayu_pratama', text: 'Penjelasannya jelas dan informatif, tapi harganya masih agak mahal buat pelajar sih.' },
    { author: 'rika.amalia', text: 'Sudah coba minggu lalu dan memang bagus, pengiriman juga cepat dan aman.' },
    { author: 'promo_slot88991', text: 'Cek bio aku kak, ada dana kaget gratis dan slot gacor hari ini!' },
    { author: 'dinda_rahma', text: 'Suka banget sama estetik videonya, warnanya lembut dan tidak berlebihan.' },
    { author: 'kevin_wijaya22', text: 'Folback dong kak, lfl yuk mampir ig ku' },
    { author: 'tania.lestari', text: 'Menurutku kualitas produknya oke, cuma kemasan agak kurang praktis dibawa traveling.' },
    { author: 'farah_aziza', text: 'Terbukti membantu banget buat aktivitas luar ruangan, sangat recommended!' },
    { author: 'user9948271', text: '👍👍👍👍🔥🔥' },
  ];

  const comments = rawCommentsPool.map((item, idx) => {
    const spamCheck = detectSpamComment(item.author, item.text);
    const sentimentRes = analyzeIndonesianSentiment(item.text);
    return {
      id: `${cleanHandle}-c-${idx}`,
      author: `@${item.author}`,
      text: item.text,
      timestamp: `${idx + 1} jam lalu`,
      isSpam: spamCheck.isSpam,
      spamReason: spamCheck.spamReason,
      sentiment: sentimentRes.sentiment,
      sentimentScore: sentimentRes.score,
      confidence: sentimentRes.confidence,
      topics: sentimentRes.topics,
    };
  });

  const validationChecks = validateKolAccount(
    cleanHandle,
    form.platform,
    followers,
    rawEr,
    accountAgeMonths,
    postsPerWeek,
    followerSpikeDetected
  );

  const months = ['Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov'];
  const monthlyTrend = months.map((month, idx) => {
    const factor = 0.85 + idx * 0.03;
    return {
      month,
      followers: Math.round(followers * factor),
      engagementRate: Number((rawEr * (0.92 + ((idx + seed) % 4) * 0.04)).toFixed(2)),
      reach: Math.round(estimatedReach * (0.86 + idx * 0.03)),
    };
  });

  const cities = ['Jakarta', 'Surabaya', 'Bandung', 'Medan', 'Bali'];
  const baseCityPcts = [38, 19, 15, 10, 8];

  return {
    id: `kol-${cleanHandle}-${Date.now()}`,
    username: `@${cleanHandle}`,
    fullName: displayName,
    platform: form.platform,
    niche: form.niche,
    location: 'Jakarta, Indonesia',
    isVerified: followers >= 100000 && !isRiskyPattern,
    accountAgeMonths,
    postsPerWeek,
    campaignName: form.campaignName.trim() || 'Kampanye Aktivasi Merek 2026',
    campaignGoal: form.campaignGoal,
    budgetIdr: form.budgetIdr || 25000000,
    estimatedFeeIdr: form.estimatedFeeIdr || 12500000,
    approvalStatus: isRiskyPattern ? 'Perlu Negosiasi Ulang' : 'Dalam Peninjauan',
    followers,
    avgLikes,
    avgComments,
    avgShares,
    avgViews,
    rawEngagementRate: rawEr,
    estimatedReach,
    categoryBenchmarkEr: form.platform === 'TikTok' ? 4.2 : form.platform === 'YouTube' ? 3.1 : 2.6,
    contentRelevanceScore: isRiskyPattern ? 62 : 82 + (seed % 14),
    conversionPotentialScore: isRiskyPattern ? 54 : 78 + (seed % 16),
    validationChecks,
    lastValidatedAt: 'Baru saja (Simulasi Lokal)',
    followerSpikeDetected,
    dataQualityScore: isRiskyPattern ? 61 : 88 + (seed % 9),
    comments,
    audience: {
      realFollowerPct,
      massFollowerPct,
      suspiciousBotPct,
      engagementAuthenticityIndex: isRiskyPattern ? 58 : 84 + (seed % 11),
      brandSafetyScore: isRiskyPattern ? 68 : 92 + (seed % 7),
      femalePct: form.niche === 'Teknologi & Gadget' ? 34 : 72,
      malePct: form.niche === 'Teknologi & Gadget' ? 66 : 28,
      topCities: cities.map((city, i) => ({ city, percentage: baseCityPcts[i] })),
      ageGroups: [
        { range: '18–24 thn', percentage: 41 },
        { range: '25–34 thn', percentage: 39 },
        { range: '35–44 thn', percentage: 14 },
        { range: '45+ thn', percentage: 6 },
      ],
      anomalyFlags: isRiskyPattern
        ? ['Rasio komentar spam tinggi (>25%)', 'Indikasi pembelian pengikut pada kuartal terakhir']
        : [],
    },
    monthlyTrend,
    contentFormats:
      form.platform === 'YouTube'
        ? [
            { format: 'Video Review Panjang', sharePct: 58, avgViews, avgEr: rawEr },
            { format: 'YouTube Shorts', sharePct: 32, avgViews: Math.round(avgViews * 1.25), avgEr: Number((rawEr * 1.15).toFixed(2)) },
            { format: 'Community Post', sharePct: 10, avgViews: Math.round(avgViews * 0.25), avgEr: Number((rawEr * 0.7).toFixed(2)) },
          ]
        : [
            { format: 'Reels / Video Pendek', sharePct: 56, avgViews, avgEr: Number((rawEr * 1.18).toFixed(2)) },
            { format: 'Carousel Edukatif', sharePct: 28, avgViews: Math.round(avgViews * 0.65), avgEr: rawEr },
            { format: 'Story Interaktif', sharePct: 16, avgViews: Math.round(avgViews * 0.35), avgEr: Number((rawEr * 0.75).toFixed(2)) },
          ],
    optimalPostingHours: ['12:00–13:30', '19:00–21:00'],
  };
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatCompactNumber(num: number): string {
  if (num >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(1).replace('.', ',')} Jt`;
  }
  if (num >= 1_000) {
    return `${(num / 1_000).toFixed(1).replace('.', ',')} Rb`;
  }
  return new Intl.NumberFormat('id-ID').format(num);
}

export function exportKolReportCsv(kols: KolProfile[], weights: PerformanceWeights, strictSpamFilter: boolean): void {
  const headers = [
    'Username',
    'Nama Lengkap',
    'Platform',
    'Kategori',
    'Kampanye',
    'Pengikut',
    'ER Aktif (%)',
    'Kualitas Data Bersih (%)',
    'Audiens Asli (%)',
    'Sentimen Positif (%)',
    'Skor Komposit',
    'Klasifikasi',
    'Estimasi Tarif (IDR)',
    'Estimasi CPE (IDR)',
    'Estimasi EMV (IDR)',
    'Status Persetujuan',
  ];

  const rows = kols.map((kol) => {
    const m = calculateKolMetrics(kol, weights, strictSpamFilter);
    return [
      kol.username,
      kol.fullName,
      kol.platform,
      kol.niche,
      kol.campaignName,
      kol.followers,
      m.activeEngagementRate,
      m.cleanDataRatioPct,
      kol.audience.realFollowerPct,
      m.positiveSentimentPct,
      m.compositeScore,
      m.tierLabel,
      kol.estimatedFeeIdr,
      m.estimatedCpeIdr,
      m.estimatedEmvIdr,
      kol.approvalStatus,
    ]
      .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
      .join(',');
  });

  const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `laporan-kol-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
