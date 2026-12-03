import { useMemo } from 'react';
import useSWR from 'swr';

import { fetcher } from 'utils/axios';

// PRODMON-001: endpoint ber-auth (axios + token), bukan /public.
export const productionMonitoringEndpoints = {
  summary: '/production-monitoring/summary'
};

const onlineConfig = { skipOfflineQueue: true };
export const PRODUCTION_MONITORING_REFRESH_MS = 60000;

const compactParams = (params = {}) =>
  Object.fromEntries(Object.entries(params).filter(([, value]) => value !== '' && value !== null && value !== undefined));

export const productionMonitoringErrorMessage = (error, fallback = 'Gagal memuat Production Monitoring.') =>
  error?.diagnostic?.message || error?.response?.data?.diagnostic?.message || error?.response?.data?.message || error?.message || fallback;

export function useProductionMonitoring(params = {}, enabled = true, refreshInterval = PRODUCTION_MONITORING_REFRESH_MS) {
  const query = new URLSearchParams(compactParams(params)).toString();
  const url = enabled ? `${productionMonitoringEndpoints.summary}${query ? `?${query}` : ''}` : null;
  const swr = useSWR(url ? [url, onlineConfig] : null, fetcher, {
    revalidateOnFocus: false,
    revalidateOnReconnect: true,
    keepPreviousData: true,
    refreshInterval
  });
  return useMemo(() => ({ raw: swr.data, ...swr }), [swr]);
}
