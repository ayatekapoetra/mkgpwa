'use client';

import useSWR from 'swr';
import { useMemo } from 'react';
import axiosServices, { fetcher } from 'utils/axios';

export const endpoints = {
  key: '/warehouse/stokopnames',
  access: '/warehouse/stokopnames/access',
  optionsItems: '/warehouse/stokopnames/options/items',
  optionsRacks: '/warehouse/stokopnames/options/racks',
  optionsUsers: '/warehouse/stokopnames/options/users'
};

// Hak akses (sys_accesspermission) yang dibutuhkan tiap aksi dokumen.
const ACTION_PERMISSION = {
  create: 'insert',
  update: 'update',
  'request-approval': 'validate',
  approve: 'approve',
  close: 'accept',
  cancel: 'remove'
};

/**
 * Pesan error yang bisa dipahami user untuk aksi Stockopname.
 * `error` bisa berupa body JSON BE ({ message, code, errors }) hasil interceptor axios,
 * Error biasa (offline), atau AxiosError tanpa response (server tidak terjangkau).
 */
export function getStokopnameErrorMessage(error, { action, label = 'memproses aksi' } = {}) {
  const code = error?.code;
  const rawMessage = String(error?.message || error?.response?.data?.message || '').trim();

  if (code === 'FORBIDDEN' || rawMessage === 'Forbidden') {
    const perm = ACTION_PERMISSION[action];
    return `Anda tidak memiliki hak akses untuk ${label}.${perm ? `\nMinta admin mengaktifkan hak "${perm}" pada menu Stockopname di Setting Akses Menu.` : ''}`;
  }
  if (code === 'INVALID_STATUS_TRANSITION') {
    return `${rawMessage}\nStatus dokumen mungkin sudah diubah oleh user lain. Data halaman ini sudah dimuat ulang.`;
  }
  if (rawMessage.includes('rack_id') || rawMessage.includes('ER_BAD_NULL_ERROR') || rawMessage.includes('RACK_NULL')) {
    return 'Terjadi kesalahan rekap stok. Silakan hubungi administrator untuk memperbaiki data dokumen ini.';
  }
  if (rawMessage === 'Network Error' || code === 'ERR_NETWORK') {
    return 'Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.';
  }

  // Validasi (422): tampilkan maksimal 3 pesan field pertama.
  const fieldErrors = error?.errors && typeof error.errors === 'object' ? Object.values(error.errors).flat().filter(Boolean) : [];
  if (fieldErrors.length) {
    const extra = fieldErrors.length > 3 ? `\n…dan ${fieldErrors.length - 3} kesalahan lain` : '';
    return `Data belum valid:\n${fieldErrors.slice(0, 3).join('\n')}${extra}`;
  }

  return rawMessage || `Gagal ${label}. Silakan coba lagi.`;
}

const buildQueryString = (params = {}) => {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    searchParams.set(key, value);
  });
  return searchParams.toString();
};

export function useGetStokopnameAccess() {
  const { data, isLoading, error } = useSWR(endpoints.access, fetcher, {
    revalidateIfStale: true,
    revalidateOnFocus: false,
    revalidateOnReconnect: false
  });

  return useMemo(
    () => ({
      permissions: data?.data || null,
      loading: isLoading,
      error
    }),
    [data, error, isLoading]
  );
}

export function useGetStokopnames(params) {
  const query = buildQueryString(params);
  const url = query ? `${endpoints.key}?${query}` : endpoints.key;
  const { data, isLoading, error, isValidating, mutate } = useSWR([url, { skipOfflineQueue: true }], fetcher, {
    revalidateIfStale: false,
    revalidateOnFocus: false,
    revalidateOnReconnect: true
  });

  return useMemo(
    () => ({
      data: data?.data || null,
      rows: data?.data?.rows || [],
      summary: data?.data?.summary || null,
      total: data?.data?.total || 0,
      page: data?.data?.page || 1,
      perPage: data?.data?.perPage || 25,
      lastPage: data?.data?.lastPage || 1,
      dataLoading: isLoading,
      dataError: error,
      dataValidating: isValidating,
      mutate
    }),
    [data, error, isLoading, isValidating, mutate]
  );
}

export function useShowStokopname(id) {
  const { data, isLoading, error, isValidating, mutate } = useSWR(id ? `${endpoints.key}/${id}` : null, fetcher, {
    revalidateIfStale: true,
    revalidateOnFocus: true,
    revalidateOnReconnect: false
  });

  return useMemo(
    () => ({
      data: data?.data || null,
      dataLoading: isLoading,
      dataError: error,
      dataValidating: isValidating,
      mutate
    }),
    [data, error, isLoading, isValidating, mutate]
  );
}

export function useGetStokopnameRekap(id) {
  const { data, isLoading, error, isValidating, mutate } = useSWR(
    id ? `${endpoints.key}/${id}/rekap` : null,
    fetcher,
    {
      revalidateIfStale: true,
      revalidateOnFocus: true,
      revalidateOnReconnect: false
    }
  );

  return useMemo(
    () => ({
      data: data?.data || null,
      dataLoading: isLoading,
      dataError: error,
      dataValidating: isValidating,
      mutate
    }),
    [data, error, isLoading, isValidating, mutate]
  );
}

export function useGetStokopnameAudit(id) {
  const { data, isLoading, error, isValidating, mutate } = useSWR(
    id ? `${endpoints.key}/${id}/audit` : null,
    fetcher,
    {
      revalidateIfStale: true,
      revalidateOnFocus: false,
      revalidateOnReconnect: false
    }
  );

  return useMemo(
    () => ({
      data: data?.data || [],
      dataLoading: isLoading,
      dataError: error,
      dataValidating: isValidating,
      mutate
    }),
    [data, error, isLoading, isValidating, mutate]
  );
}

export async function createStokopnameDraft(payload) {
  const response = await axiosServices.post(endpoints.key, payload, { skipOfflineQueue: true });
  return response.data;
}

export async function updateStokopnameDraft(id, payload) {
  const response = await axiosServices.put(`${endpoints.key}/${id}`, payload, { skipOfflineQueue: true });
  return response.data;
}

export async function requestApprovalStokopname(id) {
  const response = await axiosServices.post(`${endpoints.key}/${id}/request-approval`, {}, { skipOfflineQueue: true });
  return response.data;
}

export async function approveStokopname(id) {
  const response = await axiosServices.post(`${endpoints.key}/${id}/approve`, {}, { skipOfflineQueue: true });
  return response.data;
}

export async function closeStokopname(id) {
  const response = await axiosServices.post(`${endpoints.key}/${id}/close`, {}, { skipOfflineQueue: true });
  return response.data;
}

/** Batalkan dokumen draft/open (stok tidak berubah, alasan wajib). */
export async function cancelStokopname(id, reason) {
  const response = await axiosServices.post(`${endpoints.key}/${id}/cancel`, { reason }, { skipOfflineQueue: true });
  return response.data;
}

export async function downloadStokopnameTemplate(params) {
  const query = new URLSearchParams();
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    query.set(key, value);
  });
  const response = await axiosServices.get(`${endpoints.key}/print-template?${query.toString()}`, {
    responseType: 'blob',
    timeout: 120000,
    skipOfflineQueue: true
  });
  return response;
}
