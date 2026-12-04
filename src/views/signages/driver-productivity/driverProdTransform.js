// DRVPROD-001: transformasi murni (tanpa React) untuk panel Produktivitas Driver.
// Kontrak: GET /operation/driver-productivity (PRD-DRVPROD-001 §6). Semua fungsi toleran terhadap field kosong.

export const SLIDE_INTERVAL_SECONDS = 15;
export const MAX_BARS_PER_PAGE = 20;
export const MATERIAL_COLORS = { limonite: '#38bdf8', saprolite: '#fb8c00', ob: '#a56cf0' };
export const HOUR_COLORS = { ritase: '#22c55e', standby: '#facc15', unknown: '#7f93a8' };

const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};
const arr = (v) => (Array.isArray(v) ? v : []);

/** Format angka Indonesia: 2951 -> "2.951", 8.4 (1 digit) -> "8,4". */
export function fmtNum(value, digits = 0) {
  const n = num(value);
  const fixed = Math.abs(n).toFixed(digits);
  const [int, dec] = fixed.split('.');
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${n < 0 && Number(fixed) !== 0 ? '-' : ''}${grouped}${dec ? `,${dec}` : ''}`;
}

/** Skala sumbu "bagus": max kelipatan step, jumlah interval = ticks. */
export function niceScale(maxValue, ticks = 4) {
  const max = Math.max(0, num(maxValue));
  if (max <= 0) return { max: ticks, step: 1, ticks };
  const raw = max / ticks;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / mag;
  const nice = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10;
  const step = nice * mag;
  return { max: step * ticks, step, ticks };
}

/** Jam:menit (WITA, apa adanya dari BE) dari "YYYY-MM-DD HH:mm[:ss]" / ISO tanpa konversi zona; kosong -> "-". */
export function hhmm(value) {
  const m = String(value ?? '').match(/(?:^|[T\s])(\d{2}):(\d{2})/);
  return m ? `${m[1]}:${m[2]}` : '-';
}

/** Potong nama rapi: lebih dari max huruf -> dipotong + "…". */
export function truncateName(name, max = 14) {
  const s = String(name ?? '').replace(/\s+/g, ' ').trim();
  if (s.length <= max) return s;
  return `${s.slice(0, max - 1).trimEnd()}…`;
}

const shiftText = (shiftId) => (shiftId === null || shiftId === undefined || shiftId === '' ? '' : `Shift ${shiftId}`);

function normalizeDaily(d) {
  const row = {
    key: `ts-${d.timesheet_id ?? `${d.karyawan_id}-${d.kdunit}-${d.shift_id}`}`,
    kind: 'daily',
    karyawanId: d.karyawan_id ?? null,
    nama: d.nama || '-',
    unit: d.kdunit || '-',
    shift: shiftText(d.shift_id),
    tsStart: d.ts_start || null,
    tsEnd: d.ts_end || null,
    firstRit: d.first_rit || null,
    lastRit: d.last_rit || null,
    hoursTotal: num(d.hours_total),
    hoursRitase: num(d.hours_ritase),
    hoursStandby: num(d.hours_standby),
    hoursUnknown: num(d.hours_unknown),
    limonite: num(d.rit_limonite),
    saprolite: num(d.rit_saprolite),
    ob: num(d.rit_ob),
    ritTotal: 0,
    days: null
  };
  row.ritTotal = d.rit_total !== undefined && d.rit_total !== null ? num(d.rit_total) : row.limonite + row.saprolite + row.ob;
  return row;
}

function normalizeMtd(d) {
  const row = {
    key: `drv-${d.karyawan_id ?? d.nama}`,
    kind: 'mtd',
    karyawanId: d.karyawan_id ?? null,
    nama: d.nama || '-',
    unit: d.kdunit_utama || '-',
    shift: '',
    tsStart: null,
    tsEnd: null,
    firstRit: null,
    lastRit: null,
    hoursTotal: num(d.hours_total),
    hoursRitase: num(d.hours_ritase),
    hoursStandby: num(d.hours_standby),
    hoursUnknown: num(d.hours_unknown),
    limonite: num(d.rit_limonite),
    saprolite: num(d.rit_saprolite),
    ob: num(d.rit_ob),
    ritTotal: 0,
    days: num(d.hari_kerja)
  };
  row.ritTotal = d.rit_total !== undefined && d.rit_total !== null ? num(d.rit_total) : row.limonite + row.saprolite + row.ob;
  return row;
}

/** Urutan 4B: ritase terbanyak, lalu durasi timesheet terbesar (stabil). */
export function sortDrivers(list) {
  return arr(list)
    .map((x, i) => ({ x, i }))
    .sort((a, b) => b.x.ritTotal - a.x.ritTotal || b.x.hoursTotal - a.x.hoursTotal || a.i - b.i)
    .map(({ x }) => x);
}

/** Jumlah ringkasan dari baris (dipakai bila BE tidak mengirim summary). */
export function sumDrivers(rows) {
  const list = arr(rows);
  const totalHours = list.reduce((s, r) => s + r.hoursTotal, 0);
  const unknownHours = list.reduce((s, r) => s + r.hoursUnknown, 0);
  return {
    drivers: list.length,
    driversWithRitase: list.filter((r) => r.ritTotal > 0).length,
    totalRitase: list.reduce((s, r) => s + r.ritTotal, 0),
    totalHours,
    avgHours: list.length ? totalHours / list.length : 0,
    unknownPct: totalHours > 0 ? (unknownHours / totalHours) * 100 : 0
  };
}

function normalizeSummary(s, rows) {
  const calc = sumDrivers(rows);
  if (!s || typeof s !== 'object') return calc;
  const has = (v) => v !== undefined && v !== null;
  return {
    drivers: has(s.drivers) ? num(s.drivers) : calc.drivers,
    driversWithRitase: has(s.drivers_with_ritase) ? num(s.drivers_with_ritase) : calc.driversWithRitase,
    totalRitase: has(s.total_ritase) ? num(s.total_ritase) : calc.totalRitase,
    totalHours: has(s.total_hours) ? num(s.total_hours) : calc.totalHours,
    avgHours: has(s.avg_hours) ? num(s.avg_hours) : calc.avgHours,
    unknownPct: has(s.unknown_pct) ? num(s.unknown_pct) : calc.unknownPct
  };
}

/** Normalisasi respons BE -> { daily:{dateOps,summary,drivers}, mtd:{dateFrom,dateTo,summary,drivers} }. */
export function normalizeDriverProductivity(raw) {
  const r = (raw && (raw.rows ?? raw)) || null;
  if (!r || typeof r !== 'object') return null;
  const daily = r.daily || {};
  const mtd = r.mtd || {};
  const dailyRows = sortDrivers(arr(daily.drivers).map(normalizeDaily));
  const mtdRows = sortDrivers(arr(mtd.drivers).map(normalizeMtd));
  return {
    daily: { dateOps: daily.date_ops || null, summary: normalizeSummary(daily.summary, dailyRows), drivers: dailyRows },
    mtd: { dateFrom: mtd.date_from || null, dateTo: mtd.date_to || null, summary: normalizeSummary(mtd.summary, mtdRows), drivers: mtdRows }
  };
}

/** Bagi menjadi halaman maksimal `size` batang; daftar kosong -> 1 halaman kosong (state kosong tetap tampil). */
export function paginate(rows, size = MAX_BARS_PER_PAGE) {
  const list = arr(rows);
  const n = Math.max(1, Math.floor(size) || MAX_BARS_PER_PAGE);
  if (!list.length) return [[]];
  const pages = [];
  for (let i = 0; i < list.length; i += n) pages.push(list.slice(i, i + n));
  return pages;
}

/** Daftar slide datar: semua halaman Harian lalu semua halaman MTD (auto-slide bergiliran). */
export function buildSlides(data, size = MAX_BARS_PER_PAGE) {
  if (!data) return [];
  const slides = [];
  [['daily', data.daily], ['mtd', data.mtd]].forEach(([kind, block]) => {
    const pages = paginate(block.drivers, size);
    pages.forEach((rows, i) => slides.push({ kind, page: i + 1, pages: pages.length, rows, offset: i * size }));
  });
  return slides;
}

/** Label sumbu X: nama dipotong + unit (+ shift di harian / "N hari" di MTD). */
export function barLabel(row, maxName = 14) {
  const extra = row.kind === 'mtd' ? (row.days ? `${fmtNum(row.days)} hari` : '') : row.shift;
  return { name: truncateName(row.nama, maxName), sub: [row.unit, extra].filter(Boolean).join(' · ') };
}

/** Model chart: batang bertumpuk + 3 garis ritase; driver tanpa ritase => null (tanpa titik garis). */
export function buildChartModel(rows) {
  const list = arr(rows);
  const bars = list.map((r) => {
    const lbl = barLabel(r);
    return {
      key: r.key,
      name: lbl.name,
      sub: lbl.sub,
      row: r,
      total: r.hoursRitase + r.hoursStandby + r.hoursUnknown,
      stacks: [
        { key: 'ritase', value: r.hoursRitase, color: HOUR_COLORS.ritase },
        { key: 'standby', value: r.hoursStandby, color: HOUR_COLORS.standby },
        { key: 'unknown', value: r.hoursUnknown, color: HOUR_COLORS.unknown }
      ]
    };
  });
  const series = (key) => list.map((r) => (r.ritTotal > 0 ? r[key] : null));
  return {
    bars,
    lines: [
      { key: 'limonite', name: 'Ritase Limonite (sumbu kanan)', color: MATERIAL_COLORS.limonite, values: series('limonite') },
      { key: 'saprolite', name: 'Ritase Saprolite (sumbu kanan)', color: MATERIAL_COLORS.saprolite, values: series('saprolite') },
      { key: 'ob', name: 'Ritase OB (sumbu kanan)', color: MATERIAL_COLORS.ob, values: series('ob') }
    ]
  };
}

/** Baris tooltip (§5). */
export function tooltipLines(row) {
  const lines = [];
  lines.push(['Unit', row.unit]);
  if (row.kind === 'daily') {
    if (row.shift) lines.push(['Shift', row.shift]);
    lines.push(['Timesheet', `${hhmm(row.tsStart)}–${hhmm(row.tsEnd)} WITA`]);
    lines.push(['Rit pertama–terakhir', row.ritTotal > 0 ? `${hhmm(row.firstRit)}–${hhmm(row.lastRit)}` : '-']);
  } else {
    lines.push(['Hari kerja', `${fmtNum(row.days)} hari`]);
  }
  lines.push(['Jam timesheet', `${fmtNum(row.hoursTotal, 1)} j`]);
  lines.push(['Jam ritase', `${fmtNum(row.hoursRitase, 1)} j`]);
  lines.push(['Jam standby', `${fmtNum(row.hoursStandby, 1)} j`]);
  lines.push(['Jam unknown', `${fmtNum(row.hoursUnknown, 1)} j`]);
  lines.push(['Ritase', `Limonite ${fmtNum(row.limonite)} · Saprolite ${fmtNum(row.saprolite)} · OB ${fmtNum(row.ob)} (total ${fmtNum(row.ritTotal)})`]);
  return lines;
}

/** Kartu ringkasan (R9 / R11). */
export function summaryCards(kind, s) {
  const mtd = kind === 'mtd';
  return [
    { key: 'drivers', label: mtd ? 'Driver bertimesheet MTD' : 'Driver bertimesheet', value: fmtNum(s.drivers), tone: 'primary' },
    { key: 'withRit', label: 'Driver dengan ritase', value: fmtNum(s.driversWithRitase), tone: 'success' },
    { key: 'rit', label: mtd ? 'Total ritase MTD' : 'Total ritase', value: fmtNum(s.totalRitase), tone: 'info' },
    mtd
      ? { key: 'hours', label: 'Total jam timesheet', value: fmtNum(s.totalHours, 1), unit: 'jam', tone: 'warning' }
      : { key: 'hours', label: 'Rata-rata jam timesheet', value: fmtNum(s.avgHours, 1), unit: 'jam', tone: 'warning' },
    { key: 'unknown', label: 'Porsi Unknown', value: `${fmtNum(s.unknownPct)}%`, tone: 'secondary' }
  ];
}
