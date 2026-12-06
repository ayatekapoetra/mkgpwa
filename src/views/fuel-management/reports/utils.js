// Util murni Fuel Management › Laporan (PRD-FUEL-006 v2). Tanpa React supaya bisa dites dengan node --test.
// KONTRAK ASUMSI (PRD §4): GET /fuel-management/reports/<endpoint>?dari&sampai&... -> { summary: {hari_ini, mtd, ytd, rentang}, tables: {...}, filters }.
// Nama field di bawah adalah ASUMSI dari PRD; FUEL-006 T2b mengganti dengan samples.json asli BE. Semua angka bisnis dari BE (FE tidak menghitung ulang;
// satu-satunya hitungan FE: jumlah baris total bila BE tidak mengirim `total`).
import { formatNumber } from '../master/utils';
import { formatDate, formatRp, todayWita } from '../purchase-orders/utils';
import { addDays, operationalDay } from '../soundings/utils';

export { formatNumber, formatDate, formatRp, addDays, operationalDay, todayWita };

export const REPORTS_PATH = '/fuel-management/reports';
export const REPORTS_BASE = '/fuel-management/reports';
export const MAX_RANGE_DAYS = 366; // PRD §4: di atas 366 hari -> 422
export const MINUS = '\u2212';
export const DASH = '\u2014';

const num = (v) => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};
const asList = (v) => (Array.isArray(v) ? v : []);
const pick = (o, ...keys) => {
  for (const k of keys) if (o && o[k] !== undefined && o[k] !== null) return o[k];
  return null;
};

// ---------- format angka (id-ID) ----------
export const fmtL = (v, frac = 2) => (num(v) === null ? DASH : formatNumber(num(v), frac, frac));
export const fmtL0 = (v) => (num(v) === null ? DASH : formatNumber(num(v), 0, 0));
export const fmtRp = (v) => (num(v) === null ? DASH : formatRp(num(v), 0));
export const fmtPct = (v, frac = 1) => (num(v) === null ? DASH : formatNumber(num(v), frac, frac));
export const fmtSigned = (v, frac = 2) => {
  const n = num(v);
  if (n === null) return DASH;
  const t = formatNumber(Math.abs(n), frac, frac);
  return n < 0 ? `${MINUS}${t}` : n > 0 ? `+${t}` : t;
};
// Stok/angka bertanda minus memakai tanda minus tipografis seperti mockup.
export const fmtNeg = (v, frac = 2) => {
  const n = num(v);
  if (n === null) return DASH;
  const t = formatNumber(Math.abs(n), frac, frac);
  return n < 0 ? `${MINUS}${t}` : t;
};
// 'YYYY-MM-DD' -> 'DD-MM-YYYY'; 'YYYY-MM' -> 'MM-YYYY' (tampilan Bulanan).
export const fmtDay = (v) => {
  if (!v) return DASH;
  const s = String(v);
  const m = /^(\d{4})-(\d{2})$/.exec(s);
  return m ? `${m[2]}-${m[1]}` : formatDate(s);
};
export const shortDate = (v) => {
  const m = /^\d{4}-(\d{2})-(\d{2})/.exec(String(v || ''));
  return m ? `${m[2]}-${m[1]}` : '';
};
export const fmtTop = (v) => {
  const n = num(v);
  return n === null ? DASH : n > 0 ? `${n} hr` : 'Cash';
};

// ---------- warna (mockup) ----------
export const TONE = { green: 'success.main', red: 'error.main', orange: 'warning.main', blue: 'info.main', gray: 'text.secondary' };
const outTone = (v) => (num(v) ? TONE.red : undefined);
const inTone = (v) => (num(v) ? TONE.green : undefined);
const negTone = (v) => (num(v) !== null && num(v) < 0 ? TONE.red : undefined);
const RECEIVE_TONE = { sebagian: TONE.blue, belum: TONE.gray, penuh: TONE.green, ditutup: TONE.orange };
const lc = (v) => String(v ?? '').toLowerCase();

