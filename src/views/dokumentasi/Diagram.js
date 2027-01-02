"use client";

import { useId } from "react";
import Link from "next/link";
import { alpha, useTheme } from "@mui/material/styles";
import { Box, Stack, Typography } from "@mui/material";
import {
  ArchiveBook, Bank, Box1, Buildings2, Calculator, CalendarTick, ChartSquare, ClipboardText, ClipboardTick, Clock, CloseCircle, Convert,
  DocumentDownload, DocumentText, Edit2, Eye, Flag, GasStation, Layer, Lock1, MoneyRecive, Profile2User, ReceiptItem, RotateLeft, Routing2,
  RulerPen, Scan, SearchNormal1, Send2, Setting4, Shop, TickCircle, Trash, Truck, TruckFast, Unlock, User, UserTick, Warning2,
} from "iconsax-react";

import SvgFigure from "./SvgFigure";
import { GEOMETRY as G, layoutDiagram } from "./diagram-layout";

/** Nama ikon yang boleh dipakai di data diagram. */
export const DIAGRAM_ICONS = {
  archive: ArchiveBook, bank: Bank, box: Box1, building: Buildings2, calc: Calculator, calendar: CalendarTick, chart: ChartSquare, form: ClipboardText,
  check: ClipboardTick, clock: Clock, reject: CloseCircle, transfer: Convert, download: DocumentDownload, doc: DocumentText, edit: Edit2, eye: Eye, flag: Flag,
  fuel: GasStation, layer: Layer, lock: Lock1, money: MoneyRecive, users: Profile2User, receipt: ReceiptItem, undo: RotateLeft, route: Routing2, dipstick: RulerPen,
  scan: Scan, search: SearchNormal1, send: Send2, setting: Setting4, shop: Shop, ok: TickCircle, trash: Trash, unit: Truck, truck: TruckFast, unlock: Unlock,
  user: User, approve: UserTick, warning: Warning2,
};

function useInk() {
  const { palette } = useTheme();
  const dark = palette.mode === "dark";
  const over = (color, a) => alpha(color, dark ? a * 1.6 : a);
  return {
    bg: palette.background.default, paper: palette.background.paper, text: palette.text.primary, sub: dark ? palette.secondary[400] : palette.secondary.main,
    line: dark ? palette.secondary[400] : palette.secondary.main, border: dark ? palette.secondary.light : palette.secondary[400], hair: palette.divider,
    accent: palette.primary.main, accentFill: over(palette.primary.main, 0.08), fill: over(palette.secondary.main, 0.08),
    tone: (t) => (palette[t] || palette.secondary)[dark ? "main" : "dark"], toneFill: (t) => over((palette[t] || palette.secondary).main, 0.1),
  };
}

function NodeShape({ n, ink }) {
  const isState = n.kind === "state";
  const stroke = n.kind === "focus" ? ink.accent : isState ? ink.tone(n.tone) : ink.border;
  const fill = { focus: ink.accentFill, data: ink.fill, state: ink.toneFill(n.tone) }[n.kind] || "none";
  const common = { stroke, strokeWidth: n.kind === "focus" || isState ? 1.5 : 1, strokeDasharray: n.kind === "external" ? "5 4" : undefined };
  if (n.kind === "decision") {
    const c = 14;
    const pts = [[n.x + c, n.y], [n.x + n.w - c, n.y], [n.x + n.w, n.y + n.h / 2], [n.x + n.w - c, n.y + n.h], [n.x + c, n.y + n.h], [n.x, n.y + n.h / 2]].map((p) => p.join(",")).join(" ");
    return <polygon points={pts} fill={ink.paper} {...common} />;
  }
  const rect = { x: n.x, y: n.y, width: n.w, height: n.h, rx: isState ? 12 : 6 };
  return <><rect {...rect} fill={ink.paper} /><rect {...rect} fill={fill} {...common} /></>;
}

