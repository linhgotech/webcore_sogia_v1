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
  hasActiveSandbox: boolean;
  jsonLd: Record<string, unknown>;
  createdAt: string;
}

export interface PreviewSandboxDto {
  id: string;
  previewSlug: string;
  domain: string;
  templateKey: string;
  disableMutations: boolean;
  expiresAt: string;
  securityScore: number;
  uxScore: number;
  seoScore: number;
  beforeScreenshotUrl: string | null;
  transformedHtml: string;
  findingsCount: number;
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
