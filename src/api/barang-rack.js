import useSWR from 'swr';
import { useMemo } from 'react';
import axiosServices, { fetcher } from 'utils/axios';

export const endpoints = {
  key: '/master/barang-rack',
  list: '/list',
  summary: '/summary',
  gudang: '/options/gudang'
};

const swrOptions = {
  revalidateIfStale: false,
  revalidateOnFocus: false,
  revalidateOnReconnect: false,
  keepPreviousData: true
};

const toQuery = (params = {}) => {
  const clean = Object.entries(params).reduce((acc, [k, v]) => {
    if (v !== '' && v !== null && v !== undefined) acc[k] = v;
    return acc;
  }, {});
  const qs = new URLSearchParams(clean).toString();
  return qs ? `?${qs}` : '';
};

export const useGetBarangRack = (params) => {
  const url = endpoints.key + endpoints.list + toQuery(params);
  const { data, isLoading, error, isValidating, mutate } = useSWR(url, fetcher, swrOptions);

  return useMemo(
    () => ({
      barangRack: Array.isArray(data?.rows) ? data.rows : [],
      barangRackLoading: isLoading,
      barangRackError: error,
      barangRackValidating: isValidating,
      barangRackMutate: mutate,
      page: data?.page || 1,
      perPage: data?.perPage || params?.perPages || 25,
      total: data?.total ?? 0,
      lastPage: data?.lastPage || 1
    }),
    [data, error, isLoading, isValidating, mutate, params?.perPages]
  );
};

export const useBarangRackSummary = (params = {}) => {
  const url = endpoints.key + endpoints.summary + toQuery({ gudang_id: params.gudang_id });
  const { data, isLoading, error, isValidating, mutate } = useSWR(url, fetcher, swrOptions);

  return useMemo(
    () => ({
      summary: data?.rows || null,
      summaryLoading: isLoading,
      summaryError: error,
      summaryValidating: isValidating,
      summaryMutate: mutate
    }),
    [data, error, isLoading, isValidating, mutate]
  );
};

export const useBarangRackGudang = () => {
  const { data, isLoading, error } = useSWR(endpoints.key + endpoints.gudang, fetcher, {
    ...swrOptions,
    revalidateOnReconnect: true
  });

  return useMemo(
    () => ({
      gudang: Array.isArray(data?.rows) ? data.rows : [],
      gudangLoading: isLoading,
      gudangError: error
    }),
    [data, error, isLoading]
  );
};

export const useShowBarangRack = (id) => {
  const { data, isLoading, error, isValidating, mutate } = useSWR(id ? `${endpoints.key}/${id}` : null, fetcher, {
    ...swrOptions,
    keepPreviousData: false
  });

  return useMemo(
    () => ({
      barangRack: data?.rows || null,
      barangRackLoading: isLoading,
      barangRackError: error,
      barangRackValidating: isValidating,
      barangRackMutate: mutate
    }),
    [data, error, isLoading, isValidating, mutate]
  );
};

// Ambil pesan error dari format { diagnostic: { message } } BE master.
export const getBarangRackError = (err, fallback = 'Terjadi kesalahan') =>
  err?.diagnostic?.message || err?.message || fallback;

export const getBarangRackFieldErrors = (err) => err?.diagnostic?.errors || {};

// Mutasi data sengaja tidak memakai antrian offline: validasi keunikan kode
// & cek stok harus dilakukan server saat itu juga.
export const createBarangRack = (values) =>
  axiosServices({ url: `${endpoints.key}/create`, method: 'POST', data: values, skipOfflineQueue: true });

export const updateBarangRack = (id, values) =>
  axiosServices({ url: `${endpoints.key}/${id}/update`, method: 'POST', data: values, skipOfflineQueue: true });

export const destroyBarangRack = (id) =>
  axiosServices({ url: `${endpoints.key}/${id}/destroy`, method: 'POST', skipOfflineQueue: true });
