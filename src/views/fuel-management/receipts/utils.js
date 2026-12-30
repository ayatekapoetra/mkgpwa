// Util murni Penerimaan Solar (PRD-FUEL-004). Tanpa React supaya bisa dites dengan node --test.
import { formatNumber, parseDecimal } from '../master/utils';
import { formatDate, formatDateTime, todayWita } from '../purchase-orders/utils';

export { formatNumber, parseDecimal, formatDate, formatDateTime, todayWita };

export const RECEIPT_LIST_PATH = '/fuel-management/receipts';
export const PO_LIST_PATH = '/fuel-management/purchase-orders';

const MINUS = '\u2212';

// ---------- angka ----------
export const fmtL = (v) => {
  const s = formatNumber(v, 2, 2);
  return s === '-' ? s : `${s} L`;
};

// Selisih bertanda: "−4,84 L (−0,05%)" / "+3,00 L (+0,03%)" / "0,00 L (0,00%)".
export const formatSelisih = (liter, pct) => {
  const n = Number(liter);
  if (liter === null || liter === undefined || liter === '' || !Number.isFinite(n)) return '-';
  const sign = (x) => (x > 0 ? '+' : x < 0 ? MINUS : '');
  const l = `${sign(n)}${formatNumber(Math.abs(n), 2, 2)} L`;
  const p = Number(pct);
  if (pct === null || pct === undefined || pct === '' || !Number.isFinite(p)) return l;
  return `${l} (${sign(p)}${formatNumber(Math.abs(p), 2, 2)}%)`;
};

// Warna teks selisih: 0 = hijau, |selisih| < 1% = oranye (peringatan), ≥ 1% = merah.
export const selisihColor = (liter, pct) => {
  const n = Number(liter);
  if (liter === null || liter === undefined || liter === '' || !Number.isFinite(n)) return 'text.secondary';
  if (Math.abs(n) < 0.005) return 'success.main';
  const p = Math.abs(Number(pct));
  return Number.isFinite(p) && p >= 1 ? 'error.main' : 'warning.main';
};

// ---------- status ----------
export const RECEIPT_STATUS = {
  DRAFT: { label: 'Draft', color: 'default' },
  MENUNGGU: { label: 'Menunggu verifikasi', color: 'warning' },
  TERVERIFIKASI: { label: 'Terverifikasi', color: 'success' },
  DITOLAK: { label: 'Ditolak', color: 'error' }
};

export const STATUS_FILTER_OPTIONS = [
  { value: '', label: 'Status: Semua' },
  { value: 'DRAFT', label: 'Draft' },
  { value: 'MENUNGGU', label: 'Menunggu verifikasi' },
  { value: 'TERVERIFIKASI', label: 'Terverifikasi' },
  { value: 'DITOLAK', label: 'Ditolak' }
];

export const receiptStatusChip = (status) => RECEIPT_STATUS[String(status || '').toUpperCase()] || { label: status || '-', color: 'default' };

export const TERIMA_STATUS = {
  BELUM: { label: 'Belum diterima', color: 'default' },
  SEBAGIAN: { label: 'Diterima sebagian', color: 'info' },
  PENUH: { label: 'Diterima penuh', color: 'success' },
  DITUTUP: { label: 'Ditutup', color: 'error' }
};

export const terimaChip = (status) => TERIMA_STATUS[String(status || 'BELUM').toUpperCase()] || { label: status || '-', color: 'default' };

export const EVENT_META = {
  DIBUAT: { label: 'Draft dibuat', color: 'grey' },
  DIUBAH: { label: 'Draft diubah', color: 'grey' },
  DIAJUKAN: { label: 'Diajukan untuk verifikasi', color: 'info' },
  DIVERIFIKASI: { label: 'Diverifikasi', color: 'success' },
  DITOLAK: { label: 'Ditolak', color: 'error' },
  BATAL_VERIFIKASI: { label: 'Verifikasi dibatalkan', color: 'warning' },
  LAMPIRAN_TAMBAH: { label: 'Lampiran ditambah', color: 'grey' },
  LAMPIRAN_HAPUS: { label: 'Lampiran dihapus', color: 'grey' },
  BAST_UNDUH: { label: 'BAST diunduh', color: 'grey' },
  PO_DITUTUP: { label: 'PO ditutup', color: 'warning' }
};
export const eventMeta = (aksi) => EVENT_META[String(aksi || '').toUpperCase()] || { label: aksi || '-', color: 'grey' };
export const sortEvents = (events = []) => [...events].sort((a, b) => String(b.waktu || '').localeCompare(String(a.waktu || '')));

