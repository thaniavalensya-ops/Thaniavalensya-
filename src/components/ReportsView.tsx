import { useMemo } from 'react';
import { motion } from 'motion/react';
import { AlertTriangle, CheckCircle2, Download, Printer } from 'lucide-react';
import type { ApprovalStatus, KolProfile, PerformanceWeights } from '../types/kol';
import {
  calculateKolMetrics,
  exportKolReportCsv,
  formatCompactNumber,
  formatRupiah,
} from '../utils/kolEngine';
import { AnimatedNumber } from './AnimatedNumber';
import { KolAvatar } from './KolAvatar';

interface ReportsViewProps {
  kols: KolProfile[];
  selectedKol: KolProfile;
  weights: PerformanceWeights;
  strictSpamFilter: boolean;
  onChangeApprovalStatus: (kolId: string, status: ApprovalStatus) => void;
  onNotify: (msg: string) => void;
}

const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];

const APPROVAL_OPTIONS: ApprovalStatus[] = [
  'Disetujui untuk Kampanye',
  'Dalam Peninjauan',
  'Perlu Negosiasi Ulang',
  'Ditolak (Risiko Tinggi)',
];

export function ReportsView({
  kols,
  selectedKol,
  weights,
  strictSpamFilter,
  onChangeApprovalStatus,
  onNotify,
}: ReportsViewProps) {
  const metrics = useMemo(
    () => calculateKolMetrics(selectedKol, weights, strictSpamFilter),
    [selectedKol, weights, strictSpamFilter]
  );

  const handleDownloadCsv = () => {
    exportKolReportCsv(kols, weights, strictSpamFilter);
    onNotify('Laporan ringkasan seluruh KOL berhasil diunduh dalam format CSV.');
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Header Laporan & Ekspor */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: EASE_OUT }}
        className="glass-panel rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
      >
        <div className="flex items-center gap-4">
          <div className="p-0.5 rounded-2xl bg-gradient-to-br from-[#B9A1FF] to-[#F5C5E8]">
            <KolAvatar name={selectedKol.fullName} avatarUrl={selectedKol.avatarUrl} size="lg" />
          </div>
          <div>
            <p className="text-xs font-medium text-[#6B49C0]">
              Laporan Evaluasi Eksekutif · {selectedKol.campaignName}
            </p>
            <h2 className="font-display text-xl font-bold text-[#251942] mt-0.5">
              {selectedKol.fullName} ({selectedKol.username})
            </h2>
            <p className="text-xs text-[#655980] mt-0.5">
              {selectedKol.platform} · {selectedKol.niche} · {selectedKol.location} · Tujuan: {selectedKol.campaignGoal}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 no-print">
          <select
            aria-label="Status Persetujuan Kampanye"
            value={selectedKol.approvalStatus}
            onChange={(e) => onChangeApprovalStatus(selectedKol.id, e.target.value as ApprovalStatus)}
            className="glass-input px-3.5 py-2.5 rounded-xl text-xs font-semibold"
          >
            {APPROVAL_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleDownloadCsv}
            className="px-4 py-2.5 rounded-xl text-xs font-semibold text-[#251942] bg-white/80 hover:bg-white border border-[#B9A1FF]/45 flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors active:scale-[0.98]"
          >
            <Download className="w-3.5 h-3.5 text-[#6B49C0]" />
            Unduh CSV
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="kol-gradient-primary px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Cetak Laporan
          </button>
        </div>
      </motion.section>

      {/* Ringkasan Efisiensi Biaya & Nilai Media */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.04, ease: EASE_OUT }}
          className="glass-panel glass-panel-hover rounded-2xl p-5"
        >
          <p className="text-xs text-[#655980]">Skor Akhir & Klasifikasi</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-[#6B49C0] font-mono-num">
            <AnimatedNumber value={metrics.compositeScore} formatter={(v) => `${Math.round(v)} / 100`} />
          </p>
          <p className="mt-1 text-xs font-medium text-[#251942]">{metrics.tierLabel}</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.08, ease: EASE_OUT }}
          className="glass-panel glass-panel-hover rounded-2xl p-5"
        >
          <p className="text-xs text-[#655980]">Estimasi Biaya per Interaksi (CPE)</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-[#251942] font-mono-num">
            <AnimatedNumber value={metrics.estimatedCpeIdr} formatter={(v) => formatRupiah(Math.round(v))} />
          </p>
          <p className="mt-1 text-xs text-[#655980] font-mono-num">
            CPM: {formatRupiah(metrics.estimatedCpmIdr)}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.12, ease: EASE_OUT }}
          className="glass-panel glass-panel-hover rounded-2xl p-5"
        >
          <p className="text-xs text-[#655980]">Estimasi Nilai Media (EMV)</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-[#251942] font-mono-num">
            <AnimatedNumber value={metrics.estimatedEmvIdr} formatter={(v) => formatRupiah(Math.round(v))} />
          </p>
          <p className="mt-1 text-xs text-[#4C2C96] font-mono-num font-medium">
            Proyeksi {metrics.projectedRoiMultiple}x dari tarif KOL
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.16, ease: EASE_OUT }}
          className="glass-panel glass-panel-hover rounded-2xl p-5"
        >
          <p className="text-xs text-[#655980]">Rentang Negosiasi Disarankan</p>
          <p className="mt-1.5 font-display text-lg font-bold text-[#251942] font-mono-num">
            {formatRupiah(metrics.negotiationRangeIdr[0])} – {formatRupiah(metrics.negotiationRangeIdr[1])}
          </p>
          <p className="mt-1 text-xs text-[#655980] font-mono-num">
            Tarif penawaran: {formatRupiah(selectedKol.estimatedFeeIdr)}
          </p>
        </motion.div>
      </section>

      {/* Rekomendasi Strategis & Mitigasi Risiko */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.18, ease: EASE_OUT }}
          className="lg:col-span-7 glass-panel rounded-2xl p-6 space-y-4"
        >
          <div className="pb-3 border-b border-[#B9A1FF]/25">
            <h3 className="font-display text-base font-bold text-[#251942]">
              Rekomendasi Eksekusi & Strategi Konten
            </h3>
            <p className="text-xs text-[#655980] mt-0.5">
              Disusun otomatis dari profil performa, pola interaksi bersih, dan sentimen audiens.
            </p>
          </div>

          <ul className="space-y-3.5">
            {metrics.actionableRecommendations.map((rec, i) => (
              <li key={i} className="flex items-start gap-3 text-sm text-[#2A2438] leading-relaxed">
                <CheckCircle2 className="w-4 h-4 text-[#6B49C0] shrink-0 mt-1" />
                <span>{rec}</span>
              </li>
            ))}
          </ul>

          <div className="pt-4 border-t border-[#B9A1FF]/25 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <span className="text-[#655980] block">Jam Tayang Optimal</span>
              <strong className="text-[#251942] font-mono-num mt-0.5 block">
                {selectedKol.optimalPostingHours.join(' · ')} WIB
              </strong>
            </div>
            <div>
              <span className="text-[#655980] block">Target Jangkauan Minimal</span>
              <strong className="text-[#251942] font-mono-num mt-0.5 block">
                {formatCompactNumber(Math.round(selectedKol.estimatedReach * 0.8))} tayangan
              </strong>
            </div>
            <div>
              <span className="text-[#655980] block">Kualitas Data Tersaring</span>
              <strong className="text-[#251942] font-mono-num mt-0.5 block">
                {metrics.cleanDataRatioPct}% komentar valid
              </strong>
            </div>
          </div>
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.22, ease: EASE_OUT }}
          className="lg:col-span-5 glass-panel rounded-2xl p-6 space-y-4"
        >
          <div className="pb-3 border-b border-[#B9A1FF]/25">
            <h3 className="font-display text-base font-bold text-[#251942]">
              Catatan Risiko & Kepatuhan Kampanye
            </h3>
            <p className="text-xs text-[#655980] mt-0.5">
              Evaluasi kendali kualitas sebelum penandatanganan kontrak kerja sama.
            </p>
          </div>

          {metrics.riskWarnings.length > 0 ? (
            <ul className="space-y-3">
              {metrics.riskWarnings.map((warn, i) => (
                <li key={i} className="flex items-start gap-2.5 text-sm text-[#9F1239] leading-relaxed">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{warn}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="py-4 text-sm text-[#4C2C96] leading-relaxed flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Tidak ada bendera merah risiko tinggi. Profil audiens, laju pertumbuhan pengikut, dan rasio sentimen berada dalam batas sehat untuk aktivasi kampanye.
              </span>
            </div>
          )}

          <div className="pt-4 border-t border-[#B9A1FF]/25 text-xs text-[#655980] space-y-1.5">
            <p className="font-semibold text-[#251942]">Ringkasan Keputusan</p>
            <p className="leading-relaxed">{metrics.recommendationSummary}</p>
          </div>
        </motion.section>
      </div>
    </div>
  );
}
