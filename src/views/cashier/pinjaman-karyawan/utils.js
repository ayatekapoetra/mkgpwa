import { formatDate, formatDateTime, money, parseAmount, rupiah, today } from "../transfer-bank-kas/utils";

export { formatDate, formatDateTime, money, parseAmount, rupiah, today };

export const BASE = "/pinjaman-karyawan";
export const TITLE = "Pinjaman Karyawan";
/** Sama dengan EmployeeLoanRules.REASON_MIN di be. */
export const REASON_MIN = 10;

export const TABS = [
  { key: "menunggu", label: "Menunggu pencairan", badge: true },
  { key: "berjalan", label: "Berjalan" },
  { key: "penagihan", label: "Perlu penagihan", badge: true },
  { key: "lunas", label: "Lunas" },
  { key: "semua", label: "Semua" }
];
/** Potongan gaji per PT per periode (Tahap 4); hanya di halaman Pinjaman Karyawan, tidak di Orders Payments. */
export const PAYROLL_TAB = "potongan";

export const STATUS_META = {
  MENUNGGU: { label: "Menunggu pencairan", color: "warning" },
  BERJALAN: { label: "Berjalan", color: "info" },
  LUNAS: { label: "Lunas", color: "success" },
  DIKEMBALIKAN: { label: "Dikembalikan ke HRD", color: "default" },
  DITARIK: { label: "Ditarik HRD", color: "default" },
  DIBATALKAN: { label: "Pencairan dibatalkan", color: "error" }
};

/** bisnis_id di filter Orders Payments → PT pemberi kasbon. Bisnis lain tidak punya kasbon. */
const COMPANY_BY_BUSINESS = { 1: "MKG", 3: "MTK", 5: "MTK" };
export const companyOfBusiness = (id) => (id ? COMPANY_BY_BUSINESS[id] || null : "");

const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
/** "2027-02" → "Feb 2027". */
export function periodLabel(period) {
  const m = /^(\d{4})-(\d{2})$/.exec(String(period || ""));
  return m && BULAN[Number(m[2]) - 1] ? `${BULAN[Number(m[2]) - 1]} ${m[1]}` : "—";
}

const cents = (v) => Math.round((Number(v) || 0) * 100);
export const sum = (list) => list.reduce((s, v) => s + cents(v), 0) / 100;

// ---------------------------------------------------------------------------
// Uang: pencairan (keluar) dan pelunasan tunai (masuk)
// ---------------------------------------------------------------------------
export const MODES = {
  cairkan: {
    title: "Cairkan", button: "Simpan pencairan", success: "Pencairan tersimpan. Jurnal dikirim ke mkgkeu dan HRD dikabari.",
    side: "source", walletLabel: { BANK: "Rekening bank", KAS: "Kas tunai" }, dateLabel: "Tanggal uang diserahkan *", proof: "Klik atau seret bukti transfer / tanda terima ke sini"
  },
  pelunasan: {
    title: "Terima pelunasan", button: "Simpan pelunasan", success: "Pelunasan tersimpan. Jurnal dikirim ke mkgkeu dan sisa kasbon di hrisapp berkurang.",
    side: "target", walletLabel: { BANK: "Rekening bank", KAS: "Kas tunai" }, dateLabel: "Tanggal uang diterima *", proof: "Klik atau seret bukti setor / kuitansi ke sini"
  }
};

/** Pencairan biasanya transfer ke rekening karyawan; pelunasan biasanya uang tunai. */
export const emptyMoney = (mode) => ({ wallet_type: mode === "cairkan" ? "BANK" : "KAS", wallet_id: "", tanggal: today(), nilai: "", biaya_admin: "", referensi: "" });

/** Isian yang tidak terbaca sebagai angka. Tanpa ini nilainya diam-diam dianggap nol. */
export const unreadable = (v) => {
  const s = String(v ?? "").trim();
  return Boolean(s) && parseAmount(s) <= 0 && !/^0*([.,]0*)?$/.test(s);
};

