// Util murni Sonding Tutup (PRD-FUEL-007). Tanpa React supaya bisa dites dengan node --test.
// Bentuk data = respons BE ASLI (FUEL-007 T1, commit 928e36e). Fixture tes:
// test/fixtures/fuel-007-be-samples.json (byte-identik dengan evidence/fuel-007/samples.json di repo BE).
// Perhitungan bisnis (stok sistem, selisih, toleransi, status, cm -> liter) SELALU dari BE; FE tidak menghitung ulang.
import { formatNumber, parseDecimal } from '../master/utils';
import { formatDate, formatDateTime, todayWita } from '../purchase-orders/utils';

export { formatNumber, parseDecimal, formatDate, formatDateTime, todayWita };

export const SOUNDING_PATH = '/fuel-management/soundings';
export const MINUS = '\u2212';
export const CAPACITY_MARGIN = 1.01; // BE: liter > kapasitas +1% ditolak (tangki tanpa tera)
export const MAX_RECAP_DAYS = 62; // BE MAX_RANGE_DAYS (hari inklusif)

const num = (v) => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};
const asList = (v) => (Array.isArray(v) ? v : []);
const ymd = (v) => (v ? String(v).slice(0, 10) : '');
// Interceptor axios (src/utils/axios.js) me-reject dengan BODY langsung (tanpa status); bentuk {response:{status,data}} tetap dikenali.
const isBody = (e) => !!e && typeof e === 'object' && ('diagnostic' in e || 'rows' in e) && !('response' in e);
const body = (err) => err?.response?.data || (isBody(err) ? err : null);
const errCode = (d) => String(d?.rows?.code || d?.diagnostic?.code || d?.diagnostic?.errors?.code || '').toUpperCase();

// ---------- hari operasional (hanya untuk tanggal default tampilan; aturan buka/tutup dari BE) ----------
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

// ---------- status ----------
export const STATUS_META = {
  OK: { label: 'OK', color: 'success' },
  SELISIH: { label: 'SELISIH', color: 'error' },
  BELUM: { label: 'BELUM SONDING', color: 'warning' },
  TIDAK_WAJIB: { label: 'Belum wajib', color: 'default' },
  TIDAK_BERLAKU: { label: 'Belum aktif', color: 'default' }
};
// BE: status = 'OK' | 'SELISIH' | 'BELUM' | null (null = belum wajib / tangki belum berlaku).
export const normalizeStatus = (s, berlaku = true) => {
  const v = String(s || '').toUpperCase();
  if (v === 'OK' || v === 'SELISIH' || v === 'BELUM') return v;
  return berlaku === false ? 'TIDAK_BERLAKU' : 'TIDAK_WAJIB';
};
export const statusMeta = (s) => STATUS_META[s] || STATUS_META.TIDAK_WAJIB;

export const signedLiter = (v, frac = 2) => {
  const n = num(v);
  if (n === null) return '-';
  const t = `${formatNumber(Math.abs(n), frac, frac)} L`;
  return n < 0 ? `${MINUS}${t}` : n > 0 ? `+${t}` : t;
};

// ---------- daftar per hari (GET /fuel-management/soundings?date_ops=) ----------
export const normalizeTankRow = (r = {}) => {
  const s = r.sounding || null;
  const berlaku = r.berlaku !== false;
  return {
    tankId: num(r.tank_id),
    kode: r.kode || '',
    nama: r.nama || '',
    kapasitas: num(r.kapasitas_liter),
    metode: String(r.metode || '').toUpperCase(),
    inputMode: String(r.input_via || '').toUpperCase() === 'CM' ? 'cm' : 'liter',
    batasCm: num(r.batas_cm),
    berlaku,
    soundingId: s ? num(s.id) : null,
    tinggiCm: s ? num(s.tinggi_cm) : null,
    liter: num(r.liter_sonding),
    stokSistem: num(r.stok_sistem),
    selisih: num(r.selisih),
    toleransi: num(r.toleransi_liter),
    status: normalizeStatus(r.status, berlaku),
    catatan: s?.catatan || '',
    editable: r.bisa_ubah === true,
    lockedReason: r.alasan_tidak_bisa_ubah || '',
    attachmentCount: num(r.jumlah_lampiran) ?? 0,
    updatedBy: s ? s.diubah_oleh_nama || s.diisi_oleh_nama || '' : '',
    updatedAt: s ? s.updated_at || s.created_at || '' : ''
  };
};

