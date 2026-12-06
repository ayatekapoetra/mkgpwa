// Util murni Solar Keluar (PRD-FUEL-005 R3, R11). Tanpa React supaya bisa dites dengan node --test.
import { formatNumber, parseDecimal } from '../master/utils';
import { formatDate, todayWita } from '../purchase-orders/utils';

export { formatNumber, parseDecimal, formatDate, todayWita };

export const DISPENSING_LIST_PATH = '/fuel-management/dispensing';
export const PEKERJAAN = ['Mining', 'Operation', 'Barging', 'Eksplorasi', 'Rental'];
export const MINUS = '\u2212';

const num = (v) => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};
const pick = (o, ...keys) => {
  for (const k of keys) if (o && o[k] !== undefined && o[k] !== null && o[k] !== '') return o[k];
  return null;
};
const asList = (v) => (Array.isArray(v) ? v : Array.isArray(v?.rows) ? v.rows : Array.isArray(v?.data) ? v.data : []);

// Jam 'HH:mm' (WITA) sekarang.
export const nowTimeWita = (now = new Date()) => {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Makassar', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now).map((x) => [x.type, x.value]));
  return `${p.hour}:${p.minute}`;
};

// ---------- QR (R11): teks "MKG-EQ:<id>:<kode>" ----------
export const QR_PREFIX = 'MKG-EQ';
export const parseQrCode = (text) => {
  const raw = String(text ?? '').trim();
  if (!raw) return null;
  const parts = raw.split(':');
  if (parts.length < 3 || parts[0].toUpperCase() !== QR_PREFIX) return null;
  const id = parts[1].trim();
  const kode = parts.slice(2).join(':').trim();
  if (!/^\d+$/.test(id) || Number(id) <= 0 || !kode) return null;
  return { id: Number(id), kode, code: `${QR_PREFIX}:${id}:${kode}` };
};

// ---------- satuan HM/KM ----------
// Kategori DT/LV/TR memakai KM, lainnya HM (PRD R3, usulan PM). BE dapat mengirim uom langsung.
export const KM_CATEGORIES = ['DT', 'LV', 'TR'];
export const uomFor = (equipment) => {
  const direct = String(equipment?.uom || '').toUpperCase();
  if (direct === 'HM' || direct === 'KM') return direct;
  return KM_CATEGORIES.includes(String(equipment?.kategori || '').toUpperCase()) ? 'KM' : 'HM';
};

// ---------- normalisasi unit (lookup / by-qr) ----------
// by-qr: { diagnostic, rows: { ...unit, hm_terakhir, isi_terakhir_* } } ; lookup: { diagnostic, rows: [unit, ...] }.
export const normalizeEquipment = (r = {}) => {
  const last = r.terakhir || r.last || {};
  const eq = {
    id: pick(r, 'id', 'equipment_id'),
    kode: pick(r, 'kode', 'code', 'equipment_code', 'kode_unit') || '',
    nama: pick(r, 'nama', 'name', 'equipment_name') || '',
    kategori: pick(r, 'kategori', 'category', 'jenis') || '',
    tipe: pick(r, 'tipe', 'type') || '',
    cabang_nama: pick(r, 'cabang_nama', 'cabang', 'branch_name') || '',
    uom: pick(r, 'uom') || '',
    hm_terakhir: num(pick(r, 'hm_km_terakhir', 'hm_terakhir', 'hmkm_terakhir', 'last_hm') ?? last.hm_km ?? last.hm),
    isi_terakhir_at: pick(r, 'isi_terakhir_at', 'isi_terakhir_waktu', 'last_fill_at') ?? last.waktu ?? (last.tanggal ? `${last.tanggal} ${last.jam || '00:00'}` : null),
    isi_terakhir_liter: num(pick(r, 'isi_terakhir_liter', 'isi_terakhir', 'last_fill_liter') ?? last.jumlah ?? last.liter)
  };
  eq.uom = uomFor(eq);
  return eq;
};

export const normalizeEquipmentList = (payload) => asList(payload?.rows ?? payload).map(normalizeEquipment).filter((e) => e.id !== null);

export const normalizeEquipmentOne = (payload) => {
  const rows = payload?.rows ?? payload;
  const one = Array.isArray(rows) ? rows[0] : rows?.equipment || rows?.unit || rows;
  if (!one || typeof one !== 'object') return null;
  const e = normalizeEquipment(one);
  return e.id === null ? null : e;
};

export const equipmentLabel = (e) => (e ? `${e.kode}${e.nama ? ` · ${e.nama}` : ''}` : '');

