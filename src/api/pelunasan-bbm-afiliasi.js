import { useMemo } from 'react';
import useSWR, { mutate as mutateCache } from 'swr';

import axiosServices, { fetcher } from 'utils/axios';

// Cashier › Pelunasan BBM Afiliasi (FUEL-ACC-001 §15) — be: /pelunasan-bbm-afiliasi
export const endpoints = {
  key: '/pelunasan-bbm-afiliasi',
  access: '/pelunasan-bbm-afiliasi/access',
  outstanding: '/pelunasan-bbm-afiliasi/outstanding',
  options: '/pelunasan-bbm-afiliasi/options',
  detail: (id) => `/pelunasan-bbm-afiliasi/${id}`,
  action: (id, action) => `/pelunasan-bbm-afiliasi/${id}/${action}`,
  attachments: (id) => `/pelunasan-bbm-afiliasi/${id}/attachments`,
  attachment: (id, fileId) => `/pelunasan-bbm-afiliasi/${id}/attachments/${fileId}`
};

const PERMISSION_KEYS = ['can_read', 'can_create', 'can_update', 'can_submit', 'can_delete_draft', 'can_approve', 'can_cancel'];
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
export function fuelSettlementError(error, fallback = 'Gagal memproses pelunasan BBM afiliasi') {
  const body = error?.response?.data || error;
  const diagnostic = body?.diagnostic;
  const result = new Error((typeof diagnostic?.error === 'string' && diagnostic.error) || error?.message || fallback);
  result.code = diagnostic?.code || null;
  result.errors = Array.isArray(diagnostic?.details?.errors) ? diagnostic.details.errors : [];
  return result;
}

/** Baca data; pesan kesalahan dari server ikut terbawa (interceptor axios melempar isi respons, bukan Error). */
const read = (url) => fetcher(url).catch((error) => {
  throw fuelSettlementError(error, 'Gagal memuat data');
});

async function request(method, url, data, config = {}) {
  try {
    const options = { skipOfflineQueue: true, skipRetry: true, timeout: 60000, ...config };
    const response = method === 'delete' ? await axiosServices.delete(url, { ...options, data }) : await axiosServices[method](url, data, options);
    if (response?.data?.diagnostic?.error) throw response.data;
    return { rows: response?.data?.rows ?? null, warnings: response?.data?.warnings || [] };
  } catch (error) {
    throw fuelSettlementError(error);
  }
}

export function useFuelSettlementAccess() {
  const { data, error, isLoading } = useSWR(endpoints.access, read, { revalidateOnFocus: false });
  return useMemo(() => {
    const p = data?.rows?.permissions || {};
    return { permissions: Object.fromEntries(PERMISSION_KEYS.map((k) => [k, Boolean(p[k])])), readiness: data?.rows?.readiness || null, loading: isLoading, error };
  }, [data, error, isLoading]);
}

/** Sisa utang solar per pasangan PT dan bulan. */
export function useFuelSettlementOutstanding(enabled = true) {
  const { data, error, isLoading, mutate } = useSWR(enabled ? endpoints.outstanding : null, read, swrOptions);
  return useMemo(() => ({ pairs: data?.rows?.pairs || [], readiness: data?.rows?.readiness || null, loading: isLoading, error, refresh: mutate }), [data, error, isLoading, mutate]);
}

/** Pilihan form: sisa utang selalu ada; rekening, akun biaya, dan invoice sewa muncul setelah pasangan PT dipilih. */
export function useFuelSettlementOptions(debtor, creditor, enabled = true) {
  const { data, error, isLoading } = useSWR(enabled ? endpoints.options + buildQuery({ debtor_company: debtor, creditor_company: creditor }) : null, read, swrOptions);
  return useMemo(() => ({ options: data?.rows || null, loading: isLoading, error }), [data, error, isLoading]);
}

export function useFuelSettlementList(params = {}, enabled = true) {
  const { data, error, isLoading, mutate } = useSWR(enabled ? endpoints.key + buildQuery(params) : null, read, swrOptions);
  return useMemo(
    () => ({ rows: data?.rows || [], meta: data?.meta || { page: 1, limit: 25, total: 0, total_pages: 1 }, loading: isLoading, error, refresh: mutate }),
    [data, error, isLoading, mutate]
  );
}

/** Detail; selama jurnal masih menunggu dikirim, status dibaca ulang tiap 5 detik. */
export function useFuelSettlementDetail(id) {
  const { data, error, isLoading, mutate } = useSWR(id ? endpoints.detail(id) : null, read, {
    revalidateOnFocus: false,
    refreshInterval: (latest) => (latest?.rows?.accounting?.kode === 'MENUNGGU' ? 5000 : 0)
  });
  return useMemo(() => ({ doc: data?.rows || null, loading: isLoading, error, refresh: mutate }), [data, error, isLoading, mutate]);
}

/** Muat ulang detail di cache; dipanggil form sebelum pindah halaman agar detail tidak menampilkan revisi lama. */
export const refreshFuelSettlement = (id) => mutateCache(endpoints.detail(id));

export const saveFuelSettlement = (id, values) => (id ? request('put', endpoints.detail(id), values) : request('post', endpoints.key, values));
/** action: submit | approve | return | cancel. body: { expected_revision } (+ reason untuk return & cancel) */
export const fuelSettlementAction = (id, action, body) => request('post', endpoints.action(id, action), body);
export const deleteFuelSettlementDraft = (id, revision) => request('delete', endpoints.detail(id), { expected_revision: revision });
export const removeFuelSettlementAttachment = (id, fileId) => request('delete', endpoints.attachment(id, fileId));

export function uploadFuelSettlementAttachments(id, files) {
  const data = new FormData();
  Array.from(files || []).forEach((file) => data.append('files', file));
  return request('post', endpoints.attachments(id), data, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 120000 });
}
