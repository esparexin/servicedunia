import type { TemplateFieldSection } from './quote-enums.js';
import type {
  ResolvedProductFieldDto,
  TemplateFieldDto,
} from './schemas/quote-form-templates.js';
import type { CategoryAttributeDto } from './schemas/quote-master-data.js';
import { hasSpecValue } from './quote-form-validation.js';

export interface CategoryHierarchyNode {
  id: string;
  parentId: string | null;
}

/** Returns [rootAncestor, ..., parent, category] safely without looping on cycles. */
export function getCategoryAncestorChain<T extends CategoryHierarchyNode>(
  categoryId: string,
  categories: readonly T[],
): T[] {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const chain: T[] = [];
  const visited = new Set<string>();
  let curr = byId.get(categoryId);
  while (curr && !visited.has(curr.id)) {
    visited.add(curr.id);
    chain.unshift(curr);
    curr = curr.parentId ? byId.get(curr.parentId) : undefined;
  }
  return chain;
}

export function collectCategoryBranchIds<T extends CategoryHierarchyNode>(
  selectedCategoryIds: readonly string[],
  categories: readonly T[],
): string[] {
  const ids = new Set<string>();
  for (const id of selectedCategoryIds) {
    const chain = getCategoryAncestorChain(id, categories);
    if (chain.length === 0) ids.add(id);
    else for (const cat of chain) ids.add(cat.id);
  }
  return Array.from(ids);
}

/** Collects a category ID and all descendant category IDs safely without cycling. */
export function collectDescendantCategoryIds<T extends CategoryHierarchyNode>(
  rootId: string,
  categories: readonly T[],
): string[] {
  const childrenByParent = new Map<string, string[]>();
  for (const node of categories) {
    if (!node.parentId) continue;
    const list = childrenByParent.get(node.parentId) ?? [];
    list.push(node.id);
    childrenByParent.set(node.parentId, list);
  }
  const visited = new Set<string>([rootId]);
  const queue = [rootId];
  while (queue.length > 0) {
    const curr = queue.shift();
    if (!curr) continue;
    for (const childId of childrenByParent.get(curr) ?? []) {
      if (!visited.has(childId)) {
        visited.add(childId);
        queue.push(childId);
      }
    }
  }
  return Array.from(visited);
}

/** Filters categories to those whose entire ancestor chain exists in the provided published set. */
export function filterReachablePublishedCategories<T extends CategoryHierarchyNode>(
  publishedCategories: readonly T[],
): T[] {
  const byId = new Map(publishedCategories.map((c) => [c.id, c]));
  const reachable = new Set<string>();
  const isReachable = (id: string, seen = new Set<string>()): boolean => {
    if (reachable.has(id)) return true;
    if (seen.has(id)) return false;
    const node = byId.get(id);
    if (!node) return false;
    if (!node.parentId) {
      reachable.add(id);
      return true;
    }
    seen.add(id);
    if (isReachable(node.parentId, seen)) {
      reachable.add(id);
      return true;
    }
    return false;
  };
  return publishedCategories.filter((c) => isReachable(c.id));
}

function buildAttributeConstraintMetadata(attr: TemplateFieldDto['attribute']) {
  return {
    minValue: attr.minValue ?? null,
    maxValue: attr.maxValue ?? null,
    stepValue: attr.stepValue ?? null,
    validationRegex: attr.validationRegex ?? null,
    displayGroup: attr.displayGroup ?? null,
    isSearchable: attr.isSearchable ?? true,
    isFilterable: attr.isFilterable ?? true,
    isDisplayable: attr.isDisplayable ?? true,
    schemaVersion: attr.schemaVersion ?? 1,
  };
}

export function toResolvedFieldFromTemplate(
  field: TemplateFieldDto,
  unitSymbols: ReadonlyMap<string, string>,
  categoryId: string | null,
): ResolvedProductFieldDto {
  const attr = field.attribute;
  const effectiveUnitId = field.unitIdOverride ?? attr.unitId ?? null;

  return {
    attributeId: attr.id,
    slug: attr.slug,
    name: field.labelOverride ?? attr.name,
    valueType: attr.valueType,
    unitId: effectiveUnitId,
    unitSymbol: effectiveUnitId ? (unitSymbols.get(effectiveUnitId) ?? null) : null,
    options: field.optionsOverride ?? attr.options,
    conditionalRule: field.conditionalRuleOverride ?? attr.conditionalRule ?? null,
    isRequired: field.isRequired,
    section: field.section,
    sortOrder: field.sortOrder,
    defaultValue: field.defaultValue ?? null,
    isVariantOption: field.isVariantOption,
    source: 'template',
    sourceTemplateId: field.templateId,
    sourceCategoryId: categoryId,
    ...buildAttributeConstraintMetadata(attr),
  };
}

