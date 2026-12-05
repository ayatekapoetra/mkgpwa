// OPRPROD-001: transformasi murni (tanpa React) untuk slide Produktivitas Operator.
// Kontrak: GET /operation/operator-productivity (PRD-OPRPROD-001 §6). File BARU; driverProdTransform.js hanya diimpor (read-only).
import { MAX_BARS_PER_PAGE, fmtNum, hhmm, niceScale, paginate, truncateName } from './driverProdTransform';

export { MAX_BARS_PER_PAGE, fmtNum, niceScale, paginate };

// Urutan = urutan tumpukan dari bawah = urutan legenda (R9).
export const OP_HOUR_COLORS = {
  ritase: '#22C55E',
  getting: '#D2B48C',
  stripping: '#FACC15',
  unloading: '#7E22CE',
  lain: '#3B82F6',
  standby: '#F59E0B',
  unknown: '#64748B'
};
export const OP_STACK_ORDER = [
  { key: 'ritase', label: 'Ritase', field: 'hoursRitase' },
  { key: 'getting', label: 'Getting', field: 'hoursGetting' },
  { key: 'stripping', label: 'Stripping', field: 'hoursStripping' },
  { key: 'unloading', label: 'Unloading', field: 'hoursUnloading' },
  { key: 'lain', label: 'Kegiatan lain', field: 'hoursLain' },
  { key: 'standby', label: 'Standby', field: 'hoursStandby' },
  { key: 'unknown', label: 'Unknown', field: 'hoursUnknown' }
];
export const OP_MATERIAL_COLORS = { limonite: '#38bdf8', saprolite: '#fb8c00', ob: '#C084FC' };
export const OP_NAME_MAX = 15;

const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};
const arr = (v) => (Array.isArray(v) ? v : []);
const has = (v) => v !== undefined && v !== null;
const isTrue = (v) => v === true || v === 1 || v === '1' || v === 'Y' || v === 'true';

const HOURS = (d) => ({
  hoursTotal: num(d.hours_total),
  hoursRitase: num(d.hours_ritase),
  hoursGetting: num(d.hours_getting),
  hoursStripping: num(d.hours_stripping),
  hoursUnloading: num(d.hours_unloading),
  hoursLain: num(d.hours_lain),
  hoursStandby: num(d.hours_standby),
  hoursUnknown: num(d.hours_unknown)
});

function withRit(row, d) {
  row.limonite = num(d.rit_limonite);
  row.saprolite = num(d.rit_saprolite);
  row.ob = num(d.rit_ob);
  row.ritTotal = has(d.rit_total) ? num(d.rit_total) : row.limonite + row.saprolite + row.ob;
  return row;
}

function normalizeDaily(d) {
  return withRit({
    key: `ots-${d.timesheet_id ?? `${d.karyawan_id}-${d.kdunit}-${d.shift_id}`}`,
    kind: 'daily',
    karyawanId: d.karyawan_id ?? null,
    nama: d.nama || '-',
    unit: d.kdunit || '-',
    tipeAlat: d.tipe_alat || '-',
    isExcavator: isTrue(d.is_excavator),
    shift: has(d.shift_id) && d.shift_id !== '' ? `Shift ${d.shift_id}` : '',
    tsStart: d.ts_start || null,
    tsEnd: d.ts_end || null,
    firstRit: d.first_rit || null,
    lastRit: d.last_rit || null,
    days: null,
    ...HOURS(d)
  }, d);
}

function normalizeMtd(d) {
  return withRit({
    key: `omtd-${d.karyawan_id ?? d.nama}`,
    kind: 'mtd',
    karyawanId: d.karyawan_id ?? null,
    nama: d.nama || '-',
    unit: d.kdunit_utama || '-',
    tipeAlat: d.tipe_alat_utama || '-',
    isExcavator: isTrue(d.is_excavator),
    shift: '',
    tsStart: null,
    tsEnd: null,
    firstRit: null,
    lastRit: null,
    days: num(d.hari_kerja),
    ...HOURS(d)
  }, d);
}

