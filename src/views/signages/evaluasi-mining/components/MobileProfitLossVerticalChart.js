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
//
// EVALMINING-001-FE-7: FIX risiko distorsi SVG (code review PM, perhitungan manual menunjukkan
// distortionRatio ~2,17 karena viewBox tetap "342x360" dipaksakan preserveAspectRatio="none" ke
// kontainer mobile yang bentuknya jauh lebih portrait, ~338x770 nyata). Diperbaiki dgn AC2 pola
// (b): viewBox SEKARANG DIHITUNG DINAMIS dari ukuran kontainer SVG nyata (clientWidth/clientHeight
// via ResizeObserver), jadi viewBox SELALU match aspect ratio kontainer -> scaleX===scaleY===1
// SELALU (preserveAspectRatio tidak lagi menyebabkan distorsi krn tidak pernah terjadi scale
// berbeda per sumbu). Konstanta geometri (PAD_L, BAR_W_MAX, dst) tetap brrsatuan px — sudah benar
// krn sekarang W,H adalah PX ASLI kontainer, bukan unit arbiter 342x360 lama.
//
// EVALMINING-001-FE-8: FIX label kategori Pit (item.pit, nama ASLI mas_lokasikerja spt
// "[Kodal] PIT C1 ITAMATRA", sampai 23 char) tumpang tindih horizontal di baris label bawah —
// slot per kategori cuma ~56px (BAR_W_MAX+GAP_MIN) sedangkan 1 baris teks 23 char @10.5px jauh
// lebih lebar dari itu. Fix AC2(d): shortenCategoryLabel() buang prefix noise "[Kodal] "/"PIT "
// (transform.js, reusable+testable), lalu kalau HASILNYA masih lebih panjang dr perkiraan muat 1
// baris pd lebar slot NYATA (dihitung dr barW+GAP_MIN aktual, bukan angka tetap — supaya tetap
// aman kalau n item/barW berubah), wrapCategoryLabel() pecah jadi maks 2 baris di spasi terdekat
// tengah string, dirender via <tspan dy=...>. LABEL_ROW_H dinaikkan supaya 2 baris muat tanpa
// nabrak bar di atasnya. Grade (Page 3, "Ore High" dst) tidak punya prefix itu -> TIDAK berubah,
// TIDAK pernah perlu wrap (AC4, no regresi).
import { useCallback, useRef, useState } from 'react';

import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import { fmtRpShort, shortenCategoryLabel, wrapCategoryLabel } from '../transform';

// Fallback dipakai HANYA sblm ResizeObserver sempat mengukur (first paint/SSR) — bentuknya
// sengaja SAMA dgn desain asli supaya tidak ada "flash" layout yg terlihat beda.
const FALLBACK_W = 342;
const FALLBACK_H = 360;
const PAD_L = 16;
const PAD_R = 16;
const PAD_TOP = 14; // ruang di atas svg sblm bar/label bar untung tertinggi
// EVALMINING-001-FE-8: dinaikkan dari 34 -> 48 supaya muat label kategori 2 baris (pit panjang
// spt "C1 ITAMATRA") tanpa nabrak bar/value di atasnya. Label pendek (1 baris) tetap center di
// zona ini spt sebelumnya, cuma zona-nya skrg lbh tinggi.
const LABEL_ROW_H = 48; // baris kategori paling bawah (terpisah dr value label), muat s/d 2 baris
const LABEL_LINE_H = 12; // jarak antar baris label kategori (dipakai dy tspan baris ke-2)
const VALUE_GAP = 18; // jarak ujung bar -> value label, SEKALIGUS batas aman thd label kategori
// EVALMINING-001-FE-13 (AC1): gap kecil antara titik tinta TERENDAH (value label bar negatif,
// atau zero-line kalau tak ada bar negatif) dgn baris label kategori. labelRowY sekarang dihitung
// RELATIF thd geometri bar AKTUAL (lihat actualLowestY di bawah), bukan fixed H-10 lagi -> saat
// semua bar positif/pendek (mis. "Ore Low Rp 0"), label kategori "menempel" dekat zero-line,
// bukan terdampar jauh di baris bawah SVG yg fixed-height.
const LABEL_GAP = 16;
const BAR_W_MAX = 46; // lebar bar mengikuti mockup (rx 8, lebar ~46.2)
const GAP_MIN = 10;
const BAR_RADIUS = 8;
// EVALMINING-001-FE-8: konstanta label kategori. DEFAULT_LABEL_FONT (10.5) & MIN_LABEL_FONT (8.5,
// batas bawah legible per AC2(c)) TIDAK berubah dr sebelumnya utk grade (Page 3), HANYA dipakai
// utk menghitung scale-down kalau label PIT (Page 4) masih kepanjangan setelah dipendekkan+wrap.
// CHAR_WIDTH_BOLD_10_5 dikalibrasi dr PENGUKURAN DOM NYATA (bukan tebakan): "ITAMATRA" (8 char
// huruf besar, kasus terburuk) terukur lebar 60px @ font-size 10.5 bold -> 60/8 = 7.5px/char.
const DEFAULT_LABEL_FONT = 10.5;
const MIN_LABEL_FONT = 8.5;
const CHAR_WIDTH_BOLD_10_5 = 7.5;
const SLOT_MARGIN = 0.92; // margin aman thd slot tetangga (sisa headroom biar tdk mepet)

