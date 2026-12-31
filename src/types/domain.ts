export type RegionCode = "occident" | "asie" | "nouveaux-horizons" | "afrique";
export type OpenStatus = "ouvert" | "selectif" | "sur-quota";
export type JobScope = "international" | "local";
export type CurrencyCode = "EUR" | "XAF" | "CAD" | "USD";

export type CvCountryStandard =
  | "canada"
  | "lituanie"
  | "france"
  | "cameroun"
  | "chine"
  | "russie"
  | "allemagne"
  | "usa"
  | "australie"
  | "royaume-uni"
  | "portugal"
  | "emirats"
  | "nouvelle-zelande"
  | "espagne"
  | "pays-bas"
  | "irlande"
  | "suisse"
  | "belgique"
  | "luxembourg"
  | "gabon"
  | "cote-divoire"
  | "senegal";

export type CvMode = "free" | "job" | "program";
export type CvLanguageCode = "fr" | "en";
export type CvDensityMode = "compact" | "comfortable";
export type CvPageCountTarget = 1 | 2;
export type CvAccentColorId = "navy" | "emerald" | "royal" | "burgundy" | "slate";

export type CvTemplateId =
  | "canadien-ats"
  | "usa-ats"
  | "uk-anz-standard"
  | "europass-ue"
  | "allemagne-lebenslauf"
  | "international-visa"
  | "moderne-colonne"
  | "executif-prestige"
  | "epure-suisse"
  | "creatif-impact";

export interface CvProgramMeta {
  nocCode?: string;
  languageTestScore?: string;
  diplomaEquivalence?: string;
  workAuthStatus?: string;
  nationality?: string;
  availability?: string;
  drivingLicense?: string;
  weeklyHours?: string;
}

export interface CvComplianceCheck {
  id: string;
  label: string;
  status: "pass" | "warning" | "info";
  detail: string;
}

export interface CvImprovementNote {
  category: "orthographe" | "structure" | "mots-cles" | "conformite" | "redaction";
  label: string;
}

