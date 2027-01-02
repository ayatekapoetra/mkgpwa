import { useMemo } from 'react';
import useSWR from 'swr';

import axiosServices, { fetcher } from 'utils/axios';

// Cashier › Pinjaman Karyawan (PRD-KSB-001 Tahap 3) — be: /pinjaman-karyawan
export const endpoints = {
  key: '/pinjaman-karyawan',
  access: '/pinjaman-karyawan/access',
  deductions: '/pinjaman-karyawan/potongan',
  deduction: (id) => `/pinjaman-karyawan/potongan/${id}`,
  options: (company) => `/pinjaman-karyawan/options?company_code=${company}`,
  detail: (id) => `/pinjaman-karyawan/${id}`,
  action: (id, action) => `/pinjaman-karyawan/${id}/${action}`
};

const PERMISSION_KEYS = ['can_read', 'can_execute', 'can_cancel'];
const EMPTY_META = { page: 1, limit: 25, total: 0, total_pages: 1, total_nilai: 0, total_sisa: 0, tabs: {} };
const swrOptions = { revalidateOnFocus: false, keepPreviousData: true };

export function buildQuery(params = {}) {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') q.set(k, String(v));
  });
  const s = q.toString();
  return s ? `?${s}` : '';
}

/** Error API → Error dengan `.code`, `.field`, dan `.errors` (pelanggaran validasi dari server). */
export function employeeLoanError(error, fallback = 'Gagal memproses pinjaman karyawan') {
  const diagnostic = (error?.response?.data || error)?.diagnostic;
  const details = diagnostic?.details;
  const result = new Error((typeof diagnostic?.error === 'string' && diagnostic.error) || error?.message || fallback);
  result.code = diagnostic?.code || null;
  result.errors = Array.isArray(details?.errors) ? details.errors : details?.field ? [{ field: details.field, message: result.message }] : [];
  return result;
}

const read = (url) => fetcher(url).catch((error) => {
  throw employeeLoanError(error, 'Gagal memuat data');
});

async function post(url, data, config = {}) {
  try {
    const response = await axiosServices.post(url, data, { skipOfflineQueue: true, skipRetry: true, timeout: 60000, ...config });
    if (response?.data?.diagnostic?.error) throw response.data;
    return { rows: response?.data?.rows ?? null, warnings: response?.data?.warnings || [] };
  } catch (error) {
    throw employeeLoanError(error);
  }
}

/** `active` = kasbon karyawan sudah tercatat otomatis; dipakai juga Pengajuan Dana untuk mengingatkan pencatatan ganda. */
export function useEmployeeLoanAccess() {
  const { data, error, isLoading } = useSWR(endpoints.access, read, { revalidateOnFocus: false });
  return useMemo(() => {
    const p = data?.rows?.permissions || {};
    return { permissions: Object.fromEntries(PERMISSION_KEYS.map((k) => [k, Boolean(p[k])])), readiness: data?.rows?.readiness || null, active: Boolean(data?.rows?.kasbon_aktif), loading: isLoading, error };
  }, [data, error, isLoading]);
}

/** `meta.tabs` = jumlah pinjaman per tab; `total_nilai` dan `total_sisa` dihitung untuk seluruh isi tab, bukan satu halaman. */
export function useEmployeeLoanList(params = {}, enabled = true) {
  const { data, error, isLoading, mutate } = useSWR(enabled ? endpoints.key + buildQuery(params) : null, read, swrOptions);
  return useMemo(() => ({ rows: data?.rows || [], meta: data?.meta || EMPTY_META, loading: isLoading, error, refresh: mutate }), [data, error, isLoading, mutate]);
}

/** Selama jurnal atau kabar ke hrisapp masih dikirim, detail dibaca ulang tiap 5 detik. */
const masihDikirim = (doc) => [...(doc?.mutasi || []), ...(doc?.potongan_gaji || [])].some((m) => m.jurnal?.kode === 'MENUNGGU') || (doc?.kabar || []).some((k) => k.status === 'PENDING' && !k.last_error);

export function useEmployeeLoanDetail(id) {
  const { data, error, isLoading, mutate } = useSWR(id ? endpoints.detail(id) : null, read, {
    revalidateOnFocus: false,
    refreshInterval: (latest) => (masihDikirim(latest?.rows) ? 5000 : 0)
  });
  return useMemo(() => ({ doc: data?.rows || null, loading: isLoading, error, refresh: mutate }), [data, error, isLoading, mutate]);
}

/** Potongan gaji: satu dokumen per PT per periode gaji. `meta.ready` = false selama skrip database Tahap 4 belum dijalankan. */
export function useEmployeeLoanDeductions(params = {}, enabled = true) {
  const { data, error, isLoading, mutate } = useSWR(enabled ? endpoints.deductions + buildQuery(params) : null, read, {
    ...swrOptions,
    refreshInterval: (latest) => ((latest?.rows || []).some((p) => p.jurnal?.kode === 'MENUNGGU') ? 5000 : 0)
  });
  return useMemo(() => ({ rows: data?.rows || [], meta: data?.meta || { ...EMPTY_META, ready: true }, loading: isLoading, error, refresh: mutate }), [data, error, isLoading, mutate]);
}

export function useEmployeeLoanDeduction(id) {
  const { data, error, isLoading } = useSWR(id ? endpoints.deduction(id) : null, read, { revalidateOnFocus: false });
  return useMemo(() => ({ doc: data?.rows || null, loading: isLoading, error }), [data, error, isLoading]);
}

/** Kas & bank milik PT pemberi kasbon beserta saldo kasir dan akun mkgkeu-nya. */
export function useEmployeeLoanWallets(company, enabled = true) {
  const { data, error, isLoading } = useSWR(enabled && company ? endpoints.options(company) : null, read, { revalidateOnFocus: false });
  return useMemo(() => ({ wallets: data?.rows?.wallets || [], loading: isLoading, error }), [data, error, isLoading]);
}

/** action: cairkan | pelunasan. Bukti dikirim bersama isiannya, jadi uang tidak pernah tercatat tanpa bukti. */
export function submitEmployeeLoanMoney(id, action, values, files) {
  const data = new FormData();
  Object.entries(values).forEach(([k, v]) => data.append(k, v === null || v === undefined ? '' : String(v)));
  Array.from(files || []).forEach((file) => data.append('files', file));
  return post(endpoints.action(id, action), data, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 120000 });
}

/** action: kembalikan | batalkan-pencairan | pelunasan/{mutasiId}/batalkan | kirim-kabar */
export const employeeLoanAction = (id, action, body = {}) => post(endpoints.action(id, action), body);