// "HM terakhir 9.891,4 · isi terakhir 03-12 07.10 (330 L)"
export const lastFillText = (e) => {
  if (!e) return '';
  const parts = [];
  parts.push(e.hm_terakhir !== null ? `${e.uom} terakhir ${formatNumber(e.hm_terakhir, 1)}` : `${e.uom} terakhir belum ada`);
  if (e.isi_terakhir_at) {
    const m = /(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/.exec(String(e.isi_terakhir_at));
    const when = m ? `${m[3]}-${m[2]} ${m[4]}.${m[5]}` : formatDate(e.isi_terakhir_at);
    parts.push(`isi terakhir ${when}${e.isi_terakhir_liter !== null ? ` (${formatNumber(e.isi_terakhir_liter, 0)} L)` : ''}`);
  }
  return parts.join(' · ');
};

// ---------- form ----------
export const EMPTY_DISPENSING_FORM = (today = todayWita(), jam = nowTimeWita()) => ({
  tanggal: today,
  jam,
  equipment: null,
  tank: null,
  hm: '',
  jumlah: '',
  pekerjaan: '',
  catatan: ''
});

export const dispensingToForm = (d, { tanks = [] } = {}) => ({
  tanggal: d.tanggal || todayWita(),
  jam: d.jam || '',
  equipment: d.equipment_id ? { id: d.equipment_id, kode: d.unit_kode, nama: d.unit_nama, kategori: d.unit_kategori, uom: d.uom, hm_terakhir: null, isi_terakhir_at: null, isi_terakhir_liter: null } : null,
  tank: tanks.find((t) => String(t.id) === String(d.tank_id)) || (d.tank_id ? { id: d.tank_id, kode: d.tank_kode } : null),
  hm: d.hm !== null && d.hm !== undefined ? String(d.hm).replace('.', ',') : '',
  jumlah: d.jumlah !== null && d.jumlah !== undefined ? String(d.jumlah).replace('.', ',') : '',
  pekerjaan: d.pekerjaan || '',
  catatan: d.catatan || ''
});

export const validateDispensingForm = (v, { reasonRequired = false, alasan = '' } = {}) => {
  const e = {};
  if (!v.tanggal) e.tanggal = 'Isi tanggal';
  if (!v.jam || !/^\d{2}:\d{2}/.test(v.jam)) e.jam = 'Isi jam';
  if (!v.equipment?.id) e.equipment = 'Pilih unit (scan QR atau cari manual)';
  if (!v.tank?.id) e.tank = 'Pilih tangki sumber';
  const hm = parseDecimal(v.hm);
  if (Number.isNaN(hm)) e.hm = 'Isi HM/KM';
  else if (hm <= 0) e.hm = 'HM/KM harus lebih dari 0';
  const qty = parseDecimal(v.jumlah);
  if (Number.isNaN(qty)) e.jumlah = 'Isi jumlah liter';
  else if (qty <= 0) e.jumlah = 'Jumlah harus lebih dari 0';
  else if (Math.round(qty * 100) / 100 !== qty) e.jumlah = 'Maksimal 2 desimal';
  if (!PEKERJAAN.includes(v.pekerjaan)) e.pekerjaan = 'Pilih pekerjaan';
  if (reasonRequired && !String(alasan || '').trim()) e.alasan = 'Alasan wajib diisi';
  return e;
};

export const toDispensingPayload = (v, { alasan } = {}) => {
  const out = {
    tanggal: v.tanggal,
    jam: v.jam,
    equipment_id: v.equipment.id,
    tank_id: v.tank.id,
    hm_km: parseDecimal(v.hm),
    jumlah: parseDecimal(v.jumlah),
    pekerjaan: v.pekerjaan,
    catatan: String(v.catatan || '').trim() || null
  };
  if (alasan !== undefined) out.alasan = String(alasan).trim();
  return out;
};

// ---------- peringatan (tidak memblokir) ----------
// Selisih HM sejak isi terakhir; null bila salah satu tidak ada.
export const hmDiff = (hmInput, equipment) => {
  const hm = parseDecimal(hmInput);
  if (Number.isNaN(hm) || equipment?.hm_terakhir === null || equipment?.hm_terakhir === undefined) return null;
  return Math.round((hm - equipment.hm_terakhir) * 100) / 100;
};

export const hmWarning = (hmInput, equipment) => {
  const d = hmDiff(hmInput, equipment);
  if (d !== null && d < 0) return `${equipment.uom} lebih kecil dari pengisian terakhir (${formatNumber(equipment.hm_terakhir, 1)}). Periksa kembali — tetap bisa disimpan.`;
  return '';
};

export const hmHelper = (hmInput, equipment) => {
  const d = hmDiff(hmInput, equipment);
  if (d === null || d < 0) return '';
  return `Selisih ${equipment.uom} ${formatNumber(d, 1)} sejak isi terakhir`;
};

export const tankBalance = (tank, balances = []) => {
  if (!tank) return null;
  const list = asList(balances);
  const row = list.find((b) => String(b.tank_id ?? b.fuelbin_id ?? b.id) === String(tank.id));
  return row ? num(pick(row, 'saldo', 'saldo_liter', 'saldo_terkini')) : null;
};

export const stockWarning = (jumlahInput, saldo) => {
  const qty = parseDecimal(jumlahInput);
  if (Number.isNaN(qty) || saldo === null || saldo === undefined) return '';
  if (qty > saldo) return `Jumlah melebihi saldo tangki (${formatNumber(saldo, 2, 2)} L) — stok akan menjadi minus. Tetap bisa disimpan.`;
  return '';
};

// ---------- normalisasi respons daftar / detail ----------
export const normalizeDispensing = (r = {}) => ({
  ...r,
  id: r.id,
  nomor: r.nomor || '',
  tanggal: r.tanggal || r.date_ops || '',
  jam: r.jam ? String(r.jam).slice(0, 5) : '',
  equipment_id: pick(r, 'equipment_id', 'equipment_tgt') ?? r.unit?.id ?? null,
  unit_kode: pick(r.unit || {}, 'kode') || pick(r, 'unit_kode', 'equipment_kode', 'kode_unit') || '',
  unit_nama: pick(r.unit || {}, 'nama') || pick(r, 'unit_nama', 'equipment_nama') || '',
  unit_kategori: pick(r.unit || {}, 'kategori') || pick(r, 'unit_kategori', 'kategori') || '',
  tank_id: pick(r, 'tank_id', 'fuelbin_ori') ?? r.tank?.id ?? null,
  tank_kode: pick(r.tank || {}, 'kode') || pick(r, 'tank_kode', 'tangki_kode') || '',
  hm: num(pick(r, 'hm_km', 'hm', 'smufinish')),
  hm_selisih: num(pick(r, 'selisih_hm', 'hm_selisih', 'smudiff')),
  uom: pick(r, 'uom') || 'HM',
  jumlah: num(r.jumlah),
  pekerjaan: r.pekerjaan || '',
  catatan: r.catatan || '',
  alasan_ubah: r.alasan_ubah || '',
  createdby_nama: pick(r, 'createdby_nama', 'created_by_nama', 'dibuat_oleh_nama') || (r.dibuat_oleh ? `User #${r.dibuat_oleh}` : ''),
  aktif: r.aktif === undefined ? 'Y' : r.aktif
});

export const normalizeDispensingRows = (rows) => asList(rows).map(normalizeDispensing);

// GET /dispensing/:id -> rows { row|dispensing, events }.
export const normalizeDispensingDetail = (payload) => {
  const rows = payload?.rows ?? payload ?? {};
  const rec = rows.row || rows.dispensing || rows.data || (rows.nomor !== undefined ? rows : null);
  if (!rec) return null;
  return { row: normalizeDispensing(rec), events: asList(rows.events), card: asList(rows.kartu_stok ?? rows.cardstock), permissions: rows.permissions || null };
};

// Total (filter): dari extra BE (total_liter/total_transaksi) bila ada, selain itu hitung dari baris halaman.
export const dispensingTotals = (extra, rows = []) => {
  const liter = num(pick(extra || {}, 'total_liter', 'total_jumlah'));
  const trx = num(pick(extra || {}, 'total_transaksi', 'total_trx', 'count'));
  return {
    transaksi: trx !== null ? trx : rows.length,
    liter: liter !== null ? liter : Math.round(rows.reduce((s, r) => s + (Number(r.jumlah) || 0), 0) * 100) / 100
  };
};

export const formatHm = (row) => (row?.hm === null || row?.hm === undefined ? '-' : `${formatNumber(row.hm, 1)} ${row.uom || 'HM'}`);

// Nilai lama → baru untuk riwayat.
export const EVENT_META = {
  DIBUAT: { label: 'Dibuat', color: 'grey' },
  DIUBAH: { label: 'Diubah', color: 'info' },
  DIHAPUS: { label: 'Dihapus', color: 'error' }
};
export const eventMeta = (aksi) => EVENT_META[String(aksi || '').toUpperCase()] || { label: aksi || '-', color: 'grey' };

// Pesan scan: dari teks hasil kamera -> { code } atau { error }.
export const resolveScan = (text) => {
  const p = parseQrCode(text);
  return p ? { code: p.code, id: p.id, kode: p.kode } : { error: 'QR tidak dikenali. Gunakan QR label unit MKG atau pencarian manual.' };
};
