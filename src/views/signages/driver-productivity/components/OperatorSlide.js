'use client';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';

import OperatorChart from './OperatorChart';
import { getNeonCardSx, getNeonCardVisual, isZeroValue } from '../../production-monitoring/neonStyle';
import { OP_HOUR_COLORS, OP_MATERIAL_COLORS, OP_STACK_ORDER, buildOperatorChartModel, operatorSummaryCards } from '../operatorProdTransform';

function KpiCard({ label, value, unit, tone, color, ui }) {
  const accent = color || ui.tones[tone] || ui.tones.info;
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
  ...OP_STACK_ORDER.map((s) => ({ label: s.label, color: OP_HOUR_COLORS[s.key], type: 'box' })),
  { label: 'Rit Limonite', color: OP_MATERIAL_COLORS.limonite, type: 'line' },
  { label: 'Rit Saprolite', color: OP_MATERIAL_COLORS.saprolite, type: 'line' },
  { label: 'Rit OB', color: OP_MATERIAL_COLORS.ob, type: 'line' }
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
                '&::after': { content: '""', position: 'absolute', left: '50%', top: '-0.28vw', width: '0.5vw', height: '0.5vw', ml: '-0.25vw', borderRadius: '50%', bgcolor: it.color, border: it.label === 'Rit OB' ? '1px solid #fff' : 0 }
              }}
            />
          )}
          <Typography sx={{ fontSize: '0.8vw', fontWeight: 700, color: ui.muted }}>{it.label}</Typography>
        </Stack>
      ))}
    </Stack>
  );
}

/** Slide operator: 5 kartu + combo chart (maks 25 batang). slide.kind 'op-error' = pesan error sendiri. */
export default function OperatorSlide({ slide, summary, ui, fit }) {
  if (slide.kind === 'op-error') {
    return <Alert severity="error" sx={{ borderRadius: 2 }}>{slide.message || 'Gagal memuat Produktivitas Operator.'}</Alert>;
  }
  const cards = operatorSummaryCards(slide.kind, summary);
  const model = buildOperatorChartModel(slide.rows);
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
          <Box sx={{ flex: 1, minHeight: 0 }}><OperatorChart model={model} ui={ui} /></Box>
        ) : (
          <Typography color="text.secondary" sx={{ py: 6, textAlign: 'center', fontSize: '1vw' }}>Tidak ada timesheet operator alat berat untuk filter ini.</Typography>
        )}
      </Box>
    </Box>
  );
}