/** Ringkasan dari baris (cadangan bila BE tidak mengirim summary). Porsi = jam bagian / total jam semua batang. */
export function sumOperators(rows) {
  const list = arr(rows);
  const total = list.reduce((s, r) => s + r.hoursTotal, 0);
  const pct = (field) => (total > 0 ? (list.reduce((s, r) => s + r[field], 0) / total) * 100 : 0);
  return {
    operators: list.length,
    operatorsWithRitase: list.filter((r) => r.ritTotal > 0).length,
    totalRitase: list.reduce((s, r) => s + r.ritTotal, 0),
    totalHours: total,
    gettingPct: pct('hoursGetting'),
    strippingPct: pct('hoursStripping'),
    unloadingPct: pct('hoursUnloading'),
    lainPct: pct('hoursLain'),
    unknownPct: pct('hoursUnknown')
  };
}

function normalizeSummary(s, rows) {
  const calc = sumOperators(rows);
  if (!s || typeof s !== 'object') return calc;
  const pick = (v, fb) => (has(v) ? num(v) : fb);
  return {
    operators: pick(s.operators, calc.operators),
    operatorsWithRitase: pick(s.operators_with_ritase, calc.operatorsWithRitase),
    totalRitase: pick(s.total_ritase, calc.totalRitase),
    totalHours: pick(s.total_hours, calc.totalHours),
    gettingPct: pick(s.getting_pct, calc.gettingPct),
    strippingPct: pick(s.stripping_pct, calc.strippingPct),
    unloadingPct: pick(s.unloading_pct, calc.unloadingPct),
    lainPct: pick(s.lain_pct, calc.lainPct),
    unknownPct: pick(s.unknown_pct, calc.unknownPct)
  };
}

/** Normalisasi respons BE. Urutan baris = urutan API (excavator dulu, lalu alat lain) — TIDAK diurutkan ulang. */
export function normalizeOperatorProductivity(raw) {
  const r = (raw && (raw.rows ?? raw)) || null;
  if (!r || typeof r !== 'object') return null;
  const daily = r.daily || {};
  const mtd = r.mtd || {};
  const dailyRows = arr(daily.operators).map(normalizeDaily);
  const mtdRows = arr(mtd.operators).map(normalizeMtd);
  return {
    daily: { dateOps: daily.date_ops || null, summary: normalizeSummary(daily.summary, dailyRows), operators: dailyRows },
    mtd: { dateFrom: mtd.date_from || null, dateTo: mtd.date_to || null, summary: normalizeSummary(mtd.summary, mtdRows), operators: mtdRows }
  };
}

/** Slide operator: semua halaman Harian lalu semua halaman MTD. kind = 'op-daily' | 'op-mtd'. */
export function buildOperatorSlides(data, size = MAX_BARS_PER_PAGE) {
  if (!data) return [];
  const slides = [];
  [['op-daily', data.daily], ['op-mtd', data.mtd]].forEach(([kind, block]) => {
    const pages = paginate(block.operators, size);
    pages.forEach((rows, i) => slides.push({ kind, group: 'operator', page: i + 1, pages: pages.length, rows, offset: i * size }));
  });
  return slides;
}

/** Slide pengganti bila endpoint operator gagal/kosong: hanya pesan, tanpa mengganggu slide driver. */
export function buildOperatorErrorSlide(message) {
  return { kind: 'op-error', group: 'operator', page: 1, pages: 1, rows: [], offset: 0, message };
}

/**
 * Susunan slide panel: slide driver, lalu slide operator (atau slide error operator).
 * FIX-1 (D-1): bila data driver sudah termuat tetapi kosong, tetap sisakan SATU slide driver kosong
 * (kartu 0) agar slide operator tidak hilang. Bila data driver belum ada (loading/error) -> [].
 */
export function composeSlides(driverSlides, driverLoaded, opData, opError) {
  if (!driverLoaded) return [];
  const base = driverSlides.length ? driverSlides : [{ kind: 'daily', page: 1, pages: 1, rows: [], offset: 0 }];
  if (opData) return [...base, ...buildOperatorSlides(opData)];
  if (opError) return [...base, buildOperatorErrorSlide(opError)];
  return driverSlides;
}

/** Label sumbu X: nama (>15 huruf -> "…") + "unit · Shift n" (harian) / "unit · n hari" (MTD). */
export function operatorBarLabel(row) {
  const extra = row.kind === 'mtd' ? (row.days ? `${fmtNum(row.days)} hari` : '') : row.shift;
  return { name: truncateName(row.nama, OP_NAME_MAX), sub: [row.unit, extra].filter(Boolean).join(' · ') };
}

