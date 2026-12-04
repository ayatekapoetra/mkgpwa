import useSWR from 'swr';
import { useMemo } from 'react';
import axiosServices, { fetcher } from 'utils/axios';

// Fuel Management › Master (PRD-FUEL-001) — backend: /api/fuel-management/master/*
// Respons: { diagnostic: { error, message }, rows }
export const FUEL_BASE = '/fuel-management/master';

const swrOptions = { revalidateOnFocus: false, revalidateOnReconnect: false };

export const toQuery = (params = {}) => {
  const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined));
  const qs = new URLSearchParams(clean).toString();
  return qs ? `?${qs}` : '';
};

export const errorMessage = (err, fallback = 'Gagal mengirim data') =>
  err?.response?.data?.diagnostic?.message || err?.diagnostic?.message || err?.message || fallback;

// Detail error per kolom dari BE (diagnostic.errors / rows.errors) bila ada: { field: message }.
export const fieldErrors = (err) => {
  const src = err?.response?.data?.diagnostic?.errors || err?.response?.data?.errors || {};
  if (Array.isArray(src)) return Object.fromEntries(src.filter((e) => e?.field).map((e) => [e.field, e.message]));
  return src && typeof src === 'object' ? src : {};
};

// Normalisasi list: rows bisa array, atau { data, total, page, lastPage } (paginator Adonis).
export const normalizeList = (payload, perPage = 25) => {
  const rows = payload?.rows;
  const meta = payload?.meta || rows?.meta || {};
  const list = Array.isArray(rows) ? rows : Array.isArray(rows?.data) ? rows.data : [];
  const total = Number(meta.total ?? rows?.total ?? payload?.total ?? list.length) || 0;
  const per = Number(meta.perPage ?? meta.per_page ?? rows?.perPage ?? perPage) || perPage;
  const lastPage = Number(meta.lastPage ?? meta.last_page ?? rows?.lastPage ?? Math.max(1, Math.ceil(total / per))) || 1;
  const page = Number(meta.page ?? meta.currentPage ?? meta.current_page ?? rows?.page ?? 1) || 1;
  return { rows: list, total, lastPage, page, extra: payload?.extra || null };
};

const ENTITY_PATH = { supplier: 'suppliers', transportir: 'transportirs', tangki: 'tanks', 'fuel-rate': 'fuel-rates' };
export const entityPath = (tab) => ENTITY_PATH[tab];

export const useFuelAccess = () => {
  const { data, isLoading, error } = useSWR(`${FUEL_BASE}/access`, fetcher, swrOptions);
  return useMemo(() => {
    const r = data?.rows || null;
    return {
      access: r && {
        read: r.read !== false && r.read !== 0,
        insert: !!r.insert,
        update: !!r.update,
        remove: !!r.remove
      },
      accessLoading: isLoading,
      accessError: error
    };
  }, [data, isLoading, error]);
};

export const useFuelList = (tab, params) => {
  const path = entityPath(tab);
  const query = toQuery(params);
  const { data, isLoading, error, isValidating, mutate } = useSWR(`${FUEL_BASE}/${path}${query}`, fetcher, {
    ...swrOptions,
    keepPreviousData: true
  });
  return useMemo(
    () => ({ list: normalizeList(data, Number(params?.perPage) || 25), listLoading: isLoading, listError: error, listValidating: isValidating, listMutate: mutate }),
    [data, error, isLoading, isValidating, mutate, params?.perPage]
  );
};

export const useFuelCoverage = (enabled = true) => {
  const { data, mutate } = useSWR(enabled ? `${FUEL_BASE}/fuel-rates/coverage` : null, fetcher, swrOptions);
  return { coverage: data?.rows || null, coverageMutate: mutate };
};

export const useTankDetail = (id) => {
  const { data, isLoading, error, mutate } = useSWR(id ? `${FUEL_BASE}/tanks/${id}` : null, fetcher, swrOptions);
  return { tank: data?.rows || null, tankLoading: isLoading, tankError: error, tankMutate: mutate };
};

const unwrap = (res) => res.data;
const json = { headers: { 'Content-Type': 'application/json' }, skipOfflineQueue: true };

export const getFuelItem = async (tab, id) => unwrap(await axiosServices.get(`${FUEL_BASE}/${entityPath(tab)}/${id}`)).rows;

export const saveFuelItem = async (tab, id, values) => {
  const url = `${FUEL_BASE}/${entityPath(tab)}${id ? `/${id}` : ''}`;
  const res = await axiosServices({ url, method: id ? 'PUT' : 'POST', data: values, ...json });
  return unwrap(res);
};

export const setFuelStatus = async (tab, id, aktif) =>
  unwrap(await axiosServices({ url: `${FUEL_BASE}/${entityPath(tab)}/${id}/status`, method: 'PATCH', data: { aktif: aktif ? 1 : 0 }, ...json }));

// Pemasok aktif tanpa profil BBM (sertakan coakeu untuk peringatan penandaan) — FUEL-001 FIX-4.
export const searchPemasokOptions = async (q = '') => unwrap(await axiosServices.get(`${FUEL_BASE}/suppliers/pemasok-options${toQuery({ q })}`)).rows || [];

export const searchModelOptions = async (q = '') => unwrap(await axiosServices.get(`${FUEL_BASE}/fuel-rates/model-options${toQuery({ q })}`)).rows || [];

export const simulatePrice = async (payload) => unwrap(await axiosServices({ url: `${FUEL_BASE}/suppliers/price-simulation`, method: 'POST', data: payload, ...json }));

export const calcTankPreview = async (payload) => unwrap(await axiosServices({ url: `${FUEL_BASE}/tanks/calc-preview`, method: 'POST', data: payload, ...json }));
