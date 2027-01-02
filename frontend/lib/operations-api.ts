import {
  API_ENDPOINTS,
  type AdminJobSheetDto,
  type ApiSuccess,
  type BulkPublicationResultDto,
  type ConfirmApprovalDecisionInput,
  type ContentStatus,
  type CreateCustomerInput,
  type CreateDeviceBrandInput,
  type CreateDeviceInput,
  type CreateDeviceModelInput,
  type CreateJobSheetInput,
  type CustomerDto,
  type DeskBootstrapDto,
  type DeviceBrandDto,
  type DeviceDto,
  type DeviceModelDto,
  type PaginatedList,
  type PublicJobSheetDto,
  type SharedRepairOptionsDto,
  type UpdateCustomerInput,
  type UpdateDeskConfigInput,
  type UpdateDeviceBrandInput,
  type UpdateDeviceModelInput,
  type UpdateEstimateInput,
} from '@servicedunia/contracts';
import { buildListQueryString, type AdminListParams } from './api';
import { requestJson } from './http-client';

const opFetch = requestJson;
const authHeader = (token: string): HeadersInit => ({ Authorization: `Bearer ${token}` });

export { opFetch, authHeader };

// Customers
export const adminSearchCustomers = (token: string, params?: string | AdminListParams, signal?: AbortSignal) => {
  const opts = typeof params === 'string' ? { q: params } : params;
  return opFetch<ApiSuccess<PaginatedList<CustomerDto>>>(
    `${API_ENDPOINTS.ADMIN.CUSTOMERS}${buildListQueryString(opts)}`,
    { headers: authHeader(token), signal },
  );
};

export const adminCreateCustomer = (token: string, body: CreateCustomerInput) =>
  opFetch<ApiSuccess<CustomerDto>>(API_ENDPOINTS.ADMIN.CUSTOMERS, {
    method: 'POST',
    headers: authHeader(token),
    body: JSON.stringify(body),
  });

export const adminUpdateCustomer = (token: string, id: string, body: UpdateCustomerInput) =>
  opFetch<ApiSuccess<CustomerDto>>(API_ENDPOINTS.ADMIN.CUSTOMER_BY_ID(id), {
    method: 'PUT',
    headers: authHeader(token),
    body: JSON.stringify(body),
  });

// Devices
export const adminListDevices = (token: string, customerId?: string, signal?: AbortSignal) =>
  opFetch<ApiSuccess<DeviceDto[]>>(
    `${API_ENDPOINTS.ADMIN.DEVICES}${customerId ? `?customerId=${encodeURIComponent(customerId)}` : ''}`,
    { headers: authHeader(token), signal },
  );

export const adminCreateDevice = (token: string, body: CreateDeviceInput) =>
  opFetch<ApiSuccess<DeviceDto>>(API_ENDPOINTS.ADMIN.DEVICES, {
    method: 'POST',
    headers: authHeader(token),
    body: JSON.stringify(body),
  });

// Job Sheets
export const adminListJobSheets = (token: string, params?: AdminListParams | string, legacyStatus = '', signal?: AbortSignal) => {
  const opts: AdminListParams = typeof params === 'string' ? { q: params, status: legacyStatus } : params || {};
  return opFetch<ApiSuccess<PaginatedList<AdminJobSheetDto>>>(
    `${API_ENDPOINTS.ADMIN.JOB_SHEETS}${buildListQueryString(opts)}`,
    { headers: authHeader(token), signal },
  );
};

export const adminGetJobSheet = (token: string, id: string, signal?: AbortSignal) =>
  opFetch<ApiSuccess<AdminJobSheetDto>>(API_ENDPOINTS.ADMIN.JOB_SHEET_BY_ID(id), {
    headers: authHeader(token),
    signal,
  });

export const adminCreateJobSheet = (token: string, body: CreateJobSheetInput) =>
  opFetch<ApiSuccess<AdminJobSheetDto>>(API_ENDPOINTS.ADMIN.JOB_SHEETS, {
    method: 'POST',
    headers: authHeader(token),
    body: JSON.stringify(body),
  });

export const adminReissueJobSheetAccess = (token: string, id: string) =>
  opFetch<ApiSuccess<AdminJobSheetDto>>(API_ENDPOINTS.ADMIN.JOB_SHEET_REISSUE_ACCESS(id), {
    method: 'POST',
    headers: authHeader(token),
  });

export const adminUpdateJobSheetEstimate = (token: string, id: string, body: UpdateEstimateInput) =>
  opFetch<ApiSuccess<AdminJobSheetDto>>(API_ENDPOINTS.ADMIN.JOB_SHEET_ESTIMATE(id), {
    method: 'PATCH',
    headers: authHeader(token),
    body: JSON.stringify(body),
  });

export const adminSendJobSheetApproval = (token: string, id: string) =>
  opFetch<ApiSuccess<AdminJobSheetDto>>(API_ENDPOINTS.ADMIN.JOB_SHEET_SEND_APPROVAL(id), {
    method: 'POST',
    headers: authHeader(token),
  });

export const adminResendJobSheetApproval = (token: string, id: string) =>
  opFetch<ApiSuccess<AdminJobSheetDto>>(API_ENDPOINTS.ADMIN.JOB_SHEET_RESEND_APPROVAL(id), {
    method: 'POST',
    headers: authHeader(token),
  });

export const adminUpdateJobSheetLifecycle = (token: string, id: string, body: { lifecycleStatus: string; testingSummary?: string }) =>
  opFetch<ApiSuccess<AdminJobSheetDto>>(API_ENDPOINTS.ADMIN.JOB_SHEET_LIFECYCLE(id), {
    method: 'PATCH',
    headers: authHeader(token),
    body: JSON.stringify(body),
  });

