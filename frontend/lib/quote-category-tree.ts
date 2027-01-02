import { CONTENT_STATUS, type QuoteCategoryResponse } from '@servicedunia/contracts';

export interface CategoryTreeNode {
  category: QuoteCategoryResponse;
  depth: number;
  childCount: number;
  parentStatus?: string;
  unpublishedParentWarning: boolean;
  pathLabel: string;
}

/** Collects self and all descendant IDs to prevent circular parent assignment in forms. */
export function getDescendantIdSet(
  rootId: string,
  categories: readonly QuoteCategoryResponse[],
): Set<string> {
  const blocked = new Set<string>([rootId]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const c of categories) {
      if (c.parentId && blocked.has(c.parentId) && !blocked.has(c.id)) {
        blocked.add(c.id);
        changed = true;
      }
    }
  }
  return blocked;
}

/** Builds a visible flattened category tree honoring expanded parents and search filters. */
export function buildCategoryTreeNodes(
  categories: readonly QuoteCategoryResponse[],
  expandedIds: ReadonlySet<string>,
  searchQuery = '',
): CategoryTreeNode[] {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const childrenMap = new Map<string, QuoteCategoryResponse[]>();
  const roots: QuoteCategoryResponse[] = [];
  const byOrder = (a: QuoteCategoryResponse, b: QuoteCategoryResponse) =>
    (a.displayOrder ?? 0) - (b.displayOrder ?? 0) || a.name.localeCompare(b.name);

  for (const c of categories) {
    if (c.parentId && byId.has(c.parentId)) {
      const list = childrenMap.get(c.parentId) || [];
      list.push(c);
      childrenMap.set(c.parentId, list);
    } else {
      roots.push(c);
    }
  }
  roots.sort(byOrder);
  for (const list of childrenMap.values()) list.sort(byOrder);

  const q = searchQuery.trim().toLowerCase();
  const visibleIds = new Set<string>();
  if (q) {
    for (const c of categories) {
      if (c.name.toLowerCase().includes(q) || c.slug.toLowerCase().includes(q)) {
        let cur: QuoteCategoryResponse | undefined = c;
        while (cur) {
          visibleIds.add(cur.id);
          cur = cur.parentId ? byId.get(cur.parentId) : undefined;
        }
      }
    }
  }

  const out: CategoryTreeNode[] = [];
  const visit = (cat: QuoteCategoryResponse, depth: number, ancestorNames: string[]) => {
    if (q && !visibleIds.has(cat.id)) return;
    const children = childrenMap.get(cat.id) || [];
    const parent = cat.parentId ? byId.get(cat.parentId) : undefined;
    const nextPath = [...ancestorNames, cat.name];
    out.push({
      category: cat,
      depth,
      childCount: children.length,
      parentStatus: parent?.status,
      unpublishedParentWarning: Boolean(
        cat.status === CONTENT_STATUS.PUBLISHED && parent && parent.status !== CONTENT_STATUS.PUBLISHED,
      ),
      pathLabel: nextPath.join(' / '),
    });
    if (q || expandedIds.has(cat.id)) {
      for (const child of children) visit(child, depth + 1, nextPath);
    }
  };

  for (const root of roots) visit(root, 0, []);
  return out;
}

/** Builds indented dropdown labels for selecting hierarchical parent categories. */
export function buildHierarchicalCategoryOptions(
  categories: readonly QuoteCategoryResponse[],
  excludeIds?: ReadonlySet<string>,
): Array<{ id: string; label: string }> {
  const expandedAll = new Set(categories.map((c) => c.id));
  return buildCategoryTreeNodes(categories, expandedAll)
    .filter((n) => !excludeIds?.has(n.category.id))
    .map((n) => ({
      id: n.category.id,
      label: `${'— '.repeat(n.depth)}${n.category.name}${n.category.status !== CONTENT_STATUS.PUBLISHED ? ` (${n.category.status})` : ''}`,
    }));
}
