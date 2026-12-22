'use client';

import { useEffect, useRef, useState } from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { alpha } from '@mui/material/styles';

import ComboChart from './ComboChart';
import { getNeonCardSx, getNeonCardVisual, isZeroValue } from '../neonStyle';
import {
  MATERIAL_KEYS,
  MATERIAL_LABELS,
  MATERIAL_TONES,
  describeDeviation,
  fmtNum,
  shiftTicks
} from '../prodmonTransform';

// PRODMON-001: kelima slide. Ukuran font memakai vw agar proporsional di 1920x1080 (pola ODMON/FLEETMON).
// `fit` = true di mode slideshow (isi tinggi penuh), false di mode daftar (tinggi chart tetap).

export function Panel({ title, tone, right, children, ui, sx }) {
  const accent = ui.tones[tone] || ui.tones.info;
  return (
    <Box
      sx={{
        minWidth: 0,
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        p: '0.9vw',
        border: '1px solid',
        borderColor: ui.tones.divider,
        borderRadius: '0.8vw',
        bgcolor: ui.surface,
        boxShadow: `inset 0 1px 0 ${alpha(accent, 0.14)}`,
        ...sx
      }}
    >
      {(title || right) && (
        <Stack direction="row" alignItems="center" justifyContent="space-between" spacing="0.8vw" sx={{ mb: '0.5vw', flexShrink: 0 }}>
          <Stack direction="row" spacing="0.5vw" alignItems="center" sx={{ minWidth: 0 }}>
            <Box sx={{ width: '0.45vw', height: '0.45vw', borderRadius: '50%', bgcolor: accent, boxShadow: `0 0 7px ${alpha(accent, 0.7)}`, flexShrink: 0 }} />
            <Typography sx={{ fontSize: '1vw', fontWeight: 900, letterSpacing: 0.6, lineHeight: 1.25 }}>{title}</Typography>
          </Stack>
          {right}
        </Stack>
      )}
      <Box sx={{ flex: 1, minHeight: 0 }}>{children}</Box>
    </Box>
  );
}

// `compact` (opsional, default false — TIDAK mengubah perilaku lama di production-monitoring):
// dipakai site-monitoring (SITEMON-001 R5) untuk kartu Daily agar tinggi 4 kotak KPI berkurang
// signifikan sehingga area chart combo (Ore/OB per Jam & Akumulasi) bisa memenuhi sisa tinggi.
export function KpiCard({ label, value, unit, note, tone, ui, noteTone, compact }) {
  const accent = ui.tones[tone] || ui.tones.info;
  const v = getNeonCardVisual(accent, ui.dark, isZeroValue(value));
  return (
    <Box
      sx={{
        minWidth: 0,
        px: compact ? '0.7vw' : '1vw',
        py: compact ? '0.35vw' : '0.7vw',
        borderRadius: '0.7vw',
        ...getNeonCardSx(accent, ui.dark, isZeroValue(value)),
        '& > *': { position: 'relative', zIndex: 1 }
      }}
    >
      <Typography sx={{ color: accent, fontSize: compact ? '0.62vw' : '0.78vw', fontWeight: 900, letterSpacing: 1, textTransform: 'uppercase', lineHeight: 1.25, textShadow: v.labelShadow }}>{label}</Typography>
      <Stack direction="row" alignItems="baseline" spacing="0.5vw" flexWrap="wrap" useFlexGap>
        <Typography sx={{ color: v.valueColor, textShadow: v.valueShadow, fontSize: compact ? '1.5vw' : '2.3vw', fontWeight: 900, lineHeight: 1.1, fontVariantNumeric: 'tabular-nums' }}>{value}</Typography>
        {unit && <Typography sx={{ color: 'text.secondary', fontSize: compact ? '0.68vw' : '0.9vw', fontWeight: 700 }}>{unit}</Typography>}
      </Stack>
      {note && (
        <Typography sx={{ color: noteTone ? ui.tones[noteTone] : 'text.secondary', fontSize: compact ? '0.64vw' : '0.82vw', fontWeight: 700, lineHeight: 1.3 }}>{note}</Typography>
      )}
    </Box>
  );
}

