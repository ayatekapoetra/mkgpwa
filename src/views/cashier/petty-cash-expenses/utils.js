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

// ---------------------------------------------------------------------------
// Tampilan form & detail (desain bersama Transfer Bank-Kas).

export const URAIAN_MAX = 500;
export const MAX_LINES = 50;

/** Isian baris yang belum lengkap: akun, qty > 0, satuan, harga > 0. */
export function lineMissing(line) {
  const out = [];
  if (!line.coa_id) out.push("akun");
  if (!(parseQty(line.qty) > 0)) out.push("qty");
  if (!String(line.satuan || "").trim()) out.push("satuan");
  if (!(parseAmount(line.harga) > 0)) out.push("harga");
  return out;
}

const JOURNAL_DEBIT_ROWS = 5;

/**
 * Perkiraan jurnal mkgkeu (cermin planPettyCashLines di mkgkeu petty-cash.service): debit per baris beban,
 * satu kredit kas kecil sebesar total. Lebih dari 5 baris → 4 baris pertama + satu baris ringkas.
 * lines: [{ code, name, amount }]; kas: { code, name } (code kosong = belum diketahui di layar ini).
 */
export function journalPreview({ lines = [], kas }) {
  const debits = lines.filter((l) => Number(l.amount) > 0).map((l) => ({ code: l.code || "—", name: l.name || "Akun beban belum dipilih", debit: Math.round(Number(l.amount) * 100) / 100, credit: 0 }));
  if (!debits.length) return [];
  const total = Math.round(debits.reduce((s, l) => s + l.debit * 100, 0)) / 100;
  let shown = debits;
  if (debits.length > JOURNAL_DEBIT_ROWS) {
    const rest = debits.slice(JOURNAL_DEBIT_ROWS - 1);
    shown = [...debits.slice(0, JOURNAL_DEBIT_ROWS - 1), { code: "", name: `+${rest.length} baris lain`, debit: Math.round(rest.reduce((s, l) => s + l.debit * 100, 0)) / 100, credit: 0 }];
  }
  const kasCode = kas?.code === undefined ? "—" : String(kas.code || "");
  return [{ key: "PCX", title: "Pengeluaran kas kecil", when: "Saat diajukan", lines: [...shown, { code: kasCode, name: kas?.name || "Kas kecil", debit: 0, credit: total }] }];
}

/**
 * Daftar kesiapan Ajukan di form. state: ok | todo | warn | error (error = Ajukan pasti ditolak server).
 * `notaCount` = nota tersimpan + nota yang dipilih di form.
 */
export function readiness({ values, kas, total, notaCount = 0 }) {
  const items = [];
  if (!values.kas_id) items.push({ key: "kas", state: "todo", label: "Kas kecil", hint: values.bisnis_id ? "Pilih kas kecil yang membayar." : "Pilih bisnis unit lalu kas kecil." });
  else if (!kas) items.push({ key: "kas", state: "todo", label: "Kas kecil", hint: "Memuat data kas kecil…" });
  else if (!kas.submittable) items.push({ key: "kas", state: "error", label: "Kas kecil belum dipetakan di mkgkeu", hint: "Minta akunting memetakannya di mkgkeu Pengaturan › Mapping." });
  else items.push({ key: "kas", state: "ok", label: "Kas kecil terpetakan", hint: kas.keu_mapping?.keu_coa_code ? `Akun ${kas.keu_mapping.keu_coa_code} · ${kas.name}` : kas.name });

  const incomplete = values.lines.map((l, i) => (lineMissing(l).length ? i + 1 : null)).filter(Boolean);
  items.push(incomplete.length
    ? { key: "lines", state: "todo", label: "Rincian biaya", hint: `Baris ${incomplete.join(", ")} belum lengkap (akun, qty, satuan, harga).` }
    : { key: "lines", state: "ok", label: `Rincian biaya lengkap (${values.lines.length} baris)` });

  const check = balanceStatus(kas, total);
  if (!kas || !(total > 0)) items.push({ key: "saldo", state: "todo", label: "Saldo kas kecil", hint: "Diperiksa setelah kas dan rincian diisi." });
  else if (!kas.submittable) items.push({ key: "saldo", state: "todo", label: "Saldo kas kecil", hint: "Tersedia setelah kas dipetakan." });
  else if (check.available === null) items.push({ key: "saldo", state: "warn", label: "Saldo mkgkeu tidak terbaca", hint: "Ajukan tetap bisa, tanpa pemeriksaan saldo." });
  else if (check.insufficient) items.push({ key: "saldo", state: "error", label: "Saldo kas kecil tidak cukup", hint: `Kurang Rp ${money(check.shortfall)}. Isi kas kecil lewat Cashier › Transfer Bank-Kas.` });
  else items.push({ key: "saldo", state: "ok", label: "Saldo kas kecil cukup", hint: `Sisa Rp ${money(check.available - total)} setelah diajukan.` });

  items.push(String(values.uraian || "").trim() ? { key: "uraian", state: "ok", label: "Uraian terisi" } : { key: "uraian", state: "todo", label: "Uraian", hint: "Untuk apa pengeluaran ini; tampil di jurnal mkgkeu." });
  items.push(notaCount > 0
    ? { key: "nota", state: "ok", label: `Foto nota (${notaCount} file)` }
    : { key: "nota", state: "todo", label: "Foto nota", hint: "Wajib sebelum diajukan; bisa dilampirkan sekarang atau di halaman detail." });
  return items;
}