/** Pemisah kelompok: indeks batang pertama "alat lain" bila halaman memuat perpindahan excavator -> bukan excavator. */
export function groupBreakIndex(rows) {
  const list = arr(rows);
  for (let i = 1; i < list.length; i += 1) {
    if (list[i - 1].isExcavator && !list[i].isExcavator) return i;
  }
  return -1;
}

/** Model chart: batang bertumpuk (urutan R9) + 3 garis ritase hanya untuk baris dengan ritase. */
export function buildOperatorChartModel(rows) {
  const list = arr(rows);
  const bars = list.map((r) => {
    const lbl = operatorBarLabel(r);
    return {
      key: r.key,
      name: lbl.name,
      sub: lbl.sub,
      row: r,
      total: OP_STACK_ORDER.reduce((s, st) => s + r[st.field], 0),
      stacks: OP_STACK_ORDER.map((st) => ({ key: st.key, label: st.label, value: r[st.field], color: OP_HOUR_COLORS[st.key] }))
    };
  });
  const series = (key) => list.map((r) => (r.ritTotal > 0 ? r[key] : null));
  const brk = groupBreakIndex(list);
  const groups = !list.length
    ? []
    : brk > 0
      ? [{ label: 'EXCAVATOR', start: 0 }, { label: 'ALAT BERAT LAIN', start: brk }]
      : [{ label: list[0].isExcavator ? 'EXCAVATOR' : 'ALAT BERAT LAIN', start: 0 }];
  return {
    bars,
    breakIndex: brk,
    groups,
    lines: [
      { key: 'limonite', name: 'Rit Limonite', color: OP_MATERIAL_COLORS.limonite, values: series('limonite') },
      { key: 'saprolite', name: 'Rit Saprolite', color: OP_MATERIAL_COLORS.saprolite, values: series('saprolite') },
      { key: 'ob', name: 'Rit OB', color: OP_MATERIAL_COLORS.ob, values: series('ob') }
    ]
  };
}

/** Baris tooltip: tipe alat + semua bagian jam + ritase per material. */
export function operatorTooltipLines(row) {
  const lines = [['Unit', row.unit], ['Tipe alat', row.tipeAlat]];
  if (row.kind === 'daily') {
    if (row.shift) lines.push(['Shift', row.shift]);
    lines.push(['Timesheet', `${hhmm(row.tsStart)}–${hhmm(row.tsEnd)} WITA`]);
    lines.push(['Rit pertama–terakhir', row.ritTotal > 0 ? `${hhmm(row.firstRit)}–${hhmm(row.lastRit)}` : '-']);
  } else {
    lines.push(['Hari kerja', `${fmtNum(row.days)} hari`]);
  }
  lines.push(['Jam timesheet', `${fmtNum(row.hoursTotal, 1)} j`]);
  OP_STACK_ORDER.forEach((st) => lines.push([`Jam ${st.label.toLowerCase()}`, `${fmtNum(row[st.field], 1)} j`]));
  lines.push(['Ritase', `Limonite ${fmtNum(row.limonite)} · Saprolite ${fmtNum(row.saprolite)} · OB ${fmtNum(row.ob)} (total ${fmtNum(row.ritTotal)})`]);
  return lines;
}

/** Kartu ringkasan (R11). */
export function operatorSummaryCards(kind, s) {
  const mtd = kind === 'op-mtd';
  return [
    { key: 'operators', label: mtd ? 'Operator bertimesheet MTD' : 'Operator bertimesheet', value: fmtNum(s.operators), tone: 'primary' },
    { key: 'withRit', label: 'Operator dengan ritase', value: fmtNum(s.operatorsWithRitase), tone: 'success' },
    { key: 'rit', label: mtd ? 'Total ritase MTD' : 'Total ritase', value: fmtNum(s.totalRitase), tone: 'info' },
    { key: 'getting', label: 'Porsi getting', value: `${fmtNum(s.gettingPct)}%`, color: OP_HOUR_COLORS.getting, tone: 'secondary' },
    { key: 'stripping', label: 'Porsi stripping', value: `${fmtNum(s.strippingPct)}%`, color: OP_HOUR_COLORS.stripping, tone: 'warning' }
  ];
}
