'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Select from '@mui/material/Select';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha, useTheme } from '@mui/material/styles';
import { PresentionChart } from 'iconsax-react';
import moment from 'moment';
import 'moment/locale/id';

import { useDriverProductivity, driverProductivityErrorMessage, DRIVER_PRODUCTIVITY_REFRESH_MS } from 'api/driver-productivity';
import { useOperatorProductivity, operatorProductivityErrorMessage, OPERATOR_PRODUCTIVITY_REFRESH_MS } from 'api/operator-productivity';
import { useGetSiteMonitoringFilterOptions } from 'api/site-monitoring';
import { localDate } from 'views/operational/mining/fleet-assignment/shared';

import { PRESENTATION_FAB_SAFE_PX } from '../production-monitoring';
import { SLIDE_INTERVAL_SECONDS, buildSlides, normalizeDriverProductivity } from './driverProdTransform';
import Slide from './components/Slide';
import OperatorSlide from './components/OperatorSlide';
import { buildOperatorErrorSlide, buildOperatorSlides, normalizeOperatorProductivity } from './operatorProdTransform';

moment.locale('id');

// Palet = tema aplikasi (sama dengan Production Monitoring).
function useUi() {
  const theme = useTheme();
  const dark = theme.palette.mode === 'dark';
  return useMemo(
    () => ({
      dark,
      tones: {
        primary: theme.palette.primary.main,
        info: theme.palette.info.main,
        success: theme.palette.success.main,
        warning: theme.palette.warning.main,
        error: theme.palette.error.main,
        secondary: dark ? '#91a4b7' : theme.palette.secondary.main,
        divider: dark ? '#35516a' : theme.palette.divider
      },
      canvas: dark ? '#07111d' : theme.palette.background.default,
      surface: dark ? '#0c1a29' : theme.palette.background.paper,
      muted: dark ? '#91a4b7' : theme.palette.text.secondary,
      strong: dark ? '#f5f9fc' : theme.palette.text.primary,
      border: dark ? '#21394f' : theme.palette.divider,
      btnBorder: dark ? '#35516a' : '#9fb3c4',
      dotOff: dark ? '#26405a' : '#c3d0db'
    }),
    [theme, dark]
  );
}

function SlideTitle({ title, subtitle }) {
  return (
    <Box sx={{ flexShrink: 0, mb: '0.5vw' }}>
      <Typography component="h2" sx={{ fontSize: '2.1vw', fontWeight: 900, letterSpacing: 0.5, lineHeight: 1.15, textTransform: 'uppercase' }}>
        {title}
      </Typography>
      <Typography color="text.secondary" sx={{ fontSize: '0.9vw', fontWeight: 600, lineHeight: 1.4 }}>
        {subtitle}
      </Typography>
    </Box>
  );
}

function SlideFooter({ ui, index, total, paused, countdown, onPrev, onNext, onToggle, onJump }) {
  const btn = {
    px: '0.9vw',
    py: '0.25vw',
    borderRadius: '0.35vw',
    border: '1px solid',
    borderColor: ui.btnBorder,
    bgcolor: 'transparent',
    color: ui.dark ? '#cfe3f5' : '#27425a',
    cursor: 'pointer',
    fontFamily: 'inherit',
    fontSize: '0.85vw',
    fontWeight: 800
  };
  return (
    <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ flexShrink: 0, px: '0.5vw', pt: '0.4vw' }}>
      <Typography sx={{ color: ui.muted, fontSize: '0.85vw', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
        {paused ? 'Dijeda' : `Auto-slide · slide berikutnya dalam ${countdown} detik`}
      </Typography>
      <Stack direction="row" spacing="0.6vw" alignItems="center">
        <Box component="button" type="button" onClick={onPrev} aria-label="Slide sebelumnya" sx={btn}>◀</Box>
        <Box component="button" type="button" onClick={onToggle} aria-label={paused ? 'Lanjutkan' : 'Jeda'} sx={btn}>{paused ? '▶ Lanjut' : '❚❚ Jeda'}</Box>
        <Box component="button" type="button" onClick={onNext} aria-label="Slide berikutnya" sx={btn}>▶</Box>
      </Stack>
      <Stack direction="row" spacing="0.8vw" alignItems="center">
        <Stack direction="row" spacing="0.35vw">
          {Array.from({ length: total }).map((_, i) => (
            <Box
              key={i}
              component="button"
              type="button"
              aria-label={`Slide ${i + 1}`}
              onClick={() => onJump(i)}
              sx={{ p: 0, border: 0, cursor: 'pointer', width: '0.6vw', height: '0.6vw', borderRadius: '50%', bgcolor: i === index ? ui.tones.primary : ui.dotOff }}
            />
          ))}
        </Stack>
        <Typography sx={{ color: ui.muted, fontSize: '0.85vw', fontWeight: 700 }}>Slide {index + 1} / {total}</Typography>
      </Stack>
    </Stack>
  );
}

