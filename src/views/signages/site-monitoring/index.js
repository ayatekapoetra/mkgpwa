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
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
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

  // SITEMON-001 FIX R7 (FIX 2): border 'divider' MUI dark mode default ≈rgba(255,255,255,0.12) nyaris tak
  // terlihat di kartu TV gelap. Naikkan opacity + boxShadow inset tipis (pola sama persis dgn Panel di
  // production-monitoring/components/Slides.js baris 32-36) — diterapkan KONSISTEN ke SEMUA 5 kartu
  // (Daily, Equipment, Solar, Fleet Status Board, Live Alert), tidak beda-beda treatment antar kartu.
  const cardBorderSx = {
    border: '1px solid',
    borderColor: dark ? alpha(theme.palette.common.white, 0.18) : 'divider',
    boxShadow: dark ? `inset 0 1px 0 ${alpha(theme.palette.common.white, 0.08)}` : 'none'
  };

  return (
    <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column', minHeight: 0, bgcolor: dark ? '#000' : '#f5f5f5', p: 1 }}>
      {/* HEADER — konsep disamakan dengan Mining Dashboard (lihat views/signages/mining-dashboard/index.js:53-86):
          badge bulat + eyebrow label + title/subtitle di kiri, filter row TextField select di kanan.
          Filter pakai <TextField select label="..."> (bukan <Select> polos) supaya floating label selalu
          tampil — ini sekaligus FIX bug dropdown Area/Shift tampil kosong (zero-width space) saat value=''. */}
      <Stack
        component="header"
        direction={{ xs: 'column', lg: 'row' }}
        spacing={1}
        justifyContent="space-between"
        alignItems={{ lg: 'center' }}
        sx={{ flexShrink: 0, borderBottom: '1px solid', borderColor: 'divider', pb: 1, mb: 1 }}
      >
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Box
            role="img"
            aria-label="Logo Site Monitoring"
            sx={{
              width: 38,
              height: 38,
              border: '2px solid',
              borderColor: 'info.main',
              borderRadius: 2,
              display: 'grid',
              placeItems: 'center',
              color: 'info.main',
              fontSize: 13,
              fontWeight: 900,
              boxShadow: `0 0 18px ${alpha(theme.palette.info.main, 0.25)}`
            }}
          >
            SM
          </Box>
          <Box>
            <Typography color="primary.main" sx={{ fontSize: 10, letterSpacing: 2, fontWeight: 800 }}>INTEGRATED CONTROL ROOM</Typography>
            <Typography component="h1" sx={{ fontSize: 'clamp(16px, 2.2vh, 24px)', fontWeight: 900 }}>SITE MONITORING</Typography>
            <Typography color="text.secondary" sx={{ fontSize: 12 }}>Hari Ini: {dateLabel} · WITA</Typography>
          </Box>
        </Stack>

        {/* SITEMON-001 FIX R7 (FIX 1): tambah Penyewa + Reporting Date (sebelumnya cuma quick-select
            "Periode"). Area/Shift SEBELUMNYA overlap label<->value karena TextField select dgn
            SelectProps.displayEmpty=true + value='' tidak auto-shrink label MUI (beda dgn mining-dashboard
            yang default value='all' non-empty sehingga shrink otomatis) — fix: InputLabelProps shrink
            eksplisit di semua select bervalue bisa kosong (Area/Shift/Penyewa baru). */}
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          <TextField
            select
            size="small"
            label="Periode"
            value={filters.date_ops || ''}
            onChange={(e) => setFilters((p) => ({ ...p, date_ops: e.target.value }))}
            sx={{ minWidth: 130 }}
          >
            <MenuItem value={localDate()}>Hari Ini</MenuItem>
            <MenuItem value={moment().subtract(1, 'day').format('YYYY-MM-DD')}>Kemarin</MenuItem>
            <MenuItem value={moment().subtract(7, 'day').format('YYYY-MM-DD')}>7 Hari Lalu</MenuItem>
          </TextField>

          {/* Reporting Date — override manual tanggal tunggal, field terpisah dari "Periode" (shortcut),
              keduanya sinkron karena sama-sama menulis filters.date_ops. */}
          <TextField
            size="small"
            type="date"
            label="Reporting Date"
            value={filters.date_ops || ''}
            onChange={(e) => setFilters((p) => ({ ...p, date_ops: e.target.value }))}
            InputLabelProps={{ shrink: true }}
            inputProps={{ max: localDate() }}
            sx={{ minWidth: 170, colorScheme: dark ? 'dark' : 'light' }}
          />

          <TextField
            select
            size="small"
            label="Area"
            value={filters.area || ''}
            onChange={(e) => setFilters((p) => ({ ...p, area: e.target.value }))}
            SelectProps={{ displayEmpty: true }}
            InputLabelProps={{ shrink: true }}
            sx={{ minWidth: 140 }}
          >
            <MenuItem value="">Semua Area</MenuItem>
            {filterOptions.areas.map((a) => (
              <MenuItem key={a} value={a}>
                {a}
              </MenuItem>
            ))}
          </TextField>

          {/* Penyewa — datanya sudah ada di filterOptions.penyewa & filters.penyewa_id (dikirim ke API
              via DailyProductionCard) tapi SEBELUMNYA tidak ada dropdown sama sekali. */}
          <TextField
            select
            size="small"
            label="Penyewa"
            value={filters.penyewa_id || ''}
            onChange={(e) => setFilters((p) => ({ ...p, penyewa_id: e.target.value }))}
            disabled={filterOptions.loading}
            SelectProps={{ displayEmpty: true }}
            InputLabelProps={{ shrink: true }}
            sx={{ minWidth: 155, maxWidth: 260 }}
          >
            <MenuItem value="">Semua Penyewa</MenuItem>
            {filterOptions.penyewa.map((item) => (
              <MenuItem key={item.id} value={String(item.id)}>
                {item.nama || item.initial || `Penyewa ${item.id}`}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            select
            size="small"
            label="Shift"
            value={filters.shift_id || ''}
            onChange={(e) => setFilters((p) => ({ ...p, shift_id: e.target.value }))}
            SelectProps={{ displayEmpty: true }}
            InputLabelProps={{ shrink: true }}
            sx={{ minWidth: 120 }}
          >
            <MenuItem value="">Semua Shift</MenuItem>
            {filterOptions.shifts.map((s) => (
              <MenuItem key={s.id} value={s.id}>
                {s.shift_name}
              </MenuItem>
            ))}
          </TextField>
          <ViewModeSwitcher />
        </Stack>
      </Stack>

      {/* ROW 1 (flex 1 1 60% tinggi grid, sesuai mockup): Daily (58%) + Equipment/Solar side-col (42%) */}
      <Box sx={{ flex: '1 1 60%', minHeight: 0, mb: 1, display: 'grid', gridTemplateColumns: '58% 1fr', gap: 1 }}>
        {/* Daily Chart */}
        <Box sx={{ minWidth: 0, borderRadius: 1.5, bgcolor: surfaceColor, overflow: 'hidden', ...cardBorderSx }}>
          <DailyProductionCard filters={filters} ui={dailyUi} surfaceColor={surfaceColor} />
        </Box>

        {/* Equipment + Solar (vertical stack, side-col mockup: equip flex:1, solar height:150px tetap) */}
        <Stack spacing={1} sx={{ minHeight: 0 }}>
          {/* Equipment */}
          <Box sx={{ flex: 1, minHeight: 0, borderRadius: 1.5, bgcolor: surfaceColor, overflow: 'hidden', ...cardBorderSx }}>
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
          <Box sx={{ flex: '0 0 auto', height: 150, borderRadius: 1.5, bgcolor: surfaceColor, p: 1, ...cardBorderSx }}>
            <SolarCard fuelSummary={fuelSummary.fuelSummary} loading={fuelSummary.loading} error={fuelSummary.error} surfaceColor={surfaceColor} tones={tones} />
          </Box>
        </Stack>
      </Box>

      {/* ROW 2 (flex 1 1 40% tinggi grid, sesuai mockup): Fleet Status Board (70%) + Live Alert (30%) */}
      <Box sx={{ flex: '1 1 40%', minHeight: 0, display: 'grid', gridTemplateColumns: '70% 1fr', gap: 1 }}>
        {/* Fleet Status Board */}
        <Box sx={{ minWidth: 0, borderRadius: 1.5, bgcolor: surfaceColor, overflow: 'hidden', minHeight: 0, ...cardBorderSx }}>
          <Box sx={{ height: '100%', p: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
            <FleetStatusBoardCard rows={fleetStatus.fleetStatus || []} ui={tones} />
          </Box>
        </Box>

        {/* Live Alert */}
        <Box sx={{ minWidth: 0, borderRadius: 1.5, bgcolor: surfaceColor, overflow: 'hidden', minHeight: 0, ...cardBorderSx }}>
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