function Legend({ items, ui, fontSizeVw = '0.82vw' }) {
  return (
    <Stack direction="row" spacing="1.2vw" flexWrap="wrap" useFlexGap alignItems="center" sx={{ minWidth: 0 }}>
      {items.map((it) => (
        <Stack key={it.label} direction="row" spacing="0.4vw" alignItems="center">
          {it.line ? (
            <Box sx={{ width: '1.5vw', height: 0, borderTop: `${it.dash ? '3px dashed' : '3px solid'} ${it.color}` }} />
          ) : (
            <Box sx={{ width: '0.8vw', height: '0.8vw', borderRadius: '0.15vw', bgcolor: it.color }} />
          )}
          <Typography sx={{ color: 'text.secondary', fontSize: fontSizeVw, fontWeight: 700 }}>{it.label}</Typography>
        </Stack>
      ))}
    </Stack>
  );
}

const Foot = ({ children, fontSizeVw = '0.78vw' }) => (
  <Typography sx={{ color: 'text.secondary', fontSize: fontSizeVw, fontWeight: 600, mt: '0.3vw', lineHeight: 1.35 }}>{children}</Typography>
);

const chartH = (fit, fixed) => (fit ? '100%' : `${fixed}vw`);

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

const matColor = (ui, key) => ui.tones[MATERIAL_TONES[key]];

/* ---------------- Slide 1 ---------------- */
export function Slide1({ data, ui, fit }) {
  const { materials, pits, total, ore } = data.daily;
  const colors = chartColors(ui);
  const matCats = materials.map((m) => ({ label: m.label.replace(' (OB)', '').toUpperCase(), stacks: [{ value: m.tonnage, color: matColor(ui, m.key) }] }));
  const pitCats = pits.map((p) => ({ label: p.name, stacks: MATERIAL_KEYS.map((k) => ({ value: p[k], color: matColor(ui, k) })) }));
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.2fr)', gap: '0.8vw', flex: 1, minHeight: 0 }}>
      <Panel title="Daily Production per Material" tone="primary" ui={ui}>
        <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '0.6vw', mb: '0.6vw', flexShrink: 0 }}>
            {materials.map((m) => (
              <KpiCard key={m.key} label={m.label} value={fmtNum(m.tonnage)} unit="MT" note={`${fmtNum(m.ritase)} ritase`} tone={MATERIAL_TONES[m.key]} ui={ui} />
            ))}
          </Box>
          <Box sx={{ flex: 1, minHeight: fit ? 0 : '22vw' }}>
            <ComboChart categories={matCats} height={420} colors={colors} barRatio={0.5} showSegmentLabels={false} />
          </Box>
          <Foot>Total produksi: {fmtNum(total)} MT · Ore (Sap+Lim): {fmtNum(ore)} MT</Foot>
        </Box>
      </Panel>
      <Panel
        title="Daily Production per Pit (stack per material)"
        tone="info"
        ui={ui}
        right={<Legend ui={ui} items={MATERIAL_KEYS.map((k) => ({ label: MATERIAL_LABELS[k], color: matColor(ui, k) }))} />}
      >
        <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
          <Box sx={{ flex: 1, minHeight: fit ? 0 : '26vw' }}>
            {pitCats.length ? (
              <ComboChart categories={pitCats} height={520} colors={colors} barRatio={0.5} />
            ) : (
              <Typography color="text.secondary" sx={{ fontSize: '1.2vw', textAlign: 'center', py: '4vw' }}>Belum ada ritase tercatat.</Typography>
            )}
          </Box>
          <Foot>Hanya pit dengan ritase tercatat · Saprolit Basah &amp; Limonit Basah digabung ke Saprolite/Limonite</Foot>
        </Box>
      </Panel>
    </Box>
  );
}