// ---------- normalisasi respons BE ----------
const num = (v) => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};
const pick = (o, ...keys) => {
  for (const k of keys) if (o && o[k] !== undefined && o[k] !== null) return o[k];
  return null;
};
const asBool = (v) => v === true || v === 1 || v === '1' || v === 'Y';
const asList = (v) => (Array.isArray(v) ? v : Array.isArray(v?.rows) ? v.rows : Array.isArray(v?.data) ? v.data : []);

// Satu baris kedatangan (daftar / detail / daftar kedatangan di kartu PO). Nama kolom BE ditoleransi.
export const normalizeReceipt = (r = {}) => {
  const snap = r.tank_snapshot && typeof r.tank_snapshot === 'object' ? r.tank_snapshot : {};
  return {
    ...r,
    id: r.id,
    nomor: r.nomor || '',
    po_id: r.po_id ?? null,
    po_nomor: pick(r, 'po_nomor', 'nomor_po') || r.po?.nomor || '',
    pemasok_nama: pick(r, 'pemasok_nama', 'supplier_nama') || r.po?.pemasok_nama || '',
    tanggal_terima: r.tanggal_terima || '',
    transportir_nama: pick(r, 'transportir_nama', 'transportir') || '',
    no_plat: r.no_plat || '',
    tank_kode: pick(r, 'tank_kode', 'tangki_kode', 'tank_nama') || snap.kode || '',
    tank_metode: snap.metode || r.tank_metode || '',
    tank_tera: num(snap.tera_per_cm ?? r.tera_per_cm),
    qty_surat_jalan: num(r.qty_surat_jalan),
    t2_k1_cm: num(r.t2_k1_cm),
    t2_k2_cm: num(r.t2_k2_cm),
    sonding_awal_cm: num(r.sonding_awal_cm),
    sonding_awal_liter: num(r.sonding_awal_liter),
    sonding_akhir_cm: num(r.sonding_akhir_cm),
    sonding_akhir_liter: num(r.sonding_akhir_liter),
    penambahan_liter: num(r.penambahan_liter) ?? 0,
    penambahan_keterangan: r.penambahan_keterangan || '',
    total_masuk: num(r.total_masuk),
    sisa_berjalan: num(r.sisa_berjalan),
    selisih_liter: num(r.selisih_liter),
    selisih_pct: num(r.selisih_pct ?? (num(r.selisih_liter) !== null && num(r.qty_surat_jalan) ? (num(r.selisih_liter) / num(r.qty_surat_jalan)) * 100 : null)),
    status: String(r.status || '').toUpperCase(),
    alasan_tolak: r.alasan_tolak || '',
    createdby: r.createdby ?? null,
    createdby_nama: pick(r, 'createdby_nama', 'created_by_nama') || '',
    created_at: r.created_at || null,
    // FUEL-009 (kontrak BE; kosong bila BE lama)
    tampil_toleransi: r.tampil_toleransi === true,
    toleransi_persen: num(r.toleransi_persen),
    toleransi_liter: num(r.toleransi_liter),
    tambahan_diperlukan_liter: num(r.tambahan_diperlukan_liter),
    bast_jumlah_aktual: num(r.bast_jumlah_aktual),
    bast_jumlah_order: num(r.bast_jumlah_order)
  };
};

// Daftar: BE { diagnostic, rows: [...] } atau paginator { data, total, ... }. Memakai normalizeList dari api.
export const normalizeReceiptRows = (rows) => asList(rows).map(normalizeReceipt);

const sumBy = (list, status) => Math.round(list.filter((a) => a.status === status).reduce((s, a) => s + (Number(a.total_masuk) || 0), 0) * 100) / 100;

