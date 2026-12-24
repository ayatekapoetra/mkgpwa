'use client';

// SITEMON-001 FIX R41 (24 Des 2026, instruksi owner persis: "Untuk page solar update saja ukuran
// kartunya sama dengan page 2"): Page 7 Mobile (Solar Keluar + Stock Tersisa) SEBELUMNYA reuse
// LiveAlertCard.js -> SolarCard.js (file yg SAMA dipakai TV/Desktop, lihat index.js:379) dengan
// padding kecil (p:1.25) & font 24px -> screenshot owner menunjukkan konten hanya mengisi
// ~30-40% tinggi kartu, banyak ruang kosong. LiveAlertCard.js/SolarCard.js TIDAK disentuh sama
// sekali (dipakai TV/Desktop, NOL dampak) — komponen BARU khusus Mobile Page 7 ini dibuat dgn
// pola duplikasi SAMA seperti MobileDailyProductionSplit.js R30/R32 (BigKpiCard Page 2): reuse
// HANYA helper visual murni getNeonCardSx/getNeonCardVisual/isZeroValue (neonStyle.js), BigKpiCard
// di-duplikasi lokal (struktur beda dari KpiCard Slides.js yg berbasis vw) dgn flex:1 (bukan vw)
// supaya kartu SUNGGUH mengisi tinggi mengikuti filosofi Page 2. Page 7 hanya 2 kartu (bukan 4
// spt Page 2) jadi masing2 flex:1 mengisi merata sisa viewport. Progress bar Stock Tersisa
// DIPERTAHANKAN (dirender sbg children di dalam BigKpiCard Stock, proporsional dgn ukuran baru).
//
// SITEMON-001 FIX R42 (24 Des 2026, instruksi owner persis: "Kecilkan saja kartunya sama dengan
// ukuran kartu di page 2. Jadi nanti akan ada ruang kosong di bawahnya."): R41 di atas membuat
// 2 kartu Solar/Stock SAMA-SAMA flex:1 TAPI dibagi hanya 2 anak growing (bukan 4 spt Page 2) ->
// tiap kartu jadi ~2x lebih tinggi drpd 1 BigKpiCard Page 2 (diverifikasi live: 370px vs 178px
// pada viewport virtual 390x844). Owner sekarang minta kartu Page 7 berukuran SAMA dgn 1 kartu
// Page 2 individual, SISA ruang DIBIARKAN KOSONG di bawah (bukan bug).
//
// FIX: `BigKpiCard` TETAP flex:1 (TIDAK diubah jadi height fixed px) karena Page 2
// (MobileDailyProductionSplit.js, BigKpiCard R32) SENDIRI JUGA memakai flex:1 murni (TIDAK ADA
// nilai height/flex-basis konstan di sana, terverifikasi baca source & getComputedStyle live) —
// ukurannya murni HASIL PEMBAGIAN flex:1 dari 4 kartu growing dalam 1 container. Supaya Page 7
// mereplikasi ukuran itu PERSIS di viewport APAPUN (bukan cuma 1 angka px tetap yg hanya cocok di
// device referensi 390x844 lalu meleset di device lain krn pageHeight dihitung per-device, lihat
// index.js FIX R23), Page 7 direstrukturisasi memakai FORMULA PEMBAGIAN YANG SAMA: 2 kartu asli
// (flex:1) + 2 `Box` KOSONG tak-terlihat (flex:1, tanpa border/bg/konten apapun — BUKAN placeholder
// visual, murni spacer flex) supaya total ada 4 anak growing persis seperti Page 2, masing2
// otomatis mendapat porsi tinggi yang SAMA dgn 1 BigKpiCard Page 2. 2 `Box` kosong inilah yang jadi
// "ruang kosong di bawah" yang diminta owner — background biasa, tidak digambar apapun.
// CATATAN toleransi: baris footer "Update terakhir..." (flexShrink:0, TAMBAHAN R41) tingginya
// (~17px) sedikit beda dari baris judul "DAILY — ORE/OB HARI INI" Page 2 (flexShrink:0, ~25px) —
// akibatnya porsi flex:1 Page 7 geser ±2px/kartu dari Page 2 (BUKAN px-perfect 100%, tapi SAMA
// PERSIS secara proporsi/formula). Diukur & dilaporkan di kartu kanban; px-perfect butuh menghapus
// footer itu (keputusan scope, belum diinstruksikan eksplisit — dibiarkan apa adanya).

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';

