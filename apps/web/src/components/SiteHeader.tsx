'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ShieldCheck } from 'lucide-react';

const NAV_ITEMS = [
  { href: '/', label: 'Quét Miễn phí' },
  { href: '/ao-ca', label: 'Kho Ao Cá' },
  { href: '/bao-cao', label: 'Kho Báo cáo' },
  { href: '/giai-phap', label: 'Giải pháp 3 Tầng' },
  { href: '/bang-gia', label: 'Bảng giá SaaS' },
  { href: '/quan-tri', label: 'Command Center' },
];

export default function SiteHeader() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800 bg-[#0A1628]/95 text-white backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-3.5">
        <Link href="/" className="flex items-center gap-2.5 font-bold tracking-tight">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#10B981] text-[#0A1628]">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <span>
            SG-Shield <span className="text-xs font-medium text-[#10B981]">Experience Edge</span>
          </span>
        </Link>

        <nav aria-label="Điều hướng chính" className="flex flex-wrap items-center gap-1 sm:gap-2">
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === '/' ? pathname === '/' : pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${
                  active
                    ? 'bg-[#10B981]/15 text-[#10B981]'
                    : 'text-slate-300 hover:bg-[#112240] hover:text-white'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
