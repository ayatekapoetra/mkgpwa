// Util murni Stok Solar (PRD-FUEL-005 §6, R2, R5, R6, R12). Tanpa React supaya bisa dites dengan node --test.
// Bentuk payload mengikuti BE FuelStockController/FuelStockLedger (T1a): { diagnostic, rows }.
import { calcLiters, formatNumber, parseDecimal } from '../master/utils';
import { formatDate, todayWita } from '../purchase-orders/utils';

export { formatNumber, parseDecimal, formatDate, todayWita };

export const STOCK_PATH = '/fuel-management/stock';
export const OPENING_DATE = '2026-12-01';
export const MINUS = '\u2212';

const num = (v) => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};
const num0 = (v) => num(v) ?? 0;
const asList = (v) => (Array.isArray(v) ? v : Array.isArray(v?.rows) ? v.rows : Array.isArray(v?.data) ? v.data : []);

// ---------- sumber kartu stok (R6) ----------
export const SOURCE_LABELS = {
  SALDO_AWAL: 'Saldo awal',
  PENERIMAAN: 'Penerimaan',
  TRANSFER_MASUK: 'Transfer masuk',
  TRANSFER_KELUAR: 'Transfer keluar',
  PINJAM_DARI: 'Terima dari mitra',
  PINJAM_KE: 'Supply ke mitra',
  SOLAR_KELUAR: 'Solar keluar',
  KOREKSI: 'Koreksi'
};
export const sourceLabel = (s) => SOURCE_LABELS[String(s || '').toUpperCase()] || String(s || '-');

// Tautan referensi ke transaksi sumber. KOREKSI mengikuti awalan nomor (SK- / TRF-).
export const referenceLink = (sumber, refId, refNomor) => {
  const s = String(sumber || '').toUpperCase();
  const id = num(refId);
  const nomor = String(refNomor || '').toUpperCase();
  if (!id || id <= 0) return null;
  if (s === 'PENERIMAAN') return `/fuel-management/receipts/${id}`;
  if (s === 'SOLAR_KELUAR') return `/fuel-management/dispensing/${id}`;
  if (s === 'TRANSFER_MASUK' || s === 'TRANSFER_KELUAR' || s === 'PINJAM_DARI' || s === 'PINJAM_KE') return `/fuel-management/transfers/${id}`;
  if (s === 'KOREKSI') {
    if (nomor.startsWith('SK-')) return `/fuel-management/dispensing/${id}`;
    if (nomor.startsWith('TRF-')) return `/fuel-management/transfers/${id}`;
  }
  return null; // SALDO_AWAL: ref_id = id log_saldo_fuel, bukan halaman
};

// ---------- 7 kartu saldo ----------
export const normalizeBalance = (r = {}) => {
  const saldo = num0(r.saldo);
  const cap = num(r.kapasitas_liter);
  return {
    tankId: r.tank_id ?? r.id,
    kode: r.kode || '',
    nama: r.nama || '',
    kapasitas: cap,
    saldo,
    persen: num(r.persen) ?? (cap > 0 ? Math.round((saldo / cap) * 1000) / 10 : null),
    saldoAwal: num(r.saldo_awal),
    tglSaldoAwal: r.tgl_saldo_awal || null,
    totalMasuk: num0(r.total_masuk),
    totalKeluar: num0(r.total_keluar),
    tglTerakhir: r.tgl_terakhir || null,
    adaSaldoAwal: !!r.ada_saldo_awal,
    minus: saldo < 0
  };
};
export const normalizeBalances = (payload) => asList(payload?.rows ?? payload).map(normalizeBalance).filter((b) => b.tankId !== undefined && b.tankId !== null);

// Lebar bar kapasitas 0-100 (saldo minus = 0).
export const fillPercent = (b) => (b && b.persen !== null && b.persen > 0 ? Math.min(100, b.persen) : 0);

