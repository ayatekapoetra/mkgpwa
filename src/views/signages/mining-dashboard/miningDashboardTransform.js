// Raw API numbers only: unavailable values must never become chart zeroes.
export const chartValue = (value) => typeof value === 'number' && Number.isFinite(value) ? value : null;
export const formatMetric = (value) => chartValue(value) === null ? '-' : value.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export function lineSegments(values) {
  const segments = [];
  let current = [];
  values.forEach((value, index) => {
    if (chartValue(value) !== null) current.push([index, value]);
    else if (current.length) { segments.push(current); current = []; }
  });
  if (current.length) segments.push(current);
  return segments;
}
// Fixed display order (not the Pareto chart order) used as the stable tiebreak
// when liter totals are equal/unavailable, so the empty state keeps a predictable layout.
export const FUEL_GROUP_NAMES = { EXCAVATOR: 'Excavator', DT: 'Dump Truck (DT)', WT: 'Water Truck (WT)', VIBRO: 'Vibro', DOZER: 'Dozer', GRADER: 'Grader', TL: 'Tower Light', LV: 'Light Vehicle (LV)', OTHER: 'Lainnya' };
// Combo-chart data for "Komposisi Fuel Mining per Jenis Unit": always returns all
// 9 units (no hiding/merging), sorted by Liter DESC (Pareto) so the overlay line
// never implies a time trend — the X axis is a unit-type category, not a date.
// Ties/unavailable values fall back to FUEL_GROUP_NAMES order (stable).
export function buildFuelCompositionChart(composition = []) {
  const items = Object.entries(FUEL_GROUP_NAMES).map(([key, name], order) => {
    const row = (composition || []).find((item) => item.key === key) || {};
    return { key, name, order, liters: chartValue(row.liters), literPerMt: chartValue(row.liter_per_mt), pct: chartValue(row.pct) };
  });
  return items.sort((a, b) => {
    const av = a.liters === null ? -Infinity : a.liters;
    const bv = b.liters === null ? -Infinity : b.liters;
    return bv !== av ? bv - av : a.order - b.order;
  });
}
export const PENYEWA_WARNING = 'Filter Penyewa hanya berlaku untuk Produksi dan Plan. Liter Fuel mencakup seluruh penyewa pada cabang yang dapat Anda akses; rasio memakai Ore penyewa terpilih sehingga cakupannya berbeda.';
export function scopeWarnings(summary, filters) {
  const warnings = [];
  if (filters.penyewa && filters.penyewa !== 'all') warnings.push(PENYEWA_WARNING);
  if (filters.area && filters.area !== 'all' && summary?.filters?.fuel_scope?.area_mapping_applied === false) {
    warnings.push('Area belum dipetakan ke cabang Fuel. Liter Fuel mencakup semua cabang yang diizinkan untuk Anda.');
  }
  return warnings;
}
// BE ac5f2d972435e71e96a00cf1dcc2effe7aff981c controller envelope and
// final-serialized-synthesized fixture (not a captured runtime response).
export function decodeSummary(payload) {
  if (payload?.diagnostic?.error) throw new Error(payload.diagnostic.message || 'Gagal memuat Mining Dashboard.');
  const rows = payload?.rows;
  if (payload?.diagnostic?.error !== false || rows?.contract_version !== 1 || !rows.production || !rows.fuel || !rows.inventory || !rows.filters || !rows.period) {
    throw new Error('Respons Mining Dashboard tidak sesuai kontrak.');
  }
  return rows;
}
export const INITIAL_PRESENTATION = { index: 0, running: false, paused: false, countdown: 15 };
export function presentationReducer(state, action) {
  switch (action.type) {
    case 'start': return { ...state, running: true, paused: false, countdown: 15 };
    case 'stop': return { ...state, running: false, paused: false, countdown: 15 };
    case 'pause': return { ...state, paused: !state.paused };
    case 'go': return { ...state, index: ((state.index + action.delta) % 3 + 3) % 3, countdown: 15 };
    case 'tick':
      if (!state.running || state.paused) return state;
      return state.countdown <= 1 ? { ...state, index: (state.index + 1) % 3, countdown: 15 } : { ...state, countdown: state.countdown - 1 };
    default: return state;
  }
}
