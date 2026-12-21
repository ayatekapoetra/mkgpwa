import useSWR from 'swr';
import { useMemo } from 'react';
import { fetcher } from 'utils/axios';

export const endpoints = {
  production: '/public/ritase/signage/site-monitoring/production',
  heStatus: '/public/signage/site-monitoring/he-status',
  standbyHeDetail: '/public/signage/site-monitoring/standby-he-detail',
  dumpTruckStatus: '/public/signage/site-monitoring/dump-truck-status',
  standbyDtDetail: '/public/signage/site-monitoring/standby-dt-detail',
  prStatus: '/public/signage/site-monitoring/pr-status',
  poStockStatus: '/public/signage/site-monitoring/po-stock-status',
  manPower: '/public/signage/site-monitoring/man-power',
  dailyAttendance: '/public/signage/site-monitoring/daily-attendance',
  // SITEMON-001 (3.4-3.6): endpoint publik baru (BE kartu t_f8428fd4, verifikasi PM 21-Dec 20:33 WITA).
  // fuelSummary aggregates all fuel_branches (tidak filter v1); fleetStatus & fleetStatusSummary
  // memanggil FleetAssignmentService.matrix()/summary() sama /panel/fleet-monitoring. Params:
  // area, lokasi_site_id, shift_id, date_ops, ctgunit, status, search.
  fuelSummary: '/public/signage/site-monitoring/fuel-summary',
  fleetStatus: '/public/signage/site-monitoring/fleet-status',
  fleetStatusSummary: '/public/signage/site-monitoring/fleet-status-summary',
  // SITEMON-001 FIX (DEFECT-2): wrapper publik tanpa auth utk DailyProductionCard. Reuse
  // ProductionMonitoringService.summary() (BE kartu t_d0a25931, commit 58da5044), response
  // SAMA PERSIS struktur dgn /production-monitoring/summary (prodmonTransform.js reuse).
  productionSummary: '/public/signage/site-monitoring/production-summary',
  penyewa: '/public/penyewa/list',
  shifts: '/public/shift/list',
  cabang: '/public/cabang/list'
};

export const useGetSiteMonitoringProduction = (params, refreshInterval = 3 * 60 * 1000) => {
  const query = new URLSearchParams(
    Object.entries(params || {}).filter(([, value]) => value !== undefined && value !== null && value !== '')
  ).toString();
  const url = query ? `${endpoints.production}?${query}` : endpoints.production;
  const { data, isLoading, error, isValidating, mutate } = useSWR([url, { skipAuthRedirect: true }], fetcher, {
    refreshInterval,
    revalidateIfStale: false,
    revalidateOnFocus: false,
    revalidateOnReconnect: false
  });

  return useMemo(
    () => ({
      production: data?.rows || null,
      loading: isLoading,
      error,
      validating: isValidating,
      mutate
    }),
    [data, isLoading, error, isValidating, mutate]
  );
};

export const useGetSiteMonitoringHeStatus = (params, refreshInterval = 3 * 60 * 1000) => {
  const query = new URLSearchParams(
    Object.entries(params || {}).filter(([, value]) => value !== undefined && value !== null && value !== '')
  ).toString();
  const url = query ? `${endpoints.heStatus}?${query}` : endpoints.heStatus;
  const { data, isLoading, error, isValidating, mutate } = useSWR([url, { skipAuthRedirect: true }], fetcher, {
    refreshInterval,
    revalidateIfStale: false,
    revalidateOnFocus: false,
    revalidateOnReconnect: false
  });

  return useMemo(
    () => ({
      heStatus: data?.rows || null,
      loading: isLoading,
      error,
      validating: isValidating,
      mutate
    }),
    [data, isLoading, error, isValidating, mutate]
  );
};

export const useGetSiteMonitoringStandbyHeDetail = (params, refreshInterval = 3 * 60 * 1000) => {
  const query = new URLSearchParams(
    Object.entries(params || {}).filter(([, value]) => value !== undefined && value !== null && value !== '')
  ).toString();
  const url = query ? `${endpoints.standbyHeDetail}?${query}` : endpoints.standbyHeDetail;
  const { data, isLoading, error, isValidating, mutate } = useSWR([url, { skipAuthRedirect: true }], fetcher, {
    refreshInterval,
    revalidateIfStale: false,
    revalidateOnFocus: false,
    revalidateOnReconnect: false
  });

  return useMemo(
    () => ({
      standbyHeDetail: data?.rows || null,
      loading: isLoading,
      error,
      validating: isValidating,
      mutate
    }),
    [data, isLoading, error, isValidating, mutate]
  );
};

