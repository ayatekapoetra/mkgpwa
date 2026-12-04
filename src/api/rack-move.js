'use client';

import useSWR from 'swr';
import { useMemo } from 'react';
import axiosServices, { fetcher } from 'utils/axios';

export const endpoints = {
  key: '/warehouse/rack-moves',
  access: '/warehouse/rack-moves/access',
  optionsItems: '/warehouse/rack-moves/options/items',
  optionsRacks: '/warehouse/rack-moves/options/racks',
  optionsRackContents: '/warehouse/rack-moves/options/rack-contents'
};

const swrOptions = { revalidateIfStale: true, revalidateOnFocus: false, revalidateOnReconnect: false };

export const buildQueryString = (params = {}) => {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    searchParams.set(key, value);
  });
  return searchParams.toString();
};

const withQuery = (url, params) => {
  const query = buildQueryString(params);
  return query ? `${url}?${query}` : url;
};

export function useGetRackMoveAccess() {
  const { data, isLoading, error } = useSWR(endpoints.access, fetcher, swrOptions);
  return useMemo(() => ({ permissions: data?.data || null, loading: isLoading, error }), [data, error, isLoading]);
}

export function useGetRackMoves(params) {
  const url = withQuery(endpoints.key, params);
  const { data, isLoading, error, isValidating, mutate } = useSWR(url, fetcher, swrOptions);
  return useMemo(
    () => ({ data: data?.data || null, dataLoading: isLoading, dataError: error, dataValidating: isValidating, mutate }),
    [data, error, isLoading, isValidating, mutate]
  );
}

export function useShowRackMove(id) {
  const { data, isLoading, error, mutate } = useSWR(id ? `${endpoints.key}/${id}` : null, fetcher, swrOptions);
  return useMemo(() => ({ data: data?.data || null, dataLoading: isLoading, dataError: error, mutate }), [data, error, isLoading, mutate]);
}

const getData = async (url, params) => {
  const response = await axiosServices.get(withQuery(url, params), { skipOfflineQueue: true });
  return response.data?.data || [];
};

export const fetchRackMoveItems = (params) => getData(endpoints.optionsItems, params);
export const fetchRackMoveRacks = (params) => getData(endpoints.optionsRacks, params);
export const fetchRackContents = (params) => getData(endpoints.optionsRackContents, params);

export async function createRackMove(payload) {
  const response = await axiosServices.post(endpoints.key, payload, { skipOfflineQueue: true });
  if (!response.data?.success) throw new Error(response.data?.message || 'Pindah rack gagal disimpan');
  return response.data;
}

export async function voidRackMove(id, reason) {
  const response = await axiosServices.post(`${endpoints.key}/${id}/void`, { reason }, { skipOfflineQueue: true });
  if (!response.data?.success) throw new Error(response.data?.message || 'Void pindah rack gagal');
  return response.data;
}

/** Pesan error dari respons API (409/422) atau Error biasa. */
export const errorMessage = (error, fallback) => error?.response?.data?.message || error?.message || fallback;
