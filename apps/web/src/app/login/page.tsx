'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import {
  CheckCircle2,
  Crown,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Sparkles,
  User,
} from 'lucide-react';
import SiteHeader from '../../components/SiteHeader';
import { useActiveSandboxRef, useAuth } from '../../components/AuthProvider';
import {
  useAuthStatus,
  useBootstrapRoot,
  useLoginEmail,
  useRegisterEmail,
} from '../../hooks/useReportAndSandbox';

function LoginInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialMode = searchParams.get('mode') === 'register' ? 'register' : 'login';
  const redirectTarget = searchParams.get('redirect') || '/';

  const { user, setAuthSession } = useAuth();
  const activeSandbox = useActiveSandboxRef();
  const { data: authStatus } = useAuthStatus();
  const loginMutation = useLoginEmail();
  const registerMutation = useRegisterEmail();
  const bootstrapMutation = useBootstrapRoot();

  const showBootstrapTab = Boolean(authStatus && !authStatus.rootInitialized);
  const [manualTab, setManualTab] = useState<'login' | 'register' | 'bootstrap' | null>(null);
  const tab = manualTab ?? (showBootstrapTab && initialMode === 'login' ? 'bootstrap' : initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      router.replace(redirectTarget);
    }
  }, [user, router, redirectTarget]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (tab === 'bootstrap') {
      bootstrapMutation.mutate(
        {
          email,
          password,
          fullName: fullName.trim() || 'Root Admin SO GIÁ',
        },
        {
          onSuccess: (res) => {
            setAuthSession(res.token, res.user);
            router.push(redirectTarget);
          },
          onError: (err) => setFormError(err.message),
        }
      );
      return;
    }

    if (tab === 'register') {
      registerMutation.mutate(
        {
          email,
          password,
          fullName: fullName.trim(),
          previewSlug: activeSandbox?.previewSlug,
          previewToken: activeSandbox?.token,
        },
        {
          onSuccess: (res) => {
            setAuthSession(res.token, res.user);
            router.push(redirectTarget);
          },
          onError: (err) => setFormError(err.message),
        }
      );
      return;
    }

    loginMutation.mutate(
      {
        email,
        password,
        previewSlug: activeSandbox?.previewSlug,
        previewToken: activeSandbox?.token,
      },
      {
        onSuccess: (res) => {
          setAuthSession(res.token, res.user);
          router.push(redirectTarget);
        },
        onError: (err) => setFormError(err.message),
      }
    );
  };

  const pending =
    loginMutation.isPending || registerMutation.isPending || bootstrapMutation.isPending;

  return (
    <main className="mx-auto flex max-w-lg flex-col items-center px-6 py-12">
      <div className="sg-neu-card w-full rounded-3xl p-8">
        <div className="flex flex-col items-center text-center">
          <div className="sg-neu-card-sm flex h-20 w-20 items-center justify-center rounded-3xl p-2">
            <Image src="/logo-sogia.png" alt="SO GIÁ" width={64} height={64} className="h-16 w-16 object-contain" />
          </div>
          <h1 className="sg-gold-wordmark mt-4 text-2xl font-black tracking-wider">SO GIÁ</h1>
          <p className="mt-1 text-xs font-medium text-slate-500">
            {tab === 'bootstrap'
              ? 'Thiết lập tài khoản Root Admin đầu tiên cho hệ thống'
              : tab === 'register'
                ? 'Đăng ký Email để mở khóa 12 chủ đề giao diện & lưu mẫu ưa thích'
                : 'Đăng nhập bằng Email'}
          </p>
        </div>

        {/* Mode Toggle Tabs */}
        <div className="sg-neu-inset mt-6 flex gap-1.5 rounded-2xl p-1.5 text-xs font-bold">
          <button
            type="button"
            onClick={() => {
              setManualTab('login');
              setFormError(null);
            }}
            className={`flex-1 rounded-xl py-2.5 transition ${
              tab === 'login' ? 'sg-neu-btn-gold' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Đăng nhập
          </button>
          <button
            type="button"
            onClick={() => {
              setManualTab('register');
              setFormError(null);
            }}
            className={`flex-1 rounded-xl py-2.5 transition ${
              tab === 'register' ? 'sg-neu-btn-gold' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Đăng ký Email
          </button>
          {showBootstrapTab && (
            <button
              type="button"
              onClick={() => {
                setManualTab('bootstrap');
                setFormError(null);
              }}
              className={`flex-1 rounded-xl py-2.5 transition ${
                tab === 'bootstrap' ? 'sg-neu-btn-gold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Root Setup
            </button>
          )}
        </div>

        {activeSandbox?.domain && tab !== 'bootstrap' && (
          <div className="sg-neu-card-sm mt-5 flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-semibold text-emerald-800">
            <Sparkles className="h-4 w-4 shrink-0 text-amber-600" />
            <span>
              Tự động gắn kết thư viện giao diện cho website{' '}
              <strong className="text-slate-900">{activeSandbox.domain}</strong>
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {(tab === 'register' || tab === 'bootstrap') && (
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                Họ và tên / Tên doanh nghiệp
              </label>
              <div className="sg-neu-inset flex items-center gap-2.5 rounded-2xl px-4 py-3">
                <User className="h-4 w-4 text-amber-600" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={tab === 'bootstrap' ? 'Root Admin SO GIÁ' : 'Nguyễn Văn An'}
                  className="w-full bg-transparent text-sm font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
              {tab === 'bootstrap' ? 'Email Root Admin' : 'Email hoặc Số điện thoại'}
            </label>
            <div className="sg-neu-inset flex items-center gap-2.5 rounded-2xl px-4 py-3">
              <Mail className="h-4 w-4 text-amber-600" />
              <input
                type={tab === 'bootstrap' ? 'email' : 'text'}
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={
                  tab === 'bootstrap'
                    ? 'root@sogia.vn'
                    : 'email@doanhnghiep.vn hoặc 0912345678'
                }
                className="w-full bg-transparent text-sm font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
              Mật khẩu
            </label>
            <div className="sg-neu-inset flex items-center gap-2.5 rounded-2xl px-4 py-3">
              <Lock className="h-4 w-4 text-amber-600" />
              <input
                type="password"
                required
                minLength={tab === 'login' ? 1 : tab === 'bootstrap' ? 10 : 8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  tab === 'bootstrap'
                    ? 'Tối thiểu 10 ký tự bảo mật cao'
                    : tab === 'register'
                      ? 'Tối thiểu 8 ký tự'
                      : '••••••••'
                }
                className="w-full bg-transparent text-sm font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none"
              />
            </div>
          </div>

          {formError && (
            <div
              role="alert"
              className="sg-neu-inset rounded-2xl px-4 py-3 text-xs font-bold text-red-600"
            >
              {formError}
            </div>
          )}

          <button
            type="submit"
            disabled={pending}
            className="sg-neu-btn-gold flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-extrabold transition disabled:opacity-60"
          >
            {pending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : tab === 'bootstrap' ? (
              <Crown className="h-4 w-4" />
            ) : (
              <KeyRound className="h-4 w-4" />
            )}
            {tab === 'bootstrap'
              ? 'Khởi tạo Root Admin Ngay'
              : tab === 'register'
                ? 'Đăng ký & Mở khóa 12 Giao diện'
                : 'Đăng nhập Hệ thống SO GIÁ'}
          </button>
        </form>

        <div className="mt-6 flex items-center justify-between border-t border-white/70 pt-4 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1 font-medium">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
            Xác thực bảo mật
          </span>
          <Link href="/" className="font-bold text-amber-700 hover:underline">
            Quay về Trang chủ
          </Link>
        </div>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <div className="sg-neu-page min-h-screen">
      <SiteHeader />
      <Suspense
        fallback={
          <div className="flex items-center justify-center py-20 text-sm text-slate-600">
            Đang tải cổng xác thực SO GIÁ...
          </div>
        }
      >
        <LoginInner />
      </Suspense>
    </div>
  );
}