export interface ProgramStep {
  stepNumber: number;
  title: string;
  description: string;
  tip: string;
  estimatedDays: number;
  templateTitle?: string;
  templateContent?: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface AffiliateLinkItem {
  label: string;
  partnerName: string;
  url: string;
  note: string;
}

export interface CountryRecord {
  id: string;
  slug: string;
  name: string;
  flagEmoji: string;
  countryCode: string;
  region: RegionCode;
  openStatus: OpenStatus;
  summary: string;
  heroHighlight: string;
  averageSalaryMonthly: string;
  processingSpeedLabel: string;
  officialPortalUrl: string;
  languageRequirements: string;
  cvStandardCode: CvCountryStandard;
  cvStandardNotes: string;
  seoTitle: string;
  seoDescription: string;
  isFeatured: boolean;
  sortOrder: number;
  syncedAt: string;
  updatedAt: string;
}

export interface ImmigrationProgramRecord {
  id: string;
  countryId: string;
  countrySlug: string;
  slug: string;
  name: string;
  category: string;
  status: OpenStatus;
  shortSummary: string;
  eligibilityCriteria: string[];
  requiredDocuments: string[];
  estimatedCostLabel: string;
  estimatedCostEur: number;
  processingTimeLabel: string;
  officialUrl: string;
  isPaidGuide: boolean;
  guidePriceEur: number;
  guidePriceXaf: number;
  steps: ProgramStep[];
  faq: FaqItem[];
  seoTitle: string;
  seoDescription: string;
  syncedAt: string;
  updatedAt: string;
}

export interface JobRecord {
  id: string;
  slug: string;
  externalId: string | null;
  title: string;
  company: string;
  countrySlug: string;
  city: string;
  jobScope: JobScope;
  visaSponsorship: boolean;
  remoteAllowed: boolean;
  sector: string;
  contractType: string;
  salaryLabel: string;
  experienceLevel: string;
  languages: string[];
  description: string;
  requirements: string[];
  keywords: string[];
  applyUrl: string;
  contactEmail: string | null;
  sourceName: string;
  isFeatured: boolean;
  isActive: boolean;
  publishedAt: string;
  expiresAt?: string | null;
  programSlugs?: string[];
  syncedAt: string;
}

export interface MultinationalAlertRecord {
  id: string;
  slug: string;
  companyName: string;
  originCountry: string;
  targetCountrySlug: string;
  city: string;
  sector: string;
  investmentSummary: string;
  estimatedJobsCount: number;
  hiringTimeline: string;
  targetProfiles: string[];
  status: "recrutement_ouvert" | "implantation_annoncee" | "lancement_imminent";
  sourceLabel: string;
  sourceUrl: string;
  publishedAt: string;
  updatedAt: string;
}

export type VisaAccessType = "sans_visa" | "visa_arrivee" | "e_visa";

export interface VisaFreeDestination {
  destinationName: string;
  destinationFlag: string;
  regionLabel: string;
  accessType: VisaAccessType;
  maxStayLabel: string;
  feeLabel: string;
  travelTip: string;
}

export interface PassportMobilityProfile {
  passportSlug: string;
  countryCode: string;
  countryName: string;
  flagEmoji: string;
  summary: string;
  destinations: VisaFreeDestination[];
}

export type ContentLocale = "fr" | "en";

export interface BlogPostRecord {
  id: string;
  slug: string;
  locale: ContentLocale;
  translationGroup: string;
  title: string;
  excerpt: string;
  aioSummary: string[];
  contentMarkdown: string;
  category: string;
  countrySlug: string | null;
  authorName: string;
  authorRole: string;
  readingTimeMinutes: number;
  primaryKeyword: string;
  secondaryKeywords: string[];
  faq: FaqItem[];
  affiliateLinks: AffiliateLinkItem[];
  seoTitle: string;
  seoDescription: string;
  coverImageUrl?: string | null;
  coverImageAlt?: string | null;
  isPublished: boolean;
  publishedAt: string;
  updatedAt: string;
}

export interface CvExperienceItem {
  role: string;
  company: string;
  location: string;
  period: string;
  achievements: string[];
  weeklyHours?: string;
}

export interface CvEducationItem {
  degree: string;
  school: string;
  year: string;
}

export interface CvLanguageItem {
  name: string;
  level: string;
}

export interface CvDraftSnapshot {
  standardCountry: CvCountryStandard;
  mode?: CvMode;
  templateId?: CvTemplateId;
  accentColor?: CvAccentColorId;
  targetPages?: CvPageCountTarget;
  density?: CvDensityMode;
  targetJobId?: string | null;
  targetProgramSlug?: string | null;
  cvLanguage?: CvLanguageCode;
  autoOptimize?: boolean;
  fullName: string;
  email: string;
  phone: string;
  location: string;
  headline: string;
  summary: string;
  experiences: CvExperienceItem[];
  education: CvEducationItem[];
  skills: string[];
  certifications?: string[];
  languages: CvLanguageItem[];
  programMeta?: CvProgramMeta;
  showReferencesFooter?: boolean;
}

export interface CvProfileRecord {
  id: string;
  userId: string | null;
  orderId?: string | null;
  title: string;
  standardCountry: CvCountryStandard;
  mode?: CvMode;
  templateId?: CvTemplateId;
  accentColor?: CvAccentColorId;
  cvLanguage?: CvLanguageCode;
  targetPages?: CvPageCountTarget;
  targetJobId: string | null;
  targetJobTitle: string | null;
  targetProgramSlug?: string | null;
  atsScore: number;
  fullName: string;
  email: string;
  phone: string;
  location: string;
  headline: string;
  summary: string;
  experiences: CvExperienceItem[];
  education: CvEducationItem[];
  skills: string[];
  certifications?: string[];
  languages: CvLanguageItem[];
  programMeta?: CvProgramMeta;
  showReferencesFooter?: boolean;
  coverLetter: string;
  isPaidExport: boolean;
  fingerprint?: string | null;
  identitySignature?: string | null;
  guestAccessHash?: string | null;
  revisionsUsed?: number;
  isLocked?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserRecord {
  id: string;
  email: string;
  passwordHash: string;
  fullName: string;
  role: "user" | "admin" | "super_admin";
  originCountry: string;
  targetCountry: string;
  profession: string;
  experienceYears: number;
  languages: string[];
  cvCredits: number;
  hasAllAccessPass: boolean;
  unlockedProgramSlugs: string[];
  emailVerified: boolean;
  emailVerifiedAt: string | null;
  verificationTokenHash: string | null;
  verificationTokenExpiresAt: string | null;
  verificationSentAt: string | null;
  verificationAttempts: number;
  verificationResendCount: number;
  createdAt: string;
  updatedAt: string;
}

export type PublicUser = Omit<
  UserRecord,
  | "passwordHash"
  | "verificationTokenHash"
  | "verificationTokenExpiresAt"
  | "verificationAttempts"
  | "verificationResendCount"
>;

export type TariffProductKey =
  | "cv_single"
  | "cv_pro"
  | "job_apply_single"
  | "simulator_single"
  | "program_pack"
  | "opportunity_pack"
  | "monthly_pass"
  | "horizon_pass"
  | "expert_review";

export interface ProductTariffConfig {
  key: TariffProductKey;
  eur: number;
  xaf: number;
  creditsGranted: number;
  durationMonths?: number | null;
  enabled: boolean;
  labelFr: string;
  labelEn: string;
  badgeFr: string;
  badgeEn: string;
  summaryFr: string;
  summaryEn: string;
}

export type ExchangeRatesConfig = Record<CurrencyCode, number>;

export type PremiumActionKey =
  | "cv_export"
  | "job_apply"
  | "simulator_breakdown"
  | "program_guides"
  | "opportunity_guides";

export interface PremiumActionSetting {
  key: PremiumActionKey;
  isPremium: boolean;
  updatedAt: string | null;
  updatedBy: string | null;
}

export type PremiumActionsConfig = Record<PremiumActionKey, PremiumActionSetting>;

export interface PlatformPricingConfig {
  id: string;
  products: Record<TariffProductKey, ProductTariffConfig>;
  exchangeRates: ExchangeRatesConfig;
  premiumActions: PremiumActionsConfig;
  updatedBy?: string | null;
  updatedAt: string;
}

export interface SupportSettingsRecord {
  id: string;
  whatsappEnabled: boolean;
  whatsappPhone: string;
  supportTeamNameFr: string;
  supportTeamNameEn: string;
  responseTimeLabelFr: string;
  responseTimeLabelEn: string;
  welcomeMessageFr: string;
  welcomeMessageEn: string;
  defaultPrefillFr: string;
  defaultPrefillEn: string;
  updatedBy?: string | null;
  updatedAt: string;
}

export interface OrderRecord {
  id: string;
  userId: string | null;
  email: string;
  productType: TariffProductKey;
  productRef: string;
  amountEur: number;
  amountXaf: number;
  currency: CurrencyCode;
  paymentMethod: "mobile_money" | "paypal" | "card" | "simulation";
  provider?: "simulation" | "saspay" | "paypal";
  status: "paid" | "pending" | "failed" | "cancelled";
  referenceCode: string;
  externalSessionId?: string | null;
  externalTransactionId?: string | null;
  externalReference?: string | null;
  checkoutUrl?: string | null;
  checkoutNonceHash?: string | null;
  boundCvProfileId?: string | null;
  draftCvSnapshot?: CvDraftSnapshot | null;
  consumedCredits?: number;
  paidAt?: string | null;
  createdAt: string;
}

export interface SyncSettingsRecord {
  id: string;
  intervalMinutes: number;
  autoSyncEnabled: boolean;
  syncJobsEnabled: boolean;
  syncProgramsEnabled: boolean;
  syncBlogCacheEnabled: boolean;
  syncOpportunitiesEnabled?: boolean;
  weeklyIntervalDays?: number;
  lastWeeklySyncAt?: string;
  nextWeeklySyncAt?: string;
  lastSyncAt: string;
  nextSyncAt: string;
  lastStatus: "success" | "partial" | "skipped" | "error";
  updatedAt: string;
}

export type OpportunityCategory = "etudes" | "bourse" | "visiteur" | "affaires";

export interface OpportunityRecord {
  id: string;
  slug: string;
  externalId: string | null;
  countrySlug: string;
  category: OpportunityCategory;
  status: OpenStatus;
  title: string;
  titleEn: string;
  shortSummary: string;
  shortSummaryEn: string;
  fundingOrBudgetLabel: string;
  fundingOrBudgetLabelEn: string;
  estimatedCostEur: number;
  intakeWindowLabel: string;
  intakeWindowLabelEn: string;
  processingTimeLabel: string;
  processingTimeLabelEn: string;
  eligibilityCriteria: string[];
  eligibilityCriteriaEn: string[];
  requiredDocuments: string[];
  requiredDocumentsEn: string[];
  arrivalSupportNote: string;
  arrivalSupportNoteEn: string;
  steps: ProgramStep[];
  stepsEn: ProgramStep[];
  faq: FaqItem[];
  faqEn: FaqItem[];
  officialUrl: string;
  sourceName: string;
  seoTitle: string;
  seoTitleEn: string;
  seoDescription: string;
  seoDescriptionEn: string;
  isFeatured: boolean;
  isActive: boolean;
  isPaidGuide?: boolean;
  guidePriceEur?: number;
  guidePriceXaf?: number;
  syncedAt: string;
  updatedAt: string;
}

export interface SyncLogRecord {
  id: string;
  triggerType: "cron" | "manual" | "startup";
  status: "success" | "partial" | "skipped" | "error";
  itemsAdded: number;
  itemsUpdated: number;
  durationMs: number;
  summary: string;
  details: Record<string, unknown>;
  createdAt: string;
}

export interface ProcedureProgressRecord {
  id: string;
  userId: string;
  programSlug: string;
  completedSteps: number[];
  notes: string;
  updatedAt: string;
}

export interface JobApplicationRecord {
  id: string;
  jobId: string;
  jobSlug: string;
  jobTitle: string;
  company: string;
  recipientEmail: string;
  userId: string | null;
  candidateName: string;
  candidateEmail: string;
  candidatePhone: string;
  message: string;
  cvProfileId: string | null;
  cvSummaryText: string;
  emailDeliveryMode: "gmail-smtp" | "dev-preview" | "unconfigured";
  status: "sent" | "logged_only";
  createdAt: string;
}

export type AnalyticsRange =
  | "today"
  | "24h"
  | "week"
  | "7d"
  | "30d"
  | "90d"
  | "all"
  | "custom";
export type AnalyticsEventType = "page_view" | "action";
export type AnalyticsEventCategory =
  | "navigation"
  | "auth"
  | "cv"
  | "jobs"
  | "commerce"
  | "procedures"
  | "tools"
  | "engagement";
export type AnalyticsMetadataValue = string | number | boolean | null;

export interface AnalyticsEventRecord {
  id: string;
  eventType: AnalyticsEventType;
  eventName: string;
  category: AnalyticsEventCategory;
  path: string;
  routeGroup: string;
  locale: ContentLocale;
  visitorHash: string;
  sessionId: string;
  userId: string | null;
  countryCode: string;
  referrerHost: string;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  deviceType: "mobile" | "tablet" | "desktop";
  browser: string;
  os: string;
  metadata: Record<string, AnalyticsMetadataValue>;
  createdAt: string;
}

export interface AnalyticsTimeSeriesPoint {
  bucket: string;
  label: string;
  pageViews: number;
  visitors: number;
  actions: number;
  paidOrders: number;
  revenueXaf: number;
  revenueEur: number;
}

export interface AnalyticsTopPageItem {
  path: string;
  routeGroup: string;
  locale: ContentLocale;
  views: number;
  visitors: number;
  sharePct: number;
}

export interface AnalyticsRouteGroupItem {
  routeGroup: string;
  views: number;
  visitors: number;
  sharePct: number;
}

export interface AnalyticsActionItem {
  eventName: string;
  category: AnalyticsEventCategory;
  count: number;
  uniqueVisitors: number;
  sharePct: number;
}

export interface AnalyticsCountryItem {
  countryCode: string;
  visits: number;
  visitors: number;
  sharePct: number;
}

export interface AnalyticsBreakdownItem {
  key: string;
  count: number;
  visitors: number;
  sharePct: number;
}

export interface AnalyticsFunnelStep {
  key: string;
  count: number;
  conversionFromPrevPct: number | null;
  conversionFromStartPct: number;
}

export interface AnalyticsProductRevenueItem {
  productType: TariffProductKey;
  ordersCount: number;
  revenueXaf: number;
  revenueEur: number;
  sharePct: number;
}

export interface AnalyticsBusinessSummary {
  newUsersCount: number;
  verifiedUsersCount: number;
  totalUsersAllTime: number;
  verificationRatePct: number;
  cvProfilesCount: number;
  avgAtsScore: number;
  jobApplicationsCount: number;
  procedureUpdatesCount: number;
  totalOrdersCount: number;
  paidOrdersCount: number;
  pendingOrdersCount: number;
  failedOrdersCount: number;
  checkoutConversionPct: number;
  revenueXaf: number;
  revenueEur: number;
  avgOrderXaf: number;
  revenueByProduct: AnalyticsProductRevenueItem[];
  revenueByMethod: AnalyticsBreakdownItem[];
  funnel: AnalyticsFunnelStep[];
}

export interface FirstPartyAnalyticsReport {
  range: AnalyticsRange;
  customFrom?: string | null;
  customTo?: string | null;
  since: string;
  until: string;
  granularity: "hour" | "day";
  quickVisitors?: {
    today: number;
    week: number;
  };
  summary: {
    pageViews: number;
    pageViewsDeltaPct: number | null;
    uniqueVisitors: number;
    visitorsDeltaPct: number | null;
    sessions: number;
    totalActions: number;
    actionsDeltaPct: number | null;
    pagesPerSession: number;
    bounceRatePct: number;
    activeNowVisitors: number;
  };
  series: AnalyticsTimeSeriesPoint[];
  topPages: AnalyticsTopPageItem[];
  routeGroups: AnalyticsRouteGroupItem[];
  topActions: AnalyticsActionItem[];
  topCountries: AnalyticsCountryItem[];
  topReferrers: AnalyticsBreakdownItem[];
  topUtmSources: AnalyticsBreakdownItem[];
  devices: AnalyticsBreakdownItem[];
  browsers: AnalyticsBreakdownItem[];
  operatingSystems: AnalyticsBreakdownItem[];
  locales: AnalyticsBreakdownItem[];
  business: AnalyticsBusinessSummary;
  recentEvents: AnalyticsEventRecord[];
}

export type VercelAnalyticsStatus =
  | "connected"
  | "not_configured"
  | "auth_error"
  | "plan_limited"
  | "error";

export interface VercelAnalyticsSnapshot {
  status: VercelAnalyticsStatus;
  configured: boolean;
  projectId: string | null;
  dashboardUrl: string;
  messageFr: string;
  messageEn: string;
  fetchedAt: string;
  summary: {
    pageviews: number;
    visitors: number;
    customEventsCount: number;
    customEventsAvailable: boolean;
  };
  series: Array<{
    timestamp: string;
    label: string;
    pageviews: number;
    visitors: number;
  }>;
  topPages: Array<{
    path: string;
    pageviews: number;
    visitors: number;
  }>;
  topCountries: Array<{
    country: string;
    pageviews: number;
    visitors: number;
  }>;
  topReferrers: Array<{
    referrer: string;
    pageviews: number;
    visitors: number;
  }>;
  devices: Array<{
    device: string;
    pageviews: number;
    visitors: number;
  }>;
  browsers: Array<{
    browser: string;
    pageviews: number;
    visitors: number;
  }>;
  operatingSystems: Array<{
    os: string;
    pageviews: number;
    visitors: number;
  }>;
  customEvents: Array<{
    eventName: string;
    count: number;
    visitors: number;
  }>;
}

export interface AdminAnalyticsPayload {
  generatedAt: string;
  range: AnalyticsRange;
  customFrom?: string | null;
  customTo?: string | null;
  localeFilter: "all" | "fr" | "en";
  categoryFilter: string;
  firstParty: FirstPartyAnalyticsReport;
  vercel: VercelAnalyticsSnapshot;
}

