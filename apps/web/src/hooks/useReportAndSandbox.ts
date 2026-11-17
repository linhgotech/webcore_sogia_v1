'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import apiClient, {
  type ApiErrorNormalized,
  type DashboardOverviewDto,
  type DigitalHealthReportDto,
  type FishpondListDto,
  type PreviewSandboxDto,
  type ReportSummaryItemDto,
  type ScanDiagnosisDto,
} from '../lib/api-client';

export function useReportsList() {
  return useQuery<{ items: ReportSummaryItemDto[] }, ApiErrorNormalized>({
    queryKey: ['sg-reports-list'],
    queryFn: async () => {
      const { data } = await apiClient.get<{ items: ReportSummaryItemDto[] }>('/reports');
      return data;
    },
    staleTime: 30_000,
  });
}

export function useDashboardOverview() {
  return useQuery<DashboardOverviewDto, ApiErrorNormalized>({
    queryKey: ['sg-dashboard-overview'],
    queryFn: async () => {
      const { data } = await apiClient.get<DashboardOverviewDto>('/dashboard/overview');
      return data;
    },
    refetchInterval: 30_000,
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
  template?: string
) {
  return useQuery<PreviewSandboxDto, ApiErrorNormalized>({
    queryKey: ['sg-sandbox', previewSlug, token, path, template ?? 'default'],
    queryFn: async () => {
      const { data } = await apiClient.get<PreviewSandboxDto>(
        `/sandboxes/${previewSlug}`,
        { params: { token, path, template } }
      );
      return data;
    },
    enabled: Boolean(previewSlug && token),
    retry: false,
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

export function useFishpondList(status = 'ALL') {
  return useQuery<FishpondListDto, ApiErrorNormalized>({
    queryKey: ['sg-fishpond', status],
    queryFn: async () => {
      const { data } = await apiClient.get<FishpondListDto>('/fishpond', {
        params: { status },
      });
      return data;
    },
    staleTime: 15_000,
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
