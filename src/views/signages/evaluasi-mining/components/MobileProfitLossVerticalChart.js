'use client';

// EVALMINING-001-FE-6: chart bar VERTIKAL khusus Mobile Page 3 & 4, mengikuti geometri PERSIS
// mockup disetujui owner (evalmining-mobile-mockup-v2.html, Page 3, viewBox 342x762): bar
// diverging naik (untung)/turun (rugi) dari satu garis zero-line horizontal di tengah, label
// KATEGORI dikumpulkan jadi SATU baris horizontal di PALING BAWAH chart (bukan di samping tiap
// bar spt komponen desktop ProfitLossBarCard.js), value Rp selalu ditempatkan DI LUAR ujung bar
// (atas kalau untung, bawah kalau rugi) — tidak pernah overlap dgn baris label kategori krn scale
// bar dihitung dari region (atas/bawah zero-line) yang PALING SEMPIT (AC2).
//
// AC1/AC7: komponen BARU, TERPISAH dari ProfitLossBarCard.js (tetap dipakai apa adanya di
// Desktop/TV, tidak disentuh sama sekali di task ini).
// AC6: item.value null/undefined -> label "-" tanpa bar (reuse pola ProfitLossBarCard.js).

import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import { fmtRpShort } from '../transform';

const W = 342;
const H = 360;
const PAD_L = 16;
const PAD_R = 16;
const PAD_TOP = 14; // ruang di atas svg sblm bar/label bar untung tertinggi
const LABEL_ROW_H = 34; // baris kategori paling bawah (terpisah dr value label)
const VALUE_GAP = 18; // jarak ujung bar -> value label, SEKALIGUS batas aman thd label kategori
const BAR_W_MAX = 46; // lebar bar mengikuti mockup (rx 8, lebar ~46.2)
const GAP_MIN = 10;
const BAR_RADIUS = 8;

export default function MobileProfitLossVerticalChart({ title, items }) {
  const theme = useTheme();
  const dark = theme.palette.mode === 'dark';
  const green = theme.palette.success.main || '#00e676';
  const red = theme.palette.error.main || '#ff1744';
  const muted = dark ? '#91a4b7' : theme.palette.text.secondary;
  const gridColor = dark ? 'rgba(145,164,183,0.18)' : theme.palette.divider;
  const labelColor = dark ? '#f5f9fc' : theme.palette.text.primary;

  const list = items || [];
  const n = Math.max(1, list.length);
  const numeric = list.filter((i) => i.value !== null && i.value !== undefined);
  const maxAbs = Math.max(1, ...numeric.map((i) => Math.abs(i.value)));

  const innerW = W - PAD_L - PAD_R;
  const barW = Math.min(BAR_W_MAX, (innerW - GAP_MIN * (n - 1)) / n);
  const totalBarsW = barW * n + GAP_MIN * Math.max(0, n - 1);
  const startX = PAD_L + Math.max(0, (innerW - totalBarsW) / 2);

  const zeroY = H * 0.42; // garis zero lebih tinggi dr tengah -> ruang bawah lbh luas (mockup)
  const labelRowY = H - 10; // baseline baris kategori, dlm zona LABEL_ROW_H
  // Region tersedia utk bar+value label di tiap arah; scale dihitung dr region TERSEMPIT
  // supaya bar paling ekstrem (maxAbs) di arah manapun TIDAK PERNAH menabrak label kategori.
  const upRegion = zeroY - PAD_TOP - VALUE_GAP;
  const downRegion = H - LABEL_ROW_H - zeroY - VALUE_GAP;
  const minRegion = Math.max(10, Math.min(upRegion, downRegion));
  const scale = minRegion / maxAbs;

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
      {list.length === 0 ? (
        <Stack flex={1} alignItems="center" justifyContent="center">
          <Typography color="text.secondary" sx={{ fontSize: 12 }}>
            Tidak ada data untuk filter ini.
          </Typography>
        </Stack>
      ) : (
        <Box sx={{ flex: 1, minHeight: 0, display: 'flex' }}>
          <Box component="svg" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" sx={{ width: '100%', height: '100%' }} role="img" aria-label={title}>
            <line x1={PAD_L} x2={W - PAD_R} y1={zeroY} y2={zeroY} stroke={gridColor} strokeWidth="1.5" />
            {list.map((item, i) => {
              const label = item.grade || item.pit || '-';
              const cx = startX + barW / 2 + i * (barW + GAP_MIN);
              const hasValue = item.value !== null && item.value !== undefined;
              const barH = hasValue ? Math.max(1, Math.abs(item.value) * scale) : 0;
              const positive = hasValue && item.value >= 0;
              const color = positive ? green : red;
              const barY = positive ? zeroY - barH : zeroY;
              const valueY = positive ? barY - (VALUE_GAP - 8) : barY + barH + VALUE_GAP;
              return (
                <g key={`${label}-${i}`}>
                  {hasValue ? (
                    <>
                      <rect x={cx - barW / 2} y={barY} width={barW} height={barH} rx={BAR_RADIUS} fill={color} />
                      <text x={cx} y={valueY} textAnchor="middle" fontSize="11" fontWeight="800" fill={color}>
                        {fmtRpShort(item.value)}
                      </text>
                    </>
                  ) : (
                    <text x={cx} y={zeroY + 4} textAnchor="middle" fontSize="12" fill={muted}>
                      -
                    </text>
                  )}
                  <text x={cx} y={labelRowY} textAnchor="middle" fontSize="10.5" fontWeight="700" fill={labelColor}>
                    {label}
                  </text>
                </g>
              );
            })}
          </Box>
        </Box>
      )}
    </Paper>
  );
}
