'use client';

// SITEMON-001: Site Monitoring Panel Redesign
// Konten: Daily hourly chart (auto-rotate ore/ob), Equipment & Spare Part (4 donuts),
// Solar Keluar & Stock (2 KPI), Fleet Status Board (pit pagination auto-rotate),
// Live Alert marquee (auto-generated dari fleet data).
// Layout (SITEMON-001 FIX R3 — proporsi dikoreksi sesuai docs/prd/site-monitoring-mockup.html final):
// Row 1 (flex 1 1 60% tinggi grid): Daily chart 58% lebar | Equipment+Solar side-col 42% lebar
//   (side-col: Equipment flex:1 isi sisa tinggi, Solar height:150px tetap).
// Row 2 (flex 1 1 40% tinggi grid): Fleet Status Board 70% lebar | Live Alert 30% lebar.

import Box from '@mui/material/Box';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { alpha, useTheme } from '@mui/material/styles';
import { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import moment from 'moment';
import 'moment/locale/id';
import { localDate } from 'views/operational/mining/fleet-assignment/shared';
import { useViewMode } from 'contexts/ViewModeContext';

import {
  useGetSiteMonitoringHeStatus,
  useGetSiteMonitoringStandbyHeDetail,
  useGetSiteMonitoringDumpTruckStatus,
  useGetSiteMonitoringStandbyDtDetail,
  useGetSiteMonitoringFuelSummary,
  useGetSiteMonitoringFleetStatus,
  useGetSiteMonitoringFilterOptions
} from 'api/site-monitoring';

import DailyProductionCard from './components/DailyProductionCard';
import EquipmentCard from './components/EquipmentCard';
import FleetStatusBoardCard from './components/FleetStatusBoardCard';
import LiveAlertCard from './components/LiveAlertCard';
import LiveAlertTicker from './components/LiveAlertTicker';
import { useMobileDailyProduction } from './components/MobileDailyProductionSplit';
import { useMobileEquipmentTotals } from './components/MobileEquipmentDonutCard';
import MobileSiteMonitoringView from './components/MobileSiteMonitoringView';
import { buildRunningTextSlides } from './runningTextNarrative';
import ViewModeSwitcher from 'components/ViewModeSwitcher';

moment.locale('id');

export default function SiteMonitoringPanel() {
  const theme = useTheme();
  const dark = theme.palette.mode === 'dark';
  // SITEMON-001 FIX R13: surfaceColor disamakan PERSIS dgn dailyUi.surface (solid
  // theme.palette.background.paper di light / '#0c1a29' solid di dark), BUKAN lagi
  // alpha tipis (alpha('#fff',0.08) nyaris identik dgn background body -> kartu
  // "seakan transparan"). Pola solid ini konsisten dgn mining-dashboard & production-monitoring.
  const surfaceColor = dark ? '#0c1a29' : theme.palette.background.paper;
  const tones = theme.palette;
  // DailyProductionCard -> HourlySlide (reuse dari production-monitoring/components/Slides.js)
  // butuh bundle ui.{tones,surface,muted,strong,onBar,dark} (ui.tones NESTED), BUKAN theme.palette
  // flat seperti `tones` di atas. Bundle ini sama persis dgn useUi() production-monitoring/index.js
  // supaya kontrak Slides.js konsisten (defect ui.tones.* serupa DEFECT-1, ditemukan saat audit fix).
  const dailyUi = useMemo(
    () => ({
      dark,
      tones: {
        primary: theme.palette.primary.main,
        info: theme.palette.info.main,
        success: theme.palette.success.main,
        warning: theme.palette.warning.main,
        error: theme.palette.error.main,
        divider: dark ? '#35516a' : theme.palette.divider
      },
      canvas: dark ? '#07111d' : theme.palette.background.default,
      surface: dark ? '#0c1a29' : theme.palette.background.paper,
      muted: dark ? '#91a4b7' : theme.palette.text.secondary,
      strong: dark ? '#f5f9fc' : theme.palette.text.primary,
      onBar: dark ? '#07111d' : '#ffffff',
      border: dark ? '#21394f' : theme.palette.divider,
      btnBorder: dark ? '#35516a' : '#9fb3c4',
      dotOff: dark ? '#26405a' : '#c3d0db'
    }),
    [theme, dark]
  );

  // FILTER STATE
  const filterOptions = useGetSiteMonitoringFilterOptions();
  // DEFECT-3 FIX: default date_ops = localDate() (pola sama production-monitoring/index.js:122).
  // Sebelumnya '' -> Boolean('') selalu false di DailyProductionCard -> fetch tidak pernah jalan
  // di signage device tanpa interaksi user (macet "Memuat data..." selamanya).
  const [filters, setFilters] = useState({ date_ops: localDate(), area: '', penyewa_id: '', lokasi_site_id: '', lokasi_pit_id: '' });

  // Data hooks — semua menerima filter params (kecuali Solar di v1, tapi tetap dikirim untuk future-compat)
  const heStatus = useGetSiteMonitoringHeStatus(filters);
  const standbyHeDetail = useGetSiteMonitoringStandbyHeDetail(filters);
  const dtStatus = useGetSiteMonitoringDumpTruckStatus(filters);
  const standbyDtDetail = useGetSiteMonitoringStandbyDtDetail(filters);
  const fuelSummary = useGetSiteMonitoringFuelSummary(filters);
  const fleetStatus = useGetSiteMonitoringFleetStatus(filters);

  // SITEMON-001 FIX R43: running text 6-konten naratif (instruksi owner 24 Des 2026, berlaku SEMUA
  // mode). `daily`/`equip` DIANGKAT ke sini (hook SAMA yang sebelumnya hanya dipanggil di
  // MobileSiteMonitoringView.js, R30/R33) supaya 1 hasil fetch/komputasi dipakai BERSAMA oleh
  // ticker TV/Desktop (di bawah) dan diteruskan sbg props ke MobileSiteMonitoringView (TIDAK fetch
  // ulang di situ lagi). DailyProductionCard.js (chart TV/Desktop) TETAP fetch sendiri secara
  // internal (komponen itu TIDAK disentuh) — 1 extra network call utk `daily` di sini adalah
  // trade-off yang disengaja (lihat runningTextNarrative.js & laporan kartu R43).
  const runningTextDaily = useMobileDailyProduction(filters);
  const runningTextEquip = useMobileEquipmentTotals(
    heStatus.heStatus,
    dtStatus.dumpTruckStatus,
    standbyHeDetail.standbyHeDetail,
    standbyDtDetail.standbyDtDetail
  );
  const runningTextSlides = useMemo(
    () =>
      buildRunningTextSlides({
        daily: runningTextDaily,
        equip: runningTextEquip,
        fleetRows: fleetStatus.fleetStatus,
        fuelSummary: fuelSummary.fuelSummary
      }),
    [runningTextDaily, runningTextEquip, fleetStatus.fleetStatus, fuelSummary.fuelSummary]
  );

  // TIMING: update labels untuk Live Alert
  const [lastUpdateTime, setLastUpdateTime] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setLastUpdateTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  const updatedLabel = useMemo(() => {
    const ago = Math.floor((new Date() - lastUpdateTime) / 1000);
    if (ago < 60) return 'just now';
    if (ago < 3600) return `${Math.floor(ago / 60)}m ago`;
    return `${Math.floor(ago / 3600)}h ago`;
  }, [lastUpdateTime]);

  // Helper: format tanggal filter untuk tampilan

  // SITEMON-001 FIX R14: owner — "border kartu ... terlalu gelap, tiru border chart area" (EquipSubCard,
  // `Paper variant="outlined"` di EquipmentCard.js — computed live rgba(219,224,229,0.65), persis
  // `theme.palette.divider` light mode). R7 sebelumnya sengaja menaikkan kontras border jadi grey[500]
  // solid krn 'divider' dianggap nyaris tak terlihat SENDIRIAN — tapi diverifikasi ulang (R14, live
  // screenshot): 'divider' + boxShadow outline tipis yg SUDAH ada (dipertahankan, TIDAK dihapus) tetap
  // memberi batas kartu yg jelas di atas bg abu-abu, sekaligus jauh lebih halus/selaras dgn EquipSubCard.
  // Dark mode: EquipSubCard sama2 pakai 'divider' (tidak conditional) — samakan juga ke 'divider' utk
  // konsistensi formula; boxShadow dark TETAP inset tipis lama (sudah cukup halus, tidak mengulang
  // masalah R7).
  const cardBorderSx = {
    border: '1px solid',
    borderColor: theme.palette.divider,
    boxShadow: dark
      ? `inset 0 1px 0 ${alpha(theme.palette.common.white, 0.08)}`
      : `0 0 0 1px ${alpha(theme.palette.common.black, 0.1)}`
  };

  // SITEMON-001 FIX R23: `height:'100vh'` pada Box pembungkus terluar (lama)
  // SELALU dihitung terhadap viewport FISIK (window.innerHeight) — tidak
  // mengikuti ruang virtual `width:1920px` milik ViewModeScaleStage
  // (contexts/ViewModeContext.js). Di mode TV, viewport fisik jauh lebih
  // kecil (mis. 540px) daripada tinggi alami desain pada 1920px (~1000px+),
  // sehingga Box "dipotong" di 540px lalu di-scale 0.5x -> sisa ruang
  // viewport jadi blank kosong di bawah (lihat laporan owner).
  //
  // FIX: pakai `scale` dari useViewMode() (diexpose R23, lihat
  // ViewModeContext.js — formula scale ITU SENDIRI tidak diubah) untuk
  // menghitung tinggi page dalam RUANG VIRTUAL target (1920/1440/390px):
  //   pageHeight = window.innerHeight / scale
  // Saat scale===1 (kondisi normal desktop/mobile sekarang, basisWidth===
  // targetWidth) ini PERSIS identik dgn 100vh lama -> TIDAK regresi.
  // Saat scale!==1 (mode TV, basisWidth fisik < targetWidth virtual) hasilnya
  // adalah tinggi penuh ruang virtual 1920px (mis. 1080px utk TV 16:9),
  // sehingga flex children (`flex:'1 1 60%'`/`flex:'1 1 40%'`) tetap punya
  // parent berukuran EKSPLISIT utk resolve proporsinya, dan
  // `inner.scrollHeight` yang diukur ViewModeScaleStage jadi benar2
  // merefleksikan tinggi desain, bukan terpotong vh viewport fisik.
  // Fallback '100vh' dipakai HANYA saat window belum tersedia (SSR) / scale
  // belum terukur (render pertama) supaya tidak ada flash of unstyled height.
  const { scale, viewMode } = useViewMode();
  const [pageHeight, setPageHeight] = useState(null);
  useLayoutEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const computeHeight = () => {
      const s = scale > 0 ? scale : 1;
      setPageHeight(window.innerHeight / s);
    };
    computeHeight();
    window.addEventListener('resize', computeHeight);
    return () => window.removeEventListener('resize', computeHeight);
  }, [scale]);

  // SITEMON-001 FIX R30: mode Mobile HANYA (viewMode==='mobile') -> render struktur 9-halaman
  // scroll berurutan KHUSUS mobile (instruksi owner 23 Des 2026), lihat
  // components/MobileSiteMonitoringView.js. Early return ini terjadi SETELAH semua hooks data
  // di atas sudah dipanggil (Rules of Hooks tetap terjaga) dan SEBELUM JSX TV/Desktop di bawah —
  // jadi mode TV & Desktop (struktur/style/kalkulasi apapun di bawah ini) TIDAK TERSENTUH SAMA
  // SEKALI, baik kode maupun hasil render-nya.
  if (viewMode === 'mobile') {
    return (
      <MobileSiteMonitoringView
        dark={dark}
        surfaceColor={surfaceColor}
        dailyUi={dailyUi}
        tones={tones}
        cardBorderSx={cardBorderSx}
        pageHeight={pageHeight}
        filters={filters}
        setFilters={setFilters}
        filterOptions={filterOptions}
        heStatus={heStatus}
        dtStatus={dtStatus}
        standbyHeDetail={standbyHeDetail}
        standbyDtDetail={standbyDtDetail}
        fuelSummary={fuelSummary}
        fleetStatus={fleetStatus}
        updatedLabel={updatedLabel}
        runningTextSlides={runningTextSlides}
      />
    );
  }

  return (
    <Box
      sx={{
        height: pageHeight ? `${pageHeight}px` : '100vh',
        display: 'flex',
        flexDirection: 'column',
        minHeight: 0,
        bgcolor: dark ? '#000' : '#f5f5f5',
        p: 1
      }}
    >
      {/* HEADER — konsep disamakan dengan Mining Dashboard (lihat views/signages/mining-dashboard/index.js:53-86):
          badge bulat + eyebrow label + title/subtitle di kiri, filter row TextField select di kanan.
          Filter pakai <TextField select label="..."> (bukan <Select> polos) supaya floating label selalu
          tampil — ini sekaligus FIX bug dropdown Area/Shift tampil kosong (zero-width space) saat value=''. */}
      <Stack
        component="header"
        direction={{ xs: 'column', lg: 'row' }}
        spacing={1}
        justifyContent="space-between"
        alignItems={{ lg: 'center' }}
        sx={{ flexShrink: 0, borderBottom: '1px solid', borderColor: 'divider', pb: 1, mb: 1 }}
      >
        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ flexShrink: 0 }}>
          <Box
            role="img"
            aria-label="Logo Site Monitoring"
            sx={{
              width: 38,
              height: 38,
              border: '2px solid',
              borderColor: 'info.main',
              borderRadius: 2,
              display: 'grid',
              placeItems: 'center',
              color: 'info.main',
              fontSize: 13,
              fontWeight: 900,
              boxShadow: `0 0 18px ${alpha(theme.palette.info.main, 0.25)}`
            }}
          >
            SM
          </Box>
          <Box>
            <Typography color="primary.main" sx={{ fontSize: 10, letterSpacing: 2, fontWeight: 800 }}>INTEGRATED CONTROL ROOM</Typography>
            <Typography component="h1" sx={{ fontSize: 'clamp(16px, 2.2vh, 24px)', fontWeight: 900 }}>SITE MONITORING</Typography>
          </Box>
        </Stack>

        {/* SITEMON-001 FIX R24: running text (ticker) dipindah ke header atas instruksi owner —
            "running text saya letakkan saja di header antara tulisan site monitoring (sisi kiri)
            dan filter (sisi kanan)". Klarifikasi PM/owner: ticker MENGISI ruang kosong yang SUDAH
            ADA secara alami di tengah header (karena justifyContent="space-between" dgn 2 child
            flexShrink:0 sebelumnya), BUKAN menggeser/mengecilkan judul atau filter — flex:1 di sini
            otomatis mengambil persis ruang kosong itu tanpa mendorong apa pun. Hanya tampil mulai lg
            (sejajar dengan judul kiri & filter kanan); di bawah lg header jadi kolom (judul→ticker→
            filter bertumpuk), jadi ticker tetap full-width di situ. */}
        <Box sx={{ flex: { lg: 1 }, minWidth: 0, width: { xs: '100%', lg: 'auto' } }}>
          <LiveAlertTicker slides={runningTextSlides} />
        </Box>

        {/* SITEMON-001 FIX R7 (FIX 1): tambah Penyewa + Reporting Date (sebelumnya cuma quick-select
            "Periode"). Area/Shift SEBELUMNYA overlap label<->value karena TextField select dgn
            SelectProps.displayEmpty=true + value='' tidak auto-shrink label MUI (beda dgn mining-dashboard
            yang default value='all' non-empty sehingga shrink otomatis) — fix: InputLabelProps shrink
            eksplisit di semua select bervalue bisa kosong (Area/Shift/Penyewa baru). */}
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ flexShrink: 0 }}>
          {/* SITEMON-001 FIX R8: TextField "Periode" (quick-select Hari Ini/Kemarin/7 Hari Lalu) dihapus
              atas instruksi owner. Kontrol tanggal cukup via Reporting Date di bawah (filters.date_ops). */}
          <TextField
            size="small"
            type="date"
            label="Reporting Date"
            value={filters.date_ops || ''}
            onChange={(e) => setFilters((p) => ({ ...p, date_ops: e.target.value }))}
            InputLabelProps={{ shrink: true }}
            inputProps={{ max: localDate() }}
            sx={{ minWidth: 170, colorScheme: dark ? 'dark' : 'light' }}
          />

          <TextField
            select
            size="small"
            label="Area"
            value={filters.area || ''}
            onChange={(e) => setFilters((p) => ({ ...p, area: e.target.value }))}
            SelectProps={{ displayEmpty: true }}
            InputLabelProps={{ shrink: true }}
            sx={{ minWidth: 140 }}
          >
            <MenuItem value="">Semua Area</MenuItem>
            {filterOptions.areas.map((a) => (
              <MenuItem key={a} value={a}>
                {a}
              </MenuItem>
            ))}
          </TextField>

          {/* Penyewa — datanya sudah ada di filterOptions.penyewa & filters.penyewa_id (dikirim ke API
              via DailyProductionCard) tapi SEBELUMNYA tidak ada dropdown sama sekali. */}
          <TextField
            select
            size="small"
            label="Penyewa"
            value={filters.penyewa_id || ''}
            onChange={(e) => setFilters((p) => ({ ...p, penyewa_id: e.target.value }))}
            disabled={filterOptions.loading}
            SelectProps={{ displayEmpty: true }}
            InputLabelProps={{ shrink: true }}
            sx={{ minWidth: 155, maxWidth: 260 }}
          >
            <MenuItem value="">Semua Penyewa</MenuItem>
            {filterOptions.penyewa.map((item) => (
              <MenuItem key={item.id} value={String(item.id)}>
                {item.nama || item.initial || `Penyewa ${item.id}`}
              </MenuItem>
            ))}
          </TextField>
          <ViewModeSwitcher />
        </Stack>
      </Stack>

      {/* ROW 1 (flex 1 1 60% tinggi grid, sesuai mockup): Daily (58%) + Equipment/Solar side-col (42%) */}
      <Box sx={{ flex: '1 1 60%', minHeight: 0, mb: 1, display: 'grid', gridTemplateColumns: '58% 1fr', gap: 1 }}>
        {/* Daily Chart — SITEMON-001 FIX R12: border+shadow kartu ini dihapus atas instruksi owner
            (opsi final: hilangkan border, bukan tambah spasi). Background+radius tetap. */}
        <Box sx={{ minWidth: 0, borderRadius: 1.5, bgcolor: surfaceColor, overflow: 'hidden', border: 'none', boxShadow: 'none' }}>
          <DailyProductionCard filters={filters} ui={dailyUi} surfaceColor={surfaceColor} />
        </Box>

        {/* Equipment — SITEMON-001 R15: Solar dipindah ke dalam Live Alert (Row 2 kol 2),
            Equipment sekarang full height kolom ini (tidak lagi dibagi dgn Solar 150px). */}
        <Box sx={{ minHeight: 0, borderRadius: 1.5, bgcolor: surfaceColor, overflow: 'hidden', ...cardBorderSx }}>
          <EquipmentCard
            heStatus={heStatus.heStatus}
            dtStatus={dtStatus.dumpTruckStatus}
            standbyHeDetail={standbyHeDetail.standbyHeDetail}
            standbyDtDetail={standbyDtDetail.standbyDtDetail}
            loading={heStatus.loading || dtStatus.loading}
            error={heStatus.error || dtStatus.error}
            surfaceColor={surfaceColor}
          />
        </Box>
      </Box>

      {/* ROW 2 (flex 1 1 40% tinggi grid, sesuai mockup): Fleet Status Board diperlebar, Live Alert dipersempit.
          SITEMON-001 FIX R24 — instruksi owner: Live Alert sekarang HANYA Solar Keluar + Stock (ditumpuk),
          jadi lebarnya diukur dari konten real (label terpanjang "Stock Tersisa (semua tangki)" ~162px +
          padding SolarCard p:1.25 (~20px) + padding outer card p:1 (~16px) ≈ 198px minimum; 280px dipilih
          supaya ada margin aman utk angka besar (diuji sampai 7 digit ~178px) tanpa terlihat sempit/terpotong,
          sesuai instruksi owner "mungkin cukup ~250-350px, SILAKAN UKUR dari konten real". Sisa lebar row2
          (1904px dikurangi gap 8px dikurangi 280px) = 1616px untuk Fleet Status Board — match persis dgn
          GRID_WIDTH_PX di FleetStatusBoardCard.js (TETAP 11 kolom muat, lihat komentar di sana).

          SITEMON-001 FIX R25 — REGRESI R24: lebar 1616px+280px (=1896px+gap 8px=1904px) HANYA muat
          persis di virtual width mode TV (targetWidth 1920px, lihat ViewModeContext.VIEW_MODE_WIDTH).
          Mode Desktop pakai targetWidth 1440px (JAUH lebih sempit) -> grid overflow horizontal -> Live
          Alert (Solar/Stock) terdorong keluar area pandang & di-crop oleh overflow:hidden ViewModeScaleStage
          -> HILANG TOTAL di mode Desktop. Owner (koreksi 22 Des 2026): "jangan ganggu view TV ... fokus
          perbaiki view desktop" — JADI PERBAIKAN INI PAKAI KONSTANTA TERPISAH HARDCODE PER MODE (bukan
          formula/rasio bersama yang bisa ikut mengubah angka TV), sesuai viewMode aktif dari useViewMode():
          - tv: '1616px 280px' — PERSIS SAMA seperti R24, TIDAK DIUBAH SATU ANGKA PUN.
          - desktop: '1136px 280px' — dihitung dari targetWidth Desktop 1440px: lebar kontainer row2
            tersedia = 1440 (targetWidth) - 16 (padding p:1 kiri+kanan container induk, 8px/sisi) = 1424px;
            dikurangi gap grid 8px = 1416px; Live Alert TETAP 280px (masih cukup lega, sama seperti TV) ->
            sisa utk Fleet Status Board = 1416 - 280 = 1136px (match GRID_WIDTH_PX desktop di
            FleetStatusBoardCard.js, total row2 1136+8+280=1424px = PAS dgn kontainer, tidak overflow).
          - mobile: '1616px 280px' — TIDAK DIUBAH (di luar scope fokus Desktop, lihat catatan FleetStatusBoardCard.js
            soal status mobile pre-existing). */}
      <Box
        sx={{
          flex: '1 1 40%',
          minHeight: 0,
          display: 'grid',
          gridTemplateColumns: viewMode === 'desktop' ? '1136px 280px' : '1616px 280px',
          gap: 1
        }}
      >
        {/* Fleet Status Board */}
        <Box sx={{ minWidth: 0, borderRadius: 1.5, bgcolor: surfaceColor, overflow: 'hidden', minHeight: 0, ...cardBorderSx }}>
          <Box sx={{ height: '100%', p: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
            <FleetStatusBoardCard rows={fleetStatus.fleetStatus || []} ui={tones} />
          </Box>
        </Box>

        {/* Live Alert — FIX R24: sekarang hanya Solar Keluar + Stock (ditumpuk), kartu jadi lebih sempit */}
        <Box sx={{ minWidth: 0, borderRadius: 1.5, bgcolor: surfaceColor, overflow: 'hidden', minHeight: 0, ...cardBorderSx }}>
          <Box sx={{ height: '100%', p: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
            <LiveAlertCard
              updatedLabel={updatedLabel}
              fuelSummary={fuelSummary.fuelSummary}
              loadingFuel={fuelSummary.loading}
              errorFuel={fuelSummary.error}
              surfaceColor={surfaceColor}
              tones={tones}
            />
          </Box>
        </Box>
      </Box>

      {/* FOOTER */}
      <Stack direction="row" spacing={1} sx={{ pt: 1, flexShrink: 0 }}>
        <Typography color="text.secondary" sx={{ fontSize: 9 }}>
          SITEMON-001: Daily production hourly · HE/DT equipment & spare parts · Solar Keluar & Stock · Fleet Status Board per lokasi · Live Alert
        </Typography>
      </Stack>
    </Box>
  );
}