export const useGetSiteMonitoringDumpTruckStatus = (params, refreshInterval = 3 * 60 * 1000) => {
  const query = new URLSearchParams(
    Object.entries(params || {}).filter(([, value]) => value !== undefined && value !== null && value !== '')
  ).toString();
  const url = query ? `${endpoints.dumpTruckStatus}?${query}` : endpoints.dumpTruckStatus;
  const { data, isLoading, error, isValidating, mutate } = useSWR([url, { skipAuthRedirect: true }], fetcher, {
    refreshInterval,
    revalidateIfStale: false,
    revalidateOnFocus: false,
    revalidateOnReconnect: false
  });

  return useMemo(
    () => ({
      dumpTruckStatus: data?.rows || null,
      loading: isLoading,
      error,
      validating: isValidating,
      mutate
    }),
    [data, isLoading, error, isValidating, mutate]
  );
};

export const useGetSiteMonitoringStandbyDtDetail = (params, refreshInterval = 3 * 60 * 1000) => {
  const query = new URLSearchParams(
    Object.entries(params || {}).filter(([, value]) => value !== undefined && value !== null && value !== '')
  ).toString();
  const url = query ? `${endpoints.standbyDtDetail}?${query}` : endpoints.standbyDtDetail;
  const { data, isLoading, error, isValidating, mutate } = useSWR([url, { skipAuthRedirect: true }], fetcher, {
    refreshInterval,
    revalidateIfStale: false,
    revalidateOnFocus: false,
    revalidateOnReconnect: false
  });

  return useMemo(
    () => ({
      standbyDtDetail: data?.rows || null,
      loading: isLoading,
      error,
      validating: isValidating,
      mutate
    }),
    [data, isLoading, error, isValidating, mutate]
  );
};

export const useGetSiteMonitoringPrStatus = (params, refreshInterval = 3 * 60 * 1000) => {
  const query = new URLSearchParams(
    Object.entries({ date_ops: params?.date_ops, area: params?.area }).filter(
      ([, value]) => value !== undefined && value !== null && value !== ''
    )
  ).toString();
  const url = query ? `${endpoints.prStatus}?${query}` : endpoints.prStatus;
  const { data, isLoading, error, isValidating, mutate } = useSWR([url, { skipAuthRedirect: true }], fetcher, {
    refreshInterval,
    revalidateIfStale: false,
    revalidateOnFocus: false,
    revalidateOnReconnect: false
  });

  return useMemo(
    () => ({
      prStatus: data?.rows || null,
      loading: isLoading,
      error,
      validating: isValidating,
      mutate
    }),
    [data, isLoading, error, isValidating, mutate]
  );
};

export const useGetSiteMonitoringPoStockStatus = (params, refreshInterval = 3 * 60 * 1000) => {
  const query = new URLSearchParams(
    Object.entries({ date_ops: params?.date_ops, area: params?.area }).filter(
      ([, value]) => value !== undefined && value !== null && value !== ''
    )
  ).toString();
  const url = query ? `${endpoints.poStockStatus}?${query}` : endpoints.poStockStatus;
  const { data, isLoading, error, isValidating, mutate } = useSWR([url, { skipAuthRedirect: true }], fetcher, {
    refreshInterval,
    revalidateIfStale: false,
    revalidateOnFocus: false,
    revalidateOnReconnect: false
  });

  return useMemo(
    () => ({
      poStockStatus: data?.rows || null,
      loading: isLoading,
      error,
      validating: isValidating,
      mutate
    }),
    [data, isLoading, error, isValidating, mutate]
  );
};

export const useGetSiteMonitoringFilterOptions = () => {
  const swrOptions = {
    revalidateIfStale: false,
    revalidateOnFocus: false,
    revalidateOnReconnect: false
  };
  const { data: penyewaData, isLoading: penyewaLoading } = useSWR([endpoints.penyewa, { skipAuthRedirect: true }], fetcher, swrOptions);
  const { data: shiftData, isLoading: shiftsLoading } = useSWR([endpoints.shifts, { skipAuthRedirect: true }], fetcher, swrOptions);
  const { data: cabangData, isLoading: cabangLoading } = useSWR([endpoints.cabang, { skipAuthRedirect: true }], fetcher, swrOptions);

  return useMemo(
    () => {
      const cabang = Array.isArray(cabangData?.rows) ? cabangData.rows : [];
      const areas = [...new Set(cabang.filter((item) => item.aktif === 'Y' && item.area).map((item) => item.area))].sort();
      return {
        penyewa: Array.isArray(penyewaData?.rows) ? penyewaData.rows : [],
        shifts: Array.isArray(shiftData?.rows) ? shiftData.rows : [],
        areas,
        loading: penyewaLoading || shiftsLoading || cabangLoading
      };
    },
    [penyewaData, shiftData, cabangData, penyewaLoading, shiftsLoading, cabangLoading]
  );
};

