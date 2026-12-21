import { useMemo } from 'react';
import useSWR from 'swr';

import axiosServices, { fetcher } from 'utils/axios';

// Cashier › Petty Cash Expenses (PRD-KEU-ENT-001 §18) — be: /petty-cash-expenses
export const endpoints = {
  key: '/petty-cash-expenses',
  access: '/petty-cash-expenses/access',
  options: '/petty-cash-expenses/options',
  summary: '/petty-cash-expenses/summary',
  detail: (id) => `/petty-cash-expenses/${id}`,
  action: (id, action) => `/petty-cash-expenses/${id}/${action}`,
  attachments: (id) => `/petty-cash-expenses/${id}/attachments`,
  attachment: (id, fileId) => `/petty-cash-expenses/${id}/attachments/${fileId}`
};

const PERMISSION_KEYS = ['can_read', 'can_create', 'can_update', 'can_submit', 'can_delete_draft', 'can_cancel'];
const swrOptions = { revalidateOnFocus: false, keepPreviousData: true };

export function buildQuery(params = {}) {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '' && v !== 'all') q.set(k, String(v));
  });
  const s = q.toString();
  return s ? `?${s}` : '';
}

/** Error API → Error dengan `.code` dan `.errors` (pelanggaran validasi dari server). */
export function pettyCashError(error, fallback = 'Gagal memproses pengeluaran kas kecil') {
  const body = error?.response?.data || error;
  const diagnostic = body?.diagnostic;
  const result = new Error((typeof diagnostic?.error === 'string' && diagnostic.error) || error?.message || fallback);
  result.code = diagnostic?.code || null;
  result.errors = Array.isArray(diagnostic?.details?.errors) ? diagnostic.details.errors : [];
  return result;
}

async function request(method, url, data, config = {}) {
  try {
    const options = { skipOfflineQueue: true, skipRetry: true, timeout: 60000, ...config };
    const response = method === 'delete' ? await axiosServices.delete(url, options) : await axiosServices[method](url, data, options);
    if (response?.data?.diagnostic?.error) throw response.data;
    return { rows: response?.data?.rows ?? null, warnings: response?.data?.warnings || [] };
  } catch (error) {
    throw pettyCashError(error);
  }
}

export function usePettyCashAccess() {
  const { data, error, isLoading } = useSWR(endpoints.access, fetcher, { revalidateOnFocus: false });
  return useMemo(() => {
    const p = data?.rows?.permissions || {};
    return { permissions: Object.fromEntries(PERMISSION_KEYS.map((k) => [k, Boolean(p[k])])), loading: isLoading, error };
  }, [data, error, isLoading]);
}

export function usePettyCashOptions(bisnisId) {
  const { data, error, isLoading } = useSWR(bisnisId ? endpoints.options + buildQuery({ bisnis_id: bisnisId }) : null, fetcher, swrOptions);
  return useMemo(() => ({ options: data?.rows || null, loading: isLoading, error }), [data, error, isLoading]);
}

export function usePettyCashList(params = {}, enabled = true) {
  const { data, error, isLoading, mutate } = useSWR(enabled ? endpoints.key + buildQuery(params) : null, fetcher, swrOptions);
  return useMemo(
    () => ({ rows: data?.rows || [], meta: data?.meta || { page: 1, limit: 25, total: 0, total_pages: 1 }, loading: isLoading, error, refresh: mutate }),
    [data, error, isLoading, mutate]
  );
}

export function usePettyCashSummary(params = {}, enabled = true) {
  const { data, error, isLoading, mutate } = useSWR(enabled ? endpoints.summary + buildQuery(params) : null, fetcher, swrOptions);
  return useMemo(() => ({ summary: data?.rows || null, loading: isLoading, error, refresh: mutate }), [data, error, isLoading, mutate]);
}

export function usePettyCashDetail(id) {
  const { data, error, isLoading, mutate } = useSWR(id ? endpoints.detail(id) : null, fetcher, swrOptions);
  return useMemo(() => ({ doc: data?.rows || null, loading: isLoading, error, refresh: mutate }), [data, error, isLoading, mutate]);
}

export const savePettyCash = (id, values) => (id ? request('put', endpoints.detail(id), values) : request('post', endpoints.key, values));
/** action: submit | cancel. body: { expected_revision } / { reason } */
export const pettyCashAction = (id, action, body) => request('post', endpoints.action(id, action), body);
export const deletePettyCashDraft = (id) => request('delete', endpoints.detail(id));
export const removePettyCashAttachment = (id, fileId) => request('delete', endpoints.attachment(id, fileId));

export function uploadPettyCashAttachments(id, files) {
  const data = new FormData();
  Array.from(files || []).forEach((file) => data.append('files', file));
  return request('post', endpoints.attachments(id), data, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 120000 });
}
