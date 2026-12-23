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
import { KpiCard, Panel } from '../../production-monitoring/components/Slides';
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
export function DailyKpiOnlyPage({ data, kind, ui }) {
  if (!data) return <EmptyState />;
  const isOre = kind === 'ore';
  const h = data.hourly[kind];
  const target = data.constants.target;
  const barTone = isOre ? 'warning' : 'primary';
  const ach = h.achievementPct;
  const achTone = ach >= 100 ? 'success' : ach >= 70 ? 'warning' : 'error';

  return (
    <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 2, minHeight: 0 }}>
      <Typography sx={{ fontSize: 13, fontWeight: 900, textAlign: 'center', letterSpacing: 0.6 }}>
        DAILY — {isOre ? 'ORE' : 'OB'} HARI INI
      </Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5 }}>
        <KpiCard label="Aktual hari ini" value={fmtNum(h.actual)} unit="MT" tone={barTone} ui={ui} />
        <KpiCard
          label="Target s/d jam ini"
          value={fmtNum(h.targetToNow)}
          unit="MT"
          note={`${data.hourly.elapsed} jam × ${fmtNum(target)}`}
          tone="error"
          ui={ui}
        />
        <KpiCard label="Pencapaian" value={`${fmtNum(ach)}%`} note="dari target s/d jam ini" noteTone={achTone} tone={achTone} ui={ui} />
        <KpiCard
          label="Jam tertinggi"
          value={h.peak ? fmtNum(h.peak.tonnage) : '-'}
          unit={h.peak ? `MT · ${h.peak.label}:00` : ''}
          tone="info"
          ui={ui}
        />
      </Box>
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
