'use client';

import { FormInput, FormTextarea } from '@/components/ui/FormField';

interface AdminQuoteCategorySeoFieldsProps {
  metaTitle: string;
  metaDescription: string;
  onMetaTitleChange: (value: string) => void;
  onMetaDescriptionChange: (value: string) => void;
}

/** Optional SEO override fields displayed inside a collapsible details block in the category form. */
export function AdminQuoteCategorySeoFields({
  metaTitle,
  metaDescription,
  onMetaTitleChange,
  onMetaDescriptionChange,
}: AdminQuoteCategorySeoFieldsProps) {
  return (
    <details className="rounded-lg border border-[var(--brand-border)] px-3 py-2 text-xs">
      <summary className="cursor-pointer font-semibold text-[var(--brand-text)] select-none">
        SEO Metadata Overrides (Optional)
      </summary>
      <div className="mt-2.5 grid grid-cols-1 gap-2.5">
        <FormInput
          label="SEO Meta Title (max 70 chars)"
          maxLength={70}
          value={metaTitle}
          onChange={(e) => onMetaTitleChange(e.target.value)}
          placeholder="Auto-generated from category name if blank"
        />
        <FormTextarea
          label="SEO Meta Description (max 160 chars)"
          rows={2}
          maxLength={160}
          value={metaDescription}
          onChange={(e) => onMetaDescriptionChange(e.target.value)}
          placeholder="Auto-generated from category description if blank"
        />
      </div>
    </details>
  );
}
