import moment from "moment";

import { formatDate, money, parseAmount, rupiah, today } from "../transfer-bank-kas/utils";

export { formatDate, money, parseAmount, rupiah, today };

export const BASE = "/pelunasan-bbm-afiliasi";
export const TITLE = "Pelunasan BBM Afiliasi";

export const STATUS_META = {
  DRAFT: { label: "Draft", color: "default" },
  DIAJUKAN: { label: "Menunggu Persetujuan", color: "warning" },
  DISETUJUI: { label: "Disetujui", color: "success" },
  DIBATALKAN: { label: "Dibatalkan", color: "error" }
};

export const METHODS = [
  { value: "BAYAR", label: "Dibayar", hint: "Transfer dari rekening PT yang berutang ke rekening PT pemilik solar" },
  { value: "POTONG_SEWA", label: "Potong sewa", hint: "Memotong invoice sewa yang belum lunas. Tidak ada uang yang berpindah" }
];
export const methodLabel = (v) => METHODS.find((m) => m.value === v)?.label || "—";

const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
/** "2026-10" → "Oktober 2026". */
export function periodLabel(period) {
  const m = /^(\d{4})-(\d{2})$/.exec(String(period || ""));
  return m && BULAN[Number(m[2]) - 1] ? `${BULAN[Number(m[2]) - 1]} ${m[1]}` : String(period || "—");
}
export const periodEnd = (period) => moment(`${period}-01`, "YYYY-MM-DD").endOf("month").format("YYYY-MM-DD");

// Hitungan uang dalam sen bulat agar sisa tidak meleset karena pecahan biner.
const cents = (v) => Math.round((Number(v) || 0) * 100);
const uncents = (c) => c / 100;
/** Penjumlahan rupiah tanpa sisa pecahan biner. */
export const sum = (list) => uncents(list.reduce((s, v) => s + cents(v), 0));

// ---------------------------------------------------------------------------
// Sisa utang
// ---------------------------------------------------------------------------
export const pairKey = (p) => (p ? `${p.debtor_company}>${p.creditor_company}` : "");
export const findPair = (pairs, v) => (pairs || []).find((p) => pairKey(p) === pairKey(v)) || null;
/** Bulan yang masih perlu perhatian: ada sisa atau ada pelunasan yang menunggu persetujuan. */
export const openPeriods = (pair) => (pair?.periods || []).filter((p) => cents(p.sisa) !== 0 || cents(p.pending) !== 0);

/** Isian yang tidak terbaca sebagai angka (mis. dua nilai tertempel). Tanpa ini nilainya diam-diam dianggap nol. */
export const unreadable = (v) => {
  const s = String(v ?? "").trim();
  return Boolean(s) && parseAmount(s) <= 0 && !/^0*([.,]0*)?$/.test(s);
};

export const linesTotal = (lines = {}) => sum(Object.values(lines).map(parseAmount));
/** Bulan yang diisi (nilai > 0), terurut. */
export const filledLines = (lines = {}) => Object.entries(lines).map(([period, v]) => ({ period, amount: parseAmount(v) })).filter((l) => l.amount > 0).sort((a, b) => a.period.localeCompare(b.period));

/** Bagi nilai ke bulan terlama dulu, tidak melebihi sisa tiap bulan. `limit` null = lunasi semua sisa. */
export function allocateOldest(periods = [], limit = null) {
  let left = limit === null || limit === undefined ? Infinity : Math.max(0, cents(limit));
  const out = {};
  [...periods].sort((a, b) => a.period.localeCompare(b.period)).forEach((p) => {
    const take = Math.min(left, Math.max(0, cents(p.sisa)));
    if (take > 0) out[p.period] = String(uncents(take));
    left -= take;
  });
  return out;
}

// ---------------------------------------------------------------------------
// Potong sewa
// ---------------------------------------------------------------------------
/** PPh sewa ikut ditutup hanya bila potongan melunasi sisa bersih piutang, selisih < Rp1 (sama dengan FuelSettlementRules.pphForAmount di be). */
export const rentPph = (rent, amount) => (rent && Number(amount) > 0 && cents(rent.receivable_net) - cents(amount) < 100 ? Number(rent.pph_left) || 0 : 0);

// ---------------------------------------------------------------------------
// Form
// ---------------------------------------------------------------------------
export const emptyForm = () => ({
  method: "BAYAR",
  debtor_company: "",
  creditor_company: "",
  settlement_date: today(),
  debtor_bank_id: "",
  creditor_bank_id: "",
  fee_amount: "",
  fee_coa_id: "",
  faktur_id: "",
  reference: "",
  narration: "",
  lines: {}
});

const str = (v) => (v === null || v === undefined || v === "" ? "" : String(v));

