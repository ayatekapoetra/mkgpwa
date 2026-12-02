'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';

import { formatTime } from 'views/operational/mining/fleet-assignment/shared';

import { getUnitFullCode, getUnitLabel, STATUS_LABELS } from '../groupFleetBoard';
import { RIVET_KEYS, getRivetSx, getUnitCardSx, getUnitCardVisual } from '../unitCardStyle';
import { DAILY_BREAKDOWN_NOTE, buildBreakdownTooltip, getBreakdownInfo, groupHasDailyBreakdown } from '../breakdownInfo';
import { SLIDE_COLUMNS, SLIDE_INTERVAL_SECONDS, buildSlides, pitPosition, resolveActiveIndex } from '../slides';

const COLORS = {
  beroperasi: { main: '#27e879', rgb: '39,232,121' },
  standby: { main: '#ffc928', rgb: '255,201,40' },
  breakdown: { main: '#ff4664', rgb: '255,70,100' },
  nostatus: { main: '#7f93a8', rgb: '127,147,168' }
};

// Ukuran proporsional terhadap lebar viewport (1920px: kotak ±175x78, kode ±36px).
const BOX_H_VW = 4.06;
const GAP_VW = 0.45;
const ROW_VW = BOX_H_VW + GAP_VW;
// Ukuran font kode unit = ukuran angka SummaryBox (satu konstanta bersama).
const CODE_FONT_VW = 1.7;
// FLEETMON-002: kotak breakdown berinfo (status+lama, keluhan) sedikit lebih tinggi; kotak lain tetap BOX_H_VW.
const BD_BOX_H_VW = 5.6;
const BD_ROW_EXTRA = (BD_BOX_H_VW - BOX_H_VW) / ROW_VW;
const isTallUnit = (u) => Boolean(getBreakdownInfo(u));
const HEADER_VW = { category: 2.25, status: 1.7, kind: 1.7 };

// Warna header/kontrol slide mengikuti tema (terang/gelap).
export function getSlideChrome(darkMode) {
  return darkMode
    ? { accent: '#39c6ff', accentRgb: '57,198,255', muted: '#91a4b7', value: '#f5f9fc', heading: '#f5f9fc', btnBorder: '#35516a', btnColor: '#cfe3f5', dotOff: '#26405a' }
    : { accent: '#0a7fb0', accentRgb: '10,127,176', muted: '#5f6b76', value: '#1f2e3b', heading: '#000000', btnBorder: '#9fb3c4', btnColor: '#27425a', dotOff: '#c3d0db' };
}

const pct = (n, total) => (total > 0 ? Math.round((n / total) * 100) : 0);

function SlideUnitBox({ item }) {
  const theme = useTheme();
  const darkMode = theme.palette.mode === 'dark';
  const status = String(item.status || '').toLowerCase();
  const visual = getUnitCardVisual(status, darkMode);
  const label = getUnitLabel(item) || '-';
  const sub = String(item.kegiatan_name || '').trim() || (STATUS_LABELS[status] || '').toUpperCase();
  const bd = getBreakdownInfo(item);
  const tipText = bd ? buildBreakdownTooltip(item, bd, { unitCode: getUnitFullCode(item), location: item.lokasi_pit_nama || '' }) : null;
  const tip = tipText ? <Box sx={{ whiteSpace: 'pre-line' }}>{tipText}</Box> : [
    getUnitFullCode(item),
    item.equipment_abbr && item.equipment_abbr !== label ? `abbr ${item.equipment_abbr}` : null,
    item.equipment_model || item.equipment_nama || null,
    item.kegiatan_name || 'Belum ada kegiatan',
    `${formatTime(item.start_time)}-${formatTime(item.finish_time)}`
  ].filter(Boolean).join(' · ');
  return (
    <Tooltip title={tip} arrow>
      <Box
        sx={{
          height: `${bd ? BD_BOX_H_VW : BOX_H_VW}vw`,
          minWidth: 0,
          px: '0.3vw',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: '0.45vw',
          ...getUnitCardSx(status, darkMode)
        }}
      >
        {RIVET_KEYS.map((key) => (
          <Box key={key} aria-hidden="true" sx={getRivetSx(status, darkMode, key, { offset: '0.26vw', size: '0.26vw' })} />
        ))}
        <Typography noWrap sx={{ width: '100%', textAlign: 'center', color: visual.codeColor, textShadow: visual.codeShadow, fontSize: `${CODE_FONT_VW}vw`, fontWeight: 900, lineHeight: 1.05 }}>{label}</Typography>
        <Typography noWrap sx={{ width: '100%', textAlign: 'center', color: visual.subColor, textShadow: visual.subShadow, fontSize: '0.68vw', fontWeight: 800, letterSpacing: '0.02em', lineHeight: 1.1, mt: '0.15vw' }}>{bd ? bd.line : sub}</Typography>
        {bd && bd.issue && (
          <Typography noWrap sx={{ width: '100%', textAlign: 'center', color: visual.codeColor, opacity: 0.8, fontSize: '0.6vw', fontWeight: 600, lineHeight: 1.1, mt: '0.1vw' }}>{bd.issue}</Typography>
        )}
      </Box>
    </Tooltip>
  );
}

