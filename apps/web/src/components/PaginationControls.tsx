'use client';

import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { AllowedPageSize } from '../lib/api-client';

interface PaginationControlsProps {
  page: number;
  limit: AllowedPageSize;
  totalItems: number;
  totalPages: number;
  onPageChange: (nextPage: number) => void;
  onLimitChange: (nextLimit: AllowedPageSize) => void;
}

const PAGE_SIZE_OPTIONS: readonly AllowedPageSize[] = [5, 10, 20, 50];

export default function PaginationControls({
  page,
  limit,
  totalItems,
  totalPages,
  onPageChange,
  onLimitChange,
}: PaginationControlsProps) {
  return (
    <div className="sg-neu-card-sm mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl px-5 py-3 text-xs text-slate-600">
      <div className="flex items-center gap-3">
        <span className="font-semibold text-slate-700">
          Trang {page} / {Math.max(1, totalPages)} ({totalItems} mục)
        </span>
        <select
          value={limit}
          onChange={(e) => onLimitChange(Number(e.target.value) as AllowedPageSize)}
          aria-label="Số mục trên mỗi trang"
          className="sg-neu-inset cursor-pointer rounded-xl px-3 py-1.5 font-bold text-slate-800 focus:outline-none"
        >
          {PAGE_SIZE_OPTIONS.map((size) => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(Math.max(1, page - 1))}
          aria-label="Trang trước"
          className="sg-neu-btn-soft inline-flex h-8 w-8 items-center justify-center rounded-xl disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        {Array.from({ length: Math.min(5, Math.max(1, totalPages)) }, (_, idx) => {
          const half = 2;
          const start = Math.max(1, Math.min(page - half, Math.max(1, totalPages - 4)));
          const pageNum = start + idx;
          if (pageNum > totalPages) return null;
          const active = pageNum === page;
          return (
            <button
              key={pageNum}
              type="button"
              onClick={() => onPageChange(pageNum)}
              className={`inline-flex h-8 min-w-[2rem] items-center justify-center rounded-xl px-2 font-bold transition ${
                active ? 'sg-neu-btn-gold' : 'sg-neu-btn-soft text-slate-700'
              }`}
            >
              {pageNum}
            </button>
          );
        })}

        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          aria-label="Trang sau"
          className="sg-neu-btn-soft inline-flex h-8 w-8 items-center justify-center rounded-xl disabled:opacity-40"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
