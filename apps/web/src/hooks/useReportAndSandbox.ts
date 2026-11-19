'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import apiClient, {
  type AdminTemplatesListDto,
  type AllowedPageSize,
  type ApiErrorNormalized,
  type AuthUserDto,
  type DashboardOverviewDto,
  type DigitalHealthReportDto,
  type FavoritesListDto,
  type FishpondListDto,
  type IndustryVerticalDto,
  type PreviewSandboxDto,
  type PublicSyncProjectDto,
  type PublishedTemplatesListDto,
  type ReportsListDto,
  type ScanDiagnosisDto,
  type SyncProjectStatusDto,
  type SyncProjectsListDto,
  type SyncRequestDto,
  type SyncRequestStatusDto,
  type SyncRequestsListDto,
  type TemplateStatusDto,
  type UiTemplateDto,
  type UserFavoriteDto,
} from '../lib/api-client';

export function useReportsList(params: {
  page: number;
  limit: AllowedPageSize;
  riskLevel?: string;
  enabled?: boolean;
}) {
  return useQuery<ReportsListDto, ApiErrorNormalized>({
    queryKey: ['sg-reports-list', params.page, params.limit, params.riskLevel ?? 'ALL'],
    queryFn: async () => {
      const { data } = await apiClient.get<ReportsListDto>('/reports', {
        params: {
          page: params.page,
          limit: params.limit,
          riskLevel: params.riskLevel && params.riskLevel !== 'ALL' ? params.riskLevel : undefined,
        },
      });
      return data;
    },
    enabled: params.enabled ?? true,
    staleTime: 20_000,
    retry: false,
  });
}

export function useDashboardOverview(params: {
  page: number;
  limit: AllowedPageSize;
  enabled?: boolean;
}) {
  return useQuery<DashboardOverviewDto, ApiErrorNormalized>({
    queryKey: ['sg-dashboard-overview', params.page, params.limit],
    queryFn: async () => {
      const { data } = await apiClient.get<DashboardOverviewDto>('/dashboard/overview', {
        params: { page: params.page, limit: params.limit },
      });
      return data;
    },
    enabled: params.enabled ?? true,
    refetchInterval: 30_000,
    retry: false,
  });
}

export function useActivateEdgeProxy() {
  return useMutation<
    {
      proxyConfigId: string;
      domain: string;
      status: string;
      wafMode: string;
      testEdgePath: string;
      cnameTarget: string;
    },
    ApiErrorNormalized,
    { targetDomainId: string; wafMode?: 'MONITOR' | 'BLOCK' }
  >({
    mutationFn: async (payload) => {
      const { data } = await apiClient.post('/proxy/activate', payload);
      return data;
    },
  });
}

export function useDigitalHealthReport(slug: string, initialData?: DigitalHealthReportDto) {
  return useQuery<DigitalHealthReportDto, ApiErrorNormalized>({
    queryKey: ['sg-report', slug],
    queryFn: async () => {
      const { data } = await apiClient.get<DigitalHealthReportDto>(`/reports/${slug}`);
      return data;
    },
    initialData,
    staleTime: 60_000,
    retry: false,
  });
}

export function useInitiateDomainScan() {
  return useMutation<
    ScanDiagnosisDto,
    ApiErrorNormalized,
    { domain: string; industryVertical: 'HEALTHCARE' | 'EDUCATION' | 'RETAIL' | 'CORPORATE' | 'PORTAL' }
  >({
    mutationFn: async (payload) => {
      const { data } = await apiClient.post<ScanDiagnosisDto>('/audits/scan', payload);
      return data;
    },
  });
}

export function useCreatePreviewSandbox() {
  return useMutation<
    { sandboxId: string; leadId: string; previewUrl: string; previewSlug: string },
    ApiErrorNormalized,
    { auditId: string; templateKey: string }
  >({
    mutationFn: async (payload) => {
      const { data } = await apiClient.post('/sandboxes', payload);
      return data;
    },
  });
}

export function usePreviewSandbox(
  previewSlug: string,
  token: string,
  path = '/',
  template?: string,
  allowOwnerSession = false
) {
  return useQuery<PreviewSandboxDto, ApiErrorNormalized>({
    queryKey: ['sg-sandbox', previewSlug, token || 'session', path, template ?? 'default'],
    queryFn: async () => {
      const { data } = await apiClient.get<PreviewSandboxDto>(`/sandboxes/${previewSlug}`, {
        params: { token: token || undefined, path, template },
      });
      return data;
    },
    enabled: Boolean(previewSlug && (token || allowOwnerSession)),
    retry: false,
  });
}