// Ringkasan PO untuk kartu PO / info form. Angka dari BE dipakai bila ada; selain itu dihitung dari daftar kedatangan.
export const normalizePoSummary = (po = {}, arrivals = []) => {
  const list = arrivals.map(normalizeReceipt);
  const qty = num(po.qty_liter ?? po.qty);
  const verified = num(pick(po, 'qty_terverifikasi', 'diterima_terverifikasi', 'sum_terverifikasi', 'terverifikasi', 'total_terverifikasi')) ?? sumBy(list, 'TERVERIFIKASI');
  const pending = num(pick(po, 'qty_menunggu', 'menunggu_verifikasi', 'sum_menunggu', 'menunggu', 'total_menunggu')) ?? sumBy(list, 'MENUNGGU');
  const sisaRaw = num(pick(po, 'sisa', 'sisa_liter', 'qty_sisa'));
  const sisa = sisaRaw !== null ? sisaRaw : qty !== null ? Math.round((qty - verified) * 100) / 100 : null;
  return {
    id: po.id ?? po.po_id ?? null,
    nomor: po.nomor || po.po_nomor || '',
    pemasok_nama: po.pemasok_nama || '',
    qty_liter: qty,
    terverifikasi: verified,
    menunggu: pending,
    sisa,
    status_terima: String(po.status_terima || 'BELUM').toUpperCase(),
    alasan_tutup: po.alasan_tutup || '',
    ditutup_at: po.ditutup_at || null,
    ditutup_by_nama: po.ditutup_by_nama || '',
    arrivals: list
  };
};

// Detail PO: BE GET /purchase-orders/:id -> rows { po, ..., penerimaan: { status_terima, qty_liter, terverifikasi, menunggu, sisa,
// alasan_tutup, ditutup_at, kedatangan[] } }. Nilai penerimaan diutamakan, po.* sebagai cadangan, daftar kedatangan dari penerimaan
// lalu dari fallbackArrivals (GET /receipts?po_id=).
export const normalizePoDetailSummary = (po, penerimaan, fallbackArrivals = []) => {
  const pen = penerimaan && typeof penerimaan === 'object' ? penerimaan : {};
  const merged = { ...(po || {}) };
  Object.keys(pen).forEach((k) => {
    if (k !== 'kedatangan' && pen[k] !== undefined && pen[k] !== null) merged[k] = pen[k];
  });
  const own = asList(pen.kedatangan);
  return normalizePoSummary(merged, own.length ? own : fallbackArrivals);
};

// GET /receipts/:id -> { receipt, po, arrivals, events, permissions }. Bentuk BE: { diagnostic, rows: { receipt|penerimaan, po, arrivals|kedatangan, events, permissions } }.
export const normalizeReceiptDetail = (payload) => {
  const rows = payload?.rows ?? payload ?? {};
  const rec = rows.receipt || rows.penerimaan || rows.row || (rows.nomor !== undefined ? rows : null);
  if (!rec) return null;
  const poRaw = { ...(rec.po || {}), ...(rows.po || {}) };
  const arrivals = asList(rows.arrivals ?? rows.kedatangan ?? poRaw.arrivals ?? poRaw.kedatangan ?? poRaw.receipts);
  const receipt = normalizeReceipt({ ...rec, po_nomor: rec.po_nomor || poRaw.nomor, pemasok_nama: rec.pemasok_nama || poRaw.pemasok_nama });
  return {
    receipt,
    po: normalizePoSummary({ ...poRaw, id: poRaw.id ?? receipt.po_id }, arrivals),
    events: asList(rows.events),
    permissions: rows.permissions || null
  };
};

// GET /purchase-orders/receivable -> opsi PO untuk form.
export const normalizeReceivable = (payload) => {
  const rows = payload?.rows ?? payload;
  return asList(rows).map((p) => {
    const s = normalizePoSummary({ ...p, id: p.id ?? p.po_id }, []);
    return { ...s, tanggal_po: p.tanggal_po || null };
  });
};

