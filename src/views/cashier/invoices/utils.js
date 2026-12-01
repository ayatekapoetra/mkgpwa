"use client";

import moment from "moment";
import "moment/locale/id";

moment.locale("id");

export const money = (v) =>
  new Intl.NumberFormat("id-ID", { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(Number(v) || 0);

export const rupiah = (v) => `Rp ${money(v)}`;

export const formatDate = (v) => {
  if (!v) return "—";
  const m = moment(v);
  return m.isValid() ? m.format("DD MMM YYYY") : String(v).slice(0, 10);
};

export const formatDateTime = (v) => {
  if (!v) return "—";
  const m = moment(v);
  return m.isValid() ? m.format("DD MMM YYYY HH:mm") : String(v);
};

export const today = () => moment().format("YYYY-MM-DD");

export const STATUS_META = {
  DRAFT: { label: "Draft", color: "default" },
  SUBMITTED: { label: "Menunggu Persetujuan", color: "warning" },
  APPROVED: { label: "Disetujui", color: "primary" },
  PARTIALLY_PAID: { label: "Dibayar Sebagian", color: "info" },
  PAID: { label: "Lunas", color: "success" },
  CLOSED: { label: "Selesai", color: "success" },
  CANCELLED: { label: "Dibatalkan", color: "error" },
};

export const STATUS_FILTERS = [
  { value: "", label: "Semua status" },
  { value: "NEED_ACTION", label: "Perlu tindakan (Draft & Diajukan)" },
  { value: "OPEN", label: "Piutang terbuka" },
  ...Object.entries(STATUS_META).map(([value, meta]) => ({ value, label: meta.label })),
];

export const EFAKTUR_META = {
  NOT_ISSUED: { label: "Faktur belum terbit", color: "warning" },
  ISSUED: { label: "Faktur terbit", color: "success" },
  REPLACED: { label: "Faktur pengganti", color: "success" },
  CANCELLED: { label: "Faktur dibatalkan", color: "error" },
};

export const BUPOT_META = {
  PENDING: { label: "Bupot belum diterima", color: "warning" },
  RECEIVED: { label: "Bupot diterima", color: "success" },
  MISMATCH: { label: "Bupot selisih", color: "error" },
  NOT_APPLICABLE: { label: "Tanpa bupot", color: "default" },
};

export const BILLING_LABELS = {
  NORMAL: "Normal",
  UANG_MUKA: "Uang Muka",
  TERMIN: "Termin",
  PELUNASAN: "Pelunasan",
};

export const PPH_LABELS = {
  PPH23: "PPh 23",
  PPH15_FINAL: "PPh 15 (Final)",
  PPH4_2_FINAL: "PPh 4(2) (Final)",
};

export const LOG_LABELS = {
  CREATED: "Draft dibuat",
  UPDATED: "Draft diubah",
  DELETED: "Draft dihapus",
  SUBMITTED: "Diajukan untuk persetujuan",
  WITHDRAWN: "Pengajuan ditarik",
  REJECTED: "Ditolak",
  APPROVED: "Disetujui & nomor terbit",
  CANCELLED: "Dibatalkan",
  EFAKTUR_ISSUED: "Faktur pajak diunggah",
  EFAKTUR_UPDATED: "Faktur pajak diperbarui",
  EFAKTUR_REPLACED: "Faktur pajak pengganti",
  BUPOT_RECEIVED: "Bukti potong diterima",
  BUPOT_UPDATED: "Bukti potong diperbarui",
  PAYMENT_RECORDED: "Pembayaran dicatat",
  PAYMENT_VOIDED: "Pembayaran di-void",
  ATTACHMENT_ADDED: "Lampiran diunggah",
  ATTACHMENT_REMOVED: "Lampiran dihapus",
  STATUS_CHANGED: "Status berubah",
  CLOSED: "Selesai",
  ACCOUNTING_QUEUED: "Jurnal dikirim ke akunting",
  ACCOUNTING_SKIPPED: "Jurnal tidak dikirim",
};

export const buildDefaultFilters = () => ({
  status: "",
  bisnis_id: "",
  pelanggan_id: "",
  billing_type: "",
  division_code: "",
  date_from: "",
  date_to: "",
  efaktur_status: "",
  bupot_status: "",
  overdue_only: "",
  tax_pending: "",
  q: "",
  page: 1,
  perPage: 25,
});

export const fileSize = (bytes) => {
  const n = Number(bytes) || 0;
  if (n >= 1024 * 1024) return `${(n / 1024 / 1024).toFixed(1)} MB`;
  if (n >= 1024) return `${Math.round(n / 1024)} KB`;
  return `${n} B`;
};

export const ACCEPT_FILES = "application/pdf,image/jpeg,image/png,image/webp";
/** Lampiran Pendukung: + Word & Excel (backend memverifikasi isi file dan menolak dokumen bermakro). */
export const ACCEPT_ATTACHMENT_FILES = `${ACCEPT_FILES},.doc,.docx,.xls,.xlsx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`;
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
const OFFICE_EXT = /\.(docx?|xlsx?)$/i;

/** @param {{ office?: boolean }} opts office = izinkan Word/Excel (Lampiran Pendukung) */
export const checkFiles = (files, { office = false } = {}) => {
  for (const f of Array.from(files || [])) {
    if (f.size > MAX_FILE_BYTES) return `${f.name} melebihi 10 MB`;
    const basic = ACCEPT_FILES.split(",").includes(f.type);
    // Tipe MIME dokumen Office sering kosong/berbeda antar browser — cukup cek ekstensi; isi divalidasi server.
    if (!basic && !(office && OFFICE_EXT.test(f.name))) {
      return `${f.name}: format harus ${office ? "PDF, JPEG, PNG, WebP, Word (.doc/.docx), atau Excel (.xls/.xlsx)" : "PDF, JPEG, PNG, atau WebP"}`;
    }
  }
  return null;
};

export const notifySuccess = (openNotification, message) =>
  openNotification({ open: true, title: "Berhasil", message, alert: { color: "success" } });

export const notifyError = (openNotification, error, fallback = "Gagal memproses invoice") =>
  openNotification({ open: true, title: "Gagal", message: error?.message || fallback, alert: { color: "error" } });

/** Form hanya punya satu nilai invoice → awalan "Baris N:" dari mesin pajak tidak relevan. */
export const cleanMessage = (m) => String(m || "").replace(/^Baris \d+:\s*/, "");
