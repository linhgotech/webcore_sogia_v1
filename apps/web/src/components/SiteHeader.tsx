'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Crown, LogIn, LogOut, UserCheck } from 'lucide-react';
import { useAuth } from './AuthProvider';

const ADMIN_NAV_ITEMS = [
  { href: '/', label: 'Showroom & Quét' },
  { href: '/nha-may-mau', label: 'Nhà máy Mẫu' },
  { href: '/ao-ca', label: 'Kho Ao Cá' },
  { href: '/bao-cao', label: 'Kho Báo cáo' },
  { href: '/quan-tri', label: 'Command Center' },
  { href: '/giai-phap', label: 'Giải pháp 3 Tầng' },
  { href: '/bang-gia', label: 'Bảng giá SaaS' },
];

const PUBLIC_NAV_ITEMS = [
  { href: '/', label: 'Trang chủ' },
  { href: '/giai-phap', label: 'Giải pháp 3 Tầng' },
  { href: '/bang-gia', label: 'Bảng giá SaaS' },
];

export default function SiteHeader() {
  const pathname = usePathname();
  const { user, isAdmin, logout } = useAuth();
  const navItems = isAdmin ? ADMIN_NAV_ITEMS : PUBLIC_NAV_ITEMS;

  return (
    <header className="sg-neu-header sticky top-0 z-30">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-3">
        <Link href="/" className="group flex items-center gap-3">
          <div className="sg-neu-card-sm flex h-11 w-11 items-center justify-center rounded-2xl p-1 transition group-hover:scale-105">
            <Image
              src="/logo-sogia.png"
              alt="SO GIÁ"
              width={36}
              height={36}
              priority
              className="h-9 w-9 object-contain"
            />
          </div>
          <div className="flex flex-col leading-none">
            <span className="sg-gold-wordmark text-xl font-black tracking-wider">SO GIÁ</span>
            <span className="mt-0.5 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
              Experience &amp; WAF Edge
            </span>
          </div>
        </Link>

        <nav aria-label="Điều hướng chính" className="flex flex-wrap items-center gap-2">
          {navItems.map((item) => {
            const active =
              item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  active ? 'sg-neu-btn-gold' : 'sg-neu-btn-soft text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </Link>
            );
          })}

          {user ? (
            <div className="flex items-center gap-2 pl-1">
              <span className="sg-neu-pill inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-700">
                {isAdmin ? (
                  <Crown className="h-3.5 w-3.5 text-amber-600" />
                ) : (
                  <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
                )}
                <span>{user.role === 'SUPER_ADMIN' ? 'Root Admin' : isAdmin ? 'Admin' : user.fullName}</span>
              </span>
              <button
                type="button"
                onClick={logout}
                title="Đăng xuất"
                className="sg-neu-btn-soft inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold text-slate-600 hover:text-red-600"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Thoát</span>
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="sg-neu-btn-gold inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold transition"
            >
              <LogIn className="h-3.5 w-3.5" />
              Đăng nhập
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
