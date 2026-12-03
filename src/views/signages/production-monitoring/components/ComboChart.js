'use client';

import Box from '@mui/material/Box';

// PRODMON-001: chart SVG ringan (tanpa dependensi baru). Teks dalam satuan viewBox sehingga ikut skala dan tidak terpotong.
import { fmtNum, niceScale } from '../prodmonTransform';

const W = 1000;

/**
 * Bar bertumpuk + garis kombinasi.
 * categories: [{ label, group?, stacks:[{value,color,label?}], total?, highlight?, dim? }]
 * lines: [{ values:[number|null], axis:'left'|'right', color, dash?, width?, name }]
 * rightAxis: tampilkan sumbu kanan; leftMax/rightMax opsional.
 */
export default function ComboChart({
  categories,
  lines = [],
  rightAxis = false,
  height = 420,
  colors,
  showTotals = true,
  showSegmentLabels = true,
  barRatio = 0.62,
  unit = 'MT',
  groups = [],
  fontScale = 1
}) {
  const fs = 15 * fontScale;
  const pad = { l: 78, r: rightAxis ? 84 : 20, t: showTotals ? 34 : 16, b: groups.length ? 58 : 38 };
  const innerW = W - pad.l - pad.r;
  const innerH = height - pad.t - pad.b;
  const n = Math.max(1, categories.length);
  const slot = innerW / n;
  const barW = Math.min(slot * barRatio, 160);

  const leftValues = [
    ...categories.map((c) => c.stacks.reduce((s, x) => s + (x.value || 0), 0)),
    ...lines.filter((l) => l.axis !== 'right').flatMap((l) => l.values.filter((v) => v !== null && v !== undefined))
  ];
  const rightValues = lines.filter((l) => l.axis === 'right').flatMap((l) => l.values.filter((v) => v !== null && v !== undefined));
  const left = niceScale(Math.max(0, ...leftValues) * 1.04, 4);
  const right = niceScale(Math.max(0, ...rightValues) * 1.04, 4);
  const yL = (v) => pad.t + innerH - (v / left.max) * innerH;
  const yR = (v) => pad.t + innerH - (v / right.max) * innerH;
  const xC = (i) => pad.l + slot * i + slot / 2;
  const labelEvery = n > 14 ? 1 : 1;

  return (
    <Box component="svg" viewBox={`0 0 ${W} ${height}`} preserveAspectRatio="xMidYMid meet" sx={{ width: '100%', height: '100%', display: 'block', overflow: 'visible' }} role="img">
      {/* grid + sumbu kiri */}
      {Array.from({ length: left.ticks + 1 }).map((_, i) => {
        const v = left.step * i;
        const y = yL(v);
        return (
          <g key={`g${i}`}>
            <line x1={pad.l} x2={W - pad.r} y1={y} y2={y} stroke={colors.grid} strokeWidth="1" />
            <text x={pad.l - 8} y={y + fs * 0.35} textAnchor="end" fontSize={fs * 0.92} fill={colors.muted}>
              {fmtNum(v)}
            </text>
          </g>
        );
      })}
      <text x={16} y={pad.t + innerH / 2} fontSize={fs * 0.92} fill={colors.muted} textAnchor="middle" transform={`rotate(-90 16 ${pad.t + innerH / 2})`}>
        {unit}
      </text>
      {rightAxis &&
        Array.from({ length: right.ticks + 1 }).map((_, i) => {
          const v = right.step * i;
          return (
            <text key={`r${i}`} x={W - pad.r + 8} y={yR(v) + fs * 0.35} textAnchor="start" fontSize={fs * 0.92} fill={colors.muted}>
              {fmtNum(v)}
            </text>
          );
        })}

      {/* bar */}
      {categories.map((c, i) => {
        let acc = 0;
        const total = c.stacks.reduce((s, x) => s + (x.value || 0), 0);
        return (
          <g key={`c${i}`} opacity={c.dim ? 0.45 : 1}>
            {c.highlight && <rect x={pad.l + slot * i} y={pad.t} width={slot} height={innerH} fill={colors.highlight} />}
            {c.stacks.map((s, j) => {
              if (!s.value) return null;
              const y1 = yL(acc + s.value);
              const h = yL(acc) - y1;
              acc += s.value;
              return (
                <g key={j}>
                  <rect x={xC(i) - barW / 2} y={y1} width={barW} height={Math.max(0, h)} fill={s.color} rx="2" />
                  {showSegmentLabels && h >= fs * 1.15 && barW > 44 && (
                    <text x={xC(i)} y={y1 + h / 2 + fs * 0.35} textAnchor="middle" fontSize={fs * 0.85} fontWeight="700" fill={colors.onBar}>
                      {fmtNum(s.value)}
                    </text>
                  )}
                </g>
              );
            })}
            {showTotals && total > 0 && (
              <text x={xC(i)} y={yL(total) - 7} textAnchor="middle" fontSize={fs * (n > 14 ? 0.78 : 1)} fontWeight="800" fill={colors.strong}>
                {fmtNum(total)}
              </text>
            )}
            {i % labelEvery === 0 && (
              <text x={xC(i)} y={pad.t + innerH + fs * 1.3} textAnchor="middle" fontSize={fs * (n > 14 ? 0.85 : 1)} fontWeight="700" fill={c.highlight ? colors.strong : colors.muted}>
                {c.label}
              </text>
            )}
          </g>
        );
      })}

      {/* grup (Shift 1 / Shift 2) */}
      {groups.map((g, i) => {
        const x1 = pad.l + slot * g.from + 4;
        const x2 = pad.l + slot * (g.to + 1) - 4;
        const y = pad.t + innerH + fs * 2.1;
        return (
          <g key={`grp${i}`}>
            <line x1={x1} x2={x2} y1={y} y2={y} stroke={g.color || colors.muted} strokeWidth="2" />
            <text x={(x1 + x2) / 2} y={y + fs * 1.15} textAnchor="middle" fontSize={fs * 0.95} fontWeight="800" fill={g.color || colors.muted}>
              {g.label}
            </text>
          </g>
        );
      })}

      {/* garis */}
      {lines.map((l, k) => {
        const f = l.axis === 'right' ? yR : yL;
        const pts = l.values.map((v, i) => (v === null || v === undefined ? null : [xC(i), f(v)]));
        const segs = [];
        let cur = [];
        pts.forEach((p) => {
          if (p) cur.push(p);
          else if (cur.length) { segs.push(cur); cur = []; }
        });
        if (cur.length) segs.push(cur);
        return (
          <g key={`l${k}`}>
            {segs.map((s, i) => (
              <polyline key={i} points={s.map((p) => p.join(',')).join(' ')} fill="none" stroke={l.color} strokeWidth={l.width || 3} strokeDasharray={l.dash || undefined} strokeLinejoin="round" strokeLinecap="round" />
            ))}
            {l.dots && pts.map((p, i) => (p ? <circle key={i} cx={p[0]} cy={p[1]} r="4.5" fill={l.color} stroke={colors.surface} strokeWidth="1.5" /> : null))}
          </g>
        );
      })}
    </Box>
  );
}
