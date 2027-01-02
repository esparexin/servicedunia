import {
  API_ENDPOINTS,
  type CategoryAttributeAssignInput,
  type CategoryAttributeDto,
  type FormTemplateDto,
  type MasterAttributeDto,
  type MasterConditionalRule,
  type MasterModelDto,
  type MasterUnitDto,
  type ResolvedProductForm,
} from '@servicedunia/contracts';
import { adminCall as masterCall } from './quote-admin-api';

export const fetchMasterUnits = (token: string, signal?: AbortSignal) =>
  masterCall<{ items: MasterUnitDto[] }>('GET', API_ENDPOINTS.ADMIN.QUOTE_MASTER_UNITS, token, undefined, signal).then(
    (d) => d.items,
  );

export const createMasterUnit = (token: string, input: { name: string; symbol: string; slug: string }) =>
  masterCall<MasterUnitDto>('POST', API_ENDPOINTS.ADMIN.QUOTE_MASTER_UNITS, token, input);

export const updateMasterUnit = (
  token: string,
  id: string,
  input: { name?: string; symbol?: string; slug?: string },
) => masterCall<MasterUnitDto>('PUT', API_ENDPOINTS.ADMIN.QUOTE_MASTER_UNIT_BY_ID(id), token, input);

export const deleteMasterUnit = (token: string, id: string) =>
  masterCall<{ id: string }>('DELETE', API_ENDPOINTS.ADMIN.QUOTE_MASTER_UNIT_BY_ID(id), token);

export const fetchMasterModels = (token: string, signal?: AbortSignal) =>
  masterCall<{ items: MasterModelDto[] }>('GET', API_ENDPOINTS.ADMIN.QUOTE_MASTER_MODELS, token, undefined, signal).then(
    (d) => d.items,
  );

export const createMasterModel = (
  token: string,
  input: { name: string; slug: string; modelNumber?: string | null; brandId?: string | null; categoryId?: string | null },
) => masterCall<MasterModelDto>('POST', API_ENDPOINTS.ADMIN.QUOTE_MASTER_MODELS, token, input);

export const updateMasterModel = (
  token: string,
  id: string,
  input: { name?: string; slug?: string; modelNumber?: string | null; brandId?: string | null; categoryId?: string | null },
) => masterCall<MasterModelDto>('PUT', API_ENDPOINTS.ADMIN.QUOTE_MASTER_MODEL_BY_ID(id), token, input);

export const deleteMasterModel = (token: string, id: string) =>
  masterCall<{ id: string }>('DELETE', API_ENDPOINTS.ADMIN.QUOTE_MASTER_MODEL_BY_ID(id), token);

export const fetchMasterAttributes = (token: string, signal?: AbortSignal) =>
  masterCall<{ items: MasterAttributeDto[] }>(
    'GET',
    API_ENDPOINTS.ADMIN.QUOTE_MASTER_ATTRIBUTES,
    token,
    undefined,
    signal,
  ).then((d) => d.items);

export const createMasterAttribute = (
  token: string,
  input: { name: string; slug: string; valueType: string; unitId?: string | null; allowMultiple?: boolean },
) => masterCall<MasterAttributeDto>('POST', API_ENDPOINTS.ADMIN.QUOTE_MASTER_ATTRIBUTES, token, input);

export const updateMasterAttribute = (
  token: string,
  id: string,
  input: {
    name?: string;
    slug?: string;
    valueType?: string;
    unitId?: string | null;
    allowMultiple?: boolean;
    options?: Array<{ value: string; label: string }>;
    displayGroup?: string | null;
    isSearchable?: boolean;
    isFilterable?: boolean;
    isDisplayable?: boolean;
    minValue?: number | null;
    maxValue?: number | null;
    stepValue?: number | null;
    validationRegex?: string | null;
    conditionalRule?: MasterConditionalRule | null;
  },
) => masterCall<MasterAttributeDto>('PUT', API_ENDPOINTS.ADMIN.QUOTE_MASTER_ATTRIBUTE_BY_ID(id), token, input);

export const deleteMasterAttribute = (token: string, id: string) =>
  masterCall<{ id: string }>('DELETE', API_ENDPOINTS.ADMIN.QUOTE_MASTER_ATTRIBUTE_BY_ID(id), token);

export const fetchCategoryAttributes = (token: string, categoryId: string, signal?: AbortSignal) =>
  masterCall<{ items: CategoryAttributeDto[] }>(
    'GET',
    API_ENDPOINTS.ADMIN.QUOTE_CATEGORY_ATTRIBUTES(categoryId),
    token,
    undefined,
    signal,
  ).then((d) => d.items);

