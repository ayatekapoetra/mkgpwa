// Util murni Purchase Order Solar (PRD-FUEL-002). Tanpa React supaya bisa dites dengan node --test.
import { formatNumber, parseDecimal } from '../master/utils';

export { formatNumber, parseDecimal };

export const PO_LIST_PATH = '/fuel-management/purchase-orders';
export const PO_TIMEZONE = 'Asia/Makassar'; // WITA (UTC+8)

// ---------- angka & tanggal (id-ID, DD-MM-YYYY, WITA) ----------
export const formatRp = (value, maxFraction = 0) => {
  const s = formatNumber(value, maxFraction, 0);
  return s === '-' ? s : `Rp ${s}`;
};

// Harga/liter selalu 2 desimal (22.000,00) seperti mockup.
export const formatMoney2 = (value) => formatNumber(value, 2, 2);

const pad = (n) => String(n).padStart(2, '0');

// 'YYYY-MM-DD' (atau ISO) -> 'DD-MM-YYYY'. Tanpa konversi zona waktu untuk nilai tanggal murni.
export const formatDate = (value) => {
  if (!value) return '-';
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value));
  if (m && !/[T ]\d{2}:\d{2}/.test(String(value))) return `${m[3]}-${m[2]}-${m[1]}`;
  return formatDateTime(value, false);
};

// Waktu (timestamp) -> 'DD-MM-YYYY HH.mm' dalam WITA. Nilai tanpa zona dianggap sudah WITA (waktu server).
export const formatDateTime = (value, withTime = true) => {
  if (!value) return '-';
  const raw = String(value);
  const hasZone = /([zZ]|[+-]\d{2}:?\d{2})$/.test(raw);
  let d;
  if (value instanceof Date) d = value;
  else if (hasZone) d = new Date(raw);
  else {
    const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/.exec(raw);
    if (!m) return '-';
    return withTime && m[4] ? `${m[3]}-${m[2]}-${m[1]} ${m[4]}.${m[5]}` : `${m[3]}-${m[2]}-${m[1]}`;
  }
  if (Number.isNaN(d.getTime())) return '-';
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', { timeZone: PO_TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(d)
      .map((p) => [p.type, p.value])
  );
  const date = `${parts.day}-${parts.month}-${parts.year}`;
  return withTime ? `${date} ${parts.hour}.${parts.minute}` : date;
};

// Tanggal hari ini (WITA) 'YYYY-MM-DD'.
export const todayWita = (now = new Date()) => {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: PO_TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
};

export const currentMonthWita = (now = new Date()) => todayWita(now).slice(0, 7);

export const monthOptions = (count = 12, now = new Date()) => {
  const [y, m] = currentMonthWita(now).split('-').map(Number);
  const names = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const out = [];
  for (let i = 0; i < count; i += 1) {
    const idx = y * 12 + (m - 1) - i;
    const yy = Math.floor(idx / 12);
    const mm = (idx % 12) + 1;
    out.push({ value: `${yy}-${pad(mm)}`, label: `${names[mm - 1]} ${yy}` });
  }
  return out;
};

export const periodLabel = (p) => (p && (p.tgl_mulai || p.tgl_akhir) ? `${formatDate(p.tgl_mulai)} s/d ${formatDate(p.tgl_akhir)}` : '-');

// Periode harga milik PO (BE: periode_mulai/periode_akhir; fallback snapshot_periode lama).
export const poPeriod = (po) => {
  if (!po) return null;
  const mulai = po.periode_mulai || po.snapshot_periode?.tgl_mulai || null;
  const akhir = po.periode_akhir || po.snapshot_periode?.tgl_akhir || null;
  if (!mulai && !akhir) return null;
  return { id: po.price_period_id ?? po.snapshot_periode?.id ?? null, tgl_mulai: mulai, tgl_akhir: akhir };
};
export const poPeriodLabel = (po) => periodLabel(poPeriod(po));

// ---------- status -> chip ----------
export const PO_STATUS = {
  DRAFT: { label: 'Draft', color: 'default' },
  MENUNGGU: { label: 'Menunggu persetujuan', color: 'warning' },
  DISETUJUI: { label: 'Disetujui', color: 'success' },
  DITOLAK: { label: 'Ditolak', color: 'error' }
};

export const STATUS_FILTER_OPTIONS = [
  { value: '', label: 'Status: Semua' },
  { value: 'DRAFT', label: 'Draft' },
  { value: 'MENUNGGU', label: 'Menunggu persetujuan' },
  { value: 'DISETUJUI', label: 'Disetujui' },
  { value: 'DITOLAK', label: 'Ditolak' }
];

