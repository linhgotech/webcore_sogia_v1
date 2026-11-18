import axios, { AxiosError } from 'axios';

export type AllowedPageSize = 5 | 10 | 20 | 50;

export interface PaginationMetaDto {
  page: number;
  limit: AllowedPageSize;
  totalItems: number;
  totalPages: number;
}

export interface BrandPaletteDto {
  primaryColor: string;
  secondaryColor: string;
  backgroundTint: string;
  contrastText: '#FFFFFF' | '#0F172A';
  source: string;
}

export interface AvailableThemeDto {
  key: string;
  name: string;
  storyTitle: string;
  description: string;
  tier: 'FREE' | 'EMAIL_UNLOCKED';
  locked: boolean;
}

export interface AuthUserDto {
  id: string;
  email: string;
  fullName: string;
  role: 'SUPER_ADMIN' | 'AGENCY_ADMIN' | 'CLIENT_OWNER' | 'CLIENT_IT' | 'SALES_REP';
  isAdmin: boolean;
  organizationId: string;
  boundDomains: string[];
}

export interface UserFavoriteDto {
  id: string;
  sandboxSlug: string;
  domain: string;
  industryVertical: string;
  templateKey: string;
  customLabel: string | null;
  brandPaletteSnapshot: Record<string, unknown>;
  createdAt: string;
}

export interface SecurityFindingDto {
  id: string;
  category: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO';
  title: string;
  evidenceSnippet: string;
  businessImpact: string;
  virtualPatchAvailable: boolean;
  remediationSummary: string;
}

export interface CrawledPageDto {
  id: string;
  url: string;
  path: string;
  pageType: string;
  httpStatus: number;
  ttfbMs: number;
  title: string | null;
  metaDescription: string | null;
  canonicalUrl: string | null;
  h1Text: string | null;
  hasViewport: boolean;
  wordCount: number;
  imgTotal: number;
  imgMissingAlt: number;
  mixedContentCount: number;
  securityHeadersScore: number;
  uxScore: number;
  seoScore: number;
  issues: string[];
}

export interface StructuredSiteContentDto {
  domain: string;
  originUrl: string;
  brandName: string;
  logoUrl: string | null;
  faviconUrl?: string | null;
  brandPalette?: BrandPaletteDto;
  pageTitle: string;
  metaDescription: string;
  canonicalUrl: string;
  hero: {
    headline: string;
    subheadline: string;
    heroImageUrl: string | null;
    ctaText: string;
    ctaHref: string;
  };
  navItems: Array<{ label: string; href: string }>;
  cards: Array<{
    title: string;
    description: string;
    imageUrl: string | null;
    priceText: string | null;
    href: string;
    tag: string;
  }>;
  highlights: string[];
  contacts: {
    phones: string[];
    emails: string[];
    addresses: string[];
  };
}

export interface DigitalHealthReportDto {
  auditId: string;
  publicSlug: string;
  domain: string;
  industryVertical: string;
  securityScore: number;
  uxScore: number;
  seoScore: number;
  overallRiskLevel: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  executiveSummary: string;
  cwvBaseline: {
    lcpMs?: number;
    cls?: number;
    inpMs?: number;
    ttfbMs?: number;
  };
  techStack: Record<string, string>;
  findings: SecurityFindingDto[];
  uiAuditReport: {
    mobileReadinessScore: number;
    accessibilityScore: number;
    recommendedTemplateId: string;
    aiRedesignRationale: string;
    estimatedConversionLift: string;
  } | null;
  crawledPages?: CrawledPageDto[];
  hasActiveSandbox: boolean;
  jsonLd: Record<string, unknown>;
  createdAt: string;
}

export interface PreviewSandboxDto {
  id: string;
  previewSlug: string;
  chatSessionId: string | null;
  domain: string;
  originUrl?: string;
  industryVertical?: string;
  templateKey: string;
  unlockedLibrary?: boolean;
  availableThemes?: AvailableThemeDto[];
  brandPalette?: BrandPaletteDto;
  disableMutations: boolean;
  expiresAt: string;
  securityScore: number;
  uxScore: number;
  seoScore: number;
  techStack?: Record<string, string>;
  findings?: SecurityFindingDto[];
  beforeScreenshotUrl: string | null;
  transformedHtml: string;
  structuredContent?: StructuredSiteContentDto;
  activePath?: string;
  availablePages?: Array<{
    path: string;
    pageType: string;
    title: string | null;
    httpStatus: number;
    uxScore: number;
    seoScore: number;
  }>;
  findingsCount: number;
}

