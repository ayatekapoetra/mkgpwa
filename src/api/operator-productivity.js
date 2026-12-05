import { useMemo } from 'react';
import useSWR from 'swr';

import { fetcher } from 'utils/axios';

// OPRPROD-001: endpoint ber-auth, terpisah dari driver (PRD-OPRPROD-001 §6).
export const operatorProductivityEndpoints = {
  summary: '/operation/operator-productivity'
};

const onlineConfig = { skipOfflineQueue: true };
export const OPERATOR_PRODUCTIVITY_REFRESH_MS = 60000;

const compactParams = (params = {}) =>
  Object.fromEntries(Object.entries(params).filter(([, value]) => value !== '' && value !== null && value !== undefined));

export const operatorProductivityErrorMessage = (error, fallback = 'Gagal memuat Produktivitas Operator.') =>
  error?.diagnostic?.message || error?.response?.data?.diagnostic?.message || error?.response?.data?.message || error?.message || fallback;

export function useOperatorProductivity(params = {}, enabled = true, refreshInterval = OPERATOR_PRODUCTIVITY_REFRESH_MS) {
  const query = new URLSearchParams(compactParams(params)).toString();
  const url = enabled ? `${operatorProductivityEndpoints.summary}${query ? `?${query}` : ''}` : null;
  const swr = useSWR(url ? [url, onlineConfig] : null, fetcher, {
    revalidateOnFocus: false,
    revalidateOnReconnect: true,
    keepPreviousData: true,
    refreshInterval
  });
  return useMemo(() => ({ raw: swr.data, ...swr }), [swr]);
}
