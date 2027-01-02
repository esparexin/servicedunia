import {
  API_ENDPOINTS,
  type AdminUserDto,
  type ApiSuccess,
  type AuditLogListQuery,
  type PaginatedAuditLogResponse,
  type RolesMatrixResponse,
} from '@servicedunia/contracts';
import { buildListQueryString, type AdminListParams } from './api';
import { requestJson } from './http-client';

const authHeaders = (token: string): HeadersInit => ({ Authorization: `Bearer ${token}` });

/** Fetches the authenticated staff member's latest profile, appRoles, and effectivePermissions. */
export const adminGetProfile = (token: string, signal?: AbortSignal) =>
  requestJson<ApiSuccess<AdminUserDto>>(API_ENDPOINTS.ADMIN.PROFILE, {
    headers: authHeaders(token),
    signal,
  });

/** Fetches the canonical roles and permissions matrix for Administration > Roles & Permissions. */
export const adminGetRolesMatrix = (token: string, signal?: AbortSignal) =>
  requestJson<ApiSuccess<RolesMatrixResponse>>(API_ENDPOINTS.ADMIN.ROLES_MATRIX, {
    headers: authHeaders(token),
    signal,
  });

/** Queries redacted centralized RBAC/security audit logs with pagination and filters. */
export const adminGetAuditLogs = (
  token: string,
  params?: Partial<AuditLogListQuery> & AdminListParams,
  signal?: AbortSignal,
) =>
  requestJson<ApiSuccess<PaginatedAuditLogResponse>>(
    `${API_ENDPOINTS.ADMIN.AUDIT_LOGS}${buildListQueryString(params as AdminListParams)}`,
    { headers: authHeaders(token), signal },
  );