// Chip di daftar: "Revisi 1 · menunggu" bila revisi menunggu; detail memakai label panjang.
export const statusChip = (status, revisiKe = 0, { long = false } = {}) => {
  const key = String(status || '').toUpperCase();
  const base = PO_STATUS[key] || { label: status || '-', color: 'default' };
  const rev = Number(revisiKe) || 0;
  if (key === 'MENUNGGU' && rev > 0) return { label: long ? `Revisi ${rev} · Menunggu persetujuan` : `Revisi ${rev} · menunggu`, color: 'warning' };
  if (key === 'DISETUJUI' && rev > 0 && long) return { label: `Disetujui · Rev. ${rev}`, color: 'success' };
  return base;
};

// ---------- status -> tombol (izin dari server: permissions) ----------
// Tombol hanya UX; server tetap memeriksa izin. Menyembunyikan tombol bukan kontrol otorisasi.
export const detailActions = (permissions, po) => {
  const p = permissions || {};
  const status = String(po?.status || '').toUpperCase();
  const approvedRev = po?.approved_rev;
  const hasApproved = approvedRev !== null && approvedRev !== undefined && approvedRev !== '';
  return {
    edit: !!p.can_edit,
    revise: !!p.can_revise,
    submit: !!p.can_submit,
    approve: !!p.can_approve,
    reject: !!p.can_reject,
    pdf: !!p.can_pdf,
    pdfLabel: hasApproved ? `Unduh PDF (Rev. ${Number(approvedRev) || 0})` : 'Unduh PDF',
    editLabel: status === 'DISETUJUI' ? 'Revisi' : 'Edit',
    reason: p.reason_if_disabled || ''
  };
};

export const listRowActions = (row) => ({ view: true, pdf: !!row?.can_pdf });

// ---------- form ----------
export const EMPTY_PO_FORM = (today = todayWita()) => ({
  tanggal_po: today,
  pemasok: null,
  nama_barang: 'Solar Industri',
  qty_liter: '',
  tanggal_kirim: today,
  address: null,
  price_period_id: null,
  harga_dasar: '',
  oat: '',
  catatan: '',
  alasan_revisi: ''
});

export const poFromRow = (po, suppliers = [], addresses = []) => {
  const pid = po?.pemasok_id;
  const aid = po?.address_id;
  return {
    tanggal_po: String(po?.tanggal_po || '').slice(0, 10),
    pemasok: suppliers.find((s) => String(s.pemasok_id ?? s.id) === String(pid)) || (pid ? { pemasok_id: pid, nama: po?.pemasok_nama || `Pemasok ${pid}`, tempo_hari: po?.top_hari } : null),
    nama_barang: po?.nama_barang || 'Solar Industri',
    qty_liter: po?.qty_liter === null || po?.qty_liter === undefined ? '' : String(po.qty_liter).replace('.', ','),
    tanggal_kirim: String(po?.tanggal_kirim || '').slice(0, 10),
    address: addresses.find((a) => String(a.id) === String(aid)) || (aid ? { id: aid, nama_lokasi: po?.alamat_kirim || po?.alamat_snapshot || `Alamat ${aid}` } : null),
    price_period_id: po?.price_period_id ?? null,
    harga_dasar: po?.harga_dasar === null || po?.harga_dasar === undefined ? '' : String(po.harga_dasar).replace('.', ','),
    oat: po?.oat === null || po?.oat === undefined ? '' : String(po.oat).replace('.', ','),
    catatan: po?.catatan || '',
    alasan_revisi: ''
  };
};

export const validatePoForm = (v, { revise = false } = {}) => {
  const e = {};
  if (!v.tanggal_po) e.tanggal_po = 'Tanggal PO wajib diisi';
  if (!v.pemasok) e.pemasok = 'Pilih supplier BBM';
  if (!String(v.nama_barang || '').trim()) e.nama_barang = 'Nama barang wajib diisi';
  const qty = parseDecimal(v.qty_liter);
  if (Number.isNaN(qty) || qty <= 0) e.qty_liter = 'Qty harus lebih dari 0';
  if (!v.tanggal_kirim) e.tanggal_kirim = 'Tanggal kirim wajib diisi';
  else if (v.tanggal_po && v.tanggal_kirim < v.tanggal_po) e.tanggal_kirim = 'Tanggal kirim tidak boleh sebelum tanggal PO';
  if (!v.address) e.address = 'Pilih alamat kirim';
  const hd = parseDecimal(v.harga_dasar);
  if (Number.isNaN(hd) || hd <= 0) e.harga_dasar = 'Harga dasar harus lebih dari 0';
  if (String(v.oat ?? '').trim() !== '') {
    const oat = parseDecimal(v.oat);
    if (Number.isNaN(oat) || oat < 0) e.oat = 'OAT tidak boleh negatif';
  }
  if (revise && !String(v.alasan_revisi || '').trim()) e.alasan_revisi = 'Alasan revisi wajib diisi';
  return e;
};

