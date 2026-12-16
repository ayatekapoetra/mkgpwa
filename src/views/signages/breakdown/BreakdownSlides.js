'use client';
import React, { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import MenuItem from '@mui/material/MenuItem';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import { JENIS_ALAT_DEFAULT, JENIS_ALAT_OPTIONS, METRIC_DEFS, chartValue, formatMetric, metricBarPercent, resolveJenisAlatParams, resolveMetricStatus, resolveRowUnit, statusSeriesFor } from './breakdownPanelTransform';
import { breakdownPanelErrorMessage, useBreakdownDailyRootCause, useBreakdownDtReadiness } from 'api/breakdown-panel';
import BubbleChartDummy from './BubbleChartDummy';
import { getNeonCardSx, toRgb } from '../production-monitoring/neonStyle';

const ReactApexChart = dynamic(() => import('react-apexcharts'), { ssr: false });

// KOREKSI owner 16 Des 2026 (t_54384073): neon glow kuat, REUSE neonStyle.js dari
// production-monitoring (getNeonCardSx) — gradient bg + multi-layer box-shadow +
// pseudo-element glow bawah kartu. Accent 1 warna konsisten (info.main) utk semua
// card panel breakdown (bukan warna-warni per kategori seperti production-monitoring).
// t_8cd26837: `intensity` di getNeonCardSx HANYA mengalikan opacity, blur radius
// (18px/7px/dst) tetap konstan — makanya efek "menyebar" (bloom) tidak terasa walau
// intensity dinaikkan. Override literal blur radius lebih besar KHUSUS dark mode
// (nilai sudah PM tes & verifikasi vision_analyze — JANGAN diubah lagi). Light mode
// tetap pakai hasil getNeonCardSx apa adanya (target visual owner = signage dark-mode).
// t_9c83b4fe: `accentColor` opsional — default TETAP theme.palette.info.main (satu
// warna cyan) utk Slide 1/4/5/6/7 yang belum pass argumen ini. Slide 2&3
// (Top10Column) pass warna beda per kartu metrik.
const panelSx = (theme, accentColor) => {
  const dark = theme.palette.mode === 'dark';
  const color = accentColor || theme.palette.info.main;
  const rgb = toRgb(color);
  return {
    p: 'clamp(6px, 1.1vh, 12px)',
    borderRadius: 1.5,
    minWidth: 0,
    minHeight: 0,
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    ...getNeonCardSx(color, dark, false, 2.5),
    ...(dark ? {
      background: `linear-gradient(145deg, rgba(${rgb},0.22) 0%, rgba(8,24,38,0.97) 50%, rgba(${rgb},0.45) 100%)`,
      boxShadow: `inset 0 0 18px rgba(${rgb},0.3), 0 0 8px rgba(${rgb},0.85), 0 0 20px rgba(${rgb},0.4), 0 10px 20px rgba(0,0,0,0.4)`
    } : {}),
    '& > *': { position: 'relative', zIndex: 1 }
  };
};
// t_9c83b4fe: resolve METRIC_DEFS.accent -> warna tema. 'secondary' SENGAJA
// tidak pakai theme.palette.secondary.main langsung — sudah dicek di
// src/themes/theme/default.js (preset 'default', aktif di config.js) &
// theme7/8.js: secondary.main dark/light mode selalu abu-abu (dari skala
// secondaryColors, bukan warna ungu/indigo). Owner minta tampilan ungu/indigo,
// jadi dipakai fallback custom indigo `#6366f1` (bukan token tema) sesuai
// instruksi kartu. warning/info/success SUDAH sesuai token tema (oranye/
// teal/hijau) jadi langsung dipakai.
const ACCENT_SECONDARY_FALLBACK = '#6366f1';
function resolveAccentColor(theme, accent) {
  if (accent === 'secondary') return ACCENT_SECONDARY_FALLBACK;
  return theme.palette[accent]?.main || theme.palette.info.main;
}
// Test-only exports (scripts/verify-breakdown-accent-colors.cjs) — tidak
// dipakai komponen lain, jangan dihapus tanpa update script verifikasi.
export const __panelSx = panelSx;
export const __resolveAccentColor = resolveAccentColor;
const baseChart = (theme) => ({ toolbar: { show: false }, animations: { enabled: true, easing: 'easeinout', speed: 500 }, foreColor: theme.palette.text.secondary, parentHeightOffset: 0, background: 'transparent' });

// ---------- Slide 1 — Status Breakdown per Kategori & Status (AC-03, AC-04) ----------
// BE: GET .../status-snapshot → rows.labels sudah LENGKAP Bahasa Indonesia
// (Menunggu Teknisi/Menunggu Part/Sedang Dikerjakan/Maintenance), rows.he/rows.dt.
export function StatusByCategorySlide({ query, stopDate }) {
  const theme = useTheme();
  const { data, error, isLoading } = query;
  const rows = error ? null : data?.rows;
  const series = useMemo(() => statusSeriesFor(rows), [rows]);
  const categories = rows?.labels || [];
  const hasData = series.some((s) => s.data.some((v) => v > 0));
  return (
    <Stack sx={{ height: '100%', minHeight: 0 }}>
      <Typography sx={{ fontSize: 12, color: 'text.secondary', flexShrink: 0, mb: 0.5 }}>Snapshot per Stop Date: {stopDate} (tidak terpengaruh Start Date)</Typography>
      {error && <Alert severity="error" sx={{ mb: 1 }}>{breakdownPanelErrorMessage(error)}</Alert>}
      <Box sx={{ ...panelSx(theme), flex: '1 1 auto' }}>
        {isLoading ? <Skeleton variant="rounded" height="100%" /> : !hasData ? (
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}><Typography color="text.secondary">Tidak ada data breakdown untuk filter ini</Typography></Box>
        ) : (
          <ReactApexChart
            type="bar"
            height="100%"
            series={series}
            options={{
              chart: { ...baseChart(theme), stacked: false },
              plotOptions: { bar: { horizontal: false, columnWidth: '55%', borderRadius: 4 } },
              xaxis: { categories, labels: { style: { fontSize: '13px', colors: theme.palette.text.primary } } },
              yaxis: { title: { text: 'Jumlah Unit' } },
              colors: [theme.palette.info.main, theme.palette.warning.main],
              legend: { position: 'top' },
              dataLabels: { enabled: true },
              grid: { strokeDashArray: 4 }
            }}
          />
        )}
      </Box>
    </Stack>
  );
}

