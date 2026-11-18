export const ALLOWED_PAGE_SIZES = [5, 10, 20, 50] as const;
export type AllowedPageSize = (typeof ALLOWED_PAGE_SIZES)[number];

export interface PaginationParams {
  page: number;
  limit: AllowedPageSize;
  skip: number;
}

export interface PaginationMeta {
  page: number;
  limit: AllowedPageSize;
  totalItems: number;
  totalPages: number;
}

export function parsePagination(
  rawPage?: string | number,
  rawLimit?: string | number,
  defaultLimit: AllowedPageSize = 10
): PaginationParams {
  const parsedPage = Number(rawPage);
  const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? Math.floor(parsedPage) : 1;

  const parsedLimit = Number(rawLimit);
  const limit = (ALLOWED_PAGE_SIZES as readonly number[]).includes(parsedLimit)
    ? (parsedLimit as AllowedPageSize)
    : defaultLimit;

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
}

export function buildPaginationMeta(
  page: number,
  limit: AllowedPageSize,
  totalItems: number
): PaginationMeta {
  const totalPages = Math.max(1, Math.ceil(totalItems / limit));
  return {
    page: Math.min(page, totalPages),
    limit,
    totalItems,
    totalPages,
  };
}
