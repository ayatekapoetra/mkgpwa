import useSWR from 'swr';
import { useMemo } from 'react';

// UTIL
import axiosServices, { fetcher } from 'utils/axios';

// Master Mitra Bisnis (mas_partner) — be: /master/mitra-bisnis (APEXT-001 CONTRACT §2)
export const endpoints = {
  key: '/master/mitra-bisnis',
  list: '/list', // opsi (bentuk lama) — OptionMitraBisnis & form equipment
  access: '/master/mitra-bisnis/access',
  detail: (id) => `/master/mitra-bisnis/${id}`,
  equipments: (id) => `/master/mitra-bisnis/${id}/equipments`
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

/** Error API (amplop diagnostic) → Error dengan `.code` & `.details`. */
export function mitraError(error, fallback = 'Gagal memproses mitra') {
  const body = error?.response?.data || error;
  const diagnostic = body?.diagnostic;
  const result = new Error((typeof diagnostic?.error === 'string' && diagnostic.error) || error?.message || fallback);
  result.code = diagnostic?.code || null;
  result.details = diagnostic?.details || null;
  return result;
}

async function request(method, url, data) {
  try {
    const options = { skipOfflineQueue: true, skipRetry: true };
    const response = method === 'delete' ? await axiosServices.delete(url, options) : await axiosServices[method](url, data, options);
    if (response?.data?.diagnostic?.error) throw response.data;
    return response?.data?.rows ?? null;
  } catch (error) {
    throw mitraError(error);
  }
}

/** Opsi mitra aktif (bentuk lama). `params` opsional: kategori, exclude_internal=Y, with_rekening=Y. */
export const useMitraBisnis = (params = null) => {
  const key = endpoints.key + endpoints.list + (params ? buildQuery(params) : '');
  const { data, isLoading, error, isValidating } = useSWR(key, fetcher, {
    revalidateIfStale: false,
    revalidateOnFocus: false,
    revalidateOnReconnect: false
  });

  const memoizedValue = useMemo(
    () => ({
      data: data?.rows,
      dataLoading: isLoading,
      dataError: error,
      dataValidating: isValidating,
      dataEmpty: !isLoading && !data?.rows?.length
    }),
    [data, error, isLoading, isValidating]
  );

  return memoizedValue;
};

export function useMitraBisnisAccess() {
  const { data, error, isLoading, mutate } = useSWR(endpoints.access, fetcher, { revalidateOnFocus: false });
  return useMemo(() => {
    const p = data?.rows?.permissions || {};
    return {
      permissions: {
        can_read: Boolean(p.can_read),
        can_create: Boolean(p.can_create),
        can_update: Boolean(p.can_update),
        can_deactivate: Boolean(p.can_deactivate)
      },
      loading: isLoading,
      error,
      refresh: mutate
    };
  }, [data, error, isLoading, mutate]);
}

export function useMitraBisnisList(params = {}, enabled = true) {
  const key = enabled ? endpoints.key + buildQuery(params) : null;
  const { data, error, isLoading, mutate } = useSWR(key, fetcher, swrOptions);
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

export function useMitraBisnisDetail(id) {
  const { data, error, isLoading, mutate } = useSWR(id ? endpoints.detail(id) : null, fetcher, swrOptions);
  return useMemo(() => ({ mitra: data?.rows || null, loading: isLoading, error, refresh: mutate }), [data, error, isLoading, mutate]);
}

export function useMitraEquipments(id, params = {}) {
  const { data, error, isLoading } = useSWR(id ? endpoints.equipments(id) + buildQuery(params) : null, fetcher, swrOptions);
  return useMemo(() => ({ rows: data?.rows || [], loading: isLoading, error }), [data, error, isLoading]);
}

export const saveMitraBisnis = (id, values) => (id ? request('put', endpoints.detail(id), values) : request('post', endpoints.key, values));
export const deactivateMitraBisnis = (id) => request('delete', endpoints.detail(id));