export function formFromDoc(doc) {
  return {
    method: doc.method || "BAYAR",
    debtor_company: doc.debtor?.code || "",
    creditor_company: doc.creditor?.code || "",
    settlement_date: doc.settlement_date || today(),
    debtor_bank_id: str(doc.debtor?.bank?.id),
    creditor_bank_id: str(doc.creditor?.bank?.id),
    fee_amount: Number(doc.fee_amount) > 0 ? String(doc.fee_amount) : "",
    fee_coa_id: str(doc.fee_coa?.id),
    faktur_id: str(doc.rent?.faktur_id),
    reference: doc.reference || "",
    narration: doc.narration || "",
    lines: Object.fromEntries((doc.lines || []).map((l) => [l.period, String(l.amount)]))
  };
}

export function payloadFromForm(v) {
  const n = (x) => (x === "" || x === null || x === undefined ? null : x);
  const paid = v.method === "BAYAR";
  const fee = paid ? parseAmount(v.fee_amount) : 0;
  return {
    method: v.method,
    debtor_company: v.debtor_company,
    creditor_company: v.creditor_company,
    settlement_date: v.settlement_date,
    debtor_bank_id: paid ? n(v.debtor_bank_id) : null,
    creditor_bank_id: paid ? n(v.creditor_bank_id) : null,
    fee_amount: fee.toFixed(2),
    fee_coa_id: fee > 0 ? n(v.fee_coa_id) : null,
    faktur_id: paid ? null : n(v.faktur_id),
    reference: n(String(v.reference || "").trim()),
    narration: n(String(v.narration || "").trim()),
    lines: filledLines(v.lines).map((l) => ({ period: l.period, amount: l.amount.toFixed(2) }))
  };
}

/** Alasan tanggal pelunasan ditolak be; null = boleh. */
export function dateProblem({ date, lines, rentDate = null, now = today() }) {
  if (!date) return "Isi tanggal pelunasan";
  if (date > now) return "Tanggal tidak boleh melewati hari ini";
  const last = lines.length ? lines[lines.length - 1].period : null;
  if (last && date < periodEnd(last)) return `Paling awal ${formatDate(periodEnd(last))}, karena utang solar ${periodLabel(last)} dibukukan akhir bulan`;
  if (rentDate && date < rentDate) return `Paling awal ${formatDate(rentDate)} (tanggal invoice sewa)`;
  return null;
}

// ---------------------------------------------------------------------------
// Perkiraan jurnal: satu di tiap PT (cermin buildFuelSettlementJournals di mkgkeu). Nama akun saja; nomornya mengikuti pemetaan mkgkeu.
// `journalNos` = nomor jurnal per PT bila sudah terbentuk.
// ---------------------------------------------------------------------------
export function journalPreview({ method, debtor, creditor, amount, fee = 0, pph = 0, debtorBankName, creditorBankName, feeCoaName, journalNos = {} }) {
  const a = Number(amount) || 0;
  if (!debtor || !creditor || a <= 0) return [];
  const f = method === "BAYAR" ? Number(fee) || 0 : 0;
  const line = (name, debit, credit) => ({ code: "", name, debit, credit });
  const book = (company, lines) => ({ key: company, title: `Pembukuan ${company}`, when: journalNos[company] || "saat disetujui", lines });
  const payable = line("Utang afiliasi", a, 0);
  const receivable = line("Piutang afiliasi", 0, a);
  if (method === "POTONG_SEWA") {
    return [
      book(debtor, [payable, ...(pph > 0 ? [line("PPh dibayar di muka", pph, 0)] : []), line("Piutang sewa", 0, sum([a, pph]))]),
      book(creditor, [line("Utang sewa", a, 0), receivable])
    ];
  }
  return [
    book(debtor, [payable, ...(f > 0 ? [line(feeCoaName || "Akun biaya admin belum dipilih", f, 0)] : []), line(debtorBankName || "Rekening pengirim belum dipilih", 0, sum([a, f]))]),
    book(creditor, [line(creditorBankName || "Rekening penerima belum dipilih", a, 0), receivable])
  ];
}

