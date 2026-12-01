import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight, Filter, Search, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import type { KolProfile, PerformanceWeights, SocialPlatform } from '../types/kol';
import { calculateKolMetrics, formatCompactNumber, formatRupiah } from '../utils/kolEngine';
import { AnimatedNumber } from './AnimatedNumber';
import { KolAvatar } from './KolAvatar';
import { SentimentDistributionBar, TrendAreaChart } from './Charts';

interface OverviewViewProps {
  kols: KolProfile[];
  selectedKol: KolProfile;
  weights: PerformanceWeights;
  strictSpamFilter: boolean;
  onToggleSpamFilter: () => void;
  onSelectKol: (id: string) => void;
  onNavigateTab: (tab: 'overview' | 'validation' | 'sentiment' | 'scoring' | 'reports') => void;
}

const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function OverviewView({
  kols,
  selectedKol,
  weights,
  strictSpamFilter,
  onToggleSpamFilter,
  onSelectKol,
  onNavigateTab,
}: OverviewViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [platformFilter, setPlatformFilter] = useState<'Semua' | SocialPlatform>('Semua');
  const [trendMetric, setTrendMetric] = useState<'engagementRate' | 'followers' | 'reach'>('engagementRate');

  const portfolioSummary = useMemo(() => {
    const calculated = kols.map((k) => ({
      kol: k,
      metrics: calculateKolMetrics(k, weights, strictSpamFilter),
    }));

    const totalReach = kols.reduce((sum, k) => sum + k.estimatedReach, 0);
    const avgEr =
      calculated.reduce((sum, item) => sum + item.metrics.activeEngagementRate, 0) /
      Math.max(1, calculated.length);
    const avgAuthenticity =
      kols.reduce((sum, k) => sum + k.audience.realFollowerPct, 0) / Math.max(1, kols.length);
    const avgScore =
      calculated.reduce((sum, item) => sum + item.metrics.compositeScore, 0) /
      Math.max(1, calculated.length);

    return { calculated, totalReach, avgEr, avgAuthenticity, avgScore };
  }, [kols, weights, strictSpamFilter]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return portfolioSummary.calculated.filter(({ kol }) => {
      const matchesPlatform = platformFilter === 'Semua' || kol.platform === platformFilter;
      const matchesQuery =
        !q ||
        kol.username.toLowerCase().includes(q) ||
        kol.fullName.toLowerCase().includes(q) ||
        kol.campaignName.toLowerCase().includes(q) ||
        kol.niche.toLowerCase().includes(q);
      return matchesPlatform && matchesQuery;
    });
  }, [portfolioSummary.calculated, searchQuery, platformFilter]);

  const selectedMetrics = useMemo(
    () => calculateKolMetrics(selectedKol, weights, strictSpamFilter),
    [selectedKol, weights, strictSpamFilter]
  );

  return (
    <div className="space-y-6">
      {/* KPI Ringkasan Portofolio */}
      <section aria-label="Metrik Utama Portofolio KOL" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.02, ease: EASE_OUT }}
          className="glass-panel glass-panel-hover rounded-2xl p-5"
        >
          <p className="text-xs font-medium text-[#655980]">Total Jangkauan Terestimasi</p>
          <p className="mt-2 font-display text-2xl font-bold text-[#251942] font-mono-num">
            <AnimatedNumber value={portfolioSummary.totalReach} formatter={(v) => formatCompactNumber(Math.round(v))} />
          </p>
          <p className="mt-1.5 text-xs text-[#655980]">
            Akumulasi dari {kols.length} kreator aktif
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.07, ease: EASE_OUT }}
          className="glass-panel glass-panel-hover rounded-2xl p-5"
        >
          <p className="text-xs font-medium text-[#655980]">
            Rata-Rata Engagement Rate {strictSpamFilter ? 'Bersih' : 'Mentah'}
          </p>
          <p className="mt-2 font-display text-2xl font-bold text-[#6B49C0] font-mono-num">
            <AnimatedNumber value={portfolioSummary.avgEr} formatter={(v) => `${v.toFixed(2)}%`} />
          </p>
          <p className="mt-1.5 text-xs text-[#655980]">
            {strictSpamFilter ? 'Setelah penyaringan komentar spam' : 'Termasuk interaksi belum tersaring'}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.12, ease: EASE_OUT }}
          className="glass-panel glass-panel-hover rounded-2xl p-5"
        >
          <p className="text-xs font-medium text-[#655980]">Rata-Rata Audiens Asli</p>
          <p className="mt-2 font-display text-2xl font-bold text-[#251942] font-mono-num">
            <AnimatedNumber value={portfolioSummary.avgAuthenticity} formatter={(v) => `${v.toFixed(1)}%`} />
          </p>
          <p className="mt-1.5 text-xs text-[#655980]">
            Berdasarkan audit bot & pengikut pasif
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.17, ease: EASE_OUT }}
          className="glass-panel glass-panel-hover rounded-2xl p-5"
        >
          <p className="text-xs font-medium text-[#655980]">Indeks Skor Performa KOL</p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-display text-2xl font-bold text-[#251942] font-mono-num">
              <AnimatedNumber value={Math.round(portfolioSummary.avgScore)} formatter={(v) => `${Math.round(v)}`} />
            </span>
            <span className="text-xs text-[#655980] font-mono-num">/ 100</span>
          </div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-[#EDE7FE] overflow-hidden">
            <motion.div
              className="h-full kol-gradient-bar rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${Math.round(portfolioSummary.avgScore)}%` }}
              transition={{ duration: 0.65, ease: EASE_OUT }}
            />
          </div>
        </motion.div>
      </section>

      {/* Sorotan KOL Terpilih & Tren */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.18, ease: EASE_OUT }}
          className="lg:col-span-8 glass-panel rounded-2xl p-6 flex flex-col justify-between"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#B9A1FF]/25">
            <div>
              <h2 className="font-display text-lg font-bold text-[#251942]">
                Tren Performa 6 Bulan — {selectedKol.fullName}
              </h2>
              <p className="text-xs text-[#655980] mt-0.5">
                {selectedKol.username} · {selectedKol.platform} · {selectedKol.campaignName}
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 rounded-xl bg-white/65 border border-[#B9A1FF]/30">
              {(
                [
                  { id: 'engagementRate', label: 'Engagement Rate' },
                  { id: 'followers', label: 'Pengikut' },
                  { id: 'reach', label: 'Jangkauan' },
                ] as const
              ).map((tab) => {
                const isActive = trendMetric === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setTrendMetric(tab.id)}
                    className={`relative px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive ? 'text-white' : 'text-[#655980] hover:text-[#251942]'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="trendMetricTab"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-lg kol-gradient-primary -z-0"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-5">
            <TrendAreaChart data={selectedKol.monthlyTrend} metric={trendMetric} />
          </div>
        </motion.div>

        <motion.div
          key={selectedKol.id}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.22, ease: EASE_OUT }}
          className="lg:col-span-4 glass-panel rounded-2xl p-6 flex flex-col justify-between space-y-5"
        >
          <div>
            <div className="flex items-center gap-3.5">
              <div className="p-0.5 rounded-2xl bg-gradient-to-br from-[#B9A1FF] to-[#F5C5E8]">
                <KolAvatar name={selectedKol.fullName} avatarUrl={selectedKol.avatarUrl} size="lg" />
              </div>
              <div className="min-w-0">
                <h3 className="font-display text-base font-bold text-[#251942] truncate">
                  {selectedKol.fullName}
                </h3>
                <p className="text-xs text-[#6B49C0] font-mono-num truncate">
                  {selectedKol.username} · {selectedKol.platform}
                </p>
                <p className="text-xs text-[#655980] truncate mt-0.5">{selectedKol.niche}</p>
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-[#B9A1FF]/25 grid grid-cols-2 gap-y-3 gap-x-4 text-sm">
              <div>
                <span className="text-xs text-[#655980] block">Skor Performa</span>
                <span className="font-display text-xl font-bold text-[#6B49C0] font-mono-num">
                  <AnimatedNumber value={selectedMetrics.compositeScore} formatter={(v) => `${Math.round(v)}/100`} />
                </span>
              </div>
              <div>
                <span className="text-xs text-[#655980] block">Estimasi CPE</span>
                <span className="font-display text-base font-bold text-[#251942] font-mono-num">
                  <AnimatedNumber value={selectedMetrics.estimatedCpeIdr} formatter={(v) => formatRupiah(Math.round(v))} />
                </span>
              </div>
              <div>
                <span className="text-xs text-[#655980] block">Kualitas Data</span>
                <span className="font-mono-num font-semibold text-[#251942]">
                  {selectedMetrics.cleanDataRatioPct}% bersih
                </span>
              </div>
              <div>
                <span className="text-xs text-[#655980] block">Proyeksi EMV</span>
                <span className="font-mono-num font-semibold text-[#251942]">
                  {selectedMetrics.projectedRoiMultiple}x nilai
                </span>
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-[#B9A1FF]/25">
              <p className="text-xs font-medium text-[#251942] mb-2">Ringkasan Sentimen Komentar</p>
              <SentimentDistributionBar
                positivePct={selectedMetrics.positiveSentimentPct}
                neutralPct={selectedMetrics.neutralSentimentPct}
                negativePct={selectedMetrics.negativeSentimentPct}
              />
            </div>
          </div>

          <div className="pt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigateTab('reports')}
              className="flex-1 kol-gradient-primary px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              Lihat Laporan Lengkap
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('validation')}
              className="px-3.5 py-2.5 rounded-xl text-xs font-medium text-[#251942] bg-white/75 hover:bg-white border border-[#B9A1FF]/40 whitespace-nowrap cursor-pointer transition-colors"
            >
              Audit Akun
            </button>
          </div>
        </motion.div>
      </section>

      {/* Tabel Daftar & Perbandingan KOL */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.25, ease: EASE_OUT }}
        className="glass-panel rounded-2xl p-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[#B9A1FF]/25">
          <div>
            <h2 className="font-display text-lg font-bold text-[#251942]">
              Daftar Influencer & Performa Kampanye
            </h2>
            <p className="text-xs text-[#655980] mt-0.5">
              Klik salah satu baris untuk melihat analisis detail validasi, sentimen, dan rekomendasi.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#655980] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari username atau kampanye..."
                className="glass-input pl-8 pr-3 py-2 rounded-xl text-xs w-56"
              />
            </div>

            <div className="flex items-center gap-1 p-1 rounded-xl bg-white/60 border border-[#B9A1FF]/30">
              <Filter className="w-3.5 h-3.5 text-[#655980] ml-2 mr-1" />
              {(['Semua', 'Instagram', 'TikTok', 'YouTube'] as const).map((plat) => {
                const isActive = platformFilter === plat;
                return (
                  <button
                    key={plat}
                    type="button"
                    onClick={() => setPlatformFilter(plat)}
                    className={`relative px-2.5 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive ? 'text-white' : 'text-[#655980] hover:text-[#251942]'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="platformFilterTab"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-lg kol-gradient-primary"
                      />
                    )}
                    <span className="relative z-10">{plat}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onToggleSpamFilter}
              className={`px-3 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5 border transition-all whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.98] ${
                strictSpamFilter
                  ? 'bg-[#EDE7FE] text-[#4C2C96] border-[#9274D8]/45 shadow-xs'
                  : 'bg-white/65 text-[#655980] border-[#B9A1FF]/30 hover:text-[#251942]'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              {strictSpamFilter ? 'Filter Spam Aktif' : 'Filter Spam Nonaktif'}
            </button>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          {filteredRows.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <SlidersHorizontal className="w-6 h-6 text-[#9274D8] mx-auto" />
              <p className="text-sm font-medium text-[#251942]">Tidak ada influencer yang cocok dengan filter.</p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setPlatformFilter('Semua');
                }}
                className="text-xs font-medium text-[#6B49C0] underline cursor-pointer"
              >
                Atur ulang pencarian & filter
              </button>
            </div>
          ) : (
            <table className="w-full text-left border-collapse min-w-[820px]">
              <thead>
                <tr className="border-b border-[#B9A1FF]/25 text-[11px] font-semibold text-[#655980]">
                  <th className="py-3 pr-4">Influencer</th>
                  <th className="py-3 px-3">Platform & Kategori</th>
                  <th className="py-3 px-3">Kampanye</th>
                  <th className="py-3 px-3 text-right">Pengikut</th>
                  <th className="py-3 px-3 text-right">ER Aktif</th>
                  <th className="py-3 px-3 text-right">Audiens Asli</th>
                  <th className="py-3 px-3 text-right">Sentimen (+)</th>
                  <th className="py-3 px-3 text-right">Skor</th>
                  <th className="py-3 pl-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#B9A1FF]/15 text-sm">
                {filteredRows.map(({ kol, metrics }) => {
                  const isSelected = kol.id === selectedKol.id;
                  return (
                    <tr
                      key={kol.id}
                      onClick={() => onSelectKol(kol.id)}
                      className={`cursor-pointer transition-colors duration-150 ${
                        isSelected
                          ? 'bg-gradient-to-r from-[#B9A1FF]/24 via-[#F5C5E8]/18 to-transparent'
                          : 'hover:bg-white/60'
                      }`}
                    >
                      <td className="py-3.5 pr-4">
                        <div className="flex items-center gap-3">
                          <KolAvatar name={kol.fullName} avatarUrl={kol.avatarUrl} size="sm" />
                          <div>
                            <p className="font-semibold text-[#251942] leading-tight">{kol.fullName}</p>
                            <p className="text-xs text-[#6B49C0] font-mono-num">{kol.username}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-xs text-[#2A2438]">
                        <span className="font-medium text-[#251942]">{kol.platform}</span>
                        <span className="mx-1.5 text-[#9274D8]" aria-hidden="true">·</span>
                        <span className="text-[#655980]">{kol.niche}</span>
                      </td>
                      <td className="py-3.5 px-3 text-xs text-[#2A2438] max-w-[190px] truncate">
                        {kol.campaignName}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono-num text-xs font-medium text-[#251942]">
                        {formatCompactNumber(kol.followers)}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono-num text-xs font-semibold text-[#6B49C0]">
                        {metrics.activeEngagementRate.toFixed(2)}%
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono-num text-xs text-[#251942]">
                        {kol.audience.realFollowerPct}%
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono-num text-xs text-[#251942]">
                        {metrics.positiveSentimentPct}%
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono-num text-xs font-bold text-[#251942]">
                        {metrics.compositeScore}
                      </td>
                      <td className="py-3.5 pl-3 text-xs whitespace-nowrap">
                        <span
                          className={`font-medium ${
                            kol.approvalStatus === 'Disetujui untuk Kampanye'
                              ? 'text-[#4C2C96]'
                              : kol.approvalStatus === 'Ditolak (Risiko Tinggi)'
                                ? 'text-[#9F1239]'
                                : 'text-[#92400E]'
                          }`}
                        >
                          {kol.approvalStatus}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </motion.section>
    </div>
  );
}
