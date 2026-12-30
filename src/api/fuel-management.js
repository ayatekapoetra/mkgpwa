import useSWR, { mutate as globalMutate } from 'swr';
import { useMemo } from 'react';
import axiosServices, { fetcher } from 'utils/axios';
import { filenameFromDisposition } from 'views/fuel-management/reports/utils';

// Fuel Management › Master (PRD-FUEL-001) — backend: /api/fuel-management/master/*
// Respons: { diagnostic: { error, message }, rows }
export const FUEL_BASE = '/fuel-management/master';

const swrOptions = { revalidateOnFocus: false, revalidateOnReconnect: false };

export const toQuery = (params = {}) => {
  const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined));
  const qs = new URLSearchParams(clean).toString();
  return qs ? `?${qs}` : '';
};

export const errorMessage = (err, fallback = 'Gagal mengirim data') => {
  // FUEL-008: BE menolak karena cabang aktif belum dipilih -> arahkan ke tab Cabang (interceptor me-reject body langsung).
  const code = err?.rows?.code || err?.response?.data?.rows?.code;
  if (code === 'CABANG_BELUM_DIPILIH') return 'Cabang belum dipilih. Buka tab Cabang (menu Transaksi › Cabang) lalu pilih cabang aktif.';
  return err?.response?.data?.diagnostic?.message || err?.diagnostic?.message || err?.message || fallback;
};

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

const ENTITY_PATH = {
  supplier: 'suppliers',
  transportir: 'transportirs',
  tangki: 'tanks',
  'fuel-rate': 'fuel-rates',
  'harga-periode': 'price-periods', // FUEL-002
  'alamat-kirim': 'delivery-addresses', // FUEL-002
  'mitra-transfer': 'transfer-partners' // FUEL-005
};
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

