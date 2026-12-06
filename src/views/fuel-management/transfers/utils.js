// Util murni Transfer Solar (PRD-FUEL-005 R4, R9). Tanpa React supaya bisa dites dengan node --test.
import { formatNumber, parseDecimal } from '../master/utils';
import { formatDate, todayWita } from '../purchase-orders/utils';
import { nowTimeWita } from '../dispensing/utils';

export { formatNumber, parseDecimal, formatDate, todayWita, nowTimeWita };

export const TRANSFER_LIST_PATH = '/fuel-management/transfers';

export const TRANSFER_TYPES = [
  { value: 'ANTAR_TANGKI', label: 'Antar tangki', short: 'Antar tangki', needFrom: true, needTo: true, needPartner: false, status: null },
  { value: 'PINJAM_KE', label: 'Supply ke mitra', short: 'Supply ke', needFrom: true, needTo: false, needPartner: true, status: 'PIUTANG' },
  { value: 'PINJAM_DARI', label: 'Terima dari mitra', short: 'Terima dari', needFrom: false, needTo: true, needPartner: true, status: 'UTANG' }
];
export const transferType = (jenis) => TRANSFER_TYPES.find((t) => t.value === String(jenis || '').toUpperCase()) || null;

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

// Efek ke kartu stok per jenis (R4/AC-04): antar tangki = 2 baris (± ), supply/terima mitra = 1 baris.
// Kembalian: [{ tankKey: 'from'|'to', sign: -1|1 }].
export const transferEffects = (jenis) => {
  switch (String(jenis || '').toUpperCase()) {
    case 'ANTAR_TANGKI':
      return [
        { tankKey: 'from', sign: -1 },
        { tankKey: 'to', sign: 1 }
      ];
    case 'PINJAM_KE':
      return [{ tankKey: 'from', sign: -1 }];
    case 'PINJAM_DARI':
      return [{ tankKey: 'to', sign: 1 }];
    default:
      return [];
  }
};

// Teks efek untuk form: "Kartu stok FT01 −500 L, T01 +500 L" / "Piutang MTK ke MPR bertambah".
export const transferEffectText = (v) => {
  const qty = parseDecimal(v.jumlah);
  const q = Number.isNaN(qty) || qty <= 0 ? '…' : `${formatNumber(qty, 2, 2)} L`;
  const tank = (k) => v[k]?.kode || '…';
  const mitra = v.partner?.kode || v.partner?.nama || 'mitra';
  switch (v.jenis) {
    case 'ANTAR_TANGKI':
      return `Kartu stok ${tank('from')} \u2212${q}, ${tank('to')} +${q}`;
    case 'PINJAM_KE':
      return `Kartu stok ${tank('from')} \u2212${q}. Tercatat sebagai piutang dari ${mitra}.`;
    case 'PINJAM_DARI':
      return `Kartu stok ${tank('to')} +${q}. Tercatat sebagai utang ke ${mitra}.`;
    default:
      return '';
  }
};

export const EMPTY_TRANSFER_FORM = (today = todayWita(), jam = nowTimeWita()) => ({
  jenis: 'ANTAR_TANGKI',
  tanggal: today,
  jam,
  from: null,
  to: null,
  partner: null,
  jumlah: '',
  catatan: ''
});

// Ganti jenis: kosongkan field yang tidak dipakai jenis baru.
export const changeTransferType = (v, jenis) => {
  const t = transferType(jenis);
  if (!t) return v;
  return { ...v, jenis: t.value, from: t.needFrom ? v.from : null, to: t.needTo ? v.to : null, partner: t.needPartner ? v.partner : null };
};