/* ---------------- Slide 2 ---------------- */
export function Slide2({ data, ui, fit }) {
  const { mtd } = data;
  const colors = chartColors(ui);
  const planWeekly = data.constants.planWeekly;
  const cats = mtd.weeks.map((w) => ({
    label: w.label,
    sub: w.range,
    highlight: w.current,
    stacks: [{ value: w.SAPROLITE, color: matColor(ui, 'SAPROLITE') }, { value: w.LIMONITE, color: matColor(ui, 'LIMONITE') }]
  }));
  const lines = [
    { name: 'Plan', axis: 'left', color: ui.tones.error, dash: '10 7', width: 3, values: mtd.weeks.map((w) => w.plan) },
    { name: 'Kumulatif', axis: 'right', color: ui.tones.success, width: 3.5, dots: true, values: mtd.weeks.map((w) => w.cumulative) }
  ];
  const maxPit = Math.max(1, ...mtd.pits.map((p) => p.ore));
  const shiftTotal = mtd.ds + mtd.ns;
  const pctOf = (v) => (shiftTotal > 0 ? `${((v / shiftTotal) * 100).toFixed(1).replace('.', ',')}% dari total` : '-');
  const achTone = mtd.achievementPct >= 100 ? 'success' : mtd.achievementPct >= 50 ? 'warning' : 'error';
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: '0.7vw', flex: 1, minHeight: 0 }}>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '0.7vw', flexShrink: 0 }}>
        <KpiCard label="MTD Saprolite" value={fmtNum(mtd.sap)} unit="MT" tone="warning" ui={ui} />
        <KpiCard label="MTD Limonite" value={fmtNum(mtd.lim)} unit="MT" tone="info" ui={ui} />
        <KpiCard label="MTD Ore Total" value={fmtNum(mtd.ore)} unit="MT" tone="success" ui={ui} />
        <KpiCard
          label={`Plan MTD (${mtd.weeks.length} minggu)`}
          value={fmtNum(mtd.planMtd)}
          unit="MT"
          note={`Pencapaian ${fmtNum(mtd.achievementPct)}%`}
          noteTone={achTone}
          tone="primary"
          ui={ui}
        />
      </Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr)', gap: '0.8vw', flex: 1, minHeight: 0 }}>
        <Panel
          title="Ore per Minggu: Saprolite + Limonite vs Plan"
          tone="success"
          ui={ui}
          right={
            <Legend
              ui={ui}
              items={[
                { label: 'Saprolite', color: matColor(ui, 'SAPROLITE') },
                { label: 'Limonite', color: matColor(ui, 'LIMONITE') },
                { label: `Plan ${fmtNum(planWeekly)} MT/minggu`, color: ui.tones.error, line: true, dash: true },
                { label: 'Kumulatif ore (sumbu kanan)', color: ui.tones.success, line: true }
              ]}
            />
          }
        >
          <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
            <Box sx={{ flex: 1, minHeight: fit ? 0 : '24vw' }}>
              <ComboChart categories={cats} lines={lines} rightAxis height={470} colors={colors} barRatio={0.5} />
            </Box>
            <Box sx={{ display: 'grid', gridTemplateColumns: `repeat(${Math.max(1, mtd.weeks.length)}, minmax(0, 1fr))`, flexShrink: 0, pl: '7.8%', pr: '8.4%', mt: '0.2vw' }}>
              {mtd.weeks.map((w) => {
                const pct = planWeekly > 0 ? Math.round((w.ORE / planWeekly) * 100) : 0;
                return (
                  <Box key={w.key} sx={{ textAlign: 'center', minWidth: 0 }}>
                    <Typography sx={{ color: ui.tones.error, fontSize: '0.8vw', fontWeight: 800, lineHeight: 1.3 }}>{pct}% plan</Typography>
                    <Typography sx={{ color: 'text.secondary', fontSize: '0.72vw', fontWeight: 600, lineHeight: 1.3 }}>
                      S {fmtNum(w.SAPROLITE)} · L {fmtNum(w.LIMONITE)}
                    </Typography>
                  </Box>
                );
              })}
            </Box>
            <Foot>*minggu berjalan · plan ore {fmtNum(planWeekly)} MT/minggu · plan dan aktual tidak ditumpuk</Foot>
          </Box>
        </Panel>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: '0.8vw', minHeight: 0 }}>
          <Panel title="Ore MTD per Pit" tone="success" ui={ui} sx={{ flex: 1 }}>
            <Stack spacing="0.7vw" sx={{ height: '100%', overflow: 'hidden' }}>
              {mtd.pits.length === 0 && <Typography color="text.secondary" sx={{ fontSize: '1vw' }}>Belum ada ore.</Typography>}
              {mtd.pits.slice(0, 8).map((p) => (
                <Box key={p.key}>
                  <Stack direction="row" justifyContent="space-between" spacing="0.6vw">
                    <Typography sx={{ fontSize: '0.9vw', fontWeight: 800, lineHeight: 1.3 }}>{p.name}</Typography>
                    <Typography sx={{ fontSize: '0.95vw', fontWeight: 900, fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}>{fmtNum(p.ore)} MT</Typography>
                  </Stack>
                  <Box sx={{ height: '0.6vw', borderRadius: '0.3vw', bgcolor: alpha(ui.tones.divider, 0.5), overflow: 'hidden' }}>
                    <Box sx={{ width: `${Math.max(1, (p.ore / maxPit) * 100)}%`, height: '100%', bgcolor: ui.tones.success }} />
                  </Box>
                </Box>
              ))}
            </Stack>
          </Panel>
          <Panel title="Ore Hari Ini: Day Shift vs Night Shift" tone="warning" ui={ui} sx={{ flexShrink: 0 }}>
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '0.6vw' }}>
              <KpiCard label="Day Shift (07–18)" value={fmtNum(mtd.ds)} note={pctOf(mtd.ds)} tone="warning" ui={ui} />
              <KpiCard label="Night Shift (19–06)" value={fmtNum(mtd.ns)} note={pctOf(mtd.ns)} tone="primary" ui={ui} />
            </Box>
            <Box sx={{ mt: '0.6vw' }}>
              <KpiCard label="Total ore hari ini" value={fmtNum(shiftTotal)} unit="MT" tone="success" ui={ui} />
            </Box>
          </Panel>
        </Box>
      </Box>
    </Box>
  );
}

