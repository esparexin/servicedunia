import type { PublicAttributeFacet, PublicQuoteProductDto, QuoteCategoryResponse } from '@servicedunia/contracts';

export interface QuoteCatalogueSnapshot {
  url: string;
  requestKey: string;
  categories: QuoteCategoryResponse[];
  brands: Array<{ id: string; name: string; slug: string }>;
  products: PublicQuoteProductDto[];
  facets: PublicAttributeFacet[];
  total: number;
  scrollY: number;
  pendingRestoreScrollY: number | null;
}

let cachedSnapshot: QuoteCatalogueSnapshot | null = null;
let searchOrigin: { url: string; scrollY: number } | null = null;
let mobileFiltersOpen = false;
const filterListeners = new Set<() => void>();

export function subscribeMobileFiltersOpen(listener: () => void): () => void {
  filterListeners.add(listener);
  return () => { filterListeners.delete(listener); };
}

export function getMobileFiltersOpen(): boolean {
  return mobileFiltersOpen;
}

export function setMobileFiltersOpen(next: boolean): void {
  if (mobileFiltersOpen === next) return;
  mobileFiltersOpen = next;
  for (const listener of filterListeners) listener();
}

export function saveSearchReturnTarget(url: string, scrollY: number): void {
  searchOrigin = { url, scrollY };
}

export function consumeSearchReturnTarget(): string {
  const origin = searchOrigin;
  searchOrigin = null;
  if (!origin) return '/quote';
  if (cachedSnapshot) cachedSnapshot.pendingRestoreScrollY = origin.scrollY;
  return origin.url || '/quote';
}

export function readQuoteCatalogueSnapshot(): QuoteCatalogueSnapshot | null {
  return cachedSnapshot;
}

export function saveQuoteCatalogueSnapshot(next: Omit<QuoteCatalogueSnapshot, 'pendingRestoreScrollY'>): void {
  cachedSnapshot = {
    ...next,
    pendingRestoreScrollY: cachedSnapshot?.pendingRestoreScrollY ?? null,
  };
}

export function updateQuoteCatalogueScroll(scrollY: number): void {
  if (cachedSnapshot) cachedSnapshot.scrollY = scrollY;
}

export function markQuoteRestoreScroll(): string {
  if (!cachedSnapshot) return '/quote?view=all';
  cachedSnapshot.pendingRestoreScrollY = cachedSnapshot.scrollY;
  return cachedSnapshot.url || '/quote?view=all';
}

export function consumePendingQuoteRestoreScroll(): number | null {
  if (!cachedSnapshot || cachedSnapshot.pendingRestoreScrollY === null) return null;
  const y = cachedSnapshot.pendingRestoreScrollY;
  cachedSnapshot.pendingRestoreScrollY = null;
  return y;
}