export function useMyBoundSandbox(path = '/', template?: string, enabled = false) {
  return useQuery<PreviewSandboxDto, ApiErrorNormalized>({
    queryKey: ['sg-my-sandbox', path, template ?? 'default'],
    queryFn: async () => {
      const { data } = await apiClient.get<PreviewSandboxDto>('/auth/my-sandbox', {
        params: { path, template },
      });
      return data;
    },
    enabled,
    retry: false,
  });
}

export function useFavoritesList(
  params: { sandboxSlug?: string; page: number; limit: AllowedPageSize },
  enabled = false
) {
  return useQuery<FavoritesListDto, ApiErrorNormalized>({
    queryKey: ['sg-favorites', params.sandboxSlug ?? 'all', params.page, params.limit],
    queryFn: async () => {
      const { data } = await apiClient.get<FavoritesListDto>('/favorites', { params });
      return data;
    },
    enabled,
    staleTime: 10_000,
  });
}

export function useAddFavorite() {
  return useMutation<
    UserFavoriteDto,
    ApiErrorNormalized,
    { sandboxSlug: string; templateKey: string; customLabel?: string; previewToken?: string }
  >({
    mutationFn: async (payload) => {
      const { data } = await apiClient.post<UserFavoriteDto>('/favorites', payload);
      return data;
    },
  });
}

export function useRemoveFavorite() {
  return useMutation<{ deleted: boolean; id: string }, ApiErrorNormalized, string>({
    mutationFn: async (favoriteId) => {
      const { data } = await apiClient.delete(`/favorites/${favoriteId}`);
      return data;
    },
  });
}

export function useDeepScanAudit() {
  return useMutation<
    { auditId: string; domain: string; pagesScannedCount: number; totalNormalizedPages: number },
    ApiErrorNormalized,
    { auditId: string; maxPages?: number }
  >({
    mutationFn: async ({ auditId, maxPages = 8 }) => {
      const { data } = await apiClient.post(`/audits/${auditId}/deep-scan`, { maxPages });
      return data;
    },
  });
}

export function useFishpondList(params: {
  status?: string;
  page: number;
  limit: AllowedPageSize;
  enabled?: boolean;
}) {
  return useQuery<FishpondListDto, ApiErrorNormalized>({
    queryKey: ['sg-fishpond', params.status ?? 'ALL', params.page, params.limit],
    queryFn: async () => {
      const { data } = await apiClient.get<FishpondListDto>('/fishpond', {
        params: { status: params.status ?? 'ALL', page: params.page, limit: params.limit },
      });
      return data;
    },
    enabled: params.enabled ?? true,
    staleTime: 15_000,
    retry: false,
  });
}

export function useSuggestFishpond() {
  return useMutation<
    { vertical: string; count: number },
    ApiErrorNormalized,
    { industryVertical: 'HEALTHCARE' | 'EDUCATION' | 'RETAIL' | 'CORPORATE' | 'PORTAL' }
  >({
    mutationFn: async (payload) => {
      const { data } = await apiClient.post('/fishpond/suggest', payload);
      return data;
    },
  });
}

export function useImportFishpond() {
  return useMutation<
    { importedCount: number },
    ApiErrorNormalized,
    { domains: string[]; industryVertical: 'HEALTHCARE' | 'EDUCATION' | 'RETAIL' | 'CORPORATE' | 'PORTAL' }
  >({
    mutationFn: async (payload) => {
      const { data } = await apiClient.post('/fishpond/import', payload);
      return data;
    },
  });
}

export function useDeepScanFromFishpond() {
  return useMutation<
    {
      fishpondId: string;
      domain: string;
      reportUrl: string;
      previewUrl: string;
      pagesScannedCount: number;
      totalNormalizedPages: number;
    },
    ApiErrorNormalized,
    string
  >({
    mutationFn: async (fishpondId) => {
      const { data } = await apiClient.post(`/fishpond/${fishpondId}/deep-scan`);
      return data;
    },
  });
}

export function useSendCustomerChat(sessionId: string) {
  return useMutation<
    {
      sessionId: string;
      reply: string;
      leadScore: number;
      leadTier: 'HOT' | 'WARM' | 'COLD';
      handoverTriggered: boolean;
    },
    ApiErrorNormalized,
    { message: string; sandboxSlug?: string; token?: string }
  >({
    mutationFn: async (payload) => {
      const { data } = await apiClient.post(`/chat/sessions/${sessionId}/messages`, {
        ...payload,
        channel: 'PREVIEW_WIDGET',
      });
      return data;
    },
  });
}