// ---------- Slide 2 & 3 — Top 10 Terendah per Kategori Metrik (AC-05) ----------
// BE: GET .../top10-he, .../top10-dt → rows.{ma,mttfs,mttr,mtbs} = [{equipment_id,kode,nama,value}].
// MTTFS mengecualikan unit tanpa event servis (array lebih pendek, bukan value 0).
// KOREKSI owner (t_c076fbd5, 16 Des 2026): font diperbesar lagi (judul
// clamp(16px,1.9vh,22px), baris clamp(15px,1.6vh,19px)), prefix nomor urut
// "{i+1}." DIHAPUS (hanya tampilkan kode/nama unit), jarak antar baris
// dinaikkan (Stack spacing 0.1 -> 0.4 — dipilih moderat, bukan 0.5/0.75,
// supaya 10 baris + font besar tetap muat tanpa overflow, lihat AC-11).
// KOREKSI owner (16 Des 2026, GANTIKAN border-left 3-warna solid t_c076fbd5):
// "data bar gradient fill" — strip bar semi-transparan di BELAKANG seluruh
// baris, lebar proporsional thd metricBarPercent (0-100%, min 4% biar tetap
// kelihatan). Threshold & `unit` PER-BARIS (t_b1b4fc7e, baca resolveRowUnit)
// tetap dipakai utk normalisasi. Label satuan kecil ditampilkan di sebelah
// nilai tiap baris (km utk DT yg punya data km valid, jam utk fallback/HE
// — BUKAN hardcode).
// BUGFIX owner (16 Des 2026, t_be040de5, GANTIKAN gradient 3-warna statis
// d9013ad): gradient merah->kuning->hijau TETAP pada SATU bar menyesatkan —
// value SANGAT BAIK (barPct 100%) tetap menampilkan sepertiga MERAH di kiri.
// Sekarang bar PER-BARIS pakai SATU warna status (resolveMetricStatus ->
// error/warning/success/null->grey netral), digradasikan transparan->solid
// DARI WARNA ITU SENDIRI SAJA (gaya Excel "Gradient Fill Data Bar" asli,
// bukan "Color Scale" 3-warna).
function Top10Column({ metric, rows }) {
  const theme = useTheme();
  const accentColor = resolveAccentColor(theme, metric.accent);
  const items = Array.isArray(rows?.[metric.key]) ? rows[metric.key].slice(0, 10) : [];
  return (
    <Box sx={{ ...panelSx(theme, accentColor), p: 'clamp(5px, 0.9vh, 10px)', flex: '1 1 0', minWidth: 0 }}>
      <Typography component="h3" sx={{ fontSize: 'clamp(16px, 1.9vh, 22px)', fontWeight: 800, mb: 0.25, flexShrink: 0 }}>{metric.label}</Typography>
      {items.length === 0 ? (
        <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>Data belum tersedia untuk filter ini{metric.key === 'mttfs' ? ' (atau tidak ada unit dengan event servis dalam range)' : ''}</Typography>
      ) : (
        <Stack spacing={0.4} sx={{ flex: '1 1 auto', minHeight: 0 }}>
          {items.map((item, i) => {
            const unit = resolveRowUnit(metric, item);
            const barPct = metricBarPercent(metric.key, item.value, unit);
            const rowStatus = resolveMetricStatus(metric.key, item.value, unit);
            const statusColor = rowStatus === 'error' ? theme.palette.error.main
              : rowStatus === 'warning' ? theme.palette.warning.main
              : rowStatus === 'success' ? theme.palette.success.main
              : theme.palette.grey[500]; // status tak dikenal -> netral abu-abu, BUKAN warna status palsu
            const statusRgb = toRgb(statusColor);
            // REVISI owner (16 Des 2026, t_43a4b87c): zona HIJAU (success) anchor
            // dari KANAN (bukan kiri) & gradasi DIBALIK — dekat anchor kanan =
            // samar, ujung kiri (makin panjang = makin bagus) = pekat. Memakai
            // `to left` (bukan `to right`) supaya stop pertama (0.25, samar) jatuh
            // di sisi KANAN kotak (titik mulai gradient to-left) dan stop kedua
            // (0.85, pekat) di sisi KIRI (ujung). Warning/error TIDAK berubah:
            // tetap anchor kiri, `to right`, samar->pekat ke arah kanan (ujung).
            const isGreenRow = rowStatus === 'success';
            const rowBarGradient = isGreenRow
              ? `linear-gradient(to left, rgba(${statusRgb},0.25), rgba(${statusRgb},0.85))`
              : `linear-gradient(to right, rgba(${statusRgb},0.25), rgba(${statusRgb},0.85))`;
            return (
              <Box
                key={item.equipment_id ?? item.kode ?? i}
                sx={{ position: 'relative', display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 1, minWidth: 0, px: 0.75, borderRadius: 0.5, overflow: 'hidden' }}
              >
                {barPct > 0 && (
                  <Box
                    aria-hidden="true"
                    sx={{
                      position: 'absolute',
                      top: 0,
                      bottom: 0,
                      ...(isGreenRow ? { right: 0, left: 'auto' } : { left: 0, right: 'auto' }),
                      width: `${barPct}%`,
                      background: rowBarGradient,
                      opacity: 0.62,
                      zIndex: 0,
                      boxShadow: isGreenRow ? 'inset 2px 0 0 0 rgba(255,255,255,0.55)' : 'inset -2px 0 0 0 rgba(255,255,255,0.55)'
                    }}
                  />
                )}
                <Typography noWrap sx={{ position: 'relative', zIndex: 1, fontSize: 'clamp(15px, 1.6vh, 19px)', lineHeight: 1.25, minWidth: 0 }}>{item.kode || item.nama || item.equipment_id}</Typography>
                <Typography sx={{ position: 'relative', zIndex: 1, fontSize: 'clamp(15px, 1.6vh, 19px)', lineHeight: 1.25, fontWeight: 700, flexShrink: 0, whiteSpace: 'nowrap' }}>
                  {formatMetric(item.value)}<Box component="span" sx={{ fontSize: 'clamp(10px, 1.1vh, 13px)', color: 'text.secondary', fontWeight: 500, ml: 0.4 }}>{unit}</Box>
                </Typography>
              </Box>
            );
          })}
        </Stack>
      )}
    </Box>
  );
}
export function Top10MetricsSlide({ query, category }) {
  const { data, error, isLoading } = query;
  const rows = error ? null : data?.rows;
  return (
    <Stack sx={{ height: '100%', minHeight: 0 }}>
      <Typography sx={{ fontSize: 12, color: 'text.secondary', flexShrink: 0, mb: 0.5 }}>Kategori {category} · diagregasi sepanjang Start–Stop Date ({rows?.range?.start || '-'} — {rows?.range?.end || '-'}) · ranking independen per metrik</Typography>
      {error && <Alert severity="error" sx={{ mb: 1 }}>{breakdownPanelErrorMessage(error)}</Alert>}
      {isLoading ? <Skeleton variant="rounded" height="100%" /> : (
        <Stack direction="row" spacing={1} sx={{ flex: '1 1 auto', minHeight: 0 }}>
          {METRIC_DEFS.map((metric) => <Top10Column key={metric.key} metric={metric} rows={rows} />)}
        </Stack>
      )}
    </Stack>
  );
}

