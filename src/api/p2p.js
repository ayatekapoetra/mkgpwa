import { useMemo } from 'react';
import useSWR from 'swr';

import axiosServices, { fetcher } from 'utils/axios';

// PRD-P2PAP-001 Tahap 2 — Tutup Selisih Kirim (FR-2.6) & posisi P2P per item PO (panel Faktur Pembelian).
export const endpoints = {
  shortClose: '/scm/short-close',
  shortCloseAccess: '/scm/short-close/access',
  shortCloseCandidates: '/scm/short-close/candidates',
  shortCloseDetail: (id) => `/scm/short-close/${id}`,
  shortCloseAction: (id, action) => `/scm/short-close/${id}/${action}`,
  shortCloseAttachments: (id) => `/scm/short-close/${id}/attachments`,
  accountingAccess: '/accounting/p2p/access',
  poItems: '/accounting/p2p/po-items',
  poItemLedger: (poitemId) => `/accounting/p2p/po-items/${poitemId}/ledger`
};

const swrOptions = { revalidateOnFocus: false, keepPreviousData: true };

export const STAGE_LABELS = {
  DO_BELUM_DIKIRIM: 'DO belum dikirim (sisa di pemasok)',
  SJ_BELUM_DITERIMA: 'Surat jalan belum diterima (hilang di jalan)'
};

export const DISPOSITION_LABELS = {
  KLAIM_EKSPEDISI: 'Klaim ke ekspedisi',
  KLAIM_PEMASOK: 'Klaim ke pemasok',
  BEBAN: 'Dibebankan (beban selisih)'
};

export const SHORT_CLOSE_STATUS = {
  DRAFT: { label: 'Draft', color: 'default' },
  DIAJUKAN: { label: 'Diajukan', color: 'warning' },
  DISETUJUI: { label: 'Disetujui', color: 'success' },
  DITOLAK: { label: 'Ditolak', color: 'error' },
  DIBATALKAN: { label: 'Dibatalkan', color: 'default' }
};

export function buildQuery(params = {}) {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') q.set(k, String(v));
  });
  const s = q.toString();
  return s ? `?${s}` : '';
}

/** Error API → Error dengan `.code` dan `.details`. */
export function p2pError(error, fallback = 'Gagal memproses permintaan') {
  const body = error?.response?.data || error;
  const diagnostic = body?.diagnostic;
  const result = new Error((typeof diagnostic?.error === 'string' && diagnostic.error) || error?.message || fallback);
  result.code = diagnostic?.code || null;
  result.details = diagnostic?.details || null;
  return result;
}

async function request(method, url, data, config = {}) {
  try {
    const options = { skipOfflineQueue: true, skipRetry: true, timeout: 60000, ...config };
    const response = method === 'get' ? await axiosServices.get(url, options) : await axiosServices[method](url, data, options);
    if (response?.data?.diagnostic?.error) throw response.data;
    return response?.data?.rows ?? null;
  } catch (error) {
    throw p2pError(error);
  }
}

function useRows(key, enabled = true) {
  const { data, error, isLoading, mutate } = useSWR(enabled ? key : null, fetcher, swrOptions);
  return useMemo(
    () => ({ rows: data?.rows ?? null, meta: data?.meta || null, totals: data?.totals || null, loading: isLoading, error: error ? p2pError(error) : null, refresh: mutate }),
    [data, error, isLoading, mutate]
  );
}

/* ---------------------------------------------------------------- Tutup Selisih Kirim ---------------------------------------------------------------- */

export function useShortCloseAccess() {
  const { rows, loading, error } = useRows(endpoints.shortCloseAccess);
  return { permissions: rows || {}, loading, error };
}

export const useShortCloseList = (params, enabled = true) => useRows(`${endpoints.shortClose}${buildQuery(params)}`, enabled);
export const useShortCloseDetail = (id) => useRows(id ? endpoints.shortCloseDetail(id) : null, Boolean(id));
export const useShortCloseCandidates = (params, enabled = true) => useRows(`${endpoints.shortCloseCandidates}${buildQuery(params)}`, enabled);

export const saveShortClose = (id, values) => (id ? request('put', endpoints.shortCloseDetail(id), values) : request('post', endpoints.shortClose, values));
export const shortCloseAction = (id, action, body = {}) => request('post', endpoints.shortCloseAction(id, action), body);

export function uploadShortCloseAttachments(id, files) {
  const form = new FormData();
  Array.from(files || []).forEach((f) => form.append('files[]', f));
  return request('post', endpoints.shortCloseAttachments(id), form, { headers: { 'Content-Type': 'multipart/form-data' } });
}

/* ------------------------------------------------- Posisi P2P per item PO (hak: menu Faktur Pembelian) ------------------------------------------------- */

export function useP2pAccountingAccess() {
  const { rows, loading, error } = useRows(endpoints.accountingAccess);
  return { permissions: rows || {}, loading, error };
}

export const useP2pPoItems = (params, enabled = true) => useRows(`${endpoints.poItems}${buildQuery(params)}`, enabled);
export const useP2pPoItemLedger = (poitemId) => useRows(poitemId ? endpoints.poItemLedger(poitemId) : null, Boolean(poitemId));
/* ---------------------------------------------------------------- format ---------------------------------------------------------------- */

export function money(value) {
  const n = Number(value || 0);
  return n.toLocaleString('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

export function qty(value) {
  const n = Number(value || 0);
  return n.toLocaleString('id-ID', { maximumFractionDigits: 4 });
}
