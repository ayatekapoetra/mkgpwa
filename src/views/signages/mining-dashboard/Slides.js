'use client';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import { getNeonCardSx } from '../production-monitoring/neonStyle';
import MiningChart from './MiningChart';
import { chartValue, formatMetric } from './miningDashboardTransform';

const grid = (columns) => ({ display: 'grid', gridTemplateColumns: { xs: '1fr', md: `repeat(${columns}, minmax(0, 1fr))` }, gap: 1.5, minWidth: 0 });
const panelSx = { p: 1.5, borderRadius: 2, minWidth: 0, backgroundImage: 'none' };
const emptyNote = 'menunggu fitur input';

function Metric({ label, value, unit = '', note, color = 'info', children }) {
  const theme = useTheme();
  return <Paper sx={{ ...panelSx, ...getNeonCardSx(theme.palette[color].main, theme.palette.mode === 'dark', chartValue(value) === null) }}>
    <Typography component="h3" sx={{ fontSize: 14, fontWeight: 800 }}>{label}</Typography>
    <Typography sx={{ fontSize: 28, fontWeight: 900, fontVariantNumeric: 'tabular-nums', my: 0.5 }}>{formatMetric(value)} <Box component="span" sx={{ fontSize: 12, color: 'text.secondary' }}>{unit}</Box></Typography>
    {note && <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{note}</Typography>}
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
  return <Stack spacing={1.5}>
    <Box sx={grid(5)}>
      <ProductionCard label="Ore · Saprolite + Limonite" card={cards.ore} color="info" />
      <ProductionCard label="Overburden (OB)" card={cards.ob} color="warning" />
      <ProductionCard label="Quarry" card={cards.quarry} color="success" />
      <ProductionCard label="Ore Barging" card={cards.ore_barging} color="secondary" unavailable />
      <Metric label="Stripping Ratio" value={data.stripping_ratio?.actual} color="primary" note="OB / Ore">
        <Typography sx={{ fontSize: 12 }}>Plan: {formatMetric(data.stripping_ratio?.plan)}</Typography>
        <Typography sx={{ fontSize: 12 }}>Survey: - · {emptyNote}</Typography>
      </Metric>
    </Box>
    <Box sx={grid(2)}>
      <Paper variant="outlined" sx={panelSx}><MiningChart title="Kumulatif Ore · Aktual vs Plan" rows={data.cumulative} lines={[{ key: 'ore_actual_mt', label: 'Aktual', color: actual }, { key: 'ore_plan_mt', label: 'Plan', color: plan }]} /></Paper>
      <Paper variant="outlined" sx={panelSx}><MiningChart title="Kumulatif Barging" rows={(data.cumulative || []).map((row) => ({ date: row.date, actual: '-', plan: '-' }))} lines={[{ key: 'actual', label: 'Aktual', color: actual }, { key: 'plan', label: 'Plan', color: plan }]} /><Typography sx={{ fontSize: 12, color: 'text.secondary' }}>- · {emptyNote}</Typography></Paper>
      {['ore', 'ob'].map((key) => <Paper key={key} variant="outlined" sx={panelSx}><MiningChart title={`Harian ${key === 'ore' ? 'Ore' : 'OB'} · Plan vs Aktual`} rows={(data.daily || []).map((row) => ({ date: row.date, ...row[key] }))} bars={[{ key: 'plan_mt', label: 'Plan', color: plan }, { key: 'actual_mt', label: 'Aktual', color: actual }]} lines={[{ key: 'achievement_pct', label: 'Pencapaian', color: pct, right: true }]} rightUnit="%" /></Paper>)}
    </Box>
  </Stack>;
}

