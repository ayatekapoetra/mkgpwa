'use client';

// EVALMINING-001-FE-20: Page 8/8 Mobile BARU — "Overhead" / "Penyusun Biaya Overhead". SAMA
// PERSIS pola kartu Page 7 "Diagram Harian" (DailyComboChart.js): card border tipis flat, header
// judul 2 baris fontSize SAMA (clamp(12px,1.2vh,15px) fontWeight 800, lihat keputusan final owner
// soal judul Page 6 — baris kedua TIDAK boleh lebih kecil), legend.
//
// EVALMINING-001-FE-21 (owner review 1 Jan 2027): "Harusnya bar yang ditampilkan ada beberapa
// sesuai dengan start dan stop date yang dipilih seperti konsep tampilan pada chart di page 6" —
// diubah dari 1 bar TUNGGAL jadi N BATANG, 1 batang per periode bulan Overhead yang overlap filter
// tanggal (konsep SAMA Page 6/DailyComboChart.js = 1 batang per hari). Field API sumbernya JUGA
// sudah diganti BE-20 (t_3f8a4a30, SHA dcfed18f): `overhead_breakdown` flat -> `overhead_breakdown_periods`
// (array per periode, lihat api/evaluasi-mining.js#decodeEvaluasiMiningSummary -> overheadPeriods,
// field lama TIDAK backward-compat, dihapus total).
// Desain: SATU code path generik render N slot sumbu X (N=1 termasuk di dalamnya, TIDAK ada
// logic spesial "kalau cuma 1 periode pakai layout lama") -- saat filter hanya 1 bulan (array
// 1 elemen) hasilnya otomatis tetap 1 batang 8 segmen, visual/angka SAMA seperti sebelum FE-21.
// Legend dipindah jadi 1 LEGEND GLOBAL di atas chart (bukan di samping tiap batang, pola FE-20
// lama) supaya tidak berulang/memakan ruang kalau periode makin banyak -- kolom kanan bar tunggal
// FE-20 tidak muat lagi begitu ada N>1 batang berdampingan.
//
// AC4 (lama, masih relevan): array period KOSONG SELURUHNYA (filter tidak overlap periode
// manapun) -> "Tidak ada data Overhead untuk periode ini", pola SAMA PERSIS Page 4
// (MobileProfitLossVerticalChart.js) saat list kosong.
// AC (FE-21): Total SEMUA periode (SUM total_overhead_rp semua elemen array) TETAP ditampilkan
// sbg angka besar di atas (posisi konsisten FE-20), tapi sekarang merepresentasikan gabungan
// seluruh periode yg tampil, BUKAN cuma 1 periode -- linimasa per-periode yang jadi chart utama.
// Sumbu Y non-linear: REUSE fwd() dari transform.js (fungsi SAMA PERSIS dipakai DailyComboChart.js,
// FE-18/FE-20) — kelompok ke-8 "Alokasi" (~Rp845jt) jauh lebih besar dari kelompok lain (Rp1,4jt-167jt),
// power scale membuat kelompok kecil tetap kebagian ruang visual terbaca. Skala Y dibangun dari
// MAX total-per-periode (bukan grand total gabungan) supaya tiap batang individual proporsional.
// Sumbu X: label periode bulan singkat "MMM YYYY" (mis. "Nov 2026") — granularity BULANAN, beda
// dari fmtDateShort/fmtDateNumberOnly Page 6/7 yg granularity harian, lebih natural utk periode
// Overhead yg memang per-bulan (mas_overhead_bulanan).

import { useCallback, useRef, useState } from 'react';

import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import { fmtRpShort, fwd } from '../transform';

// Warna 8 kelompok (AC desain, REUSE FE-20): 7 warna dari palet COST_COMPONENTS existing
// (DailyComboChart.js) + 1 warna "Alokasi" (#ff6e40, oranye-merah) — sengaja BEDA dari warna garis
// Profit/Loss (#ff9100) supaya tidak rancu scr visual meski 2 chart beda halaman.
const COLORS8 = ['#00c853', '#00e676', '#90a4ae', '#ffca28', '#2979ff', '#ff4fa3', '#b388ff', '#ff6e40'];

const FALLBACK_W = 320;
const FALLBACK_H = 300;
const PAD_T = 14;
const PAD_B = 26; // ruang utk label periode di bawah tiap batang
const MAX_BAR_W = 58; // lebar batang saat slot lega (N kecil), dikecilkan otomatis kalau slot sempit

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

const BULAN_PENDEK = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

