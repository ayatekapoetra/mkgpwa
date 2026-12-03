// PRODMON-001: transformasi murni (tanpa React) untuk panel Production Monitoring.
// Kontrak data: GET /production-monitoring/summary (lihat kartu T1). Semua fungsi toleran terhadap field kosong.

export const SLIDE_INTERVAL_SECONDS = 15;
export const REFRESH_INTERVAL_MS = 60000;
export const SLOT_HOURS = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 0, 1, 2, 3, 4, 5, 6];
export const DEFAULT_TARGET_PER_HOUR = 375;
export const DEFAULT_PLAN_WEEKLY = 50000;
export const SLIDE_TITLES = [
  'Daily Production',
  'MTD Ore (Saprolite & Limonite)',
  'Ore per Jam & Akumulasi Harian',
  'OB per Jam & Akumulasi Harian',
  'Start & End Loading'
];
export const MATERIAL_KEYS = ['SAPROLITE', 'LIMONITE', 'OB'];
export const MATERIAL_LABELS = { SAPROLITE: 'Saprolite', LIMONITE: 'Limonite', OB: 'Overburden (OB)' };
// Nada dari palet tema aplikasi (sama dengan Site Monitoring): saprolite=warning, limonite=info, OB=primary.
export const MATERIAL_TONES = { SAPROLITE: 'warning', LIMONITE: 'info', OB: 'primary' };

const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};
const arr = (v) => (Array.isArray(v) ? v : []);

