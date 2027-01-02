'use client';

import { useMemo } from 'react';
import {
  PERMISSIONS,
  type CommonProblemPresetDto,
  type DeskBootstrapDto,
  type DeviceBrandDto,
  type DeviceType,
} from '@servicedunia/contracts';
import { adminGetDeskBootstrap } from '@/lib/operations-api';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useAsyncResource } from '@/hooks/useAsyncResource';

/**
 * Fetches centralized Job Sheet / Desk configuration and active device brands
 * strictly from the backend API.
 */
export function useDeskConfig() {
  const { token, can } = useAdminAuth();
  const canReadDeskConfig = can(PERMISSIONS.DESK_CONFIG_READ);

  const { data, loading, error, reload } = useAsyncResource<DeskBootstrapDto | null>(
    () => adminGetDeskBootstrap(token || '').then((res) => res.data),
    null,
    [token],
    Boolean(token) && canReadDeskConfig,
  );

  const brandsByType = useMemo(() => {
    const map = new Map<DeviceType, DeviceBrandDto[]>();
    for (const brand of data?.brands || []) {
      for (const dt of brand.deviceTypes) {
        const list = map.get(dt) || [];
        list.push(brand);
        map.set(dt, list);
      }
    }
    return map;
  }, [data]);

  return {
    bootstrap: data,
    loading,
    error,
    reload,
    getBrandsForDeviceType: (deviceType: DeviceType): DeviceBrandDto[] =>
      brandsByType.get(deviceType) || data?.brands || [],
    getSymptomsForDeviceType: (deviceType?: DeviceType): CommonProblemPresetDto[] => {
      const presets = data?.config.commonProblemPresets || [];
      return deviceType ? presets.filter((p) => p.deviceTypes.includes(deviceType)) : presets;
    },
  };
}
