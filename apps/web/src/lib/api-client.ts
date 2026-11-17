import axios, { AxiosError } from 'axios';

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

export interface DashboardOverviewDto {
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

const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:4000/api/v1',
  timeout: 12000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const correlationId = crypto.randomUUID();
    config.headers['X-Correlation-Id'] = correlationId;
    const previewToken = sessionStorage.getItem('sg_preview_token');
    if (previewToken) {
      config.headers['X-SG-Preview-Token'] = previewToken;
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
        'Không thể kết nối tới máy chủ SG-Shield. Vui lòng thử lại.',
      status: error.response?.status ?? 500,
    };
    return Promise.reject(normalized);
  }
);

export default apiClient;