// ---------------------------------------------------------------------------
// Kesiapan diajukan: ok | todo (belum diisi) | error (menghalangi) | warn (hanya peringatan)
// ---------------------------------------------------------------------------
export function readiness({ values, pair, debtorBank, creditorBank, rent, proofCount = 0, now = today() }) {
  const items = [];
  const lines = filledLines(values.lines);
  const total = sum(lines.map((l) => l.amount));
  const broken = Object.keys(values.lines).filter((period) => unreadable(values.lines[period])).sort();
  const over = lines.filter((l) => cents(l.amount) > cents(pair?.periods?.find((p) => p.period === l.period)?.sisa));
  items.push({
    key: "lines", label: "Utang yang dilunasi", state: broken.length ? "error" : !lines.length ? "todo" : over.length ? "error" : "ok",
    hint: broken.length ? `Nilai ${broken.map(periodLabel).join(", ")} tidak terbaca` : !lines.length ? "Isi nilai minimal untuk satu bulan" : over.length ? `${over.map((l) => periodLabel(l.period)).join(", ")} melebihi sisa utang` : `${rupiah(total)} · ${lines.map((l) => periodLabel(l.period)).join(", ")}`
  });
  const dateIssue = dateProblem({ date: values.settlement_date, lines, rentDate: values.method === "POTONG_SEWA" ? rent?.date : null, now });
  items.push({ key: "date", label: "Tanggal pelunasan", state: !dateIssue ? "ok" : values.settlement_date ? "error" : "todo", hint: dateIssue || formatDate(values.settlement_date) });

  if (values.method === "POTONG_SEWA") {
    if (!rent) items.push({ key: "rent", label: "Invoice sewa", state: "todo", hint: "Pilih invoice sewa yang dipotong" });
    else if (!rent.ready) items.push({ key: "rent", label: "Invoice sewa", state: "error", hint: rent.reasons.join("; ") });
    else if (cents(total) > cents(rent.max)) items.push({ key: "rent", label: "Invoice sewa", state: "error", hint: `Potongan melebihi sisa invoice ${rupiah(rent.max)}` });
    else items.push({ key: "rent", label: "Invoice sewa", state: "ok", hint: total > 0 ? `${rent.number}, sisa setelah dipotong ${rupiah(sum([rent.max, -total]))}` : rent.number });
    return items;
  }

  const both = debtorBank && creditorBank;
  const unmapped = [debtorBank, creditorBank].filter((b) => b && !b.submittable);
  items.push({
    key: "banks", label: "Rekening", state: !both ? "todo" : unmapped.length ? "error" : "ok",
    hint: !both ? "Pilih rekening pengirim dan penerima" : unmapped.length ? `${unmapped.map((b) => b.name).join(" & ")} belum dipetakan di mkgkeu. Draf bisa disimpan, belum bisa diajukan.` : `${debtorBank.name} → ${creditorBank.name}`
  });
  const fee = parseAmount(values.fee_amount);
  if (unreadable(values.fee_amount)) items.push({ key: "fee", label: "Biaya admin bank", state: "error", hint: "Nilai tidak terbaca" });
  if (fee > 0 && !values.fee_coa_id) items.push({ key: "fee-coa", label: "Akun biaya admin", state: "todo", hint: "Pilih akun beban untuk biaya admin" });
  items.push({ key: "proof", label: "Bukti transfer", state: proofCount > 0 ? "ok" : "todo", hint: proofCount > 0 ? `${proofCount} file` : "Wajib saat diajukan, boleh menyusul" });
  const out = sum([total, fee]);
  if (debtorBank && total > 0) {
    const left = sum([debtorBank.saldo, -out]);
    items.push({ key: "saldo", label: "Saldo pengirim", state: left < 0 ? "warn" : "ok", hint: left < 0 ? `Kurang ${rupiah(-left)} dari saldo kasir. Tetap bisa diajukan.` : `Cukup, sisa ${rupiah(left)}` });
  }
  return items;
}

// ---------------------------------------------------------------------------
// Detail
// ---------------------------------------------------------------------------
export const HISTORY_LABELS = {
  CREATE: "Draf dibuat",
  UPDATE: "Draf diubah",
  ATTACH: "Bukti dilampirkan",
  DETACH: "Bukti dihapus",
  SUBMIT: "Diajukan",
  RETURN: "Dikembalikan ke draf",
  APPROVE: "Disetujui",
  CANCEL: "Dibatalkan",
  DELETE_DRAFT: "Draf dihapus"
};

/** Tahapan: Draf → Diajukan → Disetujui; dibatalkan menambah langkah merah. */
export function statusSteps(doc) {
  if (!doc) return [];
  const cancelled = doc.status === "DIBATALKAN";
  const approved = Boolean(doc.approved_at) && ["DISETUJUI", "DIBATALKAN"].includes(doc.status);
  const submitted = approved || doc.status === "DIAJUKAN";
  const waiting = cancelled ? "skipped" : "current";
  const steps = [
    { key: "DRAFT", label: "Draf dibuat", at: doc.created_at, state: "done" },
    { key: "SUBMIT", label: "Diajukan", at: submitted ? doc.submitted_at : null, state: submitted ? "done" : waiting },
    { key: "APPROVE", label: "Disetujui", at: approved ? doc.approved_at : null, state: approved ? "done" : doc.status === "DIAJUKAN" ? "current" : cancelled ? "skipped" : "todo" }
  ];
  if (cancelled) steps.push({ key: "CANCEL", label: "Dibatalkan", at: doc.cancelled_at, state: "error" });
  return steps;
}

/** Status jurnal di kedua PT dalam bahasa awam; null = belum disetujui (tidak ada kiriman). */
export function accountingMeta(accounting, status) {
  if (!accounting) return null;
  const cancelled = status === "DIBATALKAN";
  switch (accounting.kode) {
    case "TERJURNAL":
      return { tone: "success", title: "Jurnal terbentuk di kedua PT", issue: false };
    case "DIBALIK":
      return { tone: "default", title: "Jurnal sudah dibalik di kedua PT", issue: false };
    case "MENUNGGU":
      return { tone: "info", title: cancelled ? "Pembalikan jurnal sedang dikirim ke mkgkeu" : "Jurnal sedang dikirim ke mkgkeu", issue: false };
    default:
      return { tone: "error", title: cancelled ? "Pembalikan jurnal tertahan" : "Jurnal belum terbentuk", issue: true };
  }
}