export const useGetManPowerPerSite = (params, refreshInterval = 3 * 60 * 1000) => {
  const query = new URLSearchParams(
    Object.entries({
      date_ops: params?.date_ops,
      area: params?.area,
      penyewa_id: params?.penyewa_id,
      shift_id: params?.shift_id
    }).filter(
      ([, value]) => value !== undefined && value !== null && value !== ''
    )
  ).toString();
  const url = query ? `${endpoints.manPower}?${query}` : endpoints.manPower;
  const { data, isLoading, error, isValidating, mutate } = useSWR([url, { skipAuthRedirect: true }], fetcher, {
    refreshInterval,
    revalidateIfStale: false,
    revalidateOnFocus: false,
    revalidateOnReconnect: false
  });

  return useMemo(() => {
    const rows = data?.rows;
    return {
      manPower: rows
        ? {
            total: Number(rows.total || 0),
            unit: rows.unit || 'Person',
            siteGroups: Array.isArray(rows.siteGroups) ? rows.siteGroups : []
          }
        : null,
      loading: isLoading,
      error,
      validating: isValidating,
      mutate
    };
  }, [data, isLoading, error, isValidating, mutate]);
};

export const useGetDailyAttendance = (params, refreshInterval = 3 * 60 * 1000) => {
  const query = new URLSearchParams(
    Object.entries({ date_ops: params?.date_ops, area: params?.area }).filter(
      ([, value]) => value !== undefined && value !== null && value !== ''
    )
  ).toString();
  const url = query ? `${endpoints.dailyAttendance}?${query}` : endpoints.dailyAttendance;
  const { data, isLoading, error, isValidating, mutate } = useSWR([url, { skipAuthRedirect: true }], fetcher, {
    refreshInterval,
    revalidateIfStale: false,
    revalidateOnFocus: false,
    revalidateOnReconnect: false
  });

  return useMemo(() => {
    const rows = data?.rows;
    return {
      dailyAttendance: rows ? (Array.isArray(rows.items) ? rows.items : []) : null,
      totalKaryawan: rows ? Number(rows.total_karyawan || 0) : null,
      loading: isLoading,
      error,
      validating: isValidating,
      mutate
    };
  }, [data, isLoading, error, isValidating, mutate]);
};

// SITEMON-001 (3.4): Solar Keluar & Stock. v1 TIDAK ikut filter Area/Penyewa oleh desain
// BE (fuel_branches terpisah dari mas_cabangs) — lihat PRD §3.7 koreksi pasca-audit BA
// (t_a08c33ff) & komentar PM. BE endpoint ready (commit 2c4dc104 PM verifikasi 21-Dec 20:33 WITA).
export const useGetSiteMonitoringFuelSummary = (params, refreshInterval = 3 * 60 * 1000) => {
  const query = new URLSearchParams(
    Object.entries({ date_ops: params?.date_ops, area: params?.area, penyewa_id: params?.penyewa_id }).filter(
      ([, value]) => value !== undefined && value !== null && value !== ''
    )
  ).toString();
  const url = query ? `${endpoints.fuelSummary}?${query}` : endpoints.fuelSummary;
  const { data, isLoading, error, isValidating, mutate } = useSWR([url, { skipAuthRedirect: true }], fetcher, {
    refreshInterval,
    revalidateIfStale: false,
    revalidateOnFocus: false,
    revalidateOnReconnect: false
  });

  return useMemo(() => {
    const rows = data?.rows;
    return {
      fuelSummary: rows
        ? {
            dispensingTodayLiter: Number(rows.dispensing_today_liter || 0),
            stockTotalLiter: Number(rows.stock_total_liter || 0),
            stockByTank: Array.isArray(rows.stock_by_tank) ? rows.stock_by_tank : [],
            filterApplied: Boolean(rows.site_filter_applied) // BY DESIGN false di v1
          }
        : null,
      loading: isLoading,
      error,
      validating: isValidating,
      mutate
    };
  }, [data, isLoading, error, isValidating, mutate]);
};

