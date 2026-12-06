// Util murni Fuel Management › Laporan (PRD-FUEL-006 v2). Tanpa React supaya bisa dites dengan node --test.
// KONTRAK = respons BE asli (evidence/fuel-006/samples.json, BE 7c7a174; fixture test/fixtures/fuel-006-be-samples.json byte-identik):
// body { diagnostic, rows:{ report, judul, dibuat_wita, periode, filters, cards:[{key,label,type}], summary:{hari_ini,mtd,ytd,rentang},
//   tables:{<kunci>:{title, columns:[{key,label,type}], rows, total|null, (total_baris, terpotong)}}, catatan?, pengaturan? } }.
// Kartu dan tabel dibangun GENERIK dari metadata BE. Semua angka dari BE; FE tidak menghitung ulang (baris total = objek `total` BE, bukan jumlah baris tampil).
import { formatNumber } from '../master/utils';
import { formatDate, formatRp, todayWita } from '../purchase-orders/utils';
import { addDays, operationalDay } from '../soundings/utils';
import { reportBranchOptions } from '../branches/utils';

export { formatNumber, formatDate, formatRp, addDays, operationalDay, todayWita };

export const REPORTS_PATH = '/fuel-management/reports';
export const REPORTS_BASE = '/fuel-management/reports';
export const MAX_RANGE_DAYS = 366; // BE: di atas 366 hari -> 422
export const MINUS = '\u2212';
export const DASH = '\u2014';

const num = (v) => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};
const asList = (v) => (Array.isArray(v) ? v : []);
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

// ---------- format angka (id-ID), minus tipografis ----------
export const fmtNum = (v, maxFrac = 2) => {
  const n = num(v);
  if (n === null) return DASH;
  const t = formatNumber(Math.abs(n), maxFrac, 0);
  return n < 0 ? `${MINUS}${t}` : t;
};
export const fmtInt = (v) => fmtNum(v, 0);
export const fmtRp = (v) => (num(v) === null ? DASH : formatRp(num(v), 0));
export const fmtPct = (v) => (num(v) === null ? DASH : `${fmtNum(v, 2)}%`);
// 'YYYY-MM-DD' -> 'DD-MM-YYYY'; 'YYYY-MM' -> 'MM-YYYY'.
export const fmtDay = (v) => {
  if (!v) return DASH;
  const m = /^(\d{4})-(\d{2})$/.exec(String(v));
  return m ? `${m[2]}-${m[1]}` : formatDate(String(v));
};

// Format nilai menurut `type` metadata BE: text | num | int | rp | pct | date (tipe lain -> teks).
export const formatByType = (type, v) => {
  switch (type) {
    case 'num': return fmtNum(v);
    case 'int': return fmtInt(v);
    case 'rp': return fmtRp(v);
    case 'pct': return fmtPct(v);
    case 'date': return fmtDay(v);
    default: return v === null || v === undefined || v === '' ? DASH : String(v);
  }
};
export const isNumericType = (type) => ['num', 'int', 'rp', 'pct'].includes(type);

// ---------- warna ----------
export const TONE = { green: 'success.main', red: 'error.main', orange: 'warning.main', gray: 'text.secondary' };
const STATUS_TONE = { ok: TONE.green, terverifikasi: TONE.green, disetujui: TONE.green, selisih: TONE.red, ditolak: TONE.red, belum: TONE.gray, menunggu: TONE.orange };
// Warna hanya untuk kolom status (nilai teks dari BE); angka tidak diwarnai (kontrak tidak memberi makna warna).
export const cellTone = (column, value) => (column?.key === 'status' ? STATUS_TONE[String(value ?? '').toLowerCase()] : undefined);

