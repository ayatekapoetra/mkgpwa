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
  PEMBELIAN_PO: "Purchase Order",
  PENGAJUAN_DANA: "Pengajuan Dana",
  PEMBELIAN_BBM: "Pembelian BBM",
};

// PRD-P2PAP-001 Tahap 1: Invoice Masukan pemasok atas PO (lawan pemasok, baris dari item PO, tanpa jurnal baru).
export const PURCHASE_JENIS = "PEMBELIAN_PO";
export const isPurchaseJenis = (jenis) => jenis === PURCHASE_JENIS;
export const PRICE_TOLERANCE = 5; // Rp (K-03); server penentu akhir

// PRD-APEXT-002: Invoice Masukan pemasok atas Pengajuan Dana metode kredit (utang diakui saat invoice disetujui).
export const FUND_JENIS = "PENGAJUAN_DANA";
export const isFundJenis = (jenis) => jenis === FUND_JENIS;
export const PEMASOK_JENIS = [
  { value: "BADAN", label: "Badan" },
  { value: "PERSEORANGAN", label: "Perseorangan" },
];

// FUEL-ACC-001: Invoice Masukan pemasok solar atas penerimaan (BAST) terverifikasi.
export const FUEL_JENIS = "PEMBELIAN_BBM";
export const isFuelJenis = (jenis) => jenis === FUEL_JENIS;
/** Satu invoice = satu PT + satu pemasok (sama dengan `key` dari GET /fuel-candidates). */
export const fuelGroupKey = (info) => (info ? `${info.bisnis_id}|${info.pemasok?.id}` : "");

/** Kelompok kandidat untuk pemilih; penerimaan milik draf yang sedang diubah ikut tampil (server menganggapnya sudah ditagih). */
export function fuelGroupsForPicker(groups = [], own = [], info = null) {
  if (!own.length || !info) return groups;
  const key = fuelGroupKey(info);
  const base = groups.find((g) => g.key === key) || { ...info, key, receipts: [] };
  const ids = new Set(base.receipts.map((r) => String(r.id)));
  const receipts = [...own.filter((r) => !ids.has(String(r.id))), ...base.receipts].sort((a, b) => `${a.tanggal}${a.nomor}`.localeCompare(`${b.tanggal}${b.nomor}`));
  return [{ ...base, receipts }, ...groups.filter((g) => g.key !== key)];
}

/** Jumlah liter ditagih & total rupiah penerimaan (dihitung per sen supaya tidak bergeser). */
export function fuelTotals(receipts = []) {
  const cents = (field) => receipts.reduce((sum, r) => sum + Math.round(Number(r[field] || 0) * 100), 0) / 100;
  return { liter: cents("liter_tagih"), total: cents("total") };
}

/** Isian form saat penerimaan dipilih: pemasok, tempo, dan data pajak ikut kelompoknya; angka yang diketik dikosongkan. */
export function fuelHeaderFromPick(prev, group, receipts, bisnisLabel = "") {
  const samePemasok = String(prev.fuel_info?.pemasok?.id || "") === String(group?.pemasok?.id || "");
  const pajak = group?.pemasok_pajak || {};
  return {
    ...prev,
    receipts,
    bisnis_id: group?.bisnis_id ? String(group.bisnis_id) : "",
    fuel_info: { pemasok: group?.pemasok || null, bisnis_id: group?.bisnis_id || null, bisnis_label: bisnisLabel || prev.fuel_info?.bisnis_label || "", pemasok_pajak: pajak, top_hari: group?.top_hari ?? null },
    ...(samePemasok ? {} : {
      top_hari: group?.top_hari != null ? String(group.top_hari) : "", due_date: "",
      pemasok_jenis: pajak.jenis || "BADAN", pemasok_npwp: pajak.npwp || "", pemasok_nik: pajak.nik || "",
    }),
    uraian: prev.uraian && !/^Pembelian solar /.test(prev.uraian) ? prev.uraian : `Pembelian solar ${[...new Set(receipts.map((r) => r.po?.nomor).filter(Boolean))].map((x) => `PO ${x}`).join(", ")}`.slice(0, 255),
    tagihan: "", ppn_rp_override: "", pph22_rp_override: "", pph_rp_override: "", variance_reason: "",
  };
}

