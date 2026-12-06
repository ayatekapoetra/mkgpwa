// Util murni Sonding Tutup (PRD-FUEL-007 §3–§4). Tanpa React supaya bisa dites dengan node --test.
// Bentuk payload mengikuti kontrak §4 PRD; fixture test/fixtures/fuel-007-samples.json akan diganti
// dengan evidence/fuel-007/samples.json asli dari BE (T2b).
import { calcLiters, formatNumber, parseDecimal } from '../master/utils';
import { formatDate, todayWita } from '../purchase-orders/utils';

export { formatNumber, parseDecimal, formatDate, todayWita };

export const SOUNDING_PATH = '/fuel-management/soundings';
export const MINUS = '\u2212';
export const DEFAULT_TOLERANCE_PERCENT = 0.5;
export const CAPACITY_MARGIN = 1.01; // R3: liter > kapasitas +1% ditolak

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
const ymd = (v) => (v ? String(v).slice(0, 10) : '');

// ---------- hari operasional (R1, R5) ----------
const witaParts = (now = new Date()) => {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Makassar', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(now)
      .map((x) => [x.type, x.value])
  );
  return { date: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour), minute: Number(p.minute) };
};

export const addDays = (date, n) => {
  const [y, m, d] = String(date).split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
};

// Hari operasional D = D 07.00 s/d D+1 06.59 WITA.
export const operationalDay = (now = new Date()) => {
  const { date, hour } = witaParts(now);
  return hour < 7 ? addDays(date, -1) : date;
};
// Default tab Sonding = hari operasional kemarin.
export const defaultSoundingDate = (now = new Date()) => addDays(operationalDay(now), -1);
export const periodText = (dateOps) => (dateOps ? `${formatDate(dateOps)} 07.00 \u2013 ${formatDate(addDays(dateOps, 1))} 06.59 WITA` : '');
// R5: hari D baru bisa ditutup mulai D+1 pukul 06.00 WITA.
export const canCloseDay = (dateOps, now = new Date()) => {
  if (!dateOps) return false;
  const { date, hour } = witaParts(now);
  const next = addDays(dateOps, 1);
  return date > next || (date === next && hour >= 6);
};

// ---------- status ----------
export const STATUS_META = {
  OK: { label: 'OK', color: 'success' },
  SELISIH: { label: 'SELISIH', color: 'error' },
  BELUM: { label: 'BELUM SONDING', color: 'warning' },
  TIDAK_WAJIB: { label: 'Belum wajib', color: 'default' }
};
export const normalizeStatus = (s) => {
  const v = String(s || '').toUpperCase().replace(/\s+/g, '_');
  if (v === 'OK') return 'OK';
  if (v === 'SELISIH') return 'SELISIH';
  if (v === 'BELUM' || v === 'BELUM_SONDING') return 'BELUM';
  if (v === 'TIDAK_WAJIB' || v === 'BELUM_WAJIB') return 'TIDAK_WAJIB';
  return 'BELUM';
};
export const statusMeta = (s) => STATUS_META[normalizeStatus(s)];

// R4: selisih = sonding - sistem; toleransi = persen x kapasitas.
export const toleranceLiter = (persen, kapasitas) => {
  const p = num(persen);
  const k = num(kapasitas);
  return p === null || k === null ? null : Math.round(((p / 100) * k + Number.EPSILON) * 100) / 100;
};
export const computeSelisih = (sonding, sistem) => {
  const a = num(sonding);
  const b = num(sistem);
  return a === null || b === null ? null : Math.round((a - b + Number.EPSILON) * 100) / 100;
};
export const computeStatus = (selisih, toleransi) => {
  const s = num(selisih);
  const t = num(toleransi);
  if (s === null) return 'BELUM';
  return t !== null && Math.abs(s) <= t ? 'OK' : 'SELISIH';
};
export const signedLiter = (v, frac = 2) => {
  const n = num(v);
  if (n === null) return '-';
  const t = `${formatNumber(Math.abs(n), frac, frac)} L`;
  return n < 0 ? `${MINUS}${t}` : n > 0 ? `+${t}` : t;
};

