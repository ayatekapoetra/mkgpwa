import { useMemo } from "react";
import useSWR from "swr";

import axiosServices, { fetcher } from "utils/axios";

export const endpoints = {
  key: "/scm/faktur-pembelian",
  access: "/scm/faktur-pembelian/access",
  summary: "/scm/faktur-pembelian/summary",
  unpaid: "/scm/faktur-pembelian/unpaid",
  plans: "/scm/faktur-pembelian/plans",
  detail: (id) => `/scm/faktur-pembelian/${id}`,
  payment: (id) => `/scm/faktur-pembelian/${id}/kirim-ke-pembayaran`,
  rollback: (id) => `/scm/faktur-pembelian/${id}/rollback`,
  requestVoid: (id) => `/scm/faktur-pembelian/${id}/request-void`,
  voidRequest: (id) => `/scm/faktur-pembelian/${id}/request-void`,
  voidDecision: (id, requestId) => `/scm/faktur-pembelian/${id}/request-void/${requestId}/decision`,
  // PRD-APINV-002 Tahap 1 — Koreksi faktur
  correctionQueue: "/scm/faktur-pembelian/koreksi/antrian",
  requestCorrection: (id) => `/scm/faktur-pembelian/${id}/koreksi`,
  approveCorrection: (korId) => `/scm/faktur-pembelian/koreksi/${korId}/setujui`,
  rejectCorrection: (korId) => `/scm/faktur-pembelian/koreksi/${korId}/tolak`,
  correctionAudit: (id) => `/scm/faktur-pembelian/${id}/audit`,
};

const permissionDefaults = {
  can_read: false,
  can_create: false,
  can_update: false,
  can_delete: false,
  can_send_payment: false,
  can_request_void: false,
  can_approve_void: false,
  can_rollback: false,
  can_export: false,
  can_reschedule_due_date: false,
  can_upload_attachment: false,
  can_replace_attachment: false,
  can_remove_attachment: false,
  // Koreksi faktur & edit catatan (lihat FakturPembelianController.show).
  can_edit_note: false,
  can_request_correction: false,
  can_view_correction_queue: false,
  can_approve_correction: false,
};

const isOn = (v) =>
  v === true ||
  v === 1 ||
  ["Y", "1", "TRUE"].includes(String(v || "").toUpperCase());

const normalizePermissions = (p = {}) =>
  Object.fromEntries(
    Object.keys(permissionDefaults).map((k) => [k, isOn(p[k])]),
  );

function extractAccessPayload(data) {
  const root = data?.rows ?? data?.data ?? data ?? {};
  if (!root || Array.isArray(root)) return {};
  if (root.permissions && typeof root.permissions === "object") {
    return { ...root.permissions, ...root };
  }
  return root;
}

export function useFakturPembelianAccess() {
  const { data, error, isLoading, isValidating, mutate } = useSWR(
    endpoints.access,
    fetcher,
    {
      revalidateIfStale: true,
      revalidateOnFocus: false,
      shouldRetryOnError: true,
      errorRetryCount: 2,
    },
  );

  return useMemo(() => {
    const payload = extractAccessPayload(data);
    return {
      permissions: normalizePermissions(payload),
      source: payload.source || "",
      usertype: payload.usertype || "",
      loading: isLoading,
      error,
      validating: isValidating,
      refresh: mutate,
    };
  }, [data, error, isLoading, isValidating, mutate]);
}

function buildQuery(params = {}) {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") q.set(k, String(v));
  });
  const s = q.toString();
  return s ? `?${s}` : "";
}

function useList(url, params, enabled) {
  const { data, error, isLoading, isValidating, mutate } = useSWR(
    enabled ? `${url}${buildQuery(params)}` : null,
    fetcher,
    { revalidateOnFocus: false, keepPreviousData: true },
  );

  const rowsRaw = data?.rows ?? data?.data ?? [];
  const rows = Array.isArray(rowsRaw)
    ? rowsRaw
    : Array.isArray(rowsRaw?.data)
      ? rowsRaw.data
      : [];
  const meta = data?.meta || rowsRaw?.meta || {};

  return {
    rows,
    page: Number(meta.page) || Number(params.page) || 1,
    perPage: Number(meta.perPage || meta.limit) || Number(params.perPage) || 25,
    total: Number(meta.total) || rows.length,
    lastPage: Number(meta.total_pages || meta.lastPage) || 1,
    loading: isLoading,
    validating: isValidating,
    error,
    refresh: mutate,
  };
}

export function useGetFakturPembelian(params = {}, enabled = true) {
  return useList(endpoints.key, params, enabled);
}

export function useGetFakturPembelianUnpaid(params = {}, enabled = true) {
  return useList(endpoints.unpaid, params, enabled);
}

export function useFakturPembelianSummary(params = {}, enabled = true) {
  const { data, error, isLoading, mutate } = useSWR(
    enabled ? `${endpoints.summary}${buildQuery(params)}` : null,
    fetcher,
    { revalidateOnFocus: false },
  );

  const summary = data?.rows ?? data?.data ?? {};
  return {
    summary: summary && !Array.isArray(summary) ? summary : {},
    loading: isLoading,
    error,
    refresh: mutate,
  };
}

