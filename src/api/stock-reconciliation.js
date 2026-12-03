import { useCallback, useMemo } from 'react';
import useSWR from 'swr';

import { fetcher } from 'utils/axios';

// Rekonsiliasi saldo rack (log_barang_rack) vs ledger stock_movements — read-only,
// tampil sebagai tab di halaman /integration-issues.
const endpoint = '/integration-issues/stock-reconciliation';

export function useStockReconciliation({ enabled = true, limit = 200 } = {}) {
  const key = enabled ? `${endpoint}?limit=${limit}` : null;
  const { data, error, isLoading, isValidating, mutate } = useSWR(key, fetcher, {
    revalidateOnFocus: false,
    keepPreviousData: true,
    dedupingInterval: 60000
  });

  // The server caches the report for 5 minutes; an explicit refresh runs the checks again.
  const refreshReport = useCallback(() => mutate(fetcher(`${endpoint}?limit=${limit}&refresh=1`), { revalidate: false }), [mutate, limit]);

  return useMemo(
    () => ({
      report: data?.rows || null,
      reportLoading: isLoading,
      reportRefreshing: isValidating,
      reportError: error,
      refreshReport
    }),
    [data, error, isLoading, isValidating, refreshReport]
  );
}
