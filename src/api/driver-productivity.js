import { useMemo } from 'react';
import useSWR from 'swr';

import { fetcher } from 'utils/axios';

// DRVPROD-001: endpoint ber-auth (axios + token), bukan /public. Kontrak = kartu BE DRVPROD-001 T1.
export const driverProductivityEndpoints = {
  summary: '/operation/driver-productivity'
};

const onlineConfig = { skipOfflineQueue: true };
export const DRIVER_PRODUCTIVITY_REFRESH_MS = 60000;

const compactParams = (params = {}) =>
  Object.fromEntries(Object.entries(params).filter(([, value]) => value !== '' && value !== null && value !== undefined));

export const driverProductivityErrorMessage = (error, fallback = 'Gagal memuat Produktivitas Driver.') =>
  error?.diagnostic?.message || error?.response?.data?.diagnostic?.message || error?.response?.data?.message || error?.message || fallback;

export function useDriverProductivity(params = {}, enabled = true, refreshInterval = DRIVER_PRODUCTIVITY_REFRESH_MS) {
  const query = new URLSearchParams(compactParams(params)).toString();
  const url = enabled ? `${driverProductivityEndpoints.summary}${query ? `?${query}` : ''}` : null;
  const swr = useSWR(url ? [url, onlineConfig] : null, fetcher, {
    revalidateOnFocus: false,
    revalidateOnReconnect: true,
    keepPreviousData: true,
    refreshInterval
  });
  return useMemo(() => ({ raw: swr.data, ...swr }), [swr]);
}