// ---------- Slide 6 — Daily Breakdown Root Cause Analysis (AC-09, BARU) ----------
// BE: GET .../daily-root-cause → rows.categories (tanggal) + rows.series
// [{name,data}] — nama kategori sudah dari BE (kategori Maintenance ditunda BE,
// FE merender apa adanya tanpa hardcode jumlah series).
const ROOT_CAUSE_COLORS = (theme) => [theme.palette.secondary.main, theme.palette.info.main, theme.palette.warning.main, theme.palette.success.main, theme.palette.error.main];
export function RootCauseDailySlide({ startDate, stopDate }) {
  const theme = useTheme();
  const [jenisAlat, setJenisAlat] = useState(JENIS_ALAT_DEFAULT);
  const { tiretype, equipmentType } = resolveJenisAlatParams(jenisAlat);
  const query = useBreakdownDailyRootCause({ startDate, stopDate, tiretype, equipmentType });
  const { data, error, isLoading } = query;
  const rows = error ? null : data?.rows;
  const categories = rows?.categories || [];
  const series = rows?.series || [];
  const hasData = categories.length > 0;
  return (
    <Stack sx={{ height: '100%', minHeight: 0 }}>
      <Stack direction="row" spacing={1} alignItems="center" sx={{ flexShrink: 0, mb: 0.5 }}>
        <TextField select size="small" label="Jenis Alat" value={jenisAlat} onChange={(e) => setJenisAlat(e.target.value)} sx={{ minWidth: 170 }}>
          {JENIS_ALAT_OPTIONS.map((opt) => <MenuItem key={opt.value || 'semua'} value={opt.value}>{opt.label}</MenuItem>)}
        </TextField>
        <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>Periode {startDate} — {stopDate}</Typography>
      </Stack>
      {error && <Alert severity="error" sx={{ mb: 1 }}>{breakdownPanelErrorMessage(error)}</Alert>}
      <Box sx={{ ...panelSx(theme), flex: '1 1 auto' }}>
        {isLoading ? <Skeleton variant="rounded" height="100%" /> : !hasData ? (
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}><Typography color="text.secondary">Tidak ada data root cause untuk filter ini</Typography></Box>
        ) : (
          <ReactApexChart
            type="bar"
            height="100%"
            series={series.map((s) => ({ name: s.name, data: (s.data || []).map((v) => chartValue(v) ?? 0) }))}
            options={{
              chart: { ...baseChart(theme), stacked: true },
              plotOptions: { bar: { columnWidth: '70%', borderRadius: 2 } },
              xaxis: { categories, labels: { style: { fontSize: '10px' } } },
              yaxis: { title: { text: 'Jumlah Unit' } },
              colors: ROOT_CAUSE_COLORS(theme),
              legend: { position: 'top' },
              dataLabels: { enabled: false },
              grid: { strokeDashArray: 4 }
            }}
          />
        )}
      </Box>
    </Stack>
  );
}

