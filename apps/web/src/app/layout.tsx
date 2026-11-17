import type { Metadata } from 'next';
import './globals.css';
import Providers from './providers';

const PUBLIC_BASE_URL = process.env.PUBLIC_BASE_URL ?? 'https://sogia.lamthutuc.vn';
const ALLOW_SEARCH_INDEX = process.env.ALLOW_SEARCH_INDEX === 'true';

export const metadata: Metadata = {
  metadataBase: new URL(PUBLIC_BASE_URL),
  title: 'SG-Shield & Experience Platform | Chuyển đổi Giao diện & Bảo mật Biên WAF',
  description:
    'Nâng cấp giao diện hiện đại chuẩn di động và kích hoạt lá chắn WAF 24/7 qua Reverse Proxy, giữ nguyên 100% URL SEO và máy chủ gốc.',
  robots: ALLOW_SEARCH_INDEX
    ? { index: true, follow: true }
    : { index: false, follow: false },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body className="min-h-screen bg-[#F8FAFC] text-[#0F172A] antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
