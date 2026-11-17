'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import apiClient, {
  type ApiErrorNormalized,
  type DigitalHealthReportDto,
  type PreviewSandboxDto,
} from '../lib/api-client';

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
    { targetDomainId: string; domain: string; status: string; message: string },
    ApiErrorNormalized,
    { domain: string; industryVertical: 'HEALTHCARE' | 'EDUCATION' | 'RETAIL' | 'CORPORATE' | 'PORTAL' }
  >({
    mutationFn: async (payload) => {
      const { data } = await apiClient.post('/audits/scan', payload);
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

export function usePreviewSandbox(previewSlug: string, token: string) {
  return useQuery<PreviewSandboxDto, ApiErrorNormalized>({
    queryKey: ['sg-sandbox', previewSlug, token],
    queryFn: async () => {
      const { data } = await apiClient.get<PreviewSandboxDto>(
        `/sandboxes/${previewSlug}`,
        { params: { token } }
      );
      return data;
    },
    enabled: Boolean(previewSlug && token),
    retry: false,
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
