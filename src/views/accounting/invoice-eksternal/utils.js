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
  PEMBELIAN_PO: "Pembelian (PO)",
};

// PRD-P2PAP-001 Tahap 1: Invoice Masukan pemasok atas PO (lawan pemasok, baris dari item PO, tanpa jurnal baru).
export const PURCHASE_JENIS = "PEMBELIAN_PO";
export const isPurchaseJenis = (jenis) => jenis === PURCHASE_JENIS;
export const PRICE_TOLERANCE = 5; // Rp (K-03); server penentu akhir

/** Baris form dari item kandidat PO: semua item dipilih, qty = sisa yang bisa ditagih, harga = harga PO. */
export function purchaseLinesFromCandidate(candidate) {
  return (candidate?.items || []).map((item) => ({
    poitem_id: String(item.poitem_id),
    selected: Number(item.qty_invoiceable) > 0,
    qty: Number(item.qty_invoiceable) > 0 ? String(Number(item.qty_invoiceable)) : "",
    harga: String(Number(item.harga_default ?? item.harga_po)),
    nama: item.nama || "",
    kode_barang: item.kode_barang || "",
    satuan: item.satuan || "",
    qty_po: item.qty_po,
    qty_invoiceable: item.qty_invoiceable,
    harga_po: item.harga_po,
  }));
}

/** Header form saat PO dipilih. */
export function purchaseHeaderFromCandidate(prev, candidate) {
  return {
    ...prev,
    po_id: candidate ? String(candidate.po_id) : "",
    faktur_id: candidate ? String(candidate.faktur_id) : "",
    is_ppn: candidate && Number(candidate.ppn_rate) > 0 ? "Y" : "N",
    ppn_rate: candidate && Number(candidate.ppn_rate) > 0 ? candidate.ppn_rate : prev.ppn_rate,
    uraian: candidate ? `Invoice PO ${candidate.kdpo}` : prev.uraian,
    purchase_lines: purchaseLinesFromCandidate(candidate),
  };
}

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
  const purchase = isPurchaseJenis(inv.jenis);
  return {
    pemasok_id: inv.pemasok?.id ? String(inv.pemasok.id) : "",
    po_id: inv.po?.id ? String(inv.po.id) : "",
    faktur_id: inv.faktur?.id ? String(inv.faktur.id) : "",
    po_label: inv.po ? `${inv.po.kdpo} · faktur ${inv.faktur?.kdfb || "-"}` : "",
    variance_reason: inv.variance_reason || "",
    purchase_lines: purchase
      ? (inv.lines || []).map((l) => ({
          poitem_id: String(l.poitem_id),
          selected: true,
          qty: l.qty != null ? String(Number(l.qty)) : "",
          harga: l.harga != null ? String(Number(l.harga)) : "",
          nama: l.uraian || "",
          kode_barang: l.kode_barang || "",
          satuan: l.satuan || "",
          harga_po: l.harga_po,
        }))
      : [],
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
    lines: purchase ? [emptyLine()] : (inv.lines || []).map((l) => ({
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
  if (isPurchaseJenis(v.jenis)) {
    // Lawan pemasok; akun hutang (Hutang Dagang) & akun baris ditentukan server.
    return {
      jenis: v.jenis,
      bisnis_id: n(v.bisnis_id),
      division_code: n(v.division_code),
      cabang_id: n(v.cabang_id),
      pemasok_id: n(v.pemasok_id),
      po_id: n(v.po_id),
      faktur_id: n(v.faktur_id),
      no_invoice_vendor: v.no_invoice_vendor,
      tgl_invoice: v.tgl_invoice,
      tgl_terima: n(v.tgl_terima),
      top_hari: v.top_hari === "" ? null : Number(v.top_hari),
      due_date: n(v.due_date),
      uraian: v.uraian,
      is_ppn: v.is_ppn,
      ppn_rate: v.ppn_rate,
      no_faktur_pajak: v.no_faktur_pajak,
      tgl_faktur_pajak: n(v.tgl_faktur_pajak),
      ppn_rp_override: n(v.ppn_rp_override),
      ppn_override_reason: v.ppn_override_reason,
      pph_type: v.pph_type,
      pph_rate: n(v.pph_rate),
      pph_none_reason: v.pph_none_reason,
      variance_reason: n(v.variance_reason),
      lines: (v.purchase_lines || []).filter((l) => l.selected).map((l) => ({ poitem_id: n(l.poitem_id), qty: n(l.qty), harga: n(l.harga) })),
    };
  }
  const { pemasok_id, po_id, faktur_id, po_label, variance_reason, purchase_lines, ...rest } = v; // eslint-disable-line no-unused-vars
  return {
    ...rest,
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
