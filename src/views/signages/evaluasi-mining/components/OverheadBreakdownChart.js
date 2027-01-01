'use client';

// EVALMINING-001-FE-20: Page 8/8 Mobile BARU — "Overhead" / "Penyusun Biaya Overhead". SAMA
// PERSIS pola kartu Page 7 "Diagram Harian" (DailyComboChart.js): card border tipis flat, header
// judul 2 baris fontSize SAMA (clamp(12px,1.2vh,15px) fontWeight 800, lihat keputusan final owner
// soal judul Page 6 — baris kedua TIDAK boleh lebih kecil), legend.
//
// EVALMINING-001-FE-21 (owner review 1 Jan 2027, SALAH INTERPRETASI, lihat FE-22 di bawah):
// sempat diubah jadi N batang per PERIODE BULAN. Field API-nya (overhead_breakdown_periods) & isi
// koreksi itu DIHAPUS TOTAL di FE-22 -- lihat catatan FE-22 di bawah, yang berlaku sekarang.
//
// EVALMINING-001-FE-22 (koreksi owner 1 Jan 2027 WITA): "Seharusnya harian team, tapi hasilnya
// akumulasi bulanan (month to date)" — FE-21 SALAH INTERPRETASI (1 batang per PERIODE BULAN).
// Dikoreksi jadi 1 batang per HARI, PERSIS granularity Page 6/7 (DailyComboChart.js) — field API
// sumbernya JUGA diganti BE-21 (t_24dcc967, SHA 079a163f): `overhead_breakdown_periods` (per
// periode bulan) -> `overhead_breakdown_harian` (1 entri per TANGGAL filter, REUSE
// spreadMonthlyLump per kelompok, lihat api/evaluasi-mining.js#decodeEvaluasiMiningSummary ->
// overheadHarian, field lama TIDAK backward-compat, dihapus total).
// Prop diganti dari `periods` (array per periode bulan) jadi `rows` (array per hari, SAMA nama
// prop `data`-nya DailyComboChart pakai `rows` secara internal) -- [{tanggal, items}].
// Sumbu X: label tanggal angka saja (fmtDateNumberOnly, REUSE dari transform.js, fungsi SAMA
// PERSIS dipakai DailyComboChart.js Mobile) + labelEvery anti-overlap (pola SAMA n/7 Mobile).
// Legend TETAP 1 legend GLOBAL di atas chart (keputusan FE-21 itu masih valid/bagus, dipertahankan
// FE-22 — BUKAN diulang per batang).
// AC4: array `rows` KOSONG TOTAL (filter tidak overlap tanggal manapun) -> "Tidak ada data
// Overhead untuk periode ini", pola SAMA PERSIS Page 4 (MobileProfitLossVerticalChart.js) saat
// list kosong. Hari INDIVIDUAL yang kosong (items: []) TETAP render batang 0/nyaris-0 -- TIDAK
// di-skip dari sumbu X (AC4, supaya sumbu tanggal tetap lengkap konsisten Page 6).
// Total besar di atas = SUM semua hari yang tampil (grand total), TANPA suffix "N periode" lagi
// (granularity sekarang harian, bukan bulanan — suffix itu konsep FE-21 yang sudah dihapus).
// Sumbu Y non-linear: REUSE fwd() dari transform.js (fungsi SAMA PERSIS dipakai
// DailyComboChart.js, FE-18/20/21) — kelompok ke-8 "Alokasi" (~Rp845jt/bulan, setelah displit
// harian jadi jauh lebih kecil per hari tapi tetap proporsi terbesar) jauh lebih besar dari
// kelompok lain, power scale membuat kelompok kecil tetap kebagian ruang visual terbaca.

import { useCallback, useRef, useState } from 'react';

import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import { fmtRpShort, fmtDateNumberOnly, fwd } from '../transform';

