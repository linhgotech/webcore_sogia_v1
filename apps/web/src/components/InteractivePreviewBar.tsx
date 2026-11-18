'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  Crown,
  ExternalLink,
  Heart,
  Home,
  Layers,
  Lock,
  MessageSquare,
  Monitor,
  Palette,
  Send,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import apiClient, { saveActiveSandboxRef } from '../lib/api-client';
import {
  useAddFavorite,
  useFavoritesList,
  usePreviewSandbox,
  useRemoveFavorite,
  useSendCustomerChat,
} from '../hooks/useReportAndSandbox';
import { useAuth } from './AuthProvider';
import ModernPreviewRenderer, { STORY_THEMES_CATALOG } from './ModernPreviewRenderer';

interface InteractivePreviewBarProps {
  previewSlug: string;
  token: string;
  chatSessionId: string;
}

interface ChatMessageItem {
  role: 'user' | 'assistant';
  content: string;
}

export default function InteractivePreviewBar({
  previewSlug,
  token,
  chatSessionId,
}: InteractivePreviewBarProps) {
  const { user, isAdmin } = useAuth();
  const [selectedPath, setSelectedPath] = useState('/');
  const [selectedTheme, setSelectedTheme] = useState<string | undefined>(undefined);

  const { data: sandbox, isLoading, isError, error } = usePreviewSandbox(
    previewSlug,
    token,
    selectedPath,
    selectedTheme,
    Boolean(user)
  );
  const effectiveSessionId = sandbox?.chatSessionId ?? chatSessionId;
  const chatMutation = useSendCustomerChat(effectiveSessionId);

  const { data: favoritesData, refetch: refetchFavorites } = useFavoritesList(
    { sandboxSlug: previewSlug, page: 1, limit: 50 },
    Boolean(user)
  );
  const addFavoriteMutation = useAddFavorite();
  const removeFavoriteMutation = useRemoveFavorite();

  const [viewMode, setViewMode] = useState<'AFTER' | 'BEFORE'>('AFTER');
  const [viewport, setViewport] = useState<'DESKTOP' | 'MOBILE'>('DESKTOP');
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [sandboxToast, setSandboxToast] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>([
    {
      role: 'assistant',
      content:
        'Xin chào Quý Anh/Chị! Đây là không gian xem trước SO GIÁ cho chính website của mình. Anh/Chị có thể bấm "Trang chủ" hoặc chọn trực tiếp 12 chủ đề giao diện mang logo & màu thương hiệu của mình, hoặc nhắn em bất kỳ câu hỏi nào về SEO, DNS và WAF nhé!',
    },
  ]);

  const trackEvent = async (
    eventType:
      | 'PREVIEW_OPENED'
      | 'BEFORE_AFTER_TOGGLED'
      | 'VIEWPORT_SWITCHED'
      | 'CHAT_OPENED'
      | 'CTA_ACTIVATE_CLICKED'
  ) => {
    try {
      await apiClient.post(`/sandboxes/${previewSlug}/events`, { token, eventType });
    } catch {
      // Telemetry failures must never disrupt preview UX
    }
  };

  useEffect(() => {
    if (sandbox) {
      if (token) {
        saveActiveSandboxRef({
          previewSlug,
          token,
          domain: sandbox.domain,
        });
      }
      void trackEvent('PREVIEW_OPENED');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sandbox?.id]);

  const handleToggleBeforeAfter = () => {
    setViewMode((prev) => (prev === 'AFTER' ? 'BEFORE' : 'AFTER'));
    void trackEvent('BEFORE_AFTER_TOGGLED');
  };

  const handleMockAction = (label: string) => {
    setSandboxToast(
      `Sandbox Cô lập SO GIÁ: Đã mô phỏng thao tác "${label}". Dữ liệu thật & thanh toán được khóa an toàn.`
    );
    setTimeout(() => setSandboxToast(null), 4000);
  };

  const handleThemeChange = (nextKey: string) => {
    const meta = STORY_THEMES_CATALOG.find((t) => t.key === nextKey);
    const unlocked = Boolean(user || sandbox?.unlockedLibrary);
    if (meta?.tier === 'EMAIL_UNLOCKED' && !unlocked) {
      setSandboxToast(
        'Vui lòng đăng ký / đăng nhập bằng Email để mở khóa toàn bộ 12 thư viện giao diện & lưu mẫu ưa thích!'
      );
      setTimeout(() => setSandboxToast(null), 4500);
      return;
    }
    setSelectedTheme(nextKey);
  };

  const handleToggleFavorite = (templateKey: string) => {
    if (!user) {
      setSandboxToast('Hãy đăng ký hoặc đăng nhập bằng Email để lưu giao diện ưa thích của bạn!');
      setTimeout(() => setSandboxToast(null), 4500);
      return;
    }

    const existingFav = favoritesData?.items.find((f) => f.templateKey === templateKey);
    if (existingFav) {
      removeFavoriteMutation.mutate(existingFav.id, {
        onSuccess: () => {
          void refetchFavorites();
          setSandboxToast('Đã gỡ mẫu này khỏi danh sách ưa thích.');
          setTimeout(() => setSandboxToast(null), 3000);
        },
      });
    } else {
      const label = STORY_THEMES_CATALOG.find((t) => t.key === templateKey)?.label;
      addFavoriteMutation.mutate(
        {
          sandboxSlug: previewSlug,
          templateKey,
          customLabel: label,
          previewToken: token || undefined,
        },
        {
          onSuccess: () => {
            void refetchFavorites();
            setSandboxToast(`Đã lưu "${label ?? templateKey}" vào danh sách ưa thích!`);
            setTimeout(() => setSandboxToast(null), 3500);
          },
          onError: (err) => {
            setSandboxToast(err.message);
            setTimeout(() => setSandboxToast(null), 4000);
          },
        }
      );
    }
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed || chatMutation.isPending) return;

    setMessages((prev) => [...prev, { role: 'user', content: trimmed }]);
    setChatInput('');

    chatMutation.mutate(
      { message: trimmed, sandboxSlug: previewSlug, token: token || undefined },
      {
        onSuccess: (res) => {
          setMessages((prev) => [...prev, { role: 'assistant', content: res.reply }]);
        },
        onError: () => {
          setMessages((prev) => [
            ...prev,
            {
              role: 'assistant',
              content: 'Kết nối AI tạm gián đoạn. Vui lòng thử lại sau giây lát.',
            },
          ]);
        },
      }
    );
  };

  if (isLoading) {
    return (
      <div className="sg-neu-page flex min-h-screen items-center justify-center">
        <div className="sg-neu-card space-y-3 rounded-3xl p-8 text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-amber-500 border-t-transparent" />
          <p className="text-sm font-semibold text-slate-700">
            Đang dựng Giao diện Thương hiệu Độc bản trong Sandbox SO GIÁ...
          </p>
        </div>
      </div>
    );
  }

  if (isError || !sandbox) {
    return (
      <div className="sg-neu-page flex min-h-screen items-center justify-center p-6">
        <div className="sg-neu-card max-w-md rounded-3xl p-8 text-center">
          <Lock className="mx-auto h-10 w-10 text-amber-600" />
          <h1 className="mt-4 text-xl font-extrabold text-slate-900">
            Bản xem trước đã hết hạn hoặc Token không hợp lệ
          </h1>
          <p className="mt-2 text-sm text-slate-600">{error?.message}</p>
          <Link
            href="/login"
            className="sg-neu-btn-gold mt-6 inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-xs font-extrabold"
          >
            Đăng nhập SO GIÁ
          </Link>
        </div>
      </div>
    );
  }

  const activeThemeKey = selectedTheme ?? sandbox.templateKey;
  const availablePages = sandbox.availablePages ?? [];
  const unlockedLibrary = Boolean(user || sandbox.unlockedLibrary);
  const isCurrentFavorited = Boolean(
    favoritesData?.items.some((f) => f.templateKey === activeThemeKey)
  );
  const loginRedirectUrl = `/login?redirect=${encodeURIComponent(
    `/preview/${previewSlug}${token ? `?token=${token}` : ''}`
  )}`;

  return (
    <div className="sg-neu-page min-h-screen pb-28">
      {/* Top Glossy Light Control Ribbon */}
      <div className="sg-neu-header sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/"
            className="sg-neu-btn-soft inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-bold text-slate-800"
          >
            <Home className="h-3.5 w-3.5 text-amber-600" />
            <span>Trang chủ</span>
          </Link>

          <span className="sg-neu-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-semibold text-slate-700">
            <Image src="/logo-sogia.png" alt="SO GIÁ" width={16} height={16} className="h-4 w-4 object-contain" />
            <strong className="sg-gold-wordmark font-black">SO GIÁ</strong>
            <span className="text-slate-400">•</span>
            <strong className="text-slate-900">{sandbox.domain}</strong>
          </span>

          {sandbox.brandPalette && (
            <span className="sg-neu-pill hidden items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 sm:inline-flex">
              Màu chuẩn:
              <span
                className="h-3 w-3 rounded-full border border-white shadow"
                style={{ backgroundColor: sandbox.brandPalette.primaryColor }}
              />
              <span
                className="h-3 w-3 rounded-full border border-white shadow"
                style={{ backgroundColor: sandbox.brandPalette.secondaryColor }}
              />
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {availablePages.length > 1 && (
            <div className="flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-amber-600" />
              <select
                aria-label="Chọn trang con xem trước"
                value={selectedPath}
                onChange={(e) => setSelectedPath(e.target.value)}
                className="sg-neu-inset rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:outline-none"
              >
                {availablePages.map((p) => (
                  <option key={p.path} value={p.path}>
                    [{p.pageType}] {p.path}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex items-center gap-1.5">
            <Palette className="h-3.5 w-3.5 text-amber-600" />
            <select
              aria-label="Chọn chủ đề giao diện thương hiệu"
              value={activeThemeKey}
              onChange={(e) => handleThemeChange(e.target.value)}
              className="sg-neu-inset rounded-xl px-3 py-1.5 text-xs font-bold text-slate-800 focus:outline-none"
            >
              {STORY_THEMES_CATALOG.map((t) => (
                <option key={t.key} value={t.key}>
                  {t.tier === 'EMAIL_UNLOCKED' && !unlockedLibrary ? '🔒 ' : ''}
                  {t.label} ({t.storyTitle})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => handleToggleFavorite(activeThemeKey)}
            className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
              isCurrentFavorited ? 'sg-neu-btn-gold' : 'sg-neu-btn-soft text-slate-700'
            }`}
          >
            <Heart className={`h-3.5 w-3.5 ${isCurrentFavorited ? 'fill-current' : ''}`} />
            {isCurrentFavorited ? 'Đã thích' : 'Lưu mẫu'}
          </button>

          {!user && (
            <Link
              href={loginRedirectUrl}
              className="sg-neu-btn-gold inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-extrabold"
            >
              <Crown className="h-3.5 w-3.5" />
              Mở khóa 12 Theme
            </Link>
          )}
        </div>
      </div>

      {sandboxToast && (
        <div
          role="status"
          className="sg-neu-card fixed left-1/2 top-16 z-50 -translate-x-1/2 rounded-2xl px-5 py-2.5 text-xs font-bold text-amber-900"
        >
          {sandboxToast}
        </div>
      )}

      {/* Rendered Viewport Stage */}
      <div className="flex justify-center p-4">
        <div
          className={`sg-neu-card overflow-hidden rounded-3xl transition-all duration-300 ${
            viewport === 'MOBILE' ? 'w-[390px]' : 'w-full max-w-6xl'
          }`}
        >
          {viewMode === 'AFTER' ? (
            sandbox.structuredContent ? (
              <div className="max-h-[78vh] overflow-y-auto">
                <ModernPreviewRenderer
                  content={sandbox.structuredContent}
                  templateKey={activeThemeKey}
                  activePath={sandbox.activePath ?? '/'}
                  brandPaletteOverride={sandbox.brandPalette}
                  onSelectMockAction={handleMockAction}
                />
              </div>
            ) : (
              <iframe
                title={`Bản xem trước giao diện mới cho ${sandbox.domain}`}
                srcDoc={sandbox.transformedHtml}
                sandbox="allow-same-origin"
                className="h-[78vh] w-full border-0"
              />
            )
          ) : (
            <div className="max-h-[78vh] overflow-y-auto bg-[#F1F5FA] p-6 sm:p-8">
              <div className="mx-auto max-w-4xl space-y-6">
                <div className="sg-neu-card-sm flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5">
                  <div>
                    <div className="flex items-center gap-2 text-sm font-bold text-red-700">
                      <ShieldAlert className="h-5 w-5" />
                      Hiện trạng Website Cũ ({sandbox.domain}) — Trước khi qua SO GIÁ
                    </div>
                    <p className="mt-1 text-xs text-slate-700">
                      Security: <strong>{sandbox.securityScore}/100</strong> • UX:{' '}
                      <strong>{sandbox.uxScore}/100</strong> • SEO:{' '}
                      <strong>{sandbox.seoScore}/100</strong> • Phát hiện{' '}
                      <strong>{sandbox.findingsCount}</strong> lỗ hổng &amp; điểm nghẽn bề mặt.
                    </p>
                  </div>
                  {sandbox.originUrl && (
                    <a
                      href={sandbox.originUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="sg-neu-btn-soft inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-slate-800"
                    >
                      Mở trang gốc để đối chiếu
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>

                {sandbox.beforeScreenshotUrl && (
                  <div className="sg-neu-card-sm overflow-hidden rounded-2xl p-2">
                    <Image
                      src={sandbox.beforeScreenshotUrl}
                      alt={`Giao diện hiện tại của ${sandbox.domain}`}
                      width={1280}
                      height={800}
                      unoptimized
                      className="h-auto w-full rounded-xl object-contain"
                    />
                  </div>
                )}

                {sandbox.findings && sandbox.findings.length > 0 && (
                  <div className="sg-neu-card-sm rounded-2xl p-6">
                    <h2 className="text-sm font-bold text-slate-900">
                      Các vấn đề trên bản gốc được khắc phục tức thì ở Giao diện Mới SO GIÁ:
                    </h2>
                    <ul className="mt-4 space-y-3">
                      {sandbox.findings.map((f) => (
                        <li
                          key={f.id}
                          className="sg-neu-inset flex items-start gap-3 rounded-xl p-3 text-xs"
                        >
                          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                          <div>
                            <div className="font-bold text-slate-900">
                              [{f.severity}] {f.title}
                            </div>
                            <div className="mt-0.5 text-slate-600">{f.businessImpact}</div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Floating Glossy Neumorphic Control Dock */}
      <aside
        aria-label="Thanh điều khiển bản xem trước"
        className="sg-neu-card fixed bottom-4 left-1/2 z-40 flex w-[95%] max-w-5xl -translate-x-1/2 flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3"
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="sg-neu-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-emerald-700">
            <ShieldCheck className="h-4 w-4" />
            WAF Edge Ready
          </span>
          <button
            type="button"
            onClick={handleToggleBeforeAfter}
            className="sg-neu-btn-soft inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-800"
          >
            <ArrowLeftRight className="h-3.5 w-3.5 text-amber-600" />
            {viewMode === 'AFTER'
              ? 'Đang xem: Giao diện Mới (Xem Bản Cũ)'
              : 'Đang xem: Bản Cũ (Xem Giao diện Mới)'}
          </button>
          {isAdmin && (
            <Link
              href="/"
              className="sg-neu-pill rounded-xl px-3 py-1.5 text-xs font-bold text-amber-800"
            >
              Chế độ Admin
            </Link>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-label="Chuyển chế độ Desktop hoặc Mobile"
            onClick={() => {
              setViewport((v) => (v === 'DESKTOP' ? 'MOBILE' : 'DESKTOP'));
              void trackEvent('VIEWPORT_SWITCHED');
            }}
            className="sg-neu-btn-soft inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-700"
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
            onClick={() => {
              setChatOpen((o) => !o);
              void trackEvent('CHAT_OPENED');
            }}
            className="sg-neu-btn-soft inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-emerald-700"
          >
            <MessageSquare className="h-4 w-4" />
            Hỏi AI Tư Vấn
          </button>

          <button
            type="button"
            onClick={() => {
              void trackEvent('CTA_ACTIVATE_CLICKED');
              setChatOpen(true);
              setMessages((prev) => [
                ...prev,
                {
                  role: 'assistant',
                  content: `Đã ghi nhận yêu cầu kích hoạt lá chắn WAF + Giao diện Mới cho ${sandbox.domain}! Kỹ sư SO GIÁ sẽ gửi bản ghi CNAME kích hoạt 15 phút (0 giây downtime). Anh/Chị vui lòng để lại SĐT/Zalo ngay tại khung chat này nhé.`,
                },
              ]);
            }}
            className="sg-neu-btn-gold inline-flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-extrabold"
          >
            <CheckCircle2 className="h-4 w-4" />
            Kích hoạt qua DNS
          </button>
        </div>
      </aside>

      {/* AI CSKH Chat Widget */}
      {chatOpen && (
        <section
          aria-label="Trợ lý AI CSKH SO GIÁ"
          className="sg-neu-card fixed bottom-24 right-6 z-50 flex h-[440px] w-[360px] flex-col overflow-hidden rounded-3xl"
        >
          <header className="flex items-center justify-between border-b border-white/70 bg-gradient-to-r from-amber-500 to-amber-600 px-4 py-3 text-slate-950">
            <div>
              <div className="text-sm font-extrabold">Trợ lý Chuyển đổi SO GIÁ</div>
              <div className="text-[11px] font-semibold opacity-80">Hỗ trợ 24/7 • Dữ liệu xác thực</div>
            </div>
            <button
              type="button"
              aria-label="Đóng khung chat"
              onClick={() => setChatOpen(false)}
              className="rounded-lg p-1 hover:bg-black/10"
            >
              <X className="h-4 w-4" />
            </button>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto bg-[#F0F4F9] p-4 text-xs">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 leading-relaxed ${
                  m.role === 'user'
                    ? 'sg-neu-btn-gold ml-auto font-semibold'
                    : 'sg-neu-card-sm text-slate-800'
                }`}
              >
                {m.content}
              </div>
            ))}
          </div>

          <form onSubmit={handleSendChat} className="flex gap-2 bg-[#E9EEF5] p-3">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Hỏi về giữ SEO, trỏ DNS, chi phí..."
              className="sg-neu-inset flex-1 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none"
            />
            <button
              type="submit"
              disabled={chatMutation.isPending}
              aria-label="Gửi tin nhắn"
              className="sg-neu-btn-gold rounded-xl px-3.5 py-2 disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