export const assignCategoryAttributes = (
  token: string,
  categoryId: string,
  items: CategoryAttributeAssignInput['items'],
) =>
  masterCall<{ items: CategoryAttributeDto[] }>(
    'PUT',
    API_ENDPOINTS.ADMIN.QUOTE_CATEGORY_ATTRIBUTES(categoryId),
    token,
    { items } satisfies CategoryAttributeAssignInput,
  ).then((d) => d.items);

export const fetchFormTemplates = (token: string, signal?: AbortSignal) =>
  masterCall<{ items: FormTemplateDto[]; total: number }>(
    'GET',
    API_ENDPOINTS.ADMIN.QUOTE_FORM_TEMPLATES,
    token,
    undefined,
    signal,
  ).then((d) => d.items);

export const fetchFormTemplateById = (token: string, id: string, signal?: AbortSignal) =>
  masterCall<FormTemplateDto>('GET', API_ENDPOINTS.ADMIN.QUOTE_FORM_TEMPLATE_BY_ID(id), token, undefined, signal);

export const fetchTemplateEditorContext = (token: string, templateId: string, signal?: AbortSignal) =>
  Promise.all([
    fetchFormTemplateById(token, templateId, signal),
    fetchMasterAttributes(token, signal),
    fetchMasterUnits(token, signal),
  ]);

export const createFormTemplate = (
  token: string,
  input: { name: string; slug: string; description?: string | null; isActive?: boolean; fields: Array<Record<string, unknown>> },
) => masterCall<FormTemplateDto>('POST', API_ENDPOINTS.ADMIN.QUOTE_FORM_TEMPLATES, token, input);

export const updateFormTemplate = (
  token: string,
  id: string,
  input: {
    name?: string;
    slug?: string;
    description?: string | null;
    isActive?: boolean;
    fields?: Array<Record<string, unknown>>;
    categoryIds?: string[];
  },
) => masterCall<FormTemplateDto>('PUT', API_ENDPOINTS.ADMIN.QUOTE_FORM_TEMPLATE_BY_ID(id), token, input);

export const duplicateFormTemplate = (token: string, id: string, input: { name: string; slug: string }) =>
  masterCall<FormTemplateDto>('POST', API_ENDPOINTS.ADMIN.QUOTE_FORM_TEMPLATE_DUPLICATE(id), token, input);

export const assignTemplateCategories = (token: string, id: string, categoryIds: string[]) =>
  masterCall<FormTemplateDto>('PUT', API_ENDPOINTS.ADMIN.QUOTE_FORM_TEMPLATE_CATEGORIES(id), token, { categoryIds });

export const deleteFormTemplate = (token: string, id: string) =>
  masterCall<{ id: string }>('DELETE', API_ENDPOINTS.ADMIN.QUOTE_FORM_TEMPLATE_BY_ID(id), token);

export type MasterTabKind = 'templates' | 'attributes' | 'units' | 'models';

export const createMasterEntity = (
  token: string,
  kind: MasterTabKind,
  input: { name: string; slug: string; extra: string; valueType: string },
) => {
  if (kind === 'units') return createMasterUnit(token, { name: input.name, symbol: input.extra || input.name.slice(0, 6), slug: input.slug });
  if (kind === 'attributes') return createMasterAttribute(token, { name: input.name, slug: input.slug, valueType: input.valueType });
  if (kind === 'models') return createMasterModel(token, { name: input.name, slug: input.slug, modelNumber: input.extra || null });
  return createFormTemplate(token, { name: input.name, slug: input.slug, description: input.extra || null, fields: [] });
};

export const deleteMasterEntity = (token: string, kind: MasterTabKind, id: string) =>
  kind === 'units' ? deleteMasterUnit(token, id) :
  kind === 'attributes' ? deleteMasterAttribute(token, id) :
  kind === 'models' ? deleteMasterModel(token, id) :
  deleteFormTemplate(token, id);

export const resolveAdminProductForm = (
  token: string,
  categoryIds: string[],
  templateId?: string | null,
  signal?: AbortSignal,
) => {
  const qs = new URLSearchParams();
  if (categoryIds.length > 0) qs.set('categoryIds', categoryIds.join(','));
  if (templateId) qs.set('templateId', templateId);
  const query = qs.toString() ? `?${qs.toString()}` : '';
  return masterCall<ResolvedProductForm>(
    'GET',
    `${API_ENDPOINTS.ADMIN.QUOTE_PRODUCT_FORM}${query}`,
    token,
    undefined,
    signal,
  );
};
