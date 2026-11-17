import type { Metadata } from 'next';
import InteractivePreviewBar from '../../../components/InteractivePreviewBar';

export const metadata: Metadata = {
  title: 'Bản xem trước Giao diện Mới & WAF | SG-Shield Sandbox',
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noarchive: true,
    },
  },
};

export default async function PreviewSandboxPage({
  params,
  searchParams,
}: {
  params: Promise<{ previewSlug: string }>;
  searchParams: Promise<{ token?: string; sessionId?: string }>;
}) {
  const { previewSlug } = await params;
  const { token = '', sessionId = 'default-session' } = await searchParams;

  return (
    <InteractivePreviewBar
      previewSlug={previewSlug}
      token={token}
      chatSessionId={sessionId}
    />
  );
}
