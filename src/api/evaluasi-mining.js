// EVALMINING-001-FE-2: adapter data Dashboard Evaluasi Mining — wired ke endpoint NYATA
// GET /api/panel/evaluasi-mining/summary?area&pit&start_date&stop_date (BE commit c04e97a8,
// kartu t_6e5862ed). Pola sama useMiningDashboard (api/mining-dashboard.js): useSWR + fetcher +
// decoder yang memvalidasi amplop { diagnostic, rows } sebelum dipakai komponen.
//
// Kontrak BE (EvaluasiMiningCalc.assemble): rows.kpi.{total_hasil_rp,total_biaya_rp,
// profit_loss_rp,volume_produksi_mt,target_produksi_mt,pct_capaian}, rows.profit_loss_per_jenis_muatan
// [{grade,volume_mt,hasil_rp,biaya_rp,profit_loss_rp}], rows.profit_loss_per_pit
// [{pit,hasil_rp,biaya_rp,profit_loss_rp}], rows.stripping_ratio.{rows,total} (OB/Ore mt + sr +
// pct_saprolit/pct_limonit + hasil/biaya/profit_loss_rp), rows.diagram_harian
// [{date,income_rp,outcome_rp,profit_loss_rp}], rows.biaya_per_grade_pending (R5 — flag BE: biaya
// per grade belum ada mapping kegiatan->BLOK, SEMENTARA selalu "-").
//
// R10 (pembagi 0/data kosong -> "-"): BE mengirim string literal '-' untuk nilai yang belum/tidak
// bisa dihitung (bukan 0/null). decodeEvaluasiMiningSummary() MENORMALKAN semua nilai '-' tsb jadi
// `null` sebelum diteruskan ke komponen (ProfitLossBarCard/KpiCard sudah dibangun menerima `null`
// sbg "tidak ada nilai" dan merender "-" tanpa bar/crash — lihat fixtures lama yang juga memakai
// `null` utk Ore Low/Ore V.Low). JANGAN biarkan string '-' lolos ke komponen: beberapa helper (mis.
// fmtRp) memperlakukan string non-numerik sbg 0 lewat Number(), bukan "-".
//
// EVALMINING-001-FE-3 (kartu t_69f2c39b): Area/Pit filter OPTIONS di-wire ke master ASLI,
// menggantikan fixture "Area 1"/"Area 2". REUSE endpoint existing (tidak ada endpoint BE baru):
// - Area = DISTINCT mas_cabangs.area (grup regional, mis. MORUT/BUPES — BUKAN nama sub-cabang)
//   dari /public/ritase/signage/cabang-area-list (SignageController.cabangAreaList, sudah join
//   pro_ritase_pits aktif='Y' -> mas_cabangs, jadi otomatis hanya area dgn aktivitas mining nyata
//   — diverifikasi di DB staging: MORUT/BUPES/SULSEL, BUKAN KONUT1/KONAWE/dll yg tidak ada ritase).
// - Pit = mas_lokasikerja.nama (type='PIT', aktif='Y') dari /public/lokasi-kerja/list, difilter
//   `?area=<area terpilih>` (param ini sudah didukung service, whereHas cabang.area) supaya hanya
//   pit yg relevan dgn area terpilih; saat belum ada area dipilih, filter client-side ke pit yg
//   berada di salah satu area mining (hasil query 1) supaya tidak menampilkan pit cabang non-mining.
// Kontrak query param BE summary (EvaluasiMiningService.js): `area` dicocokkan ke mas_cabangs.area
// (string, bukan cabang_id), `pit` dicocokkan ke mas_lokasikerja.nama via LIKE — jadi FE cukup
// kirim nilai `area`/`nama` apa adanya, tidak perlu konversi ke id.

import useSWR from 'swr';
import { fetcher } from 'utils/axios';

const FILTER_OPTIONS_SWR_CONFIG = { revalidateOnFocus: false, shouldRetryOnError: false };

export function useEvaluasiMiningFilterOptions(selectedArea) {
  const areaList = useSWR(['/public/ritase/signage/cabang-area-list', { skipOfflineQueue: true }], fetcher, FILTER_OPTIONS_SWR_CONFIG);
  const pitQuery = selectedArea ? `?area=${encodeURIComponent(selectedArea)}` : '';
  const pitList = useSWR([`/public/lokasi-kerja/list${pitQuery}`, { skipOfflineQueue: true }], fetcher, FILTER_OPTIONS_SWR_CONFIG);

  const areaRows = Array.isArray(areaList.data?.rows) ? areaList.data.rows : [];
  const areas = [...new Set(areaRows.map((row) => row.area).filter(Boolean))].sort();

  const pitRows = Array.isArray(pitList.data?.rows) ? pitList.data.rows : [];
  const relevantAreas = selectedArea ? [selectedArea] : areas;
  const pits = [
    ...new Set(
      pitRows
        .filter((row) => row.type === 'PIT' && relevantAreas.includes(row.area))
        .map((row) => row.nama)
        .filter(Boolean)
    )
  ].sort();

  return { areas, pits, loading: areaList.isLoading || pitList.isLoading, error: areaList.error || pitList.error };
}

