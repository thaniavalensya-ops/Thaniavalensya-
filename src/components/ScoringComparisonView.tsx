import { useMemo } from 'react';
import { motion } from 'motion/react';
import { RotateCcw } from 'lucide-react';
import type { KolProfile, PerformanceWeights } from '../types/kol';
import { calculateKolMetrics, formatCompactNumber, formatRupiah } from '../utils/kolEngine';
import { AnimatedNumber } from './AnimatedNumber';
import { KolAvatar } from './KolAvatar';

interface ScoringComparisonViewProps {
  kols: KolProfile[];
  selectedKol: KolProfile;
  weights: PerformanceWeights;
  strictSpamFilter: boolean;
  onUpdateWeight: (key: keyof PerformanceWeights, value: number) => void;
  onResetWeights: () => void;
  onSelectKol: (id: string) => void;
}

const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];

const WEIGHT_LABELS: Array<{ key: keyof PerformanceWeights; label: string; desc: string }> = [
  { key: 'engagement', label: 'Kualitas Interaksi (ER)', desc: 'Rasio suka, komentar, dan simpan terhadap tolok ukur kategori.' },
  { key: 'authenticity', label: 'Autentisitas Audiens', desc: 'Persentase pengikut organik asli bebas bot dan lonjakan semu.' },
  { key: 'sentiment', label: 'Sentimen Komentar Positif', desc: 'Resonansi positif audiens terhadap narasi produk atau merek.' },
  { key: 'relevance', label: 'Relevansi Konten & Niche', desc: 'Kesesuaian gaya penyampaian kreator dengan target pasar kampanye.' },
  { key: 'conversion', label: 'Potensi Konversi Penjualan', desc: 'Kekuatan ajakan bertindak (CTA) serta niat beli di kolom komentar.' },
];