export const normalizeSoundingDay = (payload) => {
  const r = payload?.rows || {};
  const tanks = asList(r.tanks).map(normalizeTankRow);
  const rg = r.ringkasan || {};
  const berlaku = tanks.filter((t) => t.berlaku);
  return {
    dateOps: ymd(r.date_ops),
    tanks,
    total: num(rg.total_tangki) ?? berlaku.length,
    done: num(rg.sudah) ?? berlaku.filter((t) => t.soundingId !== null).length,
    missing: num(rg.belum) ?? 0,
    lockedDate: ymd(rg.transaksi_terkunci_tanggal) || null,
    canFill: r.bisa_diisi === true,
    fillFrom: r.bisa_diisi_mulai || '',
    required: r.wajib === true,
    toleransiPersen: num(r.pengaturan?.toleransi_persen),
    wajibMulai: ymd(r.pengaturan?.wajib_mulai) || null
  };
};

// BE: 'YYYY-MM-DD HH:mm' -> 'DD-MM-YYYY HH.mm'
export const formatOpsDateTime = (v) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/.exec(String(v || ''));
  return m ? `${m[3]}-${m[2]}-${m[1]} ${m[4]}.${m[5]}` : '';
};

// Chip header: "x dari y tangki sudah disonding" + "n tangki belum -> transaksi <tanggal BE> terkunci".
export const progressSummary = (day) => {
  const total = day?.total ?? 0;
  const done = day?.done ?? 0;
  const missing = day?.missing ?? 0;
  const lockText = missing > 0 && day?.lockedDate ? `${missing} tangki belum \u2192 transaksi ${formatDate(day.lockedDate)} terkunci` : '';
  return { done, total, missing, doneText: `${done} dari ${total} tangki sudah disonding`, lockText };
};

// ---------- validasi & payload ----------
export const validateSoundingInput = (tank, input) => {
  const n = parseDecimal(input);
  if (Number.isNaN(n)) return tank?.inputMode === 'liter' ? 'Isi liter' : 'Isi tinggi (cm)';
  if (n < 0) return 'Tidak boleh negatif';
  if (tank?.inputMode === 'liter') {
    if (tank.kapasitas && n > tank.kapasitas * CAPACITY_MARGIN) return `Melebihi kapasitas ${formatNumber(tank.kapasitas, 0)} L (+1%)`;
    return '';
  }
  if (tank?.batasCm !== null && tank?.batasCm !== undefined && n > tank.batasCm) return `Melebihi batas tera tangki (${formatNumber(tank.batasCm, 2)} cm)`;
  return '';
};

// Liter dari input: tangki tanpa tera = angka input; tangki bertera = hasil POST /soundings/preview (BE).
export const literFromInput = (tank, input, preview = null) => {
  if (!tank || input === undefined || input === '') return { ok: false, message: '' };
  if (tank.inputMode === 'liter') {
    const n = parseDecimal(input);
    return Number.isNaN(n) ? { ok: false, message: '' } : { ok: true, liter: n };
  }
  if (preview?.error) return { ok: false, message: preview.error };
  if (preview?.liter !== undefined && preview?.liter !== null) return { ok: true, liter: preview.liter };
  return { ok: false, pending: true, message: 'menghitung\u2026' };
};

// Body POST /soundings/preview: { tank_id, tinggi_cm }.
export const toPreviewPayload = (tank, input) => ({ tank_id: tank.tankId, tinggi_cm: parseDecimal(input) });
export const normalizePreview = (payload) => {
  const r = payload?.rows || {};
  return { liter: num(r.liter), tinggiCm: num(r.tinggi_cm), via: r.via || '' };
};

// POST: { tank_id, date_ops, tinggi_cm | liter, catatan? } ; PUT /:id: { tinggi_cm | liter, catatan?, alasan } (alasan wajib).
export const toSoundingPayload = (tank, input, dateOps, { catatan = '', alasan } = {}) => {
  const n = parseDecimal(input);
  const out = {};
  if (alasan === undefined) {
    out.tank_id = tank.tankId;
    out.date_ops = dateOps;
  }
  if (tank.inputMode === 'liter') out.liter = n;
  else out.tinggi_cm = n;
  if (catatan) out.catatan = catatan;
  if (alasan !== undefined) out.alasan = String(alasan).trim();
  return out;
};
export const validateReason = (alasan) => {
  const s = String(alasan || '').trim();
  if (!s) return 'Alasan wajib diisi';
  if (s.length > 500) return 'Alasan maksimal 500 karakter';
  return '';
};