const feeOf = (mode, v) => (mode === "cairkan" && v.wallet_type === "BANK" ? parseAmount(v.biaya_admin) : 0);
/** Nilai pencairan selalu sebesar yang disetujui HRD. */
export const amountOf = (mode, v, doc) => (mode === "cairkan" ? Number(doc.nilai) : parseAmount(v.nilai));
/** Perubahan saldo kas/bank. */
export const walletDelta = (mode, v, doc) => (mode === "cairkan" ? -sum([amountOf(mode, v, doc), feeOf(mode, v)]) : amountOf(mode, v, doc));

export function moneyPayload(mode, v, doc) {
  return {
    wallet_type: v.wallet_type,
    wallet_id: v.wallet_id,
    tanggal: v.tanggal,
    referensi: String(v.referensi || "").trim(),
    expected_revision: doc.revision,
    ...(mode === "cairkan" ? { biaya_admin: feeOf(mode, v).toFixed(2) } : { nilai: amountOf(mode, v, doc).toFixed(2) })
  };
}

/** Perkiraan jurnal mkgkeu. Nama akun saja; nomornya mengikuti Mapping mkgkeu. */
export function journalPreview(mode, v, doc, wallet) {
  const nilai = amountOf(mode, v, doc);
  const fee = feeOf(mode, v);
  if (!(nilai > 0)) return [];
  const line = (name, debit, credit) => ({ code: "", name, debit, credit });
  const walletName = wallet?.name || "Kas atau bank belum dipilih";
  const lines = mode === "cairkan"
    ? [line("Piutang Karyawan", nilai, 0), ...(fee > 0 ? [line("Beban Administrasi Bank", fee, 0)] : []), line(walletName, 0, sum([nilai, fee]))]
    : [line(walletName, nilai, 0), line("Piutang Karyawan", 0, nilai)];
  return [{ key: mode, title: MODES[mode].title, when: "", lines }];
}

/**
 * Pelunasan paling besar = sisa dikurangi potongan di slip yang belum dibayar; angkanya dari hrisapp.
 * null = hrisapp tidak menjawab, jadi belum bisa menerima pelunasan.
 */
export const maxRepayment = (doc) => (doc?.hris?.ok && doc.hris.data ? Number(doc.hris.data.maks_tunai) || 0 : null);
/** Awal kasbon: pencairan di kasir, atau saldo awal untuk kasbon dari sebelum 2027. */
export const openingMutation = (doc) => (doc?.mutasi || []).find((m) => ["PENCAIRAN", "SALDO_AWAL"].includes(m.jenis) && m.status === "AKTIF") || null;
export const disbursedDate = (doc) => openingMutation(doc)?.tanggal || null;

