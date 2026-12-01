import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { AlertCircle, MessageSquarePlus, Send } from 'lucide-react';
import type { KolProfile, PerformanceWeights, SentimentType } from '../types/kol';
import { analyzeIndonesianSentiment, calculateKolMetrics, detectSpamComment } from '../utils/kolEngine';
import { AuthenticityDonut, SentimentDistributionBar } from './Charts';

interface SentimentAudienceViewProps {
  selectedKol: KolProfile;
  weights: PerformanceWeights;
  strictSpamFilter: boolean;
  onAddCustomComment: (kolId: string, author: string, text: string) => void;
}

const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function SentimentAudienceView({
  selectedKol,
  weights,
  strictSpamFilter,
  onAddCustomComment,
}: SentimentAudienceViewProps) {
  const [testCommentText, setTestCommentText] = useState(
    'Teksturnya ringan dan cepat meresap, harganya cukup worth it untuk pemakaian harian!'
  );
  const [testAuthor, setTestAuthor] = useState('@audiens.uji');
  const [sentimentFilter, setSentimentFilter] = useState<'Semua' | SentimentType>('Semua');

  const liveSimulation = useMemo(() => {
    const sentiment = analyzeIndonesianSentiment(testCommentText);
    const spam = detectSpamComment(testAuthor, testCommentText);
    return { ...sentiment, ...spam };
  }, [testCommentText, testAuthor]);

  const metrics = useMemo(
    () => calculateKolMetrics(selectedKol, weights, strictSpamFilter),
    [selectedKol, weights, strictSpamFilter]
  );

  const displayedComments = useMemo(() => {
    const base = strictSpamFilter
      ? selectedKol.comments.filter((c) => !c.isSpam)
      : selectedKol.comments;
    if (sentimentFilter === 'Semua') return base;
    return base.filter((c) => c.sentiment === sentimentFilter);
  }, [selectedKol.comments, strictSpamFilter, sentimentFilter]);

  const topicSummary = useMemo(() => {
    const map = new Map<string, number>();
    const base = strictSpamFilter
      ? selectedKol.comments.filter((c) => !c.isSpam)
      : selectedKol.comments;

    for (const c of base) {
      for (const topic of c.topics) {
        map.set(topic, (map.get(topic) ?? 0) + 1);
      }
    }
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
  }, [selectedKol.comments, strictSpamFilter]);

  const handleAppendComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!testCommentText.trim()) return;
    onAddCustomComment(selectedKol.id, testAuthor.trim() || '@audiens.baru', testCommentText.trim());
    setTestCommentText('');
  };

  return (
    <div className="space-y-6">
      {/* Uji Simulasi Sentimen Lokal Interaktif */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: EASE_OUT }}
        className="glass-panel rounded-2xl p-6"
      >
        <div className="pb-4 border-b border-[#B9A1FF]/25 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-[#251942]">
              Simulator Analisis Sentimen Lokal (Bahasa Indonesia)
            </h2>
            <p className="text-xs text-[#655980] mt-0.5">
              Mesin leksikon lokal mendeteksi polaritas kalimat, negasi, penguat makna, topik pembicaraan, dan indikasi spam secara langsung di peramban.
            </p>
          </div>
          <span className="text-xs font-medium text-[#6B49C0]">
            Logika Aturan Lokal · 100% Luring
          </span>
        </div>

        <form onSubmit={handleAppendComment} className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-1">
                <label className="block text-xs font-medium text-[#251942] mb-1.5" htmlFor="sim-author">
                  Akun Pengirim
                </label>
                <input
                  id="sim-author"
                  type="text"
                  value={testAuthor}
                  onChange={(e) => setTestAuthor(e.target.value)}
                  className="glass-input w-full px-3 py-2 rounded-xl text-xs font-mono-num"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#251942] mb-1.5" htmlFor="sim-text">
                  Teks Komentar Uji
                </label>
                <input
                  id="sim-text"
                  type="text"
                  value={testCommentText}
                  onChange={(e) => setTestCommentText(e.target.value)}
                  placeholder="Tulis komentar audiens untuk dianalisis..."
                  className="glass-input w-full px-3 py-2 rounded-xl text-sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-[#655980]">Contoh cepat:</span>
                <button
                  type="button"
                  onClick={() =>
                    setTestCommentText('Produk ini kurang cocok dan terasa lengket, harganya agak overpriced.')
                  }
                  className="text-[#6B49C0] hover:underline cursor-pointer"
                >
                  Komentar Kritis
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() =>
                    setTestCommentText('Cek bio aku kak ada slot gacor dan dana kaget gratis hari ini!')
                  }
                  className="text-[#9F1239] hover:underline cursor-pointer"
                >
                  Pola Spam
                </button>
              </div>

              <button
                type="submit"
                disabled={!testCommentText.trim()}
                className="kol-gradient-primary px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50 whitespace-nowrap cursor-pointer"
              >
                <MessageSquarePlus className="w-3.5 h-3.5" />
                Tambahkan ke Sampel {selectedKol.username}
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 glass-panel-subtle rounded-xl p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#251942]">Hasil Klasifikasi Instan</span>
              <span className="font-mono-num text-[#655980]">
                Keyakinan: <strong className="text-[#251942]">{liveSimulation.confidence}%</strong>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-sm">
              <span>
                Sentimen:{' '}
                <strong
                  className={
                    liveSimulation.sentiment === 'Positif'
                      ? 'text-[#4C2C96]'
                      : liveSimulation.sentiment === 'Negatif'
                        ? 'text-[#9F1239]'
                        : 'text-[#655980]'
                  }
                >
                  {liveSimulation.sentiment}
                </strong>
              </span>
              <span className="text-[#9274D8]" aria-hidden="true">·</span>
              <span className="font-mono-num text-xs text-[#251942]">
                Skor: {liveSimulation.score > 0 ? `+${liveSimulation.score}` : liveSimulation.score}
              </span>
              <span className="text-[#9274D8]" aria-hidden="true">·</span>
              <span className={`text-xs font-semibold ${liveSimulation.isSpam ? 'text-[#9F1239]' : 'text-[#4C2C96]'}`}>
                {liveSimulation.isSpam ? 'Terdeteksi Spam' : 'Komentar Organik'}
              </span>
            </div>

            <div className="text-xs text-[#655980]">
              Topik Terdeteksi: <strong className="text-[#251942]">{liveSimulation.topics.join(' · ')}</strong>
            </div>
            {liveSimulation.isSpam && (
              <p className="text-xs text-[#9F1239]">{liveSimulation.spamReason}</p>
            )}
          </div>
        </form>
      </motion.section>

      {/* Autentisitas Audiens & Demografi Indonesia */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.08, ease: EASE_OUT }}
          className="lg:col-span-6 glass-panel rounded-2xl p-6 space-y-5"
        >
          <div className="pb-4 border-b border-[#B9A1FF]/25 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-[#251942]">
                Analisis Autentisitas Audiens
              </h3>
              <p className="text-xs text-[#655980] mt-0.5">
                {selectedKol.fullName} ({selectedKol.username}) · Keamanan Merek {selectedKol.audience.brandSafetyScore}/100
              </p>
            </div>
            <span className="font-mono-num text-xs font-semibold text-[#6B49C0]">
              Indeks {selectedKol.audience.engagementAuthenticityIndex}/100
            </span>
          </div>

          <AuthenticityDonut
            realPct={selectedKol.audience.realFollowerPct}
            massPct={selectedKol.audience.massFollowerPct}
            botPct={selectedKol.audience.suspiciousBotPct}
          />

          {selectedKol.audience.anomalyFlags.length > 0 ? (
            <div className="pt-4 border-t border-[#B9A1FF]/25 space-y-2">
              <p className="text-xs font-semibold text-[#9F1239] flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5" />
                Catatan Anomali Audiens
              </p>
              <ul className="space-y-1.5 text-xs text-[#2A2438]">
                {selectedKol.audience.anomalyFlags.map((flag, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-[#D9468F] font-bold">•</span>
                    <span>{flag}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="pt-4 border-t border-[#B9A1FF]/25 text-xs text-[#4C2C96]">
              Tidak ditemukan anomali pertumbuhan atau pola pembelian pengikut pada audiens {selectedKol.username}.
            </div>
          )}
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.12, ease: EASE_OUT }}
          className="lg:col-span-6 glass-panel rounded-2xl p-6 space-y-5"
        >
          <div className="pb-4 border-b border-[#B9A1FF]/25 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-[#251942]">
                Demografi & Sebaran Kota Audiens
              </h3>
              <p className="text-xs text-[#655980] mt-0.5">
                Komposisi gender: Perempuan {selectedKol.audience.femalePct}% · Laki-laki {selectedKol.audience.malePct}%
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="space-y-3">
              <h4 className="text-xs font-semibold text-[#251942]">Kota Teratas di Indonesia</h4>
              {selectedKol.audience.topCities.map((c, idx) => (
                <div key={c.city} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#2A2438]">{c.city}</span>
                    <span className="font-mono-num font-semibold text-[#251942]">{c.percentage}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#EDE7FE] overflow-hidden">
                    <motion.div
                      className="h-full kol-gradient-bar rounded-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${c.percentage * 2}%` }}
                      transition={{ duration: 0.55, delay: idx * 0.04, ease: EASE_OUT }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-3">
              <h4 className="text-xs font-semibold text-[#251942]">Distribusi Kelompok Usia</h4>
              {selectedKol.audience.ageGroups.map((age, idx) => (
                <div key={age.range} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#2A2438]">{age.range}</span>
                    <span className="font-mono-num font-semibold text-[#251942]">{age.percentage}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#EDE7FE] overflow-hidden">
                    <motion.div
                      className="h-full rounded-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${age.percentage * 1.7}%` }}
                      transition={{ duration: 0.55, delay: idx * 0.04, ease: EASE_OUT }}
                      style={{
                        background: 'linear-gradient(90deg, #B9A1FF 0%, #F5C5E8 100%)',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.section>
      </div>

      {/* Daftar Sentimen Komentar Kampanye */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.16, ease: EASE_OUT }}
        className="glass-panel rounded-2xl p-6 space-y-5"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#B9A1FF]/25">
          <div className="space-y-1">
            <h3 className="font-display text-base font-bold text-[#251942]">
              Rincian Sentimen & Topik Komentar ({selectedKol.username})
            </h3>
            <p className="text-xs text-[#655980]">
              Topik dominan: {topicSummary.map(([t, count]) => `${t} (${count})`).join(' · ')}
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-white/60 border border-[#B9A1FF]/30 self-start">
            {(['Semua', 'Positif', 'Netral', 'Negatif'] as const).map((s) => {
              const isActive = sentimentFilter === s;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSentimentFilter(s)}
                  className={`relative px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive ? 'text-white' : 'text-[#655980] hover:text-[#251942]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="sentimentFilterTab"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-lg kol-gradient-primary"
                    />
                  )}
                  <span className="relative z-10">{s}</span>
                </button>
              );
            })}
          </div>
        </div>

        <SentimentDistributionBar
          positivePct={metrics.positiveSentimentPct}
          neutralPct={metrics.neutralSentimentPct}
          negativePct={metrics.negativeSentimentPct}
        />

        <div className="divide-y divide-[#B9A1FF]/20">
          {displayedComments.length === 0 ? (
            <div className="py-8 text-center text-sm text-[#655980] flex flex-col items-center gap-2">
              <Send className="w-5 h-5 text-[#9274D8]" />
              Tidak ada komentar dengan kategori sentimen {sentimentFilter}.
            </div>
          ) : (
            displayedComments.map((comment) => (
              <div key={comment.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono-num font-semibold text-[#251942]">{comment.author}</span>
                    <span className="text-[#9274D8]" aria-hidden="true">·</span>
                    <span className="text-[#655980]">{comment.topics.join(', ')}</span>
                    <span className="text-[#9274D8]" aria-hidden="true">·</span>
                    <span className="text-[#655980]">{comment.timestamp}</span>
                  </div>
                  <p className="text-sm text-[#2A2438]">{comment.text}</p>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1 shrink-0 text-xs">
                  <span
                    className={`font-semibold ${
                      comment.sentiment === 'Positif'
                        ? 'text-[#4C2C96]'
                        : comment.sentiment === 'Negatif'
                          ? 'text-[#9F1239]'
                          : 'text-[#655980]'
                    }`}
                  >
                    {comment.sentiment} ({comment.sentimentScore > 0 ? `+${comment.sentimentScore}` : comment.sentimentScore})
                  </span>
                  <span className="font-mono-num text-[#655980]">Keyakinan {comment.confidence}%</span>
                </div>
              </div>
            ))
          )}
        </div>
      </motion.section>
    </div>
  );
}
