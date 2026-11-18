'use client';

import React from 'react';
import Link from 'next/link';
import { Loader2, LogIn, ShieldAlert } from 'lucide-react';
import { useAuth } from './AuthProvider';

export default function AdminAccessGuard({ children }: { children: React.ReactNode }) {
  const { user, isLoading, isAdmin } = useAuth();

  if (isLoading) {
    return (
      <main className="mx-auto flex max-w-4xl items-center justify-center px-6 py-24">
        <div className="sg-neu-card flex items-center gap-3 rounded-3xl px-8 py-6 text-sm font-semibold text-slate-600">
          <Loader2 className="h-5 w-5 animate-spin text-amber-600" />
          Đang kiểm tra quyền truy cập SO GIÁ...
        </div>
      </main>
    );
  }

  if (!isAdmin) {
    return (
      <main className="mx-auto max-w-xl px-6 py-16 text-center">
        <div className="sg-neu-card rounded-3xl p-10">
          <div className="sg-neu-card-sm mx-auto flex h-16 w-16 items-center justify-center rounded-2xl">
            <ShieldAlert className="h-8 w-8 text-amber-600" />
          </div>
          <h1 className="mt-5 text-xl font-black text-slate-900">
            Khu vực dành riêng cho Root Admin &amp; Admin
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-slate-600">
            {user
              ? 'Tài khoản khách hàng chỉ có quyền tùy biến các chủ đề giao diện trên website của chính mình. Chỉ Root Admin hoặc Admin mới được quyền quét và kiểm tra tên miền khách hàng.'
              : 'Vui lòng đăng nhập bằng tài khoản Root Admin hoặc Admin để quét tên miền, quản lý Kho Ao Cá và xem danh sách báo cáo.'}
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link
              href="/login"
              className="sg-neu-btn-gold inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-xs font-extrabold"
            >
              <LogIn className="h-4 w-4" />
              Đăng nhập Quản trị
            </Link>
            <Link
              href="/"
              className="sg-neu-btn-soft inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-xs font-bold text-slate-700"
            >
              Về Trang chủ
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return <>{children}</>;
}