// ---------- Slide 7 — Equipment Readiness (AC-10, BARU; judul direvisi 16 Des 2026) ----------
// BE: GET .../dt-readiness → rows.categories (tanggal), rows.series
// [{name:'Running',data},{name:'Breakdown',data}], rows.unknown (terpisah,
// TIDAK masuk pembilang/penyebut), rows.readiness_pct.
export function DtReadinessSlide({ startDate, stopDate }) {
  const theme = useTheme();
  const [jenisAlat, setJenisAlat] = useState(JENIS_ALAT_DEFAULT);
  const { tiretype, equipmentType } = resolveJenisAlatParams(jenisAlat);
  const query = useBreakdownDtReadiness({ startDate, stopDate, tiretype, equipmentType });
  const { data, error, isLoading } = query;
  const rows = error ? null : data?.rows;
  const categories = rows?.categories || [];
  const hasData = categories.length > 0;
  const series = useMemo(() => {
    if (!hasData) return [];
    const byName = Object.fromEntries((rows.series || []).map((s) => [s.name, s.data || []]));
    return [
      { name: 'Running', type: 'column', data: (byName.Running || []).map((v) => chartValue(v) ?? 0) },
      { name: 'Breakdown', type: 'column', data: (byName.Breakdown || []).map((v) => chartValue(v) ?? 0) },
      { name: 'Unknown', type: 'column', data: (rows.unknown || []).map((v) => chartValue(v) ?? 0) },
      { name: 'Readiness %', type: 'line', data: (rows.readiness_pct || []).map((v) => chartValue(v)) }
    ];
  }, [rows, hasData]);
  return (
    <Stack sx={{ height: '100%', minHeight: 0 }}>
      <Stack direction="row" spacing={1} alignItems="center" sx={{ flexShrink: 0, mb: 0.5 }}>
        <TextField select size="small" label="Jenis Alat" value={jenisAlat} onChange={(e) => setJenisAlat(e.target.value)} sx={{ minWidth: 170 }}>
          {JENIS_ALAT_OPTIONS.map((opt) => <MenuItem key={opt.value || 'semua'} value={opt.value}>{opt.label}</MenuItem>)}
        </TextField>
        <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>Periode {startDate} — {stopDate}</Typography>
        <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>Readiness% = Running / (Running + Breakdown) · Unknown terpisah, tidak masuk pembilang/penyebut</Typography>
      </Stack>
      {error && <Alert severity="error" sx={{ mb: 1 }}>{breakdownPanelErrorMessage(error)}</Alert>}
      <Box sx={{ ...panelSx(theme), flex: '1 1 auto' }}>
        {isLoading ? <Skeleton variant="rounded" height="100%" /> : !hasData ? (
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}><Typography color="text.secondary">Tidak ada data readiness untuk filter ini</Typography></Box>
        ) : (
          <ReactApexChart
            type="line"
            height="100%"
            series={series}
            options={{
              chart: { ...baseChart(theme), stacked: true },
              plotOptions: { bar: { columnWidth: '70%', borderRadius: 2 } },
              stroke: { width: [0, 0, 0, 3], curve: 'smooth' },
              xaxis: { categories, labels: { style: { fontSize: '10px' } } },
              yaxis: [
                { title: { text: 'Jumlah Unit' }, seriesName: ['Running', 'Breakdown', 'Unknown'] },
                { opposite: true, title: { text: 'Readiness %' }, min: 0, max: 100, seriesName: 'Readiness %' }
              ],
              colors: [theme.palette.success.main, theme.palette.warning.main, theme.palette.grey[500], theme.palette.error.main],
              legend: { position: 'top' },
              dataLabels: { enabled: false },
              grid: { strokeDashArray: 4 }
            }}
          />
        )}
      </Box>
    </Stack>
  );
}

// ---------- Slide 4 & 5 — reuse BubbleChartDummy as-is (AC-07/AC-08) ----------
// Slide 4: logika data TIDAK berubah, mode="trend" sudah type="area" (3 garis
// DT/HE/LV) — tidak perlu perubahan chart, hanya reposisi urutan slide.
export function MonthlyTrendSlide({ trendMonthlyData, trendMonthlyLoading }) {
  return <BubbleChartDummy trendMonthlyData={trendMonthlyData} trendMonthlyLoading={trendMonthlyLoading} repairTimeData={null} repairTimeLoading={false} fullHeight fullWidth mode="trend" />;
}
// Slide 5: tidak berubah logika/tipe chart, hanya reposisi slide.
export function RepairTimeSlide({ repairTimeData, repairTimeLoading }) {
  return <BubbleChartDummy trendMonthlyData={null} trendMonthlyLoading={false} repairTimeData={repairTimeData} repairTimeLoading={repairTimeLoading} fullHeight fullWidth mode="repair" />;
}
