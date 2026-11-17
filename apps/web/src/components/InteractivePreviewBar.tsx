'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import {
  ArrowLeftRight,
  CheckCircle2,
  Lock,
  MessageSquare,
  Monitor,
  Send,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import apiClient from '../lib/api-client';
import { usePreviewSandbox, useSendCustomerChat } from '../hooks/useReportAndSandbox';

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
  const { data: sandbox, isLoading, isError, error } = usePreviewSandbox(previewSlug, token);
  const effectiveSessionId = sandbox?.chatSessionId ?? chatSessionId;
  const chatMutation = useSendCustomerChat(effectiveSessionId);

  const [viewMode, setViewMode] = useState<'AFTER' | 'BEFORE'>('AFTER');
  const [viewport, setViewport] = useState<'DESKTOP' | 'MOBILE'>('DESKTOP');
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [messages, setMessages] = useState<ChatMessageItem[]>([
    {
      role: 'assistant',
      content:
        'Xin chào Quý Anh/Chị! Đây là bản xem trước giao diện mới tích hợp WAF cho website của mình (link cũ & dữ liệu gốc được giữ nguyên 100%). Anh/Chị cần giải đáp về kỹ thuật SEO hay bảng giá kích hoạt ạ?',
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
          <p className="text-sm text-slate-300">Đang khởi tạo Phòng Thử Đồ Số cô lập (Sandbox)...</p>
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

  return (
    <div className="min-h-screen bg-slate-900 pb-24">
      {/* Top Sandbox Security Notice */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#112240] px-4 py-2 text-xs text-slate-300">
        <div className="flex items-center gap-2">
          <Lock className="h-3.5 w-3.5 text-[#10B981]" />
          <span>
            Sandbox Đóng (<code>noindex, nofollow</code>) • Đã khóa thanh toán/gửi form thật • Tên miền:{' '}
            <strong className="text-white">{sandbox.domain}</strong>
          </span>
        </div>
        <span>Điểm UX dự kiến: 96/100 • WAF Active</span>
      </div>

      {/* Rendered Viewport Stage */}
      <div className="flex justify-center p-4">
        <div
          className={`overflow-hidden rounded-2xl border border-slate-700 bg-white shadow-2xl transition-all duration-300 ${
            viewport === 'MOBILE' ? 'w-[390px]' : 'w-full max-w-6xl'
          }`}
        >
          {viewMode === 'AFTER' ? (
            <iframe
              title={`Bản xem trước giao diện mới cho ${sandbox.domain}`}
              srcDoc={sandbox.transformedHtml}
              sandbox="allow-same-origin"
              className="h-[78vh] w-full border-0"
            />
          ) : (
            <div className="flex h-[78vh] flex-col items-center justify-center bg-slate-100 p-6 text-center">
              {sandbox.beforeScreenshotUrl ? (
                <Image
                  src={sandbox.beforeScreenshotUrl}
                  alt={`Giao diện hiện tại của ${sandbox.domain}`}
                  width={1280}
                  height={800}
                  unoptimized
                  className="max-h-full w-auto rounded-lg border border-slate-300 object-contain"
                />
              ) : (
                <div className="max-w-md space-y-2 text-slate-600">
                  <p className="font-semibold text-[#0A1628]">Ảnh chụp phiên bản cũ ({sandbox.domain})</p>
                  <p className="text-sm">
                    Security Score: {sandbox.securityScore}/100 • UX Score: {sandbox.uxScore}/100 • Phát hiện{' '}
                    {sandbox.findingsCount} điểm rủi ro cần vá ảo.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Floating Preview Control Bar */}
      <aside
        aria-label="Thanh điều khiển bản xem trước"
        className="fixed bottom-4 left-1/2 z-40 flex w-[95%] max-w-4xl -translate-x-1/2 flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-700 bg-[#0A1628]/95 px-4 py-3 text-white shadow-2xl backdrop-blur"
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
            {viewMode === 'AFTER' ? 'Đang xem: Giao diện Mới (Click xem Cũ)' : 'Đang xem: Giao diện Cũ (Click xem Mới)'}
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
            {viewport === 'DESKTOP' ? <Smartphone className="h-4 w-4" /> : <Monitor className="h-4 w-4" />}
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
            onClick={() => void trackEvent('CTA_ACTIVATE_CLICKED')}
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
