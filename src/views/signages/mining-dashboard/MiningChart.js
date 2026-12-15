'use client';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import { chartValue, formatMetric, lineSegments } from './miningDashboardTransform';

// Local variant of the existing Production Monitoring SVG concept. Paired bars,
// raw nullable values and separate right-axis scales; existing panels stay untouched.
export default function MiningChart({ title, rows = [], bars = [], lines = [], unit = 'MT', rightUnit = '%' }) {
  const theme = useTheme();
  const muted = theme.palette.text.secondary;
  const leftValues = rows.flatMap((row) => [...bars, ...lines.filter((line) => !line.right)].map((s) => chartValue(row[s.key])));
  const rightValues = rows.flatMap((row) => lines.filter((line) => line.right).map((s) => chartValue(row[s.key])));
  const max = Math.max(1, ...leftValues.filter((v) => v !== null)) * 1.1;
  const rightMax = Math.max(1, ...rightValues.filter((v) => v !== null)) * 1.1;
  const slot = 800 / Math.max(1, rows.length);
  const x = (index) => 100 + slot * (index + 0.5);
  const y = (value, right = false) => 220 - value / (right ? rightMax : max) * 185;
  const series = [...bars, ...lines];
  return (
    <Box sx={{ minWidth: 0, minHeight: 0, display: 'flex', flexDirection: 'column', flex: '1 1 auto', overflow: 'hidden' }}>
      <Typography component="h3" fontWeight={800} sx={{ fontSize: 'clamp(11px, 1.2vh, 15px)', flexShrink: 0 }}>{title}</Typography>
      <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap sx={{ fontSize: 'clamp(9px, 0.9vh, 11px)', color: 'text.secondary', my: 'clamp(2px, 0.4vh, 4px)', flexShrink: 0 }}>
        {series.map((s) => <span key={s.key}><span style={{ color: s.color }}>●</span> {s.label}{s.right ? ` (${rightUnit}, sumbu kanan)` : ` (${unit})`}</span>)}
      </Stack>
      <Box component="svg" role="img" aria-label={`${title}; kiri ${unit}, kanan ${rightUnit}. Nilai tidak tersedia ditampilkan sebagai celah.`} viewBox="0 0 1000 265" preserveAspectRatio="xMidYMid meet" sx={{ width: '100%', flex: '1 1 auto', minHeight: 0, display: 'block' }}>
        <title>{title}</title>
        {[0, 1, 2, 3, 4].map((i) => <g key={i}>
          <line x1="100" x2="900" y1={y(max * i / 4)} y2={y(max * i / 4)} stroke={theme.palette.divider} />
          <text x="92" y={y(max * i / 4) + 4} fill={muted} fontSize="14" textAnchor="end">{formatMetric(max * i / 4)}</text>
          {lines.some((s) => s.right) && <text data-axis="right" x="910" y={y(max * i / 4) + 4} fill={muted} fontSize="14">{formatMetric(rightMax * i / 4)} {rightUnit}</text>}
        </g>)}
        {rows.map((row, i) => <g key={row.date || i}>
          <title>{`${row.date}: ${series.map((s) => `${s.label}: ${formatMetric(row[s.key])}`).join('; ')}`}</title>
          {bars.map((s, j) => {
            const value = chartValue(row[s.key]);
            return value === null ? null : <rect key={s.key} x={x(i) - slot * 0.35 + j * slot * 0.7 / bars.length} y={y(value)} width={slot * 0.65 / bars.length} height={Math.max(0, 220 - y(value))} fill={s.color} rx="1" />;
          })}
          <text x={x(i)} y="244" fill={muted} fontSize="14" textAnchor="middle">{row.date?.slice(-2)}</text>
        </g>)}
        {lines.map((s) => <g key={s.key} data-axis={s.right ? 'right' : 'left'}>
          {lineSegments(rows.map((row) => row[s.key])).map((segment, i) => <g key={i}>
            <polyline fill="none" stroke={s.color} strokeWidth="2.5" points={segment.map(([index, value]) => `${x(index)},${y(value, s.right)}`).join(' ')} />
            {segment.map(([index, value]) => <circle key={index} cx={x(index)} cy={y(value, s.right)} r="2.5" fill={s.color}><title>{`${rows[index].date}: ${s.label}: ${formatMetric(value)}`}</title></circle>)}
          </g>)}
        </g>)}
        {!rows.length && <text x="500" y="130" textAnchor="middle" fill={muted} fontSize="18">- · Tidak ada data</text>}
      </Box>
      <Box component="details" sx={{ fontSize: 11, color: 'text.secondary' }}>
        <summary style={{ cursor: 'pointer' }}>Lihat angka harian</summary>
        <Box sx={{ maxHeight: 130, overflow: 'auto' }}><table style={{ width: '100%' }}><caption>{title} · {unit}{lines.some((s) => s.right) ? ` / ${rightUnit}` : ''}</caption><thead><tr><th>Tanggal</th>{series.map((s) => <th key={s.key}>{s.label}</th>)}</tr></thead><tbody>
          {rows.map((row, i) => <tr key={row.date || i}><th>{row.date}</th>{series.map((s) => <td key={s.key}>{formatMetric(row[s.key])}</td>)}</tr>)}
        </tbody></table></Box>
      </Box>
    </Box>
  );
}

