'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  Factory,
  Globe,
  Inbox,
  Layers,
  Loader2,
  Monitor,
  Plus,
  Radar,
  RefreshCw,
  Send,
  Smartphone,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import SiteHeader from '../../components/SiteHeader';
import AdminAccessGuard from '../../components/AdminAccessGuard';
import PaginationControls from '../../components/PaginationControls';
import CuratedTemplateRenderer, {
  buildSampleIndustryAsset,
} from '../../components/CuratedTemplateRenderer';
import { useAuth } from '../../components/AuthProvider';
import type {
  AllowedPageSize,
  IndustryVerticalDto,
  SyncProjectStatusDto,
  SyncRequestStatusDto,
  TemplateStatusDto,
  UiTemplateDto,
} from '../../lib/api-client';
import {
  useAdminSyncProjects,
  useAdminSyncRequests,
  useAdminTemplates,
  useCreateSyncProject,
  useDeleteTemplate,
  useGenerateDraftTemplate,
  useProcessSyncRequest,
  usePublishedTemplates,
  useUpdateSyncProject,
  useUpdateTemplate,
} from '../../hooks/useReportAndSandbox';

const LAYOUT_PRESETS = [
  { value: 'care-sanctuary', label: 'Care Sanctuary (Y tế / Dịch vụ tin cậy)' },
  { value: 'commerce-spotlight', label: 'Commerce Spotlight (Bán lẻ / BĐS)' },
  { value: 'academy-story', label: 'Academy Story (Giáo dục / Đào tạo)' },
  { value: 'classic-split', label: 'Classic Split (Doanh nghiệp Executive)' },
  { value: 'editorial-pulse', label: 'Editorial Pulse (Cổng thông tin / Hiệp hội)' },
  { value: 'soft-neumorph', label: 'Soft-UI Glossy Signature' },
  { value: 'executive-split', label: 'Executive Editorial Split' },
  { value: 'luxury-atelier', label: 'Luxury Atelier Gallery' },
  { value: 'concierge-journey', label: 'Concierge Journey' },
  { value: 'bento-mosaic', label: 'Bento Modular Grid' },
  { value: 'nordic-minimal', label: 'Nordic Whisper Minimal' },
  { value: 'aurora-aura', label: 'Aurora Brand Aura' },
] as const;

const INDUSTRY_LABELS: Record<IndustryVerticalDto, string> = {
  HEALTHCARE: 'Y tế / Phòng khám',
  RETAIL: 'Bán lẻ / BĐS / TMĐT',
  EDUCATION: 'Giáo dục / Đào tạo',
  CORPORATE: 'Doanh nghiệp SME',
  PORTAL: 'Cổng thông tin / Hiệp hội',
};