export interface CategoryResolutionNode extends CategoryHierarchyNode {
  inheritParentAttributes?: boolean;
  specDefaults?: Record<string, unknown> | null;
}

/** Cuts an ancestor chain at the deepest category that explicitly stops parent inheritance. */
export function sliceEffectiveCategoryChain<T extends CategoryResolutionNode>(
  chain: readonly T[],
): T[] {
  for (let i = chain.length - 1; i >= 0; i -= 1) {
    if (chain[i]?.inheritParentAttributes === false) return chain.slice(i);
  }
  return [...chain];
}

/** Resolves unambiguous default specifications from ordered selected category chains. */
export function resolveCategorySpecDefaults(
  selectedChains: readonly (readonly CategoryResolutionNode[])[],
): { resolvedSpecDefaults: Record<string, unknown>; autoDeterminedSlugs: string[] } {
  const candidates = new Map<string, string[]>();
  const resolvedValues = new Map<string, unknown>();
  for (const chain of selectedChains) {
    const branchDefaults: Record<string, unknown> = {};
    for (const node of sliceEffectiveCategoryChain(chain)) {
      if (!node.specDefaults) continue;
      for (const [k, v] of Object.entries(node.specDefaults)) {
        if (hasSpecValue(v)) branchDefaults[k] = v;
      }
    }
    for (const [slug, val] of Object.entries(branchDefaults)) {
      const serialized = JSON.stringify(val);
      const list = candidates.get(slug) ?? [];
      list.push(serialized);
      candidates.set(slug, list);
      if (!resolvedValues.has(slug)) resolvedValues.set(slug, val);
    }
  }
  const resolvedSpecDefaults: Record<string, unknown> = {};
  const autoDeterminedSlugs: string[] = [];
  for (const [slug, serializedList] of candidates.entries()) {
    if (serializedList.every((v) => v === serializedList[0])) {
      resolvedSpecDefaults[slug] = resolvedValues.get(slug);
      autoDeterminedSlugs.push(slug);
    }
  }
  return { resolvedSpecDefaults, autoDeterminedSlugs: autoDeterminedSlugs.sort() };
}

export function toResolvedFieldFromCategoryAttribute(
  entry: CategoryAttributeDto,
  unitSymbols: ReadonlyMap<string, string>,
  categoryId: string,
  section: TemplateFieldSection = entry.section ?? 'essential',
): ResolvedProductFieldDto {
  const attr = entry.attribute;
  const unitId = attr.unitId ?? null;
  return {
    attributeId: attr.id,
    slug: attr.slug,
    name: attr.name,
    valueType: attr.valueType,
    unitId,
    unitSymbol: unitId ? (unitSymbols.get(unitId) ?? null) : null,
    options: attr.options,
    conditionalRule: attr.conditionalRule ?? null,
    isRequired: entry.isRequired,
    section,
    sortOrder: entry.sortOrder,
    defaultValue: null,
    isVariantOption: false,
    source: 'category',
    sourceTemplateId: null,
    sourceCategoryId: categoryId,
    ...buildAttributeConstraintMetadata(attr),
  };
}

export function mergeResolvedFieldLists(
  lists: readonly (readonly ResolvedProductFieldDto[])[],
): ResolvedProductFieldDto[] {
  const map = new Map<string, ResolvedProductFieldDto>();
  for (const list of lists) {
    for (const item of list) {
      const existing = map.get(item.attributeId);
      if (!existing) {
        map.set(item.attributeId, { ...item });
      } else {
        existing.isRequired = existing.isRequired || item.isRequired;
        existing.sortOrder = Math.min(existing.sortOrder, item.sortOrder);
        if (existing.section === 'additional' && item.section === 'essential') {
          existing.section = 'essential';
        }
        if (!existing.isVariantOption && item.isVariantOption) {
          existing.isVariantOption = true;
        }
        if (!hasSpecValue(existing.defaultValue) && hasSpecValue(item.defaultValue)) {
          existing.defaultValue = item.defaultValue;
        }
      }
    }
  }
  return Array.from(map.values()).sort(
    (a, b) =>
      (a.section === b.section ? 0 : a.section === 'essential' ? -1 : 1) ||
      a.sortOrder - b.sortOrder ||
      a.name.localeCompare(b.name),
  );
}
