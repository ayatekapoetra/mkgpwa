'use client';

// EVALMINING-001-FE-20: Page 8/8 Mobile BARU — "Overhead" / "Penyusun Biaya Overhead". SAMA
// PERSIS pola kartu Page 7 "Diagram Harian" (DailyComboChart.js): card border tipis flat, header
// judul 2 baris fontSize SAMA (clamp(12px,1.2vh,15px) fontWeight 800, lihat keputusan final owner
// soal judul Page 6 — baris kedua TIDAK boleh lebih kecil), legend. Chart-nya BEDA bentuk: 1
// stacked bar VERTIKAL TUNGGAL (bukan per-hari) menjabarkan 8 kelompok penyusun Overhead periode
// filter (field API overhead_breakdown, BE-19 t_8a891d72).
//
// AC2: array kosong (filter bulan selain Nov 2026, BE belum ada baris master utk periode itu) ->
// "Tidak ada data Overhead untuk periode ini", pola SAMA PERSIS Page 4 (MobileProfitLossVerticalChart.js)
// saat list kosong.
// AC3: Total (SUM 8 segmen, dihitung client-side dari array — BE-19 sudah cross-check SUM ini
// PERSIS cocok KPI Overhead existing, selisih floating-point Rp0,003) ditampilkan sbg angka besar
// di ATAS chart.
// Sumbu Y non-linear: REUSE fwd() dari transform.js (fungsi SAMA PERSIS dipakai DailyComboChart.js,
// FE-18) — kelompok ke-8 "Alokasi" (~Rp845jt) jauh lebih besar dari kelompok lain (Rp1,4jt-167jt),
// power scale membuat kelompok kecil tetap kebagian ruang visual terbaca.
// Label tiap segmen: developer pilih pola LEGEND TERPISAH (bukan di sisi bar) — dipilih krn nama
// kelompok cukup panjang ("Pemeliharaan & Perbaikan", "Administrasi & Utilitas" dst) & beberapa
// segmen akan sangat tipis scr piksel (nilai kecil spt Bahan Bakar Rp1,4jt) -- label melekat ke
// segmen tipis itu PASTI overlap tetangganya, sedangkan legend 1 baris/kelompok GARANSI 0 overlap
// terlepas dari tinggi piksel segmen (AC4).
// Sumbu X: TIDAK ada tanggal (cuma 1 bar) -- caption "Total Overhead periode [start] s/d [stop]"
// ditaruh di bawah bar (desain: boleh kosong/caption, ini pilih caption supaya konteks periode jelas).

import { useCallback, useRef, useState } from 'react';

import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import { fmtRpShort, fmtDateShort, fwd } from '../transform';

// Warna 8 kelompok (AC desain): 7 warna REUSE dari palet COST_COMPONENTS existing (DailyComboChart.js)
// + 1 warna BARU utk kelompok ke-8 "Alokasi" (#ff6e40, oranye-merah) — sengaja BEDA dari warna garis
// Profit/Loss (#ff9100) supaya tidak rancu scr visual meski 2 chart beda halaman.
const COLORS8 = ['#00c853', '#00e676', '#90a4ae', '#ffca28', '#2979ff', '#ff4fa3', '#b388ff', '#ff6e40'];

const FALLBACK_W = 130;
const FALLBACK_H = 300;
const PAD_T = 14;
const PAD_B = 28; // ruang utk caption "Total Overhead periode..." di bawah bar
const BAR_W = 58;

