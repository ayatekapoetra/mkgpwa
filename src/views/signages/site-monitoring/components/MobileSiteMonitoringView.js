'use client';

// SITEMON-001 FIX R30: layout KHUSUS mode Mobile (viewMode==='mobile', virtual width 390px) —
// 9 halaman vertikal berurutan, urutan PERSIS instruksi owner (23 Des 2026):
//   Page1 Header+running text, Page2 KPI Daily, Page3 Chart hourly, Page4 Donut HE Status,
//   Page5 Donut Standby HE, Page6 Donut DT Status, Page7 Donut Standby DT, Page8 Fleet Status
//   Board, Page9 Solar+Stock.
// Setiap page tinggi = `pageHeight` (virtual viewport 1 layar mobile — formula SAMA PERSIS dgn
// index.js FIX R23, dihitung SEKALI di index.js dan diteruskan via prop ke sini, TIDAK
// diduplikasi). Scroll antar page terjadi NATIF via mekanisme ViewModeScaleStage (container luar
// tingginya = scrollHeight total 9 page — lihat index.js/ViewModeContext.js, TIDAK disentuh sama
// sekali di sini maupun di sana).
//
// TV & Desktop index.js JSX SAMA SEKALI TIDAK TERSENTUH oleh file ini — file ini baru, hanya
// dirender dari cabang `if (viewMode==='mobile') return <MobileSiteMonitoringView .../>` di
// index.js (early return SETELAH semua hooks data index.js dipanggil, jadi Rules of Hooks tetap
// terjaga & JSX TV/Desktop di bawahnya tidak pernah tereksekusi ulang/berubah).
//
// Komponen anak di-REUSE APA ADANYA (tidak ada logic baru): FleetStatusBoardCard, LiveAlertCard,
// LiveAlertTicker, ViewModeSwitcher. Bagian yang di TV/Desktop digabung dalam 1 komponen (Daily
// KPI+chart, 4 donut Equipment) di-SPLIT via 2 file baru (MobileDailyProductionSplit.js,
// MobileEquipmentDonutCard.js) — DailyProductionCard.js/EquipmentCard.js ASLI TIDAK disentuh,
// tetap dipakai apa adanya oleh TV/Desktop (pola duplikasi sama seperti groupFleetBoardByCategory.js
// R28).
//
// Indikator "Page N/9" (dot/badge) ditambahkan atas judgment desain tim (TIDAK diinstruksikan
// eksplisit oleh owner) untuk membantu UX scroll — dilaporkan ke PM/owner sebagai tambahan.

import Image from 'next/image';

import Box from '@mui/material/Box';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';

import { localDate } from 'views/operational/mining/fleet-assignment/shared';
import ViewModeSwitcher from 'components/ViewModeSwitcher';

import FleetStatusBoardCard from './FleetStatusBoardCard';
import LiveAlertTicker from './LiveAlertTicker';
import { useMobileDailyProduction, DailyKpiOnlyPage, DailyChartOnlyPage } from './MobileDailyProductionSplit';
import { MobileEquipmentDonutDualPage, useMobileEquipmentTotals } from './MobileEquipmentDonutCard';
import MobileSolarStockPage from './MobileSolarStockPage';

const TOTAL_PAGES = 7;

// Page wrapper: tinggi = 1 layar virtual mobile penuh (`height` dari pageHeight index.js).
// flexShrink:0 supaya tiap page TIDAK ikut mengecil saat flex parent men-stack 9 page (ini yang
// membuat scroll antar page terjadi — total tinggi 9*pageHeight > 1 viewport, ViewModeScaleStage
// mengukur scrollHeight ini apa adanya, lihat catatan di atas).
function MobilePage({ index, dark, height, noPad, children }) {
  return (
    <Box
      sx={{
        position: 'relative',
        flexShrink: 0,
        width: '100%',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: dark ? '#000' : '#f5f5f5',
        p: noPad ? 0 : 1.5,
        overflow: 'hidden',
        height: height ? `${height}px` : '100vh'
      }}
    >
      <Box
        sx={{
          position: 'absolute',
          top: 6,
          right: 10,
          px: 0.9,
          py: 0.2,
          borderRadius: 999,
          bgcolor: dark ? alpha('#fff', 0.1) : alpha('#000', 0.06),
          zIndex: 2
        }}
      >
        <Typography sx={{ fontSize: 9, fontWeight: 800, color: dark ? '#cfd8e3' : '#55606b' }}>
          {index}/{TOTAL_PAGES}
        </Typography>
      </Box>
      {children}
    </Box>
  );
}