// ---------- tab laporan ----------
// Kunci tab = kunci rute BE persis (/reports/:report). Kolom/kartu/judul tabel DIBACA dari respons; di sini hanya label tab + filter.
const KATEGORI = [['AB', 'Alat Berat (AB)'], ['DT', 'Dump Truck (DT)']];
export const REPORT_TABS = [
  {
    key: 'purchases',
    label: 'Pembelian',
    filters: [
      { key: 'pemasok_id', label: 'Supplier', source: 'suppliers' },
      { key: 'status', label: 'Status PO', source: 'static', defaultValue: 'DISETUJUI', noAll: true, options: [['DISETUJUI', 'Disetujui'], ['DRAFT', 'Draft'], ['MENUNGGU', 'Menunggu'], ['DITOLAK', 'Ditolak'], ['SEMUA', 'Semua']] },
      { key: 'jenis', label: 'Jenis', source: 'static', options: [['cash', 'Cash'], ['kredit', 'Kredit']] }
    ]
  },
  {
    key: 'receipts',
    label: 'Penerimaan',
    filters: [
      { key: 'pemasok_id', label: 'Supplier', source: 'suppliers' },
      { key: 'tank_id', label: 'Tangki', source: 'tanks' },
      { key: 'include_menunggu', label: 'Status', source: 'static', defaultValue: '0', noAll: true, options: [['0', 'Terverifikasi saja'], ['1', 'Sertakan menunggu verifikasi']] }
    ]
  },
  {
    key: 'dispensing',
    label: 'Solar Keluar',
    filters: [
      { key: 'tank_id', label: 'Tangki', source: 'tanks' },
      { key: 'pekerjaan', label: 'Pekerjaan', source: 'static', options: ['Mining', 'Operation', 'Barging', 'Eksplorasi', 'Rental'].map((x) => [x, x]) },
      { key: 'kategori', label: 'Kategori', source: 'static', options: KATEGORI },
      { key: 'mode', label: 'Kelompok', source: 'static', defaultValue: 'harian', noAll: true, options: [['harian', 'Harian'], ['bulanan', 'Bulanan']] }
    ]
  },
  {
    key: 'stock-mutation',
    label: 'Mutasi Stok',
    filters: [
      { key: 'tank_id', label: 'Tangki', source: 'tanks' },
      { key: 'mode', label: 'Tampilan', source: 'static', defaultValue: 'ringkas', noAll: true, options: [['ringkas', 'Ringkas'], ['harian', 'Harian']] }
    ]
  },
  { key: 'partners', label: 'Utang/Piutang Mitra', filters: [{ key: 'mitra_id', label: 'Mitra', source: 'partners' }] },
  { key: 'efficiency', label: 'Efisiensi Unit', filters: [{ key: 'kategori', label: 'Kategori', source: 'static', options: KATEGORI }] },
  {
    key: 'pit-usage',
    label: 'Pemakaian per Pit',
    filters: [{ key: 'material', label: 'Material', source: 'static', options: ['Saprolite', 'Limonite', 'OB', 'Lainnya', 'Tanpa ritase'].map((x) => [x, x]) }]
  },
  {
    key: 'soundings',
    label: 'Rekonsiliasi Sonding',
    defaultRange: 'sonding',
    filters: [
      { key: 'tank_id', label: 'Tangki', source: 'tanks' },
      { key: 'status', label: 'Status', source: 'static', options: [['OK', 'OK'], ['SELISIH', 'SELISIH'], ['BELUM', 'BELUM SONDING']] }
    ]
  }
].map((t) => ({ ...t, endpoint: t.key }));

export const REPORT_KEYS = REPORT_TABS.map((t) => t.key);
export const getReportTab = (key) => REPORT_TABS.find((t) => t.key === key) || REPORT_TABS[0];
// Tab tampil = irisan kunci dari BE (reports/access) dengan tab yang dikenal FE. allowed bukan array -> tidak ada tab (fail-closed).
export const visibleReportTabs = (allowed) => REPORT_TABS.filter((t) => Array.isArray(allowed) && allowed.includes(t.key));
export const resolveReportTab = (value, allowed = REPORT_KEYS) => {
  const tabs = visibleReportTabs(allowed);
  if (!tabs.length) return '';
  return tabs.some((t) => t.key === value) ? value : tabs[0].key;
};

// ---------- pesan error dari body yang di-reject interceptor ----------
// Interceptor me-reject `error.response.data` (TANPA status): 401 { message }, 403/422/5xx { diagnostic:{error,message,errors}, rows:null }.
// Juga membaca bentuk {response:{data}} dan err.diagnostic (hasil parse blob).
export const reportErrorMessage = (err, fallback = 'Gagal memuat laporan') => {
  const data = err?.response?.data;
  const body = isObj(data) && !(typeof Blob !== 'undefined' && data instanceof Blob) ? data : err;
  const msg = body?.diagnostic?.message || err?.diagnostic?.message || body?.message || err?.message;
  const detail = body?.diagnostic?.errors || err?.diagnostic?.errors;
  const first = isObj(detail) ? Object.values(detail).find((v) => typeof v === 'string') : '';
  if (!msg) return fallback;
  return first && first !== msg ? `${msg} (${first})` : String(msg);
};

