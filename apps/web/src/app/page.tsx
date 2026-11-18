'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Crown,
  FileBarChart2,
  Fish,
  Globe,
  Heart,
  Layers,
  Loader2,
  Lock,
  LogIn,
  Monitor,
  Palette,
  Radar,
  Smartphone,
  Sparkles,
  Trash2,
} from 'lucide-react';
import SiteHeader from '../components/SiteHeader';
import { useActiveSandboxRef, useAuth } from '../components/AuthProvider';
import ModernPreviewRenderer, { STORY_THEMES_CATALOG } from '../components/ModernPreviewRenderer';
import PaginationControls from '../components/PaginationControls';
import type { ActiveSandboxRef, AllowedPageSize } from '../lib/api-client';
import {
  useAddFavorite,
  useFavoritesList,
  useInitiateDomainScan,
  useMyBoundSandbox,
  usePreviewSandbox,
  useRemoveFavorite,
} from '../hooks/useReportAndSandbox';

const DOMAIN_VALIDATION_REGEX =
  /^(?=.{3,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/i;

export default function HomePage() {
  const router = useRouter();
  const { user, isLoading: authLoading, isAdmin } = useAuth();
  const activeSandboxRef = useActiveSandboxRef();

  if (authLoading) {
    return (
      <div className="sg-neu-page min-h-screen">
        <SiteHeader />
        <main className="mx-auto flex max-w-5xl items-center justify-center px-6 py-24">
          <div className="sg-neu-card flex items-center gap-3 rounded-3xl px-8 py-6 text-sm font-semibold text-slate-600">
            <Loader2 className="h-5 w-5 animate-spin text-amber-600" />
            Đang tải không gian SO GIÁ...
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="sg-neu-page min-h-screen">
      <SiteHeader />
      {isAdmin ? (
        <AdminScanWorkspace onNavigate={(url) => router.push(url)} />
      ) : (
        <ClientBrandThemeStudio
          userLoggedIn={Boolean(user)}
          userBoundDomains={user?.boundDomains ?? []}
          activeSandboxRef={activeSandboxRef}
        />
      )}
    </div>
  );
}

function AdminScanWorkspace({ onNavigate }: { onNavigate: (url: string) => void }) {
  const scanMutation = useInitiateDomainScan();

  const [domainInput, setDomainInput] = useState('');
  const [vertical, setVertical] = useState<
    'HEALTHCARE' | 'EDUCATION' | 'RETAIL' | 'CORPORATE' | 'PORTAL'
  >('CORPORATE');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [scanResult, setScanResult] = useState<{
    domain: string;
    reportUrl: string;
    previewUrl: string;
    securityScore: number;
    uxScore: number;
    seoScore: number;
    overallRiskLevel: string;
    findingsCount: number;
    message: string;
  } | null>(null);

  const handleQuickScan = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setScanResult(null);

    const cleaned = domainInput
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/\/.*$/, '');

    if (!DOMAIN_VALIDATION_REGEX.test(cleaned)) {
      setErrorMsg('Tên miền không hợp lệ. Vui lòng nhập dạng example.vn.');
      return;
    }

    scanMutation.mutate(
      { domain: cleaned, industryVertical: vertical },
      {
        onSuccess: (res) => {
          setScanResult({
            domain: res.domain,
            reportUrl: res.reportUrl,
            previewUrl: res.previewUrl,
            securityScore: res.securityScore,
            uxScore: res.uxScore,
            seoScore: res.seoScore,
            overallRiskLevel: res.overallRiskLevel,
            findingsCount: res.findingsCount,
            message: res.message,
          });
        },
        onError: (err) => setErrorMsg(err.message),
      }
    );
  };

  return (
    <main className="mx-auto max-w-5xl space-y-8 px-6 py-12">
      {/* Spacious Uncluttered SO GIA Admin Scanner Console */}
      <section className="sg-neu-card rounded-3xl p-8 sm:p-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="sg-neu-card-sm flex h-16 w-16 items-center justify-center rounded-2xl p-1.5">
              <Image src="/logo-sogia.png" alt="SO GIÁ" width={48} height={48} className="h-12 w-12 object-contain" />
            </div>
            <div>
              <span className="sg-neu-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-extrabold text-amber-800">
                <Crown className="h-3.5 w-3.5 text-amber-600" />
                SO GIÁ • QUYỀN QUẢN TRỊ QUÉT DOMAIN
              </span>
              <h1 className="mt-2 text-2xl font-black tracking-tight text-slate-900">
                Chẩn đoán Website &amp; Khởi tạo Sandbox Độc bản
              </h1>
            </div>
          </div>
        </div>

        <form onSubmit={handleQuickScan} className="mt-8 flex flex-col gap-3 sm:flex-row">
          <div className="sg-neu-inset flex flex-1 items-center gap-2.5 rounded-2xl px-4 py-3.5">
            <Globe className="h-5 w-5 text-amber-600" />
            <input
              type="text"
              value={domainInput}
              onChange={(e) => setDomainInput(e.target.value)}
              placeholder="Nhập tên miền khách hàng (vd: doanhnghiep.vn)"
              aria-label="Nhập tên miền cần chẩn đoán"
              className="w-full bg-transparent text-sm font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          <select
            value={vertical}
            onChange={(e) => setVertical(e.target.value as typeof vertical)}
            aria-label="Chọn ngành nghề"
            className="sg-neu-inset cursor-pointer rounded-2xl px-4 py-3.5 text-sm font-semibold text-slate-800 focus:outline-none"
          >
            <option value="CORPORATE">Doanh nghiệp SME</option>
            <option value="HEALTHCARE">Y tế / Phòng khám</option>
            <option value="RETAIL">Chuỗi bán lẻ / TMĐT</option>
            <option value="EDUCATION">Giáo dục / Đào tạo</option>
            <option value="PORTAL">Cổng thông tin</option>
          </select>

          <button
            type="submit"
            disabled={scanMutation.isPending}
            className="sg-neu-btn-gold inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-extrabold transition disabled:opacity-60"
          >
            {scanMutation.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Đang quét...
              </>
            ) : (
              <>
                <Radar className="h-4 w-4" />
                Quét &amp; Dựng Preview
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        {errorMsg && (
          <p role="alert" className="mt-3 text-sm font-bold text-red-600">
            {errorMsg}
          </p>
        )}

        {scanResult && (
          <div className="sg-neu-card-sm mt-6 rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-sm font-bold text-emerald-700">
                  <CheckCircle2 className="h-5 w-5" />
                  {scanResult.message}
                </div>
                <div className="mt-2 flex flex-wrap gap-2 text-xs font-bold text-slate-700">
                  <span className="sg-neu-pill rounded-xl px-3 py-1">
                    Security: {scanResult.securityScore}/100
                  </span>
                  <span className="sg-neu-pill rounded-xl px-3 py-1">
                    UX: {scanResult.uxScore}/100
                  </span>
                  <span className="sg-neu-pill rounded-xl px-3 py-1">
                    SEO: {scanResult.seoScore}/100
                  </span>
                  <span className="sg-neu-pill rounded-xl px-3 py-1 text-amber-800">
                    {scanResult.overallRiskLevel} • {scanResult.findingsCount} phát hiện
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate(scanResult.reportUrl)}
                  className="sg-neu-btn-soft rounded-xl px-4 py-2.5 text-xs font-bold text-slate-800"
                >
                  Xem Báo cáo Từng Page
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate(scanResult.previewUrl)}
                  className="sg-neu-btn-gold rounded-xl px-4 py-2.5 text-xs font-extrabold"
                >
                  Mở Link Sandbox Khách Hàng
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Spacious Admin Navigation Shortcuts */}
      <section className="grid gap-5 md:grid-cols-3">
        <Link href="/ao-ca" className="sg-neu-card rounded-3xl p-6 transition hover:-translate-y-0.5">
          <Fish className="h-7 w-7 text-amber-600" />
          <h2 className="mt-3 text-base font-extrabold text-slate-900">Kho Ao Cá Tiềm Năng</h2>
          <p className="mt-1 text-xs text-slate-600">
            AI tự gợi ý &amp; lưu tên miền cần nâng cấp để quét sâu 1-click.
          </p>
        </Link>
        <Link href="/bao-cao" className="sg-neu-card rounded-3xl p-6 transition hover:-translate-y-0.5">
          <FileBarChart2 className="h-7 w-7 text-amber-600" />
          <h2 className="mt-3 text-base font-extrabold text-slate-900">Kho Báo cáo Sức khỏe</h2>
          <p className="mt-1 text-xs text-slate-600">
            Tra cứu lịch sử kiểm định bảo mật, UX &amp; Technical SEO.
          </p>
        </Link>
        <Link href="/quan-tri" className="sg-neu-card rounded-3xl p-6 transition hover:-translate-y-0.5">
          <Activity className="h-7 w-7 text-amber-600" />
          <h2 className="mt-3 text-base font-extrabold text-slate-900">Command Center</h2>
          <p className="mt-1 text-xs text-slate-600">
            Theo dõi Leads, kích hoạt Reverse Proxy &amp; nhật ký WAF.
          </p>
        </Link>
      </section>
    </main>
  );
}

function ClientBrandThemeStudio({
  userLoggedIn,
  userBoundDomains,
  activeSandboxRef,
}: {
  userLoggedIn: boolean;
  userBoundDomains: string[];
  activeSandboxRef: ActiveSandboxRef | null;
}) {
  const [selectedPath, setSelectedPath] = useState('/');
  const [selectedTheme, setSelectedTheme] = useState<string | undefined>(undefined);
  const [viewport, setViewport] = useState<'DESKTOP' | 'MOBILE'>('DESKTOP');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [favPage, setFavPage] = useState(1);
  const [favLimit, setFavLimit] = useState<AllowedPageSize>(5);

  const hasLocalSandbox = Boolean(activeSandboxRef?.previewSlug && activeSandboxRef?.token);

  const tokenSandboxQuery = usePreviewSandbox(
    activeSandboxRef?.previewSlug ?? '',
    activeSandboxRef?.token ?? '',
    selectedPath,
    selectedTheme,
    false
  );

  const boundSandboxQuery = useMyBoundSandbox(
    selectedPath,
    selectedTheme,
    userLoggedIn && !hasLocalSandbox && userBoundDomains.length > 0
  );

  const sandbox = hasLocalSandbox ? tokenSandboxQuery.data : boundSandboxQuery.data;
  const isLoading = hasLocalSandbox
    ? tokenSandboxQuery.isLoading
    : userLoggedIn && userBoundDomains.length > 0
      ? boundSandboxQuery.isLoading
      : false;

  const favoritesQuery = useFavoritesList(
    { sandboxSlug: sandbox?.previewSlug, page: favPage, limit: favLimit },
    Boolean(userLoggedIn && sandbox?.previewSlug)
  );
  const addFavoriteMutation = useAddFavorite();
  const removeFavoriteMutation = useRemoveFavorite();

  if (isLoading) {
    return (
      <main className="mx-auto max-w-5xl px-6 py-20 text-center">
        <div className="sg-neu-card inline-flex items-center gap-3 rounded-3xl px-8 py-6 text-sm font-semibold text-slate-700">
          <Loader2 className="h-5 w-5 animate-spin text-amber-600" />
          Đang tải không gian phối giao diện website của bạn...
        </div>
      </main>
    );
  }

  // Strictly isolated empty state: guest or user without any bound sandbox cannot scan customer domains
  if (!sandbox) {
    return (
      <main className="mx-auto flex max-w-3xl flex-col items-center px-6 py-16 text-center">
        <div className="sg-neu-card w-full rounded-3xl p-10">
          <div className="sg-neu-card-sm mx-auto flex h-24 w-24 items-center justify-center rounded-3xl p-2">
            <Image src="/logo-sogia.png" alt="SO GIÁ" width={80} height={80} className="h-20 w-20 object-contain" />
          </div>
          <h1 className="sg-gold-wordmark mt-5 text-4xl font-black tracking-wider">SO GIÁ</h1>
          <p className="mx-auto mt-3 max-w-lg text-sm font-medium text-slate-600">
            Mỗi doanh nghiệp sở hữu một không gian Sandbox riêng dựa trên logo và hệ màu thương hiệu gốc. Vui lòng mở qua liên kết Sandbox cá nhân hoặc đăng nhập Email để quản lý giao diện ưa thích của bạn.
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link
              href="/login"
              className="sg-neu-btn-gold inline-flex items-center gap-2 rounded-2xl px-6 py-3 text-sm font-extrabold"
            >
              <LogIn className="h-4 w-4" />
              {userLoggedIn ? 'Liên kết Tài khoản' : 'Đăng nhập / Đăng ký Email'}
            </Link>
            <Link
              href="/giai-phap"
              className="sg-neu-btn-soft inline-flex items-center gap-2 rounded-2xl px-6 py-3 text-sm font-bold text-slate-700"
            >
              Tìm hiểu Giải pháp 3 Tầng
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const activeThemeKey = selectedTheme ?? sandbox.templateKey;
  const unlockedLibrary = Boolean(userLoggedIn || sandbox.unlockedLibrary);
  const isFavorited = Boolean(
    favoritesQuery.data?.items.some((f) => f.templateKey === activeThemeKey)
  );

  const handlePickTheme = (key: string, tier: 'FREE' | 'EMAIL_UNLOCKED') => {
    if (tier === 'EMAIL_UNLOCKED' && !unlockedLibrary) {
      setToastMsg(
        'Đăng ký hoặc đăng nhập bằng Email để mở khóa toàn bộ 12 chủ đề giao diện & lưu mẫu ưa thích!'
      );
      setTimeout(() => setToastMsg(null), 4500);
      return;
    }
    setSelectedTheme(key);
  };

  const handleSaveFavorite = () => {
    if (!userLoggedIn) {
      setToastMsg('Vui lòng đăng ký & đăng nhập bằng Email để lưu các mẫu giao diện ưa thích.');
      setTimeout(() => setToastMsg(null), 4500);
      return;
    }
    const existingFav = favoritesQuery.data?.items.find((f) => f.templateKey === activeThemeKey);
    if (existingFav) {
      removeFavoriteMutation.mutate(existingFav.id, {
        onSuccess: () => {
          void favoritesQuery.refetch();
          setToastMsg('Đã xóa khỏi danh sách giao diện ưa thích.');
          setTimeout(() => setToastMsg(null), 3000);
        },
      });
      return;
    }
    const themeMeta = STORY_THEMES_CATALOG.find((t) => t.key === activeThemeKey);
    addFavoriteMutation.mutate(
      {
        sandboxSlug: sandbox.previewSlug,
        templateKey: activeThemeKey,
        customLabel: themeMeta?.label,
        previewToken: activeSandboxRef?.token,
      },
      {
        onSuccess: () => {
          void favoritesQuery.refetch();
          setToastMsg(`Đã lưu "${themeMeta?.label ?? activeThemeKey}" vào Bộ sưu tập Ưa thích!`);
          setTimeout(() => setToastMsg(null), 3500);
        },
        onError: (err) => setToastMsg(err.message),
      }
    );
  };

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
      {/* Personal Brand Studio Controls (Locked strictly to user's own website) */}
      <section className="sg-neu-card rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            {sandbox.structuredContent?.logoUrl ? (
              <div className="sg-neu-card-sm flex h-14 items-center rounded-2xl bg-white px-3 py-1.5">
                <Image
                  src={sandbox.structuredContent.logoUrl}
                  alt={sandbox.domain}
                  width={120}
                  height={36}
                  unoptimized
                  className="h-9 w-auto max-w-[120px] object-contain"
                />
              </div>
            ) : (
              <div className="sg-neu-card-sm flex h-14 w-14 items-center justify-center rounded-2xl p-1.5">
                <Image src="/logo-sogia.png" alt="SO GIÁ" width={40} height={40} className="h-10 w-10 object-contain" />
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-black text-slate-900">{sandbox.domain}</h1>
                {sandbox.brandPalette && (
                  <span className="sg-neu-pill inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
                    Hệ màu chuẩn:
                    <span
                      className="h-3 w-3 rounded-full border border-white"
                      style={{ backgroundColor: sandbox.brandPalette.primaryColor }}
                    />
                    <span
                      className="h-3 w-3 rounded-full border border-white"
                      style={{ backgroundColor: sandbox.brandPalette.secondaryColor }}
                    />
                  </span>
                )}
              </div>
              <p className="text-xs font-medium text-slate-500">
                Thay áo mới từ chính logo &amp; nội dung gốc của website bạn
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(sandbox.availablePages?.length ?? 0) > 1 && (
              <div className="flex items-center gap-1.5">
                <Layers className="h-4 w-4 text-amber-600" />
                <select
                  aria-label="Chọn trang con website của bạn"
                  value={selectedPath}
                  onChange={(e) => setSelectedPath(e.target.value)}
                  className="sg-neu-inset rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none"
                >
                  {sandbox.availablePages!.map((p) => (
                    <option key={p.path} value={p.path}>
                      [{p.pageType}] {p.path}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <button
              type="button"
              onClick={() => setViewport((v) => (v === 'DESKTOP' ? 'MOBILE' : 'DESKTOP'))}
              className="sg-neu-btn-soft inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-slate-700"
            >
              {viewport === 'DESKTOP' ? (
                <Smartphone className="h-4 w-4" />
              ) : (
                <Monitor className="h-4 w-4" />
              )}
              {viewport === 'DESKTOP' ? 'Mobile' : 'Desktop'}
            </button>

            <button
              type="button"
              onClick={handleSaveFavorite}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold transition ${
                isFavorited ? 'sg-neu-btn-gold' : 'sg-neu-btn-soft text-slate-800'
              }`}
            >
              <Heart className={`h-4 w-4 ${isFavorited ? 'fill-current' : ''}`} />
              {isFavorited ? 'Đã lưu ưa thích' : 'Lưu mẫu ưa thích'}
            </button>

            {!userLoggedIn && (
              <Link
                href="/login?mode=register"
                className="sg-neu-btn-gold inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold"
              >
                <Crown className="h-4 w-4" />
                Đăng ký Email mở 12 mẫu
              </Link>
            )}
          </div>
        </div>

        {toastMsg && (
          <div
            role="status"
            className="sg-neu-inset mt-4 rounded-2xl px-4 py-2.5 text-xs font-bold text-amber-800"
          >
            {toastMsg}
          </div>
        )}

        {/* 12 Story Themes Selector Grid */}
        <div className="mt-5">
          <div className="mb-2.5 flex items-center justify-between text-xs font-bold text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <Palette className="h-4 w-4 text-amber-600" />
              Chọn Câu Chuyện Giao Diện ({unlockedLibrary ? '12/12 Thư viện Đã mở khóa' : '5 Miễn phí + 7 Thư viện Email'})
            </span>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
            {STORY_THEMES_CATALOG.map((theme) => {
              const locked = theme.tier === 'EMAIL_UNLOCKED' && !unlockedLibrary;
              const active = theme.key === activeThemeKey;
              return (
                <button
                  key={theme.key}
                  type="button"
                  onClick={() => handlePickTheme(theme.key, theme.tier)}
                  className={`flex flex-col justify-between rounded-2xl p-3 text-left transition ${
                    active ? 'sg-neu-btn-gold' : 'sg-neu-btn-soft'
                  } ${locked ? 'opacity-70' : ''}`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-extrabold">{theme.label}</span>
                    {locked ? (
                      <Lock className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                    ) : theme.tier === 'EMAIL_UNLOCKED' ? (
                      <Crown className="h-3.5 w-3.5 shrink-0 text-amber-700" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
                    )}
                  </div>
                  <span className="mt-1 line-clamp-1 text-[11px] opacity-80">{theme.storyTitle}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Saved Favorite Themes (Paginated with 5, 10, 20, 50) */}
      {userLoggedIn && (
        <section className="sg-neu-card rounded-3xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
              <Heart className="h-4 w-4 fill-amber-500 text-amber-600" />
              Giao diện Ưa thích Đã Lưu ({favoritesQuery.data?.pagination.totalItems ?? 0})
            </h2>
          </div>

          {(favoritesQuery.data?.items.length ?? 0) === 0 ? (
            <p className="mt-2 text-xs text-slate-500">
              Bạn chưa lưu mẫu nào. Chọn một chủ đề giao diện ở trên rồi bấm &ldquo;Lưu mẫu ưa thích&rdquo; để lưu lại so sánh.
            </p>
          ) : (
            <>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {favoritesQuery.data!.items.map((fav) => (
                  <div
                    key={fav.id}
                    className="sg-neu-card-sm flex items-center justify-between gap-3 rounded-2xl px-4 py-3"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedTheme(fav.templateKey)}
                      className="text-left"
                    >
                      <div className="text-xs font-extrabold text-slate-900">
                        {fav.customLabel || fav.templateKey}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {fav.domain} • {new Date(fav.createdAt).toLocaleDateString('vi-VN')}
                      </div>
                    </button>
                    <button
                      type="button"
                      aria-label="Xóa mẫu ưa thích"
                      onClick={() =>
                        removeFavoriteMutation.mutate(fav.id, {
                          onSuccess: () => void favoritesQuery.refetch(),
                        })
                      }
                      className="sg-neu-btn-soft rounded-xl p-2 text-slate-500 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              {favoritesQuery.data && (
                <PaginationControls
                  page={favoritesQuery.data.pagination.page}
                  limit={favoritesQuery.data.pagination.limit}
                  totalItems={favoritesQuery.data.pagination.totalItems}
                  totalPages={favoritesQuery.data.pagination.totalPages}
                  onPageChange={setFavPage}
                  onLimitChange={(next) => {
                    setFavLimit(next);
                    setFavPage(1);
                  }}
                />
              )}
            </>
          )}
        </section>
      )}

      {/* Live Website Theme Preview Frame */}
      <section className="flex justify-center">
        <div
          className={`sg-neu-card overflow-hidden rounded-3xl transition-all duration-300 ${
            viewport === 'MOBILE' ? 'w-[390px]' : 'w-full'
          }`}
        >
          {sandbox.structuredContent ? (
            <ModernPreviewRenderer
              content={sandbox.structuredContent}
              templateKey={activeThemeKey}
              activePath={sandbox.activePath ?? '/'}
              brandPaletteOverride={sandbox.brandPalette}
              onSelectMockAction={(label) => setToastMsg(`Bản xem trước SO GIÁ: ${label}`)}
            />
          ) : (
            <iframe
              title={`Xem trước ${sandbox.domain}`}
              srcDoc={sandbox.transformedHtml}
              sandbox="allow-same-origin"
              className="h-[78vh] w-full border-0"
            />
          )}
        </div>
      </section>
    </main>
  );
}
