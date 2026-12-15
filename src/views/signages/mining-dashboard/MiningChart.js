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