const jobNames = { mining: 'Mining', operation: 'Operation', barging: 'Barging', eksplorasi: 'Eksplorasi', rental: 'Rental', unclassified: 'Belum dikategorikan' };
const groupNames = { EXCAVATOR: 'Excavator', DT: 'Dump Truck (DT)', WT: 'Water Truck (WT)', VIBRO: 'Vibro', DOZER: 'Dozer', GRADER: 'Grader', TL: 'Tower Light', LV: 'Light Vehicle (LV)', OTHER: 'Lainnya' };
export function FuelSlide({ data = {}, warnings = [] }) {
  const theme = useTheme();
  const mtd = data.mtd || {};
  const ratios = data.ratios || {};
  return <Stack spacing={1.25}>
    {warnings.map((warning) => <Alert severity="warning" key={warning} sx={{ py: 0.25, fontSize: 13 }}>{warning}</Alert>)}
    <Box sx={{ ...grid(2), gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1.7fr) minmax(0, 1fr)' } }}>
      <Paper variant="outlined" sx={panelSx}><MiningChart title="Harian Fuel In / Out & Fuel Ratio Mining" rows={data.daily} unit="L" rightUnit="L/MT" bars={[{ key: 'in_liters', label: 'Fuel In', color: theme.palette.info.main }, { key: 'out_liters', label: 'Fuel Out', color: theme.palette.warning.main }]} lines={[{ key: 'mining_liter_per_mt', label: 'Ratio Mining', color: theme.palette.success.main, right: true }]} /></Paper>
      <Paper variant="outlined" sx={panelSx}>
        <Typography component="h3" sx={{ fontSize: 15, fontWeight: 800, mb: 1 }}>Fuel Summary MTD</Typography>
        <Box sx={grid(3)}>{[['Fuel In', mtd.in_liters], ['Fuel Out', mtd.out_liters], ['Stok tangki live', data.stock_today?.total_liters]].map(([label, value]) => <Box key={label}><Typography sx={{ fontSize: 11, color: 'text.secondary' }}>{label}</Typography><Typography sx={{ fontSize: 19, fontWeight: 800 }}>{formatMetric(value)} <small>L</small></Typography></Box>)}</Box>
        <Typography sx={{ fontSize: 11, color: 'text.secondary', mt: 0.5 }}>Stok tangki live · tanggal {data.stock_today?.as_of || '-'} (bukan stok historis reporting date)</Typography>
        <Box sx={{ ...grid(3), mt: 1 }}>{Object.entries(jobNames).map(([key, name]) => <Typography key={key} sx={{ fontSize: 12 }}>{name}<br /><strong>{formatMetric(mtd.out_by_job?.[key])} L</strong></Typography>)}</Box>
      </Paper>
    </Box>
    <Box sx={grid(4)}>
      <Metric label="Fuel Ratio Mining" value={ratios.mining} unit="L/MT" color="info" note="Liter Mining / ton Ore" />
      <Metric label="Fuel Ratio Excavator (Mining)" value={ratios.excavator} unit="L/MT" color="success" note="Liter Excavator Mining / ton Ore" />
      <Metric label="Fuel Ratio DT (Mining)" value={ratios.dt} unit="L/MT" color="warning" note="Liter DT Mining / ton Ore" />
      <Metric label="Fuel Ratio Barging" value="-" unit="L/MT" color="secondary" note={`Ore Barging: - · ${emptyNote}`}><Typography sx={{ fontSize: 12 }}>Liter Barging: {formatMetric(ratios.barging_liters)} L</Typography></Metric>
    </Box>
    <Paper variant="outlined" sx={panelSx}>
      <Typography component="h3" sx={{ fontSize: 15, fontWeight: 800, mb: 1 }}>Komposisi Fuel Mining per Jenis Unit</Typography>
      <Box sx={{ overflowX: 'auto' }}><table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
        <thead><tr><th style={{ textAlign: 'left' }}>Jenis Unit</th><th>Proporsi</th><th>Persen</th><th>Liter</th><th>L/MT Ore</th></tr></thead>
        <tbody>{Object.entries(groupNames).map(([key, name]) => {
          const row = (data.mining_composition || []).find((item) => item.key === key) || {};
          const pct = chartValue(row.pct);
          return <tr key={key}><th style={{ textAlign: 'left', padding: '3px 0', fontWeight: 600 }}>{name}</th><td style={{ width: '38%' }}><Box sx={{ bgcolor: 'action.hover', height: 7, mr: 2, borderRadius: 1 }}>{pct !== null && <Box sx={{ width: `${Math.max(0, Math.min(100, pct))}%`, bgcolor: 'info.main', height: '100%', borderRadius: 1 }} />}</Box></td><td style={{ textAlign: 'center' }}>{formatMetric(row.pct)}{pct !== null ? '%' : ''}</td><td style={{ textAlign: 'center' }}>{formatMetric(row.liters)}</td><td style={{ textAlign: 'center' }}>{formatMetric(row.liter_per_mt)}</td></tr>;
        })}</tbody>
      </table></Box>
    </Paper>
  </Stack>;
}
export function InventorySlide() {
  return <Stack spacing={2}>
    <Alert severity="info">Data inventory stock ore dan barging belum tersedia · {emptyNote}. Tidak menggunakan data spreadsheet atau angka perkiraan.</Alert>
    <Box sx={grid(4)}>{['Stockpile ETO', 'Stockpile EFO', 'Total Stock Ore', 'Daily Ore Barging'].map((label, i) => <Metric key={label} label={label} value="-" unit="MT" note={emptyNote} color={['info', 'success', 'warning', 'secondary'][i]} />)}</Box>
    <Paper variant="outlined" sx={{ ...panelSx, minHeight: 380, display: 'grid', placeItems: 'center' }}><Box sx={{ textAlign: 'center' }}><Typography sx={{ fontSize: 56, fontWeight: 800 }}>-</Typography><Typography sx={{ fontSize: 22, fontWeight: 800 }}>Inventory Stock Ore & Barging</Typography><Typography color="text.secondary">{emptyNote}</Typography></Box></Paper>
  </Stack>;
}
