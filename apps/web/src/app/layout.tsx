import type { Metadata } from 'next';
import Providers from './providers';
import './globals.css';

const PUBLIC_BASE_URL = process.env.PUBLIC_BASE_URL ?? 'https://sogia.lamthutuc.vn';
const ALLOW_SEARCH_INDEX = process.env.ALLOW_SEARCH_INDEX === 'true';

export const metadata: Metadata = {
  metadataBase: new URL(PUBLIC_BASE_URL),
  title: 'SO GIÁ | Nền tảng Nâng cấp Trải nghiệm Giao diện & Lá chắn Bảo mật WAF',
  description:
    'SO GIÁ tái kiến trúc giao diện thương hiệu theo logo & hệ màu nguyên bản kết hợp lá chắn WAF tại lớp biên — giữ nguyên 100% Web cũ & Link SEO.',
  robots: ALLOW_SEARCH_INDEX
    ? { index: true, follow: true }
    : { index: false, follow: false },
  openGraph: {
    siteName: 'SO GIÁ',
    locale: 'vi_VN',
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body className="sg-neu-page min-h-screen antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
