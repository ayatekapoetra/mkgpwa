import { useMemo } from 'react';
import useSWR from 'swr';

import axiosServices, { fetcher } from 'utils/axios';

// Jurnal integrasi yang di-reverse manual di mkgkeu — tab "Reverse Jurnal" di /integration-issues.
const endpoint = '/integration-issues/reversals';
const EMPTY_COUNTS = { OPEN: 0, RESOLVED: 0, IGNORED: 0 };

export function useIntegrationReversals({ status = 'OPEN', page = 1, perPage = 25, enabled = true } = {}) {
  const key = enabled ? `${endpoint}?status=${status}&page=${page}&per_page=${perPage}` : null;
  const { data, error, isLoading, isValidating, mutate } = useSWR(key, fetcher, {
    revalidateOnFocus: true,
    keepPreviousData: true,
    refreshInterval: 60000
  });

  return useMemo(
    () => ({
      reversals: data?.rows || [],
      meta: data?.meta || { total: 0, page: 1, per_page: perPage, counts: EMPTY_COUNTS },
      counts: data?.meta?.counts || EMPTY_COUNTS,
      canManage: Boolean(data?.permissions?.can_manage),
      reversalsLoading: isLoading,
      reversalsRefreshing: isValidating,
      reversalsError: error,
      refreshReversals: mutate
    }),
    [data, error, isLoading, isValidating, mutate, perPage]
  );
}

/** Tarik jurnal reverse terbaru dari mkgkeu sekarang (tanpa menunggu jadwal cron). */
export async function syncIntegrationReversals() {
  const response = await axiosServices.post(`${endpoint}/sync`, {}, { skipOfflineQueue: true });
  return response.data;
}

/** Tandai sudah ditangani; catatan penanganan wajib (jejak audit). */
export async function resolveIntegrationReversal(id, note) {
  const response = await axiosServices.post(`${endpoint}/${id}/resolve`, { note }, { skipOfflineQueue: true });
  return response.data;
}