export const HISTORY_LABELS = {
  CREATE: "Draf dibuat",
  UPDATE: "Draf diubah",
  ATTACH: "Nota dilampirkan",
  DETACH: "Nota dihapus",
  SUBMIT: "Diajukan",
  CANCEL: "Dibatalkan",
  DELETE_DRAFT: "Draf dihapus"
};

export const OUTBOX_EVENT_LABELS = {
  PETTY_CASH_EXPENSE_SUBMITTED: "Jurnal pengeluaran",
  PETTY_CASH_EXPENSE_CANCELLED: "Pembatalan"
};

export const OUTBOX_TONE = { PENDING: "info", PROCESSING: "info", DELIVERED: "success", FAILED: "warning", BLOCKED_MAPPING: "error", DEAD_LETTER: "error", DEAD: "error" };
export const OUTBOX_ISSUE = ["BLOCKED_MAPPING", "DEAD_LETTER", "DEAD", "FAILED"];

/** Teks DELIVERED yang sadar pembatalan. */
export function deliveredText(eventType, docStatus) {
  if (eventType === "PETTY_CASH_EXPENSE_CANCELLED") return "Diterima akuntansi; jurnal pengeluaran ditolak (belum diposting) atau dibalik";
  if (docStatus === "DIBATALKAN") return "Terkirim; jurnalnya kemudian dibatalkan";
  return OUTBOX_LABELS.DELIVERED;
}

/**
 * Tahapan dokumen: Draf → Diajukan → Jurnal di mkgkeu (+ Dibatalkan).
 * state: done | current | todo | skipped | error.
 */
export function statusSteps(doc) {
  if (!doc) return [];
  const created = (doc.histories || []).filter((h) => h.action === "CREATE").map((h) => h.created_at)[0] || null;
  const submitted = Boolean(doc.submitted_at);
  const cancelled = doc.status === "DIBATALKAN";
  const out = (doc.accounting || []).find((o) => o.event_type === "PETTY_CASH_EXPENSE_SUBMITTED") || null;
  const journal = !submitted
    ? { state: cancelled ? "skipped" : "todo", at: null }
    : out?.status === "DELIVERED"
      ? { state: "done", at: out.updated_at || null }
      : out && ["BLOCKED_MAPPING", "DEAD_LETTER", "DEAD"].includes(out.status)
        ? { state: "error", at: out.updated_at || null }
        : { state: cancelled ? "skipped" : "current", at: null };
  const steps = [
    { key: "DRAFT", label: "Draf", state: "done", at: created },
    { key: "SUBMIT", label: submitted ? "Diajukan" : "Ajukan", state: submitted ? "done" : cancelled ? "skipped" : "current", at: doc.submitted_at || null },
    { key: "JOURNAL", label: "Jurnal di mkgkeu", ...journal }
  ];
  if (cancelled) steps.push({ key: "CANCEL", label: doc.cancel_reason === "Draf dihapus" && !submitted ? "Draf dihapus" : "Dibatalkan", state: "error", at: doc.cancelled_at || null });
  return steps;
}