// Error simpan: 422 -> pesan kolom (diagnostic.errors) bila ada; selain itu diagnostic.message BE (mis. hari berjalan 422, 409 sudah ada/terkunci).
const FIELD_ORDER = ['tinggi_cm', 'liter', 'alasan', 'date_ops', 'tank_id', 'catatan'];
export const soundingSaveError = (err, fallback = 'Gagal menyimpan sonding') => {
  const d = body(err);
  const errors = d?.diagnostic?.errors && typeof d.diagnostic.errors === 'object' ? d.diagnostic.errors : {};
  const field = FIELD_ORDER.find((k) => typeof errors[k] === 'string' && errors[k]);
  const code = errCode(d);
  const message = d?.diagnostic?.message || err?.message || fallback;
  // 409 dikenali dari kode BE (SONDING_TERKUNCI) / pesan 'sudah ada' (POST 409 tanpa kode), bukan dari status HTTP.
  const conflict = err?.response?.status === 409 || code === 'SONDING_TERKUNCI' || (!!d?.diagnostic?.error && /sudah ada/i.test(message));
  const status = err?.response?.status || (conflict ? 409 : 0);
  return {
    status,
    code,
    message: conflict ? message : field ? errors[field] : message,
    detail: message,
    refresh: conflict // sudah ada / terkunci: data di server berubah, muat ulang
  };
};

// ---------- kunci form Solar Keluar / Transfer (BE: 422 rows.code = SONDING_BELUM) ----------
// rows = { code, tank_id, tank_kode, date_ops (hari operasional yang belum disonding = D-1), tanggal_transaksi (D) }.
// date_ops dipakai apa adanya (JANGAN dikurangi sehari lagi).
export const parseSondingLock = (err) => {
  const d = body(err);
  if (!d) return null;
  const rows = d.rows && typeof d.rows === 'object' ? d.rows : {};
  if (errCode(d) !== 'SONDING_BELUM') return null; // dikenali dari kode BE, bukan status HTTP
  return {
    tankId: num(rows.tank_id),
    kode: rows.tank_kode || '',
    dateOps: ymd(rows.date_ops),
    tanggalTransaksi: ymd(rows.tanggal_transaksi),
    message: d.diagnostic?.message || ''
  };
};
export const lockMessage = (lock, tank) => {
  const kode = lock?.kode || tank?.kode || (lock?.tankId ? `#${lock.tankId}` : '');
  return `Tangki ${kode} terkunci \u2014 sonding tutup ${lock?.dateOps ? formatDate(lock.dateOps) : 'hari sebelumnya'} belum diisi.`;
};
export const lockLink = (lock) => `${SOUNDING_PATH}?${new URLSearchParams({ ...(lock?.dateOps ? { date_ops: lock.dateOps } : {}), ...(lock?.tankId ? { tank_id: String(lock.tankId) } : {}) }).toString()}`;
// Kunci membawa "sidik" form saat ditolak (tanggal, jam). Berlaku hanya selama tangki sama DAN tanggal/jam sama;
// ubah tangki/tanggal/jam = tombol terbuka lagi untuk dicoba ulang (BE tetap memeriksa saat simpan; bukan bukti boleh).
export const lockStamp = ({ tanggal, jam } = {}) => ({ tanggal: tanggal || '', jam: jam || '' });
export const lockAppliesTo = (lock, tankIds = [], form = null) => {
  if (!lock) return false;
  const sameTank = tankIds.some((id) => id !== null && id !== undefined && String(id) === String(lock.tankId));
  if (!sameTank) return false;
  if (form && lock.stamp) return (form.tanggal || '') === lock.stamp.tanggal && (form.jam || '') === lock.stamp.jam;
  return true;
};

// ---------- rekap (GET /soundings/recap) ----------
export const normalizeRecapCell = (c = {}) => {
  const berlaku = c.berlaku !== false;
  return {
    dateOps: ymd(c.date_ops),
    tankId: num(c.tank_id),
    kode: c.tank_kode || '',
    soundingId: num(c.sounding_id),
    liter: num(c.liter_sonding),
    tinggiCm: num(c.tinggi_cm),
    stokSistem: num(c.stok_sistem),
    selisih: num(c.selisih),
    toleransi: num(c.toleransi_liter),
    berlaku,
    status: normalizeStatus(c.status, berlaku)
  };
};

