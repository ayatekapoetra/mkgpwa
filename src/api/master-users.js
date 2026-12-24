import useSWR from 'swr';
import { useMemo } from 'react';
import axiosServices, { fetcher } from 'utils/axios';

// Master > Users (users + usr_profiles + usr_bisnis_units) — backend: be/start/routes.js /master/users
export const USERS_KEY = '/master/users';
export const USERS_PATH = '/users';
export const USERS_FILTER_KEY = 'mkg_filter_master_users';

export const JENKEL_OPTIONS = [
  { value: 'm', label: 'Laki-laki' },
  { value: 'f', label: 'Perempuan' }
];

const swrOptions = { revalidateIfStale: false, revalidateOnFocus: false, revalidateOnReconnect: false };

const toQuery = (params = {}) => {
  const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined));
  const qs = new URLSearchParams(clean).toString();
  return qs ? `?${qs}` : '';
};

export const errorMessage = (err, fallback = 'Gagal mengirim data') => err?.diagnostic?.message || err?.message || fallback;

/** Error per kolom dari backend ({ field: [pesan] }) → { field: 'pesan' }. */
export const fieldErrors = (err) =>
  Object.fromEntries(Object.entries(err?.diagnostic?.errors || {}).map(([k, v]) => [k, Array.isArray(v) ? v[0] : String(v)]));

export const useUserList = (params) => {
  const { data, isLoading, error, isValidating, mutate } = useSWR(`${USERS_KEY}/list${toQuery(params)}`, fetcher, {
    ...swrOptions,
    keepPreviousData: true
  });
  return useMemo(() => {
    const payload = data?.rows || {};
    return {
      users: Array.isArray(payload.data) ? payload.data : [],
      page: payload.page || 1,
      lastPage: payload.lastPage || 1,
      total: payload.total || 0,
      perPage: payload.perPage || params?.perPages || 25,
      usersLoading: isLoading,
      usersValidating: isValidating,
      usersError: error,
      usersMutate: mutate
    };
  }, [data, error, isLoading, isValidating, mutate, params?.perPages]);
};

export const useUserDetail = (id) => {
  const { data, isLoading, error, mutate } = useSWR(id ? `${USERS_KEY}/${id}` : null, fetcher, swrOptions);
  return useMemo(() => ({ user: data?.rows || null, userLoading: isLoading, userError: error, userMutate: mutate }), [data, error, isLoading, mutate]);
};

export const useUserAccess = () => {
  const { data, isLoading } = useSWR(`${USERS_KEY}/access`, fetcher, swrOptions);
  return useMemo(() => ({ access: data?.rows || null, accessLoading: isLoading }), [data, isLoading]);
};

export const useUserMeta = () => {
  const { data, isLoading } = useSWR(`${USERS_KEY}/meta`, fetcher, swrOptions);
  return useMemo(
    () => ({ meta: data?.rows || { usertypes: [], bisnis_units: [], default_reset_password: 'mrt123' }, metaLoading: isLoading }),
    [data, isLoading]
  );
};

/** Karyawan aktif yang belum terhubung ke user (untuk tambah user). */
export const useKaryawanOptions = (search, enabled = true) => {
  const { data, isLoading } = useSWR(enabled ? `${USERS_KEY}/karyawan-options${toQuery({ search })}` : null, fetcher, {
    ...swrOptions,
    keepPreviousData: true
  });
  return useMemo(() => ({ karyawans: Array.isArray(data?.rows) ? data.rows : [], karyawansLoading: isLoading }), [data, isLoading]);
};

export const checkUsername = async (username, excludeId) => {
  const response = await axiosServices.get(`${USERS_KEY}/check-username${toQuery({ username, exclude_id: excludeId })}`, { skipOfflineQueue: true });
  return response.data?.rows || { available: true };
};

/** Tambah user; password kosong → password awal default (dikembalikan di rows.initial_password). */
export const createUser = async (values) => {
  const response = await axiosServices({
    url: `${USERS_KEY}/create`,
    method: 'POST',
    data: values,
    headers: { 'Content-Type': 'application/json' },
    skipOfflineQueue: true
  });
  return response.data?.rows;
};

export const updateUser = async (id, values) => {
  const response = await axiosServices({
    url: `${USERS_KEY}/${id}/update`,
    method: 'POST',
    data: values,
    headers: { 'Content-Type': 'application/json' },
    skipOfflineQueue: true
  });
  return response.data;
};

export const resetUserPassword = async (id) => {
  const response = await axiosServices({ url: `${USERS_KEY}/${id}/reset-password`, method: 'POST', skipOfflineQueue: true });
  return response.data?.rows;
};
