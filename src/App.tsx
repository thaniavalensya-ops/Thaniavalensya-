import { useMemo, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  BarChart3,
  FileText,
  LayoutDashboard,
  Menu,
  MessageSquareHeart,
  Plus,
  ShieldCheck,
  X,
} from 'lucide-react';
import { DEFAULT_WEIGHTS, INITIAL_KOLS } from './data/sampleKols';
import type {
  ApprovalStatus,
  CampaignInputForm,
  KolProfile,
  PerformanceWeights,
} from './types/kol';
import {
  analyzeIndonesianSentiment,
  calculateKolMetrics,
  detectSpamComment,
  simulateNewKolAnalysis,
  validateKolAccount,
} from './utils/kolEngine';
import { KolAvatar } from './components/KolAvatar';
import { OverviewView } from './components/OverviewView';
import { AnalysisValidationView } from './components/AnalysisValidationView';
import { SentimentAudienceView } from './components/SentimentAudienceView';
import { ScoringComparisonView } from './components/ScoringComparisonView';
import { ReportsView } from './components/ReportsView';

type ActiveTab = 'overview' | 'validation' | 'sentiment' | 'scoring' | 'reports';

const NAV_ITEMS: Array<{ id: ActiveTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Ringkasan Eksekutif', icon: LayoutDashboard },
  { id: 'validation', label: 'Validasi & Filter Spam', icon: ShieldCheck },
  { id: 'sentiment', label: 'Sentimen & Audiens', icon: MessageSquareHeart },
  { id: 'scoring', label: 'Skor & Perbandingan', icon: BarChart3 },
  { id: 'reports', label: 'Laporan & Rekomendasi', icon: FileText },
];

