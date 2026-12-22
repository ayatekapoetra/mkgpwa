'use client';

import { useEffect, useMemo, useReducer, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { alpha, useTheme } from '@mui/material/styles';
import { useMiningDashboard, useMiningDashboardFilterOptions, miningDashboardErrorMessage } from 'api/mining-dashboard';
import { INITIAL_PRESENTATION, presentationReducer, scopeWarnings } from './miningDashboardTransform';
import { ProductionSlide, FuelSlide, InventorySlide } from './Slides';
import ViewModeSwitcher from 'components/ViewModeSwitcher';

const titles = ['Production Overview', 'Fuel Consumption & Fuel Ratio', 'Inventory Stock Ore & Barging'];
function todayWita() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Makassar', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}
export default function MiningDashboardScreen() {
  const theme = useTheme();
  const dark = theme.palette.mode === 'dark';
  const options = useMiningDashboardFilterOptions();
  const [filters, setFilters] = useState({ area: 'all', penyewa: 'all', date: todayWita() });
  const [presentation, dispatch] = useReducer(presentationReducer, INITIAL_PRESENTATION);
  const summary = useMiningDashboard(filters);
  // Fail closed on permission/query failure: never show old authorized data as current.
  const data = summary.error ? null : summary.data;
  const warnings = useMemo(() => scopeWarnings(data, filters), [data, filters]);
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
  const penyewaLabel = filters.penyewa === 'all' ? 'Semua penyewa' : options.penyewa.find((item) => String(item.id) === filters.penyewa)?.nama || filters.penyewa;
  return <Box component="main" sx={{ height: '100vh', overflow: 'hidden', display: 'flex', flexDirection: 'column', boxSizing: 'border-box', px: { xs: 1.5, lg: 2.5 }, pr: { lg: '80px' }, py: 'clamp(6px, 1vh, 14px)', color: 'text.primary', background: `radial-gradient(circle at 18% 0, ${alpha(theme.palette.primary.main, 0.14)}, transparent 32%), ${dark ? '#07111d' : theme.palette.background.default}` }}>
    <Box sx={{ maxWidth: 1920, mx: 'auto', width: '100%', height: '100%', minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      <Stack component="header" direction={{ xs: 'column', lg: 'row' }} spacing={1} justifyContent="space-between" alignItems={{ lg: 'center' }} sx={{ flexShrink: 0, borderBottom: '1px solid', borderColor: 'divider', pb: 'clamp(4px, 0.8vh, 12px)', mb: 'clamp(4px, 0.8vh, 12px)' }}>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Box
            role="img"
            aria-label="Logo Mining Dashboard"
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
            MD
          </Box>
          <Box><Typography color="primary.main" sx={{ fontSize: 10, letterSpacing: 2, fontWeight: 800 }}>INTEGRATED CONTROL ROOM</Typography><Typography component="h1" sx={{ fontSize: 'clamp(16px, 2.2vh, 24px)', fontWeight: 900 }}>MINING DASHBOARD</Typography><Typography color="text.secondary" sx={{ fontSize: 12 }}>MTD s/d {filters.date} · WITA</Typography></Box>
        </Stack>
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          <TextField select size="small" label="Area" value={filters.area} onChange={setFilter('area')} sx={{ minWidth: 140 }}><MenuItem value="all">Semua Area</MenuItem>{options.areas.map((area) => <MenuItem key={area} value={area}>{area}</MenuItem>)}</TextField>
          <TextField select size="small" label="Penyewa" value={filters.penyewa} onChange={setFilter('penyewa')} disabled={options.loading} sx={{ minWidth: 155, maxWidth: 260 }}><MenuItem value="all">Semua Penyewa</MenuItem>{options.penyewa.map((item) => <MenuItem key={item.id} value={String(item.id)}>{item.nama || item.initial || `Penyewa ${item.id}`}</MenuItem>)}</TextField>
          <TextField size="small" type="date" label="Reporting Date" value={filters.date} onChange={setFilter('date')} InputLabelProps={{ shrink: true }} inputProps={{ max: todayWita() }} sx={{ minWidth: 170, colorScheme: dark ? 'dark' : 'light' }} />
          <Button variant={presentation.running ? 'contained' : 'outlined'} color={presentation.running ? 'error' : 'primary'} onClick={() => dispatch({ type: presentation.running ? 'stop' : 'start' })}>{presentation.running ? 'Stop' : 'Start'}</Button>
          <ViewModeSwitcher />
        </Stack>
      </Stack>
      <Stack direction="row" alignItems="center" justifyContent="space-between" flexWrap="wrap" useFlexGap sx={{ flexShrink: 0, mb: 'clamp(2px, 0.6vh, 8px)' }}>
        <Box><Typography component="h2" sx={{ fontSize: 'clamp(17px, 2.4vh, 26px)', fontWeight: 900 }}>{titles[presentation.index]}</Typography><Typography color="text.secondary" sx={{ fontSize: 12 }}>Area: {filters.area === 'all' ? 'Semua' : filters.area} · Penyewa: {penyewaLabel} · Periode {data?.period?.from || '-'} — {filters.date}</Typography></Box>
        <Typography color="text.secondary" sx={{ fontSize: 11 }}>Refresh 60 detik{summary.isValidating ? ' · Memperbarui…' : ''} · Terakhir: {data?.generated_at || '-'}</Typography>
      </Stack>
      {options.error && <Alert severity="warning" sx={{ mb: 1, flexShrink: 0 }}>Opsi filter gagal dimuat. Muat ulang halaman untuk mencoba kembali.</Alert>}
      {summary.error && <Alert severity="error" action={<Button color="inherit" onClick={() => summary.mutate()} disabled={summary.isValidating}>Coba lagi</Button>} sx={{ mb: 1, flexShrink: 0 }}>{miningDashboardErrorMessage(summary.error)}</Alert>}
      {!data ? (summary.isLoading ? <Skeleton variant="rounded" height={650} aria-label="Memuat Mining Dashboard" /> : !summary.error && <Alert severity="info">Data belum tersedia untuk filter ini.</Alert>) : <Box key={presentation.index} sx={{ flex: '1 1 auto', minHeight: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        {presentation.index === 0 && <ProductionSlide data={data.production} />}
        {presentation.index === 1 && <FuelSlide data={data.fuel} topBoros={data.top_boros} warnings={warnings} />}
        {presentation.index === 2 && <InventorySlide />}
      </Box>}
      <Paper component="footer" variant="outlined" sx={{ flexShrink: 0, mt: 'clamp(4px, 0.8vh, 12px)', p: 1, backgroundImage: 'none' }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" useFlexGap spacing={1}>
          <Typography sx={{ fontSize: 12, minWidth: 230 }}>{!presentation.running ? 'Presentasi berhenti' : presentation.paused ? 'Dijeda' : `Slide berikutnya dalam ${presentation.countdown} detik`}</Typography>
          <Stack direction="row" spacing={1}><Button size="small" variant="outlined" aria-label="Slide sebelumnya" onClick={() => dispatch({ type: 'go', delta: -1 })}>◀</Button><Button size="small" variant="outlined" disabled={!presentation.running} onClick={() => dispatch({ type: 'pause' })}>{presentation.paused ? '▶ Lanjut' : '❚❚ Jeda'}</Button><Button size="small" variant="outlined" aria-label="Slide berikutnya" onClick={() => dispatch({ type: 'go', delta: 1 })}>▶</Button></Stack>
          <Stack direction="row" spacing={0.5} alignItems="center">{titles.map((title, index) => <Button key={title} size="small" aria-label={`Slide ${index + 1}: ${title}`} aria-current={index === presentation.index ? 'step' : undefined} variant={index === presentation.index ? 'contained' : 'text'} onClick={() => dispatch({ type: 'go', delta: index - presentation.index })}>{index + 1}</Button>)}<Typography sx={{ fontSize: 12 }}> / 3</Typography></Stack>
        </Stack>
      </Paper>
    </Box>
  </Box>;
}
