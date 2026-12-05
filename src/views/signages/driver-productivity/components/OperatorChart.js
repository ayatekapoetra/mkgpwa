'use client';

import { useState } from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { fmtNum, niceScale, operatorTooltipLines } from '../operatorProdTransform';

// OPRPROD-001: combo chart SVG operator (salinan pola DriverChart + pemisah kelompok EXCAVATOR / ALAT BERAT LAIN).
const W = 1000;
const H = 470;

export default function OperatorChart({ model, ui }) {
  const [active, setActive] = useState(null);
  const { bars, lines, breakIndex, groups } = model;
  const pad = { l: 56, r: 56, t: 40, b: 112 };
  const innerW = W - pad.l - pad.r;
  const innerH = H - pad.t - pad.b;
  const n = Math.max(1, bars.length);
  const slot = innerW / n;
  const barW = Math.min(slot * 0.66, 40);
  const dense = n > 20;
  const nameFs = dense ? 9.5 : n > 14 ? 10.5 : 11.5;
  const subFs = dense ? 8.5 : 10;
  const valFs = dense ? 9.5 : n > 14 ? 11 : 13;

  const left = niceScale(Math.max(0, ...bars.map((b) => b.total)) * 1.04, 4);
  const rightValues = lines.flatMap((l) => l.values.filter((v) => v !== null));
  const right = niceScale(Math.max(0, ...rightValues) * 1.04, 4);
  const yL = (v) => pad.t + innerH - (v / left.max) * innerH;
  const yR = (v) => pad.t + innerH - (v / right.max) * innerH;
  const xC = (i) => pad.l + slot * i + slot / 2;
  const grid = ui.dark ? '#21394f' : '#dbe3ea';
  const muted = ui.muted;
  const strong = ui.strong;
  const shown = active !== null && bars[active] ? bars[active] : null;

  return (
    <Box sx={{ position: 'relative', width: '100%', height: '100%', minHeight: 0 }}>
      <Box component="svg" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" sx={{ width: '100%', height: '100%', display: 'block' }} role="img" aria-label="Produktivitas operator: jam timesheet dan ritase">
        {Array.from({ length: left.ticks + 1 }).map((_, i) => {
          const v = left.step * i;
          return (
            <g key={`g${i}`}>
              <line x1={pad.l} x2={W - pad.r} y1={yL(v)} y2={yL(v)} stroke={grid} strokeWidth="1" />
              <text x={pad.l - 6} y={yL(v) + 4} textAnchor="end" fontSize="12" fill={muted}>{fmtNum(v)} j</text>
            </g>
          );
        })}
        {Array.from({ length: right.ticks + 1 }).map((_, i) => {
          const v = right.step * i;
          return <text key={`r${i}`} x={W - pad.r + 6} y={yR(v) + 4} textAnchor="start" fontSize="12" fill={muted}>{fmtNum(v)}</text>;
        })}
        <text x={pad.l - 6} y={14} textAnchor="end" fontSize="11" fontWeight="700" fill={muted}>Jam timesheet</text>
        <text x={W - pad.r + 6} y={14} textAnchor="start" fontSize="11" fontWeight="700" fill={muted}>Ritase</text>

        {groups.map((g) => (
          <text key={g.label} x={pad.l + slot * g.start + 4} y={pad.t - 8} fontSize="10.5" fontWeight="800" fill={muted}>{g.label}</text>
        ))}
        {breakIndex > 0 && (
          <line data-testid="group-break" x1={pad.l + slot * breakIndex} x2={pad.l + slot * breakIndex} y1={pad.t - 20} y2={pad.t + innerH} stroke={ui.dark ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.4)'} strokeWidth="1.2" />
        )}

        {bars.map((b, i) => {
          let acc = 0;
          return (
            <g key={b.key} onMouseEnter={() => setActive(i)} onMouseLeave={() => setActive(null)} onClick={() => setActive(active === i ? null : i)} style={{ cursor: 'pointer' }}>
              <rect x={pad.l + slot * i} y={pad.t} width={slot} height={innerH} fill={active === i ? (ui.dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)') : 'transparent'} />
              {b.stacks.map((s) => {
                if (!(s.value > 0)) return null;
                const y1 = yL(acc + s.value);
                const h = yL(acc) - y1;
                acc += s.value;
                return <rect key={s.key} x={xC(i) - barW / 2} y={y1} width={barW} height={Math.max(0, h)} fill={s.color} />;
              })}
              {b.total > 0 && (
                <text x={xC(i)} y={yL(b.total) - 5} textAnchor="middle" fontSize={valFs} fontWeight="800" fill={strong}>{fmtNum(b.total, 1)}</text>
              )}
              <g transform={`translate(${xC(i) + 4} ${pad.t + innerH + 12}) rotate(55)`}>
                <text fontSize={nameFs} fontWeight="700" fill={strong}>{b.name}</text>
                <text y={subFs + 2} fontSize={subFs} fill={muted}>{b.sub}</text>
              </g>
            </g>
          );
        })}

        {lines.map((l) => {
          const pts = l.values.map((v, i) => (v === null ? null : [xC(i), yR(v)]));
          const segs = [];
          let cur = [];
          pts.forEach((p) => {
            if (p) cur.push(p);
            else if (cur.length) { segs.push(cur); cur = []; }
          });
          if (cur.length) segs.push(cur);
          const ob = l.key === 'ob';
          return (
            <g key={l.key} pointerEvents="none">
              {segs.map((s, i) => s.length > 1 && (
                <polyline key={i} points={s.map((p) => p.join(',')).join(' ')} fill="none" stroke={l.color} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
              ))}
              {pts.map((p, i) => (p ? <circle key={i} cx={p[0]} cy={p[1]} r="3.8" fill={l.color} stroke={ob ? '#ffffff' : ui.surface} strokeWidth={ob ? 1.6 : 1.2} /> : null))}
            </g>
          );
        })}
      </Box>

      {shown && (
        <Box role="tooltip" sx={{ position: 'absolute', top: '4%', right: '6%', zIndex: 2, maxWidth: '34%', p: '0.7vw', borderRadius: '0.5vw', pointerEvents: 'none', border: '1px solid', borderColor: ui.tones.divider, bgcolor: ui.surface, boxShadow: '0 6px 18px rgba(0,0,0,0.35)' }}>
          <Typography sx={{ fontSize: '0.95vw', fontWeight: 900, lineHeight: 1.3 }}>{shown.row.nama}</Typography>
          <Stack spacing="0.1vw" sx={{ mt: '0.3vw' }}>
            {operatorTooltipLines(shown.row).map(([k, v]) => (
              <Typography key={k} sx={{ fontSize: '0.78vw', lineHeight: 1.4, color: 'text.secondary' }}>
                {k}: <Box component="span" sx={{ color: 'text.primary', fontWeight: 700 }}>{v}</Box>
              </Typography>
            ))}
          </Stack>
        </Box>
      )}
    </Box>
  );
}
