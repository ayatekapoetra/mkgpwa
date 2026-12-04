'use client';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';

import DriverChart from './DriverChart';
import { getNeonCardSx, getNeonCardVisual, isZeroValue } from '../../production-monitoring/neonStyle';
import { HOUR_COLORS, MATERIAL_COLORS, buildChartModel, summaryCards } from '../driverProdTransform';

function KpiCard({ label, value, unit, tone, ui }) {
  const accent = ui.tones[tone] || ui.tones.info;
  const dim = isZeroValue(value);
  const v = getNeonCardVisual(accent, ui.dark, dim);
  return (
    <Box sx={{ minWidth: 0, px: '1vw', py: '0.7vw', borderRadius: '0.7vw', ...getNeonCardSx(accent, ui.dark, dim), '& > *': { position: 'relative', zIndex: 1 } }}>
      <Typography sx={{ color: accent, fontSize: '0.78vw', fontWeight: 900, letterSpacing: 1, textTransform: 'uppercase', lineHeight: 1.3, textShadow: v.labelShadow }}>{label}</Typography>
      <Stack direction="row" alignItems="baseline" spacing="0.5vw">
        <Typography sx={{ color: v.valueColor, textShadow: v.valueShadow, fontSize: '2.3vw', fontWeight: 900, lineHeight: 1.15, fontVariantNumeric: 'tabular-nums' }}>{value}</Typography>
        {unit && <Typography sx={{ color: 'text.secondary', fontSize: '0.9vw', fontWeight: 700 }}>{unit}</Typography>}
      </Stack>
    </Box>
  );
}

const LEGEND = [
  { label: 'Jam: rit pertama–terakhir', color: HOUR_COLORS.ritase, type: 'box' },
  { label: 'Jam: standby', color: HOUR_COLORS.standby, type: 'box' },
  { label: 'Jam: unknown', color: HOUR_COLORS.unknown, type: 'box' },
  { label: 'Ritase Limonite (sumbu kanan)', color: MATERIAL_COLORS.limonite, type: 'line' },
  { label: 'Ritase Saprolite (sumbu kanan)', color: MATERIAL_COLORS.saprolite, type: 'line' },
  { label: 'Ritase OB (sumbu kanan)', color: MATERIAL_COLORS.ob, type: 'line' }
];

function Legend({ ui }) {
  return (
    <Stack direction="row" spacing="1.2vw" flexWrap="wrap" useFlexGap alignItems="center">
      {LEGEND.map((it) => (
        <Stack key={it.label} direction="row" spacing="0.4vw" alignItems="center">
          {it.type === 'box' ? (
            <Box sx={{ width: '0.8vw', height: '0.8vw', bgcolor: it.color, borderRadius: '0.12vw' }} />
          ) : (
            <Box
              sx={{
                width: '1.3vw', height: 0, borderTop: `2px solid ${it.color}`, position: 'relative',
                '&::after': { content: '""', position: 'absolute', left: '50%', top: '-0.28vw', width: '0.5vw', height: '0.5vw', ml: '-0.25vw', borderRadius: '50%', bgcolor: it.color }
              }}
            />
          )}
          <Typography sx={{ fontSize: '0.8vw', fontWeight: 700, color: ui.muted }}>{it.label}</Typography>
        </Stack>
      ))}
    </Stack>
  );
}

/** Satu slide: 5 kartu + combo chart untuk satu halaman (maks 20 batang). */
export default function Slide({ slide, summary, ui, fit }) {
  const cards = summaryCards(slide.kind, summary);
  const model = buildChartModel(slide.rows);
  return (
    <Box sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', gap: '0.7vw' }}>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(5, 1fr)' }, gap: '0.8vw', flexShrink: 0 }}>
        {cards.map((c) => <KpiCard key={c.key} {...c} ui={ui} />)}
      </Box>
      <Box
        sx={{
          flex: 1, minHeight: fit ? 0 : { xs: 380, md: '36vw' }, display: 'flex', flexDirection: 'column', p: '0.9vw',
          border: '1px solid', borderColor: ui.tones.divider, borderRadius: '0.8vw', bgcolor: ui.surface,
          boxShadow: `inset 0 1px 0 ${alpha(ui.tones.primary, 0.14)}`
        }}
      >
        <Box sx={{ flexShrink: 0, mb: '0.4vw' }}><Legend ui={ui} /></Box>
        {slide.rows.length ? (
          <Box sx={{ flex: 1, minHeight: 0 }}><DriverChart model={model} ui={ui} /></Box>
        ) : (
          <Typography color="text.secondary" sx={{ py: 6, textAlign: 'center', fontSize: '1vw' }}>Tidak ada timesheet driver dump truck untuk filter ini.</Typography>
        )}
      </Box>
    </Box>
  );
}
