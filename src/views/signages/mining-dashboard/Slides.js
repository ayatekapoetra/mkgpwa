'use client';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import { getNeonCardSx } from '../production-monitoring/neonStyle';
import MiningChart, { FuelCompositionChart } from './MiningChart';
import { buildFuelCompositionChart, chartValue, formatMetric } from './miningDashboardTransform';

const grid = (columns) => ({ display: 'grid', gridTemplateColumns: { xs: '1fr', md: `repeat(${columns}, minmax(0, 1fr))` }, gap: 'clamp(6px, 1vh, 12px)', minWidth: 0 });
const panelSx = { p: 'clamp(6px, 1.1vh, 12px)', borderRadius: 2, minWidth: 0, minHeight: 0, backgroundImage: 'none', display: 'flex', flexDirection: 'column', overflow: 'hidden' };
const emptyNote = 'menunggu fitur input';

function Metric({ label, value, unit = '', note, color = 'info', children }) {
  const theme = useTheme();
  return <Paper sx={{ ...panelSx, ...getNeonCardSx(theme.palette[color].main, theme.palette.mode === 'dark', chartValue(value) === null) }}>
    <Typography component="h3" sx={{ fontSize: 'clamp(10px, 1vh, 14px)', fontWeight: 800 }}>{label}</Typography>
    <Typography sx={{ fontSize: 'clamp(16px, 2.6vh, 28px)', fontWeight: 900, fontVariantNumeric: 'tabular-nums', my: 'clamp(2px, 0.3vh, 4px)' }}>{formatMetric(value)} <Box component="span" sx={{ fontSize: 'clamp(9px, 0.9vh, 12px)', color: 'text.secondary' }}>{unit}</Box></Typography>
    {note && <Typography sx={{ fontSize: 'clamp(9px, 0.9vh, 12px)', color: 'text.secondary' }}>{note}</Typography>}
    {children}
  </Paper>;
}
function Achievement({ value }) {
  const theme = useTheme();
  const raw = chartValue(value);
  const circumference = 2 * Math.PI * 22;
  return <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 0.5 }}>
    <svg width="52" height="52" viewBox="0 0 52 52" role="img" aria-label={`Pencapaian ${formatMetric(value)} persen`}>
      <circle cx="26" cy="26" r="22" stroke={theme.palette.divider} strokeWidth="5" fill="none" />
      {raw !== null && <circle cx="26" cy="26" r="22" stroke={theme.palette.success.main} strokeWidth="5" fill="none" strokeDasharray={`${Math.max(0, Math.min(100, raw)) / 100 * circumference} ${circumference}`} transform="rotate(-90 26 26)" />}
    </svg>
    <Box><Typography sx={{ fontSize: 17, fontWeight: 800 }}>{formatMetric(value)}{raw !== null ? '%' : ''}</Typography><Typography sx={{ fontSize: 11, color: 'text.secondary' }}>Pencapaian plan</Typography></Box>
  </Stack>;
}
function ProductionCard({ label, card = {}, color, unavailable = false }) {
  return <Metric label={label} value={unavailable ? '-' : card.actual_mt} unit="MT" color={color}>
    <Typography sx={{ fontSize: 12 }}>Survey: - · {emptyNote}</Typography>
    <Typography sx={{ fontSize: 12 }}>Plan MTD: {formatMetric(unavailable ? '-' : card.plan_mtd_mt)} MT</Typography>
    <Achievement value={unavailable ? '-' : card.achievement_pct} />
    <Typography sx={{ fontSize: 12, mt: 0.5 }}>Selisih vs plan: {formatMetric(unavailable ? '-' : card.delta_mt)} MT</Typography>
  </Metric>;
}
export function ProductionSlide({ data = {} }) {
  const theme = useTheme();
  const actual = theme.palette.info.main;
  const plan = theme.palette.warning.main;
  const pct = theme.palette.success.main;
  const cards = data.cards || {};
  return <Stack spacing="clamp(6px, 1vh, 12px)" sx={{ height: '100%', minHeight: 0 }}>
    <Box sx={{ ...grid(5), flexShrink: 0 }}>
      <ProductionCard label="Ore · Saprolite + Limonite" card={cards.ore} color="info" />
      <ProductionCard label="Overburden (OB)" card={cards.ob} color="warning" />
      <ProductionCard label="Quarry" card={cards.quarry} color="success" />
      <ProductionCard label="Ore Barging" card={cards.ore_barging} color="secondary" unavailable />
      <Metric label="Stripping Ratio" value={data.stripping_ratio?.actual} color="primary" note="OB / Ore">
        <Typography sx={{ fontSize: 'clamp(9px, 0.9vh, 12px)' }}>Plan: {formatMetric(data.stripping_ratio?.plan)}</Typography>
        <Typography sx={{ fontSize: 'clamp(9px, 0.9vh, 12px)' }}>Survey: - · {emptyNote}</Typography>
      </Metric>
    </Box>
    <Box sx={{ ...grid(2), flex: '1 1 auto', minHeight: 0 }}>
      <Paper variant="outlined" sx={panelSx}><MiningChart title="Kumulatif Ore · Aktual vs Plan" rows={data.cumulative} lines={[{ key: 'ore_actual_mt', label: 'Aktual', color: actual }, { key: 'ore_plan_mt', label: 'Plan', color: plan }]} /></Paper>
      <Paper variant="outlined" sx={panelSx}><MiningChart title="Kumulatif Barging" rows={(data.cumulative || []).map((row) => ({ date: row.date, actual: '-', plan: '-' }))} lines={[{ key: 'actual', label: 'Aktual', color: actual }, { key: 'plan', label: 'Plan', color: plan }]} /><Typography sx={{ fontSize: 'clamp(9px, 0.9vh, 12px)', color: 'text.secondary', flexShrink: 0 }}>- · {emptyNote}</Typography></Paper>
      {['ore', 'ob'].map((key) => <Paper key={key} variant="outlined" sx={panelSx}><MiningChart title={`Harian ${key === 'ore' ? 'Ore' : 'OB'} · Plan vs Aktual`} rows={(data.daily || []).map((row) => ({ date: row.date, ...row[key] }))} bars={[{ key: 'plan_mt', label: 'Plan', color: plan }, { key: 'actual_mt', label: 'Aktual', color: actual }]} lines={[{ key: 'achievement_pct', label: 'Pencapaian', color: pct, right: true }]} rightUnit="%" /></Paper>)}
    </Box>
  </Stack>;
}