// ---------- normalizer daftar sonding per hari (GET /soundings?date_ops=) ----------
export const normalizeTankRow = (r = {}, { toleransiPersen = null } = {}) => {
  const kapasitas = num(pick(r, 'kapasitas_liter', 'kapasitas'));
  const sonding = num(pick(r, 'liter_sonding', 'liter'));
  const sistem = num(pick(r, 'stok_sistem', 'stok_sistem_liter', 'stok_sistem_saat_simpan'));
  const toleransi = num(pick(r, 'toleransi_liter')) ?? toleranceLiter(toleransiPersen, kapasitas);
  const selisih = num(r.selisih) ?? computeSelisih(sonding, sistem);
  const soundingId = num(pick(r, 'sounding_id', 'sonding_id'));
  const metode = String(r.metode || '').toUpperCase();
  const tera = num(r.tera_per_cm);
  const calibrations = Array.isArray(r.calibrations) ? r.calibrations : Array.isArray(r.kalibrasi) ? r.kalibrasi : [];
  const hasTera = r.punya_tera !== undefined ? !!r.punya_tera : metode === 'LINEAR' ? tera > 0 : metode === 'TABEL' ? calibrations.length >= 2 : false;
  const hasData = soundingId !== null || sonding !== null;
  return {
    tankId: num(pick(r, 'tank_id', 'id')),
    kode: r.kode || r.tank_kode || '',
    nama: r.nama || r.tank_nama || '',
    kapasitas,
    metode,
    teraPerCm: tera,
    calibrations,
    inputMode: hasTera ? 'cm' : 'liter',
    soundingId,
    tinggiCm: num(r.tinggi_cm),
    liter: sonding,
    stokSistem: sistem,
    selisih,
    toleransi,
    status: hasData ? normalizeStatus(r.status || computeStatus(selisih, toleransi)) : normalizeStatus(r.status || 'BELUM'),
    catatan: r.catatan || '',
    editable: r.bisa_diubah !== undefined ? !!r.bisa_diubah : r.editable !== undefined ? !!r.editable : true,
    lockedReason: r.alasan_terkunci || r.locked_reason || '',
    attachmentCount: num(pick(r, 'jumlah_lampiran', 'attachment_count')) ?? (Array.isArray(r.attachments) ? r.attachments.length : 0),
    updatedBy: r.updatedby || r.createdby || '',
    updatedAt: r.updated_at || r.created_at || ''
  };
};

export const normalizeSoundingDay = (payload) => {
  const rows = payload?.rows ?? payload ?? {};
  const list = Array.isArray(rows) ? rows : asList(rows.tanks ?? rows.items ?? rows.rows ?? rows.data);
  const persen = num(pick(rows, 'toleransi_persen')) ?? null;
  const tanks = list.map((r) => normalizeTankRow(r, { toleransiPersen: persen }));
  const dateOps = ymd(pick(rows, 'date_ops')) || '';
  const done = tanks.filter((t) => t.soundingId !== null || t.liter !== null).length;
  return {
    dateOps,
    tanks,
    total: num(rows.total_tangki) ?? tanks.length,
    done: num(rows.sudah_sonding) ?? done,
    toleransiPersen: persen,
    wajibMulai: ymd(pick(rows, 'wajib_mulai', 'sonding_wajib_mulai')) || null,
    kunciAktif: rows.kunci_aktif === undefined ? null : !!rows.kunci_aktif
  };
};

