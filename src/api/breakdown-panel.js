import useSWR from 'swr';
import { useMemo } from 'react';
import { fetcher } from 'utils/axios';

// BRKDWN-REFRESH-001 — kontrak API FINAL dari BE (kartu t_f28ddabf, commit
// 328bcc69, origin/PakdeStaging). Query params global: startdate/stopdate
// (YYYY-MM-DD), area, penyewa_id, cabang_id (semua opsional).
export const endpoints = {
  statusSnapshot: '/maintenance/signages/breakdown/status-snapshot',
  top10He: '/maintenance/signages/breakdown/top10-he',
  top10Dt: '/maintenance/signages/breakdown/top10-dt',
  trendMonthly: '/maintenance/signages/breakdown/breakdown-trend-monthly',
  repairTimeDistribution: '/maintenance/signages/breakdown/repair-time-distribution',
  dailyRootCause: '/maintenance/signages/breakdown/daily-root-cause',
  dtReadiness: '/maintenance/signages/breakdown/dt-readiness'
};

const SWR_CONFIG = { revalidateIfStale: false, revalidateOnFocus: false, revalidateOnReconnect: false, shouldRetryOnError: false };

// Same option sources as Mining Dashboard (reuse pola, bukan fitur baru):
// Area diturunkan dari cabang publik; Penyewa dari list publik penyewa.
// `sites` (daftar cabang) dipakai sbg filter lokal Slide 6/7 (cabang_id).
export function useBreakdownPanelFilterOptions() {
  const config = { revalidateOnFocus: false, shouldRetryOnError: false };
  const penyewa = useSWR(['/public/penyewa/list', { skipOfflineQueue: true }], fetcher, config);
  const cabang = useSWR(['/public/cabang/list', { skipOfflineQueue: true }], fetcher, config);
  const branches = Array.isArray(cabang.data?.rows) ? cabang.data.rows : [];
  return {
    areas: [...new Set(branches.filter((item) => item.aktif === 'Y' && item.area).map((item) => item.area))].sort(),
    sites: branches.filter((item) => item.aktif === 'Y'),
    penyewa: Array.isArray(penyewa.data?.rows) ? penyewa.data.rows : [],
    loading: penyewa.isLoading || cabang.isLoading,
    error: penyewa.error || cabang.error
  };
}

function cleanParams(params) {
  const out = {};
  Object.entries(params || {}).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') out[k] = v; });
  return out;
}
function useBreakdownQuery(endpoint, params, enabled = true) {
  const query = new URLSearchParams(cleanParams(params)).toString();
  const { data, error, isLoading, isValidating, mutate } = useSWR(enabled ? [`${endpoint}?${query}`, { skipOfflineQueue: true, timeout: 30000 }] : null, fetcher, SWR_CONFIG);
  return useMemo(() => ({ data, error, isLoading, isValidating, mutate }), [data, error, isLoading, isValidating, mutate]);
}

// Slide 1 (AC-02, AC-03): HANYA stopdate (startDate tidak dikirim/diabaikan).
export function useBreakdownStatusSnapshot({ stopDate, area, penyewaId, cabangId } = {}) {
  return useBreakdownQuery(endpoints.statusSnapshot, { stopdate: stopDate, area, penyewa_id: penyewaId, cabang_id: cabangId }, Boolean(stopDate));
}

// Slide 2 & 3 (AC-05): agregasi startdate..stopdate. category: 'HE' | 'DT'.
export function useBreakdownTop10Metrics({ startDate, stopDate, area, penyewaId, cabangId, category } = {}) {
  const endpoint = category === 'DT' ? endpoints.top10Dt : endpoints.top10He;
  return useBreakdownQuery(endpoint, { startdate: startDate, stopdate: stopDate, area, penyewa_id: penyewaId, cabang_id: cabangId }, Boolean(startDate && stopDate));
}

// Slide 4 (AC-07): reuse endpoint existing breakdown-trend-monthly, logika data
// tidak berubah — hanya tipe chart (area/line) yang berubah di komponen FE.
export function useBreakdownTrendMonthly({ area, penyewaId } = {}) {
  return useBreakdownQuery(endpoints.trendMonthly, { area, penyewa_id: penyewaId }, true);
}

// Slide 5 (AC-08): reuse endpoint existing repair-time-distribution apa adanya.
export function useBreakdownRepairTimeDistribution({ area, penyewaId } = {}) {
  return useBreakdownQuery(endpoints.repairTimeDistribution, { area, penyewa_id: penyewaId }, true);
}

// Slide 6 (AC-09): filter "Jenis Alat" 6 pilihan (revisi owner 16 Des 2026,
// kartu t_533fce42). Kirim HANYA SALAH SATU param — tiretype ATAU
// equipment_type (mutually exclusive) — JANGAN kirim `ctg` lagi (BE
// menentukan kategori DT/HE otomatis dari param ini). Filter Site (cabang_id)
// DIHAPUS. Tanpa param apapun -> BE fallback DT 12 Roda (backward-compat).
export function useBreakdownDailyRootCause({ startDate, stopDate, tiretype, equipmentType } = {}) {
  return useBreakdownQuery(
    endpoints.dailyRootCause,
    { startdate: startDate, stopdate: stopDate, tiretype: equipmentType ? undefined : tiretype, equipment_type: equipmentType },
    Boolean(startDate && stopDate)
  );
}

// Slide 7 (AC-10): Running/Breakdown/Unknown + Readiness% per hari. Sama
// aturan filter Jenis Alat dgn Slide 6 (lihat komentar di atas).
export function useBreakdownDtReadiness({ startDate, stopDate, tiretype, equipmentType } = {}) {
  return useBreakdownQuery(
    endpoints.dtReadiness,
    { startdate: startDate, stopdate: stopDate, tiretype: equipmentType ? undefined : tiretype, equipment_type: equipmentType },
    Boolean(startDate && stopDate)
  );
}

export const breakdownPanelErrorMessage = (error) =>
  error?.diagnostic?.message || error?.response?.data?.diagnostic?.message || error?.message || 'Gagal memuat data panel Breakdown. Periksa koneksi dan filter.';