export const poOptionLabel = (p) => (p ? `${p.nomor || `PO ${p.id}`}${p.pemasok_nama ? ` · ${p.pemasok_nama}` : ''}` : '');

// Info banner pilihan PO di form.
export const poInfoText = (p) => {
  if (!p) return '';
  return `Qty PO ${formatNumber(p.qty_liter, 0)} L · sudah diterima (terverifikasi) ${formatNumber(p.terverifikasi, 0)} L · sisa ${formatNumber(p.sisa, 0)} L · Status pengiriman: ${terimaChip(p.status_terima).label}`;
};

// Hasil POST /receipts/preview.
export const normalizePreview = (payload) => {
  const r = payload?.rows ?? payload ?? {};
  const v = r.value || r.hasil || r;
  const total = num(v.total_masuk);
  return {
    sonding_awal_liter: num(v.sonding_awal_liter),
    sonding_akhir_liter: num(v.sonding_akhir_liter),
    total_masuk: total,
    selisih_liter: num(v.selisih_liter),
    selisih_pct: num(v.selisih_pct),
    warnings: Array.isArray(r.warnings) ? r.warnings : Array.isArray(v.warnings) ? v.warnings : []
  };
};

// ---------- tangki ----------
export const tankInfo = (t) => {
  if (!t) return '';
  const metode = String(t.metode || '').toUpperCase();
  const m = metode === 'LINEAR' ? `LINEAR ${formatNumber(t.tera_per_cm, 2)} L/cm` : metode || '-';
  return `${t.kode} · ${m} · kapasitas ${formatNumber(t.kapasitas_liter, 0)} L`;
};

// ---------- form ----------
export const EMPTY_RECEIPT_FORM = (today = todayWita()) => ({
  po: null,
  tanggal_terima: today,
  transportir: null,
  no_plat: '',
  qty_surat_jalan: '',
  t2_k1_cm: '',
  t2_k2_cm: '',
  tank: null,
  sonding_awal_cm: '',
  sonding_akhir_cm: '',
  penambahan_liter: '0',
  penambahan_keterangan: '',
  catatan: ''
});

const inputNum = (n) => (n === null || n === undefined || n === '' ? '' : String(n).replace('.', ','));

// Isi form dari penerimaan tersimpan (Edit). Objek PO/transportir/tangki dipulihkan dari opsi bila ada.
export const receiptToForm = (r, { pos = [], transportirs = [], tanks = [] } = {}) => {
  const po = pos.find((p) => String(p.id) === String(r.po_id)) || (r.po_id ? { id: r.po_id, nomor: r.po_nomor, pemasok_nama: r.pemasok_nama, qty_liter: null, terverifikasi: null, sisa: null, status_terima: 'BELUM' } : null);
  const tr = transportirs.find((t) => String(t.id) === String(r.transportir_id)) || (r.transportir_id ? { id: r.transportir_id, nama: r.transportir_nama || `Transportir ${r.transportir_id}` } : null);
  const tank = tanks.find((t) => String(t.id) === String(r.tank_id)) || (r.tank_id ? { id: r.tank_id, kode: r.tank_kode || `Tangki ${r.tank_id}` } : null);
  return {
    po,
    tanggal_terima: String(r.tanggal_terima || '').slice(0, 10),
    transportir: tr,
    no_plat: r.no_plat || '',
    qty_surat_jalan: inputNum(r.qty_surat_jalan),
    t2_k1_cm: inputNum(r.t2_k1_cm),
    t2_k2_cm: inputNum(r.t2_k2_cm),
    tank,
    sonding_awal_cm: inputNum(r.sonding_awal_cm),
    sonding_akhir_cm: inputNum(r.sonding_akhir_cm),
    penambahan_liter: inputNum(r.penambahan_liter ?? 0) || '0',
    penambahan_keterangan: r.penambahan_keterangan || '',
    catatan: r.catatan || ''
  };
};

const isPositive = (s) => {
  const n = parseDecimal(s);
  return !Number.isNaN(n) && n > 0;
};

