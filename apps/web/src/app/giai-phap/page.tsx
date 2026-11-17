import type { Metadata } from 'next';
import Link from 'next/link';
import { Eye, Layers, Lock, Radar, ShieldCheck, Zap } from 'lucide-react';
import SiteHeader from '../../components/SiteHeader';

export const metadata: Metadata = {
  title: 'Giải pháp 3 Tầng: Passive EASM, Preview Sandbox & Smart Reverse Proxy WAF | SG-Shield',
  description:
    'Kiến trúc chuyển đổi giao diện chuẩn di động và bảo mật WAF tại lớp biên không sửa mã nguồn gốc, giữ nguyên 100% URL SEO cũ.',
};

const PILLARS = [
  {
    icon: Radar,
    badge: 'TẦNG 1 — PASSIVE EASM',
    title: 'Thu thập Tình báo Bề mặt Thụ động ("Thả cá vào ao")',
    desc: 'Phân tích DNS, chứng chỉ SSL/TLS, HTTP Security Headers, cấu trúc DOM, tốc độ TTFB và điểm nghẽn chuyển đổi mà tuyệt đối không xâm nhập hệ thống nội bộ.',
    highlights: [
      'Chống SSRF đa lớp (chặn dải Private/Loopback/Cloud Metadata)',
      'Đánh giá 3 trụ cột độc lập: Security, UI/UX và Technical SEO',
      'Lưu trữ ảnh chụp chuẩn hóa phục vụ đối chiếu Before/After',
    ],
  },
  {
    icon: Eye,
    badge: 'TẦNG 2 — PREVIEW SANDBOX',
    title: 'Hội đồng AI Chẩn đoán & Phòng Thử Đồ Số Cô lập',
    desc: 'Tự động dựng sẵn phiên bản nâng cấp giao diện cho chính website đối tác qua đường link có mã khóa SHA-256 Token để trải nghiệm trước khi ký hợp đồng.',
    highlights: [
      'Bắt buộc X-Robots-Tag: noindex, nofollow chống trùng lặp SEO',
      'Vô hiệu hóa toàn bộ biểu mẫu thanh toán/submit thật (disable_mutations)',
      'Tích hợp AI CSKH RAG 24/7 và hệ thống Lead Scoring tự động',
    ],
  },
  {
    icon: Zap,
    badge: 'TẦNG 3 — SMART REVERSE PROXY EDGE',
    title: 'Lớp Áo Giáp Biên WAF & Biến đổi Giao diện Động',
    desc: 'Chỉ cần trỏ DNS CNAME qua SG-Shield Edge để kích hoạt tường lửa WAF, Virtual Patching và giao diện di động hiện đại với 0 giây downtime.',
    highlights: [
      'Bảo toàn 100% đường dẫn URL cũ, Canonical và thứ hạng SEO Google',
      'Giữ nguyên quy trình nhập liệu CMS/ERP cũ trên máy chủ gốc',
      'Chặn SQLi, XSS, Path Traversal, Brute-force và ẩn dấu vân tay server',
    ],
  },
];

export default function SolutionsPage() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <SiteHeader />

      <main className="mx-auto max-w-6xl space-y-12 px-6 py-12">
        <header className="rounded-3xl bg-[#0A1628] p-8 text-white sm:p-12">
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-[#10B981]">
            <Layers className="h-4 w-4" />
            Kiến trúc SG-Shield &amp; Experience Platform
          </div>
          <h1 className="mt-4 text-3xl font-extrabold sm:text-4xl">
            Nâng cấp Trải nghiệm &amp; Bảo mật Toàn diện Không cần Đập Web Cũ
          </h1>
          <p className="mt-3 max-w-3xl text-slate-300">
            Giải quyết triệt để bài toán vùng trũng an ninh mạng và giao diện lỗi thời cho doanh nghiệp SME, phòng khám y tế, trường học và hệ thống bán lẻ.
          </p>
        </header>

        <section className="grid gap-6 lg:grid-cols-3">
          {PILLARS.map((p) => {
            const Icon = p.icon;
            return (
              <article
                key={p.badge}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div>
                  <div className="inline-flex items-center gap-2 rounded-lg bg-[#0A1628] px-3 py-1.5 text-xs font-bold text-[#10B981]">
                    <Icon className="h-4 w-4" />
                    {p.badge}
                  </div>
                  <h2 className="mt-4 text-xl font-bold text-[#0A1628]">{p.title}</h2>
                  <p className="mt-2 text-sm text-slate-600">{p.desc}</p>
                  <ul className="mt-4 space-y-2 text-xs text-slate-700">
                    {p.highlights.map((h) => (
                      <li key={h} className="flex items-start gap-2">
                        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            );
          })}
        </section>

        <section className="flex flex-wrap items-center justify-between gap-6 rounded-2xl border border-slate-200 bg-white p-8">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-[#059669]">
              <Lock className="h-4 w-4" />
              Sẵn sàng kiểm thử ngay trên website của bạn
            </div>
            <h2 className="text-xl font-bold text-[#0A1628]">
              Tạo Báo cáo Sức khỏe Số &amp; Bản Xem Trước Giao Diện Mới trong 10 giây
            </h2>
          </div>
          <Link
            href="/"
            className="rounded-xl bg-[#10B981] px-6 py-3 text-sm font-bold text-[#0A1628] hover:bg-emerald-400"
          >
            Chẩn đoán Website Ngay
          </Link>
        </section>
      </main>
    </div>
  );
}
