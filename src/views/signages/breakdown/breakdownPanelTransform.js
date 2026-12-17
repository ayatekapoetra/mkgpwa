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

// t_b1b4fc7e (16 Des 2026): backend (t_598ff343, commit 474be39e) sekarang
// kirim MTTFS/MTBS DT dalam km + field `unit` ('km'|'jam'|'%') PER-ROW di
// top10-dt. Threshold mana yang dipakai ditentukan oleh `unit` ASLI tiap baris
// (BUKAN asumsi statis HE=jam/DT=km lagi) — row DT yang fallback ke jam (unit
// tanpa data km valid) tetap pakai threshold jam, bukan null/tunda seperti
// t_c076fbd5. {bad, good} = titik referensi "merah" dan "hijau"; arah metrik
// (makin tinggi makin baik vs makin tinggi makin buruk) tidak perlu flag
// terpisah — MTTR otomatis terbalik karena bad(8) > good(5).
function metricThresholds(metricKey, unit) {
  switch (metricKey) {
    case 'ma':
      return { bad: 80, good: 90 };
    case 'mttfs':
      return unit === 'km' ? { bad: 1500, good: 2000 } : { bad: 150, good: 200 };
    case 'mtbs':
      return unit === 'km' ? { bad: 750, good: 1000 } : { bad: 75, good: 100 };
    case 'mttr':
      return { bad: 8, good: 5 }; // arah terbalik: value TINGGI = buruk
    default:
      return null;
  }
}

// resolveMetricStatus: status kategorikal (error/warning/success), dipakai
// unit test & aksesibilitas (mis. aria-label). Fail closed: value non-finite
// atau metric tak dikenal -> null (tidak boleh terlihat seolah 'baik').
export function resolveMetricStatus(metricKey, value, unit) {
  const v = typeof value === 'number' && Number.isFinite(value) ? value : null;
  if (v === null) return null;
  const t = metricThresholds(metricKey, unit);
  if (!t) return null;
  const { bad, good } = t;
  return good > bad ? (v < bad ? 'error' : v < good ? 'warning' : 'success') : (v > bad ? 'error' : v > good ? 'warning' : 'success');
}

