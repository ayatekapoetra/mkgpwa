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

// ---------------------------------------------------------------------------
// Form: nominal, tukar sisi, perkiraan jurnal, kesiapan pengajuan
// ---------------------------------------------------------------------------

const HURUF = ["", "Satu", "Dua", "Tiga", "Empat", "Lima", "Enam", "Tujuh", "Delapan", "Sembilan", "Sepuluh", "Sebelas"];
function pembilang(n) {
  if (n < 12) return ` ${HURUF[n]}`;
  if (n < 20) return `${pembilang(n - 10)} Belas`;
  if (n < 100) return `${pembilang(Math.floor(n / 10))} Puluh${pembilang(n % 10)}`;
  if (n < 200) return ` Seratus${pembilang(n - 100)}`;
  if (n < 1000) return `${pembilang(Math.floor(n / 100))} Ratus${pembilang(n % 100)}`;
  if (n < 2000) return ` Seribu${pembilang(n - 1000)}`;
  if (n < 1e6) return `${pembilang(Math.floor(n / 1000))} Ribu${pembilang(n % 1000)}`;
  if (n < 1e9) return `${pembilang(Math.floor(n / 1e6))} Juta${pembilang(n % 1e6)}`;
  if (n < 1e12) return `${pembilang(Math.floor(n / 1e9))} Miliar${pembilang(n % 1e9)}`;
  if (n < 1e15) return `${pembilang(Math.floor(n / 1e12))} Triliun${pembilang(n % 1e12)}`;
  return "";
}

/** Terbilang Rupiah, mis. 25000000 → "Dua Puluh Lima Juta Rupiah"; sen ikut bila ada. */
export function terbilang(value) {
  const v = Math.abs(Number(value) || 0);
  const whole = Math.floor(v);
  const sen = Math.round((v - whole) * 100);
  if (!whole && !sen) return "";
  const head = whole ? `${pembilang(whole).replace(/\s+/g, " ").trim()} Rupiah` : "Nol Rupiah";
  return sen ? `${head} ${pembilang(sen).replace(/\s+/g, " ").trim()} Sen` : head;
}

/** Tampilan nominal di input saat tidak difokus: "25000000" → "25.000.000"; teks tak terbaca dibiarkan. */
export function formatAmountInput(v) {
  const s = String(v ?? "").trim();
  if (!s) return "";
  const n = parseAmount(s);
  return n > 0 ? new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(n) : s;
}

/** Tukar sumber ⇄ tujuan: arah sejenis menukar dompet; arah campuran membalik arah (Bank → Kas ⇄ Kas → Bank). */
export function swapSides(prev) {
  const r = walletRoles(prev.direction);
  if (r.source === r.target) return { ...prev, source_id: prev.target_id, target_id: prev.source_id };
  return switchDirection(prev, prev.direction === "CASH_TO_BANK" ? "BANK_TO_CASH" : "CASH_TO_BANK");
}

const walletAccount = (w) => ({ code: String(w?.keu_mapping?.keu_coa_code || "").trim() || "—", name: w?.name || "—" });
const coaAccount = (c, missing) => (c ? { code: String(c.alias || c.kode || "—"), name: c.nama || "" } : { code: "—", name: missing });

/**
 * Perkiraan jurnal yang dibuat mkgkeu saat diajukan (cermin buildTransferJournalLines di mkgkeu cash-transfer.service):
 * langsung → satu jurnal; dana dalam perjalanan → jurnal dana keluar (Ajukan) + dana diterima (Konfirmasi Diterima).
 */
export function journalPreview({ direction, amount, fee, inTransit, source, target, feeCoa, transitCoa }) {
  const a = parseAmount(amount);
  if (!source || !target || a <= 0) return [];
  const side = feeSide(direction);
  const f = side ? parseAmount(fee) : 0;
  const line = (acc, debit, credit) => ({ ...acc, debit, credit });
  const feeLines = (bank) => (f > 0 ? [line(coaAccount(feeCoa, "Akun biaya admin belum dipilih"), f, 0), line(walletAccount(bank), 0, f)] : []);
  const src = walletAccount(source);
  const dst = walletAccount(target);
  if (!inTransit) {
    return [{ key: "DIRECT", title: "Jurnal transfer", when: "Saat diajukan", lines: [line(dst, a, 0), line(src, 0, a), ...(side ? feeLines(side === "SOURCE" ? source : target) : [])] }];
  }
  const transit = coaAccount(transitCoa, "Akun dana dalam perjalanan belum dipilih");
  return [
    { key: "OUT", title: "Dana keluar", when: "Saat diajukan", lines: [line(transit, a, 0), line(src, 0, a), ...(side === "SOURCE" ? feeLines(source) : [])] },
    { key: "IN", title: "Dana diterima", when: "Saat Konfirmasi Diterima", lines: [line(dst, a, 0), line(transit, 0, a), ...(side === "TARGET" ? feeLines(target) : [])] }
  ];
}

/**
 * Daftar kesiapan: apa yang masih kurang agar draf bisa disimpan dan diajukan.
 * state: ok | todo (belum diisi) | error (menghalangi Ajukan) | warn (hanya peringatan).
 */
