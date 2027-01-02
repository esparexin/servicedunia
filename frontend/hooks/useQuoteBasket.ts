'use client';

import { useCallback, useEffect, useSyncExternalStore } from 'react';
import type { PublicQuoteProductDto } from '@servicedunia/contracts';
import {
  BASKET_CHANGE_EVENT,
  EMPTY_BASKET_ITEMS,
  readStoredBasket,
  syncBasketCookie,
  writeStoredBasket,
  type QuoteBasketItem,
} from '@/lib/quote-cart-storage';

export type { QuoteBasketItem };

const basketListeners = new Set<() => void>();
let basketWindowBound = false;

const notifyBasketListeners = () => {
  for (const listener of basketListeners) listener();
};

const subscribeBasket = (onStoreChange: () => void) => {
  basketListeners.add(onStoreChange);
  if (!basketWindowBound && typeof window !== 'undefined') {
    window.addEventListener(BASKET_CHANGE_EVENT, notifyBasketListeners);
    window.addEventListener('storage', notifyBasketListeners);
    basketWindowBound = true;
  }
  return () => {
    basketListeners.delete(onStoreChange);
    if (basketListeners.size === 0 && basketWindowBound && typeof window !== 'undefined') {
      window.removeEventListener(BASKET_CHANGE_EVENT, notifyBasketListeners);
      window.removeEventListener('storage', notifyBasketListeners);
      basketWindowBound = false;
    }
  };
};

const subscribeHydration = () => () => {};
const getServerBasket = () => EMPTY_BASKET_ITEMS;

/** Centralized cart state shared across regular ServiceDunia pages and the Quote storefront. */
export function useQuoteBasket() {
  const items = useSyncExternalStore(subscribeBasket, readStoredBasket, getServerBasket);
  const isMounted = useSyncExternalStore(subscribeHydration, () => true, () => false);

  useEffect(() => {
    if (items.length > 0) syncBasketCookie(items);
  }, [items]);

  const addCatalogueItem = useCallback((entry: Omit<QuoteBasketItem, 'id' | 'itemType'>) => {
    const current = readStoredBasket();
    const matchKey = `${entry.productId}:${entry.variantId || ''}`;
    const existingIdx = current.findIndex(
      (i) => i.itemType === 'catalogue' && `${i.productId}:${i.variantId || ''}` === matchKey,
    );
    if (existingIdx >= 0) {
      const next = [...current];
      next[existingIdx] = {
        ...next[existingIdx],
        quantity: Math.min(999, next[existingIdx].quantity + Math.max(1, entry.quantity)),
      };
      writeStoredBasket(next);
      return;
    }
    writeStoredBasket([
      ...current,
      { ...entry, id: `cat-${matchKey}-${Date.now().toString(36)}`, itemType: 'catalogue' },
    ]);
  }, []);

  const addUnlistedItem = useCallback(
    (entry: { productName: string; variantModel?: string | null; unit: string; requestedSpecs?: string | null; quantity: number }) => {
      const current = readStoredBasket();
      writeStoredBasket([
        ...current,
        {
          id: `unl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          itemType: 'unlisted',
          productName: entry.productName.trim(),
          productSlug: 'unlisted',
          variantModel: entry.variantModel?.trim() || null,
          unit: entry.unit.trim() || 'piece',
          requestedSpecs: entry.requestedSpecs?.trim() || null,
          quantity: Math.max(1, entry.quantity),
        },
      ]);
    },
    [],
  );

  const updateQuantity = useCallback((id: string, quantity: number) => {
    const nextQty = Math.round(quantity) || 0;
    if (nextQty <= 0) {
      writeStoredBasket(readStoredBasket().filter((item) => item.id !== id));
      return;
    }
    const clamped = Math.min(999, nextQty);
    writeStoredBasket(readStoredBasket().map((item) => (item.id === id ? { ...item, quantity: clamped } : item)));
  }, []);

  const setCatalogueItemQuantity = useCallback((productId: string, variantId: string | null, quantity: number) => {
    const matchKey = `${productId}:${variantId || ''}`;
    const current = readStoredBasket();
    if (quantity <= 0) {
      writeStoredBasket(current.filter((i) => !(i.itemType === 'catalogue' && `${i.productId}:${i.variantId || ''}` === matchKey)));
      return;
    }
    const clamped = Math.min(999, Math.round(quantity) || 1);
    writeStoredBasket(
      current.map((i) => (i.itemType === 'catalogue' && `${i.productId}:${i.variantId || ''}` === matchKey ? { ...i, quantity: clamped } : i)),
    );
  }, []);

  const removeItem = useCallback((id: string) => writeStoredBasket(readStoredBasket().filter((item) => item.id !== id)), []);
  const clearBasket = useCallback(() => writeStoredBasket([]), []);
  const addProduct = useCallback(
    (product: PublicQuoteProductDto, variantId: string | null, quantity = 1) => {
      const variant = variantId ? product.variants.find((v) => v.id === variantId) || null : null;
      const primaryImage = product.images.find((img) => img.isPrimary) || product.images[0] || null;
      addCatalogueItem({
        productId: product.id,
        variantId: variant?.id || null,
        productName: product.name,
        productSlug: product.slug,
        variantModel: variant?.model || product.model || null,
        sku: variant?.sku || null,
        unit: product.unit || 'piece',
        imageUrl: primaryImage?.url || null,
        quantity,
      });
    },
    [addCatalogueItem],
  );
  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);

  return {
    items,
    totalQuantity,
    isMounted,
    addCatalogueItem,
    addProduct,
    addUnlistedItem,
    updateQuantity,
    setCatalogueItemQuantity,
    removeItem,
    clearBasket,
  };
}
