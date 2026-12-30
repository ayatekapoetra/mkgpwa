// Util murni Opname Solar (FUEL-ACC-001). Tanpa React supaya bisa dites dengan node --test.
import { formatNumber } from '../master/utils';
import { formatDate, formatDateTime } from '../purchase-orders/utils';

export { formatDate, formatDateTime, formatNumber };

export const OPNAME_STATUS = {
  MENUNGGU: { label: 'Menunggu persetujuan', color: 'warning' },
  DISETUJUI: { label: 'Disetujui', color: 'success' },
  DITOLAK: { label: 'Ditolak', color: 'error' },
  DIBATALKAN: { label: 'Dibatalkan', color: 'default' }
};
export const opnameStatus = (s) => OPNAME_STATUS[s] || { label: s || '-', color: 'default' };

const EVENT = { DIAJUKAN: 'Diajukan', DISETUJUI: 'Disetujui', DITOLAK: 'Ditolak', DIBATALKAN: 'Dibatalkan', NILAI_BERUBAH: 'Stock atau nilai sonding berubah, diperiksa ulang' };
export const opnameEvent = (aksi) => EVENT[aksi] || aksi || '-';

const num = (v) => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));
const round2 = (n) => Math.round(n * 100) / 100;

export const fmtL = (v) => (num(v) === null ? '\u2014' : `${formatNumber(num(v), 2, 2)} L`);
/** Angka untuk kolom yang judulnya sudah memuat satuan (L). */
export const fmtNum = (v) => (num(v) === null ? '\u2014' : formatNumber(num(v), 2, 2));
/** Selisih bertanda: + = sonding lebih banyak dari stock. */
export const fmtDiffNum = (v) => {
  const n = num(v);
  if (n === null) return '\u2014';
  return `${n > 0 ? '+' : n < 0 ? '\u2212' : ''}${formatNumber(Math.abs(n), 2, 2)}`;
};
export const fmtDiff = (v) => (num(v) === null ? '\u2014' : `${fmtDiffNum(v)} L`);

export const normalizeOpnameList = (payload) => {
  const r = payload?.rows || {};
  return { ready: r.siap !== false, rows: Array.isArray(r.rows) ? r.rows : [] };
};
export const normalizeCandidates = (payload) => (Array.isArray(payload?.rows?.tanks) ? payload.rows.tanks : []);

const sondingOf = (tank) => num(tank?.liter_sonding);
/** Bisa diajukan: sudah disonding dan belum punya opname aktif. */
export const canSubmit = (tank) => !tank.opname && sondingOf(tank) !== null;
/** Tangki yang siap langsung tercentang, sehingga pengguna tinggal menekan Ajukan. */
export const initialPick = (tanks) => Object.fromEntries(tanks.map((t) => [t.tank_id, canSubmit(t)]));

export const isOver = (selisih, toleransi) => num(selisih) !== null && num(toleransi) !== null && Math.abs(num(selisih)) > num(toleransi);
/** Selisih = nilai sonding − stock sistem; keduanya dari server, tidak ada isian. */
export const rowState = (tank) => {
  const sonding = sondingOf(tank);
  const selisih = sonding === null ? null : round2(sonding - Number(tank.liter_buku));
  return { selisih, over: isOver(selisih, tank.toleransi_liter) };
};

/** Tangki tercentang yang siap; liter_sonding = nilai yang dilihat pengguna, dicocokkan server dengan tabel sonding. */
export const opnameItems = (tanks, pick) => tanks.filter((t) => pick[t.tank_id] && canSubmit(t)).map((t) => ({ tank_id: t.tank_id, liter_sonding: sondingOf(t) }));
export const withoutSounding = (tanks) => tanks.filter((t) => !t.opname && sondingOf(t) === null);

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