// Warna 8 kelompok (AC desain, REUSE FE-20/21): 7 warna dari palet COST_COMPONENTS existing
// (DailyComboChart.js) + 1 warna "Alokasi" (#ff6e40, oranye-merah) — sengaja BEDA dari warna garis
// Profit/Loss (#ff9100) supaya tidak rancu scr visual meski 2 chart beda halaman.
const COLORS8 = ['#00c853', '#00e676', '#90a4ae', '#ffca28', '#2979ff', '#ff4fa3', '#b388ff', '#ff6e40'];

const FALLBACK_W = 320;
const FALLBACK_H = 300;
const PAD_T = 14;
const PAD_B = 22; // ruang utk label tanggal di bawah tiap batang (pola PAD_B DailyComboChart)
const MAX_BAR_W = 22; // lebar batang saat slot lega, dikecilkan otomatis kalau slot sempit (N hari banyak)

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

/** 8 kelompok dari 1 hari -> segmen stacked bar siap dirender (warna + posisi y via yFn). */
function buildSegments(items, yFn) {
  let cum = 0;
  return (items || []).map((item, i) => {
    const v = Math.max(0, Number(item.nilaiRp) || 0);
    const yTop = yFn(cum + v);
    const yBottom = yFn(cum);
    cum += v;
    return { ...item, color: COLORS8[i % COLORS8.length], yTop, height: Math.max(0, yBottom - yTop) };
  });
}

