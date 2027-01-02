'use client';

import type { DeviceBrandDto, QuoteCategoryResponse } from '@servicedunia/contracts';
import { buildHierarchicalCategoryOptions } from '@/lib/quote-category-tree';
import { FormSelect } from '@/components/ui/FormField';

interface AdminQuoteProductFiltersProps {
  categories: QuoteCategoryResponse[];
  brands: DeviceBrandDto[];
  categoryId: string;
  brandId: string;
  onCategoryChange: (value: string) => void;
  onBrandChange: (value: string) => void;
}

/** Category and brand dropdown filters paired with AdminQuoteProductsPanel search bar. */
export function AdminQuoteProductFilters({
  categories,
  brands,
  categoryId,
  brandId,
  onCategoryChange,
  onBrandChange,
}: AdminQuoteProductFiltersProps) {
  const catOptions = buildHierarchicalCategoryOptions(categories);
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
      <FormSelect label="Filter by Category" value={categoryId} onChange={(e) => onCategoryChange(e.target.value)}>
        <option value="">All Categories</option>
        {catOptions.map((c) => (
          <option key={c.id} value={c.id}>{c.label}</option>
        ))}
      </FormSelect>
      <FormSelect label="Filter by Brand" value={brandId} onChange={(e) => onBrandChange(e.target.value)}>
        <option value="">All Brands</option>
        {brands.map((b) => (
          <option key={b._id} value={b._id}>{b.name}</option>
        ))}
      </FormSelect>
    </div>
  );
}