export const validateReceiptForm = (v, { today = todayWita() } = {}) => {
  const e = {};
  if (!v.po) e.po = 'Pilih PO';
  if (!v.tanggal_terima) e.tanggal_terima = 'Tanggal terima wajib diisi';
  else if (v.tanggal_terima > today) e.tanggal_terima = 'Tanggal terima tidak boleh melebihi hari ini';
  if (!v.transportir) e.transportir = 'Pilih transportir';
  if (!String(v.no_plat || '').trim()) e.no_plat = 'No. plat wajib diisi';
  if (!isPositive(v.qty_surat_jalan)) e.qty_surat_jalan = 'Qty surat jalan harus lebih dari 0';
  const k1 = parseDecimal(v.t2_k1_cm);
  if (Number.isNaN(k1) || k1 < 0) e.t2_k1_cm = 'T2 kompartemen 1 wajib diisi';
  if (String(v.t2_k2_cm ?? '').trim() !== '') {
    const k2 = parseDecimal(v.t2_k2_cm);
    if (Number.isNaN(k2) || k2 < 0) e.t2_k2_cm = 'Harus angka ≥ 0';
  }
  if (!v.tank) e.tank = 'Pilih tangki tujuan';
  const awal = parseDecimal(v.sonding_awal_cm);
  const akhir = parseDecimal(v.sonding_akhir_cm);
  if (Number.isNaN(awal) || awal < 0) e.sonding_awal_cm = 'Sonding awal wajib diisi';
  if (Number.isNaN(akhir) || akhir <= 0) e.sonding_akhir_cm = 'Sonding akhir wajib diisi';
  else if (!Number.isNaN(awal) && akhir <= awal) e.sonding_akhir_cm = 'Sonding akhir harus lebih besar dari sonding awal';
  const tambah = tambahValue(v.penambahan_liter);
  if (Number.isNaN(tambah)) e.penambahan_liter = 'Penambahan harus angka (boleh negatif)';
  else if (tambah !== 0 && !String(v.penambahan_keterangan || '').trim()) e.penambahan_keterangan = 'Wajib diisi bila penambahan tidak 0';
  return e;
};

// Penambahan kosong = 0.
export const tambahValue = (input) => (String(input ?? '').trim() === '' ? 0 : parseDecimal(input));

export const toReceiptPayload = (v) => ({
  po_id: v.po?.id,
  tanggal_terima: v.tanggal_terima,
  transportir_id: v.transportir?.id,
  no_plat: String(v.no_plat || '').trim().toUpperCase(),
  qty_surat_jalan: parseDecimal(v.qty_surat_jalan),
  t2_k1_cm: parseDecimal(v.t2_k1_cm),
  t2_k2_cm: String(v.t2_k2_cm ?? '').trim() === '' ? null : parseDecimal(v.t2_k2_cm),
  tank_id: v.tank?.id,
  sonding_awal_cm: parseDecimal(v.sonding_awal_cm),
  sonding_akhir_cm: parseDecimal(v.sonding_akhir_cm),
  penambahan_liter: tambahValue(v.penambahan_liter),
  penambahan_keterangan: String(v.penambahan_keterangan || '').trim(),
  catatan: String(v.catatan || '').trim()
});

export const toPreviewPayload = (v) => ({
  tank_id: v.tank?.id,
  sonding_awal_cm: parseDecimal(v.sonding_awal_cm),
  sonding_akhir_cm: parseDecimal(v.sonding_akhir_cm),
  penambahan_liter: tambahValue(v.penambahan_liter),
  qty_surat_jalan: parseDecimal(v.qty_surat_jalan)
});

// Preview hanya bila tangki + kedua sonding valid dan akhir > awal.
export const canPreview = (v) => {
  const p = toPreviewPayload(v);
  return !!p.tank_id && Number.isFinite(p.sonding_awal_cm) && Number.isFinite(p.sonding_akhir_cm) && p.sonding_awal_cm >= 0 && p.sonding_akhir_cm > p.sonding_awal_cm && Number.isFinite(p.penambahan_liter);
};