// ---------- definisi kolom ----------
// type: text | date | int | l2 | rp | pct | signed | neg | top ; get(row) opsional untuk nilai gabungan; link(row, ctx) -> href
const col = (key, label, type = 'text', opts = {}) => ({ key, label, type, ...opts });

export const stockCardLink = (row, ctx) => (row.tank_id ? `/fuel-management/stock?${new URLSearchParams({ tank_id: String(row.tank_id), dari: ctx.dari || '', sampai: ctx.sampai || '' })}` : null);
export const soundingRecapLink = (row, ctx) => (row.tank_id ? `/fuel-management/soundings?${new URLSearchParams({ view: 'rekap', tank_id: String(row.tank_id), dari: ctx.dari || '', sampai: ctx.sampai || '' })}` : null);
export const poDetailLink = (row) => (row.po_id ? `/fuel-management/purchase-orders/${row.po_id}` : null);

const hmKm = (row) => {
  const v = num(pick(row, 'hm_km', 'hm'));
  if (v === null) return DASH;
  return `${formatNumber(v, 1, 0)} ${row.satuan_hm_km || row.satuan_hm || ''}`.trim();
};
const aktual = (row) => {
  const v = num(row.aktual);
  return v === null ? DASH : `${formatNumber(v, 1, 1)} ${row.satuan_aktual || ''}`.trim();
};
const standar = (row) => {
  const v = num(row.standar);
  return v === null ? `${DASH} (belum ada)` : `${formatNumber(v, 1, 1)} ${row.satuan_standar || ''}`.trim();
};
const efektivitasTone = (v) => (num(v) === null ? undefined : num(v) >= 100 ? TONE.green : TONE.orange);
const biggestDiff = (row) => {
  const v = num(row.selisih_terbesar);
  if (v === null) return DASH;
  const d = shortDate(row.selisih_terbesar_tanggal);
  return `${fmtSigned(v)}${d ? ` (${d})` : ''}`;
};
const hariWajib = (row) => `${fmtL0(row.hari_wajib)}${row.wajib_belum_aktif ? ' (wajib belum aktif)' : ''}`;

// Kartu: { label, value, sub } dari objek ringkasan BE.
const dayLabel = (s, base) => (s?.tanggal ? `${base} (${shortDate(s.tanggal)})` : base);
const STD_LABELS = (year) => ({ hari_ini: 'Hari ini', mtd: 'MTD', ytd: `YTD ${year}`, rentang: 'Rentang dipilih' });
const stdCards = (summary, fn, year) => {
  const labels = STD_LABELS(year);
  return ['hari_ini', 'mtd', 'ytd', 'rentang'].map((k) => {
    const s = summary?.[k] || {};
    const { value, sub } = fn(s, k);
    return { key: k, label: dayLabel(s, labels[k]), value, sub };
  });
};

const plain = (key, label, value, sub = '') => ({ key, label, value, sub });

