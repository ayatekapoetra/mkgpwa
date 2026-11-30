import useSWR from 'swr';
import { useMemo } from 'react';
import axiosServices, { fetcher } from 'utils/axios';

// Master Akun Bank (mas_banks) & Akun Kas (mas_kas) — backend: be/start/routes.js /master/akun-bank|akun-kas
export const AKUN_TYPES = {
  bank: {
    key: '/master/akun-bank',
    path: '/akun-bank',
    title: 'Akun Bank',
    filterKey: 'mkg_filter_master_akun_bank'
  },
  kas: {
    key: '/master/akun-kas',
    path: '/akun-kas',
    title: 'Akun Kas',
    filterKey: 'mkg_filter_master_akun_kas'
  }
};

const swrOptions = {
  revalidateIfStale: false,
  revalidateOnFocus: false,
  revalidateOnReconnect: false
};

const toQuery = (params = {}) => {
  const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined));
  const qs = new URLSearchParams(clean).toString();
  return qs ? `?${qs}` : '';
};

export const errorMessage = (err, fallback = 'Gagal mengirim data') =>
  err?.diagnostic?.message || err?.message || fallback;

export const useGetAkunKasBank = (type, params) => {
  const cfg = AKUN_TYPES[type];
  // Backend menganggap aktif kosong = hanya aktif; pilihan "Semua" dikirim sebagai ALL.
  const query = toQuery({ ...params, aktif: params?.aktif || 'ALL' });
  const { data, isLoading, error, isValidating, mutate } = useSWR(`${cfg.key}/list${query}`, fetcher, {
    ...swrOptions,
    keepPreviousData: true
  });

  return useMemo(() => {
    const payload = data?.rows || {};
    return {
      akun: { ...payload, rows: Array.isArray(payload.data) ? payload.data : [] },
      akunVerified: payload.keu_coa_verified !== false,
      akunPermissions: data?.permissions || null,
      akunLoading: isLoading,
      akunError: error,
      akunValidating: isValidating,
      akunMutate: mutate
    };
  }, [data, error, isLoading, isValidating, mutate]);
};

export const useShowAkunKasBank = (type, id) => {
  const cfg = AKUN_TYPES[type];
  const { data, isLoading, error, mutate } = useSWR(id ? `${cfg.key}/${id}` : null, fetcher, swrOptions);

  return useMemo(
    () => ({
      akun: data?.rows || null,
      akunPermissions: data?.permissions || null,
      akunLoading: isLoading,
      akunError: error,
      akunMutate: mutate
    }),
    [data, error, isLoading, mutate]
  );
};

export const useAkunKasBankAccess = (type) => {
  const cfg = AKUN_TYPES[type];
  const { data, isLoading } = useSWR(`${cfg.key}/access`, fetcher, swrOptions);
  return useMemo(() => ({ access: data?.rows || null, accessLoading: isLoading }), [data, isLoading]);
};

export const useKeuCoaOptions = (type, bisnisId) => {
  const cfg = AKUN_TYPES[type];
  const { data, isLoading, error } = useSWR(bisnisId ? `${cfg.key}/keu-coas${toQuery({ bisnis_id: bisnisId })}` : null, fetcher, swrOptions);
  return useMemo(
    () => ({
      keuCoas: Array.isArray(data?.rows) ? data.rows : [],
      keuCoaVerified: data ? data.verified !== false : true,
      keuCoaLoading: isLoading,
      keuCoaError: error
    }),
    [data, error, isLoading]
  );
};

export const saveAkunKasBank = async (type, id, values) => {
  const cfg = AKUN_TYPES[type];
  const response = await axiosServices({
    url: id ? `${cfg.key}/${id}/update` : `${cfg.key}/create`,
    method: 'POST',
    data: values,
    headers: { 'Content-Type': 'application/json' },
    skipOfflineQueue: true
  });
  return response.data;
};

/** Status mapping di mkgkeu per bank/kas (field `keu_mapping.status` dari list/show). */
export const KEU_MAPPING_STATUS = {
  MAPPED: { label: 'Aktif di KEU', color: 'success' },
  OUT_OF_SYNC: { label: 'Perlu sinkron', color: 'warning' },
  PENDING_APPROVAL: { label: 'Belum tersinkron', color: 'warning' },
  MAPPED_INACTIVE: { label: 'Mapping nonaktif', color: 'error' },
  NO_CODE: { label: 'Belum diisi', color: 'warning' },
  NOT_INTEGRATED: { label: 'Tidak terhubung KEU', color: 'secondary' },
  UNVERIFIED: { label: 'Belum diverifikasi', color: 'info' }
};

/** Sinkron ulang mapping KEU satu bank/kas (peran akuntansi). */
export const syncAkunKeu = async (type, id) => {
  const cfg = AKUN_TYPES[type];
  const response = await axiosServices({ url: `${cfg.key}/${id}/keu-sync`, method: 'POST', skipOfflineQueue: true });
  return response.data;
};

/** Sinkron semua bank/kas (opsional per unit bisnis) ke mapping KEU (peran akuntansi). */
export const syncAllAkunKeu = async (type, bisnisId) => {
  const cfg = AKUN_TYPES[type];
  const response = await axiosServices({
    url: `${cfg.key}/keu-sync-all${toQuery({ bisnis_id: bisnisId })}`,
    method: 'POST',
    skipOfflineQueue: true
  });
  return response.data;
};

/** Ringkasan hasil sinkron (`keu_sync` dari respons simpan/sinkron) untuk notifikasi. */
export const keuSyncNotice = (keuSync) => {
  if (!keuSync) return null;
  if (keuSync.status === 'FAILED') return { color: 'warning', message: `Sinkron mapping KEU gagal: ${keuSync.message}` };
  if (keuSync.status === 'SYNCED' && keuSync.message) return { color: 'success', message: keuSync.message };
  if (keuSync.status === 'SKIPPED' && keuSync.message) return { color: 'info', message: keuSync.message };
  return null;
};
