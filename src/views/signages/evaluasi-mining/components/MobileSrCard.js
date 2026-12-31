'use client';

// EVALMINING-001-FE-5: kartu SR per lokasi khusus mode Mobile (lihat mockup disetujui
// evalmining-mobile-mockup-v2.html Page 5/6 "sr-card") — kartu vertikal, BUKAN tabel scroll
// horizontal (StrippingRatioTable.js TIDAK dipakai di mode mobile, hanya TV/Desktop). Border tipis
// abu-abu datar untuk pit biasa, border biru neon + bg tint untuk baris TOTAL (row.isTotal).

import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha, useTheme } from '@mui/material/styles';
import { fmtNum, fmtRatio, fmtPct } from '../transform';

const NEON_BLUE = '#29e0ff';
const NEON_GREEN = '#00e676';
const NEON_YELLOW = '#ffca28';

const METRICS = [
  { key: 'ob', label: 'OB (MT)' },
  { key: 'ore_high', label: 'Ore High' },
  { key: 'ore_low', label: 'Ore Low' },
  { key: 'limonit', label: 'Limonit' },
  { key: 'ore_vlow', label: 'Ore V.Low' }
];

export default function MobileSrCard({ row }) {
  const theme = useTheme();
  const dark = theme.palette.mode === 'dark';
  const gridColor = dark ? 'rgba(145,164,183,0.18)' : theme.palette.divider;
  const isTotal = !!row.isTotal;

  return (
    <Paper
      variant="outlined"
      sx={{
        borderColor: isTotal ? NEON_BLUE : gridColor,
        borderWidth: isTotal ? 1.5 : 1,
        boxShadow: 'none',
        bgcolor: isTotal ? alpha(NEON_BLUE, 0.07) : dark ? 'rgba(255,255,255,0.02)' : theme.palette.background.paper,
        borderRadius: 1.75,
        p: 1.5,
        flex: '1 1 0',
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center'
      }}
    >
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
        <Typography sx={{ fontSize: 15, fontWeight: 900, letterSpacing: 0.3, color: isTotal ? NEON_BLUE : 'text.primary' }}>
          {row.pit}
        </Typography>
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', bgcolor: alpha('#fff', 0.06), borderRadius: 1.25, px: 1.5, py: 0.4 }}>
          <Typography sx={{ fontSize: 16, fontWeight: 900, lineHeight: 1.1 }}>{fmtRatio(row.sr)}</Typography>
          <Typography sx={{ fontSize: 8.5, fontWeight: 800, color: '#91a4b7', letterSpacing: 0.5 }}>SR</Typography>
        </Box>
      </Stack>

      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px 12px', mb: 1 }}>
        {METRICS.map((m) => (
          <Stack key={m.key} direction="row" justifyContent="space-between" alignItems="baseline" sx={{ borderBottom: '1px dashed', borderColor: gridColor, pb: 0.3 }}>
            <Typography sx={{ fontSize: 10.5, color: '#91a4b7', fontWeight: 600 }}>{m.label}</Typography>
            <Typography sx={{ fontSize: 12, color: 'text.primary', fontWeight: 800 }}>{fmtNum(row[m.key])}</Typography>
          </Stack>
        ))}
      </Box>

      <Stack direction="row" spacing={1}>
        <Box sx={{ flex: 1, bgcolor: alpha('#fff', 0.03), borderRadius: 1, px: 1.25, py: 0.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography sx={{ fontSize: 10.5, color: '#91a4b7', fontWeight: 600 }}>% Saprolit</Typography>
          <Typography sx={{ fontSize: 12, fontWeight: 800, color: NEON_GREEN }}>{fmtPct(row.saprolit_pct)}</Typography>
        </Box>
        <Box sx={{ flex: 1, bgcolor: alpha('#fff', 0.03), borderRadius: 1, px: 1.25, py: 0.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography sx={{ fontSize: 10.5, color: '#91a4b7', fontWeight: 600 }}>% Limonit</Typography>
          <Typography sx={{ fontSize: 12, fontWeight: 800, color: NEON_YELLOW }}>{fmtPct(row.limonit_pct)}</Typography>
        </Box>
      </Stack>
    </Paper>
  );
}
