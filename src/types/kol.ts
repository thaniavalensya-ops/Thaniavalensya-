export type SocialPlatform = 'Instagram' | 'TikTok' | 'YouTube';

export type KolNiche =
  | 'Kecantikan & Perawatan Kulit'
  | 'Gaya Hidup & Fesyen'
  | 'Teknologi & Gadget'
  | 'Kuliner & Wisata'
  | 'Kesehatan & Kebugaran';

export type CampaignGoal =
  | 'Brand Awareness'
  | 'Konversi Penjualan'
  | 'Peluncuran Produk'
  | 'Edukasi Merek';

export type SentimentType = 'Positif' | 'Netral' | 'Negatif';

export type ApprovalStatus =
  | 'Disetujui untuk Kampanye'
  | 'Dalam Peninjauan'
  | 'Perlu Negosiasi Ulang'
  | 'Ditolak (Risiko Tinggi)';

export interface ValidationCheckItem {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

export interface CommentSample {
  id: string;
  author: string;
  text: string;
  timestamp: string;
  isSpam: boolean;
  spamReason?: string;
  sentiment: SentimentType;
  sentimentScore: number; // -1 to 1
  confidence: number; // 0 to 100
  topics: string[];
}

export interface CityShare {
  city: string;
  percentage: number;
}

export interface AgeGroupShare {
  range: string;
  percentage: number;
}

export interface AudienceAuthenticity {
  realFollowerPct: number;
  massFollowerPct: number;
  suspiciousBotPct: number;
  engagementAuthenticityIndex: number; // 0 - 100
  brandSafetyScore: number; // 0 - 100
  femalePct: number;
  malePct: number;
  topCities: CityShare[];
  ageGroups: AgeGroupShare[];
  anomalyFlags: string[];
}

export interface MonthlyTrendPoint {
  month: string;
  followers: number;
  engagementRate: number;
  reach: number;
}

export interface ContentFormatMetric {
  format: string;
  sharePct: number;
  avgViews: number;
  avgEr: number;
}

export interface PerformanceWeights {
  engagement: number;
  authenticity: number;
  sentiment: number;
  relevance: number;
  conversion: number;
}

export interface KolProfile {
  id: string;
  username: string;
  fullName: string;
  avatarUrl?: string;
  platform: SocialPlatform;
  niche: KolNiche;
  location: string;
  isVerified: boolean;
  accountAgeMonths: number;
  postsPerWeek: number;

  // Campaign context
  campaignName: string;
  campaignGoal: CampaignGoal;
  budgetIdr: number;
  estimatedFeeIdr: number;
  approvalStatus: ApprovalStatus;

  // Performance metrics
  followers: number;
  avgLikes: number;
  avgComments: number;
  avgShares: number;
  avgViews: number;
  rawEngagementRate: number;
  estimatedReach: number;
  categoryBenchmarkEr: number;
  contentRelevanceScore: number; // 0 - 100
  conversionPotentialScore: number; // 0 - 100

  // Validation & Data Quality
  validationChecks: ValidationCheckItem[];
  lastValidatedAt: string;
  followerSpikeDetected: boolean;
  dataQualityScore: number; // 0 - 100

  // Comments & Local Sentiment
  comments: CommentSample[];

  // Audience & Trends
  audience: AudienceAuthenticity;
  monthlyTrend: MonthlyTrendPoint[];
  contentFormats: ContentFormatMetric[];
  optimalPostingHours: string[];
}

export interface CampaignInputForm {
  username: string;
  fullName: string;
  platform: SocialPlatform;
  niche: KolNiche;
  campaignName: string;
  campaignGoal: CampaignGoal;
  budgetIdr: number;
  estimatedFeeIdr: number;
  followersOverride?: number;
}

export interface CalculatedKolMetrics {
  activeEngagementRate: number;
  cleanCommentCount: number;
  spamCommentCount: number;
  cleanDataRatioPct: number;
  positiveSentimentPct: number;
  neutralSentimentPct: number;
  negativeSentimentPct: number;
  avgSentimentScore: number;
  engagementScore: number;
  authenticityScore: number;
  sentimentScore: number;
  relevanceScore: number;
  conversionScore: number;
  compositeScore: number;
  tierLabel: string;
  recommendationSummary: string;
  estimatedCpeIdr: number;
  estimatedCpmIdr: number;
  estimatedEmvIdr: number;
  projectedRoiMultiple: number;
  negotiationRangeIdr: [number, number];
  actionableRecommendations: string[];
  riskWarnings: string[];
  validationPassedCount: number;
  validationTotalCount: number;
}