export const useFuelList = (tab, rawParams) => {
  const path = entityPath(tab);
  // FUEL-008: Master > Tangki memakai branch_id=all (semua cabang yang DIIZINKAN; tanpa param BE hanya memberi cabang aktif).
  const params = useMemo(() => (tab === 'tangki' ? { ...rawParams, branch_id: 'all' } : rawParams), [tab, rawParams]);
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
  tab === 'mitra-transfer'
    ? // PRD-FUEL-005 §5: mitra hanya GET/POST/PUT → aktif/nonaktif lewat PUT { aktif }.
      unwrap(await axiosServices({ url: `${FUEL_BASE}/${entityPath(tab)}/${id}`, method: 'PUT', data: { aktif: aktif ? 1 : 0 }, ...json }))
    : unwrap(await axiosServices({ url: `${FUEL_BASE}/${entityPath(tab)}/${id}/status`, method: 'PATCH', data: { aktif: aktif ? 1 : 0 }, ...json }));

// Pemasok aktif tanpa profil BBM (sertakan coakeu untuk peringatan penandaan) — FUEL-001 FIX-4.
export const searchPemasokOptions = async (q = '') => unwrap(await axiosServices.get(`${FUEL_BASE}/suppliers/pemasok-options${toQuery({ q })}`)).rows || [];

export const searchModelOptions = async (q = '') => unwrap(await axiosServices.get(`${FUEL_BASE}/fuel-rates/model-options${toQuery({ q })}`)).rows || [];

export const simulatePrice = async (payload) => unwrap(await axiosServices({ url: `${FUEL_BASE}/suppliers/price-simulation`, method: 'POST', data: payload, ...json }));

export const calcTankPreview = async (payload) => unwrap(await axiosServices({ url: `${FUEL_BASE}/tanks/calc-preview`, method: 'POST', data: payload, ...json }));

// ---------------------------------------------------------------------------------------------
// FUEL-002 — Purchase Order Solar (kontrak: BE FUEL-002 T1). Prefix /fuel-management.
// ---------------------------------------------------------------------------------------------
export const PO_BASE = '/fuel-management/purchase-orders';

// Supplier BBM aktif untuk pilihan di form PO / dialog Harga Periode.
export const fetchSupplierOptions = async (q = '') =>
  normalizeList(unwrap(await axiosServices.get(`${FUEL_BASE}/suppliers${toQuery({ q, status: 'aktif', page: 1, perPage: 100 })}`)), 100).rows;

export const fetchAddressOptions = async () =>
  normalizeList(unwrap(await axiosServices.get(`${FUEL_BASE}/delivery-addresses${toQuery({ status: 'aktif', page: 1, perPage: 100 })}`)), 100).rows;

export const fetchCabangOptions = async () => {
  const rows = unwrap(await axiosServices.get(`${FUEL_BASE}/cabangs-options`)).rows;
  return Array.isArray(rows) ? rows : Array.isArray(rows?.data) ? rows.data : [];
};

export const usePoAccess = () => {
  const { data, isLoading, error } = useSWR(`${PO_BASE}/access`, fetcher, swrOptions);
  return useMemo(() => {
    const r = data?.rows || null;
    return {
      poAccess: r && { read: r.can_read !== false && r.can_read !== 0, insert: !!r.can_insert, update: !!r.can_update, approve: !!r.can_approve },
      poAccessLoading: isLoading,
      poAccessError: error
    };
  }, [data, isLoading, error]);
};

export const usePoList = (params) => {
  const query = toQuery(params);
  const { data, isLoading, error, isValidating, mutate } = useSWR(`${PO_BASE}${query}`, fetcher, { ...swrOptions, keepPreviousData: true });
  return useMemo(
    () => ({
      poList: normalizeList(data, Number(params?.perPage) || 25),
      poSummary: data?.rows?.summary || null,
      poLoading: isLoading,
      poError: error,
      poValidating: isValidating,
      poMutate: mutate
    }),
    [data, error, isLoading, isValidating, mutate, params?.perPage]
  );
};

export const usePoDetail = (id) => {
  const { data, isLoading, error, mutate } = useSWR(id ? `${PO_BASE}/${id}` : null, fetcher, swrOptions);
  return { detail: data?.rows || null, detailLoading: isLoading, detailError: error, detailMutate: mutate };
};

export const getPo = async (id) => unwrap(await axiosServices.get(`${PO_BASE}/${id}`)).rows;

export const getActivePricePeriod = async (pemasokId, tanggal) =>
  unwrap(await axiosServices.get(`${FUEL_BASE}/price-periods/active${toQuery({ pemasok_id: pemasokId, tanggal })}`)).rows || null;

export const previewPoPrice = async (payload) => unwrap(await axiosServices({ url: `${PO_BASE}/price-preview`, method: 'POST', data: payload, ...json })).rows;

export const savePo = async (id, values) => unwrap(await axiosServices({ url: `${PO_BASE}${id ? `/${id}` : ''}`, method: id ? 'PUT' : 'POST', data: values, ...json }));

const poAction = async (id, action, data = {}) => unwrap(await axiosServices({ url: `${PO_BASE}/${id}/${action}`, method: 'POST', data, ...json }));
export const submitPo = (id) => poAction(id, 'submit');
export const approvePo = (id) => poAction(id, 'approve');
export const rejectPo = (id, alasan) => poAction(id, 'reject', { alasan });
export const revisePo = (id, payload) => poAction(id, 'revise', payload);

// PDF lewat blob (Authorization dipasang interceptor axios). Mengembalikan { blob, filename = <nomor>.pdf }.
export const downloadPoPdf = async (id, nomor) => {
  try {
    const res = await axiosServices.get(`${PO_BASE}/${id}/pdf`, { responseType: 'blob', timeout: 120000, skipOfflineQueue: true });
    return { blob: res.data, filename: `${String(nomor || `PO-${id}`).replace(/[^A-Za-z0-9._-]+/g, '_')}.pdf` };
  } catch (err) {
    if (err?.response?.data instanceof Blob) {
      try {
        err.diagnostic = JSON.parse(await err.response.data.text())?.diagnostic;
      } catch {
        /* pakai pesan bawaan */
      }
    }
    throw err;
  }
};

// ---------------------------------------------------------------------------------------------
// FUEL-003 — Lampiran PO (kontrak PRD §5). Unggah per file (1 request/file).
// ---------------------------------------------------------------------------------------------
export const listPoAttachments = async (poId) => unwrap(await axiosServices.get(`${PO_BASE}/${poId}/attachments`));

export const usePoAttachments = (poId) => {
  const { data, isLoading, error, mutate } = useSWR(poId ? `${PO_BASE}/${poId}/attachments` : null, fetcher, swrOptions);
  return { attData: data || null, attLoading: isLoading, attError: error, attMutate: mutate };
};

export const uploadPoAttachment = async (poId, file, onProgress) => {
  const data = new FormData();
  data.append('file', file, file.name);
  const res = await axiosServices({
    url: `${PO_BASE}/${poId}/attachments`,
    method: 'POST',
    data,
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 180000,
    skipOfflineQueue: true,
    skipRetry: true,
    onUploadProgress: (e) => onProgress && e?.total && onProgress(Math.round((e.loaded * 100) / e.total))
  });
  return unwrap(res);
};

export const deletePoAttachment = async (poId, attId) => unwrap(await axiosServices({ url: `${PO_BASE}/${poId}/attachments/${attId}`, method: 'DELETE', skipOfflineQueue: true }));

// Ambil file ber-token sebagai Blob (GET .../file). Dipakai untuk Lihat (tab baru) dan Unduh.
export const fetchPoAttachmentBlob = async (poId, attId, { download = false } = {}) => {
  try {
    const res = await axiosServices.get(`${PO_BASE}/${poId}/attachments/${attId}/file${download ? '?download=1' : ''}`, { responseType: 'blob', timeout: 120000, skipOfflineQueue: true });
    return res.data;
  } catch (err) {
    if (err?.response?.data instanceof Blob) {
      try {
        err.diagnostic = JSON.parse(await err.response.data.text())?.diagnostic;
      } catch {
        /* pakai pesan bawaan */
      }
    }
    throw err;
  }
};

// ---------------------------------------------------------------------------------------------
// FUEL-004 — Penerimaan Solar (kontrak PRD-FUEL-004 §5). Prefix /fuel-management/receipts.
// Respons BE: { diagnostic, rows }. Normalisasi bentuk ada di views/fuel-management/receipts/utils.js.
// ---------------------------------------------------------------------------------------------
export const RECEIPT_BASE = '/fuel-management/receipts';

// Izin menu Penerimaan. Bila endpoint access belum ada, jatuh ke izin penuh (server tetap memeriksa tiap aksi).
export const useReceiptAccess = () => {
  const { data, isLoading, error } = useSWR(`${RECEIPT_BASE}/access`, fetcher, { ...swrOptions, shouldRetryOnError: false });
  return useMemo(() => {
    const r = data?.rows || null;
    const fallback = !!error && !isLoading;
    return {
      receiptAccess: r
        ? { read: r.can_read !== false && r.can_read !== 0, insert: !!r.can_insert, update: !!r.can_update, approve: !!r.can_approve }
        : fallback
          ? { read: true, insert: true, update: true, approve: true }
          : null,
      receiptAccessLoading: isLoading
    };
  }, [data, isLoading, error]);
};

export const useReceiptList = (params) => {
  const query = toQuery(params);
  const { data, isLoading, error, isValidating, mutate } = useSWR(`${RECEIPT_BASE}${query}`, fetcher, { ...swrOptions, keepPreviousData: true });
  return useMemo(
    () => ({ receiptList: normalizeList(data, Number(params?.perPage) || 25), receiptLoading: isLoading, receiptError: error, receiptValidating: isValidating, receiptMutate: mutate }),
    [data, error, isLoading, isValidating, mutate, params?.perPage]
  );
};

// REV-2: ringkasan global (Dalam perjalanan / Menunggu verifikasi). Gagal tidak boleh mengganggu daftar.
export const useReceiptSummary = () => {
  const { data, error, isLoading, mutate } = useSWR(`${RECEIPT_BASE}/summary`, fetcher, { ...swrOptions, shouldRetryOnError: false });
  return { summaryRaw: data || null, summaryError: error, summaryLoading: isLoading, summaryMutate: mutate };
};

export const useReceiptDetail = (id) => {
  const { data, isLoading, error, mutate } = useSWR(id ? `${RECEIPT_BASE}/${id}` : null, fetcher, swrOptions);
  return { receiptRaw: data || null, receiptLoading: isLoading, receiptError: error, receiptMutate: mutate };
};

export const getReceipt = async (id) => unwrap(await axiosServices.get(`${RECEIPT_BASE}/${id}`));

export const saveReceipt = async (id, values) => unwrap(await axiosServices({ url: `${RECEIPT_BASE}${id ? `/${id}` : ''}`, method: id ? 'PUT' : 'POST', data: values, ...json }));

export const previewReceipt = async (payload) => unwrap(await axiosServices({ url: `${RECEIPT_BASE}/preview`, method: 'POST', data: payload, ...json }));

const receiptAction = async (id, action, data = {}) => unwrap(await axiosServices({ url: `${RECEIPT_BASE}/${id}/${action}`, method: 'POST', data, ...json }));
export const submitReceipt = (id) => receiptAction(id, 'submit');
export const verifyReceipt = (id, payload = {}) => receiptAction(id, 'verify', payload);
export const rejectReceipt = (id, alasan) => receiptAction(id, 'reject', { alasan });
export const cancelVerifyReceipt = (id, alasan) => receiptAction(id, 'cancel-verify', { alasan }); // FUEL-ACC-001

export const fetchReceivablePos = async () => unwrap(await axiosServices.get(`${PO_BASE}/receivable`));
export const closePo = async (id, alasan) => unwrap(await axiosServices({ url: `${PO_BASE}/${id}/close`, method: 'POST', data: { alasan }, ...json }));

export const fetchTankOptions = async () => normalizeList(unwrap(await axiosServices.get(`${FUEL_BASE}/tanks${toQuery({ status: 'aktif', page: 1, perPage: 100 })}`)), 100).rows;
export const fetchTransportirOptions = async () => normalizeList(unwrap(await axiosServices.get(`${FUEL_BASE}/transportirs${toQuery({ status: 'aktif', page: 1, perPage: 100 })}`)), 100).rows;

// Daftar kedatangan milik satu PO (kartu "Penerimaan" di Detail PO).
export const usePoReceipts = (poId) => {
  const { data, isLoading, error, mutate } = useSWR(poId ? `${RECEIPT_BASE}${toQuery({ po_id: poId, perPage: 100, page: 1 })}` : null, fetcher, swrOptions);
  return { poReceiptsRaw: data || null, poReceiptsLoading: isLoading, poReceiptsError: error, poReceiptsMutate: mutate };
};

export const downloadBastPdf = async (id, dasar) => {
  try {
    const res = await axiosServices.get(`${RECEIPT_BASE}/${id}/bast.pdf${toQuery({ dasar })}`, { responseType: 'blob', timeout: 120000, skipOfflineQueue: true });
    return res.data;
  } catch (err) {
    if (err?.response?.data instanceof Blob) {
      try {
        err.diagnostic = JSON.parse(await err.response.data.text())?.diagnostic;
      } catch {
        /* pakai pesan bawaan */
      }
    }
    throw err;
  }
};

// Lampiran kedatangan: pola sama dengan lampiran PO (FUEL-003), endpoint receipts.
export const listReceiptAttachments = async (id) => unwrap(await axiosServices.get(`${RECEIPT_BASE}/${id}/attachments`));

export const useReceiptAttachments = (id) => {
  const { data, isLoading, error, mutate } = useSWR(id ? `${RECEIPT_BASE}/${id}/attachments` : null, fetcher, swrOptions);
  return { attData: data || null, attLoading: isLoading, attError: error, attMutate: mutate };
};

export const uploadReceiptAttachment = async (id, file, onProgress) => {
  const data = new FormData();
  data.append('file', file, file.name);
  const res = await axiosServices({
    url: `${RECEIPT_BASE}/${id}/attachments`,
    method: 'POST',
    data,
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 180000,
    skipOfflineQueue: true,
    skipRetry: true,
    onUploadProgress: (e) => onProgress && e?.total && onProgress(Math.round((e.loaded * 100) / e.total))
  });
  return unwrap(res);
};

export const deleteReceiptAttachment = async (id, attId) => unwrap(await axiosServices({ url: `${RECEIPT_BASE}/${id}/attachments/${attId}`, method: 'DELETE', skipOfflineQueue: true }));

export const fetchReceiptAttachmentBlob = async (id, attId, { download = false } = {}) => {
  try {
    const res = await axiosServices.get(`${RECEIPT_BASE}/${id}/attachments/${attId}/file${download ? '?download=1' : ''}`, { responseType: 'blob', timeout: 120000, skipOfflineQueue: true });
    return res.data;
  } catch (err) {
    if (err?.response?.data instanceof Blob) {
      try {
        err.diagnostic = JSON.parse(await err.response.data.text())?.diagnostic;
      } catch {
        /* pakai pesan bawaan */
      }
    }
    throw err;
  }
};

// ---------------------------------------------------------------------------------------------
// FUEL-005 — Solar Keluar, Transfer, Mitra Transfer (kontrak PRD-FUEL-005 §5). Respons BE: { diagnostic, rows }.
// Normalisasi bentuk ada di views/fuel-management/dispensing/utils.js dan transfers/utils.js.
// ---------------------------------------------------------------------------------------------
export const DISPENSING_BASE = '/fuel-management/dispensing';
export const TRANSFER_BASE = '/fuel-management/transfers';
export const EQUIPMENT_BASE = '/fuel-management/equipment';

// Izin menu. Bila endpoint access belum ada, jatuh ke izin penuh (server tetap memeriksa tiap aksi).
const useAccessOf = (base) => {
  const { data, isLoading, error } = useSWR(`${base}/access`, fetcher, { ...swrOptions, shouldRetryOnError: false });
  return useMemo(() => {
    const r = data?.rows || null;
    const fallback = !!error && !isLoading;
    const pick = (a, b) => (r[a] !== undefined ? r[a] : r[b]);
    return {
      access: r
        ? { read: pick('can_read', 'read') !== false && pick('can_read', 'read') !== 0, insert: !!pick('can_insert', 'insert'), update: !!pick('can_update', 'update'), remove: !!pick('can_remove', 'remove') }
        : fallback
          ? { read: true, insert: true, update: true, remove: true }
          : null,
      accessLoading: isLoading
    };
  }, [data, isLoading, error]);
};

const useListOf = (base, params) => {
  const query = toQuery(params);
  const { data, isLoading, error, isValidating, mutate } = useSWR(`${base}${query}`, fetcher, { ...swrOptions, keepPreviousData: true });
  return useMemo(() => ({ raw: data || null, loading: isLoading, error, validating: isValidating, mutate }), [data, error, isLoading, isValidating, mutate]);
};

const useDetailOf = (base, id) => {
  const { data, isLoading, error, mutate } = useSWR(id ? `${base}/${id}` : null, fetcher, swrOptions);
  return { raw: data || null, loading: isLoading, error, mutate };
};

const saveTo = async (base, id, values) => unwrap(await axiosServices({ url: `${base}${id ? `/${id}` : ''}`, method: id ? 'PUT' : 'POST', data: values, ...json }));
const removeFrom = async (base, id, alasan) => unwrap(await axiosServices({ url: `${base}/${id}`, method: 'DELETE', data: { alasan }, ...json }));

export const useDispensingAccess = () => useAccessOf(DISPENSING_BASE);
export const useDispensingList = (params) => useListOf(DISPENSING_BASE, params);
export const useDispensingDetail = (id) => useDetailOf(DISPENSING_BASE, id);
export const saveDispensing = (id, values) => saveTo(DISPENSING_BASE, id, values);
export const deleteDispensing = (id, alasan) => removeFrom(DISPENSING_BASE, id, alasan);

export const useTransferAccess = () => useAccessOf(TRANSFER_BASE);
export const useTransferList = (params) => useListOf(TRANSFER_BASE, params);
export const useTransferDetail = (id) => useDetailOf(TRANSFER_BASE, id);
export const saveTransfer = (id, values) => saveTo(TRANSFER_BASE, id, values);
export const deleteTransfer = (id, alasan) => removeFrom(TRANSFER_BASE, id, alasan);
export const useTransferPartnerSummary = (params) => useListOf(`${TRANSFER_BASE}/partner-summary`, params);

// Unit dari master equipment: cari manual (lookup) dan hasil scan QR (by-qr). Kembalian mentah { diagnostic, rows }.
export const lookupEquipment = async (q) => unwrap(await axiosServices.get(`${EQUIPMENT_BASE}/lookup${toQuery({ q })}`));
export const fetchEquipmentByQr = async (code) => unwrap(await axiosServices.get(`${EQUIPMENT_BASE}/by-qr${toQuery({ code })}`));

// Saldo terkini per tangki (kartu saldo lengkap = T2b; di sini hanya info saldo di form). Gagal = tanpa info saldo.
export const fetchStockBalances = async () => unwrap(await axiosServices.get('/fuel-management/stock'));

// ---------------------------------------------------------------------------------------------
// FUEL-005 T2b — Stok Solar (kontrak: BE FuelStockController T1a). Respons { diagnostic, rows }.
// ---------------------------------------------------------------------------------------------
export const STOCK_BASE = '/fuel-management/stock';
export const useStockAccess = () => useAccessOf(STOCK_BASE);
export const useStockBalances = () => useListOf(STOCK_BASE, {});
export const useStockOpenings = () => useListOf(`${STOCK_BASE}/opening`, {});
export const useStockCard = (params) => {
  const enabled = !!params?.tank_id;
  const query = toQuery(params);
  const { data, isLoading, error, isValidating, mutate } = useSWR(enabled ? `${STOCK_BASE}/card${query}` : null, fetcher, { ...swrOptions, keepPreviousData: true });
  return useMemo(() => ({ raw: data || null, loading: isLoading, error, validating: isValidating, mutate }), [data, error, isLoading, isValidating, mutate]);
};
export const saveStockOpening = async (exists, values) =>
  unwrap(await axiosServices({ url: `${STOCK_BASE}/opening`, method: exists ? 'PUT' : 'POST', data: values, ...json }));

const blobError = async (err) => {
  if (err?.response?.data instanceof Blob) {
    try {
      err.diagnostic = JSON.parse(await err.response.data.text())?.diagnostic;
    } catch {
      /* pakai pesan bawaan */
    }
  }
  return err;
};

// Unduh Excel kartu stok dari BE (format=xlsx). Kembalian { blob, filename }.
export const downloadStockCardXlsx = async ({ tank_id, dari, sampai }, filename) => {
  try {
    const res = await axiosServices.get(`${STOCK_BASE}/card${toQuery({ tank_id, dari, sampai, format: 'xlsx' })}`, { responseType: 'blob', timeout: 120000, skipOfflineQueue: true });
    return { blob: res.data, filename };
  } catch (err) {
    throw await blobError(err);
  }
};

// Label QR unit (PDF, 8 label per A4) dari BE.
export const downloadEquipmentLabelsPdf = async (ids, filename) => {
  try {
    const res = await axiosServices.get(`${EQUIPMENT_BASE}/qr-labels.pdf${toQuery({ ids })}`, { responseType: 'blob', timeout: 120000, skipOfflineQueue: true });
    return { blob: res.data, filename };
  } catch (err) {
    throw await blobError(err);
  }
};

// Mitra Transfer aktif untuk pilihan di form Transfer.
export const fetchPartnerOptions = async () => normalizeList(unwrap(await axiosServices.get(`${FUEL_BASE}/transfer-partners${toQuery({ status: 'aktif', page: 1, perPage: 100 })}`)), 100).rows;

// ---------------------------------------------------------------------------------------------
// FUEL-007 — Sonding Tutup (kontrak PRD-FUEL-007 §4). Respons { diagnostic, rows }.
// Normalisasi bentuk ada di views/fuel-management/soundings/utils.js.
// ---------------------------------------------------------------------------------------------
export const SOUNDING_BASE = '/fuel-management/soundings';
export const SOUNDING_SETTING_URL = '/fuel-management/settings/sounding';
// Izin Sonding Tutup: FAIL-CLOSED. GET /soundings/access gagal/403 = tanpa akses (tidak ada fallback izin penuh).
export const useSoundingAccess = () => {
  const { data, isLoading, error } = useSWR(`${SOUNDING_BASE}/access`, fetcher, { ...swrOptions, shouldRetryOnError: false });
  return useMemo(() => {
    const r = data?.rows || null;
    const denied = { read: false, insert: false, update: false, remove: false };
    return {
      access: r ? { read: r.can_read === true, insert: r.can_insert === true, update: r.can_update === true, remove: r.can_remove === true } : !isLoading && error ? denied : null,
      accessLoading: isLoading,
      accessError: !isLoading && !!error ? error : null
    };
  }, [data, isLoading, error]);
};
// Liter dari tinggi (cm) dihitung BE: POST /soundings/preview { tank_id, tinggi_cm } -> rows.liter.
export const previewSounding = async (payload) => unwrap(await axiosServices({ url: `${SOUNDING_BASE}/preview`, method: 'POST', data: payload, ...json }));
export const useSoundingDay = (dateOps) => {
  const { data, isLoading, error, isValidating, mutate } = useSWR(dateOps ? `${SOUNDING_BASE}${toQuery({ date_ops: dateOps })}` : null, fetcher, swrOptions);
  return useMemo(() => ({ raw: data || null, loading: isLoading, error, validating: isValidating, mutate }), [data, error, isLoading, isValidating, mutate]);
};
export const useSoundingRecap = (params) => {
  const enabled = !!(params?.dari && params?.sampai);
  const { data, isLoading, error, isValidating, mutate } = useSWR(enabled ? `${SOUNDING_BASE}/recap${toQuery(params)}` : null, fetcher, { ...swrOptions, keepPreviousData: true });
  return useMemo(() => ({ raw: data || null, loading: isLoading, error, validating: isValidating, mutate }), [data, error, isLoading, isValidating, mutate]);
};
export const useSoundingDetail = (id) => useDetailOf(SOUNDING_BASE, id);
export const saveSounding = (id, values) => saveTo(SOUNDING_BASE, id, values);
export const uploadSoundingAttachment = async (id, file, onProgress) => {
  const data = new FormData();
  data.append('file', file, file.name);
  const res = await axiosServices({
    url: `${SOUNDING_BASE}/${id}/attachments`,
    method: 'POST',
    data,
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 180000,
    skipOfflineQueue: true,
    skipRetry: true,
    onUploadProgress: (e) => onProgress && e?.total && onProgress(Math.round((e.loaded * 100) / e.total))
  });
  return unwrap(res);
};
export const downloadSoundingRecapXlsx = async ({ dari, sampai, tank_id, status }, filename) => {
  try {
    const res = await axiosServices.get(`${SOUNDING_BASE}/recap${toQuery({ dari, sampai, tank_id, status, format: 'xlsx' })}`, { responseType: 'blob', timeout: 120000, skipOfflineQueue: true });
    return { blob: res.data, filename };
  } catch (err) {
    throw await blobError(err);
  }
};
export const useSoundingSettings = () => {
  const { data, isLoading, error, mutate } = useSWR(SOUNDING_SETTING_URL, fetcher, swrOptions);
  return { raw: data || null, loading: isLoading, error, mutate };
};
export const saveSoundingSettings = async (values) => unwrap(await axiosServices({ url: SOUNDING_SETTING_URL, method: 'PUT', data: values, ...json }));

// FUEL-007 REV-1: baca satu hari tanpa SWR (untuk memilih tanggal default form Input Sonding). Gagal = null.
export const fetchSoundingDay = async (dateOps) => {
  try {
    return unwrap(await axiosServices.get(`${SOUNDING_BASE}${toQuery({ date_ops: dateOps })}`));
  } catch (err) {
    return null;
  }
};

// ---------------------------------------------------------------------------------------------
// FUEL-006 — Laporan Fuel Management (kontrak BE asli 7c7a174).
// GET /fuel-management/reports/access -> rows { can_read, reports:[kunci] }; GET /reports/:report?dari&sampai&... -> { diagnostic, rows }.
// format=xlsx|pdf -> blob (nama file dari header Content-Disposition). Interceptor me-reject body error langsung (tanpa status):
// 401 { message }, 403/422 { diagnostic:{message,errors}, rows:null }.
// ---------------------------------------------------------------------------------------------
export const REPORT_BASE = '/fuel-management/reports';
// Fail-closed: tidak ada fallback "akses terbuka" bila gagal; halaman memutuskan lewat resolveReportAccess.
export const useReportAccess = () => {
  const { data, isLoading, error } = useSWR(`${REPORT_BASE}/access`, fetcher, { ...swrOptions, shouldRetryOnError: false });
  return useMemo(() => ({ data: data || null, loading: isLoading, error: error || null }), [data, isLoading, error]);
};
export const useReport = (endpoint, params, enabled = true) => {
  const key = enabled && endpoint && params?.dari && params?.sampai ? `${REPORT_BASE}/${endpoint}${toQuery(params)}` : null;
  const { data, isLoading, error, isValidating, mutate } = useSWR(key, fetcher, { ...swrOptions, keepPreviousData: false, shouldRetryOnError: false });
  return useMemo(() => ({ raw: data || null, loading: isLoading, error, validating: isValidating, mutate }), [data, error, isLoading, isValidating, mutate]);
};
// Kembalian { blob, filename }. Body JSON (error / bukan berkas) TIDAK pernah disimpan sebagai xlsx/pdf: dilempar sebagai error berpesan BE.
export const downloadReport = async (endpoint, params, format, fallbackName) => {
  let res;
  try {
    res = await axiosServices.get(`${REPORT_BASE}/${endpoint}${toQuery({ ...params, format })}`, { responseType: 'blob', timeout: 180000, skipOfflineQueue: true });
  } catch (err) {
    throw await blobError(err);
  }
  const blob = res.data;
  const type = String(blob?.type || res.headers?.['content-type'] || '').toLowerCase();
  const wanted = format === 'pdf' ? 'application/pdf' : 'spreadsheetml';
  if (!(blob instanceof Blob) || !blob.size || !type.includes(wanted)) {
    let diagnostic;
    try {
      diagnostic = JSON.parse(await blob.text())?.diagnostic;
    } catch {
      /* bukan JSON */
    }
    const e = new Error(diagnostic?.message || 'Server tidak mengirim berkas laporan');
    e.diagnostic = diagnostic;
    throw e;
  }
  return { blob, filename: filenameFromDisposition(res.headers?.['content-disposition']) || fallbackName };
};

// ---------------------------------------------------------------------------------------------
// FUEL-008 — Cabang (PRD-FUEL-008 v4 §4).
// Kontrak BE ASLI (7fd92f5). Penyaringan cabang untuk 6 tab Transaksi dilakukan BE berdasarkan cabang aktif user (tanpa param baru di FE).
// ---------------------------------------------------------------------------------------------
export const BRANCH_BASE = '/fuel-management/branches';

export const useMyBranches = () => {
  const { data, isLoading, error, mutate } = useSWR(`${BRANCH_BASE}/my`, fetcher, { ...swrOptions, shouldRetryOnError: false });
  return { raw: data || null, loading: isLoading, error, mutate };
};
// Simpan pilihan cabang aktif, lalu revalidate semua data /fuel-management/* (tab lain tersaring cabang baru).
export const revalidateFuelData = () => globalMutate((key) => typeof key === 'string' && key.startsWith('/fuel-management/'), undefined, { revalidate: true });
export const saveMyBranch = async (branchId) => {
  const res = unwrap(await axiosServices({ url: `${BRANCH_BASE}/my`, method: 'PUT', data: { branch_id: Number(branchId) }, ...json }));
  await revalidateFuelData();
  return res;
};
export const useBranchSummary = (branchId) => {
  const { data, isLoading, error, isValidating, mutate } = useSWR(branchId ? `${BRANCH_BASE}/${branchId}/summary` : null, fetcher, { ...swrOptions, shouldRetryOnError: false });
  return { raw: data || null, loading: isLoading, error, validating: isValidating, mutate };
};

// Master Cabang (Master Fuel › Cabang)
export const useBranchList = (params) => {
  const { data, isLoading, error, isValidating, mutate } = useSWR(`${BRANCH_BASE}${toQuery(params)}`, fetcher, { ...swrOptions, keepPreviousData: true });
  return useMemo(() => ({ raw: data || null, list: normalizeList(data, Number(params?.perPage) || 25), loading: isLoading, error, validating: isValidating, mutate }), [data, error, isLoading, isValidating, mutate, params?.perPage]);
};
export const saveBranch = async (id, values) => unwrap(await axiosServices({ url: `${BRANCH_BASE}${id ? `/${id}` : ''}`, method: id ? 'PUT' : 'POST', data: values, ...json }));
export const fetchBranchUsers = async (id) => unwrap(await axiosServices.get(`${BRANCH_BASE}/${id}/users`));
export const saveBranchUsers = async (id, userIds) => unwrap(await axiosServices({ url: `${BRANCH_BASE}/${id}/users`, method: 'PUT', data: { user_ids: userIds.map(Number) }, ...json }));

// Pilihan tangki form Transfer: asal = cabang aktif; tujuan = semua tangki aktif + branch_nama + lintas_cabang (bukan daftar master tersaring).
export const fetchTransferTankOptions = async () => unwrap(await axiosServices.get(`${TRANSFER_BASE}/tank-options`));

// Pindah cabang tangki + riwayat
export const moveTankBranch = async (tankId, payload) => unwrap(await axiosServices({ url: `${FUEL_BASE}/tanks/${tankId}/move-branch`, method: 'POST', data: payload, ...json }));
export const fetchTankBranchHistory = async (tankId) => unwrap(await axiosServices.get(`${FUEL_BASE}/tanks/${tankId}/branch-history`));

// ---------------------------------------------------------------------------------------------
// FUEL-ACC-001 — Opname Solar, Tutup Bulan Solar, bisnis pemilik stok cabang.
// ---------------------------------------------------------------------------------------------
export const OPNAME_BASE = '/fuel-management/opnames';
export const PERIOD_BASE = '/fuel-management/period-closes';

// Fail-closed: izin belum dimuat / gagal = null (halaman tidak menampilkan aksi).
const useStrictAccess = (base) => {
  const { data, isLoading, error } = useSWR(`${base}/access`, fetcher, { ...swrOptions, shouldRetryOnError: false });
  return useMemo(() => {
    const r = data?.rows || null;
    return { access: r && { read: !!r.can_read, insert: !!r.can_insert, update: !!r.can_update, approve: !!r.can_approve }, accessLoading: isLoading, accessError: error || null };
  }, [data, isLoading, error]);
};

export const useOpnameAccess = () => useStrictAccess(OPNAME_BASE);
export const useOpnameList = (params) => useListOf(OPNAME_BASE, params);
export const useOpnameDetail = (id) => useDetailOf(OPNAME_BASE, id);
export const useOpnameCandidates = (tanggal) => {
  const { data, isLoading, error, mutate } = useSWR(tanggal ? `${OPNAME_BASE}/candidates${toQuery({ tanggal })}` : null, fetcher, { ...swrOptions, shouldRetryOnError: false });
  return { raw: data || null, loading: isLoading, error, mutate };
};
export const createOpnames = async (tanggal, items) => unwrap(await axiosServices({ url: OPNAME_BASE, method: 'POST', data: { tanggal, items }, ...json }));
const opnameAction = async (id, action, data) => unwrap(await axiosServices({ url: `${OPNAME_BASE}/${id}/${action}`, method: 'POST', data, ...json }));
/** Mengirim stock dan nilai sonding yang dilihat pemeriksa; server menolak (409) bila salah satunya sudah berubah. */
export const approveOpname = (id, dilihat) => opnameAction(id, 'approve', dilihat);
export const rejectOpname = (id, alasan) => opnameAction(id, 'reject', { alasan });
export const cancelOpname = (id, alasan) => opnameAction(id, 'cancel', { alasan });

export const usePeriodAccess = () => useStrictAccess(PERIOD_BASE);
export const usePeriodList = () => useListOf(PERIOD_BASE, {});
export const usePeriodCheck = (branchId, periode) => {
  const { data, isLoading, error, isValidating, mutate } = useSWR(branchId && periode ? `${PERIOD_BASE}/${branchId}/${periode}` : null, fetcher, { ...swrOptions, shouldRetryOnError: false });
  return { raw: data || null, loading: isLoading, error, validating: isValidating, mutate };
};
const periodAction = async (branchId, periode, action, data = {}) => unwrap(await axiosServices({ url: `${PERIOD_BASE}/${branchId}/${periode}/${action}`, method: 'POST', data, ...json }));
export const closePeriod = (branchId, periode) => periodAction(branchId, periode, 'close');
export const reopenPeriod = (branchId, periode, alasan) => periodAction(branchId, periode, 'reopen', { alasan });

// Bisnis yang boleh memiliki stok solar cabang (punya buku besar di mkgkeu).
export const fetchBranchBisnisOptions = async () => unwrap(await axiosServices.get(`${BRANCH_BASE}/bisnis-options`)).rows || [];