/* ---------------- Slide 3 & 4 ---------------- */
// `compactKpi` (opsional, default false — TIDAK mengubah perilaku lama di production-monitoring):
// SITEMON-001 R5, dipakai HANYA oleh site-monitoring/DailyProductionCard supaya tinggi row KPI
// berkurang signifikan dan chart combo bisa memenuhi sisa tinggi kartu.
// SITEMON-001 FIX R7 (FIX 3): ComboChart viewBox desain 1000x440 (aspect ≈2.27:1) di-render dgn
// preserveAspectRatio="xMidYMid meet". Saat compactKpi=true (site-monitoring), kartu Daily jauh lebih
// pendek relatif ke lebarnya drpd slide production-monitoring penuh layar -> aspect ratio container
// JAUH lebih lebar dari 2.27:1 -> SVG "meet" nge-letterbox (sisa kosong kiri-kanan) & plot area jadi
// kecil relatif thd padding+font (unit viewBox tetap). Fix: ukur aspect ratio container ASLI via
// ResizeObserver, kirim `height` viewBox yang proporsional (bukan 440 tetap) KHUSUS saat compactKpi
// true, supaya SVG mengisi penuh tanpa letterbox — production-monitoring/mining-dashboard (compactKpi
// selalu false/undefined di sana) TIDAK terdampak (height tetap 440 seperti semula).
export function HourlySlide({ data, ui, fit, kind, compactKpi }) {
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
  const ach = h.achievementPct;
  const achTone = ach >= 100 ? 'success' : ach >= 70 ? 'warning' : 'error';
  const label = isOre ? 'ore' : 'OB';

  // Adaptif viewBox height: default 440 (sama persis perilaku lama) selama belum terukur / bukan
  // compactKpi. Hanya aktif saat compactKpi=true (eksklusif site-monitoring).
  const chartBoxRef = useRef(null);
  const [chartHeight, setChartHeight] = useState(440);
  useEffect(() => {
    if (!compactKpi) return undefined;
    const el = chartBoxRef.current;
    if (!el) return undefined;
    const measure = () => {
      const w = el.clientWidth;
      const ht = el.clientHeight;
      if (w > 0 && ht > 0) setChartHeight(Math.max(220, Math.round((ht / w) * 1000)));
    };
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (ro) ro.observe(el);
    window.addEventListener('resize', measure);
    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [compactKpi]);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: compactKpi ? '0.4vw' : '0.7vw', flex: 1, minHeight: 0 }}>
      {compactKpi && (
        <Stack direction="row" spacing="0.5vw" alignItems="center" sx={{ minWidth: 0, flexShrink: 0 }}>
          <Box sx={{ width: '0.45vw', height: '0.45vw', borderRadius: '50%', bgcolor: barColor, boxShadow: `0 0 7px ${alpha(barColor, 0.7)}`, flexShrink: 0 }} />
          <Typography sx={{ fontSize: '1vw', fontWeight: 900, letterSpacing: 0.6, lineHeight: 1.25 }}>Daily — TMM Per Jam & Akumulasi</Typography>
        </Stack>
      )}
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: compactKpi ? '0.4vw' : '0.7vw', flexShrink: 0 }}>
        <KpiCard label="Aktual hari ini" value={fmtNum(h.actual)} unit="MT" tone={barTone} ui={ui} compact={compactKpi} />
        <KpiCard label="Target s/d jam ini" value={fmtNum(h.targetToNow)} unit="MT" note={`${data.hourly.elapsed} jam × ${fmtNum(target)}`} tone="error" ui={ui} compact={compactKpi} />
        <KpiCard label="Pencapaian" value={`${fmtNum(ach)}%`} note="dari target s/d jam ini" noteTone={achTone} tone={achTone} ui={ui} compact={compactKpi} />
        <KpiCard label="Jam tertinggi" value={h.peak ? fmtNum(h.peak.tonnage) : '-'} unit={h.peak ? `MT · ${h.peak.label}:00` : ''} tone="info" ui={ui} compact={compactKpi} />
      </Box>
      <Panel
        title={compactKpi ? '' : `${isOre ? 'Ore' : 'OB'} per Jam & Akumulasi Harian: Aktual vs Target`}
        tone={barTone}
        ui={ui}
        sx={{ flex: 1 }}
        right={
          compactKpi
            ? undefined
            : (
              <Legend
                ui={ui}
                items={[
                  { label: `Aktual ${label}${isOre ? ' (Sap+Lim)' : ''}`, color: barColor },
                  { label: `Target ${fmtNum(target)} MT/jam`, color: ui.tones.error, line: true, dash: true },
                  { label: 'Aktual kumulatif (sumbu kanan)', color: ui.tones.success, line: true },
                  { label: 'Target kumulatif (sumbu kanan)', color: ui.tones.warning, line: true, dash: true }
                ]}
              />
            )
        }
      >
        <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
          {compactKpi && (
            <Legend
              ui={ui}
              fontSizeVw="0.535vw"
              items={[
                { label: `Aktual ${label}${isOre ? ' (Sap+Lim)' : ''}`, color: barColor },
                { label: `Target ${fmtNum(target)} MT/jam`, color: ui.tones.error, line: true, dash: true },
                { label: 'Aktual kumulatif (sumbu kanan)', color: ui.tones.success, line: true },
                { label: 'Target kumulatif (sumbu kanan)', color: ui.tones.warning, line: true, dash: true }
              ]}
            />
          )}
          <Box ref={chartBoxRef} sx={{ flex: 1, minHeight: fit ? 0 : '26vw' }}>
            <ComboChart
              categories={cats}
              lines={lines}
              rightAxis
              height={compactKpi ? chartHeight : 440}
              colors={colors}
              barRatio={0.72}
              fontScale={compactKpi ? 0.72 : 0.9}
              unit="MT/jam"
              groups={[
                { from: 0, to: 11, label: 'SHIFT 1 · 07:00–18:00', color: ui.tones.warning },
                { from: 12, to: 23, label: 'SHIFT 2 · 19:00–06:00', color: ui.tones.primary }
              ]}
            />
          </Box>
          <Foot fontSizeVw={compactKpi ? '0.535vw' : undefined}>
            {isOre ? 'Akumulasi semua pit yang aktif hauling (ada ritase tercatat)' : 'Akumulasi OB semua pit dengan ritase tercatat'} · jam = jam muat ritase · ritase 00:00–06:00 ikut tanggal shift
            {data.hourly.elapsed < 24 ? ` · sorotan = jam berjalan (${data.hourly.elapsed} dari 24 slot)` : ''}
          </Foot>
        </Box>
      </Panel>
    </Box>
  );
}

