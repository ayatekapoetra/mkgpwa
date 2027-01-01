'use client';

// EVALMINING-001: kartu konten kolom kiri (1/4 lebar) — border tipis abu-abu DATAR (TANPA glow),
// bar horizontal per kategori (grade/pit) dgn label sumbu Y (kategori) + sumbu X (Nilai Rp),
// hijau=untung / merah=rugi. Dipakai utk kartu #1 "Profit/Loss per Jenis Muatan" & #2
// "Profit/Loss per Lokasi Pit" (PRD §5). `items` yang value-nya null dirender sbg baris "-"
// TANPA bar (bukan bar nol) sesuai R10; array kosong TIDAK dipaksa tampil placeholder "0" (§5.2).
//
// EVALMINING-001-FE-25 (owner 1 Jan 2027 WITA): SEBELUMNYA SVG dirender dgn
// viewBox + width:'100%'/height:'100%' (scaling proporsional mengikuti ukuran Box
// pembungkus) -> rowH/fontSize (atribut SVG dalam unit viewBox) ikut membesar/mengecil
// kalau kartu di-resize (misal jumlah item pit bertambah, flex-basis card berubah).
// FIX: ukur LEBAR render nyata container via ResizeObserver (real CSS px, sx), lalu
// render svg dgn width={realWidth} height={H} viewBox={`0 0 ${realWidth} ${H}`} (viewBox
// 1:1 dgn ukuran render, BUKAN di-stretch) -> 1 unit svg = 1 px layar PERSIS, sehingga
// rowH/fontSize yg ditulis sbg angka piksel SUNGGUH piksel layar, tidak ikut scale lagi
// (AC2, AC5). Tinggi (H) dihitung dari rowH FIXED * n + padding FIXED -> card/Paper
// BOLEH pendek/membesar mengikuti jumlah item (AC6), tapi rowH & font TIDAK pernah
// ikut berubah ukuran.
//
// Align dgn StrippingRatioTable (AC1): index.js mengukur row nyata (getBoundingClientRect)
// tabel SR via DOM query (TIDAK mengubah StrippingRatioTable.js — scope murni file ini +
// index.js, AC7) lalu mengoper `topOffsetPx` (jarak dari atas Box ke tengah baris pertama
// tabel SR) & `fixedRowH` (tinggi baris nyata tabel SR) KHUSUS ke kartu "Lokasi Pit" supaya
// posisi Y tiap bar segaris persis dgn baris tabel SR yang sama urutannya.

import { useLayoutEffect, useRef, useState } from 'react';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import { fmtRp } from '../transform';

// Fallback (dipakai sebelum ResizeObserver dapat ukuran nyata, atau utk kartu "Jenis
// Muatan" yang TIDAK menerima fixedRowH/topOffsetPx dari index.js — tetap FIXED, tidak
// auto-scale ikut kartu).
const W_FALLBACK = 520;
const ROW_H_DEFAULT = 38;
const PAD_T_DEFAULT = 10;
const BAR_THICKNESS = 22; // px NYATA, konstan — TIDAK ikut rowH/jumlah item (AC2)