/** Format angka Indonesia: 2812 -> "2.812" (pemisah ribuan titik). */
export function fmtNum(value, digits = 0) {
  const n = num(value);
  const fixed = Math.abs(n).toFixed(digits);
  const [int, dec] = fixed.split('.');
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${n < 0 && Number(fixed) !== 0 ? '-' : ''}${grouped}${dec ? `,${dec}` : ''}`;
}

export const hourLabel = (h) => String(h).padStart(2, '0');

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

/** Warna deviasi: <=15 menit hijau, 16-30 kuning, >30 merah. Nilai negatif (lebih baik dari plan) = hijau. */
export function deviationLevel(minutes) {
  const m = Math.max(0, Math.round(num(minutes)));
  if (m <= 15) return 'success';
  if (m <= 30) return 'warning';
  return 'error';
}

/** 24 slot jam 07->06. Slot yang tidak dikirim BE diisi 0; kumulatif dihitung ulang konsisten. */
export function buildHourSlots(list, { elapsedSlots = 24, targetPerHour = DEFAULT_TARGET_PER_HOUR } = {}) {
  const byHour = new Map();
  arr(list).forEach((item, i) => {
    const h = item && item.hour !== undefined && item.hour !== null && item.hour !== '' ? Number(item.hour) : SLOT_HOURS[i];
    if (Number.isFinite(h)) byHour.set(h, item);
  });
  const elapsed = Math.max(0, Math.min(24, Math.round(num(elapsedSlots))));
  let cumulative = 0;
  return SLOT_HOURS.map((hour, i) => {
    const item = byHour.get(hour) || {};
    const tonnage = num(item.tonnage);
    const passed = i < elapsed;
    cumulative += tonnage;
    return {
      slot_index: i,
      hour,
      label: hourLabel(hour),
      shift: i < 12 ? 1 : 2,
      tonnage,
      ritase: num(item.ritase),
      passed,
      current: elapsed < 24 && i === elapsed - 1,
      cumulative: passed ? cumulative : null,
      target_cumulative: targetPerHour * (i + 1)
    };
  });
}

export function summarizeHourly(slots, { elapsedSlots = 24, targetPerHour = DEFAULT_TARGET_PER_HOUR } = {}) {
  const elapsed = Math.max(0, Math.min(24, Math.round(num(elapsedSlots))));
  const actual = slots.reduce((s, x) => s + x.tonnage, 0);
  const targetToNow = targetPerHour * elapsed;
  let peak = null;
  slots.forEach((s) => {
    if (s.tonnage > 0 && (!peak || s.tonnage > peak.tonnage)) peak = s;
  });
  return {
    actual,
    targetToNow,
    achievementPct: targetToNow > 0 ? (actual / targetToNow) * 100 : 0,
    peak: peak ? { label: peak.label, tonnage: peak.tonnage } : null
  };
}

/** Minggu MTD: pastikan kumulatif ada dan konsisten; tandai minggu berjalan dengan *. */
export function buildWeeks(weeks, planWeekly = DEFAULT_PLAN_WEEKLY) {
  let cumulative = 0;
  return arr(weeks).map((w, i) => {
    const sap = num(w.SAPROLITE);
    const lim = num(w.LIMONITE);
    const ore = w.ORE !== undefined && w.ORE !== null ? num(w.ORE) : sap + lim;
    cumulative += ore;
    const base = w.label || (w.iso_week !== undefined ? `W${w.iso_week}` : `W${i + 1}`);
    return {
      key: String(w.iso_week ?? i),
      label: w.current ? `${base}*` : base,
      range: [w.start, w.end].filter(Boolean).join(' – '),
      current: Boolean(w.current),
      SAPROLITE: sap,
      LIMONITE: lim,
      ORE: ore,
      plan: w.plan !== undefined && w.plan !== null ? num(w.plan) : planWeekly,
      cumulative
    };
  });
}

export function achievementPct(total, plan) {
  return num(plan) > 0 ? (num(total) / num(plan)) * 100 : 0;
}

const SHIFT_WINDOWS = { 1: { start: 7 * 60, end: 18 * 60 }, 2: { start: 19 * 60, end: 30 * 60 } };

export function timeOfDayMinutes(value) {
  const m = /(\d{1,2}):(\d{2})/.exec(String(value || ''));
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}
export const hhmm = (value) => {
  const m = /(\d{1,2}):(\d{2})/.exec(String(value || ''));
  return m ? `${m[1].padStart(2, '0')}:${m[2]}` : '-';
};

/** Posisi (0..1) sebuah jam muat pada sumbu = jendela shift (D6). Shift 2: 19:00 -> 06:00 hari berikutnya. */
export function windowPosition(value, shiftId) {
  const w = SHIFT_WINDOWS[Number(shiftId)] || SHIFT_WINDOWS[1];
  let m = timeOfDayMinutes(value);
  if (m === null) return null;
  if (Number(shiftId) === 2 && m < 12 * 60) m += 24 * 60;
  return Math.max(0, Math.min(1, (m - w.start) / (w.end - w.start)));
}

export const shiftTicks = (shiftId) => {
  const w = SHIFT_WINDOWS[Number(shiftId)] || SHIFT_WINDOWS[1];
  const out = [];
  for (let m = w.start; m <= w.end; m += 60) out.push({ label: hourLabel((m / 60) % 24), pos: (m - w.start) / (w.end - w.start) });
  return out;
};

/** Baris loading per shift: gabung semua pit yang punya ritase di salah satu shift. */
export function buildLoadingPanels(loading) {
  const list = arr(loading);
  const pits = [];
  const seen = new Set();
  list.forEach((r) => {
    const key = String(r.pit_id ?? r.pit_name);
    if (!seen.has(key)) {
      seen.add(key);
      pits.push({ key, name: r.pit_name || `Pit ${r.pit_id}` });
    }
  });
  pits.sort((a, b) => a.name.localeCompare(b.name, 'id', { numeric: true }));
  const make = (shiftId, kind) => ({
    shiftId,
    kind,
    title: `${kind === 'start' ? 'Start' : 'End'} ${shiftId === 1 ? 'Day Shift' : 'Night Shift'}`,
    planLabel: kind === 'start' ? (shiftId === 1 ? '07:00' : '19:00') : shiftId === 1 ? '18:00' : '06:00',
    rows: pits.map((pit) => {
      const r = list.find((x) => String(x.pit_id ?? x.pit_name) === pit.key && Number(x.shift_id) === shiftId);
      if (!r) return { key: pit.key, name: pit.name, empty: true };
      const at = kind === 'start' ? r.first_load : r.last_load;
      const minutes = kind === 'start' ? num(r.start_delay_min) : num(r.end_early_min);
      return {
        key: pit.key,
        name: pit.name,
        empty: false,
        time: hhmm(at),
        pos: windowPosition(at, shiftId),
        minutes,
        level: deviationLevel(minutes)
      };
    })
  });
  return [make(1, 'start'), make(1, 'end'), make(2, 'start'), make(2, 'end')];
}

export function describeDeviation(kind, minutes) {
  const m = Math.round(num(minutes));
  if (kind === 'start') return m > 0 ? `terlambat ${m} mnt` : m < 0 ? `lebih awal ${-m} mnt` : 'tepat waktu';
  return m > 0 ? `selesai lebih awal ${m} mnt` : m < 0 ? `lewat plan ${-m} mnt` : 'tepat waktu';
}

/** Normalisasi respons BE menjadi bentuk siap-render. */
export function normalizeSummary(raw) {
  const r = (raw && (raw.rows ?? raw)) || null;
  if (!r || typeof r !== 'object') return null;
  const constants = r.constants || {};
  const target = num(constants.target_per_hour) || DEFAULT_TARGET_PER_HOUR;
  const planWeekly = num(constants.plan_weekly) || DEFAULT_PLAN_WEEKLY;
  const daily = r.daily || {};
  const materialsRaw = arr(daily.materials);
  const materials = MATERIAL_KEYS.map((key) => {
    const m = materialsRaw.find((x) => x.key === key) || {};
    return { key, label: MATERIAL_LABELS[key], tonnage: num(m.tonnage), ritase: num(m.ritase) };
  });
  const pits = arr(daily.pits)
    .map((p) => ({
      key: String(p.pit_id ?? p.pit_name),
      name: p.pit_name || `Pit ${p.pit_id}`,
      SAPROLITE: num(p.SAPROLITE),
      LIMONITE: num(p.LIMONITE),
      OB: num(p.OB),
      total: p.total !== undefined && p.total !== null ? num(p.total) : num(p.SAPROLITE) + num(p.LIMONITE) + num(p.OB)
    }))
    .filter((p) => p.total > 0)
    .sort((a, b) => b.total - a.total);

  const mtd = r.mtd || {};
  const totals = mtd.totals || {};
  const weeks = buildWeeks(mtd.weeks, planWeekly);
  const oreMtd = totals.ORE !== undefined ? num(totals.ORE) : num(totals.SAPROLITE) + num(totals.LIMONITE);
  const planMtd = mtd.plan_mtd !== undefined && mtd.plan_mtd !== null ? num(mtd.plan_mtd) : planWeekly * weeks.length;

  const hourly = r.hourly || {};
  const elapsed = hourly.elapsed_slots === undefined || hourly.elapsed_slots === null ? 24 : Math.max(0, Math.min(24, num(hourly.elapsed_slots)));
  const opts = { elapsedSlots: elapsed, targetPerHour: target };
  const oreSlots = buildHourSlots(hourly.ore, opts);
  const obSlots = buildHourSlots(hourly.ob, opts);

  return {
    asOf: r.as_of || null,
    constants: { target, planWeekly },
    daily: {
      materials,
      pits,
      total: materials.reduce((s, m) => s + m.tonnage, 0),
      ore: materials[0].tonnage + materials[1].tonnage
    },
    mtd: {
      month: mtd.month || null,
      sap: num(totals.SAPROLITE),
      lim: num(totals.LIMONITE),
      ore: oreMtd,
      planMtd,
      achievementPct: mtd.achievement_pct !== undefined && mtd.achievement_pct !== null ? num(mtd.achievement_pct) : achievementPct(oreMtd, planMtd),
      weeks,
      pits: arr(mtd.pits).map((p) => ({ key: String(p.pit_id ?? p.pit_name), name: p.pit_name || `Pit ${p.pit_id}`, ore: num(p.ore) })).sort((a, b) => b.ore - a.ore),
      ds: num(mtd.today_shift && mtd.today_shift.ds_ore),
      ns: num(mtd.today_shift && mtd.today_shift.ns_ore)
    },
    hourly: {
      elapsed,
      ore: { slots: oreSlots, ...summarizeHourly(oreSlots, opts) },
      ob: { slots: obSlots, ...summarizeHourly(obSlots, opts) }
    },
    loading: buildLoadingPanels(r.loading)
  };
}
