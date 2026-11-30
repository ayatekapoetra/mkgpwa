import { useMemo } from "react";
import useSWR from "swr";

import axiosServices, { fetcher } from "utils/axios";

// Cashier › Invoices (Invoice Pendapatan / AR) — backend: be/start/routes.js /cashier/invoices
export const endpoints = {
  key: "/cashier/invoices",
  access: "/cashier/invoices/access",
  options: "/cashier/invoices/options",
  summary: "/cashier/invoices/summary",
  preview: "/cashier/invoices/preview",
  dpCandidates: "/cashier/invoices/dp-candidates",
  sequences: "/cashier/invoices/sequences",
  detail: (id) => `/cashier/invoices/${id}`,
  action: (id, action) => `/cashier/invoices/${id}/${action}`,
  payments: (id) => `/cashier/invoices/${id}/payments`,
  voidPayment: (id, paymentId) => `/cashier/invoices/${id}/payments/${paymentId}/void`,
  attachments: (id) => `/cashier/invoices/${id}/attachments`,
  attachment: (id, fileId) => `/cashier/invoices/${id}/attachments/${fileId}`,
};

const permissionDefaults = {
  can_read: false,
  can_create: false,
  can_update: false,
  can_delete: false,
  can_submit: false,
  can_approve: false,
  can_manage_tax: false,
  can_record_payment: false,
  can_void_payment: false,
  can_manage_sequence: false,
};

const isOn = (v) => v === true || v === 1 || ["Y", "1", "TRUE"].includes(String(v || "").toUpperCase());

const normalizePermissions = (p = {}) => ({
  ...Object.fromEntries(Object.keys(permissionDefaults).map((k) => [k, isOn(p[k])])),
  is_admin: isOn(p.is_admin),
});

const swrOptions = { revalidateOnFocus: false, keepPreviousData: true };

function buildQuery(params = {}) {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") q.set(k, String(v));
  });
  const s = q.toString();
  return s ? `?${s}` : "";
}

/** Error API → Error dengan `.errors`/`.warnings` dari validasi backend. */
export function invoiceError(error, fallback = "Gagal memproses invoice") {
  const body = error?.response?.data || error;
  const diagnostic = body?.diagnostic;
  const result = new Error(
    (typeof diagnostic?.error === "string" && diagnostic.error) || error?.message || fallback,
  );
  result.code = diagnostic?.code || error?.code || null;
  result.errors = Array.isArray(body?.rows?.errors) ? body.rows.errors : [];
  result.warnings = Array.isArray(body?.rows?.warnings) ? body.rows.warnings : [];
  return result;
}

const unwrap = (response) => {
  if (response?.data?.diagnostic?.error) throw response.data;
  return response?.data?.rows ?? null;
};

async function request(method, url, data, config = {}) {
  try {
    const options = { skipOfflineQueue: true, skipRetry: true, timeout: 60000, ...config };
    const response = method === "delete"
      ? await axiosServices.delete(url, options)
      : await axiosServices[method](url, data, options);
    return unwrap(response);
  } catch (error) {
    throw invoiceError(error);
  }
}

async function multipart(url, fields = {}, files = {}, onUploadProgress) {
  const data = new FormData();
  Object.entries(fields).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") data.append(k, v);
  });
  Object.entries(files).forEach(([k, list]) => {
    Array.from(list || []).forEach((file) => data.append(k, file));
  });
  return request("post", url, data, {
    headers: { "Content-Type": "multipart/form-data" },
    timeout: 120000,
    onUploadProgress,
  });
}

// --- Hooks -----------------------------------------------------------------

export function useInvoiceAccess() {
  const { data, error, isLoading, mutate } = useSWR(endpoints.access, fetcher, {
    revalidateOnFocus: false,
    shouldRetryOnError: true,
    errorRetryCount: 2,
  });
  return useMemo(() => {
    const root = data?.rows ?? {};
    return {
      permissions: normalizePermissions({ ...(root.permissions || {}), is_admin: root.is_admin }),
      usertype: root.usertype || "",
      source: root.source || "",
      loading: isLoading,
      error,
      refresh: mutate,
    };
  }, [data, error, isLoading, mutate]);
}