function Node({ n, ink }) {
  const Icon = DIAGRAM_ICONS[n.icon];
  const textH = n.titleLines.length * G.titleLine + (n.subLines.length ? 2 + n.subLines.length * G.subLine : 0);
  const top = n.y + (n.h - textH) / 2;
  const tint = n.kind === "focus" ? ink.accent : n.kind === "state" ? ink.tone(n.tone) : ink.sub;
  const body = (
    <>
      <NodeShape n={n} ink={ink} />
      {Icon ? <g transform={`translate(${n.x + 13} ${top - 0.5})`}><Icon size={19} color={tint} variant="Bulk" /></g> : null}
      {n.titleLines.map((line, i) => (
        <text key={`t${i}`} x={n.x + n.textX} y={top + 13.5 + i * G.titleLine} fontSize={G.titleSize} fontWeight={600} fill={n.href ? ink.accent : ink.text}>{line}</text>
      ))}
      {n.subLines.map((line, i) => (
        <text key={`s${i}`} x={n.x + n.textX} y={top + n.titleLines.length * G.titleLine + 14 + i * G.subLine} fontSize={G.subSize} fill={ink.sub}>{line}</text>
      ))}
      {n.no ? (
        <>
          <circle cx={n.x} cy={n.y} r={10} fill={ink.accent} />
          <text x={n.x} y={n.y + 4} fontSize={11.5} fontWeight={600} fill="#fff" textAnchor="middle">{n.no}</text>
        </>
      ) : null}
    </>
  );
  return n.href ? <Link href={n.href} aria-label={`Buka panduan ${n.title}`} className="doc-node-link">{body}</Link> : <g>{body}</g>;
}

/** Diagram alur dari data (lihat diagram-layout.js). Warna mengikuti tema terang/gelap mkgapp. */
export default function Diagram({ data }) {
  const ink = useInk();
  const uid = useId().replace(/:/g, "");
  const L = layoutDiagram(data);
  const legend = data.legend ? (
    <Stack component="ul" direction="row" spacing={2} flexWrap="wrap" useFlexGap sx={{ listStyle: "none", m: 0, mt: 1, p: 0 }}>
      {data.legend.map(([tone, text]) => (
        <Stack key={text} component="li" direction="row" spacing={0.75} alignItems="center">
          <Box sx={{ width: 10, height: 10, borderRadius: "3px", bgcolor: tone === "focus" ? ink.accent : ink.tone(tone) }} />
          <Typography variant="caption" color="text.secondary">{text}</Typography>
        </Stack>
      ))}
    </Stack>
  ) : null;
  return (
    <SvgFigure title={data.title} desc={data.desc} note={data.note} width={L.width} height={L.height} legend={legend}
      svgSx={{ "& .doc-node-link:hover rect, & .doc-node-link:focus-visible rect": { stroke: ink.accent, strokeWidth: 2 }, "& a": { outline: "none" } }}>
      <defs>
        {[["a", ink.line], ["f", ink.accent]].map(([k, c]) => (
          <marker key={k} id={`${uid}-${k}`} markerWidth="9" markerHeight="8" refX="8" refY="4" orient="auto" markerUnits="userSpaceOnUse"><polygon points="0 0, 9 4, 0 8" fill={c} /></marker>
        ))}
      </defs>
      {L.lanes.map((l, i) => (
        <g key={l.label}>
          {i ? <line x1={0} x2={L.width} y1={l.y} y2={l.y} stroke={ink.hair} strokeWidth={1} /> : null}
          {l.lines.map((line, k) => (
            <text key={k} x={12} y={l.y + l.h / 2 + 4 + (k - (l.lines.length - 1) / 2) * 16} fontSize={12} fontWeight={600} fill={ink.sub}>{line}</text>
          ))}
        </g>
      ))}
      {L.lanes.length ? <line x1={G.laneLabelW} x2={G.laneLabelW} y1={0} y2={L.height} stroke={ink.hair} strokeWidth={1} /> : null}
      {L.edges.map((e, i) => (
        <path key={i} d={e.d} fill="none" stroke={e.focus ? ink.accent : ink.line} strokeWidth={e.focus ? 1.75 : 1.25} strokeDasharray={e.dash ? "5 4" : undefined} markerEnd={`url(#${uid}-${e.focus ? "f" : "a"})`} />
      ))}
      {L.edges.map((e, i) => (e.label ? (
        <g key={i}>
          <rect x={e.label.x} y={e.label.y} width={e.label.w} height={e.label.h} rx={3} fill={ink.bg} />
          <text x={e.label.x + e.label.w / 2} y={e.label.y + 14} fontSize={G.labelSize} fill={e.focus ? ink.accent : ink.text} textAnchor="middle">{e.label.text}</text>
        </g>
      ) : null))}
      {L.nodes.map((n) => <Node key={n.id} n={n} ink={ink} />)}
    </SvgFigure>
  );
}
