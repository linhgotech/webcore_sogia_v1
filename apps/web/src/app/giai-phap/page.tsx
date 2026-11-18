import type { Metadata } from 'next';
import Link from 'next/link';
import { Eye, Layers, Lock, Radar, ShieldCheck, Zap } from 'lucide-react';
import SiteHeader from '../../components/SiteHeader';

export const metadata: Metadata = {
  title: 'Giải pháp 3 Tầng: Passive EASM, Preview Sandbox & Smart Reverse Proxy WAF | SO GIÁ',
  description:
    'Kiến trúc chuyển đổi giao diện theo bản sắc thương hiệu và bảo mật WAF tại lớp biên không sửa mã nguồn gốc, giữ nguyên 100% URL SEO cũ.',
};

const PILLARS = [
  {
    icon: Radar,
    badge: 'TẦNG 1 — PASSIVE EASM',
    title: 'Thu thập Tình báo Bề mặt Thụ động ("Thả cá vào ao")',
    desc: 'Phân tích DNS, chứng chỉ SSL/TLS, HTTP Security Headers, nhận diện logo, màu sắc thương hiệu và điểm nghẽn chuyển đổi mà tuyệt đối không xâm nhập hệ thống nội bộ.',
    highlights: [
      'Chống SSRF đa lớp (chặn dải Private/Loopback/Cloud Metadata)',
      'Đánh giá 3 trụ cột độc lập: Security, UI/UX và Technical SEO',
      'Trích xuất Logo & Hệ màu nguyên bản làm chuẩn phối giao diện',
    ],
  },
  {
    icon: Eye,
    badge: 'TẦNG 2 — PREVIEW SANDBOX',
    title: 'Hội đồng AI Chẩn đoán & Phòng Thử Đồ Độc bản',
    desc: 'Dựng sẵn 12 chủ đề câu chuyện thương hiệu cho chính website đối tác qua đường link có mã khóa Token để tự do phối thử trước khi triển khai.',
    highlights: [
      'Bắt buộc X-Robots-Tag: noindex, nofollow chống trùng lặp SEO',
      'Cô lập tuyệt đối website doanh nghiệp, bảo mật quyền riêng tư',
      'Lưu bộ sưu tập giao diện ưa thích sau khi đăng ký Email',
    ],
  },
  {
    icon: Zap,
    badge: 'TẦNG 3 — SMART REVERSE PROXY EDGE',
    title: 'Lớp Áo Giáp Biên WAF & Biến đổi Giao diện Động',
    desc: 'Chỉ cần trỏ DNS CNAME qua SO GIÁ Edge để kích hoạt tường lửa WAF, Virtual Patching và giao diện di động hiện đại với 0 giây downtime.',
    highlights: [
      'Bảo toàn 100% đường dẫn URL cũ, Canonical và thứ hạng SEO Google',
      'Giữ nguyên quy trình nhập liệu CMS/ERP cũ trên máy chủ gốc',
      'Chặn SQLi, XSS, Path Traversal, Brute-force và ẩn dấu vân tay server',
    ],
  },
];

export default function SolutionsPage() {
  return (
    <div className="sg-neu-page min-h-screen">
      <SiteHeader />

      <main className="mx-auto max-w-6xl space-y-10 px-6 py-12">
        <header className="sg-neu-card rounded-3xl p-8 sm:p-12">
          <div className="sg-neu-pill inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-extrabold text-amber-800">
            <Layers className="h-4 w-4 text-amber-600" />
            Kiến trúc SO GIÁ Platform
          </div>
          <h1 className="mt-4 text-3xl font-black text-slate-900 sm:text-4xl">
            Nâng cấp Giao diện Thương hiệu &amp; Bảo mật WAF Không cần Đập Web Cũ
          </h1>
          <p className="mt-3 max-w-3xl text-sm text-slate-600 sm:text-base">
            Khoác lên website doanh nghiệp những chủ đề giao diện hiện đại lấy chính logo và màu sắc đặc trưng làm chuẩn, bảo vệ toàn diện ở lớp biên mà không làm gián đoạn vận hành.
          </p>
        </header>

        <section className="grid gap-6 lg:grid-cols-3">
          {PILLARS.map((p) => {
            const Icon = p.icon;
            return (
              <article
                key={p.badge}
                className="sg-neu-card flex flex-col justify-between rounded-3xl p-6"
              >
                <div>
                  <div className="sg-neu-pill inline-flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-extrabold text-amber-800">
                    <Icon className="h-4 w-4 text-amber-600" />
                    {p.badge}
                  </div>
                  <h2 className="mt-4 text-lg font-extrabold text-slate-900">{p.title}</h2>
                  <p className="mt-2 text-sm text-slate-600">{p.desc}</p>
                  <ul className="mt-4 space-y-2 text-xs text-slate-700">
                    {p.highlights.map((h) => (
                      <li key={h} className="flex items-start gap-2">
                        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            );
          })}
        </section>

        <section className="sg-neu-card flex flex-wrap items-center justify-between gap-6 rounded-3xl p-8">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-extrabold text-amber-700">
              <Lock className="h-4 w-4" />
              Sẵn sàng trải nghiệm giao diện mới trên chính website của bạn
            </div>
            <h2 className="text-xl font-black text-slate-900">
              Đăng nhập bằng Email để mở khóa 12 chủ đề &amp; lưu bộ sưu tập ưa thích
            </h2>
          </div>
          <Link href="/login" className="sg-neu-btn-gold rounded-2xl px-6 py-3 text-sm font-extrabold">
            Truy cập SO GIÁ Ngay
          </Link>
        </section>
      </main>
    </div>
  );
}