export const normalizeRecap = (payload) => {
  const r = payload?.rows || {};
  const tanks = asList(r.tanks).map((t) => ({ tankId: num(t.id), kode: t.kode || '', nama: t.nama || '', kapasitas: num(t.kapasitas_liter), toleransi: num(t.toleransi_liter) }));
  const cells = asList(r.cells).map(normalizeRecapCell);
  const dates = asList(r.hari).map(ymd).filter(Boolean);
  const byKey = new Map(cells.map((c) => [`${c.dateOps}|${c.tankId}`, c]));
  const g = r.ringkasan || {};
  const ok = num(g.ok) ?? 0;
  const selisih = num(g.selisih) ?? 0;
  const belum = num(g.belum) ?? 0;
  const sonding = ok + selisih;
  const summary = {
    total: num(g.total_sel) ?? cells.length,
    sonding,
    ok,
    selisih,
    belum,
    totalSelisihAbs: num(g.total_selisih_abs) ?? 0,
    okPercent: sonding > 0 ? Math.round((ok / sonding) * 1000) / 10 : null
  };
  return { tanks, dates, cells, byKey, summary, dari: ymd(r.dari), sampai: ymd(r.sampai) };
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
  const days = (Date.parse(sampai) - Date.parse(dari)) / 86400000 + 1;
  if (days > MAX_RECAP_DAYS) return `Rentang maksimal ${MAX_RECAP_DAYS} hari`;
  return '';
};
export const recapFilename = (dari, sampai) => `Rekap-Sonding-${String(dari).replace(/[^0-9-]/g, '')}_${String(sampai).replace(/[^0-9-]/g, '')}.xlsx`;

// ---------- riwayat & rincian ----------
const FIELD_LABEL = { tinggi_cm: 'Tinggi (cm)', liter_sonding: 'Sonding (L)', stok_sistem: 'Stok sistem (L)', toleransi_liter: 'Toleransi (L)', catatan: 'Catatan', toleransi_persen: 'Toleransi (%)', wajib_mulai: 'Wajib mulai', penerimaan_toleransi_persen: 'Toleransi penerimaan (%)', oat_perlakuan: 'Ongkos angkut' };
const showVal = (v) => (v === null || v === undefined || v === '' ? '-' : String(v));
// Ringkas nilai_lama -> nilai_baru (hanya kunci yang berubah; CREATE = nilai baru saja).
export const describeChange = (lama, baru) => {
  const a = lama && typeof lama === 'object' ? lama : null;
  const b = baru && typeof baru === 'object' ? baru : null;
  if (!b) return '';
  const keys = Object.keys(b).filter((k) => !a || JSON.stringify(a[k]) !== JSON.stringify(b[k]));
  return keys.map((k) => `${FIELD_LABEL[k] || k}: ${a ? `${showVal(a[k])} \u2192 ` : ''}${showVal(b[k])}`).join('; ');
};
const normalizeEvents = (list) =>
  asList(list).map((e) => ({
    id: num(e.id),
    waktu: e.waktu || '',
    oleh: e.user_nama || (e.user_id ? `#${e.user_id}` : ''),
    jenis: e.aksi || '',
    perubahan: describeChange(e.nilai_lama, e.nilai_baru),
    alasan: e.alasan || ''
  }));

// GET /soundings/:id
export const normalizeSoundingDetail = (payload) => {
  const r = payload?.rows || {};
  return {
    id: num(r.id),
    dateOps: ymd(r.date_ops),
    row: {
      kode: r.tank?.kode || '',
      nama: r.tank?.nama || '',
      tinggiCm: num(r.tinggi_cm),
      liter: num(r.liter_sonding),
      stokSistem: num(r.stok_sistem),
      selisih: num(r.selisih),
      toleransi: num(r.toleransi_liter),
      status: normalizeStatus(r.status),
      catatan: r.catatan || ''
    },
    periode: r.periode ? `${formatOpsDateTime(r.periode.dari)} \u2013 ${formatOpsDateTime(r.periode.sampai)} WITA` : '',
    editable: r.bisa_ubah === true,
    stokBerubah: num(r.stok_berubah_sejak_simpan) ?? 0,
    lockedReason: r.alasan_tidak_bisa_ubah || '',
    transaksiBerikutnya: asList(r.transaksi_hari_berikutnya),
    attachmentCount: num(r.jumlah_lampiran) ?? 0,
    transaksi: asList(r.transaksi).map((t) => ({
      id: num(t.id),
      waktu: `${ymd(t.tanggal) ? formatDate(t.tanggal) : ''} ${t.jam || ''}`.trim(),
      jenis: t.sumber || '',
      nomor: t.ref_nomor || '',
      liter: (num(t.masuk) ?? 0) - (num(t.keluar) ?? 0),
      saldo: num(t.saldo),
      keterangan: t.keterangan || ''
    })),
    riwayat: normalizeEvents(r.riwayat)
  };
};