export const toPoPayload = (v, { revise = false } = {}) => {
  const oat = String(v.oat ?? '').trim() === '' ? 0 : parseDecimal(v.oat);
  const payload = {
    tanggal_po: v.tanggal_po,
    pemasok_id: v.pemasok?.pemasok_id ?? v.pemasok?.id,
    nama_barang: String(v.nama_barang || '').trim(),
    qty_liter: parseDecimal(v.qty_liter),
    tanggal_kirim: v.tanggal_kirim,
    address_id: v.address?.id,
    price_period_id: v.price_period_id || null,
    harga_dasar: parseDecimal(v.harga_dasar),
    oat,
    catatan: String(v.catatan || '').trim()
  };
  if (revise) payload.alasan = String(v.alasan_revisi || '').trim();
  return payload;
};

// Tanda "diubah dari harga periode": nilai form berbeda dari periode aktif.
export const priceOverridden = (v, period) => {
  if (!period || period.harga_dasar == null) return { harga_dasar: false, oat: false };
  const hd = parseDecimal(v.harga_dasar);
  const oat = String(v.oat ?? '').trim() === '' ? 0 : parseDecimal(v.oat);
  const same = (a, b) => Math.abs(Number(a) - Number(b)) < 0.00005;
  return {
    harga_dasar: !Number.isNaN(hd) && !same(hd, period.harga_dasar),
    oat: !Number.isNaN(oat) && !same(oat, period.oat ?? 0)
  };
};

// Nilai harga periode -> string input id-ID (koma desimal, tanpa ribuan).
export const numToInput = (n) => (n === null || n === undefined || n === '' || Number.isNaN(Number(n)) ? '' : String(Number(n)).replace('.', ','));

// ---------- rincian harga per liter (price-preview) ----------
export const RINCIAN_ROWS = [
  { key: 'harga_dasar', label: 'Harga dasar' },
  { key: 'ppn', label: 'PPN', pct: 'ppn_pct' },
  { key: 'pbbkb', label: 'PBBKB', pct: 'pbbkb_pct' },
  { key: 'pph22', label: 'PPh 22', pct: 'pph22_pct' },
  { key: 'oat', label: 'OAT' },
  { key: 'ppn_jasa', label: 'PPN jasa angkut', pct: 'ppn_jasa_pct' },
  { key: 'pph23', label: 'PPh 23 (mengurangi)', pct: 'pph23_pct' },
  { key: 'iuran_migas', label: 'Iuran migas', pct: 'iuran_migas_pct' },
  { key: 'rounding', label: 'Rounding' }
];

export const rincianRows = (komponen, profile) =>
  RINCIAN_ROWS.map((r) => {
    const pct = r.pct && profile ? Number(profile[r.pct]) : NaN;
    const label = Number.isFinite(pct) && pct > 0 ? `${r.label} ${formatNumber(pct, 4)}%` : r.label;
    const raw = komponen?.[r.key];
    return { key: r.key, label, value: raw === null || raw === undefined ? null : Number(raw) };
  });

// ---------- perbandingan revisi (nilai lama = versi disetujui) ----------
export const COMPARE_FIELDS = [
  { key: 'qty_liter', label: 'Qty', fmt: (v) => `${formatNumber(v, 2)} L` },
  { key: 'tanggal_kirim', label: 'Tanggal kirim', fmt: formatDate },
  { key: 'harga_dasar', label: 'Harga dasar', fmt: formatMoney2 },
  { key: 'oat', label: 'OAT', fmt: formatMoney2 },
  { key: 'total_per_liter', label: 'Harga satuan / L', fmt: formatMoney2 },
  { key: 'total', label: 'Total', fmt: (v) => formatRp(v, 0) }
];

