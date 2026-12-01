import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { AlertTriangle, CheckCircle2, PlusCircle, RefreshCw, ShieldAlert, ShieldCheck, XCircle } from 'lucide-react';
import type {
  CampaignGoal,
  CampaignInputForm,
  KolNiche,
  KolProfile,
  PerformanceWeights,
  SocialPlatform,
} from '../types/kol';
import { calculateKolMetrics, formatCompactNumber, formatRupiah } from '../utils/kolEngine';

interface AnalysisValidationViewProps {
  selectedKol: KolProfile;
  weights: PerformanceWeights;
  strictSpamFilter: boolean;
  onToggleSpamFilter: () => void;
  onAddKolFromForm: (form: CampaignInputForm) => void;
  onRevalidateKol: (kolId: string) => void;
}

const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];

const NICHES: KolNiche[] = [
  'Kecantikan & Perawatan Kulit',
  'Gaya Hidup & Fesyen',
  'Teknologi & Gadget',
  'Kuliner & Wisata',
  'Kesehatan & Kebugaran',
];

const GOALS: CampaignGoal[] = [
  'Brand Awareness',
  'Konversi Penjualan',
  'Peluncuran Produk',
  'Edukasi Merek',
];

export function AnalysisValidationView({
  selectedKol,
  weights,
  strictSpamFilter,
  onToggleSpamFilter,
  onAddKolFromForm,
  onRevalidateKol,
}: AnalysisValidationViewProps) {
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [platform, setPlatform] = useState<SocialPlatform>('Instagram');
  const [niche, setNiche] = useState<KolNiche>('Kecantikan & Perawatan Kulit');
  const [campaignName, setCampaignName] = useState('Kampanye Ramadan & Raya 2026');
  const [campaignGoal, setCampaignGoal] = useState<CampaignGoal>('Konversi Penjualan');
  const [budgetIdr, setBudgetIdr] = useState('35000000');
  const [estimatedFeeIdr, setEstimatedFeeIdr] = useState('14000000');
  const [followersOverride, setFollowersOverride] = useState('');
  const [formError, setFormError] = useState('');

  const [commentFilter, setCommentFilter] = useState<'semua' | 'bersih' | 'spam'>('semua');

  const metrics = useMemo(
    () => calculateKolMetrics(selectedKol, weights, strictSpamFilter),
    [selectedKol, weights, strictSpamFilter]
  );

  const visibleComments = useMemo(() => {
    if (commentFilter === 'bersih') return selectedKol.comments.filter((c) => !c.isSpam);
    if (commentFilter === 'spam') return selectedKol.comments.filter((c) => c.isSpam);
    return selectedKol.comments;
  }, [selectedKol.comments, commentFilter]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = username.trim().replace(/^@/, '');
    if (!cleaned || cleaned.length < 3) {
      setFormError('Masukkan username influencer minimal 3 karakter (contoh: @clara.skincare).');
      return;
    }
    if (!/^[a-zA-Z0-9._]+$/.test(cleaned)) {
      setFormError('Username hanya boleh berisi huruf, angka, titik (.), atau garis bawah (_).');
      return;
    }
    if (!campaignName.trim()) {
      setFormError('Nama kampanye wajib diisi untuk proyeksi strategi.');
      return;
    }

    setFormError('');
    onAddKolFromForm({
      username: cleaned,
      fullName: fullName.trim(),
      platform,
      niche,
      campaignName: campaignName.trim(),
      campaignGoal,
      budgetIdr: Math.max(1000000, Number(budgetIdr) || 25000000),
      estimatedFeeIdr: Math.max(500000, Number(estimatedFeeIdr) || 12000000),
      followersOverride: followersOverride ? Number(followersOverride) : undefined,
    });

    setUsername('');
    setFullName('');
    setFollowersOverride('');
  };

  return (
    <div className="space-y-6">
      {/* Formulir Input Username & Kampanye Baru */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: EASE_OUT }}
        className="glass-panel rounded-2xl p-6"
      >
        <div className="pb-4 border-b border-[#B9A1FF]/25 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-[#251942]">
              Analisis Influencer & Kampanye Baru
            </h2>
            <p className="text-xs text-[#655980] mt-0.5">
              Masukkan username media sosial dan parameter kampanye untuk menjalankan validasi akun, filter spam, serta penilaian lokal secara instan.
            </p>
          </div>
          <span className="text-xs text-[#6B49C0] font-medium">
            Pemrosesan Simulasi Lokal · Tanpa API Eksternal
          </span>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#251942] mb-1.5" htmlFor="kol-username">
              Username Influencer *
            </label>
            <input
              id="kol-username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="@nama.kreator"
              className="glass-input w-full px-3.5 py-2.5 rounded-xl text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#251942] mb-1.5" htmlFor="kol-fullname">
              Nama Tampilan (Opsional)
            </label>
            <input
              id="kol-fullname"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Contoh: Kayla Anindita"
              className="glass-input w-full px-3.5 py-2.5 rounded-xl text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#251942] mb-1.5" htmlFor="kol-platform">
              Platform Sosial Media
            </label>
            <select
              id="kol-platform"
              value={platform}
              onChange={(e) => setPlatform(e.target.value as SocialPlatform)}
              className="glass-input w-full px-3.5 py-2.5 rounded-xl text-sm"
            >
              <option value="Instagram">Instagram</option>
              <option value="TikTok">TikTok</option>
              <option value="YouTube">YouTube</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#251942] mb-1.5" htmlFor="kol-niche">
              Kategori / Niche
            </label>
            <select
              id="kol-niche"
              value={niche}
              onChange={(e) => setNiche(e.target.value as KolNiche)}
              className="glass-input w-full px-3.5 py-2.5 rounded-xl text-sm"
            >
              {NICHES.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#251942] mb-1.5" htmlFor="kol-campaign">
              Nama Kampanye *
            </label>
            <input
              id="kol-campaign"
              type="text"
              value={campaignName}
              onChange={(e) => setCampaignName(e.target.value)}
              className="glass-input w-full px-3.5 py-2.5 rounded-xl text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#251942] mb-1.5" htmlFor="kol-goal">
              Tujuan Kampanye
            </label>
            <select
              id="kol-goal"
              value={campaignGoal}
              onChange={(e) => setCampaignGoal(e.target.value as CampaignGoal)}
              className="glass-input w-full px-3.5 py-2.5 rounded-xl text-sm"
            >
              {GOALS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#251942] mb-1.5" htmlFor="kol-fee">
              Estimasi Tarif KOL (IDR)
            </label>
            <input
              id="kol-fee"
              type="number"
              min={500000}
              step={500000}
              value={estimatedFeeIdr}
              onChange={(e) => setEstimatedFeeIdr(e.target.value)}
              className="glass-input w-full px-3.5 py-2.5 rounded-xl text-sm font-mono-num"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#251942] mb-1.5" htmlFor="kol-followers">
              Jumlah Pengikut (Opsional)
            </label>
            <input
              id="kol-followers"
              type="number"
              min={1000}
              step={1000}
              value={followersOverride}
              onChange={(e) => setFollowersOverride(e.target.value)}
              placeholder="Otomatis jika kosong"
              className="glass-input w-full px-3.5 py-2.5 rounded-xl text-sm font-mono-num"
            />
          </div>

          <div className="md:col-span-2 lg:col-span-4 flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="text-xs text-[#655980]">
              {formError ? (
                <span className="text-[#9F1239] font-medium">{formError}</span>
              ) : (
                <span>
                  Tip pengujian: coba username mengandung kata <code className="font-mono-num text-[#6B49C0]">promo</code> atau{' '}
                  <code className="font-mono-num text-[#6B49C0]">bot</code> untuk menguji deteksi risiko otomatis.
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 text-xs text-[#655980]">
                <label htmlFor="kol-budget" className="whitespace-nowrap">
                  Anggaran Kampanye:
                </label>
                <input
                  id="kol-budget"
                  type="number"
                  min={1000000}
                  step={1000000}
                  value={budgetIdr}
                  onChange={(e) => setBudgetIdr(e.target.value)}
                  className="glass-input w-36 px-2.5 py-1.5 rounded-lg text-xs font-mono-num"
                />
                <span className="hidden xl:inline font-mono-num text-[#251942] font-medium">
                  ({formatRupiah(Number(budgetIdr) || 0)})
                </span>
              </div>
              <button
                type="submit"
                className="kol-gradient-primary px-5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                Jalankan Analisis KOL
              </button>
            </div>
          </div>
        </form>
      </motion.section>

      {/* Validasi Akun & Metrik Media Sosial */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.08, ease: EASE_OUT }}
          className="lg:col-span-6 glass-panel rounded-2xl p-6"
        >
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#B9A1FF]/25">
            <div>
              <h3 className="font-display text-base font-bold text-[#251942]">
                Validasi Akun — {selectedKol.username}
              </h3>
              <p className="text-xs text-[#655980] mt-0.5">
                Terakhir diperiksa: {selectedKol.lastValidatedAt} · Lolos {metrics.validationPassedCount} dari{' '}
                {metrics.validationTotalCount} indikator
              </p>
            </div>
            <button
              type="button"
              onClick={() => onRevalidateKol(selectedKol.id)}
              className="px-3 py-2 rounded-xl text-xs font-medium text-[#251942] bg-white/75 hover:bg-white border border-[#B9A1FF]/40 flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors active:scale-[0.98]"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#6B49C0]" />
              Validasi Ulang
            </button>
          </div>

          <ul className="mt-4 divide-y divide-[#B9A1FF]/20">
            {selectedKol.validationChecks.map((check) => (
              <li key={check.id} className="py-3.5 flex items-start gap-3">
                {check.passed ? (
                  <CheckCircle2 className="w-4 h-4 text-[#6B49C0] shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-4 h-4 text-[#BE185D] shrink-0 mt-0.5" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-[#251942]">{check.label}</p>
                    <span
                      className={`text-xs font-medium whitespace-nowrap ${
                        check.passed ? 'text-[#4C2C96]' : 'text-[#9F1239]'
                      }`}
                    >
                      {check.passed ? 'Tervalidasi' : 'Perlu Perhatian'}
                    </span>
                  </div>
                  <p className="text-xs text-[#655980] mt-0.5 leading-relaxed">{check.detail}</p>
                </div>
              </li>
            ))}
          </ul>
        </motion.section>

        {/* Metrik Performa Media Sosial */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.12, ease: EASE_OUT }}
          className="lg:col-span-6 glass-panel rounded-2xl p-6 flex flex-col justify-between"
        >
          <div>
            <div className="pb-4 border-b border-[#B9A1FF]/25 flex items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-bold text-[#251942]">
                  Metrik Performa Media Sosial
                </h3>
                <p className="text-xs text-[#655980] mt-0.5">
                  {selectedKol.platform} · Usia akun {selectedKol.accountAgeMonths} bulan · {selectedKol.postsPerWeek} unggahan/minggu
                </p>
              </div>
              <span className="font-mono-num text-xs font-semibold text-[#6B49C0]">
                Benchmark {selectedKol.categoryBenchmarkEr}% ER
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div className="py-2">
                <span className="text-xs text-[#655980]">Pengikut</span>
                <p className="font-display text-lg font-bold text-[#251942] font-mono-num mt-0.5">
                  {formatCompactNumber(selectedKol.followers)}
                </p>
              </div>
              <div className="py-2">
                <span className="text-xs text-[#655980]">Rata-Rata Suka</span>
                <p className="font-display text-lg font-bold text-[#251942] font-mono-num mt-0.5">
                  {formatCompactNumber(selectedKol.avgLikes)}
                </p>
              </div>
              <div className="py-2">
                <span className="text-xs text-[#655980]">Rata-Rata Komentar</span>
                <p className="font-display text-lg font-bold text-[#251942] font-mono-num mt-0.5">
                  {formatCompactNumber(selectedKol.avgComments)}
                </p>
              </div>
              <div className="py-2">
                <span className="text-xs text-[#655980]">Rata-Rata Bagikan</span>
                <p className="font-display text-lg font-bold text-[#251942] font-mono-num mt-0.5">
                  {formatCompactNumber(selectedKol.avgShares)}
                </p>
              </div>
              <div className="py-2">
                <span className="text-xs text-[#655980]">Rata-Rata Tayangan</span>
                <p className="font-display text-lg font-bold text-[#251942] font-mono-num mt-0.5">
                  {formatCompactNumber(selectedKol.avgViews)}
                </p>
              </div>
              <div className="py-2">
                <span className="text-xs text-[#655980]">ER Efektif</span>
                <p className="font-display text-lg font-bold text-[#6B49C0] font-mono-num mt-0.5">
                  {metrics.activeEngagementRate.toFixed(2)}%
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-[#B9A1FF]/25">
            <h4 className="text-xs font-semibold text-[#251942] mb-3">
              Distribusi Performa Format Konten
            </h4>
            <div className="space-y-3">
              {selectedKol.contentFormats.map((fmt, idx) => (
                <div key={fmt.format} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#251942]">{fmt.format}</span>
                    <span className="font-mono-num text-[#655980]">
                      {fmt.sharePct}% porsi · {formatCompactNumber(fmt.avgViews)} tayangan ·{' '}
                      <strong className="text-[#6B49C0]">{fmt.avgEr.toFixed(1)}% ER</strong>
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#EDE7FE] overflow-hidden">
                    <motion.div
                      className="h-full kol-gradient-bar rounded-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${fmt.sharePct}%` }}
                      transition={{ duration: 0.55, delay: idx * 0.05, ease: EASE_OUT }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.section>
      </div>

      {/* Pemeriksaan Kualitas Data & Filter Spam */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.16, ease: EASE_OUT }}
        className="glass-panel rounded-2xl p-6"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#B9A1FF]/25">
          <div>
            <h3 className="font-display text-base font-bold text-[#251942]">
              Pemeriksaan Kualitas Data & Filter Spam Komentar
            </h3>
            <p className="text-xs text-[#655980] mt-0.5">
              Rasio data bersih: <strong className="font-mono-num text-[#251942]">{metrics.cleanDataRatioPct}%</strong>{' '}
              ({metrics.cleanCommentCount} organik · {metrics.spamCommentCount} spam terdeteksi dari {selectedKol.comments.length} sampel)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-white/60 border border-[#B9A1FF]/30">
              {(
                [
                  { id: 'semua', label: `Semua (${selectedKol.comments.length})` },
                  { id: 'bersih', label: `Bersih (${metrics.cleanCommentCount})` },
                  { id: 'spam', label: `Spam (${metrics.spamCommentCount})` },
                ] as const
              ).map((tab) => {
                const isActive = commentFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setCommentFilter(tab.id)}
                    className={`relative px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive ? 'text-white' : 'text-[#655980] hover:text-[#251942]'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="commentFilterTab"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-lg kol-gradient-primary"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onToggleSpamFilter}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-colors whitespace-nowrap cursor-pointer active:scale-[0.98] ${
                strictSpamFilter
                  ? 'kol-gradient-primary border-transparent'
                  : 'bg-white/75 text-[#251942] border-[#B9A1FF]/40'
              }`}
            >
              {strictSpamFilter ? <ShieldCheck className="w-3.5 h-3.5" /> : <ShieldAlert className="w-3.5 h-3.5" />}
              {strictSpamFilter ? 'Filter Spam Ketat: Aktif' : 'Aktifkan Filter Spam Ketat'}
            </button>
          </div>
        </div>

        <div className="mt-4 divide-y divide-[#B9A1FF]/20">
          {visibleComments.map((comment) => (
            <div key={comment.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-mono-num font-semibold text-[#251942]">{comment.author}</span>
                  <span className="text-[#9274D8]" aria-hidden="true">·</span>
                  <span className="text-[#655980]">{comment.timestamp}</span>
                  {comment.isSpam && (
                    <>
                      <span className="text-[#9274D8]" aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 text-[#9F1239] font-medium">
                        <AlertTriangle className="w-3 h-3" />
                        Terdeteksi Spam: {comment.spamReason}
                      </span>
                    </>
                  )}
                </div>
                <p className={`text-sm ${comment.isSpam ? 'text-[#655980] line-through decoration-[#D9468F]/50' : 'text-[#2A2438]'}`}>
                  {comment.text}
                </p>
              </div>
              <div className="text-xs font-mono-num whitespace-nowrap shrink-0 sm:text-right">
                <span className={comment.isSpam ? 'text-[#9F1239] font-semibold' : 'text-[#4C2C96] font-semibold'}>
                  {comment.isSpam ? 'Disaring' : 'Valid'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </motion.section>
    </div>
  );
}
