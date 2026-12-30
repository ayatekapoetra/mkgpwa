// Util murni Tutup Bulan Solar (FUEL-ACC-001). Tanpa React supaya bisa dites dengan node --test.
import { formatNumber } from '../master/utils';
import { formatDateTime } from '../purchase-orders/utils';

export { formatDateTime };

const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
export const monthLabel = (p) => {
  const m = /^(\d{4})-(\d{2})$/.exec(p || '');
  return m ? `${MONTHS[Number(m[2]) - 1]} ${m[1]}` : p || '-';
};

const STATUS = {
  BELUM: { label: 'Belum ditutup', color: 'default' },
  DIBUKA: { label: 'Dibuka lagi', color: 'warning' },
  DITUTUP: { label: 'Ditutup', color: 'success' }
};
export const periodStatus = (row) => (row?.berjalan ? { label: 'Bulan berjalan', color: 'info' } : STATUS[row?.status] || { label: row?.status || '-', color: 'default' });

export const normalizePeriodList = (payload) => {
  const r = payload?.rows || {};
  return { ready: r.siap !== false, start: r.mulai_akunting || null, rows: Array.isArray(r.rows) ? r.rows : [] };
};

const n = (v) => Number(v || 0);
export const fmtL = (v) => formatNumber(n(v), 2, 2);

/** Baris ringkasan liter bulan itu; baris nol selain stok awal/akhir disembunyikan. */
export const totalLines = (t) => {
  if (!t) return [];
  const all = [
    { key: 'opening', label: 'Stok awal bulan', value: n(t.opening), always: true },
    { key: 'receipts', label: 'Penerimaan', value: n(t.receipts) },
    { key: 'transfer', label: 'Transfer antar cabang', value: Math.round((n(t.transfer_in) - n(t.transfer_out)) * 100) / 100 },
    { key: 'borrow_in', label: 'Pinjam dari mitra', value: n(t.borrow_in) },
    { key: 'issue', label: 'Solar keluar', value: -n(t.issue) },
    { key: 'lend_out', label: 'Dipinjamkan ke mitra', value: -n(t.lend_out) },
    { key: 'opname', label: 'Selisih opname dan saldo awal tangki', value: n(t.opname) },
    { key: 'closing', label: 'Stok akhir bulan', value: n(t.closing), always: true, strong: true }
  ];
  return all.filter((x) => x.always || x.value !== 0);
};

/** Pemeriksaan: yang menghalangi dulu, lalu peringatan, lalu yang lolos. */
export const sortChecks = (checks = []) => {
  const rank = (c) => (c.ok ? 2 : c.wajib ? 0 : 1);
  return [...checks].sort((a, b) => rank(a) - rank(b));
};
export const checkTone = (c) => (c.ok ? { severity: 'success', label: 'Lolos' } : c.wajib ? { severity: 'error', label: 'Harus diperbaiki' } : { severity: 'warning', label: 'Peringatan' });

const EVENT = { DITUTUP: 'Bulan ditutup', DIBUKA: 'Bulan dibuka lagi' };
export const periodEvent = (aksi) => EVENT[aksi] || aksi || '-';

const CHECK_LINK = {
  SALDO_AWAL: '/fuel-management/stock',
  PENERIMAAN: '/fuel-management/receipts',
  JURNAL_PENERIMAAN: '/fuel-management/receipts',
  OPNAME: '/fuel-management/opnames',
  OPNAME_AWAL: '/fuel-management/opnames',
  SOLAR_KELUAR: '/fuel-management/dispensing',
  KARTU_STOK: '/fuel-management/stock',
  ENTITAS: '/fuel-management/master',
  SONDING: '/fuel-management/soundings?view=rekap'
};
export const checkLink = (c) => (c.ok ? '' : CHECK_LINK[c.kode] || '');
