'use client';
import React, { useEffect, useReducer, useState } from 'react';

// MATERIAL - UI
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { alpha, useTheme } from '@mui/material/styles';
import { PresentionChart } from 'iconsax-react';

import { useGetBreakdownTrendMonthly, useGetRepairTimeDistribution } from 'api/breakdown-charts';
import { useBreakdownPanelFilterOptions, useBreakdownStatusSnapshot, useBreakdownTop10Metrics } from 'api/breakdown-panel';
import { INITIAL_PRESENTATION, firstOfMonthWita, presentationReducer, todayWita } from './breakdownPanelTransform';
import { DtReadinessSlide, MonthlyTrendSlide, RepairTimeSlide, RootCauseDailySlide, StatusByCategorySlide, Top10MetricsSlide } from './BreakdownSlides';
import ViewModeSwitcher from 'components/ViewModeSwitcher';

// Urutan FINAL slide (PRD BRKDWN-REFRESH-001 v2 §3).
const titles = [
  'Status Breakdown per Kategori & Status',
  'Top 10 HE Terendah per Kategori Metrik',
  'Top 10 DT Terendah per Kategori Metrik',
  'Monthly Breakdown Trend',
  'Distribusi Waktu Perbaikan',
  'Daily Breakdown Root Cause Analysis',
  'Equipment Readiness'
];

