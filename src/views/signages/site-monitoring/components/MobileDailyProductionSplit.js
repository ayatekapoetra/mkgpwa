'use client';

// SITEMON-001 FIX R30 (Mobile): split DailyProductionCard (KPI 4 kotak + chart gabung jadi 1
// komponen di TV/Desktop) jadi 2 halaman mobile terpisah — Page 2 = KPI daily SAJA, Page 3 =
// chart hourly SAJA — sesuai instruksi owner ("setiap halaman menampilkan 1 konten saat
// discroll"). TIDAK memodifikasi DailyProductionCard.js / Slides.js (dipakai TV & Desktop, NOL
// PERUBAHAN): fungsi murni (normalizeSummary, SLIDE_INTERVAL_SECONDS, fmtNum) & komponen
// reusable (KpiCard, Panel) tetap di-IMPORT/REUSE apa adanya dari file aslinya; yang
// DIDUPLIKASI hanya (a) hook fetch+toggle kind (persis logic di DailyProductionCard.js) dan
// (b) susunan JSX HourlySlide yang di SITE-MONITORING MOBILE SAJA perlu dipecah jadi 2 blok
// terpisah (KpiCard grid vs Panel+ComboChart) alih-alih 1 blok gabungan — pola duplikasi yang
// sama seperti groupFleetBoardByCategory.js (R28).

import { useEffect, useMemo, useRef, useState } from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';

import { useGetSiteMonitoringProductionSummary } from 'api/site-monitoring';
import { SLIDE_INTERVAL_SECONDS, normalizeSummary, fmtNum } from '../../production-monitoring/prodmonTransform';
import { Panel } from '../../production-monitoring/components/Slides';
import { getNeonCardSx, getNeonCardVisual, isZeroValue } from '../../production-monitoring/neonStyle';
import ComboChart from '../../production-monitoring/components/ComboChart';

// Duplikat PERSIS dari DailyProductionCard.js (params + fetch + normalize + auto-toggle kind
// ore<->ob tiap SLIDE_INTERVAL_SECONDS, AC-03) supaya Page2/Page3 mobile berbagi 1 fetch saja
// (dipanggil sekali di MobileSiteMonitoringView, bukan 2x per halaman).
export function useMobileDailyProduction(filters) {
  const params = useMemo(
    () => ({ date_ops: filters.date_ops, area: filters.area || 'all', penyewa_id: filters.penyewa_id || 'all' }),
    [filters]
  );
  const summary = useGetSiteMonitoringProductionSummary(params, Boolean(filters.date_ops));
  const data = useMemo(() => normalizeSummary(summary.raw), [summary.raw]);
  const [kind, setKind] = useState('ore');

  useEffect(() => {
    const timer = window.setInterval(() => setKind((prev) => (prev === 'ore' ? 'ob' : 'ore')), SLIDE_INTERVAL_SECONDS * 1000);
    return () => window.clearInterval(timer);
  }, []);

  return { data, kind, loading: summary.loading, error: summary.error };
}

// Duplikat formula warna chart dari Slides.js (`chartColors` tidak diexport di sana, private).
function chartColors(ui) {
  return {
    grid: alpha(ui.tones.divider, 0.7),
    muted: ui.muted,
    strong: ui.strong,
    onBar: ui.onBar,
    surface: ui.surface,
    highlight: alpha(ui.tones.primary, 0.1)
  };
}

function EmptyState({ error }) {
  return (
    <Box sx={{ flex: 1, display: 'grid', placeItems: 'center' }}>
      <Typography color="text.secondary" sx={{ fontSize: 12 }}>
        {error ? 'Gagal memuat data production.' : 'Memuat data production...'}
      </Typography>
    </Box>
  );
}