// ---------- akses (GET /reports/access) — fail-closed ----------
// Hanya rows.can_read === true dengan >=1 kunci laporan dikenal yang membuka halaman. Error/403/bentuk aneh/kosong = ditolak.
export const resolveReportAccess = ({ data, error, loading } = {}) => {
  if (loading) return { status: 'loading', reports: [], message: '' };
  if (error) return { status: 'denied', reports: [], message: reportErrorMessage(error, 'Tidak dapat memeriksa akses Laporan') };
  const rows = data?.rows;
  if (data?.diagnostic?.error || !isObj(rows) || rows.can_read !== true) return { status: 'denied', reports: [], message: data?.diagnostic?.message || 'Tidak memiliki akses membaca Laporan Fuel' };
  const reports = asList(rows.reports).filter((k) => REPORT_KEYS.includes(k));
  if (!reports.length) return { status: 'denied', reports: [], message: 'Tidak ada laporan yang boleh dibuka' };
  return { status: 'ok', reports, message: '', branches: reportBranchOptions(rows) };
};

// ---------- rentang & filter ----------
const monthStart = (date) => `${String(date).slice(0, 7)}-01`;
// Default: 1 bulan berjalan s/d hari operasional berjalan (tab Sonding: s/d kemarin = hari terakhir yang sudah ditutup).
export const defaultReportRange = (tabKey, now = new Date()) => {
  const today = operationalDay(now);
  const sampai = getReportTab(tabKey).defaultRange === 'sonding' ? addDays(today, -1) : today;
  return { dari: monthStart(sampai), sampai };
};
export const defaultFilters = (tabKey, now = new Date()) => {
  const f = { ...defaultReportRange(tabKey, now), branch_id: '' }; // FUEL-008: filter Cabang ('' = Semua cabang yang diizinkan)
  getReportTab(tabKey).filters.forEach((x) => {
    f[x.key] = x.defaultValue !== undefined ? x.defaultValue : '';
  });
  return f;
};

const dayNumber = (s) => {
  const [y, m, d] = String(s).split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86400000);
};
export const validateReportFilter = (f) => {
  const re = /^\d{4}-\d{2}-\d{2}$/;
  if (!re.test(f?.dari || '') || !re.test(f?.sampai || '')) return 'Isi tanggal dari dan sampai.';
  if (f.dari > f.sampai) return 'Tanggal dari tidak boleh melewati tanggal sampai.';
  if (dayNumber(f.sampai) - dayNumber(f.dari) + 1 > MAX_RANGE_DAYS) return `Rentang maksimum ${MAX_RANGE_DAYS} hari.`;
  return '';
};
// Query ke BE: buang filter kosong (Semua = tidak dikirim). include_menunggu '0' juga tidak dikirim (default BE).
export const buildReportParams = (f) =>
  Object.fromEntries(Object.entries(f || {}).filter(([k, v]) => v !== '' && v !== null && v !== undefined && !(k === 'include_menunggu' && v === '0')));

// Nama file unduhan: dari header Content-Disposition BE; cadangan memakai pola BE `laporan-fuel-<laporan>-<dari>_<sampai>.<ext>`.
export const filenameFromDisposition = (header) => {
  const h = String(header || '');
  const star = /filename\*\s*=\s*(?:UTF-8'')?([^;]+)/i.exec(h);
  if (star) {
    try {
      return decodeURIComponent(star[1].trim().replace(/^"|"$/g, '')).replace(/[\\/]/g, '_');
    } catch {
      /* lanjut ke filename biasa */
    }
  }
  const m = /filename\s*=\s*"([^"]+)"|filename\s*=\s*([^;]+)/i.exec(h);
  return (m ? (m[1] || m[2] || '').trim() : '').replace(/[\\/]/g, '_');
};
export const reportFilename = (endpoint, f, format) => `laporan-fuel-${endpoint}-${f.dari}_${f.sampai}.${format === 'pdf' ? 'pdf' : 'xlsx'}`;

// ---------- normalisasi respons ----------
// raw = body dari SWR. expected = kunci laporan yang diminta (respons laporan lain / usang ditolak).
export const normalizeTable = (key, t) => {
  const rows = asList(t?.rows);
  const columns = asList(t?.columns).filter((c) => c && c.key);
  const out = { key, title: t?.title || key, columns, rows, total: isObj(t?.total) ? t.total : null, truncated: null };
  if (t?.terpotong === true) out.truncated = { shown: rows.length, total: num(t.total_baris) };
  return out;
};

export const normalizeReport = (raw, expected) => {
  if (!isObj(raw)) return { ok: false, message: '' };
  if (raw.diagnostic?.error) return { ok: false, message: raw.diagnostic.message || 'Gagal memuat laporan' };
  const r = raw.rows;
  if (!isObj(r) || !isObj(r.tables)) return { ok: false, message: 'Respons laporan tidak dikenali' };
  if (expected && r.report !== expected) return { ok: false, message: 'Respons laporan tidak sesuai tab (data usang diabaikan)' };
  return {
    ok: true,
    report: r.report,
    judul: r.judul || '',
    dibuat: r.dibuat_wita || '',
    periode: r.periode || {},
    filters: r.filters || {},
    cards: asList(r.cards).filter((c) => c && c.key),
    summary: isObj(r.summary) ? r.summary : {},
    tables: Object.entries(r.tables).map(([key, t]) => normalizeTable(key, t)),
    catatan: asList(r.catatan).map(String),
    pengaturan: isObj(r.pengaturan) ? r.pengaturan : null
  };
};

