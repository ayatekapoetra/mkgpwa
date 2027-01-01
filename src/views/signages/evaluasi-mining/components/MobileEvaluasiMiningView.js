'use client';

// EVALMINING-001-FE-5 (owner approve mockup mobile 6-halaman, 31 Des 2026 WITA — "Semua sudah oke
// silahkan dilanjutkan, mockup ini sudah saya setujui", lalu owner konfirmasi gap mode mobile
// sebelumnya di staging: "Tidak sesuai mockupnya tadi per page"). Mode Mobile KHUSUS
// (viewMode==='mobile') kini render sbg N halaman terpisah (bukan 1 scroll panjang hasil resize
// komponen desktop seperti index.js lama). Tiap halaman tinggi = 1 layar virtual mobile penuh
// (pageHeight, formula SAMA PERSIS dgn index.js, diteruskan via prop, TIDAK diduplikasi).
//
// AC1: perpindahan halaman = SCROLL VERTIKAL NATIF antar page (flexShrink:0 per page + badge
// "N/TOTAL"), MENIRU PERSIS pola site-monitoring/components/MobileSiteMonitoringView.js (preseden
// pola mobile disetujui owner sebelumnya, AC2) — dipilih dibanding swipe horizontal/tombol
// next-prev/dot indicator supaya konsisten dgn 1 pola mobile yang SUDAH berjalan produksi di app
// yang sama (operator terbiasa scroll, bukan swipe/klik, pada layar signage mobile). Scroll
// terjadi lewat container luar (ViewModeScaleStage, index.js) — TIDAK disentuh di sini.
//
// AC2: Page 1 urutan ikon+judul -> logo MG di tengah -> filter -> ViewModeSwitcher -> ticker
// ringkasan bawah, PERSIS pola MobileSiteMonitoringView.js Page 1.
//
// AC3: pembagian halaman ikuti mockup disetujui (evalmining-mobile-mockup-v2.html):
//   Page1 Header+Logo MG+Filter+ViewMode+Ticker, Page2 KPI (4 kartu), Page3 P/L per Jenis Muatan,
//   Page4 P/L per Lokasi Pit, Page5..5+k SR per Lokasi (kartu vertikal MobileSrCard.js, MAX 4
//   kartu/halaman termasuk TOTAL — kalau pit bertambah lanjut halaman berikutnya, BUKAN
//   dipadatkan/dikecilkan, instruksi eksplisit owner sesi review mockup 31 Des 2026), Page
//   terakhir Diagram Harian (DailyComboChart.js REUSE apa adanya, warna FINAL AC5 TIDAK disentuh).

import Image from 'next/image';

import Box from '@mui/material/Box';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';

import ViewModeSwitcher from 'components/ViewModeSwitcher';

import LiveAlertTicker from '../../site-monitoring/components/LiveAlertTicker';
import KpiCard from './KpiCard';
import MobileProfitLossVerticalChart from './MobileProfitLossVerticalChart';
import DailyComboChart from './DailyComboChart';
import OverheadBreakdownChart from './OverheadBreakdownChart';
import MobileSrCard from './MobileSrCard';
import { fmtRpShort, fmtNum, fmtPct, todayWita } from '../transform';
import { buildEvaluasiMiningRunningTextSlides } from '../runningTextNarrative';

const NEON_BLUE = '#29e0ff';
const NEON_RED = '#ff1744';
const NEON_GREEN = '#00e676';
const NEON_YELLOW = '#ffea00';
// AC3 catatan mockup (disetujui owner 31 Des 2026): STANDAR 4 kartu/halaman (termasuk TOTAL).
const SR_PER_PAGE = 4;

// Wrapper halaman: tinggi = 1 layar virtual mobile (pageHeight dari index.js). flexShrink:0 supaya
// tiap halaman TIDAK ikut mengecil saat flex parent men-stack N halaman — pola PERSIS
// MobilePage@MobileSiteMonitoringView.js (AC2).
function MobilePage({ index, total, height, children }) {
  return (
    <Box
      sx={{
        position: 'relative',
        flexShrink: 0,
        width: '100%',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        height: height ? `${height}px` : '100vh',
        px: 2,
        py: 2
      }}
    >
      <Box
        sx={{
          position: 'absolute',
          top: 8,
          right: 12,
          px: 0.9,
          py: 0.2,
          borderRadius: 999,
          bgcolor: alpha('#fff', 0.1),
          zIndex: 2
        }}
      >
        <Typography sx={{ fontSize: 9, fontWeight: 800, color: '#cfd8e3' }}>
          {index}/{total}
        </Typography>
      </Box>
      {children}
    </Box>
  );
}

