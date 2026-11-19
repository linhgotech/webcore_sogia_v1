import type { Metadata } from 'next';
import SyncProjectPreviewClient from '../../../components/SyncProjectPreviewClient';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ uniqueCode: string }>;
}): Promise<Metadata> {
  const { uniqueCode } = await params;
  return {
    title: `Bản Xem Trước Đồng Bộ ${uniqueCode.toUpperCase()} | SO GIÁ`,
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
}

export default async function UniqueProjectPreviewPage({
  params,
}: {
  params: Promise<{ uniqueCode: string }>;
}) {
  const { uniqueCode } = await params;
  return <SyncProjectPreviewClient uniqueCode={uniqueCode.toUpperCase()} />;
}
