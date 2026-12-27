import moment from "moment";

export const money = (v) => new Intl.NumberFormat("id-ID", { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(Number(v) || 0);
export const rupiah = (v) => `Rp ${money(v)}`;
export const formatDate = (v) => (v ? (moment(v).isValid() ? moment(v).format("DD MMM YYYY") : String(v).slice(0, 10)) : "—");
export const formatDateTime = (v) => (v ? (moment(v).isValid() ? moment(v).format("DD MMM YYYY HH:mm") : String(v)) : "—");
export const today = () => moment().format("YYYY-MM-DD");

export const STATUS_META = {
  DRAFT: { label: "Draft", color: "default" },
  DIAJUKAN: { label: "Diajukan", color: "primary" },
  DIBATALKAN: { label: "Dibatalkan", color: "error" }
};

export const STATUS_TABS = [
  { value: "all", label: "Semua" },
  { value: "DRAFT", label: "Draft" },
  { value: "DIAJUKAN", label: "Diajukan" },
  { value: "DIBATALKAN", label: "Dibatalkan" }
];

/** Status kiriman ke mkgkeu (integration_outbox) dalam bahasa awam. */
export const OUTBOX_LABELS = {
  PENDING: "Menunggu dikirim ke akuntansi",
  PROCESSING: "Sedang dikirim",
  DELIVERED: "Diterima akuntansi (jurnal Disetujui, menunggu Post)",
  BLOCKED_MAPPING: "Tertahan: perlu pemetaan akun di mkgkeu",
  FAILED: "Gagal dikirim (akan dicoba ulang)",
  DEAD: "Gagal permanen — hubungi akunting"
};

/** Saldo yang dipakai pemeriksaan Ajukan: `available` (projected − pengajuan belum diterima mkgkeu); be lama → projected. */
export function saldoAvailable(saldo) {
  if (!saldo) return null;
  const v = saldo.available ?? saldo.projected;
  return Number.isFinite(Number(v)) ? Number(v) : null;
}

/**
 * Pemeriksaan saldo di form (sama dengan be PettyCashRules.balanceCheck): total > saldo tersedia → Ajukan ditolak.
 * Saldo tidak terbaca → tidak dianggap kurang (be hanya memberi peringatan).
 */
export function balanceStatus(kas, total) {
  const available = saldoAvailable(kas?.saldo);
  if (available === null) return { insufficient: false, available: null, shortfall: 0, inFlight: 0 };
  const cents = (v) => Math.round(Number(v || 0) * 100);
  const shortfall = (cents(total) - cents(available)) / 100;
  return { insufficient: shortfall > 0, available, shortfall: Math.max(shortfall, 0), inFlight: Number(kas.saldo.in_flight || 0) };
}

/** Satuan = sys_options group 'satuan' (disimpan `nilai`, mis. "pcs"; ditampilkan `teks`). */
export const DEFAULT_SATUAN = "unit";

export const emptyLine = () => ({ coa_id: "", uraian: "", qty: "1", satuan: "pcs", harga: "" });

/** Qty dari input: desimal titik atau koma (maks 3 desimal), tanpa pemisah ribuan. */
export function parseQty(v) {
  const n = Number(String(v ?? "").trim().replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}

/** Subtotal baris = qty × harga, dibulatkan ke sen (sama dengan server). */
export function lineSubtotal(line) {
  return Math.round(parseQty(line.qty) * parseAmount(line.harga) * 100) / 100;
}

/** Angka dari input (boleh format Indonesia "1.500.000,50"). */
export function parseAmount(v) {
  const s = String(v ?? "").trim();
  if (!s) return 0;
  const normalized = /^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(s) ? s.replace(/\./g, "").replace(",", ".") : s.replace(",", ".");
  const n = Number(normalized);
  return Number.isFinite(n) ? n : 0;
}

export function formFromDoc(doc) {
  return {
    bisnis_id: doc.bisnis?.id ? String(doc.bisnis.id) : "",
    kas_id: doc.kas?.id ? String(doc.kas.id) : "",
    cabang_id: doc.cabang?.id ? String(doc.cabang.id) : "",
    division_code: doc.division_code || "",
    trx_date: doc.trx_date || today(),
    penerima: doc.penerima || "",
    uraian: doc.uraian || "",
    lines: (doc.lines || []).map((l) => ({
      coa_id: String(l.coa_id),
      uraian: l.uraian || "",
      qty: String(Number(l.qty) || 1),
      satuan: String(l.satuan || DEFAULT_SATUAN).toLowerCase(),
      harga: String(Number(l.harga) > 0 ? l.harga : l.amount)
    }))
  };
}

export function payloadFromForm(v) {
  const n = (x) => (x === "" || x === null || x === undefined ? null : x);
  return {
    bisnis_id: n(v.bisnis_id),
    kas_id: n(v.kas_id),
    cabang_id: n(v.cabang_id),
    division_code: n(v.division_code),
    trx_date: v.trx_date,
    penerima: n(v.penerima),
    uraian: v.uraian,
    lines: v.lines.map((l) => ({
      coa_id: n(l.coa_id),
      uraian: n(l.uraian),
      qty: String(Math.round(parseQty(l.qty) * 1000) / 1000),
      satuan: n(String(l.satuan || "").trim().toLowerCase()),
      harga: parseAmount(l.harga).toFixed(2)
    }))
  };
}