export const REPORT_TABS = [
  {
    key: 'pembelian',
    label: 'Pembelian',
    endpoint: 'purchases',
    filters: [
      { key: 'supplier_id', label: 'Supplier', source: 'suppliers' },
      { key: 'status', label: 'Status PO', source: 'static', defaultValue: 'DISETUJUI', options: [['DISETUJUI', 'Disetujui'], ['DRAFT', 'Draft'], ['DIAJUKAN', 'Diajukan'], ['DITOLAK', 'Ditolak'], ['', 'Semua']], noAll: true }
    ],
    cards: (summary, year) =>
      stdCards(
        summary,
        (s, k) => ({
          value: `${fmtL0(s.po)} PO${k === 'hari_ini' ? '' : ` \u00b7 ${fmtL0(s.liter)} L`}`,
          sub: k === 'hari_ini' ? `${fmtRp(s.nilai)} \u00b7 ${fmtL0(s.liter)} L` : k === 'rentang' ? `Cash ${fmtRp(s.cash_nilai)} \u00b7 Kredit ${fmtRp(s.kredit_nilai)}` : fmtRp(s.nilai)
        }),
        year
      ),
    tables: [
      {
        key: 'per_supplier',
        title: 'Per supplier \u2014 Cash (TOP 0 hari) vs Kredit (TOP > 0)',
        total: true,
        columns: [
          col('supplier_nama', 'Supplier'),
          col('po', 'PO', 'int', { sum: true }),
          col('cash_liter', 'Cash (L)', 'int', { sum: true }),
          col('cash_nilai', 'Cash (Rp)', 'rp', { sum: true }),
          col('kredit_liter', 'Kredit (L)', 'int', { sum: true }),
          col('kredit_nilai', 'Kredit (Rp)', 'rp', { sum: true }),
          col('total_liter', 'Total (L)', 'int', { sum: true }),
          col('total_nilai', 'Total (Rp)', 'rp', { sum: true })
        ]
      },
      {
        key: 'daftar',
        title: 'Daftar PO',
        columns: [
          col('nomor', 'Nomor PO', 'text', { link: poDetailLink }),
          col('tanggal', 'Tanggal', 'date'),
          col('supplier_nama', 'Supplier'),
          col('top', 'TOP', 'top'),
          col('qty_liter', 'Qty (L)', 'int'),
          col('harga', 'Harga/L', 'rp'),
          col('total', 'Total', 'rp'),
          col('persetujuan', 'Persetujuan', 'text', { tone: (v) => (lc(v) === 'disetujui' ? TONE.green : lc(v) === 'ditolak' ? TONE.red : undefined) }),
          col('status_terima', 'Terima', 'text', { tone: (v) => RECEIVE_TONE[lc(v)] })
        ]
      }
    ]
  },
  {
    key: 'penerimaan',
    label: 'Penerimaan',
    endpoint: 'receipts',
    filters: [
      { key: 'supplier_id', label: 'Supplier', source: 'suppliers' },
      { key: 'tank_id', label: 'Tangki', source: 'tanks' },
      { key: 'status', label: 'Status', source: 'static', defaultValue: 'TERVERIFIKASI', options: [['TERVERIFIKASI', 'Terverifikasi'], ['MENUNGGU', 'Menunggu verifikasi']], noAll: true }
    ],
    cards: (summary, year) => {
      const cards = stdCards(
        summary,
        (s, k) => ({
          value: `${fmtL(s.liter)} L`,
          sub: `${fmtL0(s.kedatangan)} kedatangan${k === 'mtd' || k === 'rentang' ? ` \u00b7 selisih ${fmtNeg(s.selisih)} L` : ''}`
        }),
        year
      ).slice(0, 3);
      const w = summary?.menunggu || {};
      cards.push(plain('menunggu', 'Menunggu verifikasi', `${fmtL0(w.po)} PO \u00b7 ${fmtL(w.liter)} L`, 'belum masuk angka di atas'));
      return cards;
    },
    tables: [
      {
        key: 'kedatangan',
        title: 'Per kedatangan',
        total: true,
        columns: [
          col('tanggal', 'Tgl operasional', 'date'),
          col('nomor', 'Nomor'),
          col('po_nomor', 'PO', 'text', { link: poDetailLink }),
          col('supplier_nama', 'Supplier'),
          col('transportir_plat', 'Transportir / Plat', 'text', { get: (r) => r.transportir_plat || [r.transportir_nama, r.plat].filter(Boolean).join(' \u00b7 ') }),
          col('tangki_kode', 'Tangki', 'text', { link: stockCardLink }),
          col('surat_jalan', 'Surat jalan (L)', 'l2', { sum: true }),
          col('masuk', 'Masuk (L)', 'l2', { sum: true }),
          col('selisih', 'Selisih (L)', 'neg', { sum: true, tone: (v) => (num(v) !== null && num(v) < 0 ? TONE.orange : undefined) })
        ]
      },
      {
        key: 'per_supplier',
        title: 'Ringkasan per supplier',
        half: true,
        total: true,
        columns: [
          col('supplier_nama', 'Supplier'),
          col('kedatangan', 'Kedatangan', 'int', { sum: true }),
          col('surat_jalan', 'Surat jalan (L)', 'l2', { sum: true }),
          col('masuk', 'Masuk (L)', 'l2', { sum: true }),
          col('selisih', 'Selisih (L)', 'neg', { sum: true, tone: (v) => (num(v) !== null && num(v) < 0 ? TONE.orange : undefined) })
        ]
      },
      {
        key: 'per_tangki',
        title: 'Ringkasan per tangki',
        half: true,
        total: true,
        columns: [
          col('tangki_kode', 'Tangki', 'text', { link: stockCardLink }),
          col('kedatangan', 'Kedatangan', 'int', { sum: true }),
          col('masuk', 'Masuk (L)', 'l2', { sum: true }),
          col('persen', '% dari total', 'pct', { sum: true })
        ]
      }
    ]
  },
  {
    key: 'solar-keluar',
    label: 'Solar Keluar',
    endpoint: 'dispensing',
    filters: [
      { key: 'tank_id', label: 'Tangki', source: 'tanks' },
      { key: 'pekerjaan', label: 'Pekerjaan', source: 'response' },
      { key: 'kelompok', label: 'Kelompok', source: 'static', defaultValue: 'harian', options: [['harian', 'Harian'], ['bulanan', 'Bulanan']], noAll: true }
    ],
    cards: (summary, year) =>
      stdCards(
        summary,
        (s, k) => ({
          value: `${fmtL0(s.liter)} L`,
          sub: `AB ${fmtL0(s.ab)} \u00b7 DT ${fmtL0(s.dt)}${k === 'hari_ini' ? ` \u00b7 ${fmtL0(s.transaksi)} transaksi` : k === 'rentang' ? ` \u00b7 ${fmtL0(s.transaksi)} transaksi \u00b7 ${fmtL0(s.unit)} unit` : ''}`
        }),
        year
      ),
    tables: [
      {
        key: 'per_pekerjaan',
        title: 'Per pekerjaan \u00d7 AB/DT',
        half: true,
        total: true,
        columns: [
          col('pekerjaan', 'Pekerjaan'),
          col('ab', 'AB (L)', 'int', { sum: true }),
          col('dt', 'DT (L)', 'int', { sum: true }),
          col('total', 'Total (L)', 'int', { sum: true }),
          col('persen', '%', 'pct', { sum: true })
        ]
      },
      { key: 'harian', title: 'Harian per tangki (L)', half: true, total: true, dynamic: 'tanks', dateKey: 'tanggal', selectable: true, columns: [] }
    ],
    detail: { key: 'rincian', title: 'Rincian transaksi', dateKey: 'tanggal', columns: [col('tanggal', 'Tgl operasional', 'date'), col('unit', 'Unit'), col('tangki_kode', 'Tangki'), col('pekerjaan', 'Pekerjaan'), col('hm_km', 'HM/KM', 'l2'), col('jumlah', 'Jumlah (L)', 'l2', { sum: true })] }
  },
  {
    key: 'mutasi-stok',
    label: 'Mutasi Stok',
    endpoint: 'stock-mutation',
    filters: [
      { key: 'tank_id', label: 'Tangki', source: 'tanks' },
      { key: 'kelompok', label: 'Kelompok', source: 'static', defaultValue: 'ringkasan', options: [['ringkasan', 'Ringkasan'], ['harian', 'Harian']], noAll: true }
    ],
    cards: (summary) => {
      const s = summary?.rentang || {};
      return [
        plain('awal', `Stok awal${s.dari ? ` (${shortDate(s.dari)} 07.00)` : ''}`, `${fmtNeg(s.awal)} L`, 'saldo awal / akhir hari sebelumnya'),
        plain('masuk', 'Masuk', `${fmtNeg(s.masuk)} L`, 'penerimaan + transfer masuk + terima mitra'),
        plain('keluar', 'Keluar', `${fmtNeg(s.keluar)} L`, 'solar keluar + transfer keluar + supply mitra'),
        plain('akhir', `Stok akhir${s.sampai ? ` (${shortDate(s.sampai)})` : ''}`, `${fmtNeg(s.akhir)} L`, '= Kartu Stok')
      ];
    },
    tables: [
      {
        key: 'ringkasan',
        title: 'Mutasi per tangki',
        total: true,
        columns: (filters) => [
          ...(filters?.kelompok === 'harian' ? [col('tanggal', 'Tgl operasional', 'date')] : []),
          col('tangki_kode', 'Tangki', 'text', { link: stockCardLink }),
          col('awal', 'Awal', 'neg', { sum: true }),
          col('penerimaan', 'Penerimaan', 'neg', { sum: true, tone: inTone }),
          col('transfer_masuk', 'Transfer masuk', 'neg', { sum: true, tone: inTone }),
          col('terima_mitra', 'Terima mitra', 'neg', { sum: true, tone: inTone }),
          col('solar_keluar', 'Solar keluar', 'neg', { sum: true, tone: outTone }),
          col('transfer_keluar', 'Transfer keluar', 'neg', { sum: true, tone: outTone }),
          col('supply_mitra', 'Supply mitra', 'neg', { sum: true, tone: outTone }),
          col('akhir', 'Akhir', 'neg', { sum: true, tone: negTone })
        ]
      }
    ]
  },
  {
    key: 'mitra',
    label: 'Utang/Piutang Mitra',
    endpoint: 'partners',
    filters: [{ key: 'partner_id', label: 'Mitra', source: 'partners' }],
    cards: (summary) => {
      const t = summary?.rentang || {};
      const bersih = num(t.bersih);
      const saldo = summary?.ytd || {};
      const pos = (v) => (num(v) === null ? DASH : `${num(v) > 0 ? 'Utang' : num(v) < 0 ? 'Piutang' : 'Lunas'} ${fmtL(Math.abs(num(v)))} L`);
      return [
        plain('terima', 'Terima dari mitra (utang)', `${fmtL(t.terima)} L`, `${fmtL0(t.terima_transaksi)} transaksi`),
        plain('supply', 'Supply ke mitra (piutang)', `${fmtL(t.supply)} L`, `${fmtL0(t.supply_transaksi)} transaksi`),
        plain('bersih', 'Bersih', pos(bersih), bersih === null ? '' : bersih > 0 ? 'MTK masih harus mengembalikan' : bersih < 0 ? 'Mitra masih harus mengembalikan' : ''),
        plain('saldo', 'Saldo sejak awal (YTD)', pos(saldo.bersih), 'belum ada pelunasan')
      ];
    },
    tables: [
      {
        key: 'per_mitra',
        title: 'Per mitra',
        total: true,
        columns: [
          col('mitra_nama', 'Mitra'),
          col('terima', 'Terima dari mitra (L)', 'l2', { sum: true }),
          col('supply', 'Supply ke mitra (L)', 'l2', { sum: true }),
          col('bersih', 'Bersih (L)', 'l2', { sum: true }),
          col('posisi', 'Posisi', 'text', { tone: (v) => (/^(mtk )?utang/i.test(String(v || '')) ? TONE.red : /piutang/i.test(String(v || '')) ? TONE.green : undefined) })
        ]
      },
      {
        key: 'rincian',
        title: 'Rincian transaksi',
        columns: [
          col('tanggal', 'Tgl operasional', 'date'),
          col('nomor', 'Nomor'),
          col('jenis', 'Jenis'),
          col('mitra_nama', 'Mitra'),
          col('tangki_kode', 'Tangki MTK', 'text', { link: stockCardLink }),
          col('jumlah', 'Jumlah (L)', 'l2'),
          col('status', 'Status', 'text', { tone: (v) => (lc(v) === 'utang' ? TONE.red : lc(v) === 'piutang' ? TONE.green : undefined) }),
          col('catatan', 'Catatan')
        ]
      }
    ]
  },
  {
    key: 'efisiensi',
    label: 'Efisiensi Unit',
    endpoint: 'efficiency',
    filters: [
      { key: 'tank_id', label: 'Tangki', source: 'tanks' },
      { key: 'pekerjaan', label: 'Pekerjaan', source: 'response' }
    ],
    cards: (summary) => {
      const s = summary?.rentang || {};
      return [
        plain('solar', 'Solar ke unit (rentang)', `${fmtL0(s.solar)} L`, `${fmtL0(s.unit)} unit`),
        plain('sesuai', 'Sesuai standar', `${fmtL0(s.sesuai_standar)} L`, `${fmtPct(s.sesuai_persen)}%`),
        plain('tidak_efektif', 'Solar tidak efektif', `${fmtL0(s.tidak_efektif)} L`, 'di atas standar'),
        plain('tanpa_standar', 'Unit tanpa standar', `${fmtL0(s.unit_tanpa_standar)} unit`, 'model belum ada di Fuel Rate')
      ];
    },
    tables: [
      {
        key: 'unit',
        title: 'Efisiensi per unit',
        total: true,
        columns: [
          col('unit', 'Unit'),
          col('model', 'Model'),
          col('kategori', 'Kat.'),
          col('solar', 'Solar (L)', 'int', { sum: true }),
          col('hm_km', 'HM/KM', 'text', { get: hmKm, align: 'right' }),
          col('ritase', 'Ritase', 'int'),
          col('aktual', 'Aktual', 'text', { get: aktual, align: 'right' }),
          col('standar', 'Standar', 'text', { get: standar, align: 'right' }),
          col('efektivitas', 'Efektivitas', 'pct', { tone: efektivitasTone, suffix: '%' }),
          col('tidak_efektif', 'Tidak efektif (L)', 'l1', { sum: true, tone: outTone })
        ]
      }
    ]
  },
  {
    key: 'pit',
    label: 'Pemakaian per Pit',
    endpoint: 'pit-usage',
    filters: [
      { key: 'material', label: 'Material', source: 'static', options: [['OB', 'OB'], ['Saprolite', 'Saprolite'], ['Limonite', 'Limonite']] },
      { key: 'pit', label: 'Pit', source: 'response' }
    ],
    cards: (summary) => {
      const s = summary?.rentang || {};
      return [
        plain('solar', 'Solar keluar (rentang)', `${fmtL(s.solar)} L`, 'semua unit'),
        plain('teralokasi', 'Teralokasi ke pit', `${fmtL(s.teralokasi)} L`, `${fmtPct(s.teralokasi_persen)}% \u00b7 ${fmtL0(s.ritase)} ritase`),
        plain('tanpa_ritase', 'Tanpa ritase', `${fmtL(s.tanpa_ritase)} L`, 'unit tanpa ritase di hari itu'),
        plain('l_per_ritase', 'L/ritase rata-rata', fmtL(s.l_per_ritase), 'teralokasi \u00f7 ritase')
      ];
    },
    tables: [
      {
        key: 'pit',
        title: 'Pemakaian per material \u00d7 pit',
        total: true,
        columns: [
          col('material', 'Material'),
          col('pit', 'Pit'),
          col('dt', 'DT (L)', 'l2', { sum: true }),
          col('ab', 'AB (L)', 'l2', { sum: true }),
          col('total', 'Total (L)', 'l2', { sum: true }),
          col('ritase', 'Ritase', 'int', { sum: true }),
          col('l_per_ritase', 'L/ritase', 'l2', { noTotal: true })
        ]
      }
    ]
  },
  {
    key: 'sonding',
    label: 'Rekonsiliasi Sonding',
    endpoint: 'soundings',
    filters: [
      { key: 'tank_id', label: 'Tangki', source: 'tanks' },
      { key: 'status', label: 'Status', source: 'static', options: [['OK', 'OK'], ['SELISIH', 'SELISIH'], ['BELUM', 'BELUM SONDING']] }
    ],
    defaultRange: 'sonding',
    cards: (summary, year) => {
      const h = summary?.hari_ini || {};
      const m = summary?.mtd || {};
      const y = summary?.ytd || {};
      const r = summary?.rentang || {};
      const belumList = asList(h.belum_tangki).join(', ');
      return [
        plain('hari_ini', h.tanggal ? `Hari ini (${shortDate(h.tanggal)} ditutup)` : 'Hari ini', `${fmtL0(h.ok)} OK \u00b7 ${fmtL0(h.selisih)} SELISIH`, `${fmtL0(h.belum)} belum sonding${belumList ? ` (${belumList})` : ''}`),
        plain('mtd', 'MTD', `${fmtL0(m.ok)} OK dari ${fmtL0(m.wajib)}`, `${fmtPct(m.persen_ok)}% \u00b7 bersih ${fmtSigned(m.selisih_bersih)} L`),
        plain('ytd', `YTD ${year}`, `${fmtL0(y.ok)} OK dari ${fmtL0(y.wajib)}`, 'sejak tanggal wajib sonding'),
        plain('rentang', 'Rentang dipilih', `${fmtL0(r.ok)} / ${fmtL0(r.selisih)} / ${fmtL0(r.belum)}`, `OK / SELISIH / Belum \u00b7 ${fmtL0(r.wajib)} hari\u00d7tangki`)
      ];
    },
    tables: [
      {
        key: 'per_tangki',
        title: 'Ringkasan per tangki',
        total: true,
        columns: [
          col('tangki_kode', 'Tangki', 'text', { link: soundingRecapLink }),
          col('kapasitas', 'Kapasitas', 'int'),
          col('toleransi', 'Toleransi', 'text', { get: (r) => (num(r.toleransi) === null ? DASH : `\u00b1${formatNumber(num(r.toleransi), 0, 0)}`), align: 'right' }),
          col('hari_wajib', 'Hari wajib', 'text', { get: hariWajib, align: 'right', sum: true }),
          col('ok', 'OK', 'int', { sum: true }),
          col('selisih', 'SELISIH', 'int', { sum: true, tone: outTone }),
          col('belum', 'Belum', 'int', { sum: true, tone: (v) => (num(v) ? TONE.gray : undefined) }),
          col('selisih_bersih', 'Selisih bersih (L)', 'signed', { sum: true, tone: negTone }),
          col('selisih_terbesar', 'Selisih terbesar (L)', 'text', { get: biggestDiff, align: 'right', tone: (v, row) => negTone(row.selisih_terbesar), noTotal: true }),
          col('persen_ok', '% OK', 'pct')
        ]
      }
    ]
  }
];

