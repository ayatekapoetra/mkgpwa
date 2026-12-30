import { useMemo } from 'react';
import useSWR from 'swr';

import axiosServices, { fetcher } from 'utils/axios';

// Cashier › Invoice Eksternal (hutang mitra eksternal) — be: /ap-ext/invoices (APEXT-001 CONTRACT §3)
export const endpoints = {
  key: '/ap-ext/invoices',
  access: '/ap-ext/invoices/access',
  options: '/ap-ext/invoices/options',
  summary: '/ap-ext/invoices/summary',
  preview: '/ap-ext/invoices/preview',
  // PRD-P2PAP-001 Tahap 1: PO pemasok yang fakturnya belum punya Invoice Masukan aktif.
  poCandidates: '/ap-ext/invoices/po-candidates',
  // PRD-APEXT-002: faktur Pengajuan Dana metode kredit (pemasok) yang menunggu invoice resmi.
  pdCandidates: '/ap-ext/invoices/pd-candidates',
  // FUEL-ACC-001: penerimaan solar terverifikasi yang belum ditagih, per pemasok + PT.
  fuelCandidates: '/ap-ext/invoices/fuel-candidates',
  detail: (id) => `/ap-ext/invoices/${id}`,
  action: (id, action) => `/ap-ext/invoices/${id}/${action}`,
  attachments: (id) => `/ap-ext/invoices/${id}/attachments`,
  attachment: (id, fileId) => `/ap-ext/invoices/${id}/attachments/${fileId}`,
  histories: (id) => `/ap-ext/invoices/${id}/histories`
};

const permissionDefaults = {
  can_read: false,
  can_create: false,
  can_update: false,
  can_approve: false,
  can_cancel_draft: false,
  can_cancel_approved: false
};

const swrOptions = { revalidateOnFocus: false, keepPreviousData: true };

function buildQuery(params = {}) {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') q.set(k, String(v));
  });
  const s = q.toString();
  return s ? `?${s}` : '';
}

/** Error API → Error dengan `.code` dan `.errors` (daftar pelanggaran validasi dari server). */
export function invoiceEksternalError(error, fallback = 'Gagal memproses Invoice Masukan') {
  const body = error?.response?.data || error;
  const diagnostic = body?.diagnostic;
  const result = new Error((typeof diagnostic?.error === 'string' && diagnostic.error) || error?.message || fallback);
  result.code = diagnostic?.code || null;
  result.details = diagnostic?.details || null;
  result.errors = Array.isArray(diagnostic?.details?.errors) ? diagnostic.details.errors : [];
  return result;
}

async function request(method, url, data, config = {}) {
  try {
    const options = { skipOfflineQueue: true, skipRetry: true, timeout: 60000, ...config };
    const response = method === 'delete' ? await axiosServices.delete(url, options) : await axiosServices[method](url, data, options);
    if (response?.data?.diagnostic?.error) throw response.data;
    return response?.data?.rows ?? null;
  } catch (error) {
    throw invoiceEksternalError(error);
  }
}

// --- Hooks -----------------------------------------------------------------

export function useInvoiceEksternalAccess() {
  const { data, error, isLoading, mutate } = useSWR(endpoints.access, fetcher, { revalidateOnFocus: false });
  return useMemo(() => {
    const root = data?.rows || {};
    const p = root.permissions || {};
    return {
      permissions: Object.fromEntries(Object.keys(permissionDefaults).map((k) => [k, Boolean(p[k])])),
      userId: root.user_id || null,
      usertype: root.usertype || '',
      source: root.source || '',
      loading: isLoading,
      error,
      refresh: mutate
    };
  }, [data, error, isLoading, mutate]);
}

export function useInvoiceEksternalOptions(bisnisId, enabled = true) {
  const { data, error, isLoading } = useSWR(enabled ? endpoints.options + buildQuery({ bisnis_id: bisnisId }) : null, fetcher, swrOptions);
  return useMemo(() => ({ options: data?.rows || null, loading: isLoading, error }), [data, error, isLoading]);
}