const jobNames = { mining: 'Mining', operation: 'Operation', barging: 'Barging', eksplorasi: 'Eksplorasi', rental: 'Rental', unclassified: 'Belum dikategorikan' };
function TopBorosCard({ label, items = [], sx = {} }) {
  const rows = (items || []).slice(0, 3);
  return <Paper variant="outlined" sx={{ ...panelSx, ...sx }}>
    <Typography component="h3" sx={{ fontSize: 'clamp(10px, 1.05vh, 13px)', fontWeight: 800, mb: 'clamp(2px, 0.4vh, 6px)', flexShrink: 0 }}>{label}</Typography>
    {rows.length === 0
      ? <Typography sx={{ fontSize: 'clamp(9px, 0.95vh, 12px)', color: 'text.secondary' }}>- · {emptyNote}</Typography>
      : <Stack spacing={0.25} sx={{ flex: '1 1 auto', minHeight: 0 }}>
          {rows.map((item, i) => <Box key={item.equipment_id ?? item.kode ?? i} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 1, minWidth: 0 }}>
            <Typography noWrap sx={{ fontSize: 'clamp(9px, 0.95vh, 12px)', minWidth: 0 }}>{i + 1}. {item.nama || item.kode || '-'}{item.kode && item.nama ? ` (${item.kode})` : ''}</Typography>
            <Typography sx={{ fontSize: 'clamp(9px, 0.95vh, 12px)', fontWeight: 700, flexShrink: 0 }}>{formatMetric(item.liter_mtd)} L</Typography>
          </Box>)}
        </Stack>}
  </Paper>;
}
// top_boros ada di level atas respons BE (sejajar `fuel`, bukan di dalamnya), jadi dioper lewat prop
// `topBoros`; `data.top_boros` hanya cadangan.
export function FuelSlide({ data = {}, warnings = [], topBoros: topBorosProp }) {
  const theme = useTheme();
  const mtd = data.mtd || {};
  const ratios = data.ratios || {};
  const topBoros = topBorosProp || data.top_boros || {};
  return <Stack spacing="clamp(5px, 0.8vh, 10px)" sx={{ height: '100%', minHeight: 0 }}>
    {warnings.length > 0 && <Box sx={{ flexShrink: 0 }}>{warnings.map((warning) => <Alert severity="warning" key={warning} sx={{ py: 0.25, fontSize: 13 }}>{warning}</Alert>)}</Box>}
    <Box sx={{ ...grid(2), gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1.7fr) minmax(0, 1fr)' }, flex: '1 1 auto', minHeight: 0 }}>
      <Paper variant="outlined" sx={panelSx}><MiningChart title="Harian Fuel In / Out & Fuel Ratio Mining" rows={data.daily} unit="L" rightUnit="L/MT" bars={[{ key: 'in_liters', label: 'Fuel In', color: theme.palette.info.main }, { key: 'out_liters', label: 'Fuel Out', color: theme.palette.warning.main }]} lines={[{ key: 'mining_liter_per_mt', label: 'Ratio Mining', color: theme.palette.success.main, right: true }]} /></Paper>
      <Paper variant="outlined" sx={{ ...panelSx, overflowY: 'auto' }}>
        <Typography component="h3" sx={{ fontSize: 'clamp(12px, 1.3vh, 15px)', fontWeight: 800, mb: 'clamp(2px, 0.5vh, 8px)', flexShrink: 0 }}>Fuel Summary MTD</Typography>
        <Box sx={{ ...grid(3), flexShrink: 0 }}>{[['Fuel In', mtd.in_liters], ['Fuel Out', mtd.out_liters], ['Stok tangki live', data.stock_today?.total_liters]].map(([label, value]) => <Box key={label}><Typography sx={{ fontSize: 'clamp(9px, 0.9vh, 11px)', color: 'text.secondary' }}>{label}</Typography><Typography sx={{ fontSize: 'clamp(13px, 1.6vh, 19px)', fontWeight: 800 }}>{formatMetric(value)} <small>L</small></Typography></Box>)}</Box>
        <Typography sx={{ fontSize: 'clamp(9px, 0.9vh, 11px)', color: 'text.secondary', mt: 0.5, flexShrink: 0 }}>Stok tangki live · tanggal {data.stock_today?.as_of || '-'} (bukan stok historis reporting date)</Typography>
        <Box sx={{ ...grid(3), mt: 1, flexShrink: 0 }}>{Object.entries(jobNames).map(([key, name]) => <Typography key={key} sx={{ fontSize: 'clamp(9px, 0.9vh, 12px)' }}>{name}<br /><strong>{formatMetric(mtd.out_by_job?.[key])} L</strong></Typography>)}</Box>
      </Paper>
    </Box>
    <Box sx={{ ...grid(4), flexShrink: 0 }}>
      <Metric label="Fuel Ratio Mining" value={ratios.mining} unit="L/MT" color="info" note="Liter Mining / ton Ore" />
      <Metric label="Fuel Ratio Excavator (Mining)" value={ratios.excavator} unit="L/MT" color="success" note="Liter Excavator Mining / ton Ore" />
      <Metric label="Fuel Ratio DT (Mining)" value={ratios.dt} unit="L/MT" color="warning" note="Liter DT Mining / ton Ore" />
      <Metric label="Fuel Ratio Barging" value="-" unit="L/MT" color="secondary" note={`Ore Barging: - · ${emptyNote}`}><Typography sx={{ fontSize: 'clamp(9px, 0.9vh, 12px)' }}>Liter Barging: {formatMetric(ratios.barging_liters)} L</Typography></Metric>
    </Box>
    <Box sx={{ ...grid(2), gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1.65fr) minmax(0, 1fr)' }, flexShrink: 0, height: 'clamp(170px, 26vh, 280px)' }}>
      <Paper variant="outlined" sx={panelSx}>
        <FuelCompositionChart title="Komposisi Fuel Mining per Jenis Unit" items={buildFuelCompositionChart(data.mining_composition)} barColor={theme.palette.info.main} lineColor={theme.palette.success.main} />
      </Paper>
      <Stack spacing="clamp(4px, 0.6vh, 8px)" sx={{ minHeight: 0, minWidth: 0 }}>
        <TopBorosCard label="Top 3 Excavator Paling Boros Fuel (MTD)" items={topBoros.excavator} sx={{ flex: '1 1 0', minHeight: 0 }} />
        <TopBorosCard label="Top 3 DT Paling Boros Fuel (MTD)" items={topBoros.dt} sx={{ flex: '1 1 0', minHeight: 0 }} />
      </Stack>
    </Box>
  </Stack>;
}
export function InventorySlide() {
  return <Stack spacing="clamp(6px, 1vh, 16px)" sx={{ height: '100%', minHeight: 0 }}>
    <Alert severity="info" sx={{ flexShrink: 0 }}>Data inventory stock ore dan barging belum tersedia · {emptyNote}. Tidak menggunakan data spreadsheet atau angka perkiraan.</Alert>
    <Box sx={{ ...grid(4), flexShrink: 0 }}>{['Stockpile ETO', 'Stockpile EFO', 'Total Stock Ore', 'Daily Ore Barging'].map((label, i) => <Metric key={label} label={label} value="-" unit="MT" note={emptyNote} color={['info', 'success', 'warning', 'secondary'][i]} />)}</Box>
    <Paper variant="outlined" sx={{ ...panelSx, flex: '1 1 auto', minHeight: 0, display: 'grid', placeItems: 'center' }}><Box sx={{ textAlign: 'center' }}><Typography sx={{ fontSize: 'clamp(32px, 7vh, 56px)', fontWeight: 800 }}>-</Typography><Typography sx={{ fontSize: 'clamp(16px, 2.6vh, 22px)', fontWeight: 800 }}>Inventory Stock Ore & Barging</Typography><Typography color="text.secondary">{emptyNote}</Typography></Box></Paper>
  </Stack>;
}