export function useAuthStatus() {
  return useQuery<{ rootInitialized: boolean }, ApiErrorNormalized>({
    queryKey: ['sg-auth-status'],
    queryFn: async () => {
      const { data } = await apiClient.get<{ rootInitialized: boolean }>('/auth/status');
      return data;
    },
    staleTime: 10_000,
  });
}

export function useLoginEmail() {
  return useMutation<
    { token: string; user: AuthUserDto },
    ApiErrorNormalized,
    { email: string; password: string; previewSlug?: string; previewToken?: string }
  >({
    mutationFn: async (payload) => {
      const { data } = await apiClient.post('/auth/login', payload);
      return data;
    },
  });
}

export function useRegisterEmail() {
  return useMutation<
    { token: string; user: AuthUserDto },
    ApiErrorNormalized,
    { email: string; password: string; fullName: string; previewSlug?: string; previewToken?: string }
  >({
    mutationFn: async (payload) => {
      const { data } = await apiClient.post('/auth/register', payload);
      return data;
    },
  });
}

export function useBootstrapRoot() {
  return useMutation<
    { token: string; user: AuthUserDto },
    ApiErrorNormalized,
    { email: string; password: string; fullName: string }
  >({
    mutationFn: async (payload) => {
      const { data } = await apiClient.post('/auth/bootstrap-root', payload);
      return data;
    },
  });
}

// --- Workflow 2: Curated Template Factory Hooks ---

export function usePublishedTemplates(params: {
  industryCategory?: IndustryVerticalDto | 'ALL';
  page: number;
  limit: AllowedPageSize;
}) {
  return useQuery<PublishedTemplatesListDto, ApiErrorNormalized>({
    queryKey: ['sg-templates-published', params.industryCategory ?? 'ALL', params.page, params.limit],
    queryFn: async () => {
      const { data } = await apiClient.get<PublishedTemplatesListDto>('/templates/published', {
        params: {
          industryCategory:
            params.industryCategory && params.industryCategory !== 'ALL'
              ? params.industryCategory
              : undefined,
          page: params.page,
          limit: params.limit,
        },
      });
      return data;
    },
    staleTime: 20_000,
  });
}

export function useAdminTemplates(params: {
  status?: TemplateStatusDto | 'ALL';
  industryCategory?: IndustryVerticalDto | 'ALL';
  page: number;
  limit: AllowedPageSize;
  enabled?: boolean;
}) {
  return useQuery<AdminTemplatesListDto, ApiErrorNormalized>({
    queryKey: [
      'sg-templates-admin',
      params.status ?? 'ALL',
      params.industryCategory ?? 'ALL',
      params.page,
      params.limit,
    ],
    queryFn: async () => {
      const { data } = await apiClient.get<AdminTemplatesListDto>('/templates', {
        params: {
          status: params.status && params.status !== 'ALL' ? params.status : undefined,
          industryCategory:
            params.industryCategory && params.industryCategory !== 'ALL'
              ? params.industryCategory
              : undefined,
          page: params.page,
          limit: params.limit,
        },
      });
      return data;
    },
    enabled: params.enabled ?? true,
    staleTime: 10_000,
    retry: false,
  });
}

export function useGenerateDraftTemplate() {
  return useMutation<
    UiTemplateDto,
    ApiErrorNormalized,
    {
      industryCategory: IndustryVerticalDto;
      name: string;
      storyTitle?: string;
      description: string;
      layoutMode: string;
      tier?: 'FREE' | 'EMAIL_UNLOCKED';
      designBrief?: string;
      code?: string;
    }
  >({
    mutationFn: async (payload) => {
      const { data } = await apiClient.post<UiTemplateDto>('/templates/generate', payload);
      return data;
    },
  });
}

export function useUpdateTemplate() {
  return useMutation<
    UiTemplateDto,
    ApiErrorNormalized,
    {
      id: string;
      status?: TemplateStatusDto;
      name?: string;
      storyTitle?: string;
      description?: string;
      layoutMode?: string;
      tier?: 'FREE' | 'EMAIL_UNLOCKED';
    }
  >({
    mutationFn: async ({ id, ...body }) => {
      const { data } = await apiClient.patch<UiTemplateDto>(`/templates/${id}`, body);
      return data;
    },
  });
}

export function useDeleteTemplate() {
  return useMutation<{ deleted: boolean }, ApiErrorNormalized, string>({
    mutationFn: async (id) => {
      const { data } = await apiClient.delete(`/templates/${id}`);
      return data;
    },
  });
}

// --- Workflow 1: Outbound Deterministic Sync Projects (/p/SG-XXXXXX) ---