export function useFakturPembelianDetail(id, enabled = true) {
  const { data, error, isLoading, mutate } = useSWR(
    enabled && id ? endpoints.detail(id) : null,
    fetcher,
    { revalidateOnFocus: false },
  );
  const raw = data?.rows ?? data?.data ?? null;
  return {
    row: raw
      ? {
          ...raw,
          permissions: normalizePermissions(raw.permissions || {}),
        }
      : null,
    loading: isLoading,
    error,
    refresh: mutate,
  };
}

const planError = (error) =>
  new Error(
    error?.diagnostic?.error ||
      error?.response?.data?.diagnostic?.error ||
      error?.message ||
      "Gagal membuat rencana pembayaran",
  );

export function fakturError(error) {
  const diagnostic = error?.response?.data?.diagnostic || error?.diagnostic;
  const code = diagnostic?.code || error?.code;
  const result = new Error(code === "VOID_SCHEMA_MISSING" ? "fitur belum tersedia" : diagnostic?.error || error?.message || "Gagal memuat atau menyimpan faktur");
  result.code = code;
  return result;
}

export async function fetchVoidRequests(id) {
  try {
    const response = await axiosServices.get(endpoints.voidRequest(id), { timeout: 30000, skipRetry: true, skipOfflineQueue: true });
    if (response?.data?.diagnostic?.error) throw response.data;
    return response?.data?.rows;
  } catch (error) {
    throw fakturError(error);
  }
}

export function useVoidRequests(id) {
  const { data, error, isLoading, isValidating, mutate } = useSWR(
    id ? endpoints.voidRequest(id) : null,
    () => fetchVoidRequests(id),
    { revalidateOnFocus: true, shouldRetryOnError: false },
  );
  return { current: data?.current || null, history: Array.isArray(data?.history) ? data.history : [], error, loading: isLoading, validating: isValidating, refresh: mutate };
}

export const decideVoidRequest = (id, requestId, { decision, reason }) =>
  mutateFaktur("post", endpoints.voidDecision(id, requestId), { decision, reason });

// Mutations must never be queued offline or retried automatically.
async function mutateFaktur(method, url, body) {
  try {
    const res = await axiosServices[method](url, body, {
      skipOfflineQueue: true,
      skipRetry: true,
      timeout: 30000,
    });
    if (res?.data?.diagnostic?.error) throw res.data;
    return res?.data?.rows;
  } catch (error) {
    throw fakturError(error);
  }
}

export const updateFakturPembelian = (id, body) =>
  mutateFaktur("put", endpoints.detail(id), body);
export const sendFakturToPayment = (id) => mutateFaktur("post", endpoints.payment(id), {});
export const rollbackFakturPembelian = (id, reason) =>
  mutateFaktur("post", endpoints.rollback(id), { reason });
export const requestVoidFakturPembelian = (id, reason) =>
  mutateFaktur("post", endpoints.requestVoid(id), { reason });
export async function createPaymentPlans(body) {
  try {
    const res = await axiosServices.post(endpoints.plans, body, {
      skipOfflineQueue: true,
      skipRetry: true,
    });
    const diag = res?.data?.diagnostic;
    if (diag?.error) throw new Error(diag.error);
    return res?.data?.rows ?? { created: [], failed: [] };
  } catch (error) {
    const err = planError(error);
    err.payload = error?.response?.data?.rows || error?.rows || null;
    throw err;
  }
}


// ---------------------------------------------------------------------------
// PRD-APINV-002 Tahap 1 — Koreksi faktur pembelian
// ---------------------------------------------------------------------------

/** Saran tindak lanjut per kode error koreksi (lihat InvoiceCorrectionService & controller). */
export const CORRECTION_ERROR_HINTS = {
  SEGREGATION_OF_DUTIES:
    "Persetujuan/penolakan harus dilakukan user lain yang memiliki izin Approve pada menu Antrian Koreksi Faktur.",
  FORBIDDEN: "Minta administrator memberi izin yang sesuai pada menu Faktur Pembelian / Antrian Koreksi Faktur.",
  INVALID_STATUS: "Pengajuan ini sudah diputuskan oleh user lain. Muat ulang antrian untuk melihat status terbaru.",
  NOT_FOUND: "Pengajuan atau fakturnya tidak ditemukan (mungkin faktur sudah di-rollback). Muat ulang antrian.",
  FULL_CORRECTION_DISABLED: "Tolak pengajuan ini, lalu lakukan Rollback faktur dan buat ulang dengan nilai yang benar.",
  DUPLICATE_KODE: "Periksa kembali No. invoice vendor. Bila nomornya salah, tolak dan minta pengaju mengajukan ulang.",
  CORRECTION_PENDING: "Faktur ini masih punya pengajuan yang menunggu. Tunggu sampai diputuskan di Antrian Koreksi Faktur.",
  NO_CHANGES: "Ubah minimal satu field sebelum mengajukan koreksi.",
  ALASAN_REQUIRED: "Isi alasan terlebih dahulu.",
  FIELD_NOT_CORRECTABLE: "Catatan diubah langsung lewat tombol Edit Jatuh Tempo / Catatan.",
};