export default function BreakdownScreen() {
  const theme = useTheme();
  const dark = theme.palette.mode === 'dark';
  const options = useBreakdownPanelFilterOptions();
  const [filters, setFilters] = useState({ area: 'all', penyewa: 'all', startDate: firstOfMonthWita(), stopDate: todayWita() });
  const [presentation, dispatch] = useReducer(presentationReducer, INITIAL_PRESENTATION);

  const areaParam = filters.area === 'all' ? undefined : filters.area;
  const penyewaIdParam = filters.penyewa === 'all' ? undefined : filters.penyewa;

  // Slide 1 (AC-03): HANYA stopDate, startDate TIDAK dikirim.
  const statusQuery = useBreakdownStatusSnapshot({ stopDate: filters.stopDate, area: areaParam, penyewaId: penyewaIdParam });
  // Slide 2 & 3 (AC-05): agregasi startDate..stopDate, per kategori.
  const top10HeQuery = useBreakdownTop10Metrics({ startDate: filters.startDate, stopDate: filters.stopDate, area: areaParam, penyewaId: penyewaIdParam, category: 'HE' });
  const top10DtQuery = useBreakdownTop10Metrics({ startDate: filters.startDate, stopDate: filters.stopDate, area: areaParam, penyewaId: penyewaIdParam, category: 'DT' });
  // Slide 4 & 5 (AC-07/AC-08): reuse endpoint existing apa adanya, hanya reposisi.
  const { data: trendMonthlyData, loading: trendMonthlyLoading } = useGetBreakdownTrendMonthly({ area: areaParam, penyewa_id: penyewaIdParam });
  const { data: repairTimeData, loading: repairTimeLoading } = useGetRepairTimeDistribution({ area: areaParam, penyewa_id: penyewaIdParam });

  useEffect(() => {
    if (!presentation.running || presentation.paused) return undefined;
    const timer = window.setInterval(() => dispatch({ type: 'tick' }), 1000);
    return () => window.clearInterval(timer);
  }, [presentation.running, presentation.paused]);

  useEffect(() => {
    const onKey = (event) => {
      if (!presentation.running || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.target?.closest('input, select, textarea, button, [role="combobox"], [contenteditable="true"]')) return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); dispatch({ type: 'go', delta: event.key === 'ArrowLeft' ? -1 : 1 }); }
      if (event.code === 'Space') { event.preventDefault(); dispatch({ type: 'pause' }); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [presentation.running]);

  const setFilter = (key) => (event) => {
    if (event.target.value) setFilters((current) => ({ ...current, [key]: event.target.value }));
  };
  const penyewaLabel = filters.penyewa === 'all' ? 'Semua Penyewa' : options.penyewa.find((item) => String(item.id) === filters.penyewa)?.nama || filters.penyewa;

  return (
    <Box
      component="main"
      sx={{
        height: '100vh',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        boxSizing: 'border-box',
        px: { xs: 1.5, lg: 2.5 },
        pr: { lg: '80px' },
        py: 'clamp(6px, 1vh, 14px)',
        color: 'text.primary',
        background: `radial-gradient(circle at 18% 0, ${alpha(theme.palette.primary.main, 0.14)}, transparent 32%), ${dark ? '#07111d' : theme.palette.background.default}`
      }}
    >
      <Box sx={{ maxWidth: 1920, mx: 'auto', width: '100%', height: '100%', minHeight: 0, display: 'flex', flexDirection: 'column' }}>
        {/* Header & filter (AC-01, AC-02) — identik pola final MINEDASH-001 */}
        <Stack component="header" direction={{ xs: 'column', lg: 'row' }} spacing={1} justifyContent="space-between" alignItems={{ lg: 'center' }} sx={{ flexShrink: 0, borderBottom: '1px solid', borderColor: 'divider', pb: 'clamp(4px, 0.8vh, 12px)', mb: 'clamp(4px, 0.8vh, 12px)' }}>
          <Stack direction="row" spacing={1.5} alignItems="center">
            <Box
              role="img"
              aria-label="Logo Breakdown Dashboard"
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
              BD
            </Box>
            <Box>
              <Typography color="primary.main" sx={{ fontSize: 10, letterSpacing: 2, fontWeight: 800 }}>INTEGRATED CONTROL ROOM</Typography>
              <Typography component="h1" sx={{ fontSize: 'clamp(16px, 2.2vh, 24px)', fontWeight: 900 }}>BREAKDOWN DASHBOARD</Typography>
              <Typography color="text.secondary" sx={{ fontSize: 12 }}>{filters.startDate} s/d {filters.stopDate} · WITA</Typography>
            </Box>
          </Stack>
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            <TextField select size="small" label="Area" value={filters.area} onChange={setFilter('area')} sx={{ minWidth: 140 }}>
              <MenuItem value="all">Semua Area</MenuItem>
              {options.areas.map((area) => <MenuItem key={area} value={area}>{area}</MenuItem>)}
            </TextField>
            <TextField select size="small" label="Penyewa" value={filters.penyewa} onChange={setFilter('penyewa')} disabled={options.loading} sx={{ minWidth: 155, maxWidth: 260 }}>
              <MenuItem value="all">Semua Penyewa</MenuItem>
              {options.penyewa.map((item) => <MenuItem key={item.id} value={String(item.id)}>{item.nama || item.initial || `Penyewa ${item.id}`}</MenuItem>)}
            </TextField>
            <TextField size="small" type="date" label="Start Date" value={filters.startDate} onChange={setFilter('startDate')} InputLabelProps={{ shrink: true }} inputProps={{ max: filters.stopDate }} sx={{ minWidth: 160, colorScheme: dark ? 'dark' : 'light' }} />
            <TextField size="small" type="date" label="Stop Date" value={filters.stopDate} onChange={setFilter('stopDate')} InputLabelProps={{ shrink: true }} inputProps={{ min: filters.startDate, max: todayWita() }} sx={{ minWidth: 160, colorScheme: dark ? 'dark' : 'light' }} />
            <Button
              variant={presentation.running ? 'contained' : 'outlined'}
              color={presentation.running ? 'error' : 'primary'}
              onClick={() => dispatch({ type: presentation.running ? 'stop' : 'start' })}
              startIcon={<PresentionChart size={18} variant="Bold" />}
            >
              {presentation.running ? 'Stop' : 'Start'}
            </Button>
            <ViewModeSwitcher />
          </Stack>
        </Stack>

        <Stack direction="row" alignItems="center" justifyContent="space-between" flexWrap="wrap" useFlexGap sx={{ flexShrink: 0, mb: 'clamp(2px, 0.6vh, 8px)' }}>
          <Box>
            <Typography component="h2" sx={{ fontSize: 'clamp(17px, 2.4vh, 26px)', fontWeight: 900 }}>{titles[presentation.index]}</Typography>
            <Typography color="text.secondary" sx={{ fontSize: 12 }}>Area: {filters.area === 'all' ? 'Semua' : filters.area} · Penyewa: {penyewaLabel}</Typography>
          </Box>
          <Typography color="text.secondary" sx={{ fontSize: 11 }}>Slide {presentation.index + 1} / {titles.length}</Typography>
        </Stack>

        {/* t_8cd26837: padding kecil agar glow box-shadow kartu (blur sampai 70px) tidak
            terpotong oleh overflow:hidden parent. Padding mengurangi area konten (tidak
            menambah ukuran box — height tetap dari flex: 1 1 auto), jadi AC-11 tidak terdampak. */}
        <Box key={presentation.index} sx={{ flex: '1 1 auto', minHeight: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column', p: 'clamp(4px, 1vh, 16px)' }}>
          {presentation.index === 0 && <StatusByCategorySlide query={statusQuery} stopDate={filters.stopDate} />}
          {presentation.index === 1 && <Top10MetricsSlide query={top10HeQuery} category="HE" />}
          {presentation.index === 2 && <Top10MetricsSlide query={top10DtQuery} category="DT" />}
          {presentation.index === 3 && <MonthlyTrendSlide trendMonthlyData={trendMonthlyData} trendMonthlyLoading={trendMonthlyLoading} />}
          {presentation.index === 4 && <RepairTimeSlide repairTimeData={repairTimeData} repairTimeLoading={repairTimeLoading} />}
          {presentation.index === 5 && <RootCauseDailySlide startDate={filters.startDate} stopDate={filters.stopDate} />}
          {presentation.index === 6 && <DtReadinessSlide startDate={filters.startDate} stopDate={filters.stopDate} />}
        </Box>

        <Paper component="footer" variant="outlined" sx={{ flexShrink: 0, mt: 'clamp(4px, 0.8vh, 12px)', p: 1, backgroundImage: 'none' }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" useFlexGap spacing={1}>
            <Typography sx={{ fontSize: 12, minWidth: 230 }}>{!presentation.running ? 'Presentasi berhenti' : presentation.paused ? 'Dijeda' : `Slide berikutnya dalam ${presentation.countdown} detik`}</Typography>
            <Stack direction="row" spacing={1}>
              <Button size="small" variant="outlined" aria-label="Slide sebelumnya" onClick={() => dispatch({ type: 'go', delta: -1 })}>◀</Button>
              <Button size="small" variant="outlined" disabled={!presentation.running} onClick={() => dispatch({ type: 'pause' })}>{presentation.paused ? '▶ Lanjut' : '❚❚ Jeda'}</Button>
              <Button size="small" variant="outlined" aria-label="Slide berikutnya" onClick={() => dispatch({ type: 'go', delta: 1 })}>▶</Button>
            </Stack>
            <Stack direction="row" spacing={0.5} alignItems="center">
              {titles.map((title, index) => (
                <Button key={title} size="small" aria-label={`Slide ${index + 1}: ${title}`} aria-current={index === presentation.index ? 'step' : undefined} variant={index === presentation.index ? 'contained' : 'text'} onClick={() => dispatch({ type: 'go', delta: index - presentation.index })}>
                  {index + 1}
                </Button>
              ))}
              <Typography sx={{ fontSize: 12 }}> / {titles.length}</Typography>
            </Stack>
          </Stack>
        </Paper>
      </Box>
    </Box>
  );
}
