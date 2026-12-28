'use client';

// EVALMINING-001: 4 kartu KPI — border neon glow warna PERSIS (PRD §9 AC-02), reuse helper
// neonStyle (production-monitoring/neonStyle.js, sama dipakai mining-dashboard/site-monitoring).

import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import { getNeonCardSx, getNeonCardVisual, isZeroValue } from '../../production-monitoring/neonStyle';

export default function KpiCard({ label, value, note, accentColor }) {
  const theme = useTheme();
  const dark = theme.palette.mode === 'dark';
  const v = getNeonCardVisual(accentColor, dark, isZeroValue(value));

  return (
    <Box
      sx={{
        ...getNeonCardSx(accentColor, dark),
        borderRadius: 2,
        p: 'clamp(10px, 1.4vh, 18px)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        minHeight: 0,
        height: '100%'
      }}
    >
      <Typography sx={{ fontSize: 'clamp(10px, 1vh, 13px)', letterSpacing: 1.4, fontWeight: 800, color: accentColor, textShadow: v.labelShadow, textTransform: 'uppercase' }}>
        {label}
      </Typography>
      <Typography sx={{ fontSize: 'clamp(18px, 2.6vh, 32px)', fontWeight: 900, color: v.valueColor, textShadow: v.valueShadow, lineHeight: 1.15 }}>{value}</Typography>
      {note && (
        <Typography sx={{ fontSize: 'clamp(9px, 0.95vh, 12px)', color: dark ? '#91a4b7' : 'text.secondary', mt: 0.25 }}>{note}</Typography>
      )}
    </Box>
  );
}