// Chip header: "x dari y tangki sudah disonding" + "n tangki belum -> transaksi <D+1> terkunci".
export const progressSummary = (day, dateOps) => {
  const total = day?.total ?? 0;
  const done = day?.done ?? 0;
  const missing = Math.max(total - done, 0);
  const lockText = missing > 0 && day?.kunciAktif !== false ? `${missing} tangki belum \u2192 transaksi ${formatDate(addDays(dateOps, 1))} terkunci` : '';
  return { done, total, missing, doneText: `${done} dari ${total} tangki sudah disonding`, lockText };
};

// ---------- validasi & payload (R3) ----------
export const previewLiters = (tank, input) => {
  if (!tank) return { ok: false, message: '' };
  if (tank.inputMode === 'liter') {
    const n = parseDecimal(input);
    return Number.isNaN(n) ? { ok: false, message: 'Isi liter' } : { ok: true, liter: n };
  }
  if (tank.metode && (tank.calibrations?.length || tank.teraPerCm)) {
    return calcLiters({ metode: tank.metode, tera_per_cm: tank.teraPerCm, calibrations: tank.calibrations, kapasitas: tank.kapasitas }, input);
  }
  return { ok: false, message: 'Dihitung server saat simpan', serverSide: true };
};

export const validateSoundingInput = (tank, input) => {
  const n = parseDecimal(input);
  if (Number.isNaN(n)) return tank?.inputMode === 'liter' ? 'Isi liter' : 'Isi tinggi (cm)';
  if (n < 0) return 'Tidak boleh negatif';
  if (tank?.inputMode === 'liter') {
    if (tank.kapasitas && n > tank.kapasitas * CAPACITY_MARGIN) return `Melebihi kapasitas ${formatNumber(tank.kapasitas, 0)} L (+1%)`;
    return '';
  }
  const p = previewLiters(tank, input);
  if (p.ok && tank.kapasitas && p.liter > tank.kapasitas * CAPACITY_MARGIN) return `Melebihi kapasitas ${formatNumber(tank.kapasitas, 0)} L (+1%)`;
  if (!p.ok && !p.serverSide && p.message) return p.message;
  return '';
};

export const toSoundingPayload = (tank, input, dateOps, { catatan = '', alasan } = {}) => {
  const n = parseDecimal(input);
  const body = { tank_id: tank.tankId, date_ops: dateOps };
  if (tank.inputMode === 'liter') body.liter_sonding = n;
  else body.tinggi_cm = n;
  if (catatan) body.catatan = catatan;
  if (alasan !== undefined) body.alasan = String(alasan).trim();
  return body;
};
export const validateReason = (alasan) => (String(alasan || '').trim().length >= 5 ? '' : 'Alasan wajib diisi (min. 5 karakter)');

// ---------- kunci form Solar Keluar / Transfer (R6) ----------
const isSondingBelum = (err) => {
  const d = err?.response?.data;
  const code = d?.code ?? d?.diagnostic?.code ?? d?.rows?.code ?? d?.error?.code;
  return String(code || '').toUpperCase() === 'SONDING_BELUM' ? d : null;
};
// Kembalikan { tankId, dateOps, message } bila error = 422 SONDING_BELUM; selain itu null.
export const parseSondingLock = (err) => {
  const status = err?.response?.status;
  const d = isSondingBelum(err);
  if (!d || (status !== undefined && status !== 422 && status !== 409)) return null;
  const src = { ...(d.rows || {}), ...(d.diagnostic || {}), ...d };
  return { tankId: num(src.tank_id), kode: src.tank_kode || src.kode || '', dateOps: ymd(src.date_ops), message: src.message || '' };
};
export const lockMessage = (lock, tank) => {
  const kode = lock?.kode || tank?.kode || (lock?.tankId ? `#${lock.tankId}` : '');
  return `Tangki ${kode} terkunci \u2014 sonding tutup ${lock?.dateOps ? formatDate(lock.dateOps) : 'hari sebelumnya'} belum diisi.`;
};
export const lockLink = (lock) => `${SOUNDING_PATH}?${new URLSearchParams({ ...(lock?.dateOps ? { date_ops: lock.dateOps } : {}), ...(lock?.tankId ? { tank_id: String(lock.tankId) } : {}) }).toString()}`;
// Kunci hanya berlaku untuk tangki yang sama; ganti tangki = kunci lepas (BE tetap memeriksa saat simpan).
export const lockAppliesTo = (lock, tankIds = []) => !!lock && tankIds.some((id) => id !== null && id !== undefined && String(id) === String(lock.tankId));

