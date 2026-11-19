'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  AlertTriangle,
  Check,
  Copy,
  ExternalLink,
  Home,
  Link2,
  Loader2,
  Monitor,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import type { AllowedPageSize } from '../lib/api-client';
import { usePublicSyncProject } from '../hooks/useReportAndSandbox';
import CuratedTemplateRenderer from './CuratedTemplateRenderer';
import PaginationControls from './PaginationControls';

export default function SyncProjectPreviewClient({ uniqueCode }: { uniqueCode: string }) {
  const { data: project, isLoading, isError, error } = usePublicSyncProject(uniqueCode);

  const [viewport, setViewport] = useState<'DESKTOP' | 'MOBILE'>('DESKTOP');
  const [drawer, setDrawer] = useState<'NONE' | 'SECURITY' | 'LINKS'>('NONE');
  const [copied, setCopied] = useState(false);
  const [linkPage, setLinkPage] = useState(1);
  const [linkLimit, setLinkLimit] = useState<AllowedPageSize>(10);

  const handleCopyShareLink = async () => {
    if (typeof window === 'undefined') return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard fallback ignored
    }
  };

  if (isLoading) {
    return (
      <div className="sg-neu-page flex min-h-screen items-center justify-center p-6">
        <div className="sg-neu-card flex items-center gap-3 rounded-3xl px-8 py-6 text-sm font-bold text-slate-700">
          <Loader2 className="h-5 w-5 animate-spin text-amber-600" />
          Đang tải bản dựng đồng bộ mã {uniqueCode}...
        </div>
      </div>
    );
  }

  if (isError || !project) {
    return (
      <div className="sg-neu-page flex min-h-screen items-center justify-center p-6">
        <div className="sg-neu-card max-w-md rounded-3xl p-8 text-center">
          <ShieldAlert className="mx-auto h-10 w-10 text-amber-600" />
          <h1 className="mt-4 text-xl font-black text-slate-900">
            Không tìm thấy Mã Định Danh {uniqueCode}
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {error?.message ?? 'Đường dẫn xem trước không tồn tại hoặc đã bị thu hồi.'}
          </p>
          <Link
            href="/"
            className="sg-neu-btn-gold mt-6 inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-xs font-extrabold"
          >
            <Home className="h-4 w-4" />
            Về Trang chủ SO GIÁ
          </Link>
        </div>
      </div>
    );
  }

  const mappings = project.asset.urlMappings ?? [];
  const totalLinkPages = Math.max(1, Math.ceil(mappings.length / linkLimit));
  const safeLinkPage = Math.min(linkPage, totalLinkPages);
  const visibleMappings = mappings.slice(
    (safeLinkPage - 1) * linkLimit,
    safeLinkPage * linkLimit
  );

  return (
    <div className="sg-neu-page min-h-screen pb-10">
      {/* Top Security Report & Deterministic Sync Bar */}
      <header className="sg-neu-header sticky top-0 z-40 px-4 py-2.5 text-xs">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/"
              className="sg-neu-btn-soft inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-bold text-slate-800"
            >
              <Image src="/logo-sogia.png" alt="SO GIÁ" width={18} height={18} className="h-4 w-4 object-contain" />
              <span className="sg-gold-wordmark font-black">SO GIÁ</span>
            </Link>

            <span className="sg-neu-pill rounded-xl px-3 py-1.5 font-mono font-black text-amber-800">
              {project.uniqueCode}
            </span>

            <span className="sg-neu-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-bold text-slate-800">
              <span>{project.targetDomain}</span>
              <span className="text-slate-400">•</span>
              <span className="text-emerald-700">{project.template.code}</span>
            </span>

            {project.securityReport && (
              <button
                type="button"
                onClick={() => setDrawer((d) => (d === 'SECURITY' ? 'NONE' : 'SECURITY'))}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-extrabold transition ${
                  drawer === 'SECURITY' ? 'sg-neu-btn-gold' : 'sg-neu-btn-soft text-slate-800'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                <span>
                  Bảo mật: {project.securityReport.securityScore}/100 • UX:{' '}
                  {project.securityReport.uxScore} • SEO: {project.securityReport.seoScore}
                </span>
                <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] text-amber-900">
                  {project.securityReport.findings.length} cảnh báo
                </span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setDrawer((d) => (d === 'LINKS' ? 'NONE' : 'LINKS'))}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-bold transition ${
                drawer === 'LINKS' ? 'sg-neu-btn-gold' : 'sg-neu-btn-soft text-slate-700'
              }`}
            >
              <Link2 className="h-3.5 w-3.5 text-amber-600" />
              {mappings.length} link chuẩn hóa
            </button>

            <button
              type="button"
              onClick={() => setViewport((v) => (v === 'DESKTOP' ? 'MOBILE' : 'DESKTOP'))}
              className="sg-neu-btn-soft inline-flex items-center gap-1 rounded-xl px-3 py-1.5 font-bold text-slate-700"
            >
              {viewport === 'DESKTOP' ? (
                <Smartphone className="h-3.5 w-3.5" />
              ) : (
                <Monitor className="h-3.5 w-3.5" />
              )}
              {viewport === 'DESKTOP' ? 'Mobile' : 'Desktop'}
            </button>

            <button
              type="button"
              onClick={handleCopyShareLink}
              className="sg-neu-btn-gold inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 font-extrabold"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Đã copy link' : 'Copy Link'}
            </button>
          </div>
        </div>
      </header>

      {/* Expandable Security Report Panel */}
      {drawer === 'SECURITY' && project.securityReport && (
        <section className="mx-auto max-w-6xl px-4 pt-4">
          <div className="sg-neu-card rounded-3xl p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="flex items-center gap-2 text-base font-black text-slate-900">
                  <ShieldAlert className="h-5 w-5 text-amber-600" />
                  Báo cáo An ninh Bề mặt &amp; Đề xuất Lá chắn WAF ({project.targetDomain})
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  {project.securityReport.executiveSummary}
                </p>
              </div>
              <button
                type="button"
                aria-label="Đóng bảng báo cáo bảo mật"
                onClick={() => setDrawer('NONE')}
                className="sg-neu-btn-soft rounded-xl p-2"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {project.securityReport.findings.length > 0 && (
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                {project.securityReport.findings.map((f) => (
                  <div key={f.id} className="sg-neu-inset flex items-start gap-2.5 rounded-2xl p-3.5 text-xs">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    <div>
                      <div className="font-extrabold text-slate-900">
                        [{f.severity}] {f.title}
                      </div>
                      <p className="mt-0.5 text-slate-600">{f.businessImpact}</p>
                      {f.virtualPatchAvailable && (
                        <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                          <Sparkles className="h-3 w-3" />
                          Vá ảo tức thì qua Reverse Proxy WAF (0s Downtime)
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Expandable Canonical URL Mappings Table (sg_url_mappings) */}
      {drawer === 'LINKS' && (
        <section className="mx-auto max-w-6xl px-4 pt-4">
          <div className="sg-neu-card rounded-3xl p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="flex items-center gap-2 text-base font-black text-slate-900">
                  <Link2 className="h-5 w-5 text-amber-600" />
                  Bảng Ánh xạ Đường dẫn Chuẩn (sg_url_mappings — {mappings.length} liên kết)
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  100% đường dẫn tương đối trên web gốc đã được chuyển đổi sang đường dẫn tuyệt đối chuẩn hóa để không xảy ra lỗi gãy link.
                </p>
              </div>
              <button
                type="button"
                aria-label="Đóng bảng ánh xạ link"
                onClick={() => setDrawer('NONE')}
                className="sg-neu-btn-soft rounded-xl p-2"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-300/60 uppercase text-slate-500">
                    <th className="py-2 pr-3">Loại</th>
                    <th className="py-2 pr-3">Đường dẫn gốc (Original)</th>
                    <th className="py-2">Đường dẫn tuyệt đối chuẩn (Canonical)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70">
                  {visibleMappings.map((m, idx) => (
                    <tr key={m.id ?? `${m.originalHref}-${idx}`}>
                      <td className="py-2 pr-3">
                        <span className="sg-neu-pill rounded px-2 py-0.5 text-[10px] font-bold text-slate-700">
                          {m.linkType}
                        </span>
                      </td>
                      <td className="max-w-xs truncate py-2 pr-3 font-mono text-slate-600">
                        {m.originalHref}
                      </td>
                      <td className="py-2">
                        <a
                          href={m.canonicalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-mono font-semibold text-amber-800 hover:underline"
                        >
                          <span className="max-w-md truncate">{m.canonicalUrl}</span>
                          <ExternalLink className="h-3 w-3 shrink-0" />
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {mappings.length > 0 && (
              <PaginationControls
                page={safeLinkPage}
                limit={linkLimit}
                totalItems={mappings.length}
                totalPages={totalLinkPages}
                onPageChange={setLinkPage}
                onLimitChange={(next) => {
                  setLinkLimit(next);
                  setLinkPage(1);
                }}
              />
            )}
          </div>
        </section>
      )}

      {/* Deterministic Zero-Hallucination Rendered Website Stage */}
      <main className="flex justify-center px-4 pt-5">
        <div
          className={`sg-neu-card overflow-hidden rounded-3xl transition-all duration-300 ${
            viewport === 'MOBILE' ? 'w-[390px]' : 'w-full max-w-6xl'
          }`}
        >
          <CuratedTemplateRenderer
            layoutMode={project.template.layoutMode}
            templateCode={project.template.code}
            templateName={project.template.name}
            asset={project.asset}
          />
        </div>
      </main>
    </div>
  );
}
