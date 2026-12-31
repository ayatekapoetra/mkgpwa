// EVALMINING-001-FE-10 (instruksi owner persis, lanjutan FE-9: "Pada running text tersebut kamu
// narasikan data dan informasi pada masing-masing page"). Ticker Page 1 Mobile (LiveAlertTicker)
// diperluas dari HANYA 1 slide ringkasan KPI menjadi 5 SLIDE bergantian, SATU SLIDE PER HALAMAN
// KONTEN berikutnya (Page 2..6) — pola PERSIS site-monitoring/runningTextNarrative.js: fungsi
// murni (tanpa React), TIDAK fetch data sendiri, terima data yang SUDAH di-fetch oleh
// index.js/MobileEvaluasiMiningView.js (props data/filters/kpi/profitPositive, TIDAK fetch ulang).
//
// Urutan slide (TETAP, sesuai urutan halaman konten AC1):
//   1. Page 2 — KPI (Profit/Pendapatan/Biaya/Volume Produksi) — isi lama tickerText (FE-9)
//      dipertahankan APA ADANYA, hanya ditambah info Volume Produksi supaya selaras dgn 4 kartu
//      KPI Page 2 (instruksi AC1 eksplisit sebut 4 metrik ini).
//   2. Page 3 — Profit/Loss per Jenis Muatan (data.grade_profit_loss): grade untung terbesar &
//      rugi terbesar.
//   3. Page 4 — Profit/Loss per Lokasi Pit (data.pit_profit_loss): pola sama, label pit via
//      shortenCategoryLabel (transform.js, konsisten FE-8).
//   4. Page 5 — Stripping Ratio (data.sr_rows/data.sr_total): SR Total & pit SR tertinggi/terendah.
//   5. Page 6 — Diagram Harian (data.daily): total Pemasukan vs Pengeluaran periode berjalan +
//      hari dgn Profit/Loss harian paling ekstrem (positif & negatif).
//
// Data section null/undefined (belum selesai fetch) -> "Memuat ..." (pola sama runningTextNarrative
// site-monitoring), BUKAN crash/undefined. Array kosong (sudah fetch, memang tidak ada data) ->
// kalimat "Tidak ada data..." (beda dari "Memuat...", sama prinsip slide5LocationNarrative sana).

import { fmtRpShort, fmtNum, fmtRatio, fmtDateShort, shortenCategoryLabel } from './transform';

function slide1Kpi({ filters, kpi, profitPositive }) {
  if (!kpi) return 'Memuat ringkasan KPI...';
  const profitAbs = fmtRpShort(Math.abs(kpi.profit || 0));
  // Volume Produksi = kuantitas MT (bukan Rupiah) — pakai fmtNum+" MT", KONSISTEN dgn KpiCard
  // Page 2 (MobileEvaluasiMiningView.js: `${fmtNum(kpi.volume_produksi)} MT`), BUKAN fmtRpShort.
  return (
    `${profitPositive ? 'PROFIT' : 'RUGI'} ${profitAbs} dari Pendapatan ${fmtRpShort(kpi.total_pendapatan)} \u00b7 ` +
    `Biaya ${fmtRpShort(kpi.total_biaya)} \u00b7 Volume Produksi ${fmtNum(kpi.volume_produksi)} MT \u2014 ` +
    `Periode ${filters?.start_date} s/d ${filters?.stop_date}`
  );
}

// Ambil item dgn value numerik terbesar & terkecil dari list {label, value}. null/undefined value
// (R10: tidak ada aktivitas) di-exclude, bukan dipaksa 0 — konsisten pola fixtures/transform.
function numericItems(list) {
  return (list || []).filter((i) => i && i.value !== null && i.value !== undefined && Number.isFinite(Number(i.value)));
}

function slide2GradeProfitLoss(data) {
  if (data === null || data === undefined) return 'Memuat profit/loss per jenis muatan...';
  const items = numericItems(data.grade_profit_loss);
  if (!items.length) return 'PROFIT/LOSS JENIS MUATAN \u2014 Tidak ada data untuk filter ini.';

  const ranked = [...items].sort((a, b) => b.value - a.value);
  const top = ranked[0];
  const bottom = ranked[ranked.length - 1];

  const parts = [];
  if (top.value > 0) parts.push(`${top.grade} untung terbesar ${fmtRpShort(top.value)}`);
  if (bottom !== top && bottom.value < 0) parts.push(`${bottom.grade} rugi terbesar ${fmtRpShort(bottom.value)}`);
  if (!parts.length) parts.push(`${top.grade} ${fmtRpShort(top.value)}`);

  return `PROFIT/LOSS JENIS MUATAN \u2014 ${parts.join(' \u00b7 ')}`;
}

