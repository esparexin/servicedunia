'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  extractProductAutofillSuggestions,
  type AdminQuoteProductListItem,
  type AutofillSuggestion,
  type DeviceBrandDto,
  type MasterModelDto,
  type MasterUnitDto,
  type ResolvedProductFieldDto,
} from '@servicedunia/contracts';
import { fetchAdminQuoteProducts, type QuoteProductEditorValues } from '@/lib/quote-admin-api';
import { resolveAdminProductForm } from '@/lib/quote-master-api';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';

interface UseSmartProductAutofillParams {
  token: string | null;
  currentProductId?: string;
  values: QuoteProductEditorValues;
  brands: readonly DeviceBrandDto[];
  models: readonly MasterModelDto[];
  units: readonly MasterUnitDto[];
  onApplyPatch: (patch: Partial<QuoteProductEditorValues>) => void;
}

export function useSmartProductAutofill({
  token,
  currentProductId,
  values,
  brands,
  models,
  units,
  onApplyPatch,
}: UseSmartProductAutofillParams) {
  const [resolvedFields, setResolvedFields] = useState<ResolvedProductFieldDto[]>([]);
  const [duplicates, setDuplicates] = useState<AdminQuoteProductListItem[]>([]);
  const [dismissedKeys, setDismissedKeys] = useState<Set<string>>(() => new Set());
  const lookupSeqRef = useRef(0);

  const catKey = values.categoryIds.join(',');
  const hasTemplateSource = Boolean(catKey || values.templateId);
  useEffect(() => {
    if (!token || !hasTemplateSource) return;
    const controller = new AbortController();
    resolveAdminProductForm(token, catKey ? catKey.split(',') : [], values.templateId || null, controller.signal)
      .then((res) => !controller.signal.aborted && setResolvedFields(res.fields || []))
      .catch(() => {});
    return () => controller.abort();
  }, [token, catKey, values.templateId, hasTemplateSource]);

  const rawLookup = useMemo(() => (values.model.trim() || values.mpn.trim() || values.name.trim()), [values.model, values.mpn, values.name]);
  const debouncedLookup = useDebouncedValue(rawLookup);
  const canLookup = Boolean(token && debouncedLookup.length >= 3);

  useEffect(() => {
    if (!token || debouncedLookup.length < 3) return;
    const seq = ++lookupSeqRef.current;
    const controller = new AbortController();
    fetchAdminQuoteProducts(token, { q: debouncedLookup, limit: 5 }, controller.signal)
      .then((res) => {
        if (controller.signal.aborted || seq !== lookupSeqRef.current) return;
        setDuplicates((res.items || []).filter((item) => item.id !== currentProductId));
      })
      .catch(() => {});
    return () => controller.abort();
  }, [token, debouncedLookup, currentProductId]);

  const activeFields = useMemo(() => (hasTemplateSource ? resolvedFields : []), [hasTemplateSource, resolvedFields]);
  const activeDuplicates = useMemo(() => (canLookup ? duplicates : []), [canLookup, duplicates]);

  const allSuggestions = useMemo(
    () =>
      extractProductAutofillSuggestions({
        name: values.name,
        description: values.description,
        model: values.model,
        mpn: values.mpn,
        brands,
        models,
        units,
        fields: activeFields,
        currentValues: {
          brandId: values.brandId,
          modelId: values.modelId,
          model: values.model,
          mpn: values.mpn,
          unitId: values.unitId,
          specifications: values.specifications,
        },
      }),
    [values.name, values.description, values.model, values.mpn, values.brandId, values.modelId, values.unitId, values.specifications, brands, models, units, activeFields],
  );

  const suggestions = useMemo(
    () => allSuggestions.filter((s) => s.status !== 'matched' && !dismissedKeys.has(s.key)),
    [allSuggestions, dismissedKeys],
  );

  const buildPatchForItems = useCallback(
    (items: readonly AutofillSuggestion[]): Partial<QuoteProductEditorValues> => {
      const patch: Partial<QuoteProductEditorValues> = {};
      const nextSpecs = { ...values.specifications };
      let specsTouched = false;
      for (const s of items) {
        if (s.target === 'brandId') patch.brandId = String(s.value);
        else if (s.target === 'modelId') patch.modelId = String(s.value);
        else if (s.target === 'model') patch.model = String(s.value);
        else if (s.target === 'mpn') patch.mpn = String(s.value);
        else if (s.target === 'unitId') patch.unitId = String(s.value);
        else if (s.target === 'spec' && s.specSlug) {
          nextSpecs[s.specSlug] = s.value;
          specsTouched = true;
        }
      }
      if (specsTouched) patch.specifications = nextSpecs;
      return patch;
    },
    [values.specifications],
  );

  const applyAllNew = useCallback(() => {
    const newItems = suggestions.filter((s) => s.status === 'new');
    if (newItems.length > 0) onApplyPatch(buildPatchForItems(newItems));
  }, [suggestions, buildPatchForItems, onApplyPatch]);

  const applySingle = useCallback(
    (item: AutofillSuggestion, overrideValue?: string | number) => {
      const resolved = overrideValue !== undefined ? { ...item, value: overrideValue } : item;
      onApplyPatch(buildPatchForItems([resolved]));
    },
    [buildPatchForItems, onApplyPatch],
  );

  const dismiss = useCallback((key: string) => {
    setDismissedKeys((prev) => new Set(prev).add(key));
  }, []);

  return {
    resolvedFields: activeFields,
    suggestions,
    newCount: suggestions.filter((s) => s.status === 'new').length,
    conflictCount: suggestions.filter((s) => s.status === 'conflict').length,
    ambiguousCount: suggestions.filter((s) => s.status === 'ambiguous').length,
    duplicates: activeDuplicates,
    applyAllNew,
    applySingle,
    dismiss,
  };
}
