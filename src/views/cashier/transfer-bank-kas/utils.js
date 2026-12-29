import moment from "moment";

export const BASE = "/transfer-bank-kas";

export const money = (v) => new Intl.NumberFormat("id-ID", { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(Number(v) || 0);
export const rupiah = (v) => `Rp ${money(v)}`;
export const formatDate = (v) => (v ? (moment(v).isValid() ? moment(v).format("DD MMM YYYY") : String(v).slice(0, 10)) : "—");
export const formatDateTime = (v) => (v ? (moment(v).isValid() ? moment(v).format("DD MMM YYYY HH:mm") : String(v)) : "—");
export const today = () => moment().format("YYYY-MM-DD");

export const STATUS_META = {
  DRAFT: { label: "Draft", color: "default" },
  DALAM_PERJALANAN: { label: "Dalam Perjalanan", color: "warning" },
  SELESAI: { label: "Selesai", color: "success" },
  DIBATALKAN: { label: "Dibatalkan", color: "error" },
  LEGACY: { label: "Data Lama", color: "default" }
};

export const DIRECTIONS = [
  { value: "BANK_TO_CASH", label: "Bank → Kas", hint: "Pengisian kas kecil dari rekening bank" },
  { value: "CASH_TO_BANK", label: "Kas → Bank", hint: "Setoran kas ke rekening bank" },
  { value: "BANK_TO_BANK", label: "Bank → Bank", hint: "Pemindahbukuan antar rekening bank" },
  { value: "CASH_TO_CASH", label: "Kas → Kas", hint: "Pemindahan dana antar kas" }
];
export const directionLabel = (v) => DIRECTIONS.find((d) => d.value === v)?.label || "—";
const LEGACY_DIRECTIONS = ["BANK_TO_CASH", "CASH_TO_BANK"];
/**
 * Arah yang boleh dipilih menurut be (`options.directions`, bergantung DDL). Opsi belum dimuat → null (semua tampil);
 * be lama tanpa `directions` → hanya Bank → Kas & Kas → Bank (be lama menolak arah baru).
 */
export const activeDirections = (options) => (Array.isArray(options?.directions) ? options.directions : options ? LEGACY_DIRECTIONS : null);
export const directionInactive = (options, direction, current) => {
  const active = activeDirections(options);
  return Boolean(active) && !active.includes(direction) && direction !== current;
};

/** Status kiriman ke mkgkeu (integration_outbox) dalam bahasa awam. */
export const OUTBOX_LABELS = {
  PENDING: "Menunggu dikirim ke akuntansi",
  PROCESSING: "Sedang dikirim",
  DELIVERED: "Diterima akuntansi (jurnal Disetujui, menunggu Post)",
  BLOCKED_MAPPING: "Tertahan: perlu pemetaan dompet/akun di mkgkeu",
  FAILED: "Gagal dikirim (akan dicoba ulang)",
  DEAD_LETTER: "Gagal permanen — hubungi akunting",
  DEAD: "Gagal permanen — hubungi akunting"
};

export const OUTBOX_EVENT_LABELS = {
  CASH_TRANSFER_SUBMITTED: "Pengajuan",
  CASH_TRANSFER_RECEIVED: "Konfirmasi diterima",
  CASH_TRANSFER_CANCELLED: "Pembatalan"
};

/** Angka dari input (boleh format Indonesia "1.500.000,50"). */
export function parseAmount(v) {
  const s = String(v ?? "").trim();
  if (!s) return 0;
  const normalized = /^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(s) ? s.replace(/\./g, "").replace(",", ".") : s.replace(",", ".");
  const n = Number(normalized);
  return Number.isFinite(n) ? n : 0;
}

const ROLES = {
  BANK_TO_CASH: { source: "BANK", target: "KAS" },
  CASH_TO_BANK: { source: "KAS", target: "BANK" },
  BANK_TO_BANK: { source: "BANK", target: "BANK" },
  CASH_TO_CASH: { source: "KAS", target: "KAS" }
};

/** Jenis dompet sumber/tujuan per arah (sama dengan TransferKasBankRules.walletRoles di be). */
export const walletRoles = (direction) => ROLES[direction] || ROLES.BANK_TO_CASH;

/** Rekening bank penanggung biaya admin: "SOURCE" (Bank→Kas, Bank→Bank), "TARGET" (Kas→Bank), null (Kas→Kas). */
export const feeSide = (direction) => (direction === "CASH_TO_CASH" ? null : direction === "CASH_TO_BANK" ? "TARGET" : "SOURCE");

/** Label dompet per sisi, mis. "Rekening bank sumber", "Kas tujuan". */
export const walletLabel = (direction, side) => `${walletRoles(direction)[side] === "BANK" ? "Rekening bank" : "Kas"} ${side === "target" ? "tujuan" : "sumber"}`;

/**
 * Ringkasan efek ke saldo kasir (sama dengan TransferKasBankRules.planMutations di be):
 * biaya admin di rekening bank penanggung (feeSide); dana dalam perjalanan menambah tujuan saat Konfirmasi Diterima.
 */
export function saldoEffect({ direction, amount, fee, inTransit }) {
  const a = parseAmount(amount);
  const side = feeSide(direction);
  const f = side ? parseAmount(fee) : 0;
  return {
    sourceOut: side === "SOURCE" ? a + f : a,
    targetIn: side === "TARGET" ? a - f : a,
    feeSide: f > 0 ? side : null,
    deferred: Boolean(inTransit)
  };
}

/**
 * Ganti arah: pertahankan dompet yang jenisnya masih cocok (mis. Bank→Kas ⇄ Kas→Bank menukar sisi),
 * kosongkan tujuan bila sama dengan sumber (arah sejenis), hapus biaya admin untuk Kas→Kas.
 */
export function switchDirection(prev, direction) {
  const before = walletRoles(prev.direction);
  const after = walletRoles(direction);
  const pick = (type, prefer) => {
    for (const side of prefer === "source" ? ["source", "target"] : ["target", "source"]) {
      if (before[side] === type && prev[`${side}_id`]) return prev[`${side}_id`];
    }
    return "";
  };
  const sourceId = pick(after.source, "source");
  let targetId = pick(after.target, "target");
  if (after.source === after.target && sourceId && sourceId === targetId) targetId = "";
  const keepFee = Boolean(feeSide(direction));
  return { ...prev, direction, source_id: sourceId, target_id: targetId, fee_amount: keepFee ? prev.fee_amount : "", fee_coa_id: keepFee ? prev.fee_coa_id : "" };
}

export const EMPTY_FORM = {
  bisnis_id: "",
  cabang_id: "",
  direction: "BANK_TO_CASH",
  source_id: "",
  target_id: "",
  out_date: today(),
  amount: "",
  fee_amount: "",
  fee_coa_id: "",
  in_transit: false,
  transit_coa_id: "",
  reference: "",
  uraian: ""
};

export function formFromDoc(doc) {
  return {
    bisnis_id: doc.bisnis?.id ? String(doc.bisnis.id) : "",
    cabang_id: doc.cabang?.id ? String(doc.cabang.id) : "",
    direction: doc.direction || "BANK_TO_CASH",
    source_id: doc.source?.id ? String(doc.source.id) : "",
    target_id: doc.target?.id ? String(doc.target.id) : "",
    out_date: doc.out_date || today(),
    amount: doc.amount ? String(doc.amount) : "",
    fee_amount: Number(doc.fee_amount) > 0 ? String(doc.fee_amount) : "",
    fee_coa_id: doc.fee_coa?.id ? String(doc.fee_coa.id) : "",
    in_transit: Boolean(doc.in_transit),
    transit_coa_id: doc.transit_coa?.id ? String(doc.transit_coa.id) : "",
    reference: doc.reference || "",
    uraian: doc.uraian || ""
  };
}

export function payloadFromForm(v) {
  const n = (x) => (x === "" || x === null || x === undefined ? null : x);
  const fee = feeSide(v.direction) ? parseAmount(v.fee_amount) : 0;
  const roles = walletRoles(v.direction);
  // Arah campuran juga dikirim sebagai bank_id/kas_id (kompatibel be lama); be baru memakai source_id/target_id.
  const legacy = roles.source !== roles.target
    ? { bank_id: n(roles.source === "BANK" ? v.source_id : v.target_id), kas_id: n(roles.source === "KAS" ? v.source_id : v.target_id) }
    : {};
  return {
    bisnis_id: n(v.bisnis_id),
    cabang_id: n(v.cabang_id),
    direction: v.direction,
    source_id: n(v.source_id),
    target_id: n(v.target_id),
    ...legacy,
    out_date: v.out_date,
    amount: parseAmount(v.amount).toFixed(2),
    fee_amount: fee.toFixed(2),
    fee_coa_id: fee > 0 ? n(v.fee_coa_id) : null,
    in_transit: Boolean(v.in_transit),
    transit_coa_id: v.in_transit ? n(v.transit_coa_id) : null,
    reference: n(String(v.reference || "").trim()),
    uraian: String(v.uraian || "").trim()
  };
}