function slide3PitProfitLoss(data) {
  if (data === null || data === undefined) return 'Memuat profit/loss per lokasi pit...';
  const items = numericItems(data.pit_profit_loss);
  if (!items.length) return 'PROFIT/LOSS LOKASI PIT \u2014 Tidak ada data untuk filter ini.';

  const ranked = [...items].sort((a, b) => b.value - a.value);
  const top = ranked[0];
  const bottom = ranked[ranked.length - 1];

  const parts = [];
  if (top.value > 0) parts.push(`${shortenCategoryLabel(top.pit)} untung terbesar ${fmtRpShort(top.value)}`);
  if (bottom !== top && bottom.value < 0) parts.push(`${shortenCategoryLabel(bottom.pit)} rugi terbesar ${fmtRpShort(bottom.value)}`);
  if (!parts.length) parts.push(`${shortenCategoryLabel(top.pit)} ${fmtRpShort(top.value)}`);

  return `PROFIT/LOSS LOKASI PIT \u2014 ${parts.join(' \u00b7 ')}`;
}

function slide4StrippingRatio({ sr_rows: srRows, sr_total: srTotal }) {
  if (srRows === null || srRows === undefined) return 'Memuat ringkasan stripping ratio...';
  const rows = (Array.isArray(srRows) ? srRows : []).filter((r) => r && r.sr !== null && r.sr !== undefined && Number.isFinite(Number(r.sr)));
  if (!rows.length && !srTotal) return 'STRIPPING RATIO \u2014 Tidak ada data untuk filter ini.';

  const parts = [];
  if (srTotal && srTotal.sr !== null && srTotal.sr !== undefined) parts.push(`Total SR ${fmtRatio(srTotal.sr)}`);
  if (rows.length) {
    const ranked = [...rows].sort((a, b) => b.sr - a.sr);
    const highest = ranked[0];
    const lowest = ranked[ranked.length - 1];
    parts.push(`${shortenCategoryLabel(highest.pit)} SR tertinggi ${fmtRatio(highest.sr)}`);
    if (lowest !== highest) parts.push(`${shortenCategoryLabel(lowest.pit)} SR terendah ${fmtRatio(lowest.sr)}`);
  }
  if (!parts.length) return 'STRIPPING RATIO \u2014 Tidak ada data untuk filter ini.';

  return `STRIPPING RATIO \u2014 ${parts.join(' \u00b7 ')}`;
}

function slide5DailyDiagram(daily) {
  if (daily === null || daily === undefined) return 'Memuat diagram harian...';
  const rows = Array.isArray(daily) ? daily : [];
  if (!rows.length) return 'DIAGRAM HARIAN \u2014 Tidak ada data untuk filter ini.';

  const totalIncome = rows.reduce((sum, r) => sum + (Number(r.income) || 0), 0);
  const totalOutcome = rows.reduce((sum, r) => sum + (Number(r.outcome) || 0), 0);

  const withProfit = rows.filter((r) => r.profit !== null && r.profit !== undefined && Number.isFinite(Number(r.profit)));
  let extremePart = '';
  if (withProfit.length) {
    const ranked = [...withProfit].sort((a, b) => b.profit - a.profit);
    const best = ranked[0];
    const worst = ranked[ranked.length - 1];
    const bits = [];
    if (best.profit > 0) bits.push(`profit harian tertinggi ${fmtDateShort(best.date)} (${fmtRpShort(best.profit)})`);
    if (worst !== best && worst.profit < 0) bits.push(`rugi harian terbesar ${fmtDateShort(worst.date)} (${fmtRpShort(worst.profit)})`);
    if (bits.length) extremePart = ` \u00b7 ${bits.join(' \u00b7 ')}`;
  }

  return `DIAGRAM HARIAN \u2014 Total Pemasukan ${fmtRpShort(totalIncome)} vs Pengeluaran ${fmtRpShort(totalOutcome)}${extremePart}`;
}

/**
 * @param {object} input
 * @param {object} input.data hasil useEvaluasiMiningSummary (sudah di-fetch di index.js), berisi
 *   grade_profit_loss/pit_profit_loss/sr_rows/sr_total/daily.
 * @param {object} input.filters filters state (area/pit/start_date/stop_date).
 * @param {object} input.kpi kpi object (total_pendapatan/total_biaya/profit/volume_produksi/...).
 * @param {boolean} input.profitPositive kpi.profit >= 0.
 * @returns {string[]} selalu 5 string, urutan TETAP mengikuti urutan Page 2..6.
 */
export function buildEvaluasiMiningRunningTextSlides({ data, filters, kpi, profitPositive } = {}) {
  return [
    slide1Kpi({ filters, kpi, profitPositive }),
    slide2GradeProfitLoss(data),
    slide3PitProfitLoss(data),
    slide4StrippingRatio(data || {}),
    slide5DailyDiagram(data?.daily)
  ];
}