export const adminReturnJobSheetDevice = (token: string, id: string, body: { reason: string; closeImmediately?: boolean }) =>
  opFetch<ApiSuccess<AdminJobSheetDto>>(API_ENDPOINTS.ADMIN.JOB_SHEET_RETURN(id), {
    method: 'POST',
    headers: authHeader(token),
    body: JSON.stringify(body),
  });

export const adminRetryJobSheetNotification = (token: string, id: string, logId: string) =>
  opFetch<ApiSuccess<AdminJobSheetDto>>(API_ENDPOINTS.ADMIN.JOB_SHEET_RETRY_NOTIFICATION(id, logId), {
    method: 'POST',
    headers: authHeader(token),
  });

// Customer Job Sheet Token API
export const getPublicJobSheetByToken = (viewToken: string) =>
  opFetch<ApiSuccess<PublicJobSheetDto>>(API_ENDPOINTS.PUBLIC.JOB_SHEET_BY_TOKEN(viewToken), {
    audience: 'jobsheet',
  });

export const confirmPublicJobSheetDecision = (viewToken: string, body: ConfirmApprovalDecisionInput) =>
  opFetch<ApiSuccess<PublicJobSheetDto>>(API_ENDPOINTS.PUBLIC.JOB_SHEET_APPROVAL_CONFIRM(viewToken), {
    method: 'POST',
    audience: 'jobsheet',
    body: JSON.stringify(body),
  });

// Desk Configuration & Centralized Brand Registry
export const adminGetDeskBootstrap = (token: string, signal?: AbortSignal) =>
  opFetch<ApiSuccess<DeskBootstrapDto>>(API_ENDPOINTS.ADMIN.DESK_CONFIG, {
    headers: authHeader(token),
    signal,
  });

export const adminUpdateDeskConfig = (token: string, body: UpdateDeskConfigInput) =>
  opFetch<ApiSuccess<DeskBootstrapDto>>(API_ENDPOINTS.ADMIN.DESK_CONFIG, {
    method: 'PUT',
    headers: authHeader(token),
    body: JSON.stringify(body),
  });

export const adminListBrands = (token: string, params?: AdminListParams, signal?: AbortSignal) =>
  opFetch<ApiSuccess<PaginatedList<DeviceBrandDto>>>(
    `${API_ENDPOINTS.ADMIN.BRANDS}${buildListQueryString(params)}`,
    { headers: authHeader(token), signal },
  );

export const adminCreateBrand = (token: string, body: CreateDeviceBrandInput) =>
  opFetch<ApiSuccess<DeviceBrandDto>>(API_ENDPOINTS.ADMIN.BRANDS, {
    method: 'POST',
    headers: authHeader(token),
    body: JSON.stringify(body),
  });

export const adminUpdateBrand = (token: string, id: string, body: UpdateDeviceBrandInput) =>
  opFetch<ApiSuccess<DeviceBrandDto>>(API_ENDPOINTS.ADMIN.BRAND_BY_ID(id), {
    method: 'PUT',
    headers: authHeader(token),
    body: JSON.stringify(body),
  });

export const adminUpdateBrandPublicStatus = (token: string, id: string, publicStatus: ContentStatus) =>
  opFetch<ApiSuccess<DeviceBrandDto>>(API_ENDPOINTS.ADMIN.BRAND_PUBLIC_STATUS(id), {
    method: 'PATCH',
    headers: authHeader(token),
    body: JSON.stringify({ publicStatus }),
  });

export const adminBulkUpdateBrandsStatus = (token: string, ids: string[], status: ContentStatus) =>
  opFetch<ApiSuccess<BulkPublicationResultDto>>(API_ENDPOINTS.ADMIN.BRANDS_BULK_STATUS, {
    method: 'PATCH',
    headers: authHeader(token),
    body: JSON.stringify({ ids, status }),
  });

export const adminListModels = (token: string, params?: AdminListParams, signal?: AbortSignal) =>
  opFetch<ApiSuccess<PaginatedList<DeviceModelDto>>>(
    `${API_ENDPOINTS.ADMIN.MODELS}${buildListQueryString(params)}`,
    { headers: authHeader(token), signal },
  );

export const adminCreateModel = (token: string, body: CreateDeviceModelInput) =>
  opFetch<ApiSuccess<DeviceModelDto>>(API_ENDPOINTS.ADMIN.MODELS, {
    method: 'POST',
    headers: authHeader(token),
    body: JSON.stringify(body),
  });

export const adminUpdateModel = (token: string, id: string, body: UpdateDeviceModelInput) =>
  opFetch<ApiSuccess<DeviceModelDto>>(API_ENDPOINTS.ADMIN.MODEL_BY_ID(id), {
    method: 'PUT',
    headers: authHeader(token),
    body: JSON.stringify(body),
  });

export const adminUpdateModelStatus = (token: string, id: string, status: ContentStatus) =>
  opFetch<ApiSuccess<DeviceModelDto>>(API_ENDPOINTS.ADMIN.MODEL_STATUS(id), {
    method: 'PATCH',
    headers: authHeader(token),
    body: JSON.stringify({ status }),
  });

export const adminBulkUpdateModelsStatus = (token: string, ids: string[], status: ContentStatus) =>
  opFetch<ApiSuccess<BulkPublicationResultDto>>(API_ENDPOINTS.ADMIN.MODELS_BULK_STATUS, {
    method: 'PATCH',
    headers: authHeader(token),
    body: JSON.stringify({ ids, status }),
  });

export const adminGetSharedRepairOptions = (token: string, signal?: AbortSignal) =>
  opFetch<ApiSuccess<SharedRepairOptionsDto>>(API_ENDPOINTS.ADMIN.SHARED_REPAIR_OPTIONS, {
    headers: authHeader(token),
    signal,
  });
