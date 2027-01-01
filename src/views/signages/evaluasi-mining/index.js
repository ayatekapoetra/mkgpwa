'use client';

// EVALMINING-001: Dashboard Evaluasi Mining (PRD-EVALMINING-001 v1, mockup-v1.png disetujui owner
// 28 Des 2026). Header "EM" + eyebrow + filter Area/Pit/Start-Stop Date + ViewModeSwitcher (TV/
// Desktop/Mobile), tema dark, target 1920x1080. 4 kartu KPI neon glow + 4 kartu konten (kolom kiri
// 1/4: Profit/Loss per Jenis Muatan & per Lokasi Pit; kolom kanan 3/4: tabel SR + Diagram Harian).
// EVALMINING-001-FE-2: wire-up ke endpoint NYATA GET /panel/evaluasi-mining/summary (lihat
// api/evaluasi-mining.js) — fallback error/loading state fail-closed (data null saat error).

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { alpha, useTheme } from '@mui/material/styles';
import { useLayoutEffect, useRef, useState } from 'react';
import { useViewMode } from 'contexts/ViewModeContext';
import ViewModeSwitcher from 'components/ViewModeSwitcher';
import { useEvaluasiMiningFilterOptions, useEvaluasiMiningSummary, evaluasiMiningErrorMessage } from 'api/evaluasi-mining';

import KpiCard from './components/KpiCard';
import ProfitLossBarCard from './components/ProfitLossBarCard';
import StrippingRatioTable from './components/StrippingRatioTable';
import DailyComboChart from './components/DailyComboChart';
import MobileEvaluasiMiningView from './components/MobileEvaluasiMiningView';
import { defaultEvaluasiMiningFilters, fmtRpShort, fmtNum, fmtPct, todayWita } from './transform';

const NEON_BLUE = '#29e0ff';
const NEON_RED = '#ff1744';
const NEON_GREEN = '#00e676';
const NEON_YELLOW = '#ffea00';