export function useCreateSyncProject() {
  return useMutation<
    {
      id: string;
      uniqueCode: string;
      targetDomain: string;
      previewUrl: string;
      status: SyncProjectStatusDto;
      template: { id: string; code: string; name: string; layoutMode: string };
      securitySummary: {
        publicSlug: string;
        securityScore: number;
        uxScore: number;
        seoScore: number;
        overallRiskLevel: string;
      } | null;
      extractedStats: {
        menusCount: number;
        productsServicesCount: number;
        articlesCount: number;
        urlMappingsCount: number;
        hasLogo: boolean;
        hasTaxId: boolean;
      };
    },
    ApiErrorNormalized,
    { domain: string; industryVertical: IndustryVerticalDto; templateId?: string }
  >({
    mutationFn: async (payload) => {
      const { data } = await apiClient.post('/sync-projects', payload);
      return data;
    },
  });
}

export function useAdminSyncProjects(params: {
  status?: SyncProjectStatusDto | 'ALL';
  page: number;
  limit: AllowedPageSize;
  enabled?: boolean;
}) {
  return useQuery<SyncProjectsListDto, ApiErrorNormalized>({
    queryKey: ['sg-sync-projects', params.status ?? 'ALL', params.page, params.limit],
    queryFn: async () => {
      const { data } = await apiClient.get<SyncProjectsListDto>('/sync-projects', {
        params: {
          status: params.status && params.status !== 'ALL' ? params.status : undefined,
          page: params.page,
          limit: params.limit,
        },
      });
      return data;
    },
    enabled: params.enabled ?? true,
    staleTime: 10_000,
    retry: false,
  });
}

export function useUpdateSyncProject() {
  return useMutation<
    unknown,
    ApiErrorNormalized,
    { id: string; templateId?: string; status?: SyncProjectStatusDto }
  >({
    mutationFn: async ({ id, ...body }) => {
      const { data } = await apiClient.patch(`/sync-projects/${id}`, body);
      return data;
    },
  });
}

export function usePublicSyncProject(uniqueCode: string) {
  return useQuery<PublicSyncProjectDto, ApiErrorNormalized>({
    queryKey: ['sg-public-project', uniqueCode],
    queryFn: async () => {
      const { data } = await apiClient.get<PublicSyncProjectDto>(`/p/${encodeURIComponent(uniqueCode)}`);
      return data;
    },
    enabled: Boolean(uniqueCode),
    retry: false,
  });
}

// --- Workflow 3: Inbound Self-Service Sync Requests ---

export function useCreateSyncRequest() {
  return useMutation<
    SyncRequestDto,
    ApiErrorNormalized,
    { customerDomain: string; selectedTemplateId: string; customerPhone?: string; note?: string }
  >({
    mutationFn: async (payload) => {
      const { data } = await apiClient.post<SyncRequestDto>('/sync-requests', payload);
      return data;
    },
  });
}

export function useMySyncRequests(params: {
  page: number;
  limit: AllowedPageSize;
  enabled?: boolean;
}) {
  return useQuery<SyncRequestsListDto, ApiErrorNormalized>({
    queryKey: ['sg-my-sync-requests', params.page, params.limit],
    queryFn: async () => {
      const { data } = await apiClient.get<SyncRequestsListDto>('/sync-requests/mine', {
        params: { page: params.page, limit: params.limit },
      });
      return data;
    },
    enabled: params.enabled ?? false,
    refetchInterval: 8000,
    retry: false,
  });
}

export function useAdminSyncRequests(params: {
  status?: SyncRequestStatusDto | 'ALL';
  page: number;
  limit: AllowedPageSize;
  enabled?: boolean;
}) {
  return useQuery<SyncRequestsListDto, ApiErrorNormalized>({
    queryKey: ['sg-admin-sync-requests', params.status ?? 'ALL', params.page, params.limit],
    queryFn: async () => {
      const { data } = await apiClient.get<SyncRequestsListDto>('/sync-requests', {
        params: {
          status: params.status && params.status !== 'ALL' ? params.status : undefined,
          page: params.page,
          limit: params.limit,
        },
      });
      return data;
    },
    enabled: params.enabled ?? true,
    refetchInterval: 10_000,
    retry: false,
  });
}

export function useProcessSyncRequest() {
  return useMutation<SyncRequestDto, ApiErrorNormalized, string>({
    mutationFn: async (requestId) => {
      const { data } = await apiClient.post<SyncRequestDto>(`/sync-requests/${requestId}/process`);
      return data;
    },
  });
}