function slideHeading(slide, data, opData) {
  if (slide.group === 'operator') {
    const opNote = slide.kind === 'op-error' ? '' : ` · ${slide.kind === 'op-mtd' ? 'Operator MTD' : 'Operator Harian'} ${slide.page}/${slide.pages}`;
    if (slide.kind === 'op-mtd') {
      const from = opData?.mtd.dateFrom ? moment(opData.mtd.dateFrom).format('DD') : '01';
      const to = opData?.mtd.dateTo ? moment(opData.mtd.dateTo).format('DD MMM YYYY') : '';
      return { title: 'Produktivitas Operator — Month to Date', subtitle: `Periode ${from}–${to} · Alat berat (timesheet × ritase)${opNote}` };
    }
    const opDay = opData?.daily.dateOps ? moment(opData.daily.dateOps).locale('id').format('dddd, DD MMM YYYY') : '';
    return { title: 'Produktivitas Operator', subtitle: `${opDay ? `${opDay} · ` : ''}Alat berat (timesheet × ritase) · WITA${opNote}` };
  }
  const pageNote = slide.pages > 1 ? ` · ${slide.kind === 'mtd' ? 'MTD' : 'Harian'} ${slide.page}/${slide.pages}` : '';
  if (slide.kind === 'mtd') {
    const from = data.mtd.dateFrom ? moment(data.mtd.dateFrom).format('DD') : '01';
    const to = data.mtd.dateTo ? moment(data.mtd.dateTo).format('DD MMM YYYY') : '';
    return { title: 'Produktivitas Driver — Month to Date', subtitle: `Periode ${from}–${to} · Dump truck (timesheet × ritase)${pageNote}` };
  }
  const day = data.daily.dateOps ? moment(data.daily.dateOps).locale('id').format('dddd, DD MMM YYYY') : '';
  return { title: 'Produktivitas Driver', subtitle: `${day} · Dump truck (timesheet × ritase) · WITA${pageNote}` };
}

