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
  { value: "CASH_TO_BANK", label: "Kas → Bank", hint: "Setoran kas ke rekening bank" }
];
export const directionLabel = (v) => DIRECTIONS.find((d) => d.value === v)?.label || "—";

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

/** Sumber/tujuan per arah. */
export const walletRoles = (direction) => (direction === "CASH_TO_BANK" ? { source: "KAS", target: "BANK" } : { source: "BANK", target: "KAS" });

/**
 * Ringkasan efek ke saldo kasir (sama dengan TransferKasBankRules.planMutations di be):
 * biaya admin selalu di rekening bank; dana dalam perjalanan menambah tujuan saat Konfirmasi Diterima.
 */
export function saldoEffect({ direction, amount, fee, inTransit }) {
  const a = parseAmount(amount);
  const f = parseAmount(fee);
  const bankToCash = direction !== "CASH_TO_BANK";
  return {
    bank: bankToCash ? -(a + f) : a - f,
    kas: bankToCash ? a : -a,
    sourceOut: bankToCash ? a + f : a,
    targetIn: bankToCash ? a : a - f,
    deferred: Boolean(inTransit)
  };
}

export const EMPTY_FORM = {
  bisnis_id: "",
  cabang_id: "",
  direction: "BANK_TO_CASH",
  bank_id: "",
  kas_id: "",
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
    bank_id: doc.bank?.id ? String(doc.bank.id) : "",
    kas_id: doc.kas?.id ? String(doc.kas.id) : "",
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
  const fee = parseAmount(v.fee_amount);
  return {
    bisnis_id: n(v.bisnis_id),
    cabang_id: n(v.cabang_id),
    direction: v.direction,
    bank_id: n(v.bank_id),
    kas_id: n(v.kas_id),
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