export default function MobileSiteMonitoringView({
  dark,
  surfaceColor,
  dailyUi,
  tones,
  cardBorderSx,
  pageHeight,
  filters,
  setFilters,
  filterOptions,
  heStatus,
  dtStatus,
  standbyHeDetail,
  standbyDtDetail,
  fuelSummary,
  fleetStatus,
  updatedLabel,
  runningTextSlides
}) {
  // SITEMON-001 FIX R43 (24 Des 2026): `runningTextSlides` dihitung di index.js (parent) dari
  // `daily`/`equip`/fleetStatus/fuelSummary yang SAMA — lihat index.js & runningTextNarrative.js.
  // `daily`/`equip` DI BAWAH INI TETAP dihitung lokal apa adanya (TIDAK diubah dari R30/R33, Page
  // 2-5 Mobile pakai variabel ini persis seperti sebelumnya) — hanya ticker di Page 1 yang sekarang
  // menerima `runningTextSlides` dari props, bukan dari `rows`.
  const daily = useMobileDailyProduction(filters);
  const equip = useMobileEquipmentTotals(
    heStatus.heStatus,
    dtStatus.dumpTruckStatus,
    standbyHeDetail.standbyHeDetail,
    standbyDtDetail.standbyDtDetail
  );
  const equipLoading = heStatus.loading || dtStatus.loading;
  const equipError = heStatus.error || dtStatus.error;

  const cardSx = {
    minHeight: 0,
    borderRadius: 1.5,
    bgcolor: surfaceColor,
    overflow: 'hidden',
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    ...cardBorderSx
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column' }}>
      {/* PAGE 1 — Header (logo+judul+ticker+filter+view switcher) */}
      <MobilePage index={1} dark={dark} height={pageHeight}>
        <Stack spacing={3} sx={{ flex: 1, justifyContent: 'space-evenly' }}>
          <Stack direction="row" spacing={2} alignItems="center" sx={{ justifyContent: 'center' }}>
            <Box
              role="img"
              aria-label="Logo Site Monitoring"
              sx={{
                width: 64,
                height: 64,
                border: '3px solid',
                borderColor: 'info.main',
                borderRadius: 2.5,
                display: 'grid',
                placeItems: 'center',
                color: 'info.main',
                fontSize: 22,
                fontWeight: 900,
                boxShadow: `0 0 18px ${alpha('#29b6f6', 0.25)}`
              }}
            >
              SM
            </Box>
            <Box>
              <Typography color="primary.main" sx={{ fontSize: 13, letterSpacing: 2.5, fontWeight: 800 }}>
                INTEGRATED CONTROL ROOM
              </Typography>
              <Typography component="h1" sx={{ fontSize: 30, fontWeight: 900, lineHeight: 1.1 }}>
                SITE MONITORING
              </Typography>
            </Box>
          </Stack>

          {/* SITEMON-001 R40 (instruksi owner 24 Des 2026): logo MG diperbesar (56px -> 92px) supaya
              jadi focal point visual Page 1, TETAP proporsional (lebar layar 390px, logo persegi
              jadi tidak overflow). Posisi logo tetap di bawah judul (TIDAK diubah dari R31). */}
          <Box sx={{ display: 'flex', justifyContent: 'center' }}>
            <Image
              src="/assets/images/signages/logo-mg.jpg"
              alt="Logo MG"
              width={92}
              height={92}
              style={{ objectFit: 'contain', borderRadius: 14 }}
              priority
            />
          </Box>

          {/* SITEMON-001 R40: running text/banner breakdown DIPINDAHKAN ke bawah form filter
              (instruksi owner 24 Des 2026: "Running text pindahkan ke bagian bawah saja").
              Urutan baru Page 1: Judul -> Logo MG (diperbesar) -> Form filter + tab -> Running text
              paling bawah. Logika/komponen LiveAlertTicker TIDAK diubah, hanya posisi render. */}
          <Stack spacing={1.5} sx={{ '& .MuiInputBase-input': { fontSize: 15 }, '& .MuiFormLabel-root': { fontSize: 14 } }}>
            <TextField
              size="medium"
              type="date"
              label="Reporting Date"
              value={filters.date_ops || ''}
              onChange={(e) => setFilters((p) => ({ ...p, date_ops: e.target.value }))}
              InputLabelProps={{ shrink: true }}
              inputProps={{ max: localDate() }}
              fullWidth
              sx={{ colorScheme: dark ? 'dark' : 'light' }}
            />
            <Stack direction="row" spacing={1.25}>
              <TextField
                select
                size="medium"
                label="Area"
                value={filters.area || ''}
                onChange={(e) => setFilters((p) => ({ ...p, area: e.target.value }))}
                SelectProps={{ displayEmpty: true }}
                InputLabelProps={{ shrink: true }}
                fullWidth
              >
                <MenuItem value="">Semua Area</MenuItem>
                {filterOptions.areas.map((a) => (
                  <MenuItem key={a} value={a}>
                    {a}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                select
                size="medium"
                label="Penyewa"
                value={filters.penyewa_id || ''}
                onChange={(e) => setFilters((p) => ({ ...p, penyewa_id: e.target.value }))}
                disabled={filterOptions.loading}
                SelectProps={{ displayEmpty: true }}
                InputLabelProps={{ shrink: true }}
                fullWidth
              >
                <MenuItem value="">Semua Penyewa</MenuItem>
                {filterOptions.penyewa.map((item) => (
                  <MenuItem key={item.id} value={String(item.id)}>
                    {item.nama || item.initial || `Penyewa ${item.id}`}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>
            <Box sx={{ display: 'flex', justifyContent: 'center', transform: 'scale(1.1)' }}>
              <ViewModeSwitcher />
            </Box>
          </Stack>

          <Box sx={{ transform: 'scale(1.15)', transformOrigin: 'center' }}>
            <LiveAlertTicker slides={runningTextSlides} />
          </Box>
        </Stack>
      </MobilePage>

      {/* PAGE 2 — KPI Daily SAJA */}
      <MobilePage index={2} dark={dark} height={pageHeight}>
        <Box sx={cardSx}>
          <Box sx={{ p: 1.5, flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
            <DailyKpiOnlyPage data={daily.data} kind={daily.kind} ui={dailyUi} />
          </Box>
        </Box>
      </MobilePage>

      {/* PAGE 3 — Chart hourly SAJA */}
      <MobilePage index={3} dark={dark} height={pageHeight}>
        <Box sx={cardSx}>
          <Box sx={{ p: 1, flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
            <DailyChartOnlyPage data={daily.data} kind={daily.kind} ui={dailyUi} />
          </Box>
        </Box>
      </MobilePage>

      {/* PAGE 4 BARU (R33) — Donut HE Status + Donut Standby HE DIGABUNG 1 halaman (owner
          23 Des 2026: hindari ruang kosong, isi penuh 1 layar). Side-by-side 2 kolom. */}
      <MobilePage index={4} dark={dark} height={pageHeight}>
        <Box sx={cardSx}>
          <MobileEquipmentDonutDualPage
            titleA="HE Status"
            dataA={equip.heData}
            totalA={equip.heTotal}
            titleB="Standby HE"
            dataB={equip.shdData}
            totalB={equip.shdTotal}
            loading={equipLoading}
            error={equipError}
          />
        </Box>
      </MobilePage>

      {/* PAGE 5 BARU (R33) — Donut DT Status + Donut Standby DT DIGABUNG 1 halaman, pola sama
          seperti Page 4 baru. */}
      <MobilePage index={5} dark={dark} height={pageHeight}>
        <Box sx={cardSx}>
          <MobileEquipmentDonutDualPage
            titleA="DT Status"
            dataA={equip.dtData}
            totalA={equip.dtTotal}
            titleB="Standby DT"
            dataB={equip.sddData}
            totalB={equip.sddTotal}
            loading={equipLoading}
            error={equipError}
          />
        </Box>
      </MobilePage>

      {/* PAGE 6 BARU (R33, dulu Page 8) — Fleet Status Board (REUSE apa adanya; FSB_LAYOUT_BY_MODE.mobile
          FIX R30, lihat FleetStatusBoardCard.js). */}
      <MobilePage index={6} dark={dark} height={pageHeight}>
        <Box sx={cardSx}>
          <Box sx={{ height: '100%', p: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
            <FleetStatusBoardCard rows={fleetStatus.fleetStatus || []} ui={tones} />
          </Box>
        </Box>
      </MobilePage>

      {/* PAGE 7 BARU (R33, dulu Page 9) — Solar Keluar + Stock Tersisa.
          FIX R41 (24 Des 2026, instruksi owner: "samakan ukuran kartunya dengan page 2"):
          LiveAlertCard (reuse SolarCard.js, dipakai jg TV/Desktop) diganti MobileSolarStockPage
          (komponen BARU khusus mobile, gaya BigKpiCard Page 2) supaya kartu mengisi penuh ruang
          vertikal, bukan padding kecil spt sebelumnya. LiveAlertCard.js/SolarCard.js TIDAK
          disentuh (TV/Desktop index.js:379 tetap pakai file asli, NOL dampak). */}
      <MobilePage index={7} dark={dark} height={pageHeight}>
        <Box sx={cardSx}>
          <Box sx={{ height: '100%', p: 1.5, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
            <MobileSolarStockPage
              updatedLabel={updatedLabel}
              fuelSummary={fuelSummary.fuelSummary}
              loading={fuelSummary.loading}
              error={fuelSummary.error}
              ui={dailyUi}
            />
          </Box>
        </Box>
      </MobilePage>
    </Box>
  );
}