export default function DriverProductivityScreen() {
  const theme = useTheme();
  const ui = useUi();
  const filterOptions = useGetSiteMonitoringFilterOptions();

  const [isPresentation, setIsPresentation] = useState(false);
  const [paused, setPaused] = useState(false);
  const [slideIndex, setSlideIndex] = useState(0);
  const [countdown, setCountdown] = useState(SLIDE_INTERVAL_SECONDS);
  const [filters, setFilters] = useState({ date_ops: localDate(), area: '', penyewa_id: '' });

  const params = useMemo(
    () => ({ date_ops: filters.date_ops, area: filters.area || 'all', penyewa_id: filters.penyewa_id || 'all' }),
    [filters]
  );
  const result = useDriverProductivity(params, Boolean(filters.date_ops), DRIVER_PRODUCTIVITY_REFRESH_MS);
  const data = useMemo(() => normalizeDriverProductivity(result.raw), [result.raw]);
  // OPRPROD-001: endpoint operator terpisah; error/loading-nya tidak menyentuh slide driver.
  const opResult = useOperatorProductivity(params, Boolean(filters.date_ops), OPERATOR_PRODUCTIVITY_REFRESH_MS);
  const opData = useMemo(() => normalizeOperatorProductivity(opResult.raw), [opResult.raw]);
  const opError = opResult.error ? operatorProductivityErrorMessage(opResult.error) : null;
  const slides = useMemo(() => {
    const driverSlides = buildSlides(data);
    if (!driverSlides.length) return driverSlides;
    if (opData) return [...driverSlides, ...buildOperatorSlides(opData)];
    if (opError) return [...driverSlides, buildOperatorErrorSlide(opError)];
    return driverSlides;
  }, [data, opData, opError]);

  const TOTAL = Math.max(1, slides.length);
  const safeIndex = Math.min(slideIndex, TOTAL - 1);
  const go = useCallback((delta) => {
    setSlideIndex((i) => (i + delta + TOTAL) % TOTAL);
    setCountdown(SLIDE_INTERVAL_SECONDS);
  }, [TOTAL]);
  const jump = useCallback((i) => { setSlideIndex(i); setCountdown(SLIDE_INTERVAL_SECONDS); }, []);
  const goRef = useRef(go);
  goRef.current = go;

  // Refresh data (SWR) tidak menyentuh slideIndex/countdown.
  useEffect(() => {
    if (!isPresentation || paused) return undefined;
    const timer = window.setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) { goRef.current(1); return SLIDE_INTERVAL_SECONDS; }
        return c - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isPresentation, paused]);

  useEffect(() => {
    if (!isPresentation) return undefined;
    const onKey = (e) => {
      const tag = (e.target && e.target.tagName) || '';
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes(tag)) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); goRef.current(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); goRef.current(-1); }
      else if (e.key === ' ' || e.code === 'Space') { e.preventDefault(); setPaused((p) => !p); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isPresentation]);

  const togglePresentation = () => {
    setIsPresentation((p) => !p);
    setPaused(false);
    setSlideIndex(0);
    setCountdown(SLIDE_INTERVAL_SECONDS);
  };

  const dateLabel = moment(filters.date_ops).locale('id').format('DD MMM YYYY');
  const areaText = filters.area || 'All';
  const penyewaText = filters.penyewa_id
    ? (filterOptions.penyewa.find((x) => String(x.id) === String(filters.penyewa_id))?.nama || filters.penyewa_id)
    : 'All';

  const filterPaperStyle = { px: 1.25, py: 0.55, minWidth: { sm: 145 }, borderRadius: 1.5, bgcolor: ui.surface, backgroundImage: 'none' };
  const filterLabelStyle = { display: 'block', fontSize: 7, textTransform: 'uppercase', letterSpacing: 1, color: 'text.secondary' };
  const filterSelectStyle = { width: '100%', fontSize: 10, fontWeight: 700, '& .MuiSelect-select': { py: 0.15, pr: '24px !important' } };
  const setFilter = (key) => (event) => setFilters((c) => ({ ...c, [key]: event.target.value }));

  const renderSlide = (slide, fit) => {
    if (slide.group === 'operator') {
      const opSummary = slide.kind === 'op-mtd' ? opData?.mtd.summary : opData?.daily.summary;
      return <OperatorSlide slide={slide} summary={opSummary} ui={ui} fit={fit} />;
    }
    const summary = slide.kind === 'mtd' ? data.mtd.summary : data.daily.summary;
    return <Slide slide={slide} summary={summary} ui={ui} fit={fit} />;
  };

  return (
    <Box
      component="main"
      sx={{
        minHeight: '100vh',
        height: isPresentation ? '100vh' : 'auto',
        width: '100%',
        overflow: isPresentation ? 'hidden' : 'auto',
        pl: isPresentation ? '0.8vw' : { xs: 1.25, md: 2.25 },
        pr: isPresentation ? `${PRESENTATION_FAB_SAFE_PX}px` : { xs: 1.25, md: 2.25 },
        py: isPresentation ? '0.6vw' : { xs: 1.25, md: 1.5 },
        color: 'text.primary',
        background: `radial-gradient(circle at 18% 0, ${alpha(theme.palette.primary.main, ui.dark ? 0.18 : 0.1)} 0, transparent 32%), ${ui.canvas}`
      }}
    >
      <Box sx={{ maxWidth: isPresentation ? 'none' : 1920, mx: 'auto', height: isPresentation ? '100%' : 'auto', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        <Stack
          component="header"
          direction={{ xs: 'column', lg: 'row' }}
          spacing={{ xs: 1.25, lg: 2 }}
          justifyContent="space-between"
          alignItems={{ xs: 'stretch', lg: 'center' }}
          sx={{ pb: isPresentation ? '0.5vw' : 1.25, mb: isPresentation ? '0.5vw' : 1.25, borderBottom: '1px solid', borderColor: ui.border, flexShrink: 0 }}
        >
          <Stack direction="row" spacing={1.25} alignItems="center">
            <Box
              sx={{
                width: 38, height: 38, border: '2px solid', borderColor: 'primary.main', borderRadius: 2, display: 'grid', placeItems: 'center',
                color: 'primary.main', fontSize: 13, fontWeight: 900, boxShadow: `0 0 18px ${alpha(theme.palette.primary.main, 0.25)}`
              }}
            >
              DP
            </Box>
            <Box>
              <Typography color="primary.main" sx={{ fontSize: 8, fontWeight: 800, letterSpacing: 1.8 }}>INTEGRATED CONTROL ROOM</Typography>
              <Typography component="h1" sx={{ fontSize: { xs: 15, sm: 18 }, fontWeight: 800, letterSpacing: 0.45, lineHeight: 1.25 }}>PRODUKTIVITAS DRIVER &amp; OPERATOR</Typography>
            </Box>
          </Stack>

          {isPresentation && (
            <Typography color="text.secondary" sx={{ fontSize: 12, fontWeight: 700, textAlign: 'center' }}>
              Area: {areaText} · Penyewa: {penyewaText} · Reporting Date: {dateLabel}
            </Typography>
          )}

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={0.8} alignItems={{ xs: 'stretch', sm: 'center' }} justifyContent="flex-end" flexWrap="wrap" useFlexGap>
            {!isPresentation && (
              <>
                <Paper variant="outlined" sx={filterPaperStyle}>
                  <Typography sx={filterLabelStyle}>Area</Typography>
                  <Select value={filters.area} onChange={setFilter('area')} variant="standard" disableUnderline displayEmpty inputProps={{ 'aria-label': 'Filter area' }} sx={filterSelectStyle}>
                    <MenuItem value="" sx={{ fontSize: 11 }}>All Area</MenuItem>
                    {filterOptions.areas.map((area) => (
                      <MenuItem key={area} value={area} sx={{ fontSize: 11 }}>{area}</MenuItem>
                    ))}
                  </Select>
                </Paper>
                <Paper variant="outlined" sx={filterPaperStyle}>
                  <Typography sx={filterLabelStyle}>Penyewa</Typography>
                  <Select value={filters.penyewa_id} onChange={setFilter('penyewa_id')} variant="standard" disableUnderline displayEmpty disabled={filterOptions.loading} inputProps={{ 'aria-label': 'Filter penyewa' }} sx={filterSelectStyle}>
                    <MenuItem value="" sx={{ fontSize: 11 }}>All Penyewa</MenuItem>
                    {filterOptions.penyewa.map((item) => (
                      <MenuItem key={item.id} value={String(item.id)} sx={{ fontSize: 11 }}>{item.nama || item.initial || `Penyewa ${item.id}`}</MenuItem>
                    ))}
                  </Select>
                </Paper>
                <Paper variant="outlined" sx={filterPaperStyle}>
                  <Typography component="label" htmlFor="drvprod-date" sx={filterLabelStyle}>Reporting Date</Typography>
                  <Box
                    id="drvprod-date"
                    component="input"
                    type="date"
                    value={filters.date_ops}
                    max={moment().format('YYYY-MM-DD')}
                    onChange={(event) => { if (event.target.value) setFilters((c) => ({ ...c, date_ops: event.target.value })); }}
                    sx={{ width: '100%', p: 0, border: 0, outline: 0, bgcolor: 'transparent', color: 'text.primary', colorScheme: ui.dark ? 'dark' : 'light', fontFamily: 'inherit', fontSize: 10, fontWeight: 700, lineHeight: 1.5 }}
                  />
                </Paper>
              </>
            )}
            <Box
              component="button"
              type="button"
              onClick={togglePresentation}
              aria-label={isPresentation ? 'Stop presentation' : 'Start presentation'}
              title={isPresentation ? 'Stop presentation' : 'Start presentation'}
              sx={{
                px: 2, py: 1, borderRadius: 1, border: '1px solid', borderColor: isPresentation ? 'error.main' : ui.btnBorder,
                bgcolor: isPresentation ? 'error.main' : ui.surface, color: isPresentation ? 'error.contrastText' : 'text.primary',
                cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 0.75, fontFamily: 'inherit', fontSize: 12, fontWeight: 700, lineHeight: 1.2, minHeight: 36,
                '&:hover': { bgcolor: isPresentation ? 'error.dark' : alpha(theme.palette.primary.main, ui.dark ? 0.12 : 0.08) }
              }}
            >
              <PresentionChart size={18} variant="Bold" />
              {isPresentation ? 'Stop' : 'Start'}
            </Box>
          </Stack>
        </Stack>

        {result.error && !data && (
          <Alert severity="error" sx={{ mb: 1.5, borderRadius: 2 }}>{driverProductivityErrorMessage(result.error)}</Alert>
        )}
        {result.error && data && (
          <Alert severity="warning" sx={{ mb: 1, borderRadius: 2 }}>Pembaruan data gagal, menampilkan data terakhir. {driverProductivityErrorMessage(result.error, '')}</Alert>
        )}

        {!data ? (
          result.isLoading ? (
            <Skeleton variant="rounded" height={isPresentation ? '70vh' : 420} sx={{ borderRadius: 2 }} />
          ) : (
            !result.error && <Typography color="text.secondary" sx={{ py: 6, textAlign: 'center' }}>Tidak ada data untuk filter ini.</Typography>
          )
        ) : isPresentation ? (
          <Box sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
            <SlideTitle {...slideHeading(slides[safeIndex], data, opData)} />
            <Box sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>{renderSlide(slides[safeIndex], true)}</Box>
            <SlideFooter ui={ui} index={safeIndex} total={TOTAL} paused={paused} countdown={countdown} onPrev={() => go(-1)} onNext={() => go(1)} onToggle={() => setPaused((p) => !p)} onJump={jump} />
          </Box>
        ) : (
          <Stack spacing={2.5}>
            {slides.map((slide) => (
              <Box key={`${slide.kind}-${slide.page}`} component="section" sx={{ maxWidth: 1920 }}>
                <SlideTitle {...slideHeading(slide, data, opData)} />
                <Box sx={{ display: 'flex', flexDirection: 'column' }}>{renderSlide(slide, false)}</Box>
              </Box>
            ))}
          </Stack>
        )}
      </Box>
    </Box>
  );
}