/** ok | todo (belum diisi) | error (menghalangi) | warn (hanya peringatan). */
export function moneyReadiness({ mode, values: v, doc, wallet, proofCount = 0, now = today() }) {
  const items = [];
  const nilai = amountOf(mode, v, doc);
  if (mode === "pelunasan") {
    const maks = maxRepayment(doc);
    const over = maks !== null && cents(nilai) > cents(maks);
    items.push({
      key: "nilai", label: "Nilai pelunasan", state: unreadable(v.nilai) || over ? "error" : nilai > 0 ? "ok" : "todo",
      hint: unreadable(v.nilai) ? "Nilai tidak terbaca" : over ? `Paling besar ${rupiah(maks)}` : nilai > 0 ? `${rupiah(nilai)}, sisa ${rupiah(sum([doc.sisa, -nilai]))}` : "Isi nilai yang diterima"
    });
  }
  items.push({
    key: "wallet", label: mode === "cairkan" ? "Dibayar dari" : "Disimpan ke", state: !wallet ? "todo" : wallet.submittable ? "ok" : "error",
    hint: !wallet ? "Pilih kas atau bank" : wallet.submittable ? wallet.name : `${wallet.name} belum dipetakan di mkgkeu. Minta akunting memetakannya lebih dulu.`
  });
  const since = mode === "pelunasan" ? disbursedDate(doc) : null;
  const dateIssue = !v.tanggal ? "Isi tanggal" : v.tanggal > now ? "Tanggal tidak boleh melewati hari ini" : since && v.tanggal < since ? `Paling awal ${formatDate(since)}, saat uang dicairkan` : null;
  items.push({ key: "tanggal", label: "Tanggal", state: !dateIssue ? "ok" : v.tanggal ? "error" : "todo", hint: dateIssue || formatDate(v.tanggal) });
  if (feeOf(mode, v) === 0 && mode === "cairkan" && v.wallet_type === "BANK" && unreadable(v.biaya_admin)) items.push({ key: "fee", label: "Biaya admin bank", state: "error", hint: "Nilai tidak terbaca" });
  if (v.wallet_type === "BANK") {
    const ref = String(v.referensi || "").trim();
    items.push({ key: "referensi", label: "No. referensi bank", state: ref ? "ok" : "todo", hint: ref || "Wajib untuk transfer bank" });
  }
  items.push({ key: "proof", label: "Bukti", state: proofCount > 0 ? "ok" : "todo", hint: proofCount > 0 ? `${proofCount} file` : "Wajib dilampirkan" });
  if (mode === "cairkan" && wallet) {
    const left = sum([wallet.saldo, walletDelta(mode, v, doc)]);
    items.push({ key: "saldo", label: "Saldo kasir", state: left < 0 ? "warn" : "ok", hint: left < 0 ? `Kurang ${rupiah(-left)}. Tetap bisa disimpan, tetapi periksa dulu saldo sebenarnya.` : `Cukup, sisa ${rupiah(left)}` });
  }
  return items;
}

// ---------------------------------------------------------------------------
// Detail
// ---------------------------------------------------------------------------
export const HISTORY_LABELS = {
  TERIMA: "Diterima dari HRD",
  DITARIK: "Ditarik HRD",
  KEMBALIKAN: "Dikembalikan ke HRD",
  CAIRKAN: "Uang dicairkan",
  BATAL_CAIR: "Pencairan dibatalkan",
  PELUNASAN: "Pelunasan tunai diterima",
  BATAL_PELUNASAN: "Pelunasan tunai dibatalkan",
  SALDO_AWAL: "Saldo awal dicatat",
  POTONG_GAJI: "Dipotong dari gaji",
  BATAL_POTONG_GAJI: "Potongan gaji dibatalkan"
};

/** Riwayat siap tampil: potongan gaji menyebut bulan dan nilainya, supaya baris tiap bulan bisa dibedakan. */
export const historyRows = (doc) => (doc?.riwayat || []).map((h) => {
  const label = h.action === "DITARIK" && doc.is_opening ? "Dihapus HRD" : HISTORY_LABELS[h.action] || h.action;
  return { ...h, action: h.snapshot?.periode ? `${label} ${periodLabel(h.snapshot.periode)}: ${rupiah(h.snapshot.nilai)}` : label };
});

/** Tahapan: Diterima dari HRD → Dicairkan → Lunas. Kasbon dari sebelum 2027: Saldo awal → Lunas. */
export function statusSteps(doc) {
  if (!doc) return [];
  const at = (action) => (doc.riwayat || []).find((h) => h.action === action)?.created_at || null;
  const cair = ["BERJALAN", "LUNAS"].includes(doc.status);
  const stopped = { DIKEMBALIKAN: "KEMBALIKAN", DITARIK: "DITARIK", DIBATALKAN: "BATAL_CAIR" }[doc.status];
  const paidOff = { key: "LUNAS", label: "Lunas", at: doc.status === "LUNAS" ? doc.hris?.data?.lunas_at || at("POTONG_GAJI") || at("PELUNASAN") : null, state: doc.status === "LUNAS" ? "done" : cair ? "current" : "todo" };
  if (doc.is_opening) {
    const opening = { key: "SALDO_AWAL", label: HISTORY_LABELS.SALDO_AWAL, at: at("SALDO_AWAL"), state: "done" };
    return [opening, stopped ? { key: stopped, label: "Dihapus HRD", at: at(stopped), state: "error" } : paidOff];
  }
  const steps = [{ key: "TERIMA", label: "Diterima dari HRD", at: doc.diterima_at, state: "done" }];
  if (stopped) {
    if (doc.status === "DIBATALKAN") steps.push({ key: "CAIR", label: "Dicairkan", at: at("CAIRKAN"), state: "done" });
    return [...steps, { key: stopped, label: HISTORY_LABELS[stopped], at: at(stopped), state: "error" }];
  }
  return [
    ...steps,
    { key: "CAIR", label: "Dicairkan", at: cair ? at("CAIRKAN") : null, state: cair ? "done" : "current" },
    paidOff
  ];
}

