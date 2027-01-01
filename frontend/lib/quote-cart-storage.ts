import { QUOTE_STORAGE_KEYS } from '@servicedunia/contracts';

export interface QuoteBasketItem {
  id: string;
  itemType: 'catalogue' | 'unlisted';
  productId?: string;
  variantId?: string | null;
  productName: string;
  productSlug: string;
  variantModel?: string | null;
  sku?: string | null;
  unit: string;
  imageUrl?: string | null;
  requestedSpecs?: string | null;
  quantity: number;
}

export const BASKET_CHANGE_EVENT = 'sd-quote-basket-change';
export const EMPTY_BASKET_ITEMS: QuoteBasketItem[] = [];
const COOKIE_MAX_AGE_SECONDS = QUOTE_STORAGE_KEYS.GUEST_SESSION_TTL_DAYS * 24 * 60 * 60;
const COOKIE_MAX_BYTES = 3600;

let cachedRawKey = '';
let cachedItems: QuoteBasketItem[] = EMPTY_BASKET_ITEMS;

function readBasketCookieRaw(): string | null {
  if (typeof document === 'undefined') return null;
  const prefix = `${QUOTE_STORAGE_KEYS.CART_COOKIE_NAME}=`;
  const entry = document.cookie.split(';').map((s) => s.trim()).find((s) => s.startsWith(prefix));
  return entry ? entry.slice(prefix.length) : null;
}

export function syncBasketCookie(items: QuoteBasketItem[]) {
  if (typeof document === 'undefined') return;
  const secure = typeof window !== 'undefined' && window.location.protocol === 'https:' ? '; Secure' : '';
  if (items.length === 0) {
    document.cookie = `${QUOTE_STORAGE_KEYS.CART_COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax${secure}`;
    return;
  }
  const compact = items.map((i) => ({ ...i, requestedSpecs: undefined }));
  const encoded = encodeURIComponent(JSON.stringify(compact));
  if (encoded.length <= COOKIE_MAX_BYTES) {
    document.cookie = `${QUOTE_STORAGE_KEYS.CART_COOKIE_NAME}=${encoded}; path=/; max-age=${COOKIE_MAX_AGE_SECONDS}; SameSite=Lax${secure}`;
  }
}

/** Reads persisted quote cart with referential stability for useSyncExternalStore. */
export function readStoredBasket(): QuoteBasketItem[] {
  if (typeof window === 'undefined') return EMPTY_BASKET_ITEMS;
  const lsRaw =
    window.localStorage.getItem(QUOTE_STORAGE_KEYS.BASKET_STORAGE_KEY) ??
    window.localStorage.getItem(QUOTE_STORAGE_KEYS.LEGACY_BASKET_STORAGE_KEY);
  const ckRaw = readBasketCookieRaw();
  const key = `${lsRaw ?? ''}|${ckRaw ?? ''}`;
  if (key === cachedRawKey) return cachedItems;

  let parsedItems: QuoteBasketItem[] = EMPTY_BASKET_ITEMS;
  if (lsRaw) {
    try {
      const parsed = JSON.parse(lsRaw);
      if (Array.isArray(parsed) && parsed.length > 0) parsedItems = parsed as QuoteBasketItem[];
    } catch {
      // Fall back to cookie snapshot
    }
  } else if (ckRaw) {
    try {
      const parsed = JSON.parse(decodeURIComponent(ckRaw));
      if (Array.isArray(parsed) && parsed.length > 0) parsedItems = parsed as QuoteBasketItem[];
    } catch {
      // Ignore invalid cookie payload
    }
  }
  cachedRawKey = key;
  cachedItems = parsedItems;
  return parsedItems;
}

/** Persists quote cart across localStorage and cookie, notifying all mounted subscribers. */
export function writeStoredBasket(items: QuoteBasketItem[]) {
  if (typeof window === 'undefined') return;
  const serialized = JSON.stringify(items);
  window.localStorage.setItem(QUOTE_STORAGE_KEYS.BASKET_STORAGE_KEY, serialized);
  syncBasketCookie(items);
  cachedItems = items.length > 0 ? items : EMPTY_BASKET_ITEMS;
  cachedRawKey = `${serialized}|${readBasketCookieRaw() ?? ''}`;
  window.dispatchEvent(new Event(BASKET_CHANGE_EVENT));
}