export default function EvaluasiMiningScreen() {
  const theme = useTheme();
  const dark = theme.palette.mode === 'dark';
  const { viewMode, scale } = useViewMode();
  const [filters, setFilters] = useState(defaultEvaluasiMiningFilters);
  // EVALMINING-001-FE-3: opsi Pit tergantung Area terpilih (1 area regional punya banyak pit).
  const filterOptions = useEvaluasiMiningFilterOptions(filters.area);
  const summary = useEvaluasiMiningSummary(filters);
  // Fail closed on query/permission failure: never show stale authorized data as current.
  const data = summary.error ? null : summary.data;

  const [pageHeight, setPageHeight] = useState(null);
  useLayoutEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const computeHeight = () => setPageHeight(window.innerHeight / (scale > 0 ? scale : 1));
    computeHeight();
    window.addEventListener('resize', computeHeight);
    return () => window.removeEventListener('resize', computeHeight);
  }, [scale]);

  const setFilter = (key) => (event) => {
    const value = event.target.value;
    // Ganti Area -> reset Pit: opsi pit lama (area sebelumnya) tidak lagi relevan/valid.
    if (key === 'area') {
      setFilters((current) => ({ ...current, area: value, pit: '' }));
      return;
    }
    setFilters((current) => ({ ...current, [key]: value }));
  };

  const kpi = data?.kpi || {};
  const profitPositive = (kpi.profit || 0) >= 0;
  const mobile = viewMode === 'mobile';

  // EVALMINING-001-FE-25 (owner 1 Jan 2027 WITA): ukur baris NYATA (getBoundingClientRect)
  // StrippingRatioTable via ref DOM biasa (TIDAK mengubah StrippingRatioTable.js — scope murni
  // file ini + ProfitLossBarCard.js, AC7) supaya posisi Y tiap bar "Profit/Loss per Lokasi Pit"
  // bisa disamakan PERSIS dgn posisi Y tiap baris tabel SR yg sejajar (AC1). offsetTop = jarak
  // dari atas Box pembungkus SR ke atas baris tabel PERTAMA (tbody tr), rowHeight = tinggi nyata
  // 1 baris tabel (px layar, AC2/AC5). Diukur ulang saat resize (ResizeObserver) & saat jumlah
  // baris SR berubah (data?.sr_rows.length) supaya tetap akurat kalau data SR berubah.
  const srBoxRef = useRef(null);
  const [srRowMetrics, setSrRowMetrics] = useState({ rowCenterY: undefined, rowHeight: undefined });
  const srRowCount = (data?.sr_rows || []).length;
  useLayoutEffect(() => {
    const el = srBoxRef.current;
    if (!el) return undefined;
    const measure = () => {
      const rows = el.querySelectorAll('tbody tr');
      if (!rows.length) return;
      const firstRect = rows[0].getBoundingClientRect();
      const rowHeight = firstRect.height;
      const rowCenterY = firstRect.top + rowHeight / 2;
      if (rowHeight > 0) {
        setSrRowMetrics((prev) =>
          Math.abs((prev.rowCenterY || 0) - rowCenterY) < 0.5 && Math.abs((prev.rowHeight || 0) - rowHeight) < 0.5 ? prev : { rowCenterY, rowHeight }
        );
      }
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [srRowCount, mobile]);

  // EVALMINING-001-FE-5 (owner approve mockup mobile 6-halaman, 31 Des 2026 WITA; gap report
  // "Tidak sesuai mockupnya tadi per page" dikonfirmasi langsung owner di staging): mode Mobile
  // kini render TOTAL BERBEDA (N halaman terpisah, lihat MobileEvaluasiMiningView.js) — early
  // return ini terjadi SETELAH semua hooks di atas dipanggil (Rules of Hooks tetap terjaga, pola
  // sama persis MobileSiteMonitoringView.js), dan JSX TV/Desktop di bawah SAMA SEKALI TIDAK
  // disentuh/dieksekusi ulang (AC6 — tidak ada regresi TV/Desktop).
  if (mobile) {
    return (
      <Box
        component="main"
        sx={{
          minHeight: '100vh',
          color: 'text.primary',
          background: `radial-gradient(circle at 18% 0, ${alpha(theme.palette.primary.main, 0.14)}, transparent 32%), ${
            dark ? '#07111d' : theme.palette.background.default
          }`
        }}
      >
        {summary.error && (
          <Alert
            severity="error"
            action={
              <Button color="inherit" onClick={() => summary.mutate && summary.mutate()}>
                Coba lagi
              </Button>
            }
            sx={{ m: 1.5 }}
          >
            {evaluasiMiningErrorMessage(summary.error)}
          </Alert>
        )}
        {!data && summary.loading ? (
          <Skeleton variant="rounded" height={650} sx={{ m: 1.5 }} aria-label="Memuat Dashboard Evaluasi Mining" />
        ) : (
          <MobileEvaluasiMiningView
            dark={dark}
            pageHeight={pageHeight}
            filters={filters}
            setFilter={setFilter}
            filterOptions={filterOptions}
            data={data}
            kpi={kpi}
            profitPositive={profitPositive}
          />
        )}
      </Box>
    );
  }

  const header = (
    <Stack
      component="header"
      direction={{ xs: 'column', lg: 'row' }}
      spacing={1}
      justifyContent="space-between"
      alignItems={{ lg: 'center' }}
      sx={{ flexShrink: 0, borderBottom: '1px solid', borderColor: 'divider', pb: 'clamp(4px, 0.8vh, 12px)', mb: 'clamp(4px, 0.8vh, 12px)' }}
    >
      <Stack direction="row" spacing={1.5} alignItems="center">
        <Box
          role="img"
          aria-label="Logo Dashboard Evaluasi Mining"
          sx={{
            width: 38,
            height: 38,
            border: '2px solid',
            borderColor: NEON_BLUE,
            borderRadius: 2,
            display: 'grid',
            placeItems: 'center',
            color: NEON_BLUE,
            fontSize: 13,
            fontWeight: 900,
            boxShadow: `0 0 18px ${alpha(NEON_BLUE, 0.35)}`
          }}
        >
          EM
        </Box>
        <Box>
          <Typography sx={{ fontSize: 10, letterSpacing: 2, fontWeight: 800, color: NEON_BLUE }}>INTEGRATED CONTROL ROOM</Typography>
          <Typography component="h1" sx={{ fontSize: 'clamp(16px, 2.2vh, 24px)', fontWeight: 900 }}>
            DASHBOARD EVALUASI MINING
          </Typography>
        </Box>
      </Stack>

      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
        <TextField select size="small" label="Area" value={filters.area} onChange={setFilter('area')} SelectProps={{ displayEmpty: true }} InputLabelProps={{ shrink: true }} sx={{ minWidth: 140 }}>
          <MenuItem value="">Semua Area</MenuItem>
          {filterOptions.areas.map((area) => (
            <MenuItem key={area} value={area}>
              {area}
            </MenuItem>
          ))}
        </TextField>
        <TextField select size="small" label="Pit" value={filters.pit} onChange={setFilter('pit')} SelectProps={{ displayEmpty: true }} InputLabelProps={{ shrink: true }} sx={{ minWidth: 140 }}>
          <MenuItem value="">Semua Pit</MenuItem>
          {filterOptions.pits.map((pit) => (
            <MenuItem key={pit} value={pit}>
              {pit}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          size="small"
          type="date"
          label="Start Date"
          value={filters.start_date}
          onChange={setFilter('start_date')}
          InputLabelProps={{ shrink: true }}
          inputProps={{ max: filters.stop_date }}
          sx={{ minWidth: 150, colorScheme: dark ? 'dark' : 'light' }}
        />
        <TextField
          size="small"
          type="date"
          label="Stop Date"
          value={filters.stop_date}
          onChange={setFilter('stop_date')}
          InputLabelProps={{ shrink: true }}
          inputProps={{ min: filters.start_date, max: todayWita() }}
          sx={{ minWidth: 150, colorScheme: dark ? 'dark' : 'light' }}
        />
        <ViewModeSwitcher />
      </Stack>
    </Stack>
  );

  const kpiRow = (
    <Box
      sx={{
        flexShrink: 0,
        display: 'grid',
        gridTemplateColumns: { xs: '1fr 1fr', lg: 'repeat(4, 1fr)' },
        gap: 'clamp(6px, 1vh, 12px)',
        mb: 'clamp(4px, 0.8vh, 12px)',
        height: mobile ? 'auto' : 'clamp(88px, 13vh, 130px)'
      }}
    >
      <KpiCard label="Total Pendapatan" value={fmtRpShort(kpi.total_pendapatan)} accentColor={NEON_BLUE} note={`Periode ${filters.start_date} s/d ${filters.stop_date}`} />
      <KpiCard label="Total Biaya" value={fmtRpShort(kpi.total_biaya)} accentColor={NEON_RED} />
      <KpiCard label="Profit / Rugi" value={fmtRpShort(kpi.profit)} accentColor={profitPositive ? NEON_GREEN : NEON_RED} note={profitPositive ? 'Profit' : 'Rugi'} />
      <KpiCard label="Volume Produksi" value={`${fmtNum(kpi.volume_produksi)} MT`} accentColor={NEON_YELLOW} note={`${fmtPct(kpi.volume_capaian_pct)} dari target`} />
    </Box>
  );

  const leftColumn = (
    // EVALMINING-001-FE-23 (owner 1 Jan 2027 WITA): "per Lokasi Pit" dipindah ke ATAS supaya
    // berdampingan dgn StrippingRatioTable (rightColumn row atas) & mengikuti tinggi '42%' yg
    // sama persis, dan label pit dihapus (showCategoryLabel=false) karena kini redundan dgn
    // nama pit yang sudah tampil di StrippingRatioTable. "per Jenis Muatan" turun ke bawah,
    // mengisi sisa ruang ('1 1 auto') selaras DailyComboChart. Mobile TIDAK terdampak (early
    // return di atas memakai MobileEvaluasiMiningView, JSX ini cuma utk Desktop/TV).
    //
    // EVALMINING-001-FE-25 (owner 1 Jan 2027 WITA): flex-basis fixed '42%' (FE-24) DIGANTI
    // '0 0 auto' (tinggi mengikuti KONTEN NYATA: pad.t (hasil ukur SR) + rowH_FIXED*n + pad.b)
    // supaya kartu BISA MEMBESAR kalau jumlah pit bertambah (AC6) TANPA overflow/terpotong —
    // sibling "Jenis Muatan" (flex '1 1 auto') otomatis menyusut mengisi sisa ruang saat kartu
    // Lokasi Pit ini tumbuh. StrippingRatioTable (rightColumn) disamakan jg jadi '0 0 auto'
    // (lihat komentar di rightColumn) supaya KEDUANYA tumbuh BERSAMA & tetap segaris (AC1) utk
    // jumlah pit berapapun, bukan cuma n=3 (kasus default saat ini).
    <Stack spacing={1} sx={{ height: mobile ? 'auto' : '100%', minHeight: 0 }}>
      <Box sx={{ minHeight: mobile ? 260 : 0, flex: mobile ? 'none' : '0 0 auto' }}>
        <ProfitLossBarCard
          title="Profit / Loss per Lokasi Pit"
          items={data?.pit_profit_loss || []}
          showCategoryLabel={false}
          showCaption={false}
          fixedRowH={srRowMetrics.rowHeight}
          targetRowCenterY={srRowMetrics.rowCenterY}
        />
      </Box>
      {/* EVALMINING-001-FE-26 (PM review FE-25 ditemukan valid): "Lokasi Pit" (sibling di atas)
          sekarang '0 0 auto' dan BISA TUMBUH mengikuti jumlah pit (FE-25, AC6) — saat pit
          banyak (mis. n=10) sisa ruang utk kartu "Jenis Muatan" ini bisa SANGAT KECIL, padahal
          ProfitLossBarCard.js sendiri pakai Paper height:'auto' (svg tinggi = rowH_FIXED*n,
          TIDAK ikut menyusut mengikuti box, by design AC2/AC5 FE-25 — anti-scale). Tanpa
          overflow-y di SINI, kelebihan tinggi itu "melukis" keluar Box lalu DIPOTONG diam-diam
          oleh overflow:'hidden' level halaman (AC6 dilarang). Fix: overflowY:'auto' pada Box
          pembungkus ini SAJA (bukan ubah ProfitLossBarCard.js/strategi flex Lokasi Pit-SR yg
          sudah benar, diff minimal) — kalau grade-muatan banyak & ruang sempit, kartu ini
          scroll INTERNAL (AC1), bukan terpotong tak terlihat. DailyComboChart (rightColumn)
          TIDAK perlu fix sama: Paper-nya height:'100%' + svg width/height:'100%' (scale
          proporsional ke box, tidak content-sized) — tidak overflow secara desain. */}
      <Box sx={{ minHeight: mobile ? 340 : 0, flex: mobile ? 'none' : '1 1 auto', overflowY: mobile ? 'visible' : 'auto' }}>
        <ProfitLossBarCard title="Profit / Loss per Jenis Muatan" items={data?.grade_profit_loss || []} />
      </Box>
    </Stack>
  );

  const rightColumn = (
    <Stack spacing={1} sx={{ height: mobile ? 'auto' : '100%', minHeight: 0 }}>
      {/* EVALMINING-001-FE-25: '0 0 42%' (FE-24) -> '0 0 auto' — lihat komentar leftColumn di
          atas: SR table kini tumbuh mengikuti jumlah baris NYATA (sinkron dgn kartu Lokasi Pit
          di sebelahnya yg memakai rowH sama) alih-alih dipaksa 42% tetap (yg dulu bisa bikin
          scroll internal tersembunyi kalau pit bertambah, dan TIDAK tumbuh sinkron dgn bar chart
          di sebelahnya). StrippingRatioTable.js SENDIRI TIDAK disentuh (AC7) — hanya Box
          pembungkusnya di index.js ini yg berubah strategi sizing-nya. */}
      <Box ref={srBoxRef} sx={{ minHeight: mobile ? 320 : 0, flex: mobile ? 'none' : '0 0 auto' }}>
        <StrippingRatioTable rows={data?.sr_rows || []} total={data?.sr_total} />
      </Box>
      <Box sx={{ minHeight: mobile ? 340 : 0, flex: mobile ? 'none' : '1 1 auto' }}>
        <DailyComboChart data={data?.daily || []} />
      </Box>
    </Stack>
  );

  return (
    <Box
      component="main"
      sx={{
        height: mobile ? 'auto' : pageHeight ? `${pageHeight}px` : '100vh',
        minHeight: mobile ? '100vh' : undefined,
        overflow: mobile ? 'visible' : 'hidden',
        display: 'flex',
        flexDirection: 'column',
        boxSizing: 'border-box',
        px: { xs: 1.5, lg: 2 },
        py: 'clamp(6px, 1vh, 14px)',
        color: 'text.primary',
        background: `radial-gradient(circle at 18% 0, ${alpha(theme.palette.primary.main, 0.14)}, transparent 32%), ${dark ? '#07111d' : theme.palette.background.default}`
      }}
    >
      <Box sx={{ maxWidth: 1920, mx: 'auto', width: '100%', height: mobile ? 'auto' : '100%', minHeight: 0, display: 'flex', flexDirection: 'column' }}>
        {header}
        {summary.error && (
          <Alert severity="error" action={<Button color="inherit" onClick={() => summary.mutate && summary.mutate()}>Coba lagi</Button>} sx={{ mb: 1, flexShrink: 0 }}>
            {evaluasiMiningErrorMessage(summary.error)}
          </Alert>
        )}
        {!data && summary.loading ? (
          <Skeleton variant="rounded" height={650} aria-label="Memuat Dashboard Evaluasi Mining" />
        ) : (
          <>
            {kpiRow}

            {mobile ? (
              <Stack spacing={1}>
                {leftColumn}
                {rightColumn}
              </Stack>
            ) : (
              <Box sx={{ flex: '1 1 auto', minHeight: 0, display: 'grid', gridTemplateColumns: '1fr 3fr', gap: 1 }}>
                {leftColumn}
                {rightColumn}
              </Box>
            )}
          </>
        )}
      </Box>
    </Box>
  );
}