const same = (a, b) => {
  if (a === b) return true;
  const na = Number(a);
  const nb = Number(b);
  if (a !== null && b !== null && a !== '' && b !== '' && Number.isFinite(na) && Number.isFinite(nb)) return Math.abs(na - nb) < 0.00005;
  return String(a ?? '') === String(b ?? '');
};

// Kembalikan { key: { label, old, current } } hanya untuk kolom yang berubah.
export const compareVersions = (current, approvedSnapshot) => {
  const out = {};
  if (!current || !approvedSnapshot) return out;
  COMPARE_FIELDS.forEach((f) => {
    const oldV = approvedSnapshot[f.key];
    if (oldV === undefined) return;
    if (!same(current[f.key], oldV)) out[f.key] = { label: f.label, old: f.fmt(oldV), current: f.fmt(current[f.key]) };
  });
  return out;
};

// ---------- riwayat ----------
export const EVENT_META = {
  DIBUAT: { label: 'Draft dibuat', color: 'grey' },
  DIAJUKAN: { label: 'Diajukan untuk persetujuan', color: 'info' },
  DISETUJUI: { label: 'Disetujui', color: 'success' },
  DITOLAK: { label: 'Ditolak', color: 'error' },
  REVISI_DIAJUKAN: { label: 'Revisi diajukan', color: 'warning' },
  PDF_DIUNDUH: { label: 'PDF diunduh', color: 'grey' }
};

export const eventMeta = (aksi) => EVENT_META[String(aksi || '').toUpperCase()] || { label: aksi || '-', color: 'grey' };

// Terbaru di atas.
export const sortEvents = (events = []) => [...events].sort((a, b) => String(b.waktu || '').localeCompare(String(a.waktu || '')));

// ---------- Harga Periode & Alamat Kirim (tab Master) ----------
export const validatePricePeriod = (v) => {
  const e = {};
  if (!v.pemasok) e.pemasok = 'Pilih supplier BBM';
  if (!v.tgl_mulai) e.tgl_mulai = 'Tanggal mulai wajib diisi';
  if (!v.tgl_akhir) e.tgl_akhir = 'Tanggal akhir wajib diisi';
  else if (v.tgl_mulai && v.tgl_akhir < v.tgl_mulai) e.tgl_akhir = 'Tanggal akhir tidak boleh sebelum tanggal mulai';
  const hd = parseDecimal(v.harga_dasar);
  if (Number.isNaN(hd) || hd <= 0) e.harga_dasar = 'Harga dasar harus lebih dari 0';
  if (String(v.oat ?? '').trim() !== '') {
    const oat = parseDecimal(v.oat);
    if (Number.isNaN(oat) || oat < 0) e.oat = 'OAT tidak boleh negatif';
  }
  return e;
};

export const pricePeriodToPayload = (v) => ({
  pemasok_id: v.pemasok?.pemasok_id ?? v.pemasok?.id,
  tgl_mulai: v.tgl_mulai,
  tgl_akhir: v.tgl_akhir,
  harga_dasar: parseDecimal(v.harga_dasar),
  oat: String(v.oat ?? '').trim() === '' ? 0 : parseDecimal(v.oat),
  catatan: String(v.catatan || '').trim()
});

export const validateAddress = (v) => {
  const e = {};
  if (!String(v.nama_lokasi || '').trim()) e.nama_lokasi = 'Nama lokasi wajib diisi';
  if (!String(v.alamat || '').trim()) e.alamat = 'Alamat wajib diisi';
  return e;
};

export const addressToPayload = (v) => ({
  nama_lokasi: String(v.nama_lokasi || '').trim(),
  alamat: String(v.alamat || '').trim(),
  kabupaten: String(v.kabupaten || '').trim(),
  cabang_id: v.cabang?.id ?? null,
  nama_pic: String(v.nama_pic || '').trim(),
  phone_pic: String(v.phone_pic || '').trim()
});

// Status periode: BE memberi `berlaku`; Berlaku = hijau, Lewat = abu-abu, Belum mulai = info.
export const periodStatus = (row, today = todayWita()) => {
  if (row?.berlaku === true || row?.berlaku === 1) return { label: 'Berlaku', color: 'success' };
  if (row?.tgl_mulai && String(row.tgl_mulai).slice(0, 10) > today) return { label: 'Akan datang', color: 'info' };
  return { label: 'Lewat', color: 'default' };
};

// Nama alamat satu baris untuk dropdown.
export const addressLabel = (a) => (a ? a.nama_lokasi || a.alamat || '' : '');