/** Kandidat PO untuk Invoice Masukan (jenis PEMBELIAN_PO). params: { bisnis_id, pemasok_id, search, po_id } */
export function useInvoiceEksternalList(params = {}, enabled = true) {
  const { data, error, isLoading, mutate } = useSWR(enabled ? endpoints.key + buildQuery(params) : null, fetcher, swrOptions);
  return useMemo(
    () => ({
      rows: data?.rows || [],
      meta: data?.meta || { page: 1, perPage: 25, total: 0, total_pages: 1 },
      loading: isLoading,
      error,
      refresh: mutate
    }),
    [data, error, isLoading, mutate]
  );
}

export function useInvoiceEksternalSummary(params = {}, enabled = true) {
  const { data, error, isLoading, mutate } = useSWR(enabled ? endpoints.summary + buildQuery(params) : null, fetcher, swrOptions);
  return useMemo(() => ({ summary: data?.rows || null, loading: isLoading, error, refresh: mutate }), [data, error, isLoading, mutate]);
}

export function useInvoiceEksternalDetail(id) {
  const { data, error, isLoading, mutate } = useSWR(id ? endpoints.detail(id) : null, fetcher, swrOptions);
  return useMemo(() => ({ invoice: data?.rows || null, loading: isLoading, error, refresh: mutate }), [data, error, isLoading, mutate]);
}

export function useInvoiceEksternalHistories(id) {
  const { data, error, isLoading, mutate } = useSWR(id ? endpoints.histories(id) : null, fetcher, swrOptions);
  return useMemo(() => ({ rows: data?.rows || [], loading: isLoading, error, refresh: mutate }), [data, error, isLoading, mutate]);
}

/** FUEL-ACC-001 — penerimaan solar yang menunggu tagihan (jenis PEMBELIAN_BBM). `search` = no penerimaan, no PO, nama pemasok. */
export function useInvoiceMasukanFuelCandidates(params = {}, enabled = true) {
  const { data, error, isLoading } = useSWR(enabled ? endpoints.fuelCandidates + buildQuery(params) : null, fetcher, swrOptions);
  return useMemo(
    () => ({ rows: data?.rows || [], loading: isLoading, error: error ? invoiceEksternalError(error, 'Gagal memuat penerimaan solar') : null }),
    [data, error, isLoading]
  );
}

// --- Aksi ------------------------------------------------------------------

/**
 * PRD-P2PAP-001 Tahap 1 — cari PO untuk Invoice Masukan PEMBELIAN_PO (tombol Cari / Enter).
 * `search` = no PO (juga no faktur, pemasok, nama/kode/part number barang); PT & pemasok opsional.
 */
export async function searchInvoiceMasukanPo(params = {}) {
  try {
    const response = await axiosServices.get(endpoints.poCandidates + buildQuery(params), { skipOfflineQueue: true, skipRetry: true, timeout: 60000 });
    if (response?.data?.diagnostic?.error) throw response.data;
    return response?.data?.rows || [];
  } catch (error) {
    throw invoiceEksternalError(error);
  }
}

/**
 * PRD-APEXT-002 — cari faktur Pengajuan Dana metode kredit untuk Invoice Masukan PENGAJUAN_DANA.
 * `search` = no PD, no faktur, narasi PD, atau nama/kode pemasok.
 */
export async function searchInvoiceMasukanPd(params = {}) {
  try {
    const response = await axiosServices.get(endpoints.pdCandidates + buildQuery(params), { skipOfflineQueue: true, skipRetry: true, timeout: 60000 });
    if (response?.data?.diagnostic?.error) throw response.data;
    return response?.data?.rows || [];
  } catch (error) {
    throw invoiceEksternalError(error);
  }
}

export const previewInvoiceEksternal = (values) => request('post', endpoints.preview, values);
export const saveInvoiceEksternal = (id, values) => (id ? request('put', endpoints.detail(id), values) : request('post', endpoints.key, values));
/** action: submit | return | reject | approve | cancel. body: { expected_revision, reason? } */
export const invoiceEksternalAction = (id, action, body) => request('post', endpoints.action(id, action), body);
export const removeInvoiceEksternalAttachment = (id, fileId) => request('delete', endpoints.attachment(id, fileId));

export function uploadInvoiceEksternalAttachments(id, kategori, files) {
  const data = new FormData();
  data.append('kategori', kategori);
  Array.from(files || []).forEach((file) => data.append('files', file));
  return request('post', endpoints.attachments(id), data, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 120000 });
}