// KOREKSI owner (16 Des 2026, GANTIKAN border-left 3-warna solid t_c076fbd5):
// owner minta "data bar gradient fill" (bar horizontal proporsional nilai,
// gradient MENYATU merah->kuning->hijau), bukan blok warna solid terpisah.
// metricBarPercent menormalisasi value jadi posisi 0-100% antara titik bad
// (0%) dan good (100%), clamp ke rentang itu. Minimum 4% dipaksakan HANYA utk
// value valid (biar bar tetap kelihatan walau jauh di bawah ambang merah) —
// value tak tersedia/non-finite atau metric tak dikenal -> 0 (tanpa bar,
// fail closed, bukan seolah2 ada data).
//
// BUGFIX owner (16 Des 2026, lihat screenshot Slide 3/DT, kartu t_ed4fbb73):
// zona SUCCESS/WARNING (raw >= 0, value di antara/di atas ambang bad..good)
// TIDAK DIUBAH sama sekali — formula & clamp persis seperti sebelumnya.
// Yang salah adalah zona ERROR (value LEBIH BURUK dari bad -> raw negatif):
// sebelumnya SEMUA raw negatif di-clamp rata ke 0 lalu dipaksa minimum 4%,
// jadi unit sangat parah (mis. MTBS 1,58 jam) tampil SAMA PENDEK dgn unit
// yang cuma sedikit lebih buruk dari bad (mis. MTBS 48,82 jam) — tidak ada
// diferensiasi severitas. Sekarang zona error punya skala TERSENDIRI:
// severity = jarak value dari bad relatif thd bad itu sendiri (|v-bad|/bad),
// 0% persis saat baru melewati bad (mendekati 4% minimum tampil), mendekati
// 100% saat ekstrem (value mendekati 0 utk arah normal MA/MTTFS/MTBS, atau
// value = 2x bad utk arah terbalik MTTR) — note raw<0 terjadi pada KEDUA
// arah (good>bad maupun good<bad) begitu value melewati bad ke arah buruk,
// jadi satu formula abs() ini otomatis simetris utk kedua arah tanpa flag
// terpisah, sama seperti resolveMetricStatus di atas.
// REVISI owner (16 Des 2026, t_43a4b87c, screenshot MA & MTTR Slide 3): zona
// SUCCESS (hijau) sebelumnya SEMUA clamp rata ke 100% begitu value >= good —
// unit yg baru lewat good (mis. MA 94,41%) tampak SAMA PANJANG dgn unit yg
// nyaris sempurna (mis. MA 99,47%). Sekarang hijau pakai skala GOODNESS:
// 0% persis di titik good (clamp min 4%), 100% di ceiling nilai terbaik per
// metrik (MA: literal 100 krn alami 0-100%; MTTFS/MTBS: 2x good, simetris
// dgn cara non-hijau pakai good sbg skala; MTTR: floor alami 0 jam, terbalik).
function successGoodness(metricKey, value, good) {
  if (metricKey === 'ma') return ((value - good) / (100 - good)) * 100;
  if (metricKey === 'mttfs' || metricKey === 'mtbs') {
    const ceiling = good * 2;
    return ((value - good) / (ceiling - good)) * 100;
  }
  if (metricKey === 'mttr') return ((good - value) / good) * 100; // arah terbalik, floor=0
  return 100;
}
// KOREKSI owner (16 Des 2026, GANTIKAN severity |v-bad|/bad dari t_ed4fbb73):
// ditemukan zona WARNING & ERROR lama bisa INKONSISTEN satu sama lain — satu
// value warning yg hampir masuk merah bisa tampil LEBIH PANJANG drpd value
// error yg baru saja lebih buruk dari bad (bukti: MTTR warning 7,9jam -> lama
// 96,7%, error 8,1jam (lebih buruk) -> lama cuma 1,25%). Sekarang SELURUH
// rentang non-hijau (warning+error, warna tetap ditentukan ambang bad spt
// biasa via resolveMetricStatus) pakai SATU formula badness kontinu, `good`
// SATU-SATUNYA titik referensi skala (bukan bad) — monoton: makin jauh dari
// good ke arah buruk, makin panjang, TIDAK PEDULI itu warning atau error.
function badness(metricKey, value, good, bad) {
  const inverted = good < bad; // MTTR: value tinggi = buruk
  return inverted ? ((value - good) / good) * 100 : ((good - value) / good) * 100;
}
export function metricBarPercent(metricKey, value, unit) {
  const v = typeof value === 'number' && Number.isFinite(value) ? value : null;
  if (v === null) return 0;
  const t = metricThresholds(metricKey, unit);
  if (!t) return 0;
  const { bad, good } = t;
  const inverted = good < bad;
  const isGreen = inverted ? v <= good : v >= good;
  if (isGreen) {
    const goodness = successGoodness(metricKey, v, good);
    return Math.max(4, Math.min(100, goodness));
  }
  const b = badness(metricKey, v, good, bad);
  return Math.max(4, Math.min(100, b));
}

// resolveRowUnit: satuan tampil PER-BARIS (owner t_b1b4fc7e) — MA selalu '%',
// MTTR selalu 'jam' (HE & DT sama persis), MTTFS/MTBS BACA field `unit` dari
// row BE ('km' jika data km valid, 'jam' kalau fallback — baik HE maupun DT).
// HE tidak kirim field unit (selalu jam) -> default 'jam' kalau field absen.
export function resolveRowUnit(metric, item) {
  if (metric.unit === '%') return '%';
  if (metric.key === 'mttr') return 'jam';
  return item?.unit === 'km' ? 'km' : 'jam';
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