// ---------- rekap (R4, AC-07) ----------
export const normalizeRecapCell = (c = {}, toleransiPersen = null) => {
  const sonding = num(pick(c, 'liter_sonding', 'liter'));
  const sistem = num(pick(c, 'stok_sistem', 'stok_sistem_liter'));
  const toleransi = num(c.toleransi_liter);
  const selisih = num(c.selisih) ?? computeSelisih(sonding, sistem);
  return {
    dateOps: ymd(c.date_ops),
    tankId: num(c.tank_id),
    soundingId: num(pick(c, 'sounding_id', 'sonding_id')),
    liter: sonding,
    stokSistem: sistem,
    selisih,
    toleransi,
    status: normalizeStatus(c.status || (selisih === null ? 'BELUM' : computeStatus(selisih, toleransi)))
  };
};

export const normalizeRecap = (payload) => {
  const rows = payload?.rows ?? payload ?? {};
  const tanks = asList(rows.tanks ?? rows.tangki).map((t) => ({
    tankId: num(pick(t, 'tank_id', 'id')),
    kode: t.kode || '',
    nama: t.nama || '',
    kapasitas: num(pick(t, 'kapasitas_liter', 'kapasitas')),
    toleransi: num(t.toleransi_liter)
  }));
  let cells = asList(rows.cells ?? rows.sel).map((c) => normalizeRecapCell(c));
  if (!cells.length && Array.isArray(rows.days ?? rows.hari)) {
    cells = (rows.days ?? rows.hari).flatMap((d) => asList(d.cells ?? d.tanks).map((c) => normalizeRecapCell({ date_ops: d.date_ops, ...c })));
  }
  const dates = [...new Set([...asList(rows.dates ?? rows.tanggal).map(ymd), ...cells.map((c) => c.dateOps)])].filter(Boolean).sort();
  const byKey = new Map(cells.map((c) => [`${c.dateOps}|${c.tankId}`, c]));
  const summary = recapSummary(cells, rows.summary || rows.ringkasan);
  return { tanks, dates, cells, byKey, summary };
};

export const recapSummary = (cells = [], given = null) => {
  const count = (s) => cells.filter((c) => c.status === s).length;
  const filled = cells.filter((c) => c.liter !== null || c.soundingId !== null).length;
  const total = cells.length;
  const g = given || {};
  const ok = num(g.ok) ?? count('OK');
  const selisih = num(g.selisih) ?? count('SELISIH');
  const belum = num(g.belum) ?? count('BELUM');
  const sondingTotal = num(pick(g, 'total_sonding', 'sonding')) ?? filled;
  return { total: num(g.total) ?? total, sonding: sondingTotal, ok, selisih, belum, okPercent: sondingTotal > 0 ? Math.round((ok / sondingTotal) * 1000) / 10 : null };
};

export const RECAP_CARDS = (s) => [
  { key: 'sonding', label: 'Total sonding', value: s.sonding, color: 'text.primary' },
  { key: 'ok', label: 'OK', value: s.ok, color: 'success.main', hint: s.okPercent !== null ? `${formatNumber(s.okPercent, 1)}%` : '' },
  { key: 'selisih', label: 'SELISIH', value: s.selisih, color: 'error.main' },
  { key: 'belum', label: 'BELUM SONDING', value: s.belum, color: 'warning.main' }
];

export const recapCell = (recap, dateOps, tankId) => recap.byKey.get(`${dateOps}|${tankId}`) || null;

