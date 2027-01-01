'use client';

import { useCallback, useEffect, useState } from 'react';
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

const BASKET_EVENT = 'sd-quote-basket-change';

function readStoredBasket(): QuoteBasketItem[] {
  if (typeof window === 'undefined') return [];
  const primary = window.localStorage.getItem(QUOTE_STORAGE_KEYS.BASKET_STORAGE_KEY);
  const raw = primary ?? window.localStorage.getItem(QUOTE_STORAGE_KEYS.LEGACY_BASKET_STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as QuoteBasketItem[]) : [];
  } catch {
    return [];
  }
}

function writeStoredBasket(items: QuoteBasketItem[]) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(QUOTE_STORAGE_KEYS.BASKET_STORAGE_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event(BASKET_EVENT));
}

export function useQuoteBasket() {
  const [items, setItems] = useState<QuoteBasketItem[]>([]);

  useEffect(() => {
    const sync = () => setItems(readStoredBasket());
    sync();
    window.addEventListener(BASKET_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(BASKET_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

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

  const removeItem = useCallback((id: string) => {
    writeStoredBasket(readStoredBasket().filter((item) => item.id !== id));
  }, []);

  const clearBasket = useCallback(() => {
    writeStoredBasket([]);
  }, []);

  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);

  return {
    items,
    totalQuantity,
    addCatalogueItem,
    addUnlistedItem,
    updateQuantity,
    setCatalogueItemQuantity,
    removeItem,
    clearBasket,
  };
}
