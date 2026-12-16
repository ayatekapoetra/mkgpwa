// BRKDWN-REFRESH-001 — shared helpers for the 7-slide Breakdown Dashboard panel.
// Reuses the fail-closed numeric helpers already proven in MINEDASH-001
// (unavailable values must never become chart zeroes).
// Kontrak final BE: comment @mkg-backend di kartu t_f28ddabf (commit 328bcc69,
// origin/PakdeStaging) — lihat shape JSON persis tiap endpoint di sana.
export { chartValue, formatMetric, lineSegments } from '../mining-dashboard/miningDashboardTransform';
import { chartValue } from '../mining-dashboard/miningDashboardTransform';

export function todayWita() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Makassar', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}
export function firstOfMonthWita() {
  const [y, m] = todayWita().split('-');
  return `${y}-${m}-01`;
}

export const METRIC_DEFS = [
  { key: 'ma', label: 'MA Terendah', unit: '%' },
  { key: 'mttfs', label: 'MTTFS Terendah', unit: 'jam' },
  { key: 'mttr', label: 'MTTR Terendah', unit: 'jam' },
  { key: 'mtbs', label: 'MTBS Terendah', unit: 'jam' }
];

// Envelope guard: BE wraps rows in { diagnostic: { error }, rows }. Fail closed
// (throw) instead of silently rendering a stale/partial payload as current data.
function unwrap(payload, validate) {
  if (payload?.diagnostic?.error) throw new Error(payload.diagnostic.message || 'Gagal memuat data panel Breakdown.');
  const rows = payload?.rows;
  if (payload?.diagnostic?.error !== false || !rows || !validate(rows)) throw new Error('Respons panel Breakdown tidak sesuai kontrak.');
  return rows;
}

// Slide 1 (AC-03/AC-04): GET .../status-snapshot — snapshot per Stop Date saja.
// rows: { stopdate, categories:['WT','WP','IP','Maintenance'], labels:[...lengkap Bahasa Indonesia...], he:[4], dt:[4], data:[...] }
export function decodeStatusByCategory(payload) {
  return unwrap(payload, (rows) => Array.isArray(rows.labels) && Array.isArray(rows.he) && Array.isArray(rows.dt));
}
export function statusSeriesFor(rows) {
  if (!rows) return [];
  return [
    { name: 'HE', data: (rows.he || []).map((v) => chartValue(v) ?? 0) },
    { name: 'DT', data: (rows.dt || []).map((v) => chartValue(v) ?? 0) }
  ];
}

// Slide 2 & 3 (AC-05): GET .../top10-he, .../top10-dt — 4 ranking independen.
// rows: { range, ma:[{equipment_id,kode,nama,value}], mttfs:[...], mttr:[...], mtbs:[...] }
// MTTFS: unit tanpa event servis DIKECUALIKAN (array lebih pendek), bukan value 0.
export function decodeTop10Metrics(payload) {
  return unwrap(payload, (rows) => METRIC_DEFS.every((m) => Array.isArray(rows[m.key])));
}

// Slide 6 (AC-09): GET .../daily-root-cause — stacked bar harian.
// rows: { range, categories:[tanggal...], series:[{name,data}], data:[...] }
// Kategori "Maintenance" ditunda BE (lihat catatan t_f28ddabf); series apa pun
// yang dikirim BE dirender apa adanya (tidak di-hardcode 4 kategori di FE).
export function decodeRootCauseDaily(payload) {
  return unwrap(payload, (rows) => Array.isArray(rows.categories) && Array.isArray(rows.series));
}

// Slide 7 (AC-10): GET .../dt-readiness — Running/Breakdown stacked + Unknown
// terpisah + line Readiness%.
// rows: { range, categories:[tanggal...], series:[{name:'Running',data},{name:'Breakdown',data}], readiness_pct:[...], unknown:[...], data:[...] }
export function decodeDtReadiness(payload) {
  return unwrap(payload, (rows) => Array.isArray(rows.categories) && Array.isArray(rows.series) && Array.isArray(rows.readiness_pct) && Array.isArray(rows.unknown));
}

export const INITIAL_PRESENTATION = { index: 0, running: false, paused: false, countdown: 15 };
export const SLIDE_COUNT = 7;
export function presentationReducer(state, action) {
  switch (action.type) {
    case 'start': return { ...state, running: true, paused: false, countdown: 15 };
    case 'stop': return { ...state, running: false, paused: false, countdown: 15 };
    case 'pause': return { ...state, paused: !state.paused };
    case 'go': return { ...state, index: ((state.index + action.delta) % SLIDE_COUNT + SLIDE_COUNT) % SLIDE_COUNT, countdown: 15 };
    case 'tick':
      if (!state.running || state.paused) return state;
      return state.countdown <= 1 ? { ...state, index: (state.index + 1) % SLIDE_COUNT, countdown: 15 } : { ...state, countdown: state.countdown - 1 };
    default: return state;
  }
}