export default function App() {
  const [kols, setKols] = useState<KolProfile[]>(INITIAL_KOLS);
  const [selectedKolId, setSelectedKolId] = useState<string>(INITIAL_KOLS[0].id);
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [strictSpamFilter, setStrictSpamFilter] = useState<boolean>(true);
  const [weights, setWeights] = useState<PerformanceWeights>(DEFAULT_WEIGHTS);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const selectedKol = useMemo(
    () => kols.find((k) => k.id === selectedKolId) ?? kols[0],
    [kols, selectedKolId]
  );

  const selectedMetrics = useMemo(
    () => calculateKolMetrics(selectedKol, weights, strictSpamFilter),
    [selectedKol, weights, strictSpamFilter]
  );

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 4000);
  };

  const handleAddKolFromForm = (form: CampaignInputForm) => {
    const created = simulateNewKolAnalysis(form);
    setKols((prev) => [created, ...prev]);
    setSelectedKolId(created.id);
    showToast(`Analisis lokal selesai untuk ${created.username} pada kampanye "${created.campaignName}".`);
  };

  const handleRevalidateKol = (kolId: string) => {
    setKols((prev) =>
      prev.map((k) => {
        if (k.id !== kolId) return k;
        const refreshed = validateKolAccount(
          k.username,
          k.platform,
          k.followers,
          k.rawEngagementRate,
          k.accountAgeMonths,
          k.postsPerWeek,
          k.followerSpikeDetected
        );
        return {
          ...k,
          validationChecks: refreshed,
          lastValidatedAt: 'Diperbarui barusan (WIB)',
        };
      })
    );
    showToast(`Validasi akun ${selectedKol.username} berhasil diperbarui.`);
  };

  const handleAddCustomComment = (kolId: string, author: string, text: string) => {
    const cleanAuthor = author.startsWith('@') ? author : `@${author}`;
    const spam = detectSpamComment(cleanAuthor, text);
    const sentiment = analyzeIndonesianSentiment(text);

    setKols((prev) =>
      prev.map((k) => {
        if (k.id !== kolId) return k;
        return {
          ...k,
          comments: [
            {
              id: `custom-${Date.now()}`,
              author: cleanAuthor,
              text,
              timestamp: 'Baru saja',
              isSpam: spam.isSpam,
              spamReason: spam.spamReason,
              sentiment: sentiment.sentiment,
              sentimentScore: sentiment.score,
              confidence: sentiment.confidence,
              topics: sentiment.topics,
            },
            ...k.comments,
          ],
        };
      })
    );
    showToast(`Komentar baru dari ${cleanAuthor} telah dianalisis (${sentiment.sentiment}).`);
  };

  const handleUpdateWeight = (key: keyof PerformanceWeights, value: number) => {
    setWeights((prev) => ({ ...prev, [key]: value }));
  };

  const handleResetWeights = () => {
    setWeights(DEFAULT_WEIGHTS);
    showToast('Bobot penilaian dikembalikan ke pengaturan standar.');
  };

  const handleChangeApprovalStatus = (kolId: string, status: ApprovalStatus) => {
    setKols((prev) => prev.map((k) => (k.id === kolId ? { ...k, approvalStatus: status } : k)));
    showToast(`Status kampanye ${selectedKol.username} diperbarui menjadi "${status}".`);
  };

  const activeNavLabel = NAV_ITEMS.find((n) => n.id === activeTab)?.label ?? 'Ringkasan Eksekutif';

  const handleSelectNav = (tab: ActiveTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen kol-ambient-canvas flex flex-col lg:flex-row overflow-x-clip">
        {/* Latar Ambient Aurora Halus */}
        <div className="fixed inset-0 pointer-events-none overflow-hidden z-0 no-print" aria-hidden="true">
          <div
            className="kol-orb-lavender absolute -top-28 left-[18%] w-[440px] h-[440px] rounded-full blur-[95px] opacity-55"
            style={{ background: 'radial-gradient(circle, rgba(185,161,255,0.45) 0%, transparent 72%)' }}
          />
          <div
            className="kol-orb-pink absolute top-[22%] -right-24 w-[480px] h-[480px] rounded-full blur-[105px] opacity-60"
            style={{ background: 'radial-gradient(circle, rgba(245,197,232,0.52) 0%, transparent 72%)' }}
          />
          <div
            className="kol-orb-lavender absolute -bottom-32 left-[42%] w-[420px] h-[420px] rounded-full blur-[100px] opacity-40"
            style={{ background: 'radial-gradient(circle, rgba(146,116,216,0.34) 0%, transparent 72%)' }}
          />
        </div>

        {/* Sidebar Navigasi Desktop */}
        <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col glass-sidebar min-h-screen sticky top-0 p-5 justify-between z-20 no-print">
          <div className="space-y-6">
            <div className="px-2 pt-1">
              <span className="font-display text-xl font-extrabold tracking-tight text-[#251942] whitespace-nowrap">
                KOL ANALYTICS
              </span>
              <p className="text-xs text-[#655980] mt-1">
                Intelijen Kampanye & Kreator
              </p>
            </div>

            <nav aria-label="Navigasi Utama" className="space-y-1.5">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectNav(item.id)}
                    className={`relative w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors text-left whitespace-nowrap cursor-pointer ${
                      isActive
                        ? 'text-white'
                        : 'text-[#3B3154] hover:bg-white/65 hover:text-[#251942]'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="sidebarActivePill"
                        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                        className="absolute inset-0 rounded-xl kol-gradient-primary"
                      />
                    )}
                    <Icon className="w-4 h-4 shrink-0 relative z-10" />
                    <span className="truncate relative z-10">{item.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Pemilih Cepat KOL di Sidebar */}
            <div className="pt-4 border-t border-[#B9A1FF]/25 space-y-2.5">
              <p className="px-2 text-[11px] font-semibold text-[#655980]">
                Kreator Aktif ({kols.length})
              </p>
              <div className="space-y-1 max-h-64 overflow-y-auto pr-1">
                {kols.map((kol) => {
                  const isSelected = kol.id === selectedKol.id;
                  return (
                    <button
                      key={kol.id}
                      type="button"
                      onClick={() => setSelectedKolId(kol.id)}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left transition-all duration-150 cursor-pointer ${
                        isSelected
                          ? 'bg-white/90 border border-[#B9A1FF]/55 shadow-sm'
                          : 'hover:bg-white/55'
                      }`}
                    >
                      <KolAvatar name={kol.fullName} avatarUrl={kol.avatarUrl} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-[#251942] truncate">{kol.fullName}</p>
                        <p className="text-[11px] text-[#655980] font-mono-num truncate">
                          {kol.platform} · {kol.username}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-[#B9A1FF]/25 px-2 text-[11px] text-[#655980] space-y-1">
            <p className="font-semibold text-[#251942]">Mode Analitik Lokal</p>
            <p>Data simulasi terkalibrasi tanpa ketergantungan API eksternal.</p>
          </div>
        </aside>

        {/* Drawer Navigasi Mobile */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <div className="fixed inset-0 z-50 lg:hidden flex no-print">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="fixed inset-0 bg-[#251942]/30 backdrop-blur-xs"
                onClick={() => setMobileMenuOpen(false)}
              />
              <motion.div
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ type: 'spring', stiffness: 360, damping: 34 }}
                className="relative w-72 max-w-[85vw] glass-sidebar h-full p-5 flex flex-col justify-between z-10 overflow-y-auto"
              >
                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-lg font-extrabold text-[#251942]">
                      KOL ANALYTICS
                    </span>
                    <button
                      type="button"
                      aria-label="Tutup menu"
                      onClick={() => setMobileMenuOpen(false)}
                      className="p-2 rounded-xl hover:bg-white/60 text-[#251942] cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <nav aria-label="Navigasi Mobile" className="space-y-1.5">
                    {NAV_ITEMS.map((item) => {
                      const Icon = item.icon;
                      const isActive = activeTab === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleSelectNav(item.id)}
                          className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all text-left cursor-pointer ${
                            isActive
                              ? 'kol-gradient-primary'
                              : 'text-[#3B3154] hover:bg-white/65'
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </nav>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Konten Utama */}
        <div className="flex-1 flex flex-col min-w-0 relative z-10">
          {/* Top Bar */}
          <header className="sticky top-0 z-30 glass-panel-subtle border-x-0 border-t-0 px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4 no-print">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                aria-label="Buka menu navigasi"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 rounded-xl bg-white/70 border border-[#B9A1FF]/35 text-[#251942] cursor-pointer"
              >
                <Menu className="w-4 h-4" />
              </button>

              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs text-[#655980]">
                  <span className="lg:hidden font-display font-bold text-[#251942]">KOL ANALYTICS</span>
                  <span className="lg:hidden" aria-hidden="true">/</span>
                  <span className="truncate font-semibold text-[#251942]">{activeNavLabel}</span>
                </div>
                <p className="hidden sm:block text-xs text-[#655980] truncate">
                  Kreator aktif: <strong className="text-[#251942]">{selectedKol.fullName}</strong> ({selectedKol.username}) · Skor{' '}
                  <strong className="font-mono-num text-[#6B49C0]">{selectedMetrics.compositeScore}/100</strong>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <select
                aria-label="Pilih Influencer Aktif"
                value={selectedKol.id}
                onChange={(e) => setSelectedKolId(e.target.value)}
                className="glass-input px-3 py-2 rounded-xl text-xs font-medium max-w-[175px] sm:max-w-[220px]"
              >
                {kols.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.fullName} ({k.platform})
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setActiveTab('validation')}
                className="kol-gradient-primary px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Analisis KOL Baru</span>
                <span className="sm:hidden">Baru</span>
              </button>
            </div>
          </header>

          {/* Notifikasi Toast */}
          <AnimatePresence>
            {toastMessage && (
              <motion.div
                role="status"
                aria-live="polite"
                initial={{ opacity: 0, y: 18, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 12, scale: 0.96 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="fixed bottom-5 right-5 z-50 glass-panel rounded-2xl px-4 py-3 max-w-sm flex items-center justify-between gap-3 border border-[#9274D8]/45 no-print"
              >
                <p className="text-xs font-medium text-[#251942]">{toastMessage}</p>
                <button
                  type="button"
                  aria-label="Tutup notifikasi"
                  onClick={() => setToastMessage(null)}
                  className="text-[#655980] hover:text-[#251942] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Viewport Halaman dengan Transisi Halus */}
          <main className="flex-1 p-4 sm:p-8 max-w-[1280px] w-full mx-auto">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              >
                {activeTab === 'overview' && (
                  <OverviewView
                    kols={kols}
                    selectedKol={selectedKol}
                    weights={weights}
                    strictSpamFilter={strictSpamFilter}
                    onToggleSpamFilter={() => {
                      setStrictSpamFilter((prev) => !prev);
                      showToast(
                        !strictSpamFilter
                          ? 'Filter spam ketat diaktifkan pada seluruh metrik.'
                          : 'Filter spam ketat dinonaktifkan (menampilkan data mentah).'
                      );
                    }}
                    onSelectKol={(id) => setSelectedKolId(id)}
                    onNavigateTab={(tab) => setActiveTab(tab)}
                  />
                )}

                {activeTab === 'validation' && (
                  <AnalysisValidationView
                    selectedKol={selectedKol}
                    weights={weights}
                    strictSpamFilter={strictSpamFilter}
                    onToggleSpamFilter={() => {
                      setStrictSpamFilter((prev) => !prev);
                      showToast(
                        !strictSpamFilter
                          ? 'Filter spam ketat diaktifkan.'
                          : 'Filter spam ketat dinonaktifkan.'
                      );
                    }}
                    onAddKolFromForm={handleAddKolFromForm}
                    onRevalidateKol={handleRevalidateKol}
                  />
                )}

                {activeTab === 'sentiment' && (
                  <SentimentAudienceView
                    selectedKol={selectedKol}
                    weights={weights}
                    strictSpamFilter={strictSpamFilter}
                    onAddCustomComment={handleAddCustomComment}
                  />
                )}

                {activeTab === 'scoring' && (
                  <ScoringComparisonView
                    kols={kols}
                    selectedKol={selectedKol}
                    weights={weights}
                    strictSpamFilter={strictSpamFilter}
                    onUpdateWeight={handleUpdateWeight}
                    onResetWeights={handleResetWeights}
                    onSelectKol={(id) => setSelectedKolId(id)}
                  />
                )}

                {activeTab === 'reports' && (
                  <ReportsView
                    kols={kols}
                    selectedKol={selectedKol}
                    weights={weights}
                    strictSpamFilter={strictSpamFilter}
                    onChangeApprovalStatus={handleChangeApprovalStatus}
                    onNotify={showToast}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      </div>
    </MotionConfig>
  );
}