// ---------- kartu stok ----------
export const normalizeCardRow = (r = {}) => {
  const masuk = num0(r.masuk);
  const keluar = num0(r.keluar);
  return {
    id: r.id,
    tanggal: r.tanggal || '',
    jam: r.jam || '',
    sumber: r.sumber || '',
    sumberLabel: sourceLabel(r.sumber),
    refId: r.ref_id ?? null,
    refNomor: r.ref_nomor || '',
    link: referenceLink(r.sumber, r.ref_id, r.ref_nomor),
    masuk,
    keluar,
    saldo: num0(r.saldo),
    keterangan: r.keterangan || '',
    createdby: r.createdby ?? null
  };
};

export const normalizeCard = (payload) => {
  const c = payload?.rows ?? payload;
  if (!c || typeof c !== 'object' || Array.isArray(c)) return null;
  const rows = asList(c.rows).map(normalizeCardRow);
  return {
    tank: c.tank ? { id: c.tank.id, kode: c.tank.kode || '', nama: c.tank.nama || '' } : null,
    dari: c.dari || null,
    sampai: c.sampai || null,
    saldoAwalPeriode: num0(c.saldo_awal_periode),
    totalMasuk: num0(c.total_masuk),
    totalKeluar: num0(c.total_keluar),
    saldoAkhir: num0(c.saldo_akhir),
    rows
  };
};

// Verifikasi tampilan: saldo berjalan = saldo awal periode + masuk - keluar per baris (toleransi 0,005).
// Kembalian: indeks baris pertama yang tidak cocok, -1 bila semua cocok. Hanya untuk diagnosa, tidak mengubah angka BE.
export const firstRunningMismatch = (card) => {
  if (!card) return -1;
  let run = card.saldoAwalPeriode;
  for (let i = 0; i < card.rows.length; i += 1) {
    const r = card.rows[i];
    run = Math.round((run + r.masuk - r.keluar) * 100) / 100;
    if (Math.abs(run - r.saldo) > 0.005) return i;
  }
  return -1;
};

export const signedLiter = (masuk, keluar) => {
  if (masuk > 0) return `+${formatNumber(masuk, 2, 2)}`;
  if (keluar > 0) return `${MINUS}${formatNumber(keluar, 2, 2)}`;
  return formatNumber(0, 2, 2);
};

export const cardQuery = (tankId, dari, sampai) => ({ tank_id: tankId, dari, sampai });
export const cardFilename = (card, fallbackTank = 'tangki') => `kartu-stok-${card?.tank?.kode || fallbackTank}-${card?.dari || 'awal'}_${card?.sampai || 'kini'}.xlsx`;

export const validateCardFilter = ({ tankId, dari, sampai }) => {
  const e = {};
  if (!tankId) e.tankId = 'Pilih tangki';
  if (dari && sampai && dari > sampai) e.dari = 'Tanggal dari melebihi sampai';
  return e;
};

// ---------- saldo awal (R2) ----------
export const normalizeOpening = (r = {}) => ({
  tankId: r.tank_id,
  kode: r.kode || '',
  nama: r.nama || '',
  metode: r.metode || '',
  inputVia: String(r.input_via || '').toUpperCase() === 'SONDING' ? 'SONDING' : 'LITER',
  sudahAda: !!r.sudah_ada,
  tanggal: r.tgl_saldo_awal || null,
  saldoAwal: num(r.saldo_awal),
  sondingCm: num(r.sonding_awal_cm),
  keterangan: r.keterangan || '',
  terkunci: !!r.terkunci,
  saldo: num0(r.saldo)
});
export const normalizeOpenings = (payload) => asList(payload?.rows ?? payload).map(normalizeOpening);

export const EMPTY_OPENING_FORM = (o = null) => ({
  tanggal: o?.tanggal || OPENING_DATE,
  sonding: o?.sondingCm !== null && o?.sondingCm !== undefined ? String(o.sondingCm).replace('.', ',') : '',
  liter: o?.inputVia === 'LITER' && o?.saldoAwal !== null && o?.saldoAwal !== undefined ? String(o.saldoAwal).replace('.', ',') : '',
  keterangan: o?.keterangan || ''
});