export function useInvoiceOptions(enabled = true) {
  const { data, error, isLoading } = useSWR(enabled ? endpoints.options : null, fetcher, {
    revalidateOnFocus: false,
    revalidateIfStale: false,
  });
  const rows = data?.rows || {};
  return {
    options: {
      entities: rows.entities || [],
      customers: rows.customers || [],
      banks: rows.banks || [],
      service_codes: rows.service_codes || [],
      revenue_items: rows.revenue_items || [],
      divisions: rows.divisions || [],
      billing_types: rows.billing_types || [],
      uoms: rows.uoms || [],
      sbu_qualifications: rows.sbu_qualifications || [],
      doc_types: rows.doc_types || [],
      statuses: rows.statuses || [],
    },
    loading: isLoading,
    error,
  };
}

export function useInvoices(params = {}, enabled = true) {
  const { data, error, isLoading, isValidating, mutate } = useSWR(
    enabled ? `${endpoints.key}${buildQuery(params)}` : null,
    fetcher,
    swrOptions,
  );
  const rows = Array.isArray(data?.rows) ? data.rows : [];
  const meta = data?.meta || {};
  return {
    rows,
    page: Number(meta.page) || Number(params.page) || 1,
    total: Number(meta.total) || 0,
    lastPage: Number(meta.lastPage) || 1,
    loading: isLoading,
    validating: isValidating,
    error,
    refresh: mutate,
  };
}

export function useInvoiceSummary(params = {}, enabled = true) {
  const { data, error, isLoading, mutate } = useSWR(
    enabled ? `${endpoints.summary}${buildQuery(params)}` : null,
    fetcher,
    { revalidateOnFocus: false },
  );
  return { summary: data?.rows || {}, loading: isLoading, error, refresh: mutate };
}

export function useInvoiceDetail(id, enabled = true) {
  const { data, error, isLoading, mutate } = useSWR(enabled && id ? endpoints.detail(id) : null, fetcher, {
    revalidateOnFocus: false,
  });
  const raw = data?.rows ?? null;
  return {
    data: raw ? { ...raw, permissions: { ...normalizePermissions(raw.permissions || {}), ...(raw.permissions || {}) } } : null,
    loading: isLoading,
    error,
    refresh: mutate,
  };
}

export function useDpCandidates(params = {}, enabled = true) {
  const ready = enabled && params.bisnis_id && params.pelanggan_id;
  const { data, isLoading } = useSWR(ready ? `${endpoints.dpCandidates}${buildQuery(params)}` : null, fetcher, {
    revalidateOnFocus: false,
  });
  return { rows: Array.isArray(data?.rows) ? data.rows : [], loading: isLoading };
}

export function useInvoiceSequence(params = {}, enabled = true) {
  const ready = enabled && params.bisnis_id && params.year;
  const { data, isLoading, mutate } = useSWR(ready ? `${endpoints.sequences}${buildQuery(params)}` : null, fetcher, {
    revalidateOnFocus: false,
  });
  return { sequence: data?.rows || null, loading: isLoading, refresh: mutate };
}

// --- Mutations -------------------------------------------------------------

export const previewInvoice = (payload) => request("post", endpoints.preview, payload, { timeout: 30000 });
export const createInvoice = (payload) => request("post", endpoints.key, payload);
export const updateInvoice = (id, payload) => request("put", endpoints.detail(id), payload);
export const deleteInvoice = (id) => request("delete", endpoints.detail(id));

/** action: submit | withdraw | approve | reject | cancel */
export const invoiceAction = (id, action, payload = {}) => request("post", endpoints.action(id, action), payload);

export const saveEfaktur = (id, fields, file, onUploadProgress) =>
  multipart(endpoints.action(id, "efaktur"), fields, { file: file ? [file] : [] }, onUploadProgress);

export const saveBupot = (id, fields, file, onUploadProgress) =>
  multipart(endpoints.action(id, "bupot"), fields, { file: file ? [file] : [] }, onUploadProgress);

export const recordPayment = (id, fields, files, onUploadProgress) =>
  multipart(endpoints.payments(id), fields, { files }, onUploadProgress);

export const voidPayment = (id, paymentId, reason) => request("post", endpoints.voidPayment(id, paymentId), { reason });

export const uploadAttachments = (id, docType, files, onUploadProgress) =>
  multipart(endpoints.attachments(id), { doc_type: docType }, { files }, onUploadProgress);

export const removeAttachment = (id, fileId) => request("delete", endpoints.attachment(id, fileId));

export const updateSequence = (payload) => request("put", endpoints.sequences, payload);
