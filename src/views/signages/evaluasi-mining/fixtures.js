// EVALMINING-001: data CONTOH (fixture) — PRD-EVALMINING-001 v1 §9 AC-03..07 (angka referensi
// Excel "Evaluasi Mining" November 2026, periode 1-28/30 Nov 2026 semua area/pit).
// TODO (wire-up): begitu BE kartu t_6e5862ed selesai (GET /panel/evaluasi-mining/summary),
// hapus pemakaian fixture ini di api/evaluasi-mining.js dan panggil endpoint nyata — struktur
// field di bawah ini SUDAH disusun meniru bentuk response yang diharapkan dari endpoint tsb.
// Nilai yang TIDAK eksplisit disebut PRD (mis. breakdown OB/Ore per-pit pada tabel SR) adalah
// ilustrasi internal-konsisten (jumlah = total resmi di AC-03/06), BUKAN hasil query nyata.

export const FIXTURE_PERIOD = { start_date: '2026-11-01', stop_date: '2026-11-28' };

// AC-03
export const FIXTURE_KPI = {
  total_pendapatan: 14618723697.6,
  total_biaya: 14177368854.47,
  profit: 441354843.13,
  volume_produksi: 103550,
  volume_target: 219851,
  volume_capaian_pct: 47.1
};

// AC-04 — Ore Low & Ore V.Low tidak ada aktivitas pada periode referensi -> "-" (R10), bukan 0 dipaksa.
export const FIXTURE_GRADE_PROFIT_LOSS = [
  { grade: 'Ore High', value: -492028520.98 },
  { grade: 'Ore Low', value: null },
  { grade: 'Ore V.Low', value: null },
  { grade: 'Limonit', value: 933383364.11 }
];

// AC-05 — HANYA pit dengan aktivitas (backend sudah exclude pit bernilai 0: Echo/Delta/2A3/2A4).
export const FIXTURE_PIT_PROFIT_LOSS = [
  { pit: '2C1', value: 273772547.46 },
  { pit: 'CITA', value: 84490916.31 },
  { pit: 'EITA', value: 83091379.36 }
];

// AC-06 — Perhitungan SR per lokasi (termasuk pit tanpa profit tapi punya aktivitas OB/Ore: Echo/Delta).
// SR 2C1=1,166 / EITA=1,485 / CITA=0 / Total=2,65 sesuai AC-06; breakdown OB/Ore per baris ilustrasi
// internal-konsisten (Σ Ore grade = 103.550 MT = Volume Produksi AC-03, Σ OB & Total SR cocok AC-06).
const srRowsRaw = [
  { pit: '2C1', ob: 58300, ore_high: 30000, ore_low: 0, limonit: 20000, ore_vlow: 0 },
  { pit: 'EITA', ob: 44550, ore_high: 20000, ore_low: 0, limonit: 10000, ore_vlow: 0 },
  { pit: 'CITA', ob: 0, ore_high: 15968, ore_low: 0, limonit: 7582, ore_vlow: 0 },
  { pit: 'Echo', ob: 100000, ore_high: 0, ore_low: 0, limonit: 0, ore_vlow: 0 },
  { pit: 'Delta', ob: 71558, ore_high: 0, ore_low: 0, limonit: 0, ore_vlow: 0 }
];

function buildSrRow(row) {
  const ore = row.ore_high + row.ore_low + row.limonit + row.ore_vlow;
  return {
    ...row,
    ore_total: ore,
    sr: ore > 0 ? row.ob / ore : null, // R7: "-" bila Ore = 0
    saprolit_pct: ore > 0 ? (row.ore_high / ore) * 100 : null, // R8
    limonit_pct: ore > 0 ? (row.limonit / ore) * 100 : null
  };
}

export const FIXTURE_SR_ROWS = srRowsRaw.map(buildSrRow);
export const FIXTURE_SR_TOTAL = buildSrRow(
  srRowsRaw.reduce(
    (acc, row) => ({
      pit: 'TOTAL',
      ob: acc.ob + row.ob,
      ore_high: acc.ore_high + row.ore_high,
      ore_low: acc.ore_low + row.ore_low,
      limonit: acc.limonit + row.limonit,
      ore_vlow: acc.ore_vlow + row.ore_vlow
    }),
    { pit: 'TOTAL', ob: 0, ore_high: 0, ore_low: 0, limonit: 0, ore_vlow: 0 }
  )
);

// AC-07 — Diagram Harian 1-30 Nov 2026 (30 titik). Hari 1/24/25 persis sesuai PRD; hari lain
// hasil generator deterministik (pola gelombang) supaya tetap memuat hari profit & hari rugi,
// konsisten dengan R9 (nilai negatif wajib tampil penuh di sumbu Y).
const DAILY_OVERRIDE = {
  '2026-11-01': { income: 492965640, outcome: 404637975 },
  '2026-11-24': { income: 300000000, outcome: 668968082 },
  '2026-11-25': { income: 900000000, outcome: 212376425 }
};

function generateDailyPoint(dateIso, dayIndex) {
  if (DAILY_OVERRIDE[dateIso]) {
    const { income, outcome } = DAILY_OVERRIDE[dateIso];
    return { date: dateIso, income, outcome, profit: income - outcome };
  }
  const income = Math.round(650000000 + 320000000 * Math.sin(dayIndex * 0.52));
  const outcome = Math.round(600000000 + 260000000 * Math.sin(dayIndex * 0.52 + 1.15));
  return { date: dateIso, income, outcome, profit: income - outcome };
}

export function buildFixtureDailySeries(dates) {
  return dates.map((d, i) => generateDailyPoint(d, i + 1));
}

// FIXTURE_FILTER_OPTIONS ("Area 1"/"Area 2") dihapus — kartu t_69f2c39b (EVALMINING-001-FE-3):
// dropdown Area/Pit kini di-wire ke master asli, lihat useEvaluasiMiningFilterOptions()
// di api/evaluasi-mining.js.
