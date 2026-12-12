import useSWR from 'swr';
import { fetcher } from 'utils/axios';
import { decodeSummary } from 'views/signages/mining-dashboard/miningDashboardTransform';

// Same Site Monitoring option sources, isolated adapter exposes failures without
// changing the existing panel hook or requesting unused shift data.
export function useMiningDashboardFilterOptions() {
  const config = { revalidateOnFocus: false, shouldRetryOnError: false };
  const penyewa = useSWR(['/public/penyewa/list', { skipOfflineQueue: true }], fetcher, config);
  const cabang = useSWR(['/public/cabang/list', { skipOfflineQueue: true }], fetcher, config);
  const branches = Array.isArray(cabang.data?.rows) ? cabang.data.rows : [];
  return {
    areas: [...new Set(branches.filter((item) => item.aktif === 'Y' && item.area).map((item) => item.area))].sort(),
    penyewa: Array.isArray(penyewa.data?.rows) ? penyewa.data.rows : [],
    loading: penyewa.isLoading || cabang.isLoading,
    error: penyewa.error || cabang.error
  };
}

export const MINING_DASHBOARD_REFRESH_MS = 60000;
export const miningDashboardErrorMessage = (error) => error?.diagnostic?.message || error?.response?.data?.diagnostic?.message || error?.message || 'Gagal memuat Mining Dashboard. Periksa koneksi dan izin baca Laporan Fuel.';
export async function miningDashboardFetcher(args) {
  return decodeSummary(await fetcher(args));
}
export function useMiningDashboard(filters) {
  const query = new URLSearchParams(filters).toString();
  return useSWR(filters.date ? [`/api/panel/mining-dashboard/summary?${query}`, { skipOfflineQueue: true, timeout: 30000 }] : null, miningDashboardFetcher, {
    refreshInterval: MINING_DASHBOARD_REFRESH_MS,
    revalidateOnFocus: false,
    keepPreviousData: false,
    shouldRetryOnError: false
  });
}
