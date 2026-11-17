'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import {
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  ExternalLink,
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
import apiClient from '../lib/api-client';
import { usePreviewSandbox, useSendCustomerChat } from '../hooks/useReportAndSandbox';
import ModernPreviewRenderer, { INDUSTRY_THEMES } from './ModernPreviewRenderer';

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
  const [selectedPath, setSelectedPath] = useState('/');
  const [selectedTheme, setSelectedTheme] = useState<string | undefined>(undefined);

  const { data: sandbox, isLoading, isError, error } = usePreviewSandbox(
    previewSlug,
    token,
    selectedPath,
    selectedTheme
  );
  const effectiveSessionId = sandbox?.chatSessionId ?? chatSessionId;
  const chatMutation = useSendCustomerChat(effectiveSessionId);

  const [viewMode, setViewMode] = useState<'AFTER' | 'BEFORE'>('AFTER');
  const [viewport, setViewport] = useState<'DESKTOP' | 'MOBILE'>('DESKTOP');
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [sandboxToast, setSandboxToast] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>([
    {
      role: 'assistant',
      content:
        'Xin chào Quý Anh/Chị! Đây là bản xem trước giao diện mới tích hợp WAF cho website của mình (link cũ & dữ liệu gốc được giữ nguyên 100%). Anh/Chị có thể đổi thử giao diện ngành nghề ở thanh bên dưới hoặc hỏi em về giữ hạng SEO, trỏ DNS và chi phí triển khai ạ!',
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
      sessionStorage.setItem('sg_preview_token', token);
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
      `Sandbox Cô lập: Đã mô phỏng thao tác "${label}". Dữ liệu thật & thanh toán được khóa an toàn.`
    );
    setTimeout(() => setSandboxToast(null), 4000);
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed || chatMutation.isPending) return;

    setMessages((prev) => [...prev, { role: 'user', content: trimmed }]);
    setChatInput('');

    chatMutation.mutate(
      { message: trimmed, sandboxSlug: previewSlug, token },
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
      <div className="flex min-h-screen items-center justify-center bg-[#0A1628] text-white">
        <div className="space-y-3 text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#10B981] border-t-transparent" />
          <p className="text-sm text-slate-300">Đang dựng Giao diện Cao cấp trong Sandbox Cô lập...</p>
        </div>
      </div>
    );
  }

  if (isError || !sandbox) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0A1628] p-6 text-white">
        <div className="max-w-md rounded-2xl border border-slate-700 bg-[#112240] p-8 text-center">
          <Lock className="mx-auto h-10 w-10 text-[#F59E0B]" />
          <h1 className="mt-4 text-xl font-bold">Bản xem trước đã hết hạn hoặc Token không hợp lệ</h1>
          <p className="mt-2 text-sm text-slate-300">{error?.message}</p>
        </div>
      </div>
    );
  }

  const activeThemeKey = selectedTheme ?? sandbox.templateKey;
  const availablePages = sandbox.availablePages ?? [];

  return (
    <div className="min-h-screen bg-slate-950 pb-28">
      {/* Top Sandbox Security Notice & Sub-Page Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-[#112240] px-4 py-2.5 text-xs text-slate-300">
        <div className="flex items-center gap-2">
          <Lock className="h-3.5 w-3.5 text-[#10B981]" />
          <span>
            Sandbox Đóng (<code>noindex</code>) • Khóa thanh toán thật •{' '}
            <strong className="text-white">{sandbox.domain}</strong>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {availablePages.length > 1 && (
            <div className="flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-[#10B981]" />
              <select
                aria-label="Chọn trang con xem trước"
                value={selectedPath}
                onChange={(e) => setSelectedPath(e.target.value)}
                className="rounded-lg border border-slate-600 bg-[#0A1628] px-2.5 py-1 text-xs text-white focus:border-[#10B981] focus:outline-none"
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
            <Palette className="h-3.5 w-3.5 text-[#10B981]" />
            <select
              aria-label="Chọn giao diện ngành nghề"
              value={activeThemeKey}
              onChange={(e) => setSelectedTheme(e.target.value)}
              className="rounded-lg border border-slate-600 bg-[#0A1628] px-2.5 py-1 text-xs text-white focus:border-[#10B981] focus:outline-none"
            >
              {Object.values(INDUSTRY_THEMES).map((t) => (
                <option key={t.key} value={t.key}>
                  Theme: {t.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {sandboxToast && (
        <div
          role="status"
          className="fixed left-1/2 top-14 z-50 -translate-x-1/2 rounded-xl border border-emerald-400/50 bg-[#0A1628]/95 px-4 py-2.5 text-xs font-semibold text-[#10B981] shadow-2xl"
        >
          {sandboxToast}
        </div>
      )}

      {/* Rendered Viewport Stage */}
      <div className="flex justify-center p-4">
        <div
          className={`overflow-hidden rounded-2xl border border-slate-700 bg-white shadow-2xl transition-all duration-300 ${
            viewport === 'MOBILE' ? 'w-[390px]' : 'w-full max-w-6xl'
          }`}
        >
          {viewMode === 'AFTER' ? (
            sandbox.structuredContent ? (
              <div className="max-h-[80vh] overflow-y-auto">
                <ModernPreviewRenderer
                  content={sandbox.structuredContent}
                  templateKey={activeThemeKey}
                  activePath={sandbox.activePath ?? '/'}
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
            <div className="max-h-[80vh] overflow-y-auto bg-slate-100 p-6 sm:p-8">
              <div className="mx-auto max-w-4xl space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 p-5">
                  <div>
                    <div className="flex items-center gap-2 text-sm font-bold text-red-700">
                      <ShieldAlert className="h-5 w-5" />
                      Hiện trạng Website Cũ ({sandbox.domain}) — Trước khi qua SG-Shield
                    </div>
                    <p className="mt-1 text-xs text-red-800">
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
                      className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-bold text-[#0A1628] shadow-sm hover:bg-slate-50"
                    >
                      Mở trang gốc để đối chiếu
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>

                {sandbox.beforeScreenshotUrl && (
                  <div className="overflow-hidden rounded-2xl border border-slate-300 bg-white p-2">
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
                  <div className="rounded-2xl border border-slate-200 bg-white p-6">
                    <h2 className="text-sm font-bold text-[#0A1628]">
                      Các vấn đề thực tế trên bản gốc được khắc phục tức thì ở Giao diện Mới:
                    </h2>
                    <ul className="mt-4 space-y-3">
                      {sandbox.findings.map((f) => (
                        <li
                          key={f.id}
                          className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs"
                        >
                          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" />
                          <div>
                            <div className="font-bold text-[#0F172A]">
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

      {/* Floating Preview Control Bar */}
      <aside
        aria-label="Thanh điều khiển bản xem trước"
        className="fixed bottom-4 left-1/2 z-40 flex w-[95%] max-w-5xl -translate-x-1/2 flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-700 bg-[#0A1628]/95 px-4 py-3 text-white shadow-2xl backdrop-blur"
      >
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-[#10B981]">
            <ShieldCheck className="h-4 w-4" />
            WAF Edge Ready
          </span>
          <button
            type="button"
            onClick={handleToggleBeforeAfter}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-600 bg-[#112240] px-3 py-1.5 text-xs font-semibold hover:bg-[#1E3A5F]"
          >
            <ArrowLeftRight className="h-3.5 w-3.5 text-[#10B981]" />
            {viewMode === 'AFTER'
              ? 'Đang xem: Giao diện Mới (Click xem Bản Cũ)'
              : 'Đang xem: Hiện trạng Cũ (Click xem Bản Mới)'}
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Chuyển chế độ Desktop hoặc Mobile"
            onClick={() => {
              setViewport((v) => (v === 'DESKTOP' ? 'MOBILE' : 'DESKTOP'));
              void trackEvent('VIEWPORT_SWITCHED');
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-[#112240]"
          >
            {viewport === 'DESKTOP' ? (
              <Smartphone className="h-4 w-4" />
            ) : (
              <Monitor className="h-4 w-4" />
            )}
            {viewport === 'DESKTOP' ? 'Xem Mobile' : 'Xem Desktop'}
          </button>

          <button
            type="button"
            onClick={() => {
              setChatOpen((o) => !o);
              void trackEvent('CHAT_OPENED');
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-[#10B981] hover:bg-emerald-500/20"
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
                  content: `Đã ghi nhận yêu cầu kích hoạt lá chắn WAF + Giao diện Mới cho ${sandbox.domain}! Kỹ sư SG-Shield sẽ gửi bản ghi CNAME kích hoạt 15 phút (0 giây downtime). Anh/Chị vui lòng để lại SĐT/Zalo ngay tại khung chat này nhé.`,
                },
              ]);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#10B981] px-4 py-1.5 text-xs font-bold text-[#0A1628] hover:bg-emerald-400"
          >
            <CheckCircle2 className="h-4 w-4" />
            Kích hoạt qua DNS
          </button>
        </div>
      </aside>

      {/* AI CSKH Chat Widget */}
      {chatOpen && (
        <section
          aria-label="Trợ lý AI CSKH SG-Shield"
          className="fixed bottom-24 right-6 z-50 flex h-[440px] w-[360px] flex-col overflow-hidden rounded-2xl border border-slate-700 bg-white shadow-2xl"
        >
          <header className="flex items-center justify-between bg-[#0A1628] px-4 py-3 text-white">
            <div>
              <div className="text-sm font-bold">Trợ lý Chuyển đổi SG-Shield</div>
              <div className="text-[11px] text-[#10B981]">Hỗ trợ 24/7 • Dữ liệu xác thực RAG</div>
            </div>
            <button
              type="button"
              aria-label="Đóng khung chat"
              onClick={() => setChatOpen(false)}
              className="rounded-lg p-1 hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4 text-xs">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`max-w-[85%] rounded-xl px-3 py-2 leading-relaxed ${
                  m.role === 'user'
                    ? 'ml-auto bg-[#0A1628] text-white'
                    : 'border border-slate-200 bg-white text-slate-800'
                }`}
              >
                {m.content}
              </div>
            ))}
          </div>

          <form onSubmit={handleSendChat} className="flex gap-2 border-t border-slate-200 bg-white p-3">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Hỏi về giữ SEO, trỏ DNS, chi phí..."
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-[#10B981] focus:outline-none"
            />
            <button
              type="submit"
              disabled={chatMutation.isPending}
              aria-label="Gửi tin nhắn"
              className="rounded-lg bg-[#10B981] px-3 py-2 text-[#0A1628] hover:bg-emerald-400 disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