export default function ProfitLossBarCard({ title, items, showCategoryLabel = true, showCaption = true, fixedRowH, topOffsetPx, targetRowCenterY }) {
  const theme = useTheme();
  const dark = theme.palette.mode === 'dark';
  const green = theme.palette.success.main || '#00e676';
  const red = theme.palette.error.main || '#ff1744';
  const muted = dark ? '#91a4b7' : theme.palette.text.secondary;
  const gridColor = dark ? 'rgba(145,164,183,0.18)' : theme.palette.divider;

  const containerRef = useRef(null);
  const [renderW, setRenderW] = useState(W_FALLBACK);
  const [containerTop, setContainerTop] = useState(null);

  // Ukur LEBAR + POSISI-Y render nyata (px layar) container via ResizeObserver — svg akan
  // dirender dgn width/viewBox = renderW PERSIS (1:1), jadi horizontal TETAP responsif mengikuti
  // lebar kartu TANPA pernah men-stretch/distorsi vertikal (rowH/font tidak terpengaruh).
  // containerTop (viewport, getBoundingClientRect) dipakai utk AC1: menghitung pad.t supaya bar
  // PERTAMA jatuh PERSIS di targetRowCenterY (posisi Y absolut baris pertama tabel SR yg diukur
  // index.js) — containerTop TIDAK terpengaruh tinggi svg sendiri (ditentukan elemen DI ATASnya:
  // Title, jadi stabil walau H berubah krn jumlah item, sehingga konvergen tanpa loop tak stabil).
  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0) {
        setRenderW((prev) => (Math.abs(prev - rect.width) < 0.5 ? prev : rect.width));
      }
      setContainerTop((prev) => (prev !== null && Math.abs(prev - rect.top) < 0.5 ? prev : rect.top));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const numeric = (items || []).filter((i) => i.value !== null && i.value !== undefined);
  const maxAbs = Math.max(1, ...numeric.map((i) => Math.abs(i.value)));
  const W = renderW;
  const rowH = fixedRowH ?? ROW_H_DEFAULT; // FIXED px NYATA — tidak ikut jumlah item (AC2/AC5)
  // AC1: kalau targetRowCenterY (posisi Y absolut baris pertama tabel SR) & containerTop
  // (posisi Y absolut container svg kartu ini, keduanya getBoundingClientRect viewport) sudah
  // terukur -> pad.t dihitung supaya CENTER bar pertama (pad.t + rowH/2) jatuh PERSIS di
  // (targetRowCenterY - containerTop). Sebelum terukur (render pertama) pakai fallback default.
  const padT =
    targetRowCenterY != null && containerTop != null
      ? Math.max(0, targetRowCenterY - containerTop - rowH / 2)
      : topOffsetPx ?? PAD_T_DEFAULT;
  const pad = { l: showCategoryLabel ? 92 : 18, r: 18, t: padT, b: 26 };
  const innerW = W - pad.l - pad.r;
  const n = Math.max(1, (items || []).length);
  const H = pad.t + rowH * n + pad.b; // tinggi TOTAL svg = piksel nyata, kartu boleh tumbuh (AC6)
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
        // AC6: kartu bisa membesar mengikuti tinggi svg NYATA (jika data banyak) — height:'auto'
        // + minHeight:'100%' supaya TETAP mengisi penuh area flex-basis saat data sedikit (hasil
        // identik perilaku lama), tapi TIDAK memaksa svg ter-squeeze/overflow saat data banyak.
        height: 'auto',
        minHeight: '100%',
        display: 'flex',
        flexDirection: 'column',
        minWidth: 0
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
        <Box ref={containerRef} sx={{ flex: '1 1 auto', minHeight: 0, minWidth: 0, width: '100%' }}>
          <Box
            component="svg"
            width={W}
            height={H}
            viewBox={`0 0 ${W} ${H}`}
            role="img"
            aria-label={title}
            sx={{ display: 'block' }}
          >
            {ticks.map((t, i) => {
              const x = zeroX + t * scale;
              return (
                <g key={i}>
                  <line x1={x} x2={x} y1={pad.t} y2={H - pad.b} stroke={gridColor} strokeWidth="1" />
                  <text x={x} y={H - pad.b + 14} textAnchor="middle" fontSize="10.5" fill={muted}>
                    {fmtRp(t / 1e6, 0).replace('Rp ', '')} Jt
                  </text>
                </g>
              );
            })}
            {showCaption && (
              <text x={zeroX} y={H - 4} textAnchor="middle" fontSize="10.5" fontWeight="700" fill={muted}>
                Nilai Profit / Loss (Rp)
              </text>
            )}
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
                      <rect x={barX} y={cy - BAR_THICKNESS / 2} width={Math.max(1, barW)} height={BAR_THICKNESS} rx={3} fill={color} />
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