export default function OverheadBreakdownChart({ rows }) {
  const theme = useTheme();
  const dark = theme.palette.mode === 'dark';
  const muted = dark ? '#91a4b7' : theme.palette.text.secondary;
  const gridColor = dark ? 'rgba(145,164,183,0.18)' : theme.palette.divider;
  const labelColor = dark ? '#f5f9fc' : theme.palette.text.primary;

  const [setBoxRef, { w: W, h: H }] = useMeasuredBox(FALLBACK_W, FALLBACK_H);

  const list = rows || [];
  // AC (FE-22, PERSIS aturan FE-21 yg dipertahankan): total besar di atas = SUM seluruh hari yg
  // tampil (hari kosong ikut di-SUM, tapi nilainya 0 jadi tidak mempengaruhi hasil).
  const dayTotal = (hari) => (hari.items || []).reduce((s, it) => s + (Number(it.nilaiRp) || 0), 0);
  const grandTotal = list.reduce((s, hari) => s + dayTotal(hari), 0);

  const n = Math.max(1, list.length);
  const innerH = H - PAD_T - PAD_B;
  // Skala Y dibangun dari MAX total per-hari (bukan grandTotal gabungan) supaya tiap batang
  // individual tetap proporsional terhadap tinggi kartu -- headroom 5% sama pola FE-20/21.
  const maxDayTotal = list.length ? Math.max(...list.map(dayTotal)) : 0;
  const maxForScale = Math.max(maxDayTotal, 1) * 1.05;
  const fMax = fwd(maxForScale) || 1;
  // EVALMINING-001-FE-18/20/21/22: y(v) non-linear (power scale fwd()) — REUSE fungsi SAMA PERSIS
  // dgn DailyComboChart.js (transform.js), KONSISTEN dgn Page 7 (bukan skala linear baru).
  const y = (v) => PAD_T + innerH - (fwd(v) / fMax) * innerH;
  const slot = W / n;
  const barW = Math.min(slot * 0.55, MAX_BAR_W);
  const barX = (i) => slot * i + slot / 2 - barW / 2;
  // EVALMINING-001-FE-15/19 (REUSE pola DailyComboChart.js Mobile compactAxis): jumlah label
  // tanggal yang tampil dibatasi n/7 supaya antar tanggal tidak berhimpitan (Page 8 Mobile
  // SELALU compact, tidak punya varian Desktop/TV).
  const labelEvery = Math.max(1, Math.ceil(n / 7));

  // AC2: N batang (N = jumlah HARI dari API, PERSIS jumlah tanggal dalam rentang filter — hari
  // tanpa data TETAP 1 slot, items:[] -> 8 segmen tinggi 0), dihitung dgn yFn tunggal `y` di atas
  // supaya seluruh hari berbagi 1 skala Y (AC: antar hari tetap bisa dibandingkan scr visual).
  const bars = list.map((hari) => ({
    ...hari,
    segments: buildSegments(hari.items, y)
  }));

  // Legend GLOBAL (AC: 1 legend di atas, BUKAN per-batang) -- diambil dari hari PERTAMA yg punya
  // items (semua hari berbagi 8 kelompok yg sama, urutan_tampil konsisten).
  const legendItems = (bars.find((b) => (b.items || []).length)?.items || []).map((item, i) => ({
    kelompok: item.kelompok,
    color: COLORS8[i % COLORS8.length]
  }));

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
        <Stack spacing={0.5} sx={{ flex: 1, minHeight: 0 }}>
          {/* AC: total SEMUA hari (SUM nilai_rp semua kelompok semua hari) sbg angka besar di
              atas chart. FE-22: suffix "(N periode)" FE-21 DIHAPUS -- granularity sekarang
              harian, bukan bulanan, jadi tidak ada lagi konsep "N periode". */}
          <Stack alignItems="center" sx={{ flexShrink: 0 }}>
            <Typography sx={{ fontSize: 'clamp(18px, 2.6vh, 26px)', fontWeight: 900, lineHeight: 1.1, color: labelColor }}>{fmtRpShort(grandTotal)}</Typography>
            <Typography sx={{ fontSize: 9.5, color: muted }}>Total Overhead</Typography>
          </Stack>

          {/* Legend GLOBAL 1 area wrap di atas chart (bukan per-batang) -> tidak berulang walau N hari banyak. */}
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap rowGap={0.35} justifyContent="center" sx={{ flexShrink: 0 }}>
            {legendItems.map((it) => (
              <Stack key={it.kelompok} direction="row" spacing={0.4} alignItems="center">
                <Box sx={{ width: 7, height: 7, borderRadius: 0.5, bgcolor: it.color, flexShrink: 0 }} />
                <Typography sx={{ fontSize: 8.5, lineHeight: 1, color: labelColor }}>{it.kelompok}</Typography>
              </Stack>
            ))}
          </Stack>

          {/* AC2: viewport chart tunggal, N batang (1 per HARI) berdampingan, sumbu X = label
              tanggal angka (REUSE fmtDateNumberOnly + labelEvery, pola PERSIS DailyComboChart.js Mobile). */}
          <Box ref={setBoxRef} sx={{ flex: 1, minHeight: 0, display: 'flex' }}>
            <Box component="svg" viewBox={`0 0 ${W} ${H}`} sx={{ width: '100%', height: '100%', display: 'block' }} role="img" aria-label="Stacked bar penyusun biaya Overhead per hari">
              <line x1={0} x2={W} y1={y(0)} y2={y(0)} stroke={muted} strokeWidth="1.5" />
              {bars.map((bar, i) => (
                <g key={bar.tanggal}>
                  {bar.segments.map((s) => (
                    <rect key={s.kelompok} x={barX(i)} y={s.yTop} width={barW} height={Math.max(s.height, 1)} fill={s.color} />
                  ))}
                  {/* sumbu X: label tanggal angka, hanya tiap labelEvery (AC2, anti-overlap). */}
                  {i % labelEvery === 0 && (
                    <text x={slot * i + slot / 2} y={H - 8} textAnchor="middle" fontSize="9.5" fill={muted}>
                      {fmtDateNumberOnly(bar.tanggal)}
                    </text>
                  )}
                </g>
              ))}
            </Box>
          </Box>
        </Stack>
      )}
    </Paper>
  );
}

// AC cross-check: export kecil (pure function, testable tanpa render komponen React) dipakai
// verifikasi SUM semua hari = total besar yg ditampilkan di atas chart.
export function sumOverheadHarian(rows) {
  return (rows || []).reduce((s, hari) => s + (hari.items || []).reduce((ss, it) => ss + (Number(it.nilaiRp) || 0), 0), 0);
}