export function ScoringComparisonView({
  kols,
  selectedKol,
  weights,
  strictSpamFilter,
  onUpdateWeight,
  onResetWeights,
  onSelectKol,
}: ScoringComparisonViewProps) {
  const selectedMetrics = useMemo(
    () => calculateKolMetrics(selectedKol, weights, strictSpamFilter),
    [selectedKol, weights, strictSpamFilter]
  );

  const rankedKols = useMemo(() => {
    return kols
      .map((k) => ({ kol: k, metrics: calculateKolMetrics(k, weights, strictSpamFilter) }))
      .sort((a, b) => b.metrics.compositeScore - a.metrics.compositeScore);
  }, [kols, weights, strictSpamFilter]);

  const totalWeight =
    weights.engagement +
    weights.authenticity +
    weights.sentiment +
    weights.relevance +
    weights.conversion;

  const subScores = [
    { label: 'Kualitas Interaksi', value: selectedMetrics.engagementScore, weight: weights.engagement },
    { label: 'Autentisitas Audiens', value: selectedMetrics.authenticityScore, weight: weights.authenticity },
    { label: 'Sentimen Positif', value: selectedMetrics.sentimentScore, weight: weights.sentiment },
    { label: 'Relevansi Konten', value: selectedMetrics.relevanceScore, weight: weights.relevance },
    { label: 'Potensi Konversi', value: selectedMetrics.conversionScore, weight: weights.conversion },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Ringkasan Skor KOL Terpilih */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: EASE_OUT }}
          className="lg:col-span-6 glass-panel rounded-2xl p-6 flex flex-col justify-between space-y-5"
        >
          <div className="pb-4 border-b border-[#B9A1FF]/25 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-0.5 rounded-xl bg-gradient-to-br from-[#B9A1FF] to-[#F5C5E8]">
                <KolAvatar name={selectedKol.fullName} avatarUrl={selectedKol.avatarUrl} size="md" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-[#251942]">
                  Penilaian Performa — {selectedKol.fullName}
                </h2>
                <p className="text-xs text-[#655980]">
                  {selectedKol.username} · {selectedMetrics.tierLabel}
                </p>
              </div>
            </div>
            <div className="text-right">
              <span className="font-display text-3xl font-extrabold text-[#6B49C0] font-mono-num">
                <AnimatedNumber value={selectedMetrics.compositeScore} formatter={(v) => `${Math.round(v)}`} />
              </span>
              <span className="text-xs text-[#655980] font-mono-num block">/ 100 poin</span>
            </div>
          </div>

          <p className="text-sm text-[#2A2438] leading-relaxed">
            {selectedMetrics.recommendationSummary}
          </p>

          <div className="space-y-3.5">
            {subScores.map((item, idx) => (
              <div key={item.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#251942]">
                    {item.label}{' '}
                    <span className="text-[#655980]">
                      (bobot {Math.round((item.weight / Math.max(1, totalWeight)) * 100)}%)
                    </span>
                  </span>
                  <span className="font-mono-num font-bold text-[#251942]">{item.value} / 100</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#EDE7FE] overflow-hidden">
                  <motion.div
                    className="h-full kol-gradient-bar rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${item.value}%` }}
                    transition={{ duration: 0.55, delay: idx * 0.04, ease: EASE_OUT }}
                  />
                </div>
              </div>
            ))}
          </div>
        </motion.section>

        {/* Pengaturan Bobot Penilaian Kustom */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.08, ease: EASE_OUT }}
          className="lg:col-span-6 glass-panel rounded-2xl p-6 space-y-5"
        >
          <div className="pb-4 border-b border-[#B9A1FF]/25 flex items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-bold text-[#251942]">
                Kalibrasi Bobot Penilaian Kampanye
              </h3>
              <p className="text-xs text-[#655980] mt-0.5">
                Sesuaikan prioritas indikator sesuai tujuan kampanye Anda ({selectedKol.campaignGoal}).
              </p>
            </div>
            <button
              type="button"
              onClick={onResetWeights}
              className="px-3 py-1.5 rounded-xl text-xs font-medium text-[#251942] bg-white/75 hover:bg-white border border-[#B9A1FF]/40 flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors active:scale-[0.98]"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#6B49C0]" />
              Reset Default
            </button>
          </div>

          <div className="space-y-4">
            {WEIGHT_LABELS.map((item) => {
              const pct = Math.round((weights[item.key] / Math.max(1, totalWeight)) * 100);
              return (
                <div key={item.key} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor={`weight-${item.key}`} className="font-semibold text-[#251942]">
                      {item.label}
                    </label>
                    <span className="font-mono-num font-semibold text-[#6B49C0]">
                      Poin {weights[item.key]} ({pct}%)
                    </span>
                  </div>
                  <input
                    id={`weight-${item.key}`}
                    type="range"
                    min={5}
                    max={50}
                    step={5}
                    value={weights[item.key]}
                    onChange={(e) => onUpdateWeight(item.key, Number(e.target.value))}
                    className="w-full accent-[#7E5CD6] cursor-pointer"
                  />
                  <p className="text-[11px] text-[#655980]">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </motion.section>
      </div>

      {/* Peringkat & Matriks Perbandingan KOL */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.14, ease: EASE_OUT }}
        className="glass-panel rounded-2xl p-6"
      >
        <div className="pb-4 border-b border-[#B9A1FF]/25">
          <h3 className="font-display text-base font-bold text-[#251942]">
            Peringkat & Matriks Perbandingan Influencer
          </h3>
          <p className="text-xs text-[#655980] mt-0.5">
            Diurutkan otomatis berdasarkan Skor Komposit dengan bobot aktif saat ini.
          </p>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="border-b border-[#B9A1FF]/25 text-[11px] font-semibold text-[#655980]">
                <th className="py-3 pr-3">Peringkat</th>
                <th className="py-3 px-3">Influencer</th>
                <th className="py-3 px-3 text-right">Pengikut</th>
                <th className="py-3 px-3 text-right">ER Efektif</th>
                <th className="py-3 px-3 text-right">Estimasi Tarif</th>
                <th className="py-3 px-3 text-right">CPE</th>
                <th className="py-3 px-3 text-right">Proyeksi EMV</th>
                <th className="py-3 px-3 text-right">Skor</th>
                <th className="py-3 pl-3">Klasifikasi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#B9A1FF]/15 text-sm">
              {rankedKols.map(({ kol, metrics }, idx) => (
                <tr
                  key={kol.id}
                  onClick={() => onSelectKol(kol.id)}
                  className={`cursor-pointer transition-colors duration-150 ${
                    kol.id === selectedKol.id
                      ? 'bg-gradient-to-r from-[#B9A1FF]/24 via-[#F5C5E8]/18 to-transparent'
                      : 'hover:bg-white/60'
                  }`}
                >
                  <td className="py-3.5 pr-3 font-mono-num text-xs font-bold text-[#6B49C0]">
                    #{idx + 1}
                  </td>
                  <td className="py-3.5 px-3">
                    <p className="font-semibold text-[#251942]">{kol.fullName}</p>
                    <p className="text-xs text-[#655980] font-mono-num">
                      {kol.username} · {kol.platform}
                    </p>
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono-num text-xs text-[#251942]">
                    {formatCompactNumber(kol.followers)}
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono-num text-xs font-semibold text-[#6B49C0]">
                    {metrics.activeEngagementRate.toFixed(2)}%
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono-num text-xs text-[#251942]">
                    {formatRupiah(kol.estimatedFeeIdr)}
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono-num text-xs text-[#251942]">
                    {formatRupiah(metrics.estimatedCpeIdr)}
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono-num text-xs font-medium text-[#251942]">
                    {metrics.projectedRoiMultiple}x
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono-num text-sm font-bold text-[#251942]">
                    {metrics.compositeScore}
                  </td>
                  <td className="py-3.5 pl-3 text-xs font-medium text-[#4C2C96] whitespace-nowrap">
                    {metrics.tierLabel}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.section>
    </div>
  );
}