/** R10: samakan sentinel BE ('-' / non-angka) jadi `null` supaya komponen tidak perlu tahu bentuk mentah BE. */
function nullableNumber(value) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function mapSrRow(row) {
  if (!row) return null;
  return {
    pit: row.pit,
    ob: nullableNumber(row.ob_mt) ?? 0,
    ore_high: nullableNumber(row.ore_high_mt) ?? 0,
    ore_low: nullableNumber(row.ore_low_mt) ?? 0,
    limonit: nullableNumber(row.limonit_mt) ?? 0,
    ore_vlow: nullableNumber(row.ore_vlow_mt) ?? 0,
    // sr/saprolit_pct/limonit_pct dibiarkan apa adanya ('-' string ATAU number): fmtRatio/fmtPct
    // (transform.js) sudah memperlakukan nilai non-finite (termasuk '-') sbg "-" dgn benar.
    sr: row.sr,
    saprolit_pct: row.pct_saprolit,
    limonit_pct: row.pct_limonit
  };
}

// EVALMINING-001-FE-4: gabungkan diagram_harian (income/outcome/profit, sudah ada) dengan
// biaya_breakdown_harian (BE kartu t_e3b54a1c, field per hari: tanggal, sewa_rp, solar_rp,
// standby_rp, overhead_rp, lainnya_rp, sparepart_rp, total_rp) by TANGGAL -> satu baris `daily`
// per tanggal berisi { date, income, outcome, profit, biaya:{...,total} } dipakai DailyComboChart
// utk stacked bar. Komponen BE SELALU angka (0 default, bukan '-'/null — lihat
// EvaluasiMiningCalc.computeBiayaBreakdownHarian), jadi nullableNumber(...) ?? 0 di sini aman
// dan tidak menyamarkan data hilang jadi "-" (beda dgn kpi/grade yang memang pakai sentinel '-').
//
// EVALMINING-001-FE-14 (keputusan final owner 1 Jan 2027, chart jadi 7 komponen): field
// sewa_rp dipecah BE-17 (t_30e2676c, SHA cf80b98c) jadi sewa_he_rp + sewa_dt_rp -> di-map jadi
// DUA key terpisah sewaHe/sewaDt (sewa_rp lama tetap ada di response sbg backward-compat, tidak
// dipakai lagi di sini). total tetap dari total_rp BE (sudah termasuk HE+DT, lihat AC5 — tidak
// ada double-count krn BE yg menjumlahkan, bukan FE).
function mergeDailyWithBiayaBreakdown(diagramHarian, biayaBreakdownHarian) {
  const breakdownByDate = new Map((biayaBreakdownHarian || []).map((item) => [item.tanggal, item]));
  return (diagramHarian || []).map((item) => {
    const b = breakdownByDate.get(item.date);
    return {
      date: item.date,
      income: nullableNumber(item.income_rp),
      outcome: nullableNumber(item.outcome_rp),
      profit: nullableNumber(item.profit_loss_rp),
      biaya: {
        sewaHe: nullableNumber(b?.sewa_he_rp) ?? 0,
        sewaDt: nullableNumber(b?.sewa_dt_rp) ?? 0,
        solar: nullableNumber(b?.solar_rp) ?? 0,
        sparepart: nullableNumber(b?.sparepart_rp) ?? 0,
        standby: nullableNumber(b?.standby_rp) ?? 0,
        overhead: nullableNumber(b?.overhead_rp) ?? 0,
        lainnya: nullableNumber(b?.lainnya_rp) ?? 0,
        total: nullableNumber(b?.total_rp) ?? 0
      }
    };
  });
}