export function readiness({ values, source, target, proofCount = 0 }) {
  const items = [];
  const amount = parseAmount(values.amount);
  const side = feeSide(values.direction);
  const fee = side ? parseAmount(values.fee_amount) : 0;
  const effect = saldoEffect({ direction: values.direction, amount: values.amount, fee: values.fee_amount, inTransit: values.in_transit });
  const both = Boolean(source && target);
  items.push({ key: "wallets", label: "Sumber & tujuan", state: both ? "ok" : "todo", hint: both ? `${source.name} → ${target.name}` : "Pilih dompet sumber dan tujuan" });

  if (both) {
    const unmapped = [source, target].filter((w) => !w.submittable);
    const codeOf = (w) => String(w?.keu_mapping?.keu_coa_code || "").trim();
    if (unmapped.length) {
      items.push({ key: "mapping", label: "Akun mkgkeu", state: "error", hint: `${unmapped.map((w) => w.name).join(" & ")} belum dipetakan di mkgkeu. Draf bisa disimpan, belum bisa diajukan.` });
    } else if (codeOf(source) && codeOf(source) === codeOf(target)) {
      items.push({ key: "same-account", label: "Akun mkgkeu", state: "error", hint: `Sumber dan tujuan sama-sama ${codeOf(source)}, jadi transfer tidak tercatat di pembukuan. Minta akunting memisahkan akunnya.` });
    } else {
      items.push({ key: "mapping", label: "Akun mkgkeu", state: "ok", hint: `${codeOf(source)} → ${codeOf(target)}` });
    }
  } else {
    items.push({ key: "mapping", label: "Akun mkgkeu", state: "todo", hint: "Dicek setelah dompet dipilih" });
  }

  const feeTooBig = values.direction === "CASH_TO_BANK" && amount > 0 && fee >= amount;
  items.push({ key: "amount", label: "Nominal", state: amount > 0 && !feeTooBig ? "ok" : feeTooBig ? "error" : "todo", hint: feeTooBig ? "Biaya admin harus lebih kecil dari nominal setoran" : amount > 0 ? rupiah(amount) : "Isi nominal transfer" });
  if (fee > 0 && !values.fee_coa_id) items.push({ key: "fee-coa", label: "Akun biaya admin", state: "todo", hint: "Pilih akun beban untuk biaya admin" });
  if (values.in_transit && !values.transit_coa_id) items.push({ key: "transit-coa", label: "Akun dana dalam perjalanan", state: "todo", hint: "Pilih akun perantara" });
  if (!String(values.uraian || "").trim()) items.push({ key: "uraian", label: "Uraian", state: "todo", hint: "Tulis keperluan transfer" });
  items.push({ key: "proof", label: "Bukti transfer", state: proofCount > 0 ? "ok" : "todo", hint: proofCount > 0 ? `${proofCount} file` : "Wajib saat diajukan, boleh menyusul" });

  if (source && effect.sourceOut > 0) {
    const short = effect.sourceOut - Number(source.saldo || 0);
    items.push({ key: "saldo", label: "Saldo sumber", state: short > 0 ? "warn" : "ok", hint: short > 0 ? `Kurang ${rupiah(short)} dari saldo kasir. Tetap bisa diajukan.` : `Cukup, sisa ${rupiah(Number(source.saldo || 0) - effect.sourceOut)}` });
  }
  return items;
}

// ---------------------------------------------------------------------------
// Detail: tahapan, mutasi bersih, label riwayat & status akuntansi
// ---------------------------------------------------------------------------

export const HISTORY_LABELS = {
  CREATE: "Draf dibuat",
  UPDATE: "Draf diubah",
  ATTACH: "Bukti dilampirkan",
  DETACH: "Bukti dihapus",
  SUBMIT: "Diajukan",
  RECEIVE: "Dana diterima",
  CANCEL: "Dibatalkan",
  DELETE_DRAFT: "Draf dihapus"
};

/** Warna status kiriman outbox → mkgkeu. */
export const OUTBOX_TONE = { PENDING: "info", PROCESSING: "info", DELIVERED: "success", FAILED: "warning", BLOCKED_MAPPING: "error", DEAD_LETTER: "error", DEAD: "error" };

/**
 * Tahapan dokumen untuk penanda progres: done | current (langkah yang ditunggu) | todo | skipped | error.
 * Langsung: Draf → Diajukan (selesai). Dana dalam perjalanan: Draf → Diajukan → Diterima. Dibatalkan menambah langkah merah.
 */
export function statusSteps(doc) {
  if (!doc || doc.status === "LEGACY") return [];
  const created = [...(doc.histories || [])].reverse().find((h) => h.action === "CREATE")?.created_at || null;
  const cancelled = doc.status === "DIBATALKAN";
  const pendingState = cancelled ? "skipped" : "current";
  const steps = [{ key: "DRAFT", label: "Draf dibuat", at: created, state: "done" }];
  const submitted = Boolean(doc.submitted_at) || ["DALAM_PERJALANAN", "SELESAI"].includes(doc.status);
  steps.push({ key: "SUBMIT", label: !submitted ? "Diajukan" : doc.in_transit ? "Diajukan · dana keluar" : "Diajukan · selesai", at: doc.submitted_at, state: submitted ? "done" : pendingState });
  if (doc.in_transit) {
    const received = Boolean(doc.received_at) || doc.status === "SELESAI";
    steps.push({ key: "RECEIVE", label: "Dana diterima", at: doc.received_at || (doc.in_date && received ? doc.in_date : null), state: received ? "done" : submitted ? pendingState : cancelled ? "skipped" : "todo" });
  }
  if (cancelled) steps.push({ key: "CANCEL", label: "Dibatalkan", at: doc.cancelled_at, state: "error" });
  return steps;
}

/** Total mutasi kasir per dompet (setelah pembatalan = 0). */
export function netMutations(mutations = []) {
  const map = new Map();
  for (const m of mutations) {
    const key = `${m.wallet}:${m.wallet_id}`;
    const cur = map.get(key) || { key, wallet: m.wallet, wallet_id: m.wallet_id, name: m.wallet_name || (m.wallet === "BANK" ? "Rekening bank" : "Kas"), total: 0 };
    cur.total = Math.round((cur.total + Number(m.amount || 0)) * 100) / 100;
    map.set(key, cur);
  }
  return [...map.values()];
}
