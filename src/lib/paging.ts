export const PAGE_SIZE = 25;
export type Paging = { page: number; size: number };

/** Reads `?page=` defensively: anything that isn't a positive integer is page 1. */
export const pageParam = (v: string | string[] | undefined): number => {
  const n = typeof v === "string" ? Number.parseInt(v, 10) : 1;
  return Number.isFinite(n) && n >= 1 && n <= 100000 ? n : 1;
};
export const pageCount = (total: number, size = PAGE_SIZE) => Math.max(1, Math.ceil(total / size));