// AC2(b): ukur kontainer SVG nyata via ResizeObserver supaya viewBox SELALU match aspect ratio
// kontainer -> scaleX===scaleY===1, menghilangkan risiko distorsi preserveAspectRatio="none".
// Pakai CALLBACK ref (bukan useRef+useLayoutEffect dgn dep [] kosong) supaya observer DISAMBUNG
// ULANG tiap kali node di-mount/unmount — perlu krn kontainer svg ini render KONDISIONAL
// (hilang saat list kosong "Tidak ada data..."), jadi node DOM bisa berganti identitas saat
// filter berubah dari kosong -> ada data atau sebaliknya.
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

export default function MobileProfitLossVerticalChart({ title, items }) {
  const theme = useTheme();
  const dark = theme.palette.mode === 'dark';
  const green = theme.palette.success.main || '#00e676';
  const red = theme.palette.error.main || '#ff1744';
  const muted = dark ? '#91a4b7' : theme.palette.text.secondary;
  const gridColor = dark ? 'rgba(145,164,183,0.18)' : theme.palette.divider;
  const labelColor = dark ? '#f5f9fc' : theme.palette.text.primary;

  const [setBoxRef, { w: W, h: H }] = useMeasuredBox(FALLBACK_W, FALLBACK_H);

  const list = items || [];
  const n = Math.max(1, list.length);
  const numeric = list.filter((i) => i.value !== null && i.value !== undefined);
  const maxAbs = Math.max(1, ...numeric.map((i) => Math.abs(i.value)));

  const innerW = W - PAD_L - PAD_R;
  const barW = Math.min(BAR_W_MAX, (innerW - GAP_MIN * (n - 1)) / n);
  const totalBarsW = barW * n + GAP_MIN * Math.max(0, n - 1);
  const startX = PAD_L + Math.max(0, (innerW - totalBarsW) / 2);

  const zeroY = H * 0.42; // garis zero lebih tinggi dr tengah -> ruang bawah lbh luas (mockup)
  // EVALMINING-001-FE-13: labelRowY (baseline baris TERAKHIR/bawah label kategori, kalau 2 baris
  // baris pertama dirender LABEL_LINE_H di atasnya) dihitung RELATIF thd bar di bawah, lihat
  // actualLowestY setelah scale dihitung (AC1) -- bukan lagi fixed H-10.
  // Perkiraan jumlah karakter yg aman muat 1 baris pd lebar slot NYATA (barW+GAP_MIN, dihitung
  // dr n item & W aktual -> tetap aman walau n item/barW berubah), pakai CHAR_WIDTH_BOLD_10_5
  // yg dikalibrasi dr pengukuran DOM nyata (lihat komentar konstanta di atas), BUKAN tebakan.
  const slotPitch = barW + GAP_MIN;
  const maxLabelLineLen = Math.max(3, Math.floor((slotPitch * SLOT_MARGIN) / CHAR_WIDTH_BOLD_10_5));
  // EVALMINING-001-FE-8 (AC4): shorten+wrap HANYA diterapkan ke label sumber item.pit (Page 4).
  // item.grade (Page 3, mis. "Ore High"/"Limonit") dibiarkan TOTAL APA ADANYA — rawLabel 1 baris,
  // fontSize DEFAULT_LABEL_FONT tetap, PERSIS perilaku sebelum FE-8 -> nol regresi utk Page 3.
  const categoryInfo = list.map((item) => {
    const rawLabel = item.grade || item.pit || '-';
    const isPitLabel = !item.grade && !!item.pit;
    if (!isPitLabel) return { rawLabel, lines: [rawLabel], isPitLabel: false };
    const shortened = shortenCategoryLabel(rawLabel);
    return { rawLabel, lines: wrapCategoryLabel(shortened, maxLabelLineLen).slice(0, 2), isPitLabel: true };
  });
  const anyPitLabel = categoryInfo.some((c) => c.isPitLabel);
  const longestLineLen = Math.max(0, ...categoryInfo.flatMap((c) => c.lines.map((l) => l.length)));
  // Fallback kalau wrap (1 titik potong di spasi terdekat) TIDAK CUKUP memendekkan baris terpanjang
  // (mis. 1 token tanpa spasi spt "ITAMATRA" 8 char) -> AC2(c): skala font TURUN proporsional,
  // dibatasi MIN_LABEL_FONT (8.5px, masih legible). HANYA terjadi kalau ADA label pit & kepanjangan
  // -> grade (Page 3) TIDAK PERNAH masuk kondisi ini (anyPitLabel selalu false di sana) -> AC4 aman.
  const categoryFontSize =
    anyPitLabel && longestLineLen > maxLabelLineLen
      ? Math.max(MIN_LABEL_FONT, Number((DEFAULT_LABEL_FONT * (maxLabelLineLen / longestLineLen)).toFixed(2)))
      : DEFAULT_LABEL_FONT;
  // Region tersedia utk bar+value label di tiap arah; scale dihitung dr region TERSEMPIT
  // supaya bar paling ekstrem (maxAbs) di arah manapun TIDAK PERNAH menabrak label kategori.
  const upRegion = zeroY - PAD_TOP - VALUE_GAP;
  const downRegion = H - LABEL_ROW_H - zeroY - VALUE_GAP;
  const minRegion = Math.max(10, Math.min(upRegion, downRegion));
  const scale = minRegion / maxAbs;

  // EVALMINING-001-FE-13 (AC1): labelRowY sekarang RELATIF thd titik tinta terendah bar AKTUAL
  // (value label bar negatif), bukan fixed H-10. Kalau semua bar positif/pendek (tak ada bar
  // negatif), titik terendah jatuh ke zeroY -> label "menempel" dekat zero-line, persis yg owner
  // minta ("dekatkan narasi ke chartnya"). scale/upRegion/downRegion TIDAK berubah (tetap pakai
  // LABEL_ROW_H sbg alokasi ruang konservatif) supaya bar tetap TIDAK PERNAH menabrak label
  // (nol regresi perhitungan tinggi bar) -- hanya POSISI baris label yg digeser naik mendekat.
  const actualLowestY = Math.max(
    zeroY,
    ...list
      .filter((item) => item.value !== null && item.value !== undefined && item.value < 0)
      .map((item) => {
        const barH = Math.max(1, Math.abs(item.value) * scale);
        return zeroY + barH + VALUE_GAP;
      })
  );
  const labelRowY = Math.min(H - 10, actualLowestY + LABEL_GAP);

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
        <Box ref={setBoxRef} sx={{ flex: 1, minHeight: 0, display: 'flex' }}>
          <Box component="svg" viewBox={`0 0 ${W} ${H}`} sx={{ width: '100%', height: '100%' }} role="img" aria-label={title}>
            <line x1={PAD_L} x2={W - PAD_R} y1={zeroY} y2={zeroY} stroke={gridColor} strokeWidth="1.5" />
            {list.map((item, i) => {
              const { rawLabel, lines: labelLines } = categoryInfo[i];
              const cx = startX + barW / 2 + i * (barW + GAP_MIN);
              const hasValue = item.value !== null && item.value !== undefined;
              const barH = hasValue ? Math.max(1, Math.abs(item.value) * scale) : 0;
              const positive = hasValue && item.value >= 0;
              const color = positive ? green : red;
              const barY = positive ? zeroY - barH : zeroY;
              const valueY = positive ? barY - (VALUE_GAP - 8) : barY + barH + VALUE_GAP;
              return (
                <g key={`${rawLabel}-${i}`}>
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
                  <text
                    x={cx}
                    y={labelRowY}
                    textAnchor="middle"
                    fontSize={categoryFontSize}
                    fontWeight="700"
                    fill={labelColor}
                    data-cat-label="1"
                  >
                    {labelLines.length > 1 ? (
                      labelLines.map((line, li) => (
                        <tspan key={li} x={cx} dy={li === 0 ? -LABEL_LINE_H : LABEL_LINE_H}>
                          {line}
                        </tspan>
                      ))
                    ) : (
                      labelLines[0]
                    )}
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