function SummaryBox({ label, value, total, color, chrome }) {
  const c = COLORS[color];
  return (
    <Box sx={{ minWidth: '8.5vw', px: '0.9vw', py: '0.35vw', borderRadius: '0.5vw', border: '1px solid', borderColor: c.main, bgcolor: `rgba(${c.rgb},0.08)`, textAlign: 'center' }}>
      <Typography sx={{ color: c.main, fontSize: '0.7vw', fontWeight: 900, letterSpacing: '0.08em', textTransform: 'uppercase', lineHeight: 1.2 }}>{label}</Typography>
      <Typography sx={{ color: chrome.value, fontSize: `${CODE_FONT_VW}vw`, fontWeight: 900, lineHeight: 1.1 }}>
        {value} <Box component="span" sx={{ color: c.main, fontSize: '0.85vw' }}>{pct(value, total)}%</Box>
      </Typography>
    </Box>
  );
}

function SlideSection({ section, chrome }) {
  const { category, status, kind, units, showCategory, showStatus, showKind } = section;
  const color = COLORS[status.key] || COLORS.nostatus;
  return (
    <Box>
      {showCategory && (
        <Stack direction="row" alignItems="center" spacing="0.6vw" sx={{ height: `${HEADER_VW.category}vw`, borderBottom: '1px solid', borderColor: `rgba(${chrome.accentRgb},0.35)`, mb: '0.1vw' }}>
          <Typography sx={{ color: chrome.accent, fontSize: '1.3vw', fontWeight: 900, letterSpacing: '0.06em' }}>{category.label}</Typography>
          <Typography sx={{ color: chrome.muted, fontSize: '0.95vw', fontWeight: 700 }}>{category.total} unit</Typography>
        </Stack>
      )}
      {showStatus && !kind && (
        <Stack direction="row" alignItems="center" spacing="0.5vw" sx={{ height: `${HEADER_VW.status}vw` }}>
          <Box sx={{ width: '0.5vw', height: '1vw', borderRadius: '0.2vw', bgcolor: color.main }} />
          <Typography sx={{ color: chrome.heading, fontSize: '0.95vw', fontWeight: 900, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
            {status.label} ({status.total})
          </Typography>
          {status.key === 'breakdown' && groupHasDailyBreakdown(status) && (
            <Typography sx={{ color: chrome.muted, fontSize: '0.7vw', fontWeight: 600 }}>{DAILY_BREAKDOWN_NOTE}</Typography>
          )}
        </Stack>
      )}
      {showKind && (
        <Typography sx={{ height: `${HEADER_VW.kind}vw`, pl: '1vw', color: chrome.heading, fontSize: '0.8vw', fontWeight: 800, letterSpacing: '0.05em', textTransform: 'uppercase', display: 'flex', alignItems: 'center' }}>
          {status.label} ({status.total}) › {kind.label} ({kind.total})
          {status.key === 'breakdown' && groupHasDailyBreakdown(status) && (
            <Box component="span" sx={{ ml: '0.6vw', color: chrome.muted, fontSize: '0.7vw', fontWeight: 600, textTransform: 'none', letterSpacing: 0 }}>{DAILY_BREAKDOWN_NOTE}</Box>
          )}
        </Typography>
      )}
      <Box sx={{ display: 'grid', gridTemplateColumns: `repeat(${SLIDE_COLUMNS}, 1fr)`, gap: `${GAP_VW}vw`, mb: `${GAP_VW}vw` }}>
        {units.map((item, i) => (
          <SlideUnitBox key={item.item_id || item.equipment_id || `${getUnitLabel(item)}-${i}`} item={item} />
        ))}
      </Box>
    </Box>
  );
}

export default function SlideBoard({ groups, dateLabel, shiftLabel, paused, onTogglePaused }) {
  const theme = useTheme();
  const chrome = getSlideChrome(theme.palette.mode === 'dark');
  const bodyRef = useRef(null);
  const [capacityRows, setCapacityRows] = useState(6);
  const [active, setActive] = useState(null);
  const lastIndexRef = useRef(0);
  const [countdown, setCountdown] = useState(SLIDE_INTERVAL_SECONDS);

  // Kapasitas baris dihitung dari tinggi area body dan lebar viewport (ukuran kotak proporsional lebar).
  useEffect(() => {
    const measure = () => {
      const el = bodyRef.current;
      if (!el) return;
      const rowPx = (ROW_VW / 100) * window.innerWidth;
      setCapacityRows(Math.max(1, Math.floor((el.clientHeight + 1) / rowPx * 100) / 100));
    };
    measure();
    window.addEventListener('resize', measure);
    const ro = typeof ResizeObserver !== 'undefined' && bodyRef.current ? new ResizeObserver(measure) : null;
    if (ro) ro.observe(bodyRef.current);
    return () => { window.removeEventListener('resize', measure); if (ro) ro.disconnect(); };
  }, []);

  const slides = useMemo(() => buildSlides(groups, { cols: SLIDE_COLUMNS, capacityRows, isTall: isTallUnit, tallExtra: BD_ROW_EXTRA }), [groups, capacityRows]);
  const index = resolveActiveIndex(slides, active, lastIndexRef.current);
  const slide = slides[index];
  lastIndexRef.current = index;

  // Sinkronkan penanda slide aktif (pit hilang -> pindah ke berikutnya).
  useEffect(() => {
    if (slide && (!active || active.pitKey !== slide.pitKey || active.page !== slide.page)) {
      setActive({ pitKey: slide.pitKey, page: slide.page });
    }
  }, [slide, active]);

  const go = useCallback((delta) => {
    if (!slides.length) return;
    const next = slides[(index + delta + slides.length) % slides.length];
    setActive({ pitKey: next.pitKey, page: next.page });
    setCountdown(SLIDE_INTERVAL_SECONDS);
  }, [slides, index]);

  const goRef = useRef(go);
  goRef.current = go;

  useEffect(() => {
    if (paused || slides.length === 0) return undefined;
    const timer = window.setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) { goRef.current(1); return SLIDE_INTERVAL_SECONDS; }
        return c - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [paused, slides.length]);

  useEffect(() => {
    const onKey = (e) => {
      const tag = (e.target && e.target.tagName) || '';
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes(tag)) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); goRef.current(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); goRef.current(-1); }
      else if (e.key === ' ' || e.code === 'Space') { e.preventDefault(); onTogglePaused(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onTogglePaused]);

  if (!slide) return null;
  const { summary } = slide;
  const { pitIndex, pitCount } = pitPosition(slides, index);
  const pitTitle = slide.pageCount > 1 ? `${slide.pitName} (${slide.page}/${slide.pageCount})` : slide.pitName;
  const btn = { px: '0.9vw', py: '0.25vw', borderRadius: '0.35vw', border: '1px solid', borderColor: chrome.btnBorder, bgcolor: 'transparent', color: chrome.btnColor, cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.85vw', fontWeight: 800 };

  return (
    <Box sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', gap: '0.6vw' }}>
      {/* Header slide */}
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ flexShrink: 0, px: '1.2vw', py: '0.6vw', borderRadius: '0.9vw', border: '2px solid', borderColor: chrome.accent, bgcolor: `rgba(${chrome.accentRgb},0.06)` }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography noWrap sx={{ color: chrome.accent, fontSize: '3vw', fontWeight: 900, lineHeight: 1.05, letterSpacing: '0.03em', textTransform: 'uppercase' }}>{pitTitle}</Typography>
          <Typography noWrap sx={{ color: chrome.muted, fontSize: '0.95vw', fontWeight: 700 }}>Fleet Status Board · {dateLabel} · {shiftLabel}</Typography>
        </Box>
        <Stack direction="row" spacing="0.6vw" alignItems="center">
          <SummaryBox label="Beroperasi" value={summary.beroperasi} total={summary.total} color="beroperasi" chrome={chrome} />
          <SummaryBox label="Standby" value={summary.standby} total={summary.total} color="standby" chrome={chrome} />
          <SummaryBox label="Breakdown" value={summary.breakdown} total={summary.total} color="breakdown" chrome={chrome} />
          {summary.nostatus > 0 && <SummaryBox label="Tanpa Status" value={summary.nostatus} total={summary.total} color="nostatus" chrome={chrome} />}
          <Box sx={{ pl: '0.8vw', textAlign: 'center' }}>
            <Typography sx={{ color: chrome.accent, fontSize: '0.7vw', fontWeight: 900, letterSpacing: '0.08em' }}>TOTAL</Typography>
            <Typography sx={{ color: chrome.accent, fontSize: '2.2vw', fontWeight: 900, lineHeight: 1 }}>{summary.total}</Typography>
          </Box>
        </Stack>
      </Stack>

      {/* Body: HE di atas, DT di bawah, lebar penuh, tanpa scroll */}
      <Box ref={bodyRef} sx={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>
        {slide.sections.map((section, i) => (
          <SlideSection chrome={chrome} key={`${section.category.key}-${section.status.key}-${section.kind ? section.kind.key : ''}-${i}`} section={section} />
        ))}
      </Box>

      {/* Footer: kontrol */}
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ flexShrink: 0, px: '0.5vw' }}>
        <Typography sx={{ color: chrome.muted, fontSize: '0.85vw', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
          {paused ? 'Dijeda' : `Auto-slide · slide berikutnya dalam ${countdown} detik`}
        </Typography>
        <Stack direction="row" spacing="0.6vw" alignItems="center">
          <Box component="button" type="button" onClick={() => go(-1)} aria-label="Slide sebelumnya" sx={btn}>◀</Box>
          <Box component="button" type="button" onClick={onTogglePaused} aria-label={paused ? 'Lanjutkan' : 'Jeda'} sx={btn}>{paused ? '▶ Lanjut' : '❚❚ Jeda'}</Box>
          <Box component="button" type="button" onClick={() => go(1)} aria-label="Slide berikutnya" sx={btn}>▶</Box>
        </Stack>
        <Stack direction="row" spacing="0.8vw" alignItems="center">
          <Stack direction="row" spacing="0.35vw" aria-hidden="true">
            {slides.map((s, i) => (
              <Box key={s.key} sx={{ width: '0.6vw', height: '0.6vw', borderRadius: '50%', bgcolor: i === index ? chrome.accent : chrome.dotOff }} />
            ))}
          </Stack>
          <Typography sx={{ color: chrome.muted, fontSize: '0.85vw', fontWeight: 700 }}>Pit {pitIndex} / {pitCount}</Typography>
        </Stack>
      </Stack>
    </Box>
  );
}