export const validateOpeningForm = (o, v) => {
  const e = {};
  if (!o) {
    e.tankId = 'Pilih tangki';
    return e;
  }
  if (!v.tanggal) e.tanggal = 'Isi tanggal';
  else if (v.tanggal < OPENING_DATE) e.tanggal = `Tidak boleh sebelum ${formatDate(OPENING_DATE)}`;
  if (o.inputVia === 'SONDING') {
    const c = parseDecimal(v.sonding);
    if (Number.isNaN(c)) e.sonding = 'Isi sonding (cm)';
    else if (c < 0) e.sonding = 'Sonding tidak boleh negatif';
  } else {
    const l = parseDecimal(v.liter);
    if (Number.isNaN(l)) e.liter = 'Isi liter';
    else if (l < 0) e.liter = 'Liter tidak boleh negatif';
  }
  if (String(v.keterangan || '').length > 255) e.keterangan = 'Maksimal 255 karakter';
  return e;
};

export const toOpeningPayload = (o, v) => {
  const base = { tank_id: o.tankId, tanggal: v.tanggal, keterangan: String(v.keterangan || '').trim() || null };
  return o.inputVia === 'SONDING' ? { ...base, sonding_cm: parseDecimal(v.sonding) } : { ...base, liter: parseDecimal(v.liter) };
};

// Pratinjau sonding cm -> liter memakai kalkulator tangki master (detail tangki: metode, tera_per_cm, calibrations).
// Angka resmi tetap dihitung BE saat simpan.
export const openingPreview = (tankDetail, sondingInput) => {
  if (!tankDetail) return { ok: false, message: 'Data tangki belum dimuat' };
  return calcLiters(
    { metode: tankDetail.metode, tera_per_cm: tankDetail.tera_per_cm, calibrations: tankDetail.calibrations || [], kapasitas: tankDetail.kapasitas_liter },
    sondingInput
  );
};

export const openingStatusText = (o) => {
  if (!o) return '';
  if (!o.sudahAda) return 'Belum ada saldo awal';
  const via = o.sondingCm !== null ? `sonding ${formatNumber(o.sondingCm, 2)} cm` : 'liter langsung';
  return `${formatNumber(o.saldoAwal, 2, 2)} L (${via}) per ${formatDate(o.tanggal)}`;
};

// ---------- Label QR Unit (R12) ----------
export const labelIdsParam = (units) => (units || []).map((u) => u.id).filter((id) => id !== null && id !== undefined).join(',');
export const labelFilename = (units, now = new Date()) => {
  const stamp = now.toISOString().slice(0, 10);
  return units?.length === 1 && units[0].kode ? `label-qr-${String(units[0].kode).replace(/[^A-Za-z0-9._-]+/g, '_')}.pdf` : `label-qr-unit-${stamp}.pdf`;
};
export const LABEL_MAX = 200;
export const addLabelUnit = (list, unit) => {
  if (!unit || unit.id === null || unit.id === undefined) return list;
  if (list.some((u) => String(u.id) === String(unit.id))) return list;
  if (list.length >= LABEL_MAX) return list;
  return [...list, unit];
};

// ---------- query awal Kartu Stok (tautan dari Laporan Mutasi Stok): ?tank_id=&dari=&sampai= ----------
// Hanya dibaca sebagai nilai awal; nilai tidak valid diabaikan (tampilan default tetap).
const QUERY_DATE = /^\d{4}-\d{2}-\d{2}$/;
export const parseCardQuery = (get) => {
  const read = (k) => String(typeof get === 'function' ? get(k) ?? '' : get?.[k] ?? '').trim();
  const tankId = /^\d+$/.test(read('tank_id')) ? read('tank_id') : '';
  let dari = QUERY_DATE.test(read('dari')) ? read('dari') : '';
  let sampai = QUERY_DATE.test(read('sampai')) ? read('sampai') : '';
  if (dari && sampai && dari > sampai) {
    dari = '';
    sampai = '';
  }
  return { tankId, dari, sampai };
};