export const validateRecapFilter = ({ dari, sampai }) => {
  if (!dari || !sampai) return 'Isi tanggal dari dan sampai';
  if (dari > sampai) return 'Tanggal dari harus sebelum sampai';
  const days = (Date.parse(sampai) - Date.parse(dari)) / 86400000;
  if (days > 92) return 'Rentang maksimal 93 hari';
  return '';
};
export const recapFilename = (dari, sampai) => `Rekap-Sonding-${String(dari).replace(/[^0-9-]/g, '')}_${String(sampai).replace(/[^0-9-]/g, '')}.xlsx`;

// Rincian satu sonding (GET /soundings/:id).
export const normalizeSoundingDetail = (payload) => {
  const r = payload?.rows ?? payload ?? {};
  const s = r.sounding || r;
  return {
    row: normalizeTankRow({ ...s, tank_id: s.tank_id, kode: s.tank_kode || s.kode, nama: s.tank_nama || s.nama, sounding_id: s.id ?? s.sounding_id }),
    dateOps: ymd(s.date_ops),
    transaksi: asList(r.transaksi).map((t) => ({
      waktu: t.waktu || `${t.tanggal || ''} ${t.jam || ''}`.trim(),
      jenis: t.jenis || t.sumber || '',
      nomor: t.nomor || t.ref_nomor || '',
      liter: num(pick(t, 'liter', 'jumlah', 'mutasi')),
      saldo: num(t.saldo)
    })),
    riwayat: asList(r.riwayat ?? r.events).map((e) => ({
      waktu: e.created_at || e.waktu || '',
      oleh: e.createdby || e.oleh || '',
      jenis: e.jenis || e.aksi || '',
      lama: pick(e, 'nilai_lama', 'lama'),
      baru: pick(e, 'nilai_baru', 'baru'),
      alasan: e.alasan || ''
    }))
  };
};

// ---------- Pengaturan Sonding (Master Fuel) ----------
export const normalizeSettings = (payload) => {
  const r = payload?.rows ?? payload ?? {};
  return {
    toleransiPersen: num(pick(r, 'sonding_toleransi_persen', 'toleransi_persen')) ?? DEFAULT_TOLERANCE_PERCENT,
    wajibMulai: ymd(pick(r, 'sonding_wajib_mulai', 'wajib_mulai')) || '',
    riwayat: asList(r.riwayat ?? r.history ?? r.events).map((e) => ({
      waktu: e.created_at || e.waktu || '',
      oleh: e.createdby || e.oleh || '',
      kunci: e.kunci || e.key || '',
      lama: pick(e, 'nilai_lama', 'lama'),
      baru: pick(e, 'nilai_baru', 'baru'),
      alasan: e.alasan || ''
    }))
  };
};
export const validateSettings = ({ toleransiPersen, wajibMulai }) => {
  const e = {};
  const n = parseDecimal(toleransiPersen);
  if (Number.isNaN(n)) e.toleransiPersen = 'Isi angka persen';
  else if (n <= 0 || n > 10) e.toleransiPersen = 'Persen harus lebih dari 0 dan maksimal 10';
  if (wajibMulai && !/^\d{4}-\d{2}-\d{2}$/.test(wajibMulai)) e.wajibMulai = 'Tanggal tidak valid';
  return e;
};
export const toSettingsPayload = ({ toleransiPersen, wajibMulai }, alasan = '') => ({
  sonding_toleransi_persen: parseDecimal(toleransiPersen),
  sonding_wajib_mulai: wajibMulai || null,
  ...(alasan ? { alasan } : {})
});
export const settingsSummary = (s) => `Toleransi ${formatNumber(s.toleransiPersen, 2)}% kapasitas \u00b7 ${s.wajibMulai ? `Wajib mulai ${formatDate(s.wajibMulai)}` : 'Kunci belum aktif'}`;
