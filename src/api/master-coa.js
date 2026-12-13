import useSWR from 'swr';
import { useMemo } from 'react';
import axiosServices, { fetcher } from 'utils/axios';

// Master > Coa (acc_coas) + pemetaan langsung ke COA mkgkeu — backend: be/start/routes.js /master/coa
export const COA_KEY = '/master/coa';
export const COA_PATH = '/coa';
export const COA_FILTER_KEY = 'mkg_filter_master_coa';

const swrOptions = { revalidateIfStale: false, revalidateOnFocus: false, revalidateOnReconnect: false };

const toQuery = (params = {}) => {
  const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined));
  const qs = new URLSearchParams(clean).toString();
  return qs ? `?${qs}` : '';
};

export const errorMessage = (err, fallback = 'Gagal mengirim data') => err?.diagnostic?.message || err?.message || fallback;

/** Status pemetaan COA mkgapp → COA mkgkeu (field `keu_mapping_status`). */
export const COA_MAPPING_STATUS = {
  VALID: { label: 'Terpetakan', color: 'success', hint: 'Akun mkgkeu ditemukan, aktif, dan tipenya sesuai.' },
  KOSONG: { label: 'Belum dipetakan', color: 'warning', hint: 'Belum ada akun mkgkeu. Transaksi dengan COA ini tidak bisa dijurnal otomatis.' },
  TIDAK_DITEMUKAN: { label: 'Akun tidak ada', color: 'error', hint: 'Kode akun mkgkeu tidak ada di COA perusahaan ini.' },
  TIDAK_AKTIF: { label: 'Akun nonaktif', color: 'error', hint: 'Akun mkgkeu nonaktif atau bukan akun posting.' },
  TIPE_BEDA: { label: 'Tipe tidak sesuai', color: 'error', hint: 'Tipe akun mkgkeu berbeda dengan tipe COA ini.' },
  NOT_INTEGRATED: { label: 'Tidak terhubung', color: 'secondary', hint: 'Unit bisnis ini belum memiliki COA di mkgkeu.' },
  BELUM_DIVERIFIKASI: { label: 'Belum diverifikasi', color: 'info', hint: 'Tabel COA mkgkeu tidak tersedia di server ini.' }
};

export const MAPPING_FILTERS = [
  { key: '', label: 'Semua status' },
  { key: 'terpetakan', label: 'Terpetakan' },
  { key: 'kosong', label: 'Belum dipetakan' },
  { key: 'bermasalah', label: 'Bermasalah' }
];

export const useCoaList = (params) => {
  const { data, isLoading, error, isValidating, mutate } = useSWR(`${COA_KEY}/list${toQuery(params)}`, fetcher, {
    ...swrOptions,
    keepPreviousData: true
  });
  return useMemo(() => {
    const payload = data?.rows || {};
    return {
      coas: Array.isArray(payload.data) ? payload.data : [],
      page: payload.page || 1,
      lastPage: payload.lastPage || 1,
      total: payload.total || 0,
      perPage: payload.perPage || params?.perPages || 50,
      summary: payload.summary || null,
      verified: payload.keu_coa_verified !== false,
      coaLoading: isLoading,
      coaValidating: isValidating,
      coaError: error,
      coaMutate: mutate
    };
  }, [data, error, isLoading, isValidating, mutate, params?.perPages]);
};

export const useCoa = (id) => {
  const { data, isLoading, error, mutate } = useSWR(id ? `${COA_KEY}/${id}` : null, fetcher, swrOptions);
  return useMemo(() => ({ coa: data?.rows || null, coaLoading: isLoading, coaError: error, coaMutate: mutate }), [data, error, isLoading, mutate]);
};

export const useCoaAccess = () => {
  const { data, isLoading } = useSWR(`${COA_KEY}/access`, fetcher, swrOptions);
  return useMemo(() => ({ access: data?.rows || null, accessLoading: isLoading }), [data, isLoading]);
};

export const useCoaMeta = (bisnisId) => {
  const { data, isLoading } = useSWR(`${COA_KEY}/meta${toQuery({ bisnis_id: bisnisId })}`, fetcher, swrOptions);
  return useMemo(
    () => ({
      meta: data?.rows || { tipes: [], groups: [], reffs: [], integrated_bisnis_ids: [], keu_coa_verified: true },
      metaLoading: isLoading
    }),
    [data, isLoading]
  );
};

/** Akun mkgkeu aktif & postable pada unit bisnis, difilter tipe sesuai COA mkgapp. */
export const useKeuCoaChoices = (bisnisId, coaTipe) => {
  const key = bisnisId ? `${COA_KEY}/keu-coas${toQuery({ bisnis_id: bisnisId, coa_tipe: coaTipe })}` : null;
  const { data, isLoading } = useSWR(key, fetcher, swrOptions);
  return useMemo(
    () => ({ choices: Array.isArray(data?.rows) ? data.rows : [], choicesVerified: data ? data.verified !== false : true, choicesLoading: isLoading }),
    [data, isLoading]
  );
};

/** Saran akun mkgkeu dari kemiripan nama. */
export const useKeuCoaSuggestions = (bisnisId, coaTipe, coaName) => {
  const name = (coaName || '').trim();
  const key = bisnisId && coaTipe && name.length >= 2 ? `${COA_KEY}/suggest${toQuery({ bisnis_id: bisnisId, coa_tipe: coaTipe, coa_name: name })}` : null;
  const { data, isLoading } = useSWR(key, fetcher, { ...swrOptions, keepPreviousData: true });
  return useMemo(() => ({ suggestions: Array.isArray(data?.rows) ? data.rows : [], suggestionsLoading: isLoading }), [data, isLoading]);
};

export const saveCoa = async (id, values) => {
  const response = await axiosServices({
    url: id ? `${COA_KEY}/${id}/update` : `${COA_KEY}/create`,
    method: 'POST',
    data: values,
    headers: { 'Content-Type': 'application/json' },
    skipOfflineQueue: true
  });
  return response.data;
};