export default function MobileEvaluasiMiningView({ dark, pageHeight, filters, setFilter, filterOptions, data, kpi, profitPositive }) {
  const srRows = data?.sr_rows || [];
  const srTotal = data?.sr_total || null;
  const srItems = [...srRows.map((r) => ({ ...r, isTotal: false })), ...(srTotal ? [{ ...srTotal, pit: 'TOTAL', isTotal: true }] : [])];
  const srChunks = [];
  for (let i = 0; i < srItems.length; i += SR_PER_PAGE) {
    srChunks.push(srItems.slice(i, i + SR_PER_PAGE));
  }
  if (srChunks.length === 0) srChunks.push([]);

  // EVALMINING-001-FE-13 (AC2, instruksi owner persis: "pit yg kamu tampilkan di page 4 harusnya
  // SAMA spt daftar pit yg muncul di page perhitungan SR" + "tidak perlu baris Lainnya"): Page 4
  // (profit_loss_per_pit) difilter HANYA menyisakan pit yang JUGA ada di stripping_ratio.rows
  // (srRows, BUKAN srItems -> baris "TOTAL" sintetis sengaja TIDAK ikut jadi anggota Set match).
  // Match PERSIS via Set (bukan pola string) sesuai AC2. Total Page 4 BOLEH < KPI (pengecualian
  // eksplisit dikonfirmasi owner) -> TIDAK ditambah baris "Lainnya"/agregat apapun.
  const srPitSet = new Set(srRows.map((r) => r.pit));
  const pitProfitLossFiltered = (data?.pit_profit_loss || []).filter((item) => srPitSet.has(item.pit));

  // header+kpi+2 chart P/L+N halaman SR+1 diagram harian+1 EVALMINING-001-FE-20 (Page 8/8 BARU:
  // Overhead, stacked bar tunggal 8 kelompok) -> geser page counter "7/7" lama jadi "8/8".
  const totalPages = 4 + srChunks.length + 2;
  let pageCounter = 0;
  const nextIndex = () => {
    pageCounter += 1;
    return pageCounter;
  };

  // EVALMINING-001-FE-10 (instruksi owner persis, lanjutan FE-9 — "Pada running text tersebut
  // kamu narasikan data dan informasi pada masing-masing page"): tickerText 1-slide (FE-9) diganti
  // 5 slide narasi (runningTextNarrative.js), 1 slide per halaman konten Page 2..6. Logic KPI lama
  // (tickerText) dipindah ke slide1Kpi di sana, TIDAK hilang (lihat slide pertama hasil fungsi ini).
  const tickerSlides = buildEvaluasiMiningRunningTextSlides({ data, filters, kpi, profitPositive });

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column' }}>
      {/* PAGE 1 — ikon+judul -> logo MG -> filter -> ViewModeSwitcher -> ticker ringkasan (AC2) */}
      <MobilePage index={nextIndex()} total={totalPages} height={pageHeight}>
        <Stack spacing={2.5} sx={{ flex: 1, justifyContent: 'space-evenly' }}>
          <Stack direction="row" spacing={1.5} alignItems="center" sx={{ justifyContent: 'center' }}>
            <Box
              role="img"
              aria-label="Logo Dashboard Evaluasi Mining"
              sx={{
                width: 52,
                height: 52,
                border: '2.5px solid',
                borderColor: NEON_BLUE,
                borderRadius: 2,
                display: 'grid',
                placeItems: 'center',
                color: NEON_BLUE,
                fontSize: 18,
                fontWeight: 900,
                boxShadow: `0 0 18px ${alpha(NEON_BLUE, 0.35)}`,
                flexShrink: 0
              }}
            >
              EM
            </Box>
            <Box>
              <Typography sx={{ fontSize: 10.5, letterSpacing: 2.2, fontWeight: 800, color: NEON_BLUE }}>INTEGRATED CONTROL ROOM</Typography>
              <Typography component="h1" sx={{ fontSize: 20, fontWeight: 900, lineHeight: 1.18 }}>
                DASHBOARD
                <br />
                EVALUASI MINING
              </Typography>
            </Box>
          </Stack>

          <Box sx={{ display: 'flex', justifyContent: 'center' }}>
            <Image src="/assets/images/signages/logo-mg.jpg" alt="Logo MG" width={92} height={92} style={{ objectFit: 'contain', borderRadius: 14 }} priority />
          </Box>

          <Stack spacing={1.25} sx={{ '& .MuiInputBase-input': { fontSize: 14 }, '& .MuiFormLabel-root': { fontSize: 13 } }}>
            <Stack direction="row" spacing={1.25}>
              <TextField
                select
                size="medium"
                label="Area"
                value={filters.area}
                onChange={setFilter('area')}
                SelectProps={{ displayEmpty: true }}
                InputLabelProps={{ shrink: true }}
                fullWidth
              >
                <MenuItem value="">Semua Area</MenuItem>
                {filterOptions.areas.map((area) => (
                  <MenuItem key={area} value={area}>
                    {area}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                select
                size="medium"
                label="Pit"
                value={filters.pit}
                onChange={setFilter('pit')}
                SelectProps={{ displayEmpty: true }}
                InputLabelProps={{ shrink: true }}
                fullWidth
              >
                <MenuItem value="">Semua Pit</MenuItem>
                {filterOptions.pits.map((pit) => (
                  <MenuItem key={pit} value={pit}>
                    {pit}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>
            <Stack direction="row" spacing={1.25}>
              <TextField
                size="medium"
                type="date"
                label="Start Date"
                value={filters.start_date}
                onChange={setFilter('start_date')}
                InputLabelProps={{ shrink: true }}
                inputProps={{ max: filters.stop_date }}
                fullWidth
                sx={{ colorScheme: dark ? 'dark' : 'light' }}
              />
              <TextField
                size="medium"
                type="date"
                label="Stop Date"
                value={filters.stop_date}
                onChange={setFilter('stop_date')}
                InputLabelProps={{ shrink: true }}
                inputProps={{ min: filters.start_date, max: todayWita() }}
                fullWidth
                sx={{ colorScheme: dark ? 'dark' : 'light' }}
              />
            </Stack>
            <Box sx={{ display: 'flex', justifyContent: 'center' }}>
              <ViewModeSwitcher />
            </Box>
          </Stack>

          {/* EVALMINING-001-FE-9 (instruksi owner persis — "Kalian buat saja agar menjadi
              running text juga sama seperti pada panel site monitoring"): ticker statis (wrap
              2 baris) diganti reuse LiveAlertTicker.js (komponen generik site-monitoring, AC1/AC2)
              — isi tickerText TIDAK berubah, hanya cara tampil jadi marquee scroll + border neon
              glowing penuh mengelilingi kotak, PERSIS pola MobileSiteMonitoringView.js Page 1. */}
          <Box sx={{ transform: 'scale(1.15)', transformOrigin: 'center' }}>
            <LiveAlertTicker slides={tickerSlides} />
          </Box>
        </Stack>
      </MobilePage>

      {/* PAGE 2 — KPI (4 kartu, AC3) */}
      <MobilePage index={nextIndex()} total={totalPages} height={pageHeight}>
        <Stack spacing={1.75} sx={{ flex: 1, minHeight: 0 }}>
          <Box sx={{ flex: 1, minHeight: 0 }}>
            <KpiCard
              label="Total Pendapatan"
              value={fmtRpShort(kpi.total_pendapatan)}
              accentColor={NEON_BLUE}
              note={`Periode ${filters.start_date} s/d ${filters.stop_date}`}
            />
          </Box>
          <Box sx={{ flex: 1, minHeight: 0 }}>
            <KpiCard label="Total Biaya" value={fmtRpShort(kpi.total_biaya)} accentColor={NEON_RED} note="Sewa HE+Sewa DT+Solar+Sparepart+Standby+Overhead+Lainnya" />
          </Box>
          <Box sx={{ flex: 1, minHeight: 0 }}>
            <KpiCard
              label="Profit / Rugi"
              value={fmtRpShort(kpi.profit)}
              accentColor={profitPositive ? NEON_GREEN : NEON_RED}
              note={profitPositive ? 'Profit' : 'Rugi'}
            />
          </Box>
          <Box sx={{ flex: 1, minHeight: 0 }}>
            <KpiCard
              label="Volume Produksi"
              value={`${fmtNum(kpi.volume_produksi)} MT`}
              accentColor={NEON_YELLOW}
              note={`${fmtPct(kpi.volume_capaian_pct)} dari target`}
            />
          </Box>
        </Stack>
      </MobilePage>

      {/* PAGE 3 — Profit/Loss per Jenis Muatan (EVALMINING-001-FE-6 AC3: bar VERTIKAL
          sesuai mockup disetujui, BUKAN reuse ProfitLossBarCard.js horizontal desktop) */}
      <MobilePage index={nextIndex()} total={totalPages} height={pageHeight}>
        <Box sx={{ flex: 1, minHeight: 0 }}>
          <MobileProfitLossVerticalChart title="Profit / Loss per Jenis Muatan" items={data?.grade_profit_loss || []} />
        </Box>
      </MobilePage>

      {/* PAGE 4 — Profit/Loss per Lokasi Pit (EVALMINING-001-FE-6 AC3: bar VERTIKAL
          sesuai mockup disetujui, BUKAN reuse ProfitLossBarCard.js horizontal desktop) */}
      <MobilePage index={nextIndex()} total={totalPages} height={pageHeight}>
        <Box sx={{ flex: 1, minHeight: 0 }}>
          <MobileProfitLossVerticalChart title="Profit / Loss per Lokasi Pit" items={pitProfitLossFiltered} />
        </Box>
      </MobilePage>

      {/* PAGE 5..5+k — SR per Lokasi, MAX 4 kartu/halaman termasuk TOTAL (AC3). Kalau pit
          bertambah, kartu ke-5 dst lanjut ke halaman berikutnya (paging), ukuran kartu TETAP
          sama persis — instruksi eksplisit owner sesi review mockup 31 Des 2026. */}
      {srChunks.map((chunk, ci) => (
        <MobilePage key={`sr-${ci}`} index={nextIndex()} total={totalPages} height={pageHeight}>
          <Typography sx={{ fontSize: 15, fontWeight: 800, mb: 1.25, flexShrink: 0 }}>Perhitungan Stripping Ratio (SR) per Lokasi</Typography>
          {chunk.length === 0 ? (
            <Stack flex={1} alignItems="center" justifyContent="center">
              <Typography color="text.secondary" sx={{ fontSize: 12 }}>
                Tidak ada data untuk filter ini.
              </Typography>
            </Stack>
          ) : (
            <Stack spacing={1.25} sx={{ flex: 1, minHeight: 0 }}>
              {chunk.map((row) => (
                <MobileSrCard key={row.pit} row={row} />
              ))}
            </Stack>
          )}
        </MobilePage>
      ))}

      {/* PAGE ke-7 — Diagram Harian (DailyComboChart.js REUSE apa adanya, AC5: warna FINAL
          TIDAK disentuh di task ini). */}
      <MobilePage index={nextIndex()} total={totalPages} height={pageHeight}>
        <Box sx={{ flex: 1, minHeight: 0 }}>
          {/* EVALMINING-001-FE-11: compactAxis=true HANYA di sini (Mobile) -> label Y
              tegak (rotate -90) + label X angka saja + grid vertikal pendamping (AC7).
              Desktop/TV (index.js) TETAP panggil tanpa prop ini -> default false. */}
          <DailyComboChart data={data?.daily || []} compactAxis />
        </Box>
      </MobilePage>

      {/* PAGE 8/8 — EVALMINING-001-FE-22 (koreksi owner 1 Jan 2027 WITA): Overhead, 1 stacked
          bar per HARI (PERSIS granularity Page 6/DailyComboChart.js) -- FE-21 (1 batang per
          periode BULAN) SALAH INTERPRETASI, dikoreksi. Field API BE-21
          overhead_breakdown_harian, di-map api/evaluasi-mining.js jadi overheadHarian (array
          per tanggal, SELALU 1 entri per hari filter). AC4: array kosong TOTAL (tidak ada
          tanggal sama sekali) -> state "Tidak ada data Overhead untuk periode ini" (handle
          internal komponen); hari individual kosong tetap render batang 0 (items: []). */}
      <MobilePage index={nextIndex()} total={totalPages} height={pageHeight}>
        <Box sx={{ flex: 1, minHeight: 0 }}>
          <OverheadBreakdownChart rows={data?.overheadHarian || []} />
        </Box>
      </MobilePage>
    </Box>
  );
}
