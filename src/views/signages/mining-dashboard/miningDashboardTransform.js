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