export const transferToForm = (d, { tanks = [], partners = [] } = {}) => ({
  jenis: d.jenis || 'ANTAR_TANGKI',
  tanggal: d.tanggal || todayWita(),
  jam: d.jam || '',
  from: tanks.find((t) => String(t.id) === String(d.from_tank_id)) || (d.from_tank_id ? { id: d.from_tank_id, kode: d.from_tank_kode } : null),
  to: tanks.find((t) => String(t.id) === String(d.to_tank_id)) || (d.to_tank_id ? { id: d.to_tank_id, kode: d.to_tank_kode } : null),
  partner: partners.find((p) => String(p.id) === String(d.mitra_id)) || (d.mitra_id ? { id: d.mitra_id, kode: d.mitra_kode, nama: d.mitra_nama } : null),
  jumlah: d.jumlah !== null && d.jumlah !== undefined ? String(d.jumlah).replace('.', ',') : '',
  catatan: d.catatan || ''
});

export const validateTransferForm = (v, { reasonRequired = false, alasan = '' } = {}) => {
  const e = {};
  const t = transferType(v.jenis);
  if (!t) e.jenis = 'Pilih jenis transfer';
  if (!v.tanggal) e.tanggal = 'Isi tanggal';
  if (v.jam && !/^\d{2}:\d{2}/.test(v.jam)) e.jam = 'Format jam tidak valid';
  if (t?.needFrom && !v.from?.id) e.from = 'Pilih tangki asal';
  if (t?.needTo && !v.to?.id) e.to = 'Pilih tangki tujuan';
  if (t?.value === 'ANTAR_TANGKI' && v.from?.id && v.to?.id && String(v.from.id) === String(v.to.id)) e.to = 'Tangki tujuan harus berbeda dari tangki asal';
  if (t?.needPartner && !v.partner?.id) e.partner = 'Pilih mitra';
  const qty = parseDecimal(v.jumlah);
  if (Number.isNaN(qty)) e.jumlah = 'Isi jumlah liter';
  else if (qty <= 0) e.jumlah = 'Jumlah harus lebih dari 0';
  else if (Math.round(qty * 100) / 100 !== qty) e.jumlah = 'Maksimal 2 desimal';
  if (reasonRequired && !String(alasan || '').trim()) e.alasan = 'Alasan wajib diisi';
  return e;
};

// Payload hanya memuat field yang relevan dengan jenis.
export const toTransferPayload = (v, { alasan } = {}) => {
  const t = transferType(v.jenis);
  const out = {
    jenis: v.jenis,
    tanggal: v.tanggal,
    jam: v.jam || null,
    jumlah: parseDecimal(v.jumlah),
    catatan: String(v.catatan || '').trim() || null
  };
  if (t?.needFrom) out.tank_dari_id = v.from.id;
  if (t?.needTo) out.tank_ke_id = v.to.id;
  if (t?.needPartner) out.mitra_id = v.partner.id;
  if (alasan !== undefined) out.alasan = String(alasan).trim();
  return out;
};

// Peringatan saldo tangki asal (tidak memblokir).
export const sourceStockWarning = (v, saldo) => {
  const t = transferType(v.jenis);
  if (!t?.needFrom) return '';
  const qty = parseDecimal(v.jumlah);
  if (Number.isNaN(qty) || saldo === null || saldo === undefined) return '';
  return qty > saldo ? `Jumlah melebihi saldo ${v.from?.kode || 'tangki'} (${formatNumber(saldo, 2, 2)} L) — stok akan menjadi minus. Tetap bisa disimpan.` : '';
};