export const WINDOWS = [
  ['hari_ini', 'Hari ini'],
  ['mtd', 'MTD'],
  ['ytd', 'YTD'],
  ['rentang', 'Rentang dipilih']
];
const rangeText = (w) => (w?.dari ? (w.dari === w.sampai ? fmtDay(w.dari) : `${fmtDay(w.dari)} s/d ${fmtDay(w.sampai)}`) : '');
// Kartu: satu kartu per metrik BE (cards[]); isinya nilai 4 jendela dari summary (hari_ini/mtd/ytd/rentang). Nilai kosong = —.
export const buildCards = (report) =>
  asList(report?.cards).map((c) => ({
    key: c.key,
    label: c.label || c.key,
    values: WINDOWS.map(([wk, wl]) => {
      const w = report.summary?.[wk] || {};
      return { key: wk, label: wl, range: rangeText(w), value: formatByType(c.type, w[c.key]) };
    })
  }));

export const formatCell = (c, row) => formatByType(c.type, row?.[c.key]);
// Sel baris total: nilai dari objek `total` BE; kolom pertama berlabel "Total" bila BE tidak mengirim nilainya.
export const formatTotalCell = (c, total, index) => {
  if (!total) return '';
  const v = total[c.key];
  if (v === undefined || v === null) return index === 0 ? 'Total' : '';
  return c.type === 'text' || c.type === 'date' ? String(v) : formatByType(c.type, v);
};
export const isNumericCol = (c) => isNumericType(c?.type);

// Catatan terpotong (Rincian Solar Keluar maks 2000 baris di layar; Excel/PDF lengkap).
export const truncationNote = (table) =>
  table?.truncated
    ? `Layar hanya menampilkan ${fmtInt(table.truncated.shown)}${table.truncated.total !== null ? ` dari ${fmtInt(table.truncated.total)}` : ''} baris. Baris total mencakup semua baris. Unduh Excel/PDF untuk daftar lengkap.`
    : '';

export const reportYear = (f) => String(f?.sampai || '').slice(0, 4) || String(todayWita()).slice(0, 4);

// ---------- tautan dari baris laporan ke halaman sumber (PRD-FUEL-006 v2 butir 3,4,8) ----------
// Hanya dibentuk bila ID dari BE ada (bilangan bulat > 0); kalau tidak, sel tetap teks biasa. Tidak ada tebakan ID.
const FUEL = '/fuel-management';
const okId = (v) => (v !== null && v !== undefined && v !== '' && Number.isInteger(Number(v)) && Number(v) > 0 ? String(Number(v)) : '');
const qs = (o) => new URLSearchParams(Object.entries(o).filter(([, v]) => v !== '')).toString();
const isDay = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v || '');
const rangeQuery = (f) => ({ dari: isDay(f?.dari) ? f.dari : '', sampai: isDay(f?.sampai) ? f.sampai : '' });

// reportKey = kunci laporan (tab), tableKey = kunci tabel BE, colKey = kolom, filters = filter yang sedang diterapkan.
export const reportLink = (reportKey, tableKey, colKey, row, filters) => {
  if (!isObj(row)) return null;
  const detail = (base, id) => (okId(id) ? `${FUEL}/${base}/${okId(id)}` : null);
  switch (`${reportKey}/${tableKey}/${colKey}`) {
    case 'purchases/daftar_po/nomor':
    case 'receipts/daftar/po_nomor':
      return detail('purchase-orders', row.po_id);
    case 'receipts/daftar/nomor':
      return detail('receipts', row.receipt_id);
    case 'dispensing/rincian/nomor':
      return detail('dispensing', row.id);
    case 'partners/rincian/mitra':
      return detail('transfers', row.transfer_id);
    case 'stock-mutation/per_tangki/tangki':
    case 'stock-mutation/harian/tangki':
      return okId(row.tank_id) ? `${FUEL}/stock?${qs({ tank_id: okId(row.tank_id), ...rangeQuery(filters) })}` : null;
    case 'soundings/per_tangki/tangki':
    case 'soundings/rincian_harian/tangki':
      return okId(row.tank_id) ? `${FUEL}/soundings?${qs({ tab: 'rekap', tank_id: okId(row.tank_id), ...rangeQuery(filters) })}` : null;
    default:
      return null;
  }
};