/** Error koreksi dengan pesan server, kode, dan saran tindak lanjut. */
const correctionError = (error, fallback) => {
  // Interceptor axios me-reject dengan body respons ({ diagnostic }), bukan objek AxiosError.
  const diagnostic = error?.response?.data?.diagnostic || error?.diagnostic || null;
  const serverMessage = typeof diagnostic?.error === "string" ? diagnostic.error : diagnostic?.message;
  const err = new Error(serverMessage || error?.message || fallback);
  err.code = diagnostic?.code || error?.code || null;
  err.hint = CORRECTION_ERROR_HINTS[err.code] || null;
  return err;
};

/** Teks multi-baris untuk toast/alert: pesan server, saran, dan kode error. */
export function correctionErrorMessage(error, fallback = "Terjadi kesalahan") {
  const lines = [error?.message || fallback];
  if (error?.hint) lines.push(error.hint);
  if (error?.code) lines.push(`Kode: ${error.code}`);
  return lines.join("\n");
}

/** Antrian pengajuan koreksi untuk Accounting. */
export function useCorrectionQueue(params = {}, enabled = true) {
  const query = new URLSearchParams(
    Object.entries(params || {}).reduce((acc, [key, value]) => {
      if (value !== undefined && value !== null && String(value).trim() !== "") {
        acc[key] = value;
      }
      return acc;
    }, {}),
  ).toString();
  const url = enabled
    ? `${endpoints.correctionQueue}${query ? `?${query}` : ""}`
    : null;

  const { data, error, isLoading, isValidating, mutate } = useSWR(url, fetcher, {
    revalidateOnFocus: false,
    keepPreviousData: true,
  });

  return useMemo(() => {
    const payload = data?.rows ?? {};
    const rows = Array.isArray(payload?.data)
      ? payload.data
      : Array.isArray(payload)
        ? payload
        : [];
    const meta = payload?.meta || {};
    return {
      rows,
      page: Number(meta.page) || 1,
      perPage: Number(meta.limit) || 25,
      total: Number(meta.total) || rows.length,
      lastPage: Number(meta.total_pages) || 1,
      counts: meta.counts || {},
      permissions: payload?.permissions || {},
      loading: isLoading,
      validating: isValidating,
      error,
      refresh: mutate,
    };
  }, [data, error, isLoading, isValidating, mutate]);
}

/** Ajukan koreksi faktur (Purchasing). */
export async function requestInvoiceCorrection(fakturId, body) {
  try {
    const res = await axiosServices.post(
      endpoints.requestCorrection(fakturId),
      body,
      { skipOfflineQueue: true, skipRetry: true },
    );
    const diag = res?.data?.diagnostic;
    if (diag?.error) throw new Error(diag.error);
    return res?.data?.rows ?? null;
  } catch (error) {
    throw correctionError(error, "Gagal mengajukan koreksi faktur");
  }
}

/** Setujui pengajuan koreksi (Accounting). */
export async function approveInvoiceCorrection(korId, body = {}) {
  try {
    const res = await axiosServices.post(
      endpoints.approveCorrection(korId),
      body,
      { skipOfflineQueue: true, skipRetry: true },
    );
    const diag = res?.data?.diagnostic;
    if (diag?.error) throw new Error(diag.error);
    return res?.data?.rows ?? null;
  } catch (error) {
    throw correctionError(error, "Gagal menyetujui koreksi");
  }
}

/** Tolak pengajuan koreksi (Accounting). */
export async function rejectInvoiceCorrection(korId, alasan) {
  try {
    const res = await axiosServices.post(
      endpoints.rejectCorrection(korId),
      { alasan },
      { skipOfflineQueue: true, skipRetry: true },
    );
    const diag = res?.data?.diagnostic;
    if (diag?.error) throw new Error(diag.error);
    return res?.data?.rows ?? null;
  } catch (error) {
    throw correctionError(error, "Gagal menolak koreksi");
  }
}

/** Riwayat koreksi + audit trail satu faktur. */
export function useCorrectionHistory(fakturId, enabled = true) {
  const url = fakturId && enabled ? endpoints.correctionAudit(fakturId) : null;
  const { data, error, isLoading, mutate } = useSWR(url, fetcher, {
    revalidateOnFocus: false,
  });

  return useMemo(() => {
    const payload = data?.rows ?? {};
    return {
      corrections: Array.isArray(payload?.corrections) ? payload.corrections : [],
      audits: Array.isArray(payload?.audits) ? payload.audits : [],
      loading: isLoading,
      error,
      refresh: mutate,
    };
  }, [data, error, isLoading, mutate]);
}