// Pareto combo chart: a single chart with Liter bars (left axis) overlaid by an
// L/MT Ore ratio line (right axis), categories (jenis unit) ordered by Liter
// DESC — not a timeline, so no no-data-gap semantics apply to the X axis itself.
// Replaces the old scrollable 9-row table: no internal scrollbar, all 9 units
// always rendered, and an explicit "menunggu fitur input" message (not a blank
// or error chart) when every unit is still unavailable.
export function FuelCompositionChart({ title, items = [], barColor, lineColor, barUnit = 'L', rightUnit = 'L/MT' }) {
  const theme = useTheme();
  const muted = theme.palette.text.secondary;
  const empty = items.length === 0 || items.every((item) => chartValue(item.liters) === null);
  const barValues = items.map((item) => chartValue(item.liters)).filter((v) => v !== null);
  const lineValues = items.map((item) => chartValue(item.literPerMt)).filter((v) => v !== null);
  const max = Math.max(1, ...barValues) * 1.1;
  const rightMax = Math.max(1, ...lineValues) * 1.1;
  // Revisi 15 Des 2026 (om boz, koreksi t_8878291d via t_df490c4c): label sumbu X
  // HARUS fontSize 20, persis sama dgn fontSize empty-state "menunggu fitur
  // input" di chart yang sama (baris ~126), bukan 12. Font 20 jauh lebih lebar
  // (+67% dari 12) sehingga nama berkurung ("Dump Truck (DT)", "Water Truck
  // (WT)", "Light Vehicle (LV)", "Tower Light") disingkat jadi DT/WT/LV/TL
  // tanpa kurung (R2) — 1 baris per label, tspan 2-baris dibuang karena baris
  // pertama ("Dump Truck" dll) sendiri sudah lebih lebar dari slot yang ada.
  // Nama lain (Excavator, Vibro, Dozer, Grader, Lainnya) dibiarkan utuh — sudah
  // cukup pendek bahkan di font 20. Diukur nyata via getComputedTextLength()
  // (Arial/Roboto fallback) di font-size 20: terlebar "Excavator" 88.9px,
  // terlebar ke-2 "Lainnya" 70.1px; pasangan terlebar bersebelahan butuh slot
  // >= (88.9+70.1)/2 = 79.5. LEFT digeser 100→60 (ruang label sumbu-Y kiri
  // masih cukup, angka Liter kiri max ~6 digit) agar slot naik 94.4→98.9,
  // sisa margin ~19.4 unit per sisi terburuk — aman dari overlap utk 9
  // kategori apa pun urutannya (diurutkan by Liter DESC, order data-dependent).
  // RIGHT/TOP/BASELINE/PLOT_HEIGHT TIDAK diubah (posisi/tinggi chart & area
  // plot tetap, tidak menambah tinggi slide — R3 no-scroll tetap dijaga).
  const LEFT = 60;
  const RIGHT = 950;
  const TOP = 38;
  const BASELINE = 280;
  const PLOT_HEIGHT = BASELINE - TOP;
  const slot = (RIGHT - LEFT) / Math.max(1, items.length);
  const x = (index) => LEFT + slot * (index + 0.5);
  const y = (value, right = false) => BASELINE - value / (right ? rightMax : max) * PLOT_HEIGHT;
  const AXIS_LABEL_OVERRIDE = { 'Dump Truck (DT)': 'DT', 'Water Truck (WT)': 'WT', 'Light Vehicle (LV)': 'LV', 'Tower Light': 'TL' };
  const axisLabel = (name) => AXIS_LABEL_OVERRIDE[name] || name;
  return (
    <Box sx={{ minWidth: 0, minHeight: 0, display: 'flex', flexDirection: 'column', flex: '1 1 auto', overflow: 'hidden' }}>
      <Typography component="h3" fontWeight={800} sx={{ fontSize: 'clamp(12px, 1.3vh, 15px)', flexShrink: 0 }}>{title}</Typography>
      <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap sx={{ fontSize: 'clamp(9px, 0.9vh, 11px)', color: 'text.secondary', my: 'clamp(2px, 0.4vh, 4px)', flexShrink: 0 }}>
        <span><span style={{ color: barColor }}>■</span> Liter ({barUnit})</span>
        <span><span style={{ color: lineColor }}>●</span> Rasio L/MT Ore ({rightUnit}, sumbu kanan)</span>
      </Stack>
      <Box component="svg" role="img" aria-label={`${title}; kiri ${barUnit}, kanan ${rightUnit}. Jenis unit diurutkan dari Liter terbesar.${empty ? ' Belum ada data · menunggu fitur input.' : ''}`} viewBox="0 0 1000 320" preserveAspectRatio="xMidYMid meet" sx={{ width: '100%', flex: '1 1 auto', minHeight: 0, display: 'block' }}>
        <title>{title}</title>
        {!empty && [0, 1, 2, 3, 4].map((i) => <g key={i}>
          <line x1={LEFT} x2={RIGHT} y1={y(max * i / 4)} y2={y(max * i / 4)} stroke={theme.palette.divider} />
          <text x={LEFT - 8} y={y(max * i / 4) + 4} fill={muted} fontSize="14" textAnchor="end">{formatMetric(max * i / 4)}</text>
          <text data-axis="right" x={RIGHT + 10} y={y(max * i / 4) + 4} fill={muted} fontSize="14">{formatMetric(rightMax * i / 4)}</text>
        </g>)}
        {!empty && <line x1={LEFT} x2={RIGHT} y1={BASELINE} y2={BASELINE} stroke={theme.palette.divider} />}
        {items.map((item, i) => {
          const value = chartValue(item.liters);
          return <g key={item.key}>
            <title>{`${item.name}: Liter ${formatMetric(item.liters)}; Rasio ${formatMetric(item.literPerMt)} ${rightUnit}`}</title>
            {value !== null && <rect x={x(i) - slot * 0.3} y={y(value)} width={slot * 0.6} height={Math.max(0, BASELINE - y(value))} fill={barColor} rx="1" />}
            <text x={x(i)} y={BASELINE + 16} fill={muted} fontSize="20" textAnchor="middle">{axisLabel(item.name)}</text>
          </g>;
        })}
        {!empty && lineSegments(items.map((item) => item.literPerMt)).map((segment, i) => <g key={i} data-axis="right">
          <polyline fill="none" stroke={lineColor} strokeWidth="2.5" points={segment.map(([index, value]) => `${x(index)},${y(value, true)}`).join(' ')} />
          {segment.map(([index, value]) => <circle key={index} cx={x(index)} cy={y(value, true)} r="3" fill={lineColor}><title>{`${items[index].name}: Rasio: ${formatMetric(value)} ${rightUnit}`}</title></circle>)}
        </g>)}
        {empty && <text x="525" y="159" textAnchor="middle" fill={muted} fontSize="20">- · menunggu fitur input</text>}
      </Box>
    </Box>
  );
}
