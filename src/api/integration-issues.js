import { useMemo } from 'react';
import useSWR from 'swr';

import axiosServices, { fetcher } from 'utils/axios';

// Monitor outbox integrasi OPS → Accounting (halaman /integration-issues).
const endpoint = '/integration-issues';
const NO_PERMISSION = { can_read: false, can_requeue: false, can_open_mapping: false };

function queryString(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') query.set(key, value);
  });
  return query.toString();
}

export function useIntegrationIssues(params = {}, { live = false } = {}) {
  const query = queryString(params);
  const url = `${endpoint}${query ? `?${query}` : ''}`;
  const { data, error, isLoading, isValidating, mutate } = useSWR(url, fetcher, {
    revalidateOnFocus: true,
    keepPreviousData: true,
    refreshInterval: live ? 15000 : 0
  });

  return useMemo(
    () => ({
      issues: data?.rows || [],
      summary: data?.summary || null,
      health: data?.health || {},
      eventTypes: data?.event_types || [],
      pagination: data?.pagination || { page: 1, per_page: 25, total: 0, last_page: 0 },
      permissions: data?.permissions || NO_PERMISSION,
      issuesLoading: isLoading,
      issuesRefreshing: isValidating,
      issuesError: error,
      refreshIssues: mutate
    }),
    [data, error, isLoading, isValidating, mutate]
  );
}

export function useIntegrationIssue(id, { live = false } = {}) {
  const { data, error, isLoading, isValidating, mutate } = useSWR(id ? `${endpoint}/${id}` : null, fetcher, {
    revalidateOnFocus: true,
    refreshInterval: live ? 10000 : 0
  });

  return useMemo(
    () => ({
      issue: data?.rows || null,
      permissions: data?.permissions || NO_PERMISSION,
      issueLoading: isLoading,
      issueRefreshing: isValidating,
      issueError: error,
      refreshIssue: mutate
    }),
    [data, error, isLoading, isValidating, mutate]
  );
}

/** Kirim ulang event BLOCKED_MAPPING / DEAD_LETTER (alasan wajib, tercatat di audit). */
export async function requeueIntegrationIssue(id, reason) {
  const response = await axiosServices.post(`${endpoint}/${id}/requeue`, { reason }, { skipOfflineQueue: true });
  return response.data;
}

/** Kirim sekarang event PENDING / FAILED tanpa menunggu jadwal dispatcher. */
export async function dispatchIntegrationOutbox(id, reason = '') {
  const response = await axiosServices.post(`${endpoint}/${id}/dispatch`, { reason }, { skipOfflineQueue: true });
  return response.data;
}

/** Aksi massal: action 'requeue' atau 'dispatch', maksimal 50 id. */
export async function bulkIntegrationOutbox(action, ids, reason = '') {
  const response = await axiosServices.post(`${endpoint}/bulk`, { action, ids, reason }, { skipOfflineQueue: true });
  return response.data;
}

/** Proses seluruh antrean yang sudah jatuh tempo (seperti cron dispatcher). */
export async function processIntegrationQueue() {
  const response = await axiosServices.post(`${endpoint}/process-queue`, {}, { skipOfflineQueue: true });
  return response.data;
}