/** Ringkasan PD/faktur/pemasok untuk kartu info (dari kandidat pencarian atau detail invoice). Tidak dikirim ke server. */
export function fundInfoFromCandidate(c, bisnisLabel = "") {
  if (!c) return null;
  return {
    pd: c.pd || null,
    faktur: c.faktur || null,
    pemasok: c.pemasok || null,
    rekening: c.rekening || null,
    bisnis_label: bisnisLabel,
    cabang_label: c.cabang?.nama || "",
    dpp: c.dpp ?? null,
    ppn: c.ppn ?? null,
    gross: c.gross ?? null,
  };
}

/** Header + baris form saat faktur PD dipilih: PT/cabang/pemasok dari faktur, baris dari item PD (bisa diubah). */
export function fundHeaderFromCandidate(prev, c, bisnisLabel = "") {
  if (!c) {
    return { ...prev, faktur_id: "", bisnis_id: "", cabang_id: "", ap_coa_id: "", top_hari: "", due_date: "", fund_info: null, lines: [emptyLine()] };
  }
  const ppn = Number(c.ppn_rate) > 0;
  const lines = (c.lines || []).map((l) => ({
    ...emptyLine(l.coa_id ? String(l.coa_id) : ""),
    uraian: l.uraian || "",
    satuan: l.satuan || "UNIT",
    satuan_asal: l.satuan_asal || "",
    qty: l.qty != null ? String(Number(l.qty)) : "",
    harga: l.harga != null ? String(Number(l.harga)) : "",
    kena_ppn: ppn ? "Y" : "N",
    kena_pph: l.kena_pph || "Y",
  }));
  return {
    ...prev,
    faktur_id: String(c.faktur.id),
    bisnis_id: c.bisnis_id ? String(c.bisnis_id) : "",
    cabang_id: c.cabang_id ? String(c.cabang_id) : "",
    division_code: "",
    ap_coa_id: c.ap_coa?.id ? String(c.ap_coa.id) : "",
    top_hari: c.pemasok?.top_hari != null ? String(c.pemasok.top_hari) : "",
    due_date: "",
    is_ppn: ppn ? "Y" : "N",
    ppn_rate: ppn ? c.ppn_rate : prev.ppn_rate,
    uraian: prev.uraian || c.pd?.narasi || `Invoice ${c.pd?.kode || ""}`.trim(),
    fund_info: fundInfoFromCandidate(c, bisnisLabel),
    lines: lines.length ? lines : [emptyLine()],
  };
}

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
    jenis_item: item.jenis_item || "BARANG",
    keterangan: item.keterangan || "",
    num_part: item.num_part || "",
    kategori: item.kategori || "",
    unit: item.unit || "",
    qty_po: item.qty_po,
    qty_dispatched: item.qty_dispatched,
    qty_invoiced: item.qty_invoiced,
    qty_invoiceable: item.qty_invoiceable,
    harga_po: item.harga_po,
    matched: Boolean(item.matched),
  }));
}

/**
 * Angka yang diketik user di sel tabel → string angka polos (titik desimal). Format Indonesia didukung:
 * "8.891.000" → "8891000", "1.250,5" → "1250.5", "1,5" → "1.5". Teks bukan angka dikembalikan apa adanya (divalidasi server).
 */
export function normalizeNumberInput(text) {
  const raw = String(text ?? "").replace(/\s|Rp/gi, "");
  if (!raw) return "";
  let clean = raw;
  if (raw.includes(",")) clean = raw.replace(/\./g, "").replace(",", ".");
  else if ((raw.match(/\./g) || []).length > 1 || /^\d{1,3}(\.\d{3})+$/.test(raw)) clean = raw.replace(/\./g, "");
  return /^-?\d+(\.\d+)?$/.test(clean) ? String(Number(clean)) : raw;
}

/** Tampilan sel angka (format id-ID); kosong → "—". */
export function formatNumberCell(value, decimals = 3) {
  if (value === "" || value === null || value === undefined) return "—";
  const n = Number(value);
  return Number.isFinite(n) ? new Intl.NumberFormat("id-ID", { maximumFractionDigits: decimals }).format(n) : String(value);
}

/** Teks cari item di tabel baris PO (nama, kode, part number, keterangan, unit). */
export function purchaseLineMatches(line, text) {
  const needle = String(text || "").trim().toLowerCase();
  if (!needle) return true;
  return [line.nama, line.kode_barang, line.num_part, line.keterangan, line.unit, line.kategori]
    .some((value) => value && String(value).toLowerCase().includes(needle));
}