// SITEMON-001 (3.5): Fleet Status Board — wrapper publik (BE kartu t_f8428fd4, endpoint ready,
// PM verifikasi 21-Dec 20:33 WITA). Response: rows array of unit matrix (sama struktur
// fleet-monitoring panel). Params: area, lokasi_site_id, shift_id, date_ops, ctgunit, status, search.
export const useGetSiteMonitoringFleetStatus = (params, refreshInterval = 15000) => {
  const query = new URLSearchParams(
    Object.entries({
      date_ops: params?.date_ops,
      area: params?.area,
      shift_id: params?.shift_id,
      lokasi_site_id: params?.lokasi_site_id,
      ctgunit: params?.ctgunit,
      status: params?.status,
      search: params?.search
    }).filter(([, value]) => value !== undefined && value !== null && value !== '')
  ).toString();
  const url = query ? `${endpoints.fleetStatus}?${query}` : endpoints.fleetStatus;
  const { data, isLoading, error, isValidating, mutate } = useSWR([url, { skipAuthRedirect: true }], fetcher, {
    refreshInterval,
    revalidateIfStale: false,
    revalidateOnFocus: false,
    revalidateOnReconnect: false
  });

  return useMemo(() => {
    const rows = data?.rows;
    const list = Array.isArray(rows) ? rows : Array.isArray(rows?.data) ? rows.data : Array.isArray(rows?.rows) ? rows.rows : [];
    return {
      fleetStatus: rows ? list : null,
      loading: isLoading,
      error,
      validating: isValidating,
      mutate
    };
  }, [data, isLoading, error, isValidating, mutate]);
};

// SITEMON-001 (3.6/Live Alert): Fleet Status Board ringkasan (count per status).
// Endpoint terpisah untuk optimasi (tidak perlu semua unit matrix, hanya summary),
// tapi Live Alert bisa juga dihitung dari fleetStatus rows langsung via liveAlert.js.
export const useGetSiteMonitoringFleetStatusSummary = (params, refreshInterval = 15000) => {
  const query = new URLSearchParams(
    Object.entries({
      date_ops: params?.date_ops,
      area: params?.area,
      shift_id: params?.shift_id,
      lokasi_site_id: params?.lokasi_site_id,
      ctgunit: params?.ctgunit,
      status: params?.status
    }).filter(([, value]) => value !== undefined && value !== null && value !== '')
  ).toString();
  const url = query ? `${endpoints.fleetStatusSummary}?${query}` : endpoints.fleetStatusSummary;
  const { data, isLoading, error, isValidating, mutate } = useSWR([url, { skipAuthRedirect: true }], fetcher, {
    refreshInterval,
    revalidateIfStale: false,
    revalidateOnFocus: false,
    revalidateOnReconnect: false
  });

  return useMemo(() => {
    const rows = data?.rows;
    return {
      fleetStatusSummary: rows
        ? {
            beroperasi: Number(rows.beroperasi || 0),
            standby: Number(rows.standby || 0),
            breakdown: Number(rows.breakdown || 0),
            nostatus: Number(rows.nostatus || 0),
            total: Number(rows.total || 0)
          }
        : null,
      loading: isLoading,
      error,
      validating: isValidating,
      mutate
    };
  }, [data, isLoading, error, isValidating, mutate]);
};

// SITEMON-001 FIX (DEFECT-2): Daily Production — endpoint publik tanpa auth, reuse logic
// yang sama dgn /production-monitoring/summary (ProductionMonitoringService.summary(), BE
// commit 58da5044). Response SAMA PERSIS strukturnya -> prodmonTransform.normalizeSummary()
// bisa dipakai apa adanya tanpa perubahan (raw.rows ?? raw sudah fleksibel).
export const useGetSiteMonitoringProductionSummary = (params, enabled = true, refreshInterval = 60000) => {
  const query = new URLSearchParams(
    Object.entries({ date_ops: params?.date_ops, area: params?.area, penyewa_id: params?.penyewa_id }).filter(
      ([, value]) => value !== undefined && value !== null && value !== ''
    )
  ).toString();
  const baseUrl = query ? `${endpoints.productionSummary}?${query}` : endpoints.productionSummary;
  const url = enabled ? baseUrl : null;
  const { data, isLoading, error, isValidating, mutate } = useSWR(url ? [url, { skipAuthRedirect: true }] : null, fetcher, {
    refreshInterval,
    revalidateOnFocus: false,
    revalidateOnReconnect: true,
    keepPreviousData: true
  });

  return useMemo(() => ({ raw: data, loading: isLoading, error, validating: isValidating, mutate }), [data, isLoading, error, isValidating, mutate]);
};