const DOMAIN_REGEX = /^(?=.{3,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/i;

export default function TemplateFactoryPage() {
  const { isAdmin } = useAuth();
  const [activeTab, setActiveTab] = useState<'FACTORY' | 'PROJECTS' | 'REQUESTS'>('FACTORY');

  // Factory states
  const [tplStatusFilter, setTplStatusFilter] = useState<TemplateStatusDto | 'ALL'>('ALL');
  const [tplPage, setTplPage] = useState(1);
  const [tplLimit, setTplLimit] = useState<AllowedPageSize>(10);
  const [qaPreviewTpl, setQaPreviewTpl] = useState<UiTemplateDto | null>(null);
  const [qaViewport, setQaViewport] = useState<'DESKTOP' | 'MOBILE'>('DESKTOP');

  // New Draft Template Agent Form
  const [newName, setNewName] = useState('');
  const [newStoryTitle, setNewStoryTitle] = useState('');
  const [newIndustry, setNewIndustry] = useState<IndustryVerticalDto>('HEALTHCARE');
  const [newLayout, setNewLayout] = useState<string>('care-sanctuary');
  const [newDesc, setNewDesc] = useState('');
  const [newTier, setNewTier] = useState<'FREE' | 'EMAIL_UNLOCKED'>('FREE');
  const [factoryMsg, setFactoryMsg] = useState<string | null>(null);

  // Outbound Sync Project states
  const [syncDomain, setSyncDomain] = useState('');
  const [syncIndustry, setSyncIndustry] = useState<IndustryVerticalDto>('CORPORATE');
  const [syncTemplateId, setSyncTemplateId] = useState('');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [createdProjectNotice, setCreatedProjectNotice] = useState<{
    uniqueCode: string;
    targetDomain: string;
    previewUrl: string;
    urlMappingsCount: number;
    productsServicesCount: number;
    articlesCount: number;
  } | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const [projStatusFilter, setProjStatusFilter] = useState<SyncProjectStatusDto | 'ALL'>('ALL');
  const [projPage, setProjPage] = useState(1);
  const [projLimit, setProjLimit] = useState<AllowedPageSize>(10);

  // Inbound Requests states
  const [reqStatusFilter, setReqStatusFilter] = useState<SyncRequestStatusDto | 'ALL'>('ALL');
  const [reqPage, setReqPage] = useState(1);
  const [reqLimit, setReqLimit] = useState<AllowedPageSize>(10);

  // Queries
  const adminTemplatesQuery = useAdminTemplates({
    status: tplStatusFilter,
    page: tplPage,
    limit: tplLimit,
    enabled: isAdmin,
  });
  const publishedTemplatesQuery = usePublishedTemplates({ page: 1, limit: 50 });
  const projectsQuery = useAdminSyncProjects({
    status: projStatusFilter,
    page: projPage,
    limit: projLimit,
    enabled: isAdmin,
  });
  const requestsQuery = useAdminSyncRequests({
    status: reqStatusFilter,
    page: reqPage,
    limit: reqLimit,
    enabled: isAdmin,
  });

  // Mutations
  const generateTplMutation = useGenerateDraftTemplate();
  const updateTplMutation = useUpdateTemplate();
  const deleteTplMutation = useDeleteTemplate();
  const createProjectMutation = useCreateSyncProject();
  const updateProjectMutation = useUpdateSyncProject();
  const processReqMutation = useProcessSyncRequest();

  const handleGenerateDraft = (e: React.FormEvent) => {
    e.preventDefault();
    setFactoryMsg(null);
    generateTplMutation.mutate(
      {
        name: newName,
        storyTitle: newStoryTitle || undefined,
        industryCategory: newIndustry,
        layoutMode: newLayout,
        description: newDesc,
        tier: newTier,
      },
      {
        onSuccess: (created) => {
          setFactoryMsg(
            `AI Agent đã khởi tạo mẫu [${created.code}] ở trạng thái DRAFT. Vui lòng kiểm tra PC/Mobile và bấm Duyệt -> Xuất bản.`
          );
          setNewName('');
          setNewStoryTitle('');
          setNewDesc('');
          void adminTemplatesQuery.refetch();
        },
        onError: (err) => setFactoryMsg(err.message),
      }
    );
  };

  const handleChangeTemplateStatus = (id: string, nextStatus: TemplateStatusDto) => {
    updateTplMutation.mutate(
      { id, status: nextStatus },
      {
        onSuccess: () => {
          void adminTemplatesQuery.refetch();
          void publishedTemplatesQuery.refetch();
        },
      }
    );
  };

  const handleDeleteTemplate = (id: string) => {
    deleteTplMutation.mutate(id, {
      onSuccess: () => {
        void adminTemplatesQuery.refetch();
        void publishedTemplatesQuery.refetch();
      },
      onError: (err) => setFactoryMsg(err.message),
    });
  };

  const handleRunOutboundSync = (e: React.FormEvent) => {
    e.preventDefault();
    setSyncError(null);
    setCreatedProjectNotice(null);

    const cleaned = syncDomain
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/\/.*$/, '');

    if (!DOMAIN_REGEX.test(cleaned)) {
      setSyncError('Tên miền không hợp lệ. Vui lòng nhập dạng doanhnghiep.vn.');
      return;
    }

    createProjectMutation.mutate(
      {
        domain: cleaned,
        industryVertical: syncIndustry,
        templateId: syncTemplateId || undefined,
      },
      {
        onSuccess: (res) => {
          setCreatedProjectNotice({
            uniqueCode: res.uniqueCode,
            targetDomain: res.targetDomain,
            previewUrl: res.previewUrl,
            urlMappingsCount: res.extractedStats.urlMappingsCount,
            productsServicesCount: res.extractedStats.productsServicesCount,
            articlesCount: res.extractedStats.articlesCount,
          });
          setSyncDomain('');
          void projectsQuery.refetch();
        },
        onError: (err) => setSyncError(err.message),
      }
    );
  };

  const copyProjectUrl = async (uniqueCode: string, previewPath: string) => {
    if (typeof window === 'undefined') return;
    const fullUrl = `${window.location.origin}${previewPath}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedCode(uniqueCode);
      setTimeout(() => setCopiedCode(null), 2500);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="sg-neu-page min-h-screen">
      <SiteHeader />

      <AdminAccessGuard>
        <main className="mx-auto max-w-6xl space-y-8 px-6 py-10">
          {/* Header Banner */}
          <header className="sg-neu-card flex flex-wrap items-center justify-between gap-4 rounded-3xl p-7">
            <div>
              <span className="sg-neu-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-extrabold text-amber-800">
                <Factory className="h-4 w-4 text-amber-600" />
                SO GIÁ • Curated Template Library &amp; Deterministic ETL
              </span>
              <h1 className="mt-2 text-2xl font-black text-slate-900">
                Nhà máy Mẫu Giao diện, Dự án Mã Định Danh &amp; Hàng đợi Khách hàng
              </h1>
              <p className="mt-1 text-xs text-slate-600 sm:text-sm">
                Kiểm duyệt mẫu chuẩn (DRAFT ➔ APPROVED ➔ PUBLISHED), đồng bộ dữ liệu cứng Zero-Hallucination và xuất mã định danh SG-XXXXXX.
              </p>
            </div>

            {adminTemplatesQuery.data && (
              <div className="flex flex-wrap gap-2.5 text-center">
                <div className="sg-neu-inset rounded-2xl px-4 py-2">
                  <div className="text-lg font-black text-slate-900">
                    {adminTemplatesQuery.data.summary.draft}
                  </div>
                  <div className="text-[10px] font-bold uppercase text-slate-500">Draft</div>
                </div>
                <div className="sg-neu-inset rounded-2xl px-4 py-2">
                  <div className="text-lg font-black text-amber-700">
                    {adminTemplatesQuery.data.summary.approved}
                  </div>
                  <div className="text-[10px] font-bold uppercase text-slate-500">Approved</div>
                </div>
                <div className="sg-neu-inset rounded-2xl px-4 py-2">
                  <div className="text-lg font-black text-emerald-700">
                    {adminTemplatesQuery.data.summary.published}
                  </div>
                  <div className="text-[10px] font-bold uppercase text-slate-500">Published</div>
                </div>
              </div>
            )}
          </header>

          {/* 3-Workflow Tab Switcher */}
          <div className="sg-neu-inset flex flex-wrap gap-2 rounded-2xl p-2 text-xs font-extrabold">
            <button
              type="button"
              onClick={() => setActiveTab('FACTORY')}
              className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 transition ${
                activeTab === 'FACTORY' ? 'sg-neu-btn-gold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Factory className="h-4 w-4" />
              Luồng 2: Nhà máy Mẫu ({adminTemplatesQuery.data?.summary.total ?? 0})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('PROJECTS')}
              className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 transition ${
                activeTab === 'PROJECTS' ? 'sg-neu-btn-gold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="h-4 w-4" />
              Luồng 1: Dự án SG-XXXXXX ({projectsQuery.data?.pagination.totalItems ?? 0})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('REQUESTS')}
              className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 transition ${
                activeTab === 'REQUESTS' ? 'sg-neu-btn-gold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Inbox className="h-4 w-4" />
              Luồng 3: Yêu cầu từ Home Page ({requestsQuery.data?.pagination.totalItems ?? 0})
            </button>
          </div>

          {/* =============================================================== */}
          {/* TAB 1: WORKFLOW 2 — TEMPLATE FACTORY                            */}
          {/* =============================================================== */}
          {activeTab === 'FACTORY' && (
            <div className="space-y-6">
              <form onSubmit={handleGenerateDraft} className="sg-neu-card rounded-3xl p-6">
                <h2 className="flex items-center gap-2 text-base font-black text-slate-900">
                  <Sparkles className="h-5 w-5 text-amber-600" />
                  Ra lệnh Cụm AI Agent (UI/UX + Front-End) Sản xuất Mẫu Mới (DRAFT)
                </h2>
                <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-600">
                      Tên mẫu giao diện
                    </label>
                    <input
                      type="text"
                      required
                      minLength={3}
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="vd: Nha khoa Thẩm mỹ Luxury"
                      className="sg-neu-inset w-full rounded-2xl px-4 py-2.5 text-sm text-slate-800 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-600">
                      Ngành nghề mục tiêu
                    </label>
                    <select
                      value={newIndustry}
                      onChange={(e) => setNewIndustry(e.target.value as IndustryVerticalDto)}
                      className="sg-neu-inset w-full cursor-pointer rounded-2xl px-4 py-2.5 text-sm font-semibold text-slate-800 focus:outline-none"
                    >
                      {Object.entries(INDUSTRY_LABELS).map(([k, label]) => (
                        <option key={k} value={k}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-600">
                      Kiến trúc Khung Bố cục Chuẩn (Pre-approved Layout)
                    </label>
                    <select
                      value={newLayout}
                      onChange={(e) => setNewLayout(e.target.value)}
                      className="sg-neu-inset w-full cursor-pointer rounded-2xl px-4 py-2.5 text-sm font-semibold text-slate-800 focus:outline-none"
                    >
                      {LAYOUT_PRESETS.map((p) => (
                        <option key={p.value} value={p.value}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-600">
                      Chủ đề / Story Title
                    </label>
                    <input
                      type="text"
                      value={newStoryTitle}
                      onChange={(e) => setNewStoryTitle(e.target.value)}
                      placeholder="vd: Dental Atelier Signature"
                      className="sg-neu-inset w-full rounded-2xl px-4 py-2.5 text-sm text-slate-800 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-600">
                      Phân hạng Thư viện
                    </label>
                    <select
                      value={newTier}
                      onChange={(e) => setNewTier(e.target.value as 'FREE' | 'EMAIL_UNLOCKED')}
                      className="sg-neu-inset w-full cursor-pointer rounded-2xl px-4 py-2.5 text-sm font-semibold text-slate-800 focus:outline-none"
                    >
                      <option value="FREE">Tiêu chuẩn (FREE)</option>
                      <option value="EMAIL_UNLOCKED">Cao cấp (EMAIL_UNLOCKED)</option>
                    </select>
                  </div>
                  <div className="md:col-span-2 lg:col-span-3">
                    <label className="mb-1 block text-xs font-bold text-slate-600">
                      Mô tả &amp; Yêu cầu thiết kế (Design Brief cho Agent)
                    </label>
                    <textarea
                      rows={2}
                      required
                      minLength={10}
                      value={newDesc}
                      onChange={(e) => setNewDesc(e.target.value)}
                      placeholder="Mô tả phong cách spacing, cấu trúc card dịch vụ, điểm nhấn hotline/bảng giá..."
                      className="sg-neu-inset w-full rounded-2xl p-3 text-xs text-slate-800 focus:outline-none"
                    />
                  </div>
                </div>

                {factoryMsg && (
                  <p role="status" className="mt-3 text-xs font-bold text-amber-800">
                    {factoryMsg}
                  </p>
                )}

                <div className="mt-4 flex justify-end">
                  <button
                    type="submit"
                    disabled={generateTplMutation.isPending}
                    className="sg-neu-btn-gold inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-xs font-extrabold disabled:opacity-60"
                  >
                    {generateTplMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Plus className="h-4 w-4" />
                    )}
                    Tạo Mẫu Mới (Lưu DRAFT để Kiểm duyệt)
                  </button>
                </div>
              </form>

              {/* Status Filter */}
              <div className="flex flex-wrap gap-2">
                {(['ALL', 'DRAFT', 'APPROVED', 'PUBLISHED'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => {
                      setTplStatusFilter(st);
                      setTplPage(1);
                    }}
                    className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                      tplStatusFilter === st ? 'sg-neu-btn-gold' : 'sg-neu-btn-soft text-slate-700'
                    }`}
                  >
                    {st === 'ALL' ? 'Tất cả Trạng thái' : st}
                  </button>
                ))}
              </div>

              {/* Template Inventory Table */}
              <section className="sg-neu-card rounded-3xl p-6">
                {adminTemplatesQuery.isLoading ? (
                  <div className="flex items-center gap-2 py-8 text-sm text-slate-600">
                    <Loader2 className="h-5 w-5 animate-spin text-amber-600" />
                    Đang tải thư viện sg_ui_templates...
                  </div>
                ) : (
                  <>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs sm:text-sm">
                        <thead>
                          <tr className="border-b border-slate-300/60 text-xs uppercase text-slate-500">
                            <th className="py-3 pr-4">Mã &amp; Tên Mẫu</th>
                            <th className="py-3 pr-4">Ngành / Layout</th>
                            <th className="py-3 pr-4">Trạng thái Kiểm duyệt</th>
                            <th className="py-3">Thao tác Duyệt &amp; Xem thử</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200/70">
                          {(adminTemplatesQuery.data?.items ?? []).map((tpl) => (
                            <tr key={tpl.id} className="align-top">
                              <td className="py-3.5 pr-4">
                                <span className="sg-neu-pill rounded-lg px-2 py-0.5 font-mono text-[11px] font-black text-amber-800">
                                  {tpl.code}
                                </span>
                                <div className="mt-1 font-extrabold text-slate-900">{tpl.name}</div>
                                <div className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                                  {tpl.description}
                                </div>
                              </td>
                              <td className="py-3.5 pr-4">
                                <div className="font-bold text-slate-800">
                                  {INDUSTRY_LABELS[tpl.industryCategory]}
                                </div>
                                <div className="font-mono text-[11px] text-slate-500">
                                  {tpl.layoutMode} • {tpl.createdByAgent}
                                </div>
                              </td>
                              <td className="py-3.5 pr-4">
                                <span
                                  className={`sg-neu-pill rounded-full px-3 py-1 text-xs font-black ${
                                    tpl.status === 'PUBLISHED'
                                      ? 'text-emerald-700'
                                      : tpl.status === 'APPROVED'
                                        ? 'text-amber-700'
                                        : 'text-slate-600'
                                  }`}
                                >
                                  {tpl.status}
                                </span>
                                <div className="mt-1 text-[11px] text-slate-500">
                                  {tpl.usageProjectsCount ?? 0} dự án • {tpl.usageRequestsCount ?? 0} YC
                                </div>
                              </td>
                              <td className="py-3.5">
                                <div className="flex flex-wrap gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setQaPreviewTpl(tpl);
                                      setQaViewport('DESKTOP');
                                    }}
                                    className="sg-neu-btn-soft inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-800"
                                  >
                                    <Eye className="h-3.5 w-3.5 text-amber-600" />
                                    QA PC/Mobile
                                  </button>

                                  {tpl.status === 'DRAFT' && (
                                    <button
                                      type="button"
                                      onClick={() => handleChangeTemplateStatus(tpl.id, 'APPROVED')}
                                      className="sg-neu-btn-soft rounded-xl px-3 py-1.5 text-xs font-extrabold text-amber-800"
                                    >
                                      Duyệt (APPROVED)
                                    </button>
                                  )}

                                  {tpl.status !== 'PUBLISHED' ? (
                                    <button
                                      type="button"
                                      onClick={() => handleChangeTemplateStatus(tpl.id, 'PUBLISHED')}
                                      className="sg-neu-btn-gold rounded-xl px-3 py-1.5 text-xs font-extrabold"
                                    >
                                      Xuất bản (PUBLISHED)
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => handleChangeTemplateStatus(tpl.id, 'DRAFT')}
                                      className="sg-neu-btn-soft rounded-xl px-3 py-1.5 text-xs font-bold text-slate-600"
                                    >
                                      Ẩn về DRAFT
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    aria-label="Xóa mẫu"
                                    onClick={() => handleDeleteTemplate(tpl.id)}
                                    className="sg-neu-btn-soft rounded-xl p-1.5 text-slate-500 hover:text-red-600"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {adminTemplatesQuery.data && (
                      <PaginationControls
                        page={adminTemplatesQuery.data.pagination.page}
                        limit={adminTemplatesQuery.data.pagination.limit}
                        totalItems={adminTemplatesQuery.data.pagination.totalItems}
                        totalPages={adminTemplatesQuery.data.pagination.totalPages}
                        onPageChange={setTplPage}
                        onLimitChange={(next) => {
                          setTplLimit(next);
                          setTplPage(1);
                        }}
                      />
                    )}
                  </>
                )}
              </section>
            </div>
          )}

          {/* =============================================================== */}
          {/* TAB 2: WORKFLOW 1 — ADMIN OUTBOUND SYNC PROJECTS (/p/SG-XXXXXX) */}
          {/* =============================================================== */}
          {activeTab === 'PROJECTS' && (
            <div className="space-y-6">
              <form onSubmit={handleRunOutboundSync} className="sg-neu-card rounded-3xl p-6">
                <h2 className="flex items-center gap-2 text-base font-black text-slate-900">
                  <Radar className="h-5 w-5 text-amber-600" />
                  Luồng 1 (Bước 1a ➔ 1d): Quét Sạch, Chuẩn hóa Link &amp; Xuất Mã Định Danh SG-XXXXXX
                </h2>
                <div className="mt-4 grid gap-3 md:grid-cols-12">
                  <div className="sg-neu-inset flex items-center gap-2 rounded-2xl px-4 py-3 md:col-span-4">
                    <Globe className="h-4 w-4 text-amber-600" />
                    <input
                      type="text"
                      required
                      value={syncDomain}
                      onChange={(e) => setSyncDomain(e.target.value)}
                      placeholder="vd: victoriavn.com"
                      className="w-full bg-transparent text-sm font-semibold text-slate-800 focus:outline-none"
                    />
                  </div>
                  <select
                    value={syncIndustry}
                    onChange={(e) => setSyncIndustry(e.target.value as IndustryVerticalDto)}
                    aria-label="Chọn ngành khách hàng"
                    className="sg-neu-inset cursor-pointer rounded-2xl px-3.5 py-3 text-sm font-semibold text-slate-800 focus:outline-none md:col-span-3"
                  >
                    {Object.entries(INDUSTRY_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={syncTemplateId}
                    onChange={(e) => setSyncTemplateId(e.target.value)}
                    aria-label="Chọn mẫu giao diện chuẩn hóa"
                    className="sg-neu-inset cursor-pointer rounded-2xl px-3.5 py-3 text-sm font-semibold text-slate-800 focus:outline-none md:col-span-3"
                  >
                    <option value="">Tự chọn mẫu PUBLISHED theo ngành</option>
                    {(publishedTemplatesQuery.data?.items ?? []).map((t) => (
                      <option key={t.id} value={t.id}>
                        [{t.code}] {t.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    disabled={createProjectMutation.isPending}
                    className="sg-neu-btn-gold inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-xs font-extrabold disabled:opacity-60 md:col-span-2"
                  >
                    {createProjectMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                    Đồng bộ Ngay
                  </button>
                </div>

                {syncError && (
                  <p role="alert" className="mt-3 text-xs font-bold text-red-600">
                    {syncError}
                  </p>
                )}

                {createdProjectNotice && (
                  <div
                    role="status"
                    className="sg-neu-card-sm mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl p-4 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 font-extrabold text-emerald-700">
                        <CheckCircle2 className="h-4 w-4" />
                        Đã đồng bộ cứng (Zero-Hallucination) cho {createdProjectNotice.targetDomain} — Mã:{' '}
                        <span className="font-mono text-amber-800">
                          {createdProjectNotice.uniqueCode}
                        </span>
                      </div>
                      <div className="text-slate-600">
                        Đã chuẩn hóa {createdProjectNotice.urlMappingsCount} link tuyệt đối •{' '}
                        {createdProjectNotice.productsServicesCount} sản phẩm/dịch vụ •{' '}
                        {createdProjectNotice.articlesCount} bài viết thực tế.
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          copyProjectUrl(
                            createdProjectNotice.uniqueCode,
                            createdProjectNotice.previewUrl
                          )
                        }
                        className="sg-neu-btn-soft inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-bold text-slate-800"
                      >
                        {copiedCode === createdProjectNotice.uniqueCode ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        Copy Link Gửi Khách
                      </button>
                      <Link
                        href={createdProjectNotice.previewUrl}
                        className="sg-neu-btn-gold inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-extrabold"
                      >
                        Mở {createdProjectNotice.previewUrl}
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                )}
              </form>

              {/* Status Filter */}
              <div className="flex flex-wrap gap-2">
                {(['ALL', 'SYNCED', 'SENT', 'ACTIVE'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => {
                      setProjStatusFilter(st);
                      setProjPage(1);
                    }}
                    className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                      projStatusFilter === st ? 'sg-neu-btn-gold' : 'sg-neu-btn-soft text-slate-700'
                    }`}
                  >
                    {st === 'ALL' ? 'Tất cả Dự án' : st}
                  </button>
                ))}
              </div>

              {/* Sync Projects Table */}
              <section className="sg-neu-card rounded-3xl p-6">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-slate-300/60 text-xs uppercase text-slate-500">
                        <th className="py-3 pr-4">Mã Định Danh &amp; Domain</th>
                        <th className="py-3 pr-4">Mẫu Đã Đồng bộ</th>
                        <th className="py-3 pr-4">An ninh / Link Chuẩn</th>
                        <th className="py-3 pr-4">Trạng thái</th>
                        <th className="py-3">Chia sẻ &amp; Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/70">
                      {(projectsQuery.data?.items ?? []).map((p) => (
                        <tr key={p.id} className="align-top">
                          <td className="py-3.5 pr-4">
                            <span className="sg-neu-pill rounded-lg px-2 py-0.5 font-mono text-xs font-black text-amber-800">
                              {p.uniqueCode}
                            </span>
                            <div className="mt-1 font-extrabold text-slate-900">{p.targetDomain}</div>
                            <div className="text-[11px] text-slate-500">
                              {p.viewCount} lượt xem • {new Date(p.createdAt).toLocaleDateString('vi-VN')}
                            </div>
                          </td>
                          <td className="py-3.5 pr-4">
                            <div className="font-bold text-slate-800">{p.template.code}</div>
                            <div className="text-xs text-slate-500">{p.template.name}</div>
                          </td>
                          <td className="py-3.5 pr-4 text-xs">
                            {p.securityReport ? (
                              <div className="font-bold text-slate-800">
                                Sec: {p.securityReport.securityScore} • UX: {p.securityReport.uxScore} • SEO:{' '}
                                {p.securityReport.seoScore}
                              </div>
                            ) : (
                              <span className="text-slate-400">--</span>
                            )}
                            <div className="text-[11px] font-semibold text-emerald-700">
                              {p.urlMappingsCount} URL tuyệt đối chuẩn hóa
                            </div>
                          </td>
                          <td className="py-3.5 pr-4">
                            <select
                              value={p.status}
                              aria-label="Trạng thái dự án"
                              onChange={(e) =>
                                updateProjectMutation.mutate(
                                  { id: p.id, status: e.target.value as SyncProjectStatusDto },
                                  { onSuccess: () => void projectsQuery.refetch() }
                                )
                              }
                              className="sg-neu-inset cursor-pointer rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:outline-none"
                            >
                              <option value="SYNCED">SYNCED</option>
                              <option value="SENT">SENT</option>
                              <option value="ACTIVE">ACTIVE</option>
                            </select>
                          </td>
                          <td className="py-3.5">
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => copyProjectUrl(p.uniqueCode, p.previewUrl)}
                                className="sg-neu-btn-soft inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-800"
                              >
                                {copiedCode === p.uniqueCode ? (
                                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5" />
                                )}
                                Copy Link
                              </button>
                              <Link
                                href={p.previewUrl}
                                className="sg-neu-btn-gold inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-extrabold"
                              >
                                Xem /p/{p.uniqueCode}
                                <ExternalLink className="h-3 w-3" />
                              </Link>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {(projectsQuery.data?.items.length ?? 0) === 0 && (
                        <tr>
                          <td colSpan={5} className="py-8 text-center text-xs text-slate-500">
                            Chưa có dự án đồng bộ nào. Nhập tên miền ở biểu mẫu trên để tạo mã SG-XXXXXX đầu tiên!
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {projectsQuery.data && (
                  <PaginationControls
                    page={projectsQuery.data.pagination.page}
                    limit={projectsQuery.data.pagination.limit}
                    totalItems={projectsQuery.data.pagination.totalItems}
                    totalPages={projectsQuery.data.pagination.totalPages}
                    onPageChange={setProjPage}
                    onLimitChange={(next) => {
                      setProjLimit(next);
                      setProjPage(1);
                    }}
                  />
                )}
              </section>
            </div>
          )}

          {/* =============================================================== */}
          {/* TAB 3: WORKFLOW 3 — INBOUND CUSTOMER SYNC REQUESTS QUEUE        */}
          {/* =============================================================== */}
          {activeTab === 'REQUESTS' && (
            <div className="space-y-5">
              <div className="flex flex-wrap gap-2">
                {(['ALL', 'PENDING', 'SCANNING', 'COMPLETED'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => {
                      setReqStatusFilter(st);
                      setReqPage(1);
                    }}
                    className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                      reqStatusFilter === st ? 'sg-neu-btn-gold' : 'sg-neu-btn-soft text-slate-700'
                    }`}
                  >
                    {st === 'ALL' ? 'Tất cả Yêu cầu' : st}
                  </button>
                ))}
              </div>

              <section className="sg-neu-card rounded-3xl p-6">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-slate-300/60 text-xs uppercase text-slate-500">
                        <th className="py-3 pr-4">Khách hàng &amp; Liên hệ</th>
                        <th className="py-3 pr-4">Website Yêu cầu</th>
                        <th className="py-3 pr-4">Mẫu Đã Chọn</th>
                        <th className="py-3 pr-4">Trạng thái Quét Nền</th>
                        <th className="py-3">Bản dựng / Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/70">
                      {(requestsQuery.data?.items ?? []).map((req) => (
                        <tr key={req.id} className="align-top">
                          <td className="py-3.5 pr-4">
                            <div className="font-extrabold text-slate-900">
                              {req.user?.fullName ?? 'Khách hàng'}
                            </div>
                            <div className="text-xs text-slate-500">{req.user?.email}</div>
                            {req.customerPhone && (
                              <div className="text-xs font-bold text-amber-800">
                                SĐT: {req.customerPhone}
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 pr-4">
                            <div className="font-extrabold text-slate-900">{req.customerDomain}</div>
                            <div className="text-[11px] text-slate-500">
                              {new Date(req.createdAt).toLocaleString('vi-VN')}
                            </div>
                          </td>
                          <td className="py-3.5 pr-4">
                            <span className="sg-neu-pill rounded px-2 py-0.5 font-mono text-[11px] font-black text-amber-800">
                              {req.selectedTemplate.code}
                            </span>
                            <div className="mt-1 text-xs font-semibold text-slate-700">
                              {req.selectedTemplate.name}
                            </div>
                          </td>
                          <td className="py-3.5 pr-4">
                            <span
                              className={`sg-neu-pill rounded-full px-3 py-1 text-xs font-black ${
                                req.requestStatus === 'COMPLETED'
                                  ? 'text-emerald-700'
                                  : req.requestStatus === 'SCANNING'
                                    ? 'text-amber-700'
                                    : 'text-slate-600'
                              }`}
                            >
                              {req.requestStatus}
                            </span>
                            {req.scanError && (
                              <div className="mt-1 max-w-xs text-[11px] text-red-600">
                                {req.scanError}
                              </div>
                            )}
                          </td>
                          <td className="py-3.5">
                            <div className="flex flex-wrap gap-2">
                              {req.syncProject ? (
                                <>
                                  <Link
                                    href={req.syncProject.previewUrl}
                                    className="sg-neu-btn-gold inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-extrabold"
                                  >
                                    Mở {req.syncProject.uniqueCode}
                                    <ExternalLink className="h-3 w-3" />
                                  </Link>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      copyProjectUrl(
                                        req.syncProject!.uniqueCode,
                                        req.syncProject!.previewUrl
                                      )
                                    }
                                    className="sg-neu-btn-soft inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold"
                                  >
                                    <Copy className="h-3 w-3" />
                                    Copy
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  disabled={processReqMutation.isPending}
                                  onClick={() =>
                                    processReqMutation.mutate(req.id, {
                                      onSuccess: () => {
                                        void requestsQuery.refetch();
                                        void projectsQuery.refetch();
                                      },
                                    })
                                  }
                                  className="sg-neu-btn-soft inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-800"
                                >
                                  <RefreshCw className="h-3.5 w-3.5 text-amber-600" />
                                  Chạy Quét &amp; Dựng Ngay
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                      {(requestsQuery.data?.items.length ?? 0) === 0 && (
                        <tr>
                          <td colSpan={5} className="py-8 text-center text-xs text-slate-500">
                            Chưa có yêu cầu đồng bộ nào từ khách hàng trên Home Page.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {requestsQuery.data && (
                  <PaginationControls
                    page={requestsQuery.data.pagination.page}
                    limit={requestsQuery.data.pagination.limit}
                    totalItems={requestsQuery.data.pagination.totalItems}
                    totalPages={requestsQuery.data.pagination.totalPages}
                    onPageChange={setReqPage}
                    onLimitChange={(next) => {
                      setReqLimit(next);
                      setReqPage(1);
                    }}
                  />
                )}
              </section>
            </div>
          )}

          {/* Admin QA Preview Modal (PC / Mobile Check before Publishing) */}
          {qaPreviewTpl && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
              <div className="sg-neu-card flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/70 px-6 py-4">
                  <div>
                    <span className="font-mono text-xs font-black text-amber-700">
                      QA REVIEW • {qaPreviewTpl.code} ({qaPreviewTpl.status})
                    </span>
                    <h3 className="text-base font-black text-slate-900">{qaPreviewTpl.name}</h3>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setQaViewport((v) => (v === 'DESKTOP' ? 'MOBILE' : 'DESKTOP'))
                      }
                      className="sg-neu-btn-soft inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold"
                    >
                      {qaViewport === 'DESKTOP' ? (
                        <Smartphone className="h-4 w-4" />
                      ) : (
                        <Monitor className="h-4 w-4" />
                      )}
                      {qaViewport === 'DESKTOP' ? 'Kiểm tra Mobile (390px)' : 'Kiểm tra Desktop'}
                    </button>

                    {qaPreviewTpl.status !== 'PUBLISHED' && (
                      <button
                        type="button"
                        onClick={() => {
                          handleChangeTemplateStatus(qaPreviewTpl.id, 'PUBLISHED');
                          setQaPreviewTpl(null);
                        }}
                        className="sg-neu-btn-gold rounded-xl px-4 py-2 text-xs font-extrabold"
                      >
                        Duyệt &amp; Xuất bản (PUBLISHED)
                      </button>
                    )}

                    <button
                      type="button"
                      aria-label="Đóng xem trước QA"
                      onClick={() => setQaPreviewTpl(null)}
                      className="sg-neu-btn-soft rounded-xl p-2"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-1 justify-center overflow-y-auto bg-[#E2E8F0] p-4">
                  <div
                    className={`overflow-hidden rounded-2xl bg-white shadow-2xl transition-all ${
                      qaViewport === 'MOBILE' ? 'w-[390px]' : 'w-full'
                    }`}
                  >
                    <CuratedTemplateRenderer
                      layoutMode={qaPreviewTpl.layoutMode}
                      templateCode={qaPreviewTpl.code}
                      templateName={qaPreviewTpl.name}
                      asset={buildSampleIndustryAsset(qaPreviewTpl.industryCategory)}
                      isDemoMode
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </AdminAccessGuard>
    </div>
  );
}