import { getNeonCardSx, getNeonCardVisual, isZeroValue } from '../../production-monitoring/neonStyle';

const numberFormatter = new Intl.NumberFormat('id-ID');

// TAMBAHAN R41 (24 Des 2026, instruksi owner persis): "Kartu solar keluar bordernya merah neon
// glowing. Kartu stock solar bordernya kuning neon glowing jika stocknya di bawah 5.000 liter
// dan hijau neon glowing jika diatas 5.000 liter." Threshold diberi nama (bukan magic number).
// Nilai negatif (lihat data real saat ini, mis. "-8.619,96 L") otomatis < threshold -> KUNING,
// TIDAK ada kondisi ke-3 terpisah kecuali ada arahan lain dari owner.
const STOCK_WARNING_THRESHOLD_L = 5000;

// Warna neon eksplisit (BUKAN theme.palette.error/warning/success — owner minta warna NEON
// spesifik, bukan sekadar tone semantik tema yg bisa redup tergantung tema). #ff1744 sama persis
// dgn neon merah yg sudah dipakai LiveAlertTicker.js (konsisten dgn pola neon lain di codebase).
const NEON_RED = '#ff1744';
const NEON_YELLOW = '#ffea00';
const NEON_GREEN = '#00e676';

// Duplikat gaya BigKpiCard (MobileDailyProductionSplit.js R32, Page 2) — flex:1 (bukan vw) supaya
// kartu bertambah tinggi mengisi sisa ruang vertikal merata; font/padding px tetap proporsional
// thd lebar virtual 390px mobile, konsisten dgn Page 2. `children` opsional dipakai utk progress
// bar Stock Tersisa (dirender di dalam kartu, setelah note).
function BigKpiCard({ label, value, unit, note, tone, accentColor, ui, children }) {
  const accent = accentColor || ui.tones[tone] || ui.tones.info;
  const v = getNeonCardVisual(accent, ui.dark, isZeroValue(value));
  return (
    <Box
      sx={{
        flex: 1,
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        gap: 0.5,
        px: 2.5,
        py: 1.5,
        borderRadius: 2,
        ...getNeonCardSx(accent, ui.dark, isZeroValue(value)),
        '& > *': { position: 'relative', zIndex: 1 }
      }}
    >
      <Typography sx={{ color: accent, fontSize: 13, fontWeight: 900, letterSpacing: 1, textTransform: 'uppercase', lineHeight: 1.25, textShadow: v.labelShadow }}>
        {label}
      </Typography>
      <Stack direction="row" alignItems="baseline" spacing={1} flexWrap="wrap" useFlexGap>
        <Typography sx={{ color: v.valueColor, textShadow: v.valueShadow, fontSize: 40, fontWeight: 900, lineHeight: 1.1, fontVariantNumeric: 'tabular-nums' }}>
          {value}
        </Typography>
        {unit && <Typography sx={{ color: 'text.secondary', fontSize: 15, fontWeight: 700 }}>{unit}</Typography>}
      </Stack>
      {note && (
        <Typography sx={{ color: 'text.secondary', fontSize: 12, fontWeight: 700, lineHeight: 1.3 }}>{note}</Typography>
      )}
      {children}
    </Box>
  );
}

function EmptyState({ error }) {
  return (
    <Box sx={{ flex: 1, display: 'grid', placeItems: 'center' }}>
      <Typography color="text.secondary" sx={{ fontSize: 12 }}>
        {error ? 'Gagal memuat data solar.' : 'Memuat data solar...'}
      </Typography>
    </Box>
  );
}