// ---------- aturan tombol ----------
// Tombol hanya UX; server tetap memeriksa izin & aturan self-verify. `permissions` dari BE didahulukan, lalu izin akses menu.
export const receiptActions = (receipt, permissions, access) => {
  const p = permissions || {};
  const a = access || {};
  const status = String(receipt?.status || '').toUpperCase();
  const flag = (key, fallback) => (p[key] !== undefined && p[key] !== null ? asBool(p[key]) : !!fallback);
  const editable = status === 'DRAFT' || status === 'DITOLAK';
  const waiting = status === 'MENUNGGU';
  const approver = a.approve;
  return {
    edit: editable && flag('can_edit', a.update),
    submit: editable && flag('can_submit', a.update),
    verify: waiting && flag('can_verify', approver),
    reject: waiting && flag('can_reject', approver),
    bast: status === 'TERVERIFIKASI' && flag('can_bast', a.read !== false),
    cancelVerify: status === 'TERVERIFIKASI' && flag('can_cancel_verify', false),
    close: flag('can_close', approver),
    reason: p.reason_if_disabled || p.verify_reason || ''
  };
};

// Kartu PO: tombol Tutup PO hanya bila PO belum DITUTUP dan izin ada.
export const canClosePo = (poSummary, permissions, access) => {
  const status = String(poSummary?.status_terima || '').toUpperCase();
  if (status === 'DITUTUP') return false;
  const p = permissions || {};
  return p.can_close !== undefined && p.can_close !== null ? asBool(p.can_close) : !!access?.approve;
};

export const BAST_OPTIONS = [
  { value: 'aktual', label: 'Sesuai aktual + toleransi' },
  { value: 'order', label: 'Sesuai qty surat jalan' }
];

// FUEL-009: angka opsi aktual = bast_jumlah_aktual dari BE (fallback total_masuk bila BE belum mengirim).
export const bastLabel = (opt, receipt) => {
  const aktual = receipt?.bast_jumlah_aktual ?? receipt?.total_masuk;
  return `${opt.label} (${fmtL(opt.value === 'aktual' ? aktual : receipt?.qty_surat_jalan)})`;
};

// FUEL-009: 2 baris toleransi di Detail hanya bila BE menandai tampil_toleransi === true.
export const toleransiRows = (r) => {
  if (r?.tampil_toleransi !== true) return null;
  const f = (v) => formatNumber(v, 2, 2);
  return {
    toleransiLabel: `Toleransi ${formatNumber(r.toleransi_persen, 2)}% \u00d7 SJ`,
    toleransi: fmtL(r.toleransi_liter),
    tambahan: `${fmtL(r.tambahan_diperlukan_liter)} (${f(r.total_masuk)} + ${f(r.toleransi_liter)} + ${f(r.tambahan_diperlukan_liter)} = ${fmtL(r.qty_surat_jalan)})`
  };
};

// Nama file BAST dari nomor penerimaan + dasar.
export const bastFilename = (receipt, dasar) => `BAST-${String(receipt?.po_nomor || receipt?.nomor || 'PO').replace(/[^A-Za-z0-9._-]+/g, '_')}-${receipt?.nomor || receipt?.id}-${dasar}.pdf`;

export const listRowActions = (row) => ({ view: true, edit: ['DRAFT', 'DITOLAK'].includes(String(row?.status || '').toUpperCase()) });

// REV-2: ringkasan global daftar Penerimaan. Respons BE: { diagnostic, rows: { dalam_perjalanan: {po, liter}, menunggu_verifikasi: {po, liter} } }.
const summaryPart = (p) => {
  const po = Number(p?.po);
  const liter = Number(p?.liter);
  return p && Number.isFinite(po) && Number.isFinite(liter) ? { po, liter } : null;
};

export const normalizeReceiptSummary = (raw) => {
  if (!raw || raw.diagnostic?.error) return { dalam_perjalanan: null, menunggu_verifikasi: null };
  return { dalam_perjalanan: summaryPart(raw.rows?.dalam_perjalanan), menunggu_verifikasi: summaryPart(raw.rows?.menunggu_verifikasi) };
};

// "2 PO, 20.000 L"; data tidak ada/gagal -> "-".
export const summaryText = (part) => (part ? `${formatNumber(part.po, 0)} PO, ${formatNumber(part.liter, 2)} L` : '-');
