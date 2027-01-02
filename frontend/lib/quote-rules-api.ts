import {
  API_ENDPOINTS,
  type ContentStatus,
  type QuoteCompatibilityRuleCreate,
  type QuoteCompatibilityRuleDto,
  type QuoteCompatibilityRuleListResponse,
  type QuoteCompatibilityRuleUpdate,
} from '@servicedunia/contracts';
import { buildListQueryString } from './api';
import { requestJson } from './http-client';
import { adminCall } from './quote-admin-api';

interface ApiEnvelope<T> {
  success: boolean;
  data: T;
}

export interface PublicQuoteRulesResult {
  items: QuoteCompatibilityRuleDto[];
  rulesConfigured: boolean;
}

export async function fetchPublicQuoteRules(signal?: AbortSignal): Promise<PublicQuoteRulesResult> {
  const res = await requestJson<ApiEnvelope<QuoteCompatibilityRuleListResponse>>(
    API_ENDPOINTS.PUBLIC.QUOTE_RULES,
    { audience: 'public', cache: 'no-store', signal },
  );
  return {
    items: res.data?.items || [],
    rulesConfigured: Boolean(res.data?.rulesConfigured),
  };
}

export const fetchAdminQuoteRules = (
  token: string,
  params?: { limit?: number; offset?: number; q?: string; status?: string },
  signal?: AbortSignal,
) =>
  adminCall<QuoteCompatibilityRuleListResponse>(
    'GET',
    `${API_ENDPOINTS.ADMIN.QUOTE_RULES}${buildListQueryString(params)}`,
    token,
    undefined,
    signal,
  );

export const createAdminQuoteRule = (token: string, input: QuoteCompatibilityRuleCreate) =>
  adminCall<QuoteCompatibilityRuleDto>('POST', API_ENDPOINTS.ADMIN.QUOTE_RULES, token, input);

export const updateAdminQuoteRule = (token: string, id: string, input: QuoteCompatibilityRuleUpdate) =>
  adminCall<QuoteCompatibilityRuleDto>('PUT', API_ENDPOINTS.ADMIN.QUOTE_RULE_BY_ID(id), token, input);

export const updateAdminQuoteRuleStatus = (token: string, id: string, status: ContentStatus) =>
  adminCall<QuoteCompatibilityRuleDto>('PATCH', API_ENDPOINTS.ADMIN.QUOTE_RULE_STATUS(id), token, { status });

export const deleteAdminQuoteRule = (token: string, id: string) =>
  adminCall<{ id: string }>('DELETE', API_ENDPOINTS.ADMIN.QUOTE_RULE_BY_ID(id), token);