/* ---------------- Slide 5 ---------------- */
const LEVEL_LABEL = { success: '≤ 15 menit', warning: '16–30 menit', error: '> 30 menit' };

function LoadingPanel({ panel, ui }) {
  const isStart = panel.kind === 'start';
  const accent = ui.tones[panel.shiftId === 1 ? 'warning' : 'primary'];
  const planPos = isStart ? 0 : 1;
  const ticks = shiftTicks(panel.shiftId);
  return (
    <Panel title={`${panel.title.toUpperCase().replace(' ', ' LOADING · ')}`} tone={panel.shiftId === 1 ? 'warning' : 'primary'} ui={ui} sx={{ minHeight: 0 }}>
      <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
        <Box sx={{ display: 'grid', gridTemplateColumns: '9.5vw minmax(0, 1fr) 8.6vw', columnGap: '0.6vw', flex: 1, minHeight: 0 }}>
          <Box />
          <Box sx={{ position: 'relative', minHeight: 0 }}>
            <Box sx={{ position: 'absolute', inset: 0 }}>
              {ticks.map((t) => (
                <Box key={t.label + t.pos} sx={{ position: 'absolute', left: `${t.pos * 100}%`, top: '1.4vw', bottom: '1.5vw', borderLeft: `1px solid ${alpha(ui.tones.divider, 0.7)}` }} />
              ))}
              <Box sx={{ position: 'absolute', left: `${planPos * 100}%`, top: '1.4vw', bottom: '1.5vw', borderLeft: `2px dashed ${ui.tones.error}` }} />
              <Typography
                sx={{
                  position: 'absolute',
                  top: 0,
                  left: `${planPos * 100}%`,
                  transform: isStart ? 'none' : 'translateX(-100%)',
                  color: ui.tones.error,
                  fontSize: '0.8vw',
                  fontWeight: 800,
                  whiteSpace: 'nowrap',
                  lineHeight: 1.3
                }}
              >
                Plan {panel.planLabel}
              </Typography>
              {ticks.map((t, i) => (
                <Typography
                  key={`l${t.label}${t.pos}`}
                  sx={{
                    position: 'absolute',
                    bottom: 0,
                    left: `${t.pos * 100}%`,
                    transform: i === 0 ? 'none' : i === ticks.length - 1 ? 'translateX(-100%)' : 'translateX(-50%)',
                    color: 'text.secondary',
                    fontSize: '0.72vw',
                    fontWeight: 600,
                    lineHeight: 1.3
                  }}
                >
                  {t.label}
                </Typography>
              ))}
            </Box>
          </Box>
          <Box />
          {panel.rows.map((row) => {
            const color = row.empty ? null : ui.tones[row.level];
            const from = row.empty ? 0 : isStart ? 0 : row.pos;
            const to = row.empty ? 0 : isStart ? row.pos : 1;
            return (
              <Box key={row.key} sx={{ display: 'contents' }}>
                <Typography sx={{ alignSelf: 'center', fontSize: '0.88vw', fontWeight: 800, lineHeight: 1.25, py: '0.35vw', zIndex: 1 }}>{row.name}</Typography>
                <Box sx={{ position: 'relative', alignSelf: 'center', height: '1.5vw', zIndex: 1 }}>
                  {!row.empty && (
                    <>
                      <Box sx={{ position: 'absolute', top: '0.3vw', bottom: '0.3vw', left: `${from * 100}%`, width: `${Math.max(0.6, (to - from) * 100)}%`, bgcolor: color, borderRadius: '0.2vw' }} />
                      <Box
                        sx={{
                          position: 'absolute',
                          top: '50%',
                          left: `${(isStart ? to : from) * 100}%`,
                          width: '1vw',
                          height: '1vw',
                          transform: 'translate(-50%, -50%)',
                          borderRadius: '50%',
                          bgcolor: color,
                          border: `2px solid ${ui.surface}`,
                          boxShadow: `0 0 0 1px ${color}`
                        }}
                      />
                    </>
                  )}
                </Box>
                <Box sx={{ alignSelf: 'center', textAlign: 'right', zIndex: 1 }}>
                  {row.empty ? (
                    <Typography color="text.secondary" sx={{ fontSize: '0.8vw', fontWeight: 700 }}>tidak ada ritase</Typography>
                  ) : (
                    <>
                      <Typography sx={{ fontSize: '1.05vw', fontWeight: 900, lineHeight: 1.2, fontVariantNumeric: 'tabular-nums' }}>{row.time}</Typography>
                      <Typography sx={{ color, fontSize: '0.74vw', fontWeight: 800, lineHeight: 1.25 }}>{describeDeviation(panel.kind, row.minutes)}</Typography>
                    </>
                  )}
                </Box>
              </Box>
            );
          })}
        </Box>
        {panel.rows.length === 0 && <Typography color="text.secondary" sx={{ fontSize: '0.95vw', textAlign: 'center', py: '1vw' }}>Belum ada ritase.</Typography>}
        <Box sx={{ height: '0.2vw', bgcolor: alpha(accent, 0.0), flexShrink: 0 }} />
      </Box>
    </Panel>
  );
}

