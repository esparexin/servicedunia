import { getCategoryAncestorChain } from './quote-form-resolution.js';
import {
  QUICK_PRODUCT_PRESETS,
  type MatchedQuickPreset,
  type QuickProductPreset,
  type QuoteProductGroupId,
} from './quote-presets.js';
import type { QuoteCategoryResponse } from './schemas/quote-categories.js';

export function findQuickPresetCategoryId(
  p: QuickProductPreset,
  categories: readonly Pick<QuoteCategoryResponse, 'id' | 'slug'>[],
): string | null {
  for (const slug of p.categorySlugs) {
    const match = categories.find((c) => c.slug === slug);
    if (match) return match.id;
  }
  return null;
}

export function resolveMatchedQuickPresets(
  categories: readonly Pick<QuoteCategoryResponse, 'id' | 'slug'>[],
): MatchedQuickPreset[] {
  return QUICK_PRODUCT_PRESETS.map((p) => ({
    preset: p,
    categoryId: findQuickPresetCategoryId(p, categories),
  })).filter((entry): entry is MatchedQuickPreset => entry.categoryId !== null);
}

export function isQuickPresetActive(
  p: QuickProductPreset,
  categoryId: string,
  selectedCategoryIds: readonly string[],
  specifications: Record<string, unknown>,
): boolean {
  if (!selectedCategoryIds.includes(categoryId)) return false;
  return Object.entries(p.specDefaults).every(([k, v]) => {
    const cur = specifications[k];
    return Array.isArray(v) ? Array.isArray(cur) && v.every((x) => cur.includes(x)) : cur === v;
  });
}

export function inferProductGroupFromSelection(
  entries: readonly MatchedQuickPreset[],
  selectedCategoryIds: readonly string[],
  categories: readonly Pick<QuoteCategoryResponse, 'id' | 'parentId'>[],
  specifications: Record<string, unknown>,
): QuoteProductGroupId | null {
  if (selectedCategoryIds.length === 0) return null;
  const exact = entries.find((e) =>
    isQuickPresetActive(e.preset, e.categoryId, selectedCategoryIds, specifications),
  );
  if (exact) return exact.preset.group;
  const branchIds = new Set(
    selectedCategoryIds.flatMap((id) => getCategoryAncestorChain(id, categories).map((c) => c.id)),
  );
  const direct = entries.find(
    (e) => selectedCategoryIds.includes(e.categoryId) || branchIds.has(e.categoryId),
  );
  return direct ? direct.preset.group : null;
}

export function getRelatedCategoryIds(
  group: QuoteProductGroupId | null,
  categories: readonly Pick<QuoteCategoryResponse, 'id' | 'slug' | 'parentId'>[],
  selectedCategoryIds: readonly string[],
): Set<string> | null {
  if (!group) return null;
  const allowedSlugs = new Set(
    QUICK_PRODUCT_PRESETS.filter((p) => p.group === group).flatMap((p) => p.categorySlugs),
  );
  const ids = new Set<string>(selectedCategoryIds);
  for (const cat of categories) if (allowedSlugs.has(cat.slug)) ids.add(cat.id);
  let added = true;
  while (added) {
    added = false;
    for (const cat of categories) {
      if (cat.parentId && ids.has(cat.parentId) && !ids.has(cat.id)) {
        ids.add(cat.id);
        added = true;
      }
    }
  }
  return ids;
}