/** Ringkas daftar barang/jasa PO untuk opsi pencarian: item yang cocok dengan pencarian didahulukan. */
export function candidateItemsSummary(candidate, max = 3) {
  const items = [...(candidate?.items || [])].sort((a, b) => Number(Boolean(b.matched)) - Number(Boolean(a.matched)));
  const shown = items.slice(0, max).map((item) => `${item.nama || item.kode_barang || "—"} (${Number(item.qty_po)} ${item.satuan || ""})`.replace(" )", ")"));
  return items.length > max ? `${shown.join(", ")} +${items.length - max} item lain` : shown.join(", ");
}

const TOP_LABELS = { CASH: "Tunai", CREDIT: "Kredit", INSTALLMENT: "Cicilan" };
const dayDiff = (from, to) => {
  const a = moment(from, "YYYY-MM-DD", true);
  const b = moment(to, "YYYY-MM-DD", true);
  return a.isValid() && b.isValid() ? b.diff(a, "days") : null;
};
const toCents = (v) => Math.round((Number(v) || 0) * 100);

/** Nomor referensi di catatan PO (mis. "02/102/SPH/CPA/XII/2026"): token ≥ 3 segmen dipisah "/". */
export function noteReferences(text) {
  const found = String(text || "").match(/[A-Za-z0-9.-]+(?:\/[A-Za-z0-9.-]+){2,}/g) || [];
  const isDate = (ref) => /^\d{1,2}\/\d{1,2}\/\d{2,4}$/.test(ref);
  return [...new Set(found)].filter((ref) => !isDate(ref)).map((ref) => ({ ref, label: /\/SPH\//i.test(ref) ? `SPH ${ref}` : ref }));
}

/**
 * Ringkasan kartu info PO terpilih: pembayaran faktur, komposisi DPP/PPN, progres DO per item,
 * jarak tanggal PO → close, dan jatuh tempo faktur relatif terhadap `todayYmd`.
 */
export function poInfoSummary(candidate, todayYmd = today()) {
  if (!candidate) return null;
  const items = candidate.items || [];
  const total = toCents(candidate.faktur_grandtotal);
  const sisa = Math.min(Math.max(toCents(candidate.faktur_sisa ?? candidate.faktur_grandtotal), 0), total);
  const paid = total - sisa;
  const dpp = items.reduce((sum, i) => sum + toCents(i.dpp_po), 0);
  const ppn = items.reduce((sum, i) => sum + toCents(i.ppn_po), 0);
  const qtyPo = items.reduce((sum, i) => sum + (Number(i.qty_po) || 0), 0);
  const qtyDo = items.reduce((sum, i) => sum + Math.min(Number(i.qty_dispatched) || 0, Number(i.qty_po) || 0), 0);
  const units = [...new Set(items.map((i) => i.satuan).filter(Boolean))];
  const dueIn = dayDiff(todayYmd, candidate.faktur_due_date);
  const topType = String(candidate.top_type || "").toUpperCase();
  return {
    metode: TOP_LABELS[topType] || (candidate.metode ? candidate.metode.charAt(0).toUpperCase() + candidate.metode.slice(1) : "—"),
    isCash: topType === "CASH" || String(candidate.metode || "").toLowerCase() === "tunai",
    total: total / 100,
    paid: paid / 100,
    sisa: sisa / 100,
    paidPct: total > 0 ? Math.round((paid * 100) / total) : 0,
    dpp: dpp / 100,
    ppn: ppn / 100,
    itemCount: items.length,
    jasaCount: items.filter((i) => i.jenis_item === "JASA").length,
    qtyLabel: units.length === 1 ? `${money(qtyPo)} ${units[0]}` : `${items.length} jenis satuan`,
    doItems: items.filter((i) => (Number(i.qty_dispatched) || 0) >= (Number(i.qty_po) || 0) && Number(i.qty_po) > 0).length,
    doPct: qtyPo > 0 ? Math.round((qtyDo * 100) / qtyPo) : 0,
    closeAfterDays: dayDiff(candidate.po_date, candidate.close_date),
    dueInDays: dueIn,
    dueStatus: dueIn == null ? null : dueIn < 0 ? "OVERDUE" : dueIn <= 7 ? "SOON" : "OK",
    references: noteReferences(candidate.catatan),
  };
}

const isCashCandidate = (c) => Boolean(c) && (String(c.top_type || "").toUpperCase() === "CASH" || String(c.metode || "").toLowerCase() === "tunai");

/** Header form saat PO dipilih. */
export function purchaseHeaderFromCandidate(prev, candidate) {
  const pemasok = candidate?.pemasok;
  const pemasokChanged = pemasok && String(pemasok.id) !== String(prev.pemasok_id || "");
  return {
    ...prev,
    // Memilih PO sekaligus menentukan PT, cabang, dan pemasok; TOP default pemasok dipakai bila pemasok berganti.
    bisnis_id: candidate?.bisnis?.id ? String(candidate.bisnis.id) : prev.bisnis_id,
    cabang_id: candidate ? (candidate.cabang?.id ? String(candidate.cabang.id) : "") : prev.cabang_id,
    division_code: candidate ? "" : prev.division_code,
    pemasok_id: pemasok ? String(pemasok.id) : prev.pemasok_id,
    // Faktur tunai: TOP dibiarkan kosong (server memakai 0); kredit/cicilan: TOP default pemasok.
    top_hari: isCashCandidate(candidate) ? "" : pemasokChanged && pemasok.top_hari != null ? String(pemasok.top_hari) : prev.top_hari,
    po_id: candidate ? String(candidate.po_id) : "",
    faktur_id: candidate ? String(candidate.faktur_id) : "",
    is_ppn: candidate && Number(candidate.ppn_rate) > 0 ? "Y" : "N",
    ppn_rate: candidate && Number(candidate.ppn_rate) > 0 ? candidate.ppn_rate : prev.ppn_rate,
    uraian: candidate ? `Invoice PO ${candidate.kdpo}` : prev.uraian,
    po_label: candidate ? `${candidate.kdpo} · faktur ${candidate.kdfb || "-"}` : "",
    purchase_lines: purchaseLinesFromCandidate(candidate),
  };
}

/** Jenis file lampiran untuk thumbnail/pratinjau: "image" | "pdf" | "other" (dari datatype atau ekstensi URL). */
export function attachmentFileType(file) {
  const ext = String(file?.datatype || String(file?.url || "").split("?")[0].split(".").pop() || "").toLowerCase();
  if (["jpg", "jpeg", "png", "webp", "gif"].includes(ext)) return "image";
  if (ext === "pdf") return "pdf";
  return "other";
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

/** Isian PEMBELIAN_BBM dari detail invoice; angka yang sama dengan hitungan PO dikosongkan lagi. */
function fuelFormFields(inv) {
  if (!isFuelJenis(inv.jenis)) return { receipts: [], fuel_info: null, tagihan: "", pph22_rp_override: "", pph_rp_override: "" };
  const calc = inv.calculated || {};
  const typed = (value, computed) => (value != null && Number(value) !== Number(computed) ? String(Number(value)) : "");
  return {
    receipts: (inv.lines || []).map((l) => l.fuel_receipt).filter(Boolean),
    fuel_info: { pemasok: inv.pemasok || null, bisnis_id: inv.bisnis?.id || null, bisnis_label: inv.bisnis?.nama || "", pemasok_pajak: inv.pemasok_pajak || {}, top_hari: inv.top_hari ?? null },
    tagihan: typed(inv.netto_bayar, calc.total),
    pph22_rp_override: typed(inv.pph22_rp, calc.pph22),
    pph_rp_override: typed(inv.pph_rp, calc.pph23),
  };
}

/** Nilai form dari detail invoice (edit draf). */
export function formFromInvoice(inv) {
  const purchase = isPurchaseJenis(inv.jenis);
  return {
    pemasok_id: inv.pemasok?.id ? String(inv.pemasok.id) : "",
    po_id: inv.po?.id ? String(inv.po.id) : "",
    faktur_id: inv.faktur?.id ? String(inv.faktur.id) : "",
    po_label: inv.po ? `${inv.po.kdpo} · faktur ${inv.faktur?.kdfb || "-"}` : "",
    // Label ringkasan saat mengubah draf PEMBELIAN_PO (tidak dikirim ke server).
    bisnis_label: inv.bisnis ? `${inv.bisnis.kode || ""} — ${inv.bisnis.nama || ""}` : "",
    cabang_label: inv.cabang?.nama || "",
    pemasok_label: inv.pemasok ? `${inv.pemasok.kode || ""} ${inv.pemasok.nama || ""}`.trim() : "",
    variance_reason: inv.variance_reason || "",
    // PRD-APEXT-002: data pajak pemasok diisi di invoice (K3).
    pemasok_jenis: inv.pemasok_pajak?.jenis || "",
    pemasok_npwp: inv.pemasok_pajak?.npwp || "",
    pemasok_nik: inv.pemasok_pajak?.nik || "",
    fund_info: isFundJenis(inv.jenis) ? {
      pd: inv.pd || null,
      faktur: inv.faktur || null,
      pemasok: inv.pemasok || null,
      rekening: inv.rekening || null,
      bisnis_label: inv.bisnis ? `${inv.bisnis.kode || ""} — ${inv.bisnis.nama || ""}` : "",
      cabang_label: inv.cabang?.nama || "",
      dpp: inv.pd?.dpp ?? null,
      gross: inv.pd?.gross ?? null,
    } : null,
    ...fuelFormFields(inv),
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
  if (isFuelJenis(v.jenis)) {
    // PT, pemasok, akun hutang 21003, dan nilai per penerimaan ditentukan server.
    return {
      jenis: v.jenis,
      receipt_ids: (v.receipts || []).map((r) => Number(r.id)),
      no_invoice_vendor: v.no_invoice_vendor,
      tgl_invoice: v.tgl_invoice,
      tgl_terima: n(v.tgl_terima),
      top_hari: v.top_hari === "" ? null : Number(v.top_hari),
      due_date: n(v.due_date),
      uraian: v.uraian,
      no_faktur_pajak: v.no_faktur_pajak,
      tgl_faktur_pajak: n(v.tgl_faktur_pajak),
      pemasok_jenis: v.pemasok_jenis || "BADAN",
      pemasok_npwp: n(v.pemasok_npwp),
      pemasok_nik: n(v.pemasok_nik),
      tagihan: n(v.tagihan),
      ppn_rp_override: n(v.ppn_rp_override),
      pph22_rp_override: n(v.pph22_rp_override),
      pph_rp_override: n(v.pph_rp_override),
      variance_reason: n(v.variance_reason),
    };
  }
  if (isFundJenis(v.jenis)) {
    // PT, cabang, pemasok, PD, rekening dikunci server dari faktur PD; divisi ikut PD.
    return {
      jenis: v.jenis,
      faktur_id: n(v.faktur_id),
      bisnis_id: n(v.bisnis_id),
      ...(v.division_code ? { division_code: v.division_code } : {}),
      no_invoice_vendor: v.no_invoice_vendor,
      tgl_invoice: v.tgl_invoice,
      tgl_terima: n(v.tgl_terima),
      top_hari: v.top_hari === "" ? null : Number(v.top_hari),
      due_date: n(v.due_date),
      ap_coa_id: n(v.ap_coa_id),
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
      pemasok_jenis: n(v.pemasok_jenis),
      pemasok_npwp: n(v.pemasok_npwp),
      pemasok_nik: n(v.pemasok_nik),
      lines: v.lines.map((l) => ({ coa_id: n(l.coa_id), uraian: l.uraian, satuan: l.satuan, qty: n(l.qty), harga: n(l.harga), kena_ppn: l.kena_ppn, kena_pph: l.kena_pph })),
    };
  }
  if (isPurchaseJenis(v.jenis)) {
    // Lawan pemasok; akun hutang (Hutang Dagang) & akun baris ditentukan server.
    return {
      jenis: v.jenis,
      bisnis_id: n(v.bisnis_id),
      // Invoice PO tidak membuat jurnal: divisi tidak diminta (dikirim hanya bila ada nilai lama).
      ...(v.division_code ? { division_code: v.division_code } : {}),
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
  const { pemasok_id, po_id, faktur_id, po_label, variance_reason, purchase_lines, bisnis_label, cabang_label, pemasok_label, pemasok_jenis, pemasok_npwp, pemasok_nik, fund_info, receipts, fuel_info, tagihan, pph22_rp_override, pph_rp_override, ...rest } = v; // eslint-disable-line no-unused-vars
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