export interface FishpondItemDto {
  id: string;
  domain: string;
  industryVertical: 'HEALTHCARE' | 'EDUCATION' | 'RETAIL' | 'CORPORATE' | 'PORTAL';
  discoverySource: string;
  discoveredFromDomain: string | null;
  detectedSignals: {
    reason?: string;
    titleHint?: string;
    serverHint?: string;
    reachable?: boolean;
    missingSecurityHeaders?: number;
  };
  opportunityScore: number;
  status: string;
  auditSlug: string | null;
  updatedAt: string;
}

export interface FishpondListDto {
  summary: {
    total: number;
    suggested: number;
    scannedDeep: number;
  };
  pagination: PaginationMetaDto;
  items: FishpondItemDto[];
}

export interface ScanDiagnosisDto {
  targetDomainId: string;
  auditId: string;
  domain: string;
  status: string;
  reportSlug: string;
  reportUrl: string;
  previewSlug: string;
  previewUrl: string;
  chatSessionId: string;
  securityScore: number;
  uxScore: number;
  seoScore: number;
  overallRiskLevel: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  findingsCount: number;
  message: string;
}

export interface ReportSummaryItemDto {
  auditId: string;
  publicSlug: string;
  domain: string;
  industryVertical: string;
  domainStatus: string;
  securityScore: number;
  uxScore: number;
  seoScore: number;
  overallRiskLevel: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  findingsCount: number;
  hasActiveSandbox: boolean;
  createdAt: string;
}

export interface ReportsListDto {
  pagination: PaginationMetaDto;
  items: ReportSummaryItemDto[];
}

export interface FavoritesListDto {
  pagination: PaginationMetaDto;
  items: UserFavoriteDto[];
}

export interface DashboardOverviewDto {
  pagination: {
    leads: PaginationMetaDto;
    domains: PaginationMetaDto;
    wafLogs: PaginationMetaDto;
  };
  kpis: {
    totalDomains: number;
    totalAudits: number;
    totalSandboxes: number;
    hotLeadsCount: number;
    warmLeadsCount: number;
    totalWafBlocked: number;
  };
  recentLeads: Array<{
    id: string;
    domain: string;
    reportSlug: string;
    securityScore: number;
    uxScore: number;
    leadScore: number;
    leadTier: 'HOT' | 'WARM' | 'COLD';
    pipelineStage: string;
    updatedAt: string;
  }>;
  recentDomains: Array<{
    id: string;
    domain: string;
    status: string;
    industryVertical: string;
    cnameTarget: string;
    proxyEnabled: boolean;
    wafMode: string;
    updatedAt: string;
  }>;
  recentWafLogs: Array<{
    id: string;
    domain: string;
    method: string;
    path: string;
    ruleId: string;
    actionTaken: string;
    riskScore: number;
    createdAt: string;
  }>;
}

export interface ApiErrorNormalized {
  code: string;
  message: string;
  status: number;
}

export interface ActiveSandboxRef {
  previewSlug: string;
  token: string;
  domain?: string;
}

const ACTIVE_SANDBOX_STORAGE_KEY = 'sg_active_sandbox';

export function saveActiveSandboxRef(ref: ActiveSandboxRef) {
  if (typeof window === 'undefined' || !ref.previewSlug || !ref.token) return;
  localStorage.setItem(ACTIVE_SANDBOX_STORAGE_KEY, JSON.stringify(ref));
  sessionStorage.setItem('sg_preview_token', ref.token);
}

export function getActiveSandboxRef(): ActiveSandboxRef | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(ACTIVE_SANDBOX_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ActiveSandboxRef;
    if (parsed.previewSlug && parsed.token) return parsed;
    return null;
  } catch {
    return null;
  }
}

export function clearActiveSandboxRef() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(ACTIVE_SANDBOX_STORAGE_KEY);
  sessionStorage.removeItem('sg_preview_token');
}

const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:4000/api/v1',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    config.headers['X-Correlation-Id'] = crypto.randomUUID();
    const previewToken = sessionStorage.getItem('sg_preview_token');
    if (previewToken) {
      config.headers['X-SG-Preview-Token'] = previewToken;
    }
    const authToken = localStorage.getItem('sg_auth_token');
    if (authToken) {
      config.headers.Authorization = `Bearer ${authToken}`;
    }
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ error?: string; message?: string }>) => {
    const normalized: ApiErrorNormalized = {
      code: error.response?.data?.error ?? 'NETWORK_ERROR',
      message:
        error.response?.data?.message ??
        'Không thể kết nối tới máy chủ SO GIÁ. Vui lòng thử lại.',
      status: error.response?.status ?? 500,
    };
    return Promise.reject(normalized);
  }
);

export default apiClient;