// ---------- normalisasi respons ----------
export const normalizeTransfer = (r = {}) => {
  const jenis = String(pick(r, 'jenis', 'type') || '').toUpperCase();
  return {
    ...r,
    id: r.id,
    nomor: r.nomor || '',
    jenis,
    tanggal: r.tanggal || r.date_ops || '',
    jam: r.jam ? String(r.jam).slice(0, 5) : '',
    from_tank_id: pick(r, 'tank_dari_id', 'from_tank_id', 'fuelbin_ori') ?? r.tank_dari?.id ?? null,
    from_tank_kode: pick(r.tank_dari || {}, 'kode') || pick(r, 'from_tank_kode', 'tank_asal_kode') || '',
    to_tank_id: pick(r, 'tank_ke_id', 'to_tank_id', 'fuelbin_tgt') ?? r.tank_ke?.id ?? null,
    to_tank_kode: pick(r.tank_ke || {}, 'kode') || pick(r, 'to_tank_kode', 'tank_tujuan_kode') || '',
    mitra_id: r.mitra_id ?? r.mitra?.id ?? null,
    mitra_kode: pick(r.mitra || {}, 'kode') || pick(r, 'mitra_kode', 'partner_kode') || '',
    mitra_nama: pick(r.mitra || {}, 'nama') || pick(r, 'mitra_nama', 'partner_nama') || '',
    jumlah: num(r.jumlah),
    catatan: r.catatan || '',
    status_utang: r.status_utang || transferType(jenis)?.status || null,
    aktif: r.aktif === undefined ? 'Y' : r.aktif
  };
};
export const normalizeTransferRows = (rows) => asList(rows).map(normalizeTransfer);

export const normalizeTransferDetail = (payload) => {
  const rows = payload?.rows ?? payload ?? {};
  const rec = rows.row || rows.transfer || rows.data || (rows.nomor !== undefined ? rows : null);
  if (!rec) return null;
  return { row: normalizeTransfer(rec), events: asList(rows.events), permissions: rows.permissions || null };
};

// Asal/tujuan ringkas untuk daftar: "FT01 → T01", "T01 → MPR (piutang)", "MPR → T01 (utang)".
export const routeText = (r) => {
  const mitra = r.mitra_kode || r.mitra_nama || 'Mitra';
  if (r.jenis === 'PINJAM_KE') return `${r.from_tank_kode || '-'} \u2192 ${mitra}`;
  if (r.jenis === 'PINJAM_DARI') return `${mitra} \u2192 ${r.to_tank_kode || '-'}`;
  return `${r.from_tank_kode || '-'} \u2192 ${r.to_tank_kode || '-'}`;
};

export const statusLabel = (r) => (r.jenis === 'PINJAM_KE' ? 'Piutang' : r.jenis === 'PINJAM_DARI' ? 'Utang' : '-');

// GET /transfers/partner-summary -> rows [{ mitra_id, kode, nama, utang, piutang, saldo }]. Bisa pula { partners, total }.
export const normalizePartnerSummary = (payload) => {
  const rows = payload?.rows ?? payload;
  const list = asList(Array.isArray(rows) ? rows : rows?.mitra ?? rows?.partners ?? rows);
  const items = list.map((p) => {
    const utang = num(pick(p, 'utang', 'total_utang', 'pinjam_dari')) ?? 0;
    const piutang = num(pick(p, 'piutang', 'total_piutang', 'pinjam_ke')) ?? 0;
    return {
      id: pick(p, 'mitra_id', 'id'),
      kode: pick(p, 'kode', 'mitra_kode') || '',
      nama: pick(p, 'nama', 'mitra_nama') || '',
      utang,
      piutang,
      neto: Math.round((piutang - utang) * 100) / 100
    };
  });
  return {
    items,
    totalUtang: num(rows?.total_utang) ?? Math.round(items.reduce((s, i) => s + i.utang, 0) * 100) / 100,
    totalPiutang: num(rows?.total_piutang) ?? Math.round(items.reduce((s, i) => s + i.piutang, 0) * 100) / 100
  };
};

// ---------- Mitra Transfer (Master Fuel) ----------
export const validatePartner = (v) => {
  const e = {};
  const kode = String(v.kode || '').trim();
  if (!kode) e.kode = 'Isi kode mitra';
  else if (kode.length > 20) e.kode = 'Maksimal 20 karakter';
  else if (!/^[A-Za-z0-9_-]+$/.test(kode)) e.kode = 'Hanya huruf, angka, - dan _';
  if (!String(v.nama || '').trim()) e.nama = 'Isi nama mitra';
  return e;
};

export const partnerToPayload = (v) => ({ kode: String(v.kode).trim().toUpperCase(), nama: String(v.nama).trim() });
