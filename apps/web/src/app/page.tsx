'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Crown,
  ExternalLink,
  Eye,
  Factory,
  FileBarChart2,
  Fish,
  Globe,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Monitor,
  Phone,
  Radar,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import SiteHeader from '../components/SiteHeader';
import { useActiveSandboxRef, useAuth } from '../components/AuthProvider';
import PaginationControls from '../components/PaginationControls';
import CuratedTemplateRenderer, {
  buildSampleIndustryAsset,
} from '../components/CuratedTemplateRenderer';
import type {
  AllowedPageSize,
  IndustryVerticalDto,
  UiTemplateDto,
} from '../lib/api-client';
import {
  useCreateSyncProject,
  useCreateSyncRequest,
  useLoginEmail,
  useMySyncRequests,
  usePublishedTemplates,
  useRegisterEmail,
} from '../hooks/useReportAndSandbox';

const DOMAIN_REGEX = /^(?=.{3,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/i;

const INDUSTRY_TABS: ReadonlyArray<{ key: IndustryVerticalDto | 'ALL'; label: string }> = [
  { key: 'ALL', label: 'Tất cả Ngành' },
  { key: 'HEALTHCARE', label: 'Y tế / Phòng khám' },
  { key: 'RETAIL', label: 'Bán lẻ / BĐS' },
  { key: 'EDUCATION', label: 'Giáo dục' },
  { key: 'CORPORATE', label: 'Doanh nghiệp' },
  { key: 'PORTAL', label: 'Cổng Thông tin' },
];

const MINI_SWATCH_BY_INDUSTRY: Record<IndustryVerticalDto, [string, string]> = {
  HEALTHCARE: ['#0D6E6E', '#F59E0B'],
  RETAIL: ['#1E3A8A', '#F59E0B'],
  EDUCATION: ['#1D4ED8', '#F59E0B'],
  CORPORATE: ['#0F4C81', '#F59E0B'],
  PORTAL: ['#0F4C81', '#D97706'],
};

const PENDING_TEMPLATE_STORAGE_KEY = 'sg_selected_template_id';

export default function HomeShowroomPage() {
  const { user, isLoading: authLoading, isAdmin, setAuthSession } = useAuth();
  const activeSandboxRef = useActiveSandboxRef();

  // Showroom state
  const [industryFilter, setIndustryFilter] = useState<IndustryVerticalDto | 'ALL'>('ALL');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState<AllowedPageSize>(10);

  // Inbound Auth Gate + Post-Login Domain Sync Modal state
  const [pendingAction, setPendingAction] = useState<{
    template: UiTemplateDto;
    intent: 'APPLY' | 'DEMO';
  } | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authTab, setAuthTab] = useState<'register' | 'login'>('register');
  const [authIdentifier, setAuthIdentifier] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authFullName, setAuthFullName] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  const [applyModalTemplate, setApplyModalTemplate] = useState<UiTemplateDto | null>(null);
  const [demoModalTemplate, setDemoModalTemplate] = useState<UiTemplateDto | null>(null);
  const [demoViewport, setDemoViewport] = useState<'DESKTOP' | 'MOBILE'>('DESKTOP');

  // Domain sync request form
  const [customerDomain, setCustomerDomain] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [syncFormError, setSyncFormError] = useState<string | null>(null);
  const [syncSubmittedMsg, setSyncSubmittedMsg] = useState<string | null>(null);

  // Customer own sync requests pagination
  const [myReqPage, setMyReqPage] = useState(1);
  const [myReqLimit, setMyReqLimit] = useState<AllowedPageSize>(5);

  const publishedQuery = usePublishedTemplates({
    industryCategory: industryFilter,
    page,
    limit,
  });

  const myRequestsQuery = useMySyncRequests({
    page: myReqPage,
    limit: myReqLimit,
    enabled: Boolean(user && !isAdmin),
  });

  const loginMutation = useLoginEmail();
  const registerMutation = useRegisterEmail();
  const createRequestMutation = useCreateSyncRequest();

  const handleTemplateAction = (template: UiTemplateDto, intent: 'APPLY' | 'DEMO') => {
    if (typeof window !== 'undefined') {
      sessionStorage.setItem(PENDING_TEMPLATE_STORAGE_KEY, template.id);
    }

    if (!user) {
      setPendingAction({ template, intent });
      setAuthError(null);
      setAuthModalOpen(true);
      return;
    }

    if (intent === 'DEMO') {
      setDemoModalTemplate(template);
      setDemoViewport('DESKTOP');
      return;
    }

    setSyncFormError(null);
    setSyncSubmittedMsg(null);
    setApplyModalTemplate(template);
  };

  const handleQuickAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    const onSuccessAuth = (res: { token: string; user: typeof user extends infer U ? NonNullable<U> : never }) => {
      setAuthSession(res.token, res.user);
      setAuthModalOpen(false);
      setAuthPassword('');

      if (pendingAction) {
        if (pendingAction.intent === 'DEMO') {
          setDemoModalTemplate(pendingAction.template);
          setDemoViewport('DESKTOP');
        } else {
          setSyncFormError(null);
          setSyncSubmittedMsg(null);
          setApplyModalTemplate(pendingAction.template);
        }
        setPendingAction(null);
      }
    };

    if (authTab === 'register') {
      registerMutation.mutate(
        {
          email: authIdentifier,
          password: authPassword,
          fullName: authFullName.trim(),
        },
        {
          onSuccess: onSuccessAuth,
          onError: (err) => setAuthError(err.message),
        }
      );
      return;
    }

    loginMutation.mutate(
      { email: authIdentifier, password: authPassword },
      {
        onSuccess: onSuccessAuth,
        onError: (err) => setAuthError(err.message),
      }
    );
  };

  const handleSubmitSyncRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyModalTemplate) return;
    setSyncFormError(null);

    const cleaned = customerDomain
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/\/.*$/, '');

    if (!DOMAIN_REGEX.test(cleaned)) {
      setSyncFormError('Tên miền website chưa hợp lệ. Vui lòng nhập dạng doanhnghiep.vn.');
      return;
    }

    createRequestMutation.mutate(
      {
        customerDomain: cleaned,
        selectedTemplateId: applyModalTemplate.id,
        customerPhone: customerPhone.trim() || undefined,
      },
      {
        onSuccess: () => {
          setSyncSubmittedMsg(
            `Đã tiếp nhận yêu cầu đồng bộ mẫu [${applyModalTemplate.code}] cho ${cleaned}. Hệ thống đang tự động quét nền & chuẩn hóa link — bản xem trước mã SG-XXXXXX sẽ xuất hiện ở bảng theo dõi bên dưới sau ít giây.`
          );
          setCustomerDomain('');
          setCustomerPhone('');
          void myRequestsQuery.refetch();
        },
        onError: (err) => setSyncFormError(err.message),
      }
    );
  };

  return (
    <div className="sg-neu-page min-h-screen">
      <SiteHeader />

      <main className="mx-auto max-w-6xl space-y-8 px-6 py-8">
        {/* Admin Quick Outbound Sync Bar (Workflow 1) */}
        {!authLoading && isAdmin && <AdminQuickSyncStrip templates={publishedQuery.data?.items ?? []} />}

        {/* If Client holds a direct Sandbox link in localStorage, offer 1-click return */}
        {!authLoading && !isAdmin && activeSandboxRef && (
          <div className="sg-neu-card-sm flex flex-wrap items-center justify-between gap-3 rounded-2xl px-5 py-3 text-xs">
            <span className="font-bold text-slate-700">
              Bạn đang có phiên Sandbox cá nhân cho{' '}
              <strong className="text-slate-900">{activeSandboxRef.domain ?? activeSandboxRef.previewSlug}</strong>
            </span>
            <Link
              href={`/preview/${activeSandboxRef.previewSlug}?token=${encodeURIComponent(activeSandboxRef.token)}`}
              className="sg-neu-btn-gold inline-flex items-center gap-1.5 rounded-xl px-4 py-2 font-extrabold"
            >
              Mở lại Sandbox Của Tôi
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}

        {/* Logged-in Customer's Own Sync Requests Tracker (Workflow 3) */}
        {user && !isAdmin && (myRequestsQuery.data?.items.length ?? 0) > 0 && (
          <section className="sg-neu-card rounded-3xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-sm font-black text-slate-900">
                <Sparkles className="h-4 w-4 text-amber-600" />
                Yêu cầu Đồng bộ Website Của Bạn ({myRequestsQuery.data?.pagination.totalItems ?? 0})
              </h2>
              <span className="text-xs font-medium text-slate-500">
                Tự động cập nhật tiến trình quét nền
              </span>
            </div>

            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {myRequestsQuery.data!.items.map((req) => (
                <div
                  key={req.id}
                  className="sg-neu-card-sm flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3 text-xs"
                >
                  <div>
                    <div className="font-extrabold text-slate-900">{req.customerDomain}</div>
                    <div className="text-[11px] text-slate-500">
                      Mẫu: <strong className="text-amber-800">{req.selectedTemplate.code}</strong> —{' '}
                      {req.selectedTemplate.name}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`sg-neu-pill rounded-full px-3 py-1 text-[11px] font-black ${
                        req.requestStatus === 'COMPLETED'
                          ? 'text-emerald-700'
                          : req.requestStatus === 'SCANNING'
                            ? 'text-amber-700'
                            : 'text-slate-600'
                      }`}
                    >
                      {req.requestStatus === 'SCANNING'
                        ? 'Đang quét tự động...'
                        : req.requestStatus === 'COMPLETED'
                          ? 'Sẵn sàng xem trước'
                          : 'Đang chờ duyệt'}
                    </span>
                    {req.syncProject && (
                      <Link
                        href={req.syncProject.previewUrl}
                        className="sg-neu-btn-gold inline-flex items-center gap-1 rounded-xl px-3 py-1.5 font-extrabold"
                      >
                        Xem {req.syncProject.uniqueCode}
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {myRequestsQuery.data && (
              <PaginationControls
                page={myRequestsQuery.data.pagination.page}
                limit={myRequestsQuery.data.pagination.limit}
                totalItems={myRequestsQuery.data.pagination.totalItems}
                totalPages={myRequestsQuery.data.pagination.totalPages}
                onPageChange={setMyReqPage}
                onLimitChange={(next) => {
                  setMyReqLimit(next);
                  setMyReqPage(1);
                }}
              />
            )}
          </section>
        )}

        {/* =============================================================== */}
        {/* WORKFLOW 3: SHOWROOM THƯ VIỆN GIAO DIỆN CHUẨN HÓA (PUBLISHED)   */}
        {/* =============================================================== */}
        <section className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="sg-neu-card-sm flex h-12 w-12 items-center justify-center rounded-2xl p-1.5">
                <Image src="/logo-sogia.png" alt="SO GIÁ" width={36} height={36} className="h-9 w-9 object-contain" />
              </div>
              <div>
                <h1 className="text-xl font-black tracking-tight text-slate-900">
                  Showroom Thư viện Giao diện Chuẩn hóa SO GIÁ
                </h1>
                <p className="text-xs font-medium text-slate-500">
                  Đồng bộ 100% dữ liệu thực &amp; link gốc từ website của bạn • Không sinh nội dung giả
                </p>
              </div>
            </div>

            {/* Industry Filter Pills */}
            <div className="flex flex-wrap gap-2">
              {INDUSTRY_TABS.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setIndustryFilter(tab.key);
                    setPage(1);
                  }}
                  className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    industryFilter === tab.key ? 'sg-neu-btn-gold' : 'sg-neu-btn-soft text-slate-700'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {publishedQuery.isLoading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="sg-neu-card h-72 animate-pulse rounded-3xl" />
              ))}
            </div>
          ) : (
            <>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {(publishedQuery.data?.items ?? []).map((tpl) => {
                  const [c1, c2] = MINI_SWATCH_BY_INDUSTRY[tpl.industryCategory] ?? ['#0F4C81', '#F59E0B'];
                  return (
                    <article
                      key={tpl.id}
                      className="sg-neu-card flex flex-col justify-between overflow-hidden rounded-3xl p-5 transition hover:-translate-y-0.5"
                    >
                      <div>
                        {/* Stylized Miniature Pre-Approved Layout Preview */}
                        <div className="sg-neu-inset relative h-36 overflow-hidden rounded-2xl p-3">
                          <div
                            className="flex h-6 items-center justify-between rounded-lg px-2.5"
                            style={{ backgroundColor: c1 }}
                          >
                            <div className="flex items-center gap-1.5">
                              <span className="h-2.5 w-2.5 rounded-full bg-white/90" />
                              <span className="h-1.5 w-14 rounded-full bg-white/75" />
                            </div>
                            <span
                              className="h-2.5 w-10 rounded-full"
                              style={{ backgroundColor: c2 }}
                            />
                          </div>
                          <div className="mt-2.5 grid grid-cols-12 gap-2">
                            <div className="col-span-7 space-y-1.5">
                              <div className="h-2.5 w-4/5 rounded bg-slate-400/60" />
                              <div className="h-2 w-full rounded bg-slate-300/70" />
                              <div className="h-2 w-2/3 rounded bg-slate-300/70" />
                              <div
                                className="mt-2 h-4 w-16 rounded-md"
                                style={{ backgroundColor: c2 }}
                              />
                            </div>
                            <div
                              className="col-span-5 h-16 rounded-xl opacity-85"
                              style={{
                                background: `linear-gradient(135deg, ${c1}, ${c2})`,
                              }}
                            />
                          </div>
                          <span className="sg-neu-pill absolute bottom-2.5 left-3 rounded-lg px-2 py-0.5 font-mono text-[10px] font-black text-amber-800">
                            {tpl.code}
                          </span>
                          <span className="sg-neu-pill absolute bottom-2.5 right-3 inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                            <ShieldCheck className="h-3 w-3" />
                            WAF Ready
                          </span>
                        </div>

                        <div className="mt-4 flex items-center justify-between gap-2">
                          <h2 className="text-base font-black text-slate-900">{tpl.name}</h2>
                        </div>
                        <p className="mt-1 line-clamp-2 text-xs text-slate-600">{tpl.description}</p>

                        <div className="mt-3 flex flex-wrap gap-1.5 text-[10px] font-bold text-slate-600">
                          <span className="sg-neu-pill rounded-lg px-2 py-0.5">Zero-Hallucination</span>
                          <span className="sg-neu-pill rounded-lg px-2 py-0.5">Chuẩn hóa Link Gốc</span>
                          <span className="sg-neu-pill rounded-lg px-2 py-0.5">
                            {tpl.layoutMode}
                          </span>
                        </div>
                      </div>

                      <div className="mt-5 flex flex-col gap-2 pt-3">
                        <button
                          type="button"
                          onClick={() => handleTemplateAction(tpl, 'APPLY')}
                          className="sg-neu-btn-gold inline-flex w-full items-center justify-center gap-1.5 rounded-2xl px-4 py-2.5 text-xs font-extrabold transition"
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                          Áp dụng mẫu này cho website của tôi
                        </button>
                        <button
                          type="button"
                          onClick={() => handleTemplateAction(tpl, 'DEMO')}
                          className="sg-neu-btn-soft inline-flex w-full items-center justify-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-bold text-slate-700"
                        >
                          <Eye className="h-3.5 w-3.5 text-amber-600" />
                          Xem chi tiết Demo
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>

              {publishedQuery.data && (
                <PaginationControls
                  page={publishedQuery.data.pagination.page}
                  limit={publishedQuery.data.pagination.limit}
                  totalItems={publishedQuery.data.pagination.totalItems}
                  totalPages={publishedQuery.data.pagination.totalPages}
                  onPageChange={setPage}
                  onLimitChange={(next) => {
                    setLimit(next);
                    setPage(1);
                  }}
                />
              )}
            </>
          )}
        </section>
      </main>

      {/* =============================================================== */}
      {/* AUTH GATE POPUP (Saves selected_template_id & unlocks instantly)*/}
      {/* =============================================================== */}
      {authModalOpen && pendingAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-sm">
          <div className="sg-neu-card relative w-full max-w-md rounded-3xl p-7">
            <button
              type="button"
              aria-label="Đóng hộp thoại đăng nhập"
              onClick={() => setAuthModalOpen(false)}
              className="sg-neu-btn-soft absolute right-4 top-4 rounded-xl p-2"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3">
              <div className="sg-neu-card-sm flex h-12 w-12 items-center justify-center rounded-2xl p-1.5">
                <Image src="/logo-sogia.png" alt="SO GIÁ" width={36} height={36} className="h-9 w-9 object-contain" />
              </div>
              <div>
                <div className="text-xs font-extrabold text-amber-800">
                  Đã giữ mẫu [{pendingAction.template.code}]
                </div>
                <h2 className="text-lg font-black text-slate-900">
                  Đăng nhập nhanh để tiếp tục
                </h2>
              </div>
            </div>

            <div className="sg-neu-inset mt-5 flex gap-1.5 rounded-2xl p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => {
                  setAuthTab('register');
                  setAuthError(null);
                }}
                className={`flex-1 rounded-xl py-2 transition ${
                  authTab === 'register' ? 'sg-neu-btn-gold' : 'text-slate-600'
                }`}
              >
                Đăng ký nhanh
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab('login');
                  setAuthError(null);
                }}
                className={`flex-1 rounded-xl py-2 transition ${
                  authTab === 'login' ? 'sg-neu-btn-gold' : 'text-slate-600'
                }`}
              >
                Đã có tài khoản
              </button>
            </div>

            <form onSubmit={handleQuickAuthSubmit} className="mt-4 space-y-3">
              {authTab === 'register' && (
                <div className="sg-neu-inset flex items-center gap-2 rounded-2xl px-3.5 py-2.5">
                  <User className="h-4 w-4 text-amber-600" />
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={authFullName}
                    onChange={(e) => setAuthFullName(e.target.value)}
                    placeholder="Họ tên hoặc Tên doanh nghiệp"
                    className="w-full bg-transparent text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
              )}

              <div className="sg-neu-inset flex items-center gap-2 rounded-2xl px-3.5 py-2.5">
                <Mail className="h-4 w-4 text-amber-600" />
                <input
                  type="text"
                  required
                  value={authIdentifier}
                  onChange={(e) => setAuthIdentifier(e.target.value)}
                  placeholder="Email hoặc Số điện thoại (vd: 0912345678)"
                  className="w-full bg-transparent text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
                />
              </div>

              <div className="sg-neu-inset flex items-center gap-2 rounded-2xl px-3.5 py-2.5">
                <Lock className="h-4 w-4 text-amber-600" />
                <input
                  type="password"
                  required
                  minLength={authTab === 'register' ? 8 : 1}
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder={authTab === 'register' ? 'Mật khẩu (tối thiểu 8 ký tự)' : 'Mật khẩu'}
                  className="w-full bg-transparent text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
                />
              </div>

              {authError && (
                <p role="alert" className="text-xs font-bold text-red-600">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={loginMutation.isPending || registerMutation.isPending}
                className="sg-neu-btn-gold flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-xs font-extrabold disabled:opacity-60"
              >
                {loginMutation.isPending || registerMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <KeyRound className="h-4 w-4" />
                )}
                {authTab === 'register'
                  ? 'Đăng ký & Tiếp tục áp dụng mẫu'
                  : 'Đăng nhập & Tiếp tục'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* =============================================================== */}
      {/* POST-LOGIN DOMAIN CONFIRMATION MODAL (sg_sync_requests)         */}
      {/* =============================================================== */}
      {applyModalTemplate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-sm">
          <div className="sg-neu-card relative w-full max-w-lg rounded-3xl p-7">
            <button
              type="button"
              aria-label="Đóng biểu mẫu đồng bộ"
              onClick={() => setApplyModalTemplate(null)}
              className="sg-neu-btn-soft absolute right-4 top-4 rounded-xl p-2"
            >
              <X className="h-4 w-4" />
            </button>

            <span className="sg-neu-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] font-black text-amber-800">
              <Sparkles className="h-3.5 w-3.5 text-amber-600" />
              MẪU ĐÃ CHỌN: {applyModalTemplate.code}
            </span>
            <h2 className="mt-2 text-lg font-black text-slate-900">
              Xác nhận Tên miền Website Hiện tại của Bạn
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Hệ thống SO GIÁ sẽ tự động quét bề mặt thụ động, giữ nguyên 100% nội dung &amp; đường dẫn gốc của website bạn rồi đổ vào mẫu{' '}
              <strong>{applyModalTemplate.name}</strong>.
            </p>

            {syncSubmittedMsg ? (
              <div className="mt-5 space-y-4">
                <div
                  role="status"
                  className="sg-neu-card-sm flex items-start gap-2.5 rounded-2xl p-4 text-xs font-bold text-emerald-800"
                >
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                  <span>{syncSubmittedMsg}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setApplyModalTemplate(null)}
                  className="sg-neu-btn-gold w-full rounded-2xl py-3 text-xs font-extrabold"
                >
                  Theo dõi tiến trình trên Trang chủ
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitSyncRequest} className="mt-5 space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Tên miền website hiện tại *
                  </label>
                  <div className="sg-neu-inset flex items-center gap-2 rounded-2xl px-4 py-3">
                    <Globe className="h-4 w-4 text-amber-600" />
                    <input
                      type="text"
                      required
                      value={customerDomain}
                      onChange={(e) => setCustomerDomain(e.target.value)}
                      placeholder="vd: doanhnghiep.vn"
                      className="w-full bg-transparent text-sm font-semibold text-slate-800 placeholder:text-slate-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Số điện thoại / Zalo nhận link bản xem trước
                  </label>
                  <div className="sg-neu-inset flex items-center gap-2 rounded-2xl px-4 py-3">
                    <Phone className="h-4 w-4 text-amber-600" />
                    <input
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="vd: 0912345678"
                      className="w-full bg-transparent text-sm font-semibold text-slate-800 placeholder:text-slate-400 focus:outline-none"
                    />
                  </div>
                </div>

                {syncFormError && (
                  <p role="alert" className="text-xs font-bold text-red-600">
                    {syncFormError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={createRequestMutation.isPending}
                  className="sg-neu-btn-gold flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-xs font-extrabold disabled:opacity-60"
                >
                  {createRequestMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  Gửi Yêu cầu Đồng bộ &amp; Quét Tự động Ngay
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* =============================================================== */}
      {/* INTERACTIVE TEMPLATE DEMO PREVIEW MODAL                         */}
      {/* =============================================================== */}
      {demoModalTemplate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="sg-neu-card flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/70 px-6 py-4">
              <div>
                <span className="font-mono text-xs font-black text-amber-700">
                  DEMO SHOWROOM • {demoModalTemplate.code}
                </span>
                <h3 className="text-base font-black text-slate-900">{demoModalTemplate.name}</h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDemoViewport((v) => (v === 'DESKTOP' ? 'MOBILE' : 'DESKTOP'))}
                  className="sg-neu-btn-soft inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold"
                >
                  {demoViewport === 'DESKTOP' ? (
                    <Smartphone className="h-4 w-4" />
                  ) : (
                    <Monitor className="h-4 w-4" />
                  )}
                  {demoViewport === 'DESKTOP' ? 'Mobile' : 'Desktop'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const chosen = demoModalTemplate;
                    setDemoModalTemplate(null);
                    setSyncFormError(null);
                    setSyncSubmittedMsg(null);
                    setApplyModalTemplate(chosen);
                  }}
                  className="sg-neu-btn-gold inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Áp dụng mẫu này cho website của tôi
                </button>
                <button
                  type="button"
                  aria-label="Đóng bản demo"
                  onClick={() => setDemoModalTemplate(null)}
                  className="sg-neu-btn-soft rounded-xl p-2"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex flex-1 justify-center overflow-y-auto bg-[#E2E8F0] p-4">
              <div
                className={`overflow-hidden rounded-2xl bg-white shadow-2xl transition-all ${
                  demoViewport === 'MOBILE' ? 'w-[390px]' : 'w-full'
                }`}
              >
                <CuratedTemplateRenderer
                  layoutMode={demoModalTemplate.layoutMode}
                  templateCode={demoModalTemplate.code}
                  templateName={demoModalTemplate.name}
                  asset={buildSampleIndustryAsset(demoModalTemplate.industryCategory)}
                  isDemoMode
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AdminQuickSyncStrip({ templates }: { templates: UiTemplateDto[] }) {
  const createProjectMutation = useCreateSyncProject();
  const [domainInput, setDomainInput] = useState('');
  const [vertical, setVertical] = useState<IndustryVerticalDto>('CORPORATE');
  const [templateId, setTemplateId] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [result, setResult] = useState<{
    uniqueCode: string;
    targetDomain: string;
    previewUrl: string;
    urlMappingsCount: number;
    productsServicesCount: number;
  } | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setResult(null);

    const cleaned = domainInput
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/\/.*$/, '');
    if (!DOMAIN_REGEX.test(cleaned)) {
      setErrorMsg('Tên miền không hợp lệ. Vui lòng nhập dạng example.vn.');
      return;
    }

    createProjectMutation.mutate(
      { domain: cleaned, industryVertical: vertical, templateId: templateId || undefined },
      {
        onSuccess: (res) => {
          setResult({
            uniqueCode: res.uniqueCode,
            targetDomain: res.targetDomain,
            previewUrl: res.previewUrl,
            urlMappingsCount: res.extractedStats.urlMappingsCount,
            productsServicesCount: res.extractedStats.productsServicesCount,
          });
          setDomainInput('');
        },
        onError: (err) => setErrorMsg(err.message),
      }
    );
  };

  const handleCopy = async () => {
    if (!result || typeof window === 'undefined') return;
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${result.previewUrl}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <section className="space-y-4">
      <div className="sg-neu-card rounded-3xl p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="sg-neu-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-extrabold text-amber-800">
            <Crown className="h-3.5 w-3.5 text-amber-600" />
            QUẢN TRỊ VIÊN • QUÉT SẠCH &amp; XUẤT MÃ ĐỊNH DANH SG-XXXXXX
          </span>
          <Link
            href="/nha-may-mau"
            className="text-xs font-extrabold text-amber-800 hover:underline"
          >
            Mở Nhà máy Mẫu &amp; Hàng đợi Yêu cầu &rarr;
          </Link>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 grid gap-3 md:grid-cols-12">
          <div className="sg-neu-inset flex items-center gap-2 rounded-2xl px-4 py-3 md:col-span-4">
            <Globe className="h-4 w-4 text-amber-600" />
            <input
              type="text"
              value={domainInput}
              onChange={(e) => setDomainInput(e.target.value)}
              placeholder="Tên miền khách hàng (vd: victoriavn.com)"
              aria-label="Nhập tên miền khách hàng"
              className="w-full bg-transparent text-sm font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          <select
            value={vertical}
            onChange={(e) => setVertical(e.target.value as IndustryVerticalDto)}
            aria-label="Chọn ngành nghề"
            className="sg-neu-inset cursor-pointer rounded-2xl px-3.5 py-3 text-sm font-semibold text-slate-800 focus:outline-none md:col-span-3"
          >
            <option value="CORPORATE">Doanh nghiệp SME</option>
            <option value="HEALTHCARE">Y tế / Phòng khám</option>
            <option value="RETAIL">Bán lẻ / BĐS</option>
            <option value="EDUCATION">Giáo dục</option>
            <option value="PORTAL">Cổng thông tin</option>
          </select>

          <select
            value={templateId}
            onChange={(e) => setTemplateId(e.target.value)}
            aria-label="Chọn mẫu giao diện"
            className="sg-neu-inset cursor-pointer rounded-2xl px-3.5 py-3 text-sm font-semibold text-slate-800 focus:outline-none md:col-span-3"
          >
            <option value="">Mẫu chuẩn theo ngành</option>
            {templates.map((t) => (
              <option key={t.id} value={t.id}>
                [{t.code}] {t.name}
              </option>
            ))}
          </select>

          <button
            type="submit"
            disabled={createProjectMutation.isPending}
            className="sg-neu-btn-gold inline-flex items-center justify-center gap-1.5 rounded-2xl px-4 py-3 text-xs font-extrabold disabled:opacity-60 md:col-span-2"
          >
            {createProjectMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Radar className="h-4 w-4" />
            )}
            Xuất Mã SG
          </button>
        </form>

        {errorMsg && (
          <p role="alert" className="mt-3 text-xs font-bold text-red-600">
            {errorMsg}
          </p>
        )}

        {result && (
          <div className="sg-neu-card-sm mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl px-5 py-3.5 text-xs">
            <div>
              <span className="font-extrabold text-emerald-700">
                Đã xuất dự án {result.uniqueCode} cho {result.targetDomain}
              </span>
              <span className="ml-2 text-slate-500">
                ({result.urlMappingsCount} link chuẩn hóa • {result.productsServicesCount} sản phẩm/DV)
              </span>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="sg-neu-btn-soft inline-flex items-center gap-1 rounded-xl px-3 py-1.5 font-bold text-slate-800"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Đã copy' : 'Copy Link'}
              </button>
              <Link
                href={result.previewUrl}
                className="sg-neu-btn-gold inline-flex items-center gap-1 rounded-xl px-3.5 py-1.5 font-extrabold"
              >
                Mở {result.previewUrl}
                <ExternalLink className="h-3 w-3" />
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* Admin 4-Card Quick Navigation */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link href="/nha-may-mau" className="sg-neu-card-sm flex items-center gap-3 rounded-2xl p-4 transition hover:-translate-y-0.5">
          <Factory className="h-6 w-6 text-amber-600" />
          <div>
            <div className="text-xs font-black text-slate-900">Nhà máy Mẫu &amp; Sync</div>
            <div className="text-[11px] text-slate-500">Duyệt mẫu &amp; hàng đợi</div>
          </div>
        </Link>
        <Link href="/ao-ca" className="sg-neu-card-sm flex items-center gap-3 rounded-2xl p-4 transition hover:-translate-y-0.5">
          <Fish className="h-6 w-6 text-amber-600" />
          <div>
            <div className="text-xs font-black text-slate-900">Kho Ao Cá</div>
            <div className="text-[11px] text-slate-500">Gợi ý &amp; quét sâu</div>
          </div>
        </Link>
        <Link href="/bao-cao" className="sg-neu-card-sm flex items-center gap-3 rounded-2xl p-4 transition hover:-translate-y-0.5">
          <FileBarChart2 className="h-6 w-6 text-amber-600" />
          <div>
            <div className="text-xs font-black text-slate-900">Kho Báo cáo</div>
            <div className="text-[11px] text-slate-500">Security, UX &amp; SEO</div>
          </div>
        </Link>
        <Link href="/quan-tri" className="sg-neu-card-sm flex items-center gap-3 rounded-2xl p-4 transition hover:-translate-y-0.5">
          <Activity className="h-6 w-6 text-amber-600" />
          <div>
            <div className="text-xs font-black text-slate-900">Command Center</div>
            <div className="text-[11px] text-slate-500">Proxy WAF &amp; Leads</div>
          </div>
        </Link>
      </div>
    </section>
  );
}
