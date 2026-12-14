import { useMemo } from 'react';
import useSWR from 'swr';

import axiosServices, { fetcher } from 'utils/axios';

// Jurnal integrasi mkgkeu (Disetujui, belum di-post) yang ditolak akuntan — tab "Jurnal Ditolak" di /integration-issues.
const endpoint = '/integration-issues/rejections';
const EMPTY_COUNTS = { OPEN: 0, RESOLVED: 0 };

export function useIntegrationRejections({ status = 'OPEN', page = 1, perPage = 25, enabled = true } = {}) {
  const key = enabled ? `${endpoint}?status=${status}&page=${page}&per_page=${perPage}` : null;
  const { data, error, isLoading, isValidating, mutate } = useSWR(key, fetcher, {
    revalidateOnFocus: true,
    keepPreviousData: true,
    refreshInterval: 60000
  });

  return useMemo(
    () => ({
      rejections: data?.rows || [],
      meta: data?.meta || { total: 0, page: 1, per_page: perPage, counts: EMPTY_COUNTS },
      counts: data?.meta?.counts || EMPTY_COUNTS,
      canManage: Boolean(data?.permissions?.can_manage),
      rejectionsLoading: isLoading,
      rejectionsRefreshing: isValidating,
      rejectionsError: error,
      refreshRejections: mutate
    }),
    [data, error, isLoading, isValidating, mutate, perPage]
  );
}

/** Tarik status jurnal terbaru (di-post/ditolak) dari mkgkeu sekarang, tanpa menunggu jadwal cron. */
export async function syncIntegrationRejections() {
  const response = await axiosServices.post(`${endpoint}/sync`, {}, { skipOfflineQueue: true });
  return response.data;
}

/** Tandai penolakan sudah ditangani; catatan penanganan wajib (jejak audit). */
export async function resolveIntegrationRejection(id, note) {
  const response = await axiosServices.post(`${endpoint}/${id}/resolve`, { note }, { skipOfflineQueue: true });
  return response.data;
}