// Page 2 — KPI Daily SAJA (Aktual hari ini, Target s/d jam ini, Pencapaian, Jam tertinggi),
// TANPA chart (instruksi owner).
//
// SITEMON-001 FIX R32 (23 Des 2026, instruksi owner persis: "Page 2 supaya tidak terlalu
// banyak ruang kosong keempat kotak info tersebut kamu susun saja dari atas ke bawah supaya
// tampak full page"): grid 2x2 (R30) diganti TUMPUKAN VERTIKAL 1 kolom x 4 baris, urutan KPI
// TETAP SAMA (Aktual -> Target -> Pencapaian -> Jam tertinggi).
//
// `KpiCard` (Slides.js, dipakai bersama TV/Desktop) SENGAJA TIDAK dipakai lagi di sini —
// ukurannya pakai satuan `vw` (relatif LEBAR viewport FISIK, bukan tinggi container), jadi
// walau Box dibuat flex:1 utk mengisi tinggi, konten internal KpiCard TETAP sekecil semula
// (vw tidak berubah krn lebar device sama), hasilnya cuma gap antar-kartu yang membesar —
// TERBUKTI saat diverifikasi visual (screenshot): 4 kartu tetap kecil & tipis dgn jarak
// kosong besar di celah2, BUKAN "mengisi penuh layar" seperti diminta owner. Solusi: kartu
// BigKpiCard lokal baru (HANYA dipakai Page 2 mobile) yang reuse style helper visual murni
// `getNeonCardSx`/`getNeonCardVisual`/`isZeroValue` (neonStyle.js, SUDAH jadi pola reuse lintas
// komponen kartu independen — lihat driver-productivity/Slide.js & OperatorSlide.js yang juga
// bikin kartu sendiri2 pakai helper yang sama), TAPI dengan `flex:1` (bukan vw) supaya kartu
// SUNGGUH bertambah tinggi mengisi sisa ruang vertikal merata, dan font/padding dalam satuan
// px tetap (bukan vw) proporsional thd lebar virtual 390px mobile — konsisten dgn pola ukuran
// Typography di MobileEquipmentDonutCard.js (komponen mobile split lain, SAMA sekali tidak
// menyentuh Slides.js/KpiCard/neonStyle.js itu sendiri, jadi TV/Desktop & signage lain NOL
// dampak). Judul dinaikkan sedikit (13px->16px) sesuai judgment desain krn kartu kini
// full-width & lebih besar drpd grid 2x2 sebelumnya.
function BigKpiCard({ label, value, unit, note, tone, ui, noteTone }) {
  const accent = ui.tones[tone] || ui.tones.info;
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
        <Typography sx={{ color: v.valueColor, textShadow: v.valueShadow, fontSize: 34, fontWeight: 900, lineHeight: 1.1, fontVariantNumeric: 'tabular-nums' }}>
          {value}
        </Typography>
        {unit && <Typography sx={{ color: 'text.secondary', fontSize: 14, fontWeight: 700 }}>{unit}</Typography>}
      </Stack>
      {note && (
        <Typography sx={{ color: noteTone ? ui.tones[noteTone] : 'text.secondary', fontSize: 12, fontWeight: 700, lineHeight: 1.3 }}>{note}</Typography>
      )}
    </Box>
  );
}

export function DailyKpiOnlyPage({ data, kind, ui }) {
  if (!data) return <EmptyState />;
  const isOre = kind === 'ore';
  const h = data.hourly[kind];
  const target = data.constants.target;
  const barTone = isOre ? 'warning' : 'primary';
  const ach = h.achievementPct;
  const achTone = ach >= 100 ? 'success' : ach >= 70 ? 'warning' : 'error';

  return (
    <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 1.25, minHeight: 0, py: 1 }}>
      <Typography sx={{ fontSize: 16, fontWeight: 900, textAlign: 'center', letterSpacing: 0.6, flexShrink: 0 }}>
        DAILY — {isOre ? 'ORE' : 'OB'} HARI INI
      </Typography>
      <BigKpiCard label="Aktual hari ini" value={fmtNum(h.actual)} unit="MT" tone={barTone} ui={ui} />
      <BigKpiCard
        label="Target s/d jam ini"
        value={fmtNum(h.targetToNow)}
        unit="MT"
        note={`${data.hourly.elapsed} jam × ${fmtNum(target)}`}
        tone="error"
        ui={ui}
      />
      <BigKpiCard label="Pencapaian" value={`${fmtNum(ach)}%`} note="dari target s/d jam ini" noteTone={achTone} tone={achTone} ui={ui} />
      <BigKpiCard
        label="Jam tertinggi"
        value={h.peak ? fmtNum(h.peak.tonnage) : '-'}
        unit={h.peak ? `MT · ${h.peak.label}:00` : ''}
        tone="info"
        ui={ui}
      />
    </Box>
  );
}

