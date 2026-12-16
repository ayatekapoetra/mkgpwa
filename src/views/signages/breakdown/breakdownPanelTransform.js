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

// KOREKSI owner (t_9c83b4fe, 16 Des 2026): tiap kartu metrik Slide 2&3 pakai
// warna aksen BEDA (MINEDASH-style KPI cards) — `accent` adalah nama token
// theme.palette MUI ('warning'|'info'|'success'|'secondary'), diresolve ke
// `.main` di BreakdownSlides.js (Top10Column). 'secondary' sengaja punya
// fallback custom indigo di sana karena secondary.main tema aktif = abu-abu,
// bukan ungu — lihat komentar resolveAccentColor.
export const METRIC_DEFS = [
  { key: 'ma', label: 'MA Terendah', unit: '%', accent: 'warning' },
  { key: 'mttfs', label: 'MTTFS Terendah', unit: 'jam', accent: 'info' },
  { key: 'mttr', label: 'MTTR Terendah', unit: 'jam', accent: 'success' },
  { key: 'mtbs', label: 'MTBS Terendah', unit: 'jam', accent: 'secondary' }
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

// KOREKSI owner (t_c076fbd5, 16 Des 2026): conditional formatting (warna status)
// per baris Top10Column. Ambang batas SEMENTARA (MTTFS/MTBS slide DT ditunda —
// return null = tanpa warna threshold — sampai backend kirim unit km, lihat
// BA t_8982c333). MTTR arahnya TERBALIK (value TINGGI = buruk) dibanding
// metrik lain (value RENDAH = buruk). Fail closed: value non-finite -> null
// (tidak boleh terlihat seolah 'baik').
export function resolveMetricStatus(metricKey, value, isDt) {
  const v = typeof value === 'number' && Number.isFinite(value) ? value : null;
  if (v === null) return null;
  switch (metricKey) {
    case 'ma':
      return v < 80 ? 'error' : v < 90 ? 'warning' : 'success';
    case 'mttfs':
      if (isDt) return null; // TUNDA: nilai DT belum unit km (menunggu backend)
      return v < 150 ? 'error' : v < 200 ? 'warning' : 'success';
    case 'mttr':
      // Arah terbalik: value TINGGI = buruk.
      return v > 8 ? 'error' : v > 5 ? 'warning' : 'success';
    case 'mtbs':
      if (isDt) return null; // TUNDA: nilai DT belum unit km (menunggu backend)
      return v < 75 ? 'error' : v < 100 ? 'warning' : 'success';
    default:
      return null;
  }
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

// Revisi owner 16 Des 2026 (kartu t_533fce42 / kontrak BE t_bb2dd6ea, commit
// b6e868bb): dropdown "Jenis Alat" Slide 6 & 7 diperluas dari 2 jadi 6+1
// pilihan, SAMA PERSIS di kedua slide. Hanya SATU param dikirim ke BE
// (tiretype ATAU equipment_type, mutually exclusive) — `ctg` TIDAK dikirim
// lagi (BE menentukan otomatis). Label dropdown persis "Compactor" (bukan
// "Vibro" — klarifikasi owner), label = value backend langsung.
export const JENIS_ALAT_DEFAULT = 'tiretype:12';
export const JENIS_ALAT_OPTIONS = [
  { value: 'tiretype:12', label: 'DT 12 Roda' },
  { value: 'tiretype:10', label: 'DT 10 Roda' },
  { value: 'equipment_type:excavator', label: 'Excavator' },
  { value: 'equipment_type:dozer', label: 'Dozer' },
  { value: 'equipment_type:motorgrader', label: 'Motor Grader' },
  { value: 'equipment_type:compactor', label: 'Compactor' },
  { value: '', label: 'Semua Jenis' }
];
// Fungsi murni (testable): value dropdown -> { tiretype, equipmentType }
// siap dikirim ke hook useBreakdown{DailyRootCause,DtReadiness}. Value
// kosong/tidak dikenal -> keduanya undefined (BE fallback DT 12 Roda).
export function resolveJenisAlatParams(value) {
  if (!value || typeof value !== 'string' || value.indexOf(':') === -1) return { tiretype: undefined, equipmentType: undefined };
  const [kind, val] = [value.slice(0, value.indexOf(':')), value.slice(value.indexOf(':') + 1)];
  if (kind === 'tiretype' && val) return { tiretype: val, equipmentType: undefined };
  if (kind === 'equipment_type' && val) return { tiretype: undefined, equipmentType: val };
  return { tiretype: undefined, equipmentType: undefined };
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
