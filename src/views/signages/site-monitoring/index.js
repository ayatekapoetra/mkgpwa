'use client';

// SITEMON-001: Site Monitoring Panel Redesign
// Konten: Daily hourly chart (auto-rotate ore/ob), Equipment & Spare Part (4 donuts),
// Solar Keluar & Stock (2 KPI), Fleet Status Board (pit pagination auto-rotate),
// Live Alert marquee (auto-generated dari fleet data).
// Layout (SITEMON-001 FIX R3 — proporsi dikoreksi sesuai docs/prd/site-monitoring-mockup.html final):
// Row 1 (flex 1 1 60% tinggi grid): Daily chart 58% lebar | Equipment+Solar side-col 42% lebar
//   (side-col: Equipment flex:1 isi sisa tinggi, Solar height:150px tetap).
// Row 2 (flex 1 1 40% tinggi grid): Fleet Status Board 70% lebar | Live Alert 30% lebar.

import Box from '@mui/material/Box';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha, useTheme } from '@mui/material/styles';
import { useEffect, useMemo, useState } from 'react';
import moment from 'moment';
import 'moment/locale/id';
import { localDate } from 'views/operational/mining/fleet-assignment/shared';

import {
  useGetSiteMonitoringHeStatus,
  useGetSiteMonitoringStandbyHeDetail,
  useGetSiteMonitoringDumpTruckStatus,
  useGetSiteMonitoringStandbyDtDetail,
  useGetSiteMonitoringFuelSummary,
  useGetSiteMonitoringFleetStatus,
  useGetSiteMonitoringFilterOptions
} from 'api/site-monitoring';

import DailyProductionCard from './components/DailyProductionCard';
import EquipmentCard from './components/EquipmentCard';
import SolarCard from './components/SolarCard';
import FleetStatusBoardCard from './components/FleetStatusBoardCard';
import LiveAlertCard from './components/LiveAlertCard';
import ViewModeSwitcher from 'components/ViewModeSwitcher';

moment.locale('id');