// Pola identik useMeasuredBox di MobileProfitLossVerticalChart.js (EVALMINING-001-FE-7): viewBox
// dihitung dr ukuran kontainer NYATA (ResizeObserver) -> scaleX===scaleY===1 selalu, TIDAK ada
// risiko distorsi preserveAspectRatio seperti yg sempat terjadi di DailyComboChart.js (FE-16/17).
function useMeasuredBox(fallbackW, fallbackH) {
  const [box, setBox] = useState({ w: fallbackW, h: fallbackH });
  const roRef = useRef(null);

  const setRef = useCallback((node) => {
    if (roRef.current) {
      roRef.current.disconnect();
      roRef.current = null;
    }
    if (!node || typeof ResizeObserver === 'undefined') return;
    const measure = () => {
      const w = Math.round(node.clientWidth);
      const h = Math.round(node.clientHeight);
      if (w > 0 && h > 0) {
        setBox((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(node);
    roRef.current = ro;
  }, []);

  return [setRef, box];
}

export default function OverheadBreakdownChart({ items, filters }) {
  const theme = useTheme();
  const dark = theme.palette.mode === 'dark';
  const muted = dark ? '#91a4b7' : theme.palette.text.secondary;
  const gridColor = dark ? 'rgba(145,164,183,0.18)' : theme.palette.divider;
  const labelColor = dark ? '#f5f9fc' : theme.palette.text.primary;

  const [setBoxRef, { w: W, h: H }] = useMeasuredBox(FALLBACK_W, FALLBACK_H);

  const list = items || [];
  const total = list.reduce((s, item) => s + (Number(item.nilaiRp) || 0), 0);

  const innerH = H - PAD_T - PAD_B;
  // Headroom kecil (5%) di atas bar supaya segmen teratas tidak menempel tepi atas kartu —
  // pola margin headroom SAMA spt DailyComboChart.js (* 1.15), di sini dipakai lebih kecil (1.05)
  // krn cuma 1 bar tunggal (bukan time-series dgn banyak puncak yg perlu ruang ekstra).
  const maxForScale = Math.max(total, 1) * 1.05;
  const fMax = fwd(maxForScale) || 1;
  // EVALMINING-001-FE-18/FE-20: y(v) non-linear (power scale fwd()) — REUSE fungsi SAMA PERSIS
  // dgn DailyComboChart.js (transform.js), KONSISTEN dgn Page 7 (bukan skala linear baru).
  const y = (v) => PAD_T + innerH - (fwd(v) / fMax) * innerH;
  const barX = W / 2 - BAR_W / 2;

  let cum = 0;
  const segments = list.map((item, i) => {
    const v = Math.max(0, Number(item.nilaiRp) || 0);
    const yTop = y(cum + v);
    const yBottom = y(cum);
    cum += v;
    return { ...item, color: COLORS8[i % COLORS8.length], yTop, height: Math.max(0, yBottom - yTop) };
  });

  const periodLabel = filters?.start_date && filters?.stop_date ? `${fmtDateShort(filters.start_date)} s/d ${fmtDateShort(filters.stop_date)}` : '';

  return (
    <Paper
      variant="outlined"
      sx={{
        borderColor: gridColor,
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
      <Stack spacing={0} sx={{ flexShrink: 0, mb: 0.5 }}>
        <Typography sx={{ fontSize: 'clamp(12px, 1.2vh, 15px)', fontWeight: 800, lineHeight: 1.05 }}>Overhead</Typography>
        <Typography sx={{ fontSize: 'clamp(12px, 1.2vh, 15px)', fontWeight: 800, lineHeight: 1.05 }}>Penyusun Biaya Overhead</Typography>
      </Stack>

      {list.length === 0 ? (
        <Stack flex={1} alignItems="center" justifyContent="center">
          <Typography color="text.secondary" sx={{ fontSize: 12 }}>
            Tidak ada data Overhead untuk periode ini.
          </Typography>
        </Stack>
      ) : (
        <Stack spacing={0.75} sx={{ flex: 1, minHeight: 0 }}>
          {/* AC3: total (SUM 8 segmen) sbg angka besar di atas chart. */}
          <Stack alignItems="center" sx={{ flexShrink: 0 }}>
            <Typography sx={{ fontSize: 'clamp(18px, 2.6vh, 26px)', fontWeight: 900, lineHeight: 1.1, color: labelColor }}>{fmtRpShort(total)}</Typography>
            <Typography sx={{ fontSize: 9.5, color: muted }}>Total Overhead</Typography>
          </Stack>

          <Stack direction="row" spacing={1} sx={{ flex: 1, minHeight: 0 }}>
            {/* Kolom kiri: 1 bar vertikal tunggal, 8 segmen warna (urut urutan_tampil). */}
            <Box ref={setBoxRef} sx={{ flex: '0 0 auto', width: 96, minHeight: 0, display: 'flex' }}>
              <Box component="svg" viewBox={`0 0 ${W} ${H}`} sx={{ width: '100%', height: '100%', display: 'block' }} role="img" aria-label="Stacked bar penyusun biaya Overhead">
                <line x1={0} x2={W} y1={y(0)} y2={y(0)} stroke={muted} strokeWidth="1.5" />
                {segments.map((s) => (
                  <rect key={s.kelompok} x={barX} y={s.yTop} width={BAR_W} height={Math.max(s.height, 1)} fill={s.color} />
                ))}
                {/* caption sumbu X: TIDAK ada tanggal (cuma 1 bar) — label periode di bawah bar. */}
                <text x={W / 2} y={H - 8} textAnchor="middle" fontSize="8.5" fill={muted}>
                  Periode
                </text>
              </Box>
            </Box>

            {/* Kolom kanan: legend terpisah (AC4: 0 overlap terlepas dr tinggi piksel segmen). */}
            <Stack spacing={0.55} sx={{ flex: 1, minHeight: 0, justifyContent: 'center', overflow: 'hidden' }}>
              {segments.map((s) => (
                <Stack key={s.kelompok} direction="row" spacing={0.6} alignItems="center">
                  <Box sx={{ width: 8, height: 8, borderRadius: 0.5, bgcolor: s.color, flexShrink: 0 }} />
                  <Typography sx={{ fontSize: 9.5, lineHeight: 1.15, flex: 1, color: labelColor }}>{s.kelompok}</Typography>
                  <Typography sx={{ fontSize: 9.5, fontWeight: 800, flexShrink: 0, color: labelColor }}>{fmtRpShort(s.nilaiRp)}</Typography>
                </Stack>
              ))}
            </Stack>
          </Stack>

          {periodLabel && (
            <Typography sx={{ fontSize: 9, color: muted, textAlign: 'center', flexShrink: 0 }}>
              Total Overhead periode {periodLabel}
            </Typography>
          )}
        </Stack>
      )}
    </Paper>
  );
}

// AC3 cross-check: export kecil (pure function, testable tanpa render komponen React) dipakai
// verifikasi SUM 8 segmen = total besar yg ditampilkan di atas chart.
export function sumOverheadBreakdown(items) {
  return (items || []).reduce((s, item) => s + (Number(item.nilaiRp) || 0), 0);
}