// GET /soundings/:id/attachments -> { rows, riwayat, can_manage }
export const normalizeAttachments = (payload) => {
  const r = payload?.rows || {};
  return {
    rows: asList(r.rows).map((a) => ({ id: num(a.id), nama: a.nama_file || '', mime: a.mime || '', ukuran: num(a.ukuran_byte), waktu: a.diunggah_at || '' })),
    canManage: r.can_manage === true
  };
};

// ---------- Pengaturan Sonding (GET/PUT /fuel-management/settings/sounding) ----------
export const normalizeSettings = (payload) => {
  const r = payload?.rows || {};
  return {
    toleransiPersen: num(r.toleransi_persen),
    penerimaanToleransiPersen: num(r.penerimaan_toleransi_persen) ?? 0.3,
    wajibMulai: ymd(r.wajib_mulai) || '',
    oatPerlakuan: r.oat_perlakuan === 'STOK' || r.oat_perlakuan === 'BEBAN' ? r.oat_perlakuan : null, // FUEL-ACC-001; null = BE lama
    riwayat: asList(r.riwayat).map((e) => ({
      id: num(e.id),
      waktu: e.waktu || '',
      oleh: e.user_nama || (e.user_id ? `#${e.user_id}` : ''),
      perubahan: describeChange(e.nilai_lama, e.nilai_baru),
      alasan: e.alasan || ''
    }))
  };
};
export const validateSettings = ({ toleransiPersen, wajibMulai, penerimaanPersen }) => {
  const e = {};
  const n = parseDecimal(toleransiPersen);
  if (Number.isNaN(n)) e.toleransiPersen = 'Isi angka persen';
  else if (n < 0 || n > 100) e.toleransiPersen = 'Persen harus 0 sampai 100';
  // FUEL-009: toleransi penerimaan 0-5, maks 2 desimal.
  if (penerimaanPersen !== undefined) {
    const p = parseDecimal(penerimaanPersen);
    if (Number.isNaN(p)) e.penerimaanPersen = 'Isi angka persen';
    else if (p < 0 || p > 5) e.penerimaanPersen = 'Persen harus 0 sampai 5';
    else if (Math.abs(p * 100 - Math.round(p * 100)) > 1e-9) e.penerimaanPersen = 'Maksimal 2 desimal';
  }
  if (wajibMulai && !/^\d{4}-\d{2}-\d{2}$/.test(wajibMulai)) e.wajibMulai = 'Tanggal tidak valid';
  return e;
};
// Body PUT: { toleransi_persen, wajib_mulai (null = kunci mati), alasan? }.
export const toSettingsPayload = ({ toleransiPersen, wajibMulai, penerimaanPersen, oatPerlakuan }, alasan = '') => ({
  toleransi_persen: parseDecimal(toleransiPersen),
  ...(penerimaanPersen !== undefined ? { penerimaan_toleransi_persen: parseDecimal(penerimaanPersen) } : {}),
  ...(oatPerlakuan ? { oat_perlakuan: oatPerlakuan } : {}),
  wajib_mulai: wajibMulai || null,
  ...(String(alasan || '').trim() ? { alasan: String(alasan).trim() } : {})
});
export const settingsSummary = (s) => `Toleransi ${s.toleransiPersen !== null ? formatNumber(s.toleransiPersen, 2) : '-'}% kapasitas \u00b7 ${s.wajibMulai ? `Wajib mulai ${formatDate(s.wajibMulai)}` : 'Kunci belum aktif'}`;
export const settingsErrors = (err) => {
  const e = body(err)?.diagnostic?.errors || {};
  return { toleransiPersen: e.toleransi_persen || '', wajibMulai: e.wajib_mulai || '', ...(e.penerimaan_toleransi_persen ? { penerimaanPersen: e.penerimaan_toleransi_persen } : {}) };
};

// ---------- query awal Rekap (tautan dari Laporan Rekonsiliasi Sonding): ?view=rekap&tank_id=&dari=&sampai= ----------
// Hanya nilai awal filter; nilai tidak valid diabaikan (default Rekap tetap).
export const parseRecapQuery = (get, defaults) => {
  const read = (k) => String(typeof get === 'function' ? get(k) ?? '' : get?.[k] ?? '').trim();
  const date = /^\d{4}-\d{2}-\d{2}$/;
  const out = { ...defaults };
  if (/^\d+$/.test(read('tank_id'))) out.tank_id = read('tank_id');
  const dari = date.test(read('dari')) ? read('dari') : '';
  const sampai = date.test(read('sampai')) ? read('sampai') : '';
  if (dari && sampai && !validateRecapFilter({ dari, sampai })) {
    out.dari = dari;
    out.sampai = sampai;
  }
  return out;
};
