'use client';

// EVALMINING-001: kartu konten kolom kiri (1/4 lebar) — border tipis abu-abu DATAR (TANPA glow),
// bar horizontal per kategori (grade/pit) dgn label sumbu Y (kategori) + sumbu X (Nilai Rp),
// hijau=untung / merah=rugi. Dipakai utk kartu #1 "Profit/Loss per Jenis Muatan" & #2
// "Profit/Loss per Lokasi Pit" (PRD §5). `items` yang value-nya null dirender sbg baris "-"
// TANPA bar (bukan bar nol) sesuai R10; array kosong TIDAK dipaksa tampil placeholder "0" (§5.2).

import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import { fmtRp } from '../transform';

const W = 520;

export default function ProfitLossBarCard({ title, items, showCategoryLabel = true }) {
  const theme = useTheme();
  const dark = theme.palette.mode === 'dark';
  const green = theme.palette.success.main || '#00e676';
  const red = theme.palette.error.main || '#ff1744';
  const muted = dark ? '#91a4b7' : theme.palette.text.secondary;
  const gridColor = dark ? 'rgba(145,164,183,0.18)' : theme.palette.divider;

  const numeric = (items || []).filter((i) => i.value !== null && i.value !== undefined);
  const maxAbs = Math.max(1, ...numeric.map((i) => Math.abs(i.value)));
  const pad = { l: showCategoryLabel ? 92 : 18, r: 18, t: 10, b: 26 };
  const rowH = 46;
  const innerW = W - pad.l - pad.r;
  const H = pad.t + rowH * Math.max(1, (items || []).length) + pad.b;
  const zeroX = pad.l + innerW / 2;
  // Bar hanya mengisi 62% radius grid (bukan 100%) supaya SELALU ada ruang utk label nilai di
  // luar ujung bar, bahkan utk item bernilai maxAbs (yang kalau 100% akan menabrak tepi kartu).
  const scale = (innerW / 2 / maxAbs) * 0.62;
  const ticks = [-maxAbs, -maxAbs / 2, 0, maxAbs / 2, maxAbs];

  return (
    <Paper
      variant="outlined"
      sx={{
        borderColor: gridColor,
        borderWidth: 1,
        boxShadow: 'none',
        bgcolor: dark ? '#0c1a29' : theme.palette.background.paper,
        borderRadius: 1.5,
        p: 1.25,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        minHeight: 0
      }}
    >
      <Typography sx={{ fontSize: 'clamp(12px, 1.2vh, 15px)', fontWeight: 800, mb: 0.5, flexShrink: 0 }}>{title}</Typography>
      {!items || items.length === 0 ? (
        <Stack flex={1} alignItems="center" justifyContent="center">
          <Typography color="text.secondary" sx={{ fontSize: 12 }}>
            Tidak ada data untuk filter ini.
          </Typography>
        </Stack>
      ) : (
        <Box sx={{ flex: 1, minHeight: 0, display: 'flex' }}>
          <Box component="svg" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" sx={{ width: '100%', height: '100%' }} role="img" aria-label={title}>
            {ticks.map((t, i) => {
              const x = zeroX + t * scale;
              return (
                <g key={i}>
                  <line x1={x} x2={x} y1={pad.t} y2={H - pad.b} stroke={gridColor} strokeWidth="1" />
                  <text x={x} y={H - pad.b + 14} textAnchor="middle" fontSize="10" fill={muted}>
                    {fmtRp(t / 1e6, 0).replace('Rp ', '')} Jt
                  </text>
                </g>
              );
            })}
            <text x={zeroX} y={H - 4} textAnchor="middle" fontSize="10.5" fontWeight="700" fill={muted}>
              Nilai Profit / Loss (Rp)
            </text>
            {items.map((item, i) => {
              const y = pad.t + rowH * i;
              const cy = y + rowH / 2;
              const hasValue = item.value !== null && item.value !== undefined;
              const barW = hasValue ? Math.abs(item.value) * scale : 0;
              const positive = hasValue && item.value >= 0;
              const barX = positive ? zeroX : zeroX - barW;
              const color = positive ? green : red;
              return (
                <g key={item.grade || item.pit}>
                  {showCategoryLabel && (
                    <text x={pad.l - 10} y={cy + 4} textAnchor="end" fontSize="12" fontWeight="700" fill={dark ? '#f5f9fc' : theme.palette.text.primary}>
                      {item.grade || item.pit}
                    </text>
                  )}
                  {hasValue ? (
                    <>
                      <rect x={barX} y={cy - 11} width={Math.max(1, barW)} height={22} rx={3} fill={color} />
                      <text x={positive ? barX + barW + 8 : barX - 8} y={cy + 4} textAnchor={positive ? 'start' : 'end'} fontSize="11.5" fontWeight="800" fill={color}>
                        {fmtRp(item.value)}
                      </text>
                    </>
                  ) : (
                    <text x={zeroX} y={cy + 4} textAnchor="middle" fontSize="12" fill={muted}>
                      -
                    </text>
                  )}
                </g>
              );
            })}
          </Box>
        </Box>
      )}
    </Paper>
  );
}
