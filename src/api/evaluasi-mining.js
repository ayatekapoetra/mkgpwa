// EVALMINING-001: adapter data Dashboard Evaluasi Mining.
// KONTRAK TARGET (belum ada — BE kartu t_6e5862ed): GET /panel/evaluasi-mining/summary?area&pit&start_date&stop_date.
// Sampai endpoint itu selesai, hook ini mengembalikan FIXTURE (lihat fixtures.js, angka PRD §9
// AC-03..07) TANPA memanggil jaringan sama sekali — ini sengaja (menghindari 404 palsu/noise di
// console & smoke test). Begitu BE selesai: ganti badan useEvaluasiMiningSummary() untuk
// memanggil useSWR([url, opts], fetcher, ...) persis pola useMiningDashboard (api/mining-dashboard.js),
// dan hapus isFixture dari hasil. Komponen pemanggil (index.js) SUDAH disusun menerima bentuk
// { data, loading, error, isFixture } yang sama persis dari kedua mode, supaya swap ini tidak
// mengubah JSX sama sekali.

import { useMemo } from 'react';
import {
  FIXTURE_KPI,
  FIXTURE_GRADE_PROFIT_LOSS,
  FIXTURE_PIT_PROFIT_LOSS,
  FIXTURE_SR_ROWS,
  FIXTURE_SR_TOTAL,
  FIXTURE_FILTER_OPTIONS,
  buildFixtureDailySeries
} from 'views/signages/evaluasi-mining/fixtures';
import { dateRange } from 'views/signages/evaluasi-mining/transform';

export function useEvaluasiMiningFilterOptions() {
  // TODO wire-up: ganti dgn /public/cabang/list (area) + master pit aktif, pola sama
  // useMiningDashboardFilterOptions (api/mining-dashboard.js).
  return { areas: FIXTURE_FILTER_OPTIONS.areas, pits: FIXTURE_FILTER_OPTIONS.pits, loading: false, error: null };
}

export function useEvaluasiMiningSummary(filters) {
  const dailySeries = useMemo(() => buildFixtureDailySeries(dateRange(filters.start_date, filters.stop_date)), [filters.start_date, filters.stop_date]);

  return useMemo(
    () => ({
      data: {
        period: { start_date: filters.start_date, stop_date: filters.stop_date },
        kpi: FIXTURE_KPI,
        grade_profit_loss: FIXTURE_GRADE_PROFIT_LOSS,
        pit_profit_loss: FIXTURE_PIT_PROFIT_LOSS,
        sr_rows: FIXTURE_SR_ROWS,
        sr_total: FIXTURE_SR_TOTAL,
        daily: dailySeries
      },
      loading: false,
      error: null,
      isFixture: true
    }),
    [filters.start_date, filters.stop_date, dailySeries]
  );
}
