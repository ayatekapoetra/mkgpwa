// Util murni Opname Solar (FUEL-ACC-001). Tanpa React supaya bisa dites dengan node --test.
import { formatNumber, parseDecimal } from '../master/utils';
import { formatDate, formatDateTime } from '../purchase-orders/utils';
import { validateActionReason } from '../accounting-status';

export { formatDate, formatDateTime, formatNumber };

export const OPNAME_STATUS = {
  MENUNGGU: { label: 'Menunggu persetujuan', color: 'warning' },
  DISETUJUI: { label: 'Disetujui', color: 'success' },
  DITOLAK: { label: 'Ditolak', color: 'error' },
  DIBATALKAN: { label: 'Dibatalkan', color: 'default' }
};
export const opnameStatus = (s) => OPNAME_STATUS[s] || { label: s || '-', color: 'default' };

const EVENT = { DIAJUKAN: 'Diajukan', DISETUJUI: 'Disetujui', DITOLAK: 'Ditolak', DIBATALKAN: 'Dibatalkan', BUKU_BERUBAH: 'Liter buku berubah, diperiksa ulang' };
export const opnameEvent = (aksi) => EVENT[aksi] || aksi || '-';

const num = (v) => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));
const round2 = (n) => Math.round(n * 100) / 100;

export const fmtL = (v) => (num(v) === null ? '\u2014' : `${formatNumber(num(v), 2, 2)} L`);
/** Selisih bertanda: + = fisik lebih banyak dari buku. */
export const fmtDiff = (v) => {
  const n = num(v);
  if (n === null) return '\u2014';
  return `${n > 0 ? '+' : n < 0 ? '\u2212' : ''}${formatNumber(Math.abs(n), 2, 2)} L`;
};

export const normalizeOpnameList = (payload) => {
  const r = payload?.rows || {};
  return { ready: r.siap !== false, rows: Array.isArray(r.rows) ? r.rows : [] };
};
export const normalizeCandidates = (payload) => (Array.isArray(payload?.rows?.tanks) ? payload.rows.tanks : []);

/** Isian awal: liter sonding hari itu bila ada; dicentang bila tangki belum punya opname. */
export const initialForm = (tanks) => Object.fromEntries(tanks.map((t) => [t.tank_id, { pilih: !t.opname, liter: t.liter_sonding === null || t.liter_sonding === undefined ? '' : String(t.liter_sonding).replace('.', ','), alasan: '' }]));

/** Satu baris formulir: selisih terhadap buku dan apakah alasan wajib (aturan sama dengan server). */
export const rowState = (tank, input) => {
  const raw = String(input?.liter ?? '').trim();
  const fisik = raw === '' ? NaN : parseDecimal(raw);
  if (!Number.isFinite(fisik)) return { fisik: null, selisih: null, needsReason: false, over: false };
  const selisih = round2(fisik - Number(tank.liter_buku));
  const sonding = num(tank.liter_sonding);
  const over = Math.abs(selisih) > Number(tank.toleransi_liter);
  return { fisik: round2(fisik), selisih, over, needsReason: over || sonding === null || round2(fisik - sonding) !== 0 };
};

export const validateOpnameForm = (tanks, form) => {
  const errors = {};
  const items = [];
  for (const t of tanks) {
    const f = form[t.tank_id];
    if (!f?.pilih || t.opname) continue;
    const s = rowState(t, f);
    const e = {};
    if (s.fisik === null) e.liter = 'Isi liter hasil ukur';
    else if (s.fisik < 0) e.liter = 'Minimal 0';
    else if (s.fisik > Number(t.kapasitas_liter) * 1.01) e.liter = 'Melebihi kapasitas tangki';
    if (s.needsReason) {
      const a = validateActionReason(f.alasan);
      if (a) e.alasan = a;
    }
    if (Object.keys(e).length) errors[t.tank_id] = e;
    items.push({ tank_id: t.tank_id, liter_fisik: s.fisik, alasan: String(f.alasan || '').trim() });
  }
  return { errors, items, empty: items.length === 0 };
};

/** Hari terakhir bulan lalu (WITA): hari opname yang dibutuhkan Tutup Bulan. */
export const lastMonthEnd = (now = new Date()) => {
  const wita = new Date(now.getTime() + 8 * 3600 * 1000);
  return new Date(Date.UTC(wita.getUTCFullYear(), wita.getUTCMonth(), 0)).toISOString().slice(0, 10);
};
/** Isian awal tanggal: tanggal 1–10 = akhir bulan lalu (untuk tutup bulan), selebihnya hari operasional kemarin. */
export const defaultOpnameDate = (now = new Date()) => {
  const wita = new Date(now.getTime() + 8 * 3600 * 1000);
  if (wita.getUTCDate() <= 10) return lastMonthEnd(now);
  return new Date(wita.getTime() - 24 * 3600 * 1000).toISOString().slice(0, 10);
};
export const monthOf = (day) => String(day || '').slice(0, 7);