export const DEFAULT_TAB = REPORT_TABS[0].key;
export const resolveReportTab = (value) => (REPORT_TABS.some((t) => t.key === value) ? value : DEFAULT_TAB);
export const getReportTab = (key) => REPORT_TABS.find((t) => t.key === key) || REPORT_TABS[0];

// ---------- rentang & filter ----------
const monthStart = (date) => `${String(date).slice(0, 7)}-01`;
// Default: 1 bulan berjalan s/d hari operasional berjalan (tab Sonding: s/d hari operasional terakhir yang sudah ditutup = kemarin).
export const defaultReportRange = (tabKey, now = new Date()) => {
  const today = operationalDay(now);
  const sampai = getReportTab(tabKey).defaultRange === 'sonding' ? addDays(today, -1) : today;
  const dari = monthStart(sampai);
  return { dari, sampai };
};
export const defaultFilters = (tabKey, now = new Date()) => {
  const f = { ...defaultReportRange(tabKey, now) };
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
// Query ke BE: buang filter kosong. Nilai 'Semua' = tidak dikirim.
export const buildReportParams = (f) => Object.fromEntries(Object.entries(f || {}).filter(([, v]) => v !== '' && v !== null && v !== undefined));
export const reportFilename = (tabKey, f, format) => `laporan-fuel-${tabKey}-${f.dari}_${f.sampai}.${format === 'pdf' ? 'pdf' : 'xlsx'}`;

// ---------- normalisasi respons ----------
export const normalizeReport = (raw) => {
  const r = raw?.rows && (raw.rows.summary || raw.rows.tables) ? raw.rows : raw || {};
  return { summary: r.summary || {}, tables: r.tables || {}, filters: r.filters || {} };
};

const tankKeys = (raw) => {
  const fromCols = asList(raw?.tanks || raw?.columns).map((t) => (typeof t === 'string' ? t : t?.kode || t?.key)).filter(Boolean);
  if (fromCols.length) return fromCols;
  const set = [];
  asList(raw?.rows).forEach((row) => Object.keys(row?.tangki || {}).forEach((k) => !set.includes(k) && set.push(k)));
  return set;
};

const sumOf = (rows, key) => {
  let any = false;
  const total = rows.reduce((acc, r) => {
    const n = num(r?.[key]);
    if (n === null) return acc;
    any = true;
    return acc + n;
  }, 0);
  return any ? Math.round(total * 1e6) / 1e6 : null;
};

// Satu tabel: { columns, rows, total } siap render. total = dari BE bila ada; bila tidak, jumlah kolom `sum` (hanya bila spec.total).
export const normalizeTable = (spec, raw, filters = {}) => {
  const rows = asList(Array.isArray(raw) ? raw : raw?.rows);
  let columns = typeof spec.columns === 'function' ? spec.columns(filters) : spec.columns;
  if (spec.dynamic === 'tanks') {
    const tanks = tankKeys(raw);
    columns = [
      col(spec.dateKey || 'tanggal', filters?.kelompok === 'bulanan' ? 'Bulan' : 'Tgl operasional', 'date'),
      ...tanks.map((k) => col(`tangki.${k}`, k, 'int', { sum: true, get: (r) => (r.tangki && r.tangki[k] !== undefined ? r.tangki[k] : r[k]) })),
      col('total', 'Total', 'int', { sum: true })
    ];
  }
  let total = null;
  if (spec.total && rows.length) {
    const given = !Array.isArray(raw) ? raw?.total || raw?.totals : null;
    const t = {};
    columns.forEach((c) => {
      if (given) t[c.key] = c.get ? c.get(given) : given[c.key] ?? (c.key.startsWith('tangki.') ? given.tangki?.[c.key.slice(7)] : undefined);
      else if (c.sum) t[c.key] = c.get ? sumOf(rows.map((r) => ({ v: c.get(r) })), 'v') : sumOf(rows, c.key);
    });
    total = { values: t, given: !!given };
  }
  return { columns, rows, total };
};

// Nilai terformat + nada warna sebuah sel.
export const rawValue = (c, row) => (c.get ? c.get(row) : row?.[c.key]);
export const formatCell = (c, row) => {
  const v = rawValue(c, row);
  switch (c.type) {
    case 'date': return fmtDay(v);
    case 'int': return fmtL0(v);
    case 'l1': return num(v) === null ? DASH : formatNumber(num(v), 1, 1);
    case 'l2': return fmtL(v);
    case 'rp': return fmtRp(v);
    case 'pct': return num(v) === null ? DASH : `${fmtPct(v)}${c.suffix || ''}`;
    case 'signed': return fmtSigned(v);
    case 'neg': return fmtNeg(v);
    case 'top': return fmtTop(v);
    default: return v === null || v === undefined || v === '' ? DASH : String(v);
  }
};
export const cellTone = (c, row) => (c.tone ? c.tone(rawValue(c, row), row) : undefined);
export const isNumericCol = (c) => c.type !== 'text' && c.type !== 'date' ? true : c.align === 'right';
export const formatTotalCell = (c, total, index) => {
  if (index === 0) return 'Total';
  const v = total?.values?.[c.key];
  if (v === undefined || v === null || c.noTotal) return '';
  return formatCell({ ...c, get: undefined }, { [c.key]: v });
};

// Rincian (klik baris tanggal): saring baris rincian menurut tanggal terpilih.
export const filterDetailRows = (rows, dateKey, date) => (date ? asList(rows).filter((r) => String(r?.[dateKey] || '').slice(0, date.length) === date) : asList(rows));

// Opsi filter dari respons BE (filters.options.<key>) -> [[value,label]]
export const responseOptions = (filters, key) =>
  asList(filters?.options?.[key]).map((o) => (typeof o === 'object' && o ? [String(o.value ?? o.id ?? o.nama), String(o.label ?? o.nama ?? o.value)] : [String(o), String(o)]));

export const reportYear = (f) => String(f?.sampai || '').slice(0, 4) || String(todayWita()).slice(0, 4);
