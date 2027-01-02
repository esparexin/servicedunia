import type { PublicAttributeFacet, PublicQuoteProductDto, PublicQuoteRecommendationItem, QuoteCategoryResponse, QuoteProductSort } from '@servicedunia/contracts';

export const QUOTE_CATALOGUE_PAGE_SIZE = 24;
export const SNAPSHOT_MAX_AGE_MS = 60_000;

export interface QuoteProductPageData {
  product: PublicQuoteProductDto | null;
  missing: boolean;
  recommendations: PublicQuoteRecommendationItem[];
  categoryPeers: PublicQuoteProductDto[];
}

export interface QuoteCategoryPageData {
  category: QuoteCategoryResponse | null;
  ancestors: QuoteCategoryResponse[];
  children: QuoteCategoryResponse[];
  products: PublicQuoteProductDto[];
  total: number;
  missing: boolean;
  error?: string | null;
}

export interface QuoteStorefrontInitialData {
  requestKey: string;
  categories: QuoteCategoryResponse[];
  brands: Array<{ id: string; name: string; slug: string }>;
  products: PublicQuoteProductDto[];
  facets: PublicAttributeFacet[];
  total: number;
  error?: string | null;
  metaError?: string | null;
}

export function buildQuoteQuery(params: Record<string, string | number | undefined>): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '') qs.set(k, String(v));
  }
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export function buildQuoteCatalogueRequestKey(params: {
  q?: string;
  category?: string;
  brand?: string;
  sort: QuoteProductSort;
  specs?: string;
  page: number;
}): string {
  return `${(params.q || '').trim()}|${params.category || ''}|${params.brand || ''}|${params.sort}|${params.specs || ''}|${params.page}`;
}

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
  savedAt: number;
}

const RETURN_STORAGE_KEY = 'sd_quote_return_target';

let cachedSnapshot: QuoteCatalogueSnapshot | null = null;
let searchOrigin: { url: string; scrollY: number } | null = null;
let mobileFiltersOpen = false;
const filterListeners = new Set<() => void>();

function writeStoredReturn(url: string, scrollY: number): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(RETURN_STORAGE_KEY, JSON.stringify({ url, scrollY, savedAt: Date.now() }));
  } catch { /* ignore storage quota/privacy mode failures */ }
}

function readStoredReturn(): { url: string; scrollY: number } | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(RETURN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { url?: unknown; scrollY?: unknown; savedAt?: unknown };
    if (typeof parsed.url !== 'string' || typeof parsed.savedAt !== 'number') return null;
    if (Date.now() - parsed.savedAt > SNAPSHOT_MAX_AGE_MS * 10) return null;
    return { url: parsed.url, scrollY: typeof parsed.scrollY === 'number' ? parsed.scrollY : 0 };
  } catch {
    return null;
  }
}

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

export function isQuoteSnapshotFresh(snapshot: QuoteCatalogueSnapshot | null, now = Date.now()): boolean {
  return Boolean(snapshot && typeof snapshot.savedAt === 'number' && now - snapshot.savedAt <= SNAPSHOT_MAX_AGE_MS);
}

export function readQuoteCatalogueSnapshot(): QuoteCatalogueSnapshot | null {
  if (!cachedSnapshot) return null;
  if (!isQuoteSnapshotFresh(cachedSnapshot) && cachedSnapshot.pendingRestoreScrollY === null) {
    cachedSnapshot = null;
    return null;
  }
  return cachedSnapshot;
}

export function saveQuoteCatalogueSnapshot(next: Omit<QuoteCatalogueSnapshot, 'pendingRestoreScrollY' | 'savedAt'> & { savedAt?: number }): void {
  cachedSnapshot = {
    ...next,
    savedAt: next.savedAt ?? Date.now(),
    pendingRestoreScrollY: cachedSnapshot?.pendingRestoreScrollY ?? null,
  };
  writeStoredReturn(cachedSnapshot.url, cachedSnapshot.scrollY);
}

export function clearQuoteCatalogueSnapshot(): void {
  cachedSnapshot = null;
}

export function updateQuoteCatalogueScroll(scrollY: number): void {
  if (cachedSnapshot) cachedSnapshot.scrollY = scrollY;
}

export function markQuoteRestoreScroll(): string {
  if (!cachedSnapshot) {
    const stored = readStoredReturn();
    if (!stored) return '/quote?view=all';
    if (typeof window !== 'undefined') {
      try {
        window.sessionStorage.setItem(RETURN_STORAGE_KEY, JSON.stringify({ ...stored, pendingRestore: true, savedAt: Date.now() }));
      } catch { /* ignore */ }
    }
    return stored.url || '/quote?view=all';
  }
  cachedSnapshot.pendingRestoreScrollY = cachedSnapshot.scrollY;
  writeStoredReturn(cachedSnapshot.url, cachedSnapshot.scrollY);
  return cachedSnapshot.url || '/quote?view=all';
}

export function consumePendingQuoteRestoreScroll(): number | null {
  if (cachedSnapshot && cachedSnapshot.pendingRestoreScrollY !== null) {
    const y = cachedSnapshot.pendingRestoreScrollY;
    cachedSnapshot.pendingRestoreScrollY = null;
    return y;
  }
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(RETURN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { pendingRestore?: boolean; scrollY?: number; url?: string; savedAt?: number };
    if (!parsed.pendingRestore || typeof parsed.scrollY !== 'number') return null;
    writeStoredReturn(parsed.url || '/quote?view=all', parsed.scrollY);
    return parsed.scrollY;
  } catch {
    return null;
  }
}