export default function SiteMonitoringPanel() {
  const theme = useTheme();
  const dark = theme.palette.mode === 'dark';
  const surfaceColor = dark ? alpha('#000', 0.4) : alpha('#fff', 0.08);
  const tones = theme.palette;
  // DailyProductionCard -> HourlySlide (reuse dari production-monitoring/components/Slides.js)
  // butuh bundle ui.{tones,surface,muted,strong,onBar,dark} (ui.tones NESTED), BUKAN theme.palette
  // flat seperti `tones` di atas. Bundle ini sama persis dgn useUi() production-monitoring/index.js
  // supaya kontrak Slides.js konsisten (defect ui.tones.* serupa DEFECT-1, ditemukan saat audit fix).
  const dailyUi = useMemo(
    () => ({
      dark,
      tones: {
        primary: theme.palette.primary.main,
        info: theme.palette.info.main,
        success: theme.palette.success.main,
        warning: theme.palette.warning.main,
        error: theme.palette.error.main,
        divider: dark ? '#35516a' : theme.palette.divider
      },
      canvas: dark ? '#07111d' : theme.palette.background.default,
      surface: dark ? '#0c1a29' : theme.palette.background.paper,
      muted: dark ? '#91a4b7' : theme.palette.text.secondary,
      strong: dark ? '#f5f9fc' : theme.palette.text.primary,
      onBar: dark ? '#07111d' : '#ffffff',
      border: dark ? '#21394f' : theme.palette.divider,
      btnBorder: dark ? '#35516a' : '#9fb3c4',
      dotOff: dark ? '#26405a' : '#c3d0db'
    }),
    [theme, dark]
  );

  // FILTER STATE
  const filterOptions = useGetSiteMonitoringFilterOptions();
  // DEFECT-3 FIX: default date_ops = localDate() (pola sama production-monitoring/index.js:122).
  // Sebelumnya '' -> Boolean('') selalu false di DailyProductionCard -> fetch tidak pernah jalan
  // di signage device tanpa interaksi user (macet "Memuat data..." selamanya).
  const [filters, setFilters] = useState({ date_ops: localDate(), area: '', penyewa_id: '', shift_id: '', lokasi_site_id: '', lokasi_pit_id: '' });

  // Data hooks — semua menerima filter params (kecuali Solar di v1, tapi tetap dikirim untuk future-compat)
  const heStatus = useGetSiteMonitoringHeStatus(filters);
  const standbyHeDetail = useGetSiteMonitoringStandbyHeDetail(filters);
  const dtStatus = useGetSiteMonitoringDumpTruckStatus(filters);
  const standbyDtDetail = useGetSiteMonitoringStandbyDtDetail(filters);
  const fuelSummary = useGetSiteMonitoringFuelSummary(filters);
  const fleetStatus = useGetSiteMonitoringFleetStatus(filters);

  // TIMING: update labels untuk Live Alert
  const [lastUpdateTime, setLastUpdateTime] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setLastUpdateTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  const updatedLabel = useMemo(() => {
    const ago = Math.floor((new Date() - lastUpdateTime) / 1000);
    if (ago < 60) return 'just now';
    if (ago < 3600) return `${Math.floor(ago / 60)}m ago`;
    return `${Math.floor(ago / 3600)}h ago`;
  }, [lastUpdateTime]);

  // Helper: format tanggal filter untuk tampilan
  const dateLabel = filters.date_ops ? moment(filters.date_ops, 'YYYY-MM-DD').format('dddd, D MMM') : 'Today';

  return (
    <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column', minHeight: 0, bgcolor: dark ? '#000' : '#f5f5f5', p: 1 }}>
      {/* HEADER */}
      <Stack direction="row" spacing={1} justifyContent="space-between" alignItems="center" sx={{ flexShrink: 0, pb: 1, minHeight: 0 }}>
        <Stack direction="row" spacing={1} alignItems="center" sx={{ flex: 1, minWidth: 0 }}>
          <Typography sx={{ fontSize: 18, fontWeight: 900, letterSpacing: 1.2, whiteSpace: 'nowrap' }}>
            🏗️ SITE MONITORING
          </Typography>
          <Typography color="text.secondary" sx={{ fontSize: 11, fontWeight: 700, whiteSpace: 'nowrap' }}>
            {dateLabel}
          </Typography>
        </Stack>

        <Stack direction="row" spacing={0.5} sx={{ flexShrink: 0 }}>
          <Select
            value={filters.date_ops || ''}
            onChange={(e) => setFilters((p) => ({ ...p, date_ops: e.target.value }))}
            size="small"
            sx={{ width: 120, fontSize: 10 }}
          >
            <MenuItem value={localDate()}>Hari Ini</MenuItem>
            <MenuItem value={moment().subtract(1, 'day').format('YYYY-MM-DD')}>Kemarin</MenuItem>
            <MenuItem value={moment().subtract(7, 'day').format('YYYY-MM-DD')}>7 Hari Lalu</MenuItem>
          </Select>

          <Select value={filters.area || ''} onChange={(e) => setFilters((p) => ({ ...p, area: e.target.value }))} size="small" sx={{ width: 110, fontSize: 10 }}>
            <MenuItem value="">Semua Area</MenuItem>
            {filterOptions.areas.map((a) => (
              <MenuItem key={a} value={a}>
                {a}
              </MenuItem>
            ))}
          </Select>

          <Select value={filters.shift_id || ''} onChange={(e) => setFilters((p) => ({ ...p, shift_id: e.target.value }))} size="small" sx={{ width: 90, fontSize: 10 }}>
            <MenuItem value="">Semua Shift</MenuItem>
            {filterOptions.shifts.map((s) => (
              <MenuItem key={s.id} value={s.id}>
                {s.shift_name}
              </MenuItem>
            ))}
          </Select>
          <ViewModeSwitcher />
        </Stack>
      </Stack>

      {/* ROW 1 (flex 1 1 60% tinggi grid, sesuai mockup): Daily (58%) + Equipment/Solar side-col (42%) */}
      <Box sx={{ flex: '1 1 60%', minHeight: 0, mb: 1, display: 'grid', gridTemplateColumns: '58% 1fr', gap: 1 }}>
        {/* Daily Chart */}
        <Box sx={{ minWidth: 0, border: '1px solid', borderColor: 'divider', borderRadius: 1.5, bgcolor: surfaceColor, overflow: 'hidden' }}>
          <DailyProductionCard filters={filters} ui={dailyUi} surfaceColor={surfaceColor} />
        </Box>

        {/* Equipment + Solar (vertical stack, side-col mockup: equip flex:1, solar height:150px tetap) */}
        <Stack spacing={1} sx={{ minHeight: 0 }}>
          {/* Equipment */}
          <Box sx={{ flex: 1, minHeight: 0, border: '1px solid', borderColor: 'divider', borderRadius: 1.5, bgcolor: surfaceColor, overflow: 'hidden' }}>
            <EquipmentCard
              heStatus={heStatus.heStatus}
              dtStatus={dtStatus.dumpTruckStatus}
              standbyHeDetail={standbyHeDetail.standbyHeDetail}
              standbyDtDetail={standbyDtDetail.standbyDtDetail}
              loading={heStatus.loading || dtStatus.loading}
              error={heStatus.error || dtStatus.error}
              surfaceColor={surfaceColor}
            />
          </Box>

          {/* Solar — height 150px tetap sesuai mockup (.solar-card{height:150px}) */}
          <Box sx={{ flex: '0 0 auto', height: 150, border: '1px solid', borderColor: 'divider', borderRadius: 1.5, bgcolor: surfaceColor, p: 1 }}>
            <SolarCard fuelSummary={fuelSummary.fuelSummary} loading={fuelSummary.loading} error={fuelSummary.error} surfaceColor={surfaceColor} tones={tones} />
          </Box>
        </Stack>
      </Box>

      {/* ROW 2 (flex 1 1 40% tinggi grid, sesuai mockup): Fleet Status Board (70%) + Live Alert (30%) */}
      <Box sx={{ flex: '1 1 40%', minHeight: 0, display: 'grid', gridTemplateColumns: '70% 1fr', gap: 1 }}>
        {/* Fleet Status Board */}
        <Box sx={{ minWidth: 0, border: '1px solid', borderColor: 'divider', borderRadius: 1.5, bgcolor: surfaceColor, overflow: 'hidden', minHeight: 0 }}>
          <Box sx={{ height: '100%', p: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
            <FleetStatusBoardCard rows={fleetStatus.fleetStatus || []} ui={tones} />
          </Box>
        </Box>

        {/* Live Alert */}
        <Box sx={{ minWidth: 0, border: '1px solid', borderColor: 'divider', borderRadius: 1.5, bgcolor: surfaceColor, overflow: 'hidden', minHeight: 0 }}>
          <Box sx={{ height: '100%', p: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
            <LiveAlertCard rows={fleetStatus.fleetStatus || []} updatedLabel={updatedLabel} />
          </Box>
        </Box>
      </Box>

      {/* FOOTER */}
      <Stack direction="row" spacing={1} sx={{ pt: 1, flexShrink: 0 }}>
        <Typography color="text.secondary" sx={{ fontSize: 9 }}>
          SITEMON-001: Daily production hourly · HE/DT equipment & spare parts · Solar Keluar & Stock · Fleet Status Board per lokasi · Live Alert
        </Typography>
      </Stack>
    </Box>
  );
}
