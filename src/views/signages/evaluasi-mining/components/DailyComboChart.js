'use client';

// EVALMINING-001: kartu #4 "Diagram Harian — Pemasukan vs Pengeluaran vs Profit/Loss" — border
// tipis abu-abu DATAR (tanpa glow). Garis Pemasukan+Pengeluaran + bar Profit/Loss harian.
// R9: sumbu Y WAJIB render rentang negatif penuh (ymin = min(data,0)*margin, TIDAK clip di 0).
// Sumbu X tanggal TANPA caption tambahan di bawah skala (area chart dimaksimalkan, lihat mockup).

import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import { fmtRp, fmtDateShort, niceAxisRange } from '../transform';

const W = 1400;

export default function DailyComboChart({ data }) {
  const theme = useTheme();
  const dark = theme.palette.mode === 'dark';
  const blue = theme.palette.info.main || '#29e0ff';
  const pink = '#ff4ecb';
  const green = theme.palette.success.main || '#00e676';
  const red = theme.palette.error.main || '#ff1744';
  const muted = dark ? '#91a4b7' : theme.palette.text.secondary;
  const gridColor = dark ? 'rgba(145,164,183,0.16)' : theme.palette.divider;
  const strong = dark ? '#f5f9fc' : theme.palette.text.primary;

  const rows = data || [];
  const H = 380;
  // R9: sumbu X tanggal TANPA caption tambahan -> pad.b hanya utk 1 baris label tanggal.
  const pad = { l: 64, r: 16, t: 14, b: 30 };
  const innerW = W - pad.l - pad.r;
  const innerH = H - pad.t - pad.b;
  const n = Math.max(1, rows.length);
  const slot = innerW / n;
  const barW = Math.min(slot * 0.5, 22);

  const allValues = rows.flatMap((r) => [r.income, r.outcome, r.profit]);
  const { min, max } = niceAxisRange(allValues, { margin: 1.15 });
  const range = max - min || 1;
  const y = (v) => pad.t + innerH - ((v - min) / range) * innerH;
  const x = (i) => pad.l + slot * i + slot / 2;
  const yZero = y(0);
  const ticks = 5;
  const tickVals = Array.from({ length: ticks + 1 }, (_, i) => min + (range / ticks) * i);
  const labelEvery = Math.max(1, Math.ceil(n / 10));

  const linePoints = (key) => rows.map((r, i) => `${x(i)},${y(r[key])}`).join(' ');

  return (
    <Paper
      variant="outlined"
      sx={{ borderColor: gridColor, boxShadow: 'none', bgcolor: dark ? '#0c1a29' : theme.palette.background.paper, borderRadius: 1.5, p: 1.25, height: '100%', display: 'flex', flexDirection: 'column', minHeight: 0 }}
    >
      <Stack direction="row" alignItems="center" justifyContent="space-between" flexWrap="wrap" useFlexGap sx={{ flexShrink: 0, mb: 0.5 }}>
        <Typography sx={{ fontSize: 'clamp(12px, 1.2vh, 15px)', fontWeight: 800 }}>Diagram Harian — Pemasukan vs Pengeluaran vs Profit/Loss</Typography>
        <Stack direction="row" spacing={1.5}>
          <LegendDot color={blue} label="Pemasukan" />
          <LegendDot color={pink} label="Pengeluaran" />
          <LegendDot color={green} label="Profit" />
          <LegendDot color={red} label="Loss" />
        </Stack>
      </Stack>
      {rows.length === 0 ? (
        <Stack flex={1} alignItems="center" justifyContent="center">
          <Typography color="text.secondary" sx={{ fontSize: 12 }}>
            Tidak ada data harian untuk rentang tanggal ini.
          </Typography>
        </Stack>
      ) : (
        <Box sx={{ flex: 1, minHeight: 0 }}>
          <Box component="svg" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" sx={{ width: '100%', height: '100%', display: 'block' }} role="img" aria-label="Diagram harian pemasukan vs pengeluaran vs profit/loss">
            {tickVals.map((v, i) => (
              <g key={i}>
                <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} stroke={gridColor} strokeWidth="1" />
                <text x={pad.l - 8} y={y(v) + 4} textAnchor="end" fontSize="10.5" fill={muted}>
                  {fmtRp(v / 1e6, 0).replace('Rp ', '')} Jt
                </text>
              </g>
            ))}
            {/* garis nol tebal: batas negatif/positif (R9) */}
            <line x1={pad.l} x2={W - pad.r} y1={yZero} y2={yZero} stroke={muted} strokeWidth="1.5" />

            {rows.map((r, i) => {
              const positive = r.profit >= 0;
              const barY = positive ? y(r.profit) : yZero;
              const barH = Math.abs(y(r.profit) - yZero);
              return <rect key={`b${i}`} x={x(i) - barW / 2} y={barY} width={barW} height={Math.max(1, barH)} fill={positive ? green : red} rx={2} />;
            })}

            <polyline points={linePoints('income')} fill="none" stroke={blue} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
            <polyline points={linePoints('outcome')} fill="none" stroke={pink} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />

            {rows.map((r, i) =>
              i % labelEvery === 0 ? (
                <text key={`x${i}`} x={x(i)} y={H - 8} textAnchor="middle" fontSize="10.5" fill={muted}>
                  {fmtDateShort(r.date)}
                </text>
              ) : null
            )}
          </Box>
        </Box>
      )}
    </Paper>
  );
}

function LegendDot({ color, label }) {
  return (
    <Stack direction="row" spacing={0.5} alignItems="center">
      <Box sx={{ width: 9, height: 9, borderRadius: '50%', bgcolor: color, flexShrink: 0 }} />
      <Typography sx={{ fontSize: 11 }}>{label}</Typography>
    </Stack>
  );
}