/** Saldo awal hanya mengisi kartu piutang; jurnalnya sudah ada di Saldo Awal buku besar mkgkeu. */
const OPENING_JOURNAL = {
  TERJURNAL: { tone: "success", text: "Tercatat di kartu piutang mkgkeu", issue: false },
  DIBALIK: { tone: "default", text: "Dihapus dari kartu piutang mkgkeu", issue: false },
  MENUNGGU: { tone: "info", text: "Sedang dicatat di kartu piutang mkgkeu", issue: false },
  GAGAL: { tone: "error", text: "Belum tercatat di kartu piutang mkgkeu", issue: true }
};

/** Status jurnal satu mutasi atau satu potongan gaji dalam bahasa awam. */
export function journalMeta(jurnal, cancelled, opening = false) {
  if (opening && OPENING_JOURNAL[jurnal?.kode]) return OPENING_JOURNAL[jurnal.kode];
  const no = jurnal?.journal_no ? ` ${jurnal.journal_no}` : "";
  switch (jurnal?.kode) {
    case "TERJURNAL":
      return { tone: "success", text: `Jurnal${no} terbentuk`, issue: false };
    case "DIBALIK":
      return { tone: "default", text: `Jurnal${no} dibatalkan`, issue: false };
    case "MENUNGGU":
      return { tone: "info", text: cancelled ? "Pembatalan jurnal sedang dikirim" : "Jurnal sedang dikirim ke mkgkeu", issue: false };
    case "GAGAL":
      return { tone: "error", text: cancelled ? "Pembatalan jurnal tertahan" : "Jurnal belum terbentuk", issue: true };
    default:
      return { tone: "default", text: "Tidak dikirim ke mkgkeu", issue: false };
  }
}

export const KABAR_META = {
  PENDING: { tone: "info", text: "Sedang dikirim" },
  SENT: { tone: "success", text: "Sudah diterima hrisapp" },
  FAILED: { tone: "error", text: "Ditolak hrisapp" },
  SKIPPED: { tone: "default", text: "Digantikan pembatalannya" }
};
export const kabarMeta = (k) => (k.status === "PENDING" && k.last_error ? { tone: "warning", text: "Belum sampai, dicoba lagi otomatis" } : KABAR_META[k.status] || { tone: "default", text: k.status });

const INSTALLMENT_META = { paid: { label: "Lunas", color: "success.main" }, partial: { label: "Sebagian", color: "warning.dark" }, wait: { label: "Belum", color: "text.secondary" } };
export const installmentMeta = (status) => INSTALLMENT_META[status] || INSTALLMENT_META.wait;

/** Jurnal satu potongan gaji; jurnal yang dibalik lalu dikirim ulang memakai versi terakhirnya. */
export const deductionJournal = (p) => journalMeta(p.jurnal, p.status === "DIBATALKAN");
/** Adakah jurnal yang tertahan di mkgkeu, baik dari kas/bank maupun potongan gaji. */
export const hasJournalIssue = (doc) =>
  (doc?.mutasi || []).some((m) => journalMeta(m.jurnal, m.status === "DIBATALKAN", m.jenis === "SALDO_AWAL").issue) || (doc?.potongan_gaji || []).some((p) => deductionJournal(p).issue);