/** Label periode singkat "MMM YYYY" (mis. "Nov 2026") dari tanggal ISO periode_mulai. */
function fmtPeriodeBulanTahun(isoDate) {
  if (!isoDate) return '';
  const d = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return `${BULAN_PENDEK[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/** 8 kelompok dari 1 periode -> segmen stacked bar siap dirender (warna + posisi y via yFn). */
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

export default function OverheadBreakdownChart({ periods }) {
  const theme = useTheme();
  const dark = theme.palette.mode === 'dark';
  const muted = dark ? '#91a4b7' : theme.palette.text.secondary;
  const gridColor = dark ? 'rgba(145,164,183,0.18)' : theme.palette.divider;
  const labelColor = dark ? '#f5f9fc' : theme.palette.text.primary;

  const [setBoxRef, { w: W, h: H }] = useMeasuredBox(FALLBACK_W, FALLBACK_H);

  const list = periods || [];
  // AC (FE-21): total besar di atas = SUM seluruh periode yg tampil (bukan cuma 1 periode lagi).
  const grandTotal = list.reduce((s, p) => s + (Number(p.totalOverheadRp) || 0), 0);

  const n = Math.max(1, list.length);
  const innerH = H - PAD_T - PAD_B;
  // Skala Y dibangun dari MAX total per-periode (bukan grandTotal gabungan) supaya tiap batang
  // individual tetap proporsional terhadap tinggi kartu -- headroom 5% sama pola FE-20.
  const maxPeriodTotal = list.length ? Math.max(...list.map((p) => Number(p.totalOverheadRp) || 0)) : 0;
  const maxForScale = Math.max(maxPeriodTotal, 1) * 1.05;
  const fMax = fwd(maxForScale) || 1;
  // EVALMINING-001-FE-18/20/21: y(v) non-linear (power scale fwd()) — REUSE fungsi SAMA PERSIS
  // dgn DailyComboChart.js (transform.js), KONSISTEN dgn Page 7 (bukan skala linear baru).
  const y = (v) => PAD_T + innerH - (fwd(v) / fMax) * innerH;
  const slot = W / n;
  const barW = Math.min(slot * 0.55, MAX_BAR_W);
  const barX = (i) => slot * i + slot / 2 - barW / 2;

  // AC2: N batang (N = jumlah periode dari API), tiap batang 8 segmen (SAMA logic segmen FE-20),
  // dihitung dgn yFn tunggal `y` di atas supaya seluruh periode berbagi 1 skala Y (AC: antar
  // periode tetap bisa dibandingkan scr visual).
  const bars = list.map((period) => ({
    ...period,
    segments: buildSegments(period.items, y)
  }));

  // Legend GLOBAL (AC: 1 legend di atas, BUKAN per-batang) -- diambil dari kelompok periode
  // PERTAMA yg punya items (semua periode berbagi 8 kelompok yg sama, urutan_tampil konsisten).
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
          {/* AC: total SEMUA periode (SUM total_overhead_rp) sbg angka besar di atas chart. */}
          <Stack alignItems="center" sx={{ flexShrink: 0 }}>
            <Typography sx={{ fontSize: 'clamp(18px, 2.6vh, 26px)', fontWeight: 900, lineHeight: 1.1, color: labelColor }}>{fmtRpShort(grandTotal)}</Typography>
            <Typography sx={{ fontSize: 9.5, color: muted }}>Total Overhead{list.length > 1 ? ` (${list.length} periode)` : ''}</Typography>
          </Stack>

          {/* Legend GLOBAL 1 area wrap di atas chart (bukan per-batang) -> tidak berulang walau N periode banyak. */}
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap rowGap={0.35} justifyContent="center" sx={{ flexShrink: 0 }}>
            {legendItems.map((it) => (
              <Stack key={it.kelompok} direction="row" spacing={0.4} alignItems="center">
                <Box sx={{ width: 7, height: 7, borderRadius: 0.5, bgcolor: it.color, flexShrink: 0 }} />
                <Typography sx={{ fontSize: 8.5, lineHeight: 1, color: labelColor }}>{it.kelompok}</Typography>
              </Stack>
            ))}
          </Stack>

          {/* AC2: viewport chart tunggal, N batang (1 per periode) berdampingan, sumbu X = label periode. */}
          <Box ref={setBoxRef} sx={{ flex: 1, minHeight: 0, display: 'flex' }}>
            <Box component="svg" viewBox={`0 0 ${W} ${H}`} sx={{ width: '100%', height: '100%', display: 'block' }} role="img" aria-label="Stacked bar penyusun biaya Overhead per periode">
              <line x1={0} x2={W} y1={y(0)} y2={y(0)} stroke={muted} strokeWidth="1.5" />
              {bars.map((bar, i) => (
                <g key={`${bar.periodeMulai}-${bar.periodeSelesai}`}>
                  {bar.segments.map((s) => (
                    <rect key={s.kelompok} x={barX(i)} y={s.yTop} width={barW} height={Math.max(s.height, 1)} fill={s.color} />
                  ))}
                  {/* sumbu X: label periode bulan (AC2). */}
                  <text x={slot * i + slot / 2} y={H - 8} textAnchor="middle" fontSize="9.5" fill={muted}>
                    {fmtPeriodeBulanTahun(bar.periodeMulai)}
                  </text>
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
// verifikasi SUM semua periode = total besar yg ditampilkan di atas chart.
export function sumOverheadPeriods(periods) {
  return (periods || []).reduce((s, p) => s + (Number(p.totalOverheadRp) || 0), 0);
}