/** Memvalidasi amplop { diagnostic, rows } dan menormalkan bentuk BE -> bentuk yang dipakai komponen. */
export function decodeEvaluasiMiningSummary(payload) {
  if (payload?.diagnostic?.error) {
    throw new Error(payload?.diagnostic?.message || 'Gagal memuat Dashboard Evaluasi Mining.');
  }
  const rows = payload?.rows;
  if (!rows || rows.contract_version !== 1 || !rows.kpi || !rows.stripping_ratio || !rows.filters) {
    throw new Error('Respons Dashboard Evaluasi Mining tidak sesuai kontrak.');
  }
  const kpi = rows.kpi || {};
  return {
    period: { start_date: rows.filters.start_date, stop_date: rows.filters.stop_date },
    kpi: {
      total_pendapatan: nullableNumber(kpi.total_hasil_rp),
      total_biaya: nullableNumber(kpi.total_biaya_rp),
      profit: nullableNumber(kpi.profit_loss_rp),
      volume_produksi: nullableNumber(kpi.volume_produksi_mt),
      volume_target: nullableNumber(kpi.target_produksi_mt),
      volume_capaian_pct: nullableNumber(kpi.pct_capaian)
    },
    // R5: biaya_per_grade_pending:true dari BE -> profit_loss_rp per grade selalu '-' -> null di
    // sini -> ProfitLossBarCard merender baris "-" tanpa bar (bukan error/crash).
    grade_profit_loss: (rows.profit_loss_per_jenis_muatan || []).map((item) => ({ grade: item.grade, value: nullableNumber(item.profit_loss_rp) })),
    pit_profit_loss: (rows.profit_loss_per_pit || []).map((item) => ({ pit: item.pit, value: nullableNumber(item.profit_loss_rp) })),
    sr_rows: (rows.stripping_ratio.rows || []).map(mapSrRow),
    sr_total: mapSrRow(rows.stripping_ratio.total),
    daily: mergeDailyWithBiayaBreakdown(rows.diagram_harian, rows.biaya_breakdown_harian),
    biayaPerGradePending: !!rows.biaya_per_grade_pending,
    biayaModelPending: !!rows.biaya_model_pending,
    // EVALMINING-001-FE-4 (kartu t_972dad18): breakdown per komponen biaya/hari utk stacked bar
    // chart "Biaya Harian" (BE kartu t_e3b54a1c, EvaluasiMiningCalc.assemble() field
    // biaya_breakdown_harian/biaya_breakdown_model_pending). Komponen OPSIONAL -> 0 (BUKAN null)
    // selama model-nya belum lengkap (lihat biayaBreakdownModelPending di bawah), konsisten dgn BE.
    biayaBreakdownModelPending: !!rows.biaya_breakdown_model_pending,
    // EVALMINING-001-FE-22 (koreksi owner 1 Jan 2027 WITA): "Seharusnya harian, tapi hasilnya
    // akumulasi bulanan (month to date)" -- Page 8 HARUS 1 batang per HARI, PERSIS granularity
    // Page 6/7 (diagram_harian/biaya_breakdown_harian), BUKAN 1 batang per periode bulan (FE-21
    // SALAH INTERPRETASI, field & konsep itu dihapus total). BE-21 (t_24dcc967, SHA 079a163f)
    // RESTRUKTURISASI response: field FE-21 `overhead_breakdown_periods` (array per periode
    // bulan) SUDAH DIHAPUS (tidak ada backward-compat), diganti `overhead_breakdown_harian`
    // (1 entri per TANGGAL filter, REUSE spreadMonthlyLump per kelompok, SAMA dates[] dgn
    // diagram_harian/biaya_breakdown_harian): [{tanggal, items:[{kelompok,nilai_rp,urutan_tampil}]}].
    // Di-map jadi array `overheadHarian` camelCase -- SELALU 1 elemen per tanggal dalam rentang
    // filter (AC4: hari tanpa data overhead -> items:[] TAPI entri tanggalnya TETAP ada, TIDAK
    // di-skip, supaya sumbu tanggal di chart tetap lengkap konsisten Page 6). Item tiap hari
    // di-sort by urutanTampil scr defensif (sama pola lama, BE sudah ORDER BY tapi FE tidak boleh
    // asumsikan urutan response tetap terjaga).
    overheadHarian: (rows.overhead_breakdown_harian || []).map((hari) => ({
      tanggal: hari.tanggal,
      items: (hari.items || [])
        .map((item) => ({
          kelompok: item.kelompok,
          nilaiRp: nullableNumber(item.nilai_rp) ?? 0,
          urutanTampil: nullableNumber(item.urutan_tampil) ?? 0
        }))
        .sort((a, b) => a.urutanTampil - b.urutanTampil)
    }))
  };
}

export const evaluasiMiningErrorMessage = (error) =>
  error?.diagnostic?.message || error?.response?.data?.diagnostic?.message || error?.message || 'Gagal memuat Dashboard Evaluasi Mining. Periksa koneksi dan izin akses.';

async function evaluasiMiningFetcher(args) {
  return decodeEvaluasiMiningSummary(await fetcher(args));
}

function buildQuery(filters) {
  const params = new URLSearchParams();
  if (filters.area) params.set('area', filters.area);
  if (filters.pit) params.set('pit', filters.pit);
  if (filters.start_date) params.set('start_date', filters.start_date);
  if (filters.stop_date) params.set('stop_date', filters.stop_date);
  return params.toString();
}

export function useEvaluasiMiningSummary(filters) {
  const query = buildQuery(filters);
  const url = `/api/panel/evaluasi-mining/summary${query ? `?${query}` : ''}`;
  const ready = Boolean(filters?.start_date && filters?.stop_date);
  const swr = useSWR(ready ? [url, { skipOfflineQueue: true, timeout: 30000 }] : null, evaluasiMiningFetcher, {
    revalidateOnFocus: false,
    keepPreviousData: false,
    shouldRetryOnError: false
  });

  return { data: swr.data, loading: swr.isLoading, error: swr.error, isFixture: false };
}