export function Slide5({ data, ui }) {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: '0.6vw', flex: 1, minHeight: 0 }}>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gridAutoRows: 'minmax(0, 1fr)', gap: '0.8vw', flex: 1, minHeight: 0 }}>
        {data.loading.map((panel) => (
          <LoadingPanel key={`${panel.shiftId}-${panel.kind}`} panel={panel} ui={ui} />
        ))}
      </Box>
      <Stack direction="row" spacing="1.4vw" flexWrap="wrap" useFlexGap alignItems="center" sx={{ flexShrink: 0 }}>
        {['success', 'warning', 'error'].map((l) => (
          <Stack key={l} direction="row" spacing="0.4vw" alignItems="center">
            <Box sx={{ width: '0.8vw', height: '0.8vw', borderRadius: '0.15vw', bgcolor: ui.tones[l] }} />
            <Typography sx={{ color: 'text.secondary', fontSize: '0.82vw', fontWeight: 700 }}>{LEVEL_LABEL[l]}</Typography>
          </Stack>
        ))}
        <Stack direction="row" spacing="0.4vw" alignItems="center">
          <Box sx={{ width: '1.5vw', borderTop: `3px dashed ${ui.tones.error}` }} />
          <Typography sx={{ color: 'text.secondary', fontSize: '0.82vw', fontWeight: 700 }}>Plan jam operasional (S1 07:00–18:00, S2 19:00–06:00)</Typography>
        </Stack>
        <Typography sx={{ color: 'text.secondary', fontSize: '0.78vw', fontWeight: 600 }}>
          Start = jam muat ritase pertama per pit per shift · End = jam muat ritase terakhir
        </Typography>
      </Stack>
    </Box>
  );
}

export const SLIDE_SUBTITLES = (data, dateLabel) => [
  `${dateLabel} · Shift 1 + Shift 2 · Sumber: ritase checker (tonase = kapasitas DT)`,
  `${data.mtd.month || ''} s/d ${dateLabel} · Saprolite & Limonite · Plan ore ${fmtNum(data.constants.planWeekly)} MT / minggu (*minggu berjalan)`,
  `Saprolite + Limonite · ${dateLabel} · target ${fmtNum(data.constants.target)} MT/jam`,
  `Overburden (OB) · ${dateLabel} · target ${fmtNum(data.constants.target)} MT/jam`,
  `${dateLabel} · jam muat ritase checker · sumbu waktu dimulai dari jam operasional shift`
];

export function renderSlide(index, props) {
  switch (index) {
    case 0:
      return <Slide1 {...props} />;
    case 1:
      return <Slide2 {...props} />;
    case 2:
      return <HourlySlide {...props} kind="ore" />;
    case 3:
      return <HourlySlide {...props} kind="ob" />;
    default:
      return <Slide5 {...props} />;
  }
}
