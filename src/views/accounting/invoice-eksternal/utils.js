"use client";

import moment from "moment";

export const money = (v) => new Intl.NumberFormat("id-ID", { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(Number(v) || 0);
export const rupiah = (v) => `Rp ${money(v)}`;
export const formatDate = (v) => (v ? (moment(v).isValid() ? moment(v).format("DD MMM YYYY") : String(v).slice(0, 10)) : "—");
export const formatDateTime = (v) => (v ? (moment(v).isValid() ? moment(v).format("DD MMM YYYY HH:mm") : String(v)) : "—");
export const today = () => moment().format("YYYY-MM-DD");

export const STATUS_META = {
  DRAFT: { label: "Draft", color: "default" },
  DIAJUKAN: { label: "Menunggu Persetujuan", color: "warning" },
  DISETUJUI: { label: "Disetujui", color: "success" },
  DITOLAK: { label: "Ditolak", color: "error" },
  DIBATALKAN: { label: "Dibatalkan", color: "error" },
};

export const STATUS_TABS = [
  { value: "all", label: "Semua" },
  { value: "DRAFT", label: "Draft" },
  { value: "DIAJUKAN", label: "Diajukan" },
  { value: "DISETUJUI", label: "Disetujui" },
  { value: "DITOLAK", label: "Ditolak" },
  { value: "DIBATALKAN", label: "Dibatalkan" },
];

export const JENIS_LABELS = {
  SEWA_DT: "Sewa Dump Truck",
  SEWA_ALAT_BERAT: "Sewa Alat Berat",
  SEWA_KENDARAAN: "Sewa Kendaraan",
  HUTANG_LAIN: "Hutang Lain-lain",
};

export const ATTACHMENT_LABELS = {
  INVOICE: "Scan invoice",
  FAKTUR_PAJAK: "Faktur pajak",
  TIMESHEET: "Rekap timesheet",
  BAST: "BAST",
  LAINNYA: "Lainnya",
};

export const ACCOUNTING_LABELS = {
  PENDING: "Menunggu dikirim",
  PROCESSING: "Sedang dikirim",
  DELIVERED: "Terkirim ke akuntansi",
  FAILED: "Gagal kirim (dicoba ulang)",
  BLOCKED_MAPPING: "Menunggu mapping akun",
  DEAD_LETTER: "Gagal permanen",
};

export const emptyLine = (coaId = "") => ({ coa_id: coaId, equipment_id: "", uraian: "", satuan: "JAM", qty: "", harga: "", hm_awal: "", hm_akhir: "", kena_ppn: "Y", kena_pph: "Y" });

/** Nilai form dari detail invoice (edit draf). */
export function formFromInvoice(inv) {
  return {
    jenis: inv.jenis,
    bisnis_id: inv.bisnis?.id ? String(inv.bisnis.id) : "",
    division_code: inv.division_code || "",
    cabang_id: inv.cabang?.id ? String(inv.cabang.id) : "",
    partner_id: inv.partner?.id ? String(inv.partner.id) : "",
    partner_rekening_id: inv.rekening?.id ? String(inv.rekening.id) : "",
    no_invoice_vendor: inv.no_invoice_vendor || "",
    tgl_invoice: inv.tgl_invoice || "",
    tgl_terima: inv.tgl_terima || "",
    periode_awal: inv.periode_awal || "",
    periode_akhir: inv.periode_akhir || "",
    top_hari: inv.top_hari ?? "",
    due_date: inv.due_date || "",
    ap_coa_id: inv.ap_coa?.id ? String(inv.ap_coa.id) : "",
    uraian: inv.uraian || "",
    is_ppn: inv.is_ppn || "N",
    ppn_rate: inv.ppn_rate || "11.00",
    no_faktur_pajak: inv.no_faktur_pajak || "",
    tgl_faktur_pajak: inv.tgl_faktur_pajak || "",
    ppn_rp_override: inv.ppn_rp !== inv.ppn_calculated ? inv.ppn_rp : "",
    ppn_override_reason: inv.ppn_override_reason || "",
    pph_type: inv.pph_type || "NONE",
    pph_rate: ["PPH4_2", "PPH21"].includes(inv.pph_type) ? inv.pph_rate : "",
    pph_none_reason: inv.pph_none_reason || "",
    lines: (inv.lines || []).map((l) => ({
      coa_id: String(l.coa_id || ""),
      equipment_id: l.equipment_id ? String(l.equipment_id) : "",
      uraian: l.uraian || "",
      satuan: l.satuan || "LS",
      qty: l.qty ?? "",
      harga: l.harga ?? "",
      hm_awal: l.hm_awal ?? "",
      hm_akhir: l.hm_akhir ?? "",
      kena_ppn: l.kena_ppn || "Y",
      kena_pph: l.kena_pph || "Y",
    })),
  };
}

/** Payload request (angka total tidak dikirim — server menghitung ulang). */
export function payloadFromForm(v) {
  const n = (x) => (x === "" || x === null || x === undefined ? null : x);
  return {
    ...v,
    bisnis_id: n(v.bisnis_id),
    // PRD-KEU-ENT-001: divisi header (MTK wajib; MKG otomatis Rental di server).
    division_code: n(v.division_code),
    cabang_id: n(v.cabang_id),
    partner_id: n(v.partner_id),
    partner_rekening_id: n(v.partner_rekening_id),
    top_hari: v.top_hari === "" ? null : Number(v.top_hari),
    due_date: n(v.due_date),
    ap_coa_id: n(v.ap_coa_id),
    ppn_rp_override: n(v.ppn_rp_override),
    pph_rate: n(v.pph_rate),
    lines: v.lines.map((l) => ({ ...l, coa_id: n(l.coa_id), equipment_id: n(l.equipment_id), hm_awal: n(l.hm_awal), hm_akhir: n(l.hm_akhir) })),
  };
}