// Page 3 — Chart hourly bar/line combo SAJA (owner: "page 3 adalah chart area"). Height viewBox
// ADAPTIF mengikuti aspect ratio container asli (ResizeObserver) — pola SAMA PERSIS dgn
// HourlySlide compactKpi (Slides.js:299-320, diduplikasi di sini) supaya chart (viewBox desain
// lebar 1000) TIDAK ter-letterbox di container mobile yang jauh lebih tinggi drpd lebar (390px
// virtual) — tanpa adaptasi ini "preserveAspectRatio=meet" menyisakan banyak ruang kosong
// atas-bawah krn aspect ratio viewBox tetap (lebar:tinggi) jauh lebih landscape dari container.
export function DailyChartOnlyPage({ data, kind, ui }) {
  const chartBoxRef = useRef(null);
  const [chartHeight, setChartHeight] = useState(640);
  const hasData = Boolean(data);
  useEffect(() => {
    const el = chartBoxRef.current;
    if (!el) return undefined;
    const measure = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (w > 0 && h > 0) setChartHeight(Math.max(220, Math.round((h / w) * 1000)));
    };
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (ro) ro.observe(el);
    window.addEventListener('resize', measure);
    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener('resize', measure);
    };
    // FIX: depend on Boolean(data), bukan [] — ref chartBoxRef baru TERPASANG setelah data!=null
    // (sebelum itu return EmptyState, Panel/chartBox belum ter-mount), jadi effect HARUS re-run
    // saat data berubah dari null->ada supaya ResizeObserver benar2 ter-observe ke elemen nyata.
  }, [hasData]);

  if (!data) return <EmptyState />;
  const isOre = kind === 'ore';
  const h = data.hourly[kind];
  const target = data.constants.target;
  const colors = chartColors(ui);
  const barTone = isOre ? 'warning' : 'primary';
  const barColor = ui.tones[barTone];
  const cats = h.slots.map((s) => ({
    label: s.label,
    highlight: s.current,
    stacks: [{ value: s.tonnage, color: barColor }]
  }));
  const lines = [
    { name: 'Target/jam', axis: 'left', color: ui.tones.error, dash: '10 7', width: 2.5, values: h.slots.map(() => target) },
    { name: 'Target kumulatif', axis: 'right', color: ui.tones.warning, dash: '8 6', width: 2.5, values: h.slots.map((s) => s.target_cumulative) },
    { name: 'Aktual kumulatif', axis: 'right', color: ui.tones.success, width: 3.5, dots: true, values: h.slots.map((s) => s.cumulative) }
  ];
  const label = isOre ? 'ore' : 'OB';

  return (
    <Panel title={`${isOre ? 'Ore' : 'OB'} per Jam & Akumulasi`} tone={barTone} ui={ui} sx={{ flex: 1, minHeight: 0 }}>
      <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
        <Box ref={chartBoxRef} sx={{ flex: 1, minHeight: 0 }}>
          <ComboChart
            categories={cats}
            lines={lines}
            rightAxis
            height={chartHeight}
            colors={colors}
            barRatio={0.72}
            fontScale={1.1}
            unit="MT/jam"
            groups={[
              { from: 0, to: 11, label: 'SHIFT 1 · 07:00–18:00', color: ui.tones.warning },
              { from: 12, to: 23, label: 'SHIFT 2 · 19:00–06:00', color: ui.tones.primary }
            ]}
          />
        </Box>
        <Stack direction="row" justifyContent="center" sx={{ flexShrink: 0, mt: 0.5 }}>
          <Typography sx={{ fontSize: 9, color: 'text.secondary', textAlign: 'center' }}>
            Aktual {label}
            {isOre ? ' (Sap+Lim)' : ''} vs target {fmtNum(target)} MT/jam
          </Typography>
        </Stack>
      </Box>
    </Panel>
  );
}