// Page 7 — Solar Keluar Hari Ini + Stock Tersisa (semua tangki), 2 kartu tersusun vertikal,
// bersama mengisi penuh 1 viewport mobile (sama filosofi Page 2, lihat catatan di atas).
export default function MobileSolarStockPage({ fuelSummary, loading, error, updatedLabel, ui }) {
  if (!fuelSummary) return <EmptyState error={error} />;

  const dispensing = fuelSummary.dispensingTodayLiter || 0;
  const stock = fuelSummary.stockTotalLiter || 0;
  // Formula identik SolarCard.js: proporsi stock thd total fuel bergerak hari ini
  // (stock + dispensing), BUKAN persentase kapasitas tangki riil (tidak ada field kapasitas
  // di kontrak v1 fuel-summary).
  const movedTotal = stock + dispensing;
  const stockPercent = movedTotal > 0 ? Math.min(100, Math.round((stock / movedTotal) * 100)) : 0;
  // Nilai negatif otomatis < STOCK_WARNING_THRESHOLD_L -> NEON_YELLOW (lihat catatan threshold).
  const stockAccent = stock < STOCK_WARNING_THRESHOLD_L ? NEON_YELLOW : NEON_GREEN;

  return (
    <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 1.25, minHeight: 0, py: 1 }}>
      <BigKpiCard label="Solar Keluar Hari Ini" value={numberFormatter.format(dispensing)} unit="L" accentColor={NEON_RED} ui={ui} />
      <BigKpiCard label="Stock Tersisa (semua tangki)" value={numberFormatter.format(stock)} unit="L" accentColor={stockAccent} ui={ui}>
        <Box sx={{ height: 10, borderRadius: 1, bgcolor: alpha(stockAccent, 0.2), overflow: 'hidden', mt: 1, flexShrink: 0 }}>
          <Box sx={{ width: `${stockPercent}%`, height: '100%', bgcolor: stockAccent }} />
        </Box>
      </BigKpiCard>
      {/* R42 (revisi setelah verifikasi browser nyata, lihat catatan header file): 2 Box KOSONG
          harus MENIRU box-model (padding+border, box-sizing:border-box) `BigKpiCard` persis,
          HANYA border dibuat transparent & tanpa isi/bg/shadow supaya tak kasat mata — TANPA ini
          terbukti (diukur live getComputedStyle + box model test terisolasi) kartu asli jadi
          ~26px LEBIH TINGGI drpd Box kosong polos: flexbox col dgn flex-basis:0% + box-sizing:
          border-box memperlakukan padding+border sbg "lantai" ukuran minimum tiap item SEBELUM
          flex-grow dibagi rata, jadi kalau cuma 2 dari 4 item punya padding+border, pembagian
          growth tetap SAMA RATA scr absolut tapi hasil akhir jadi TIDAK SAMA (lantai beda) —
          meleset dari target "sama persis dgn Page 2" (di mana ke-4 BigKpiCard identik lantainya).
          Dgn padding/border ditiru di kedua Box kosong ini, ke-4 item kembali py setara lantai
          sehingga tinggi akhir SAMA PERSIS (terverifikasi: 184/184/184/184 di uji isolasi). */}
      <Box
        sx={{ flex: 1, minHeight: 0, overflow: 'hidden', boxSizing: 'border-box', border: '1px solid transparent', px: 2.5, py: 1.5, borderRadius: 2 }}
        aria-hidden="true"
      />
      <Box
        sx={{ flex: 1, minHeight: 0, overflow: 'hidden', boxSizing: 'border-box', border: '1px solid transparent', px: 2.5, py: 1.5, borderRadius: 2 }}
        aria-hidden="true"
      />
      <Stack direction="row" justifyContent="center" sx={{ flexShrink: 0 }}>
        <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>
          Update terakhir {updatedLabel} · sumber: Fleet Status Board
        </Typography>
      </Stack>
    </Box>
  );
}
