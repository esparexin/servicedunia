'use client';

import { useState, type FormEvent } from 'react';
import {
  CONTENT_STATUS,
  MEDIA_TARGETS,
  quoteSlugify,
  type CategoryAttributeDto,
  type GalleryImageDto,
  type MasterAttributeDto,
  type QuoteCategoryResponse,
} from '@servicedunia/contracts';
import { buildHierarchicalCategoryOptions, getDescendantIdSet } from '@/lib/quote-category-tree';
import { Button } from '@/components/ui/Button';
import { FormInput, FormSelect, FormTextarea } from '@/components/ui/FormField';
import { GalleryManagerField } from '@/components/ui/GalleryManagerField';
import { AdminCategoryAttributePicker, type CategoryAttrDraft } from './AdminCategoryAttributePicker';
import { AdminQuoteCategorySeoFields } from './AdminQuoteCategorySeoFields';

export interface CategoryFormPayload {
  name: string;
  slug: string;
  parentId: string | null;
  displayOrder: number;
  inheritParentAttributes: boolean;
  description: string | null;
  imageUrl: string | null;
  imageAlt: string | null;
  seo?: { metaTitle?: string; metaDescription?: string };
  attributes: CategoryAttrDraft[];
}

interface AdminQuoteCategoryFormProps {
  token: string;
  editing: QuoteCategoryResponse | null;
  initialParentId: string;
  initialAttributes: CategoryAttributeDto[];
  categories: QuoteCategoryResponse[];
  attributes: MasterAttributeDto[];
  busy: boolean;
  onSave: (payload: CategoryFormPayload) => Promise<void>;
  onCancel: () => void;
  onError: (msg: string) => void;
}

export function AdminQuoteCategoryForm({
  token, editing, initialParentId, initialAttributes, categories, attributes, busy, onSave, onCancel, onError,
}: AdminQuoteCategoryFormProps) {
  const [name, setName] = useState(editing?.name || '');
  const [slug, setSlug] = useState(editing?.slug || '');
  const [parentId, setParentId] = useState(editing ? editing.parentId || '' : initialParentId);
  const [displayOrder, setDisplayOrder] = useState(String(editing?.displayOrder ?? 0));
  const [inheritParentAttributes, setInheritParentAttributes] = useState(editing?.inheritParentAttributes !== false);
  const [description, setDescription] = useState(editing?.description || '');
  const [metaTitle, setMetaTitle] = useState(editing?.seo?.metaTitle || '');
  const [metaDescription, setMetaDescription] = useState(editing?.seo?.metaDescription || '');
  const [gallery, setGallery] = useState<GalleryImageDto[]>(() =>
    editing?.imageUrl ? [{ secure_url: editing.imageUrl, alt: editing.imageAlt || editing.name, order: 0 }] : [],
  );
  const [catAttrs, setCatAttrs] = useState<CategoryAttrDraft[]>(() =>
    initialAttributes.map((a) => ({ attributeId: a.attributeId, isRequired: a.isRequired, section: a.section || 'essential' })),
  );

  const blocked = editing ? getDescendantIdSet(editing.id, categories) : undefined;
  const parentOptions = buildHierarchicalCategoryOptions(categories, blocked);
  const slugLocked = Boolean(editing && editing.status !== CONTENT_STATUS.DRAFT);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const cleanTitle = metaTitle.trim();
    const cleanDesc = metaDescription.trim();
    await onSave({
      name: name.trim(),
      slug: slug.trim() || quoteSlugify(name),
      parentId: parentId || null,
      displayOrder: Math.max(0, Math.round(Number(displayOrder || '0'))),
      inheritParentAttributes,
      description: description.trim() || null,
      imageUrl: gallery[0]?.secure_url || null,
      imageAlt: gallery[0]?.alt?.trim() || null,
      ...((cleanTitle || cleanDesc) ? { seo: { ...(cleanTitle ? { metaTitle: cleanTitle } : {}), ...(cleanDesc ? { metaDescription: cleanDesc } : {}) } } : {}),
      attributes: catAttrs,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white border border-[var(--brand-border)] rounded-xl p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-[var(--brand-text)]">
          {editing ? `Edit Category: ${editing.name}` : 'Create Quote Category'}
        </h3>
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>Cancel</Button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        <FormInput
          label="Category Name"
          required
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (!editing) setSlug(quoteSlugify(e.target.value));
          }}
        />
        <FormInput label="URL Slug" required value={slug} disabled={slugLocked} onChange={(e) => setSlug(e.target.value)} />
        <FormSelect label="Parent Category" value={parentId} onChange={(e) => setParentId(e.target.value)}>
          <option value="">Top-level (Root)</option>
          {parentOptions.map((opt) => (
            <option key={opt.id} value={opt.id}>{opt.label}</option>
          ))}
        </FormSelect>
        <FormInput label="Display Order" type="number" min="0" max="10000" value={displayOrder} onChange={(e) => setDisplayOrder(e.target.value)} />
      </div>
      <FormTextarea label="Description (for Admin & Public Category SEO)" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
      <AdminQuoteCategorySeoFields metaTitle={metaTitle} metaDescription={metaDescription} onMetaTitleChange={setMetaTitle} onMetaDescriptionChange={setMetaDescription} />
      <GalleryManagerField
        label="Category Image & Alt Text (Optional)"
        token={token}
        target={MEDIA_TARGETS.QUOTE_CATEGORIES}
        images={gallery}
        maxItems={1}
        filenameHint={slug || name}
        defaultAlt={name}
        onChange={setGallery}
        onError={onError}
      />
      <label className="sd-compact inline-flex items-center gap-2 text-xs font-medium text-[var(--brand-text)]">
        <input type="checkbox" checked={inheritParentAttributes} onChange={(e) => setInheritParentAttributes(e.target.checked)} />
        Inherit parent category template &amp; specification attributes
      </label>
      {attributes.length > 0 && (
        <AdminCategoryAttributePicker attributes={attributes} selected={catAttrs} onChange={setCatAttrs} />
      )}
      <div className="flex justify-end gap-2">
        <Button type="submit" size="sm" variant="primary" loading={busy}>{editing ? 'Save Category' : 'Create Draft Category'}</Button>
      </div>
    </form>
  );
}
