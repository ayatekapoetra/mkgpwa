"use client";

import { alpha, useTheme } from "@mui/material/styles";

import SvgFigure from "./SvgFigure";

/** Ilustrasi berangka untuk panduan: tangki dan tongkat ukur, jalannya stok, dan hari operasional. */

const nf = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 });
const liter = (n) => `${nf.format(n)} L`;
const signed = (n) => `${n < 0 ? "−" : "+"}${nf.format(Math.abs(n))} L`;

function useInk() {
  const { palette } = useTheme();
  const dark = palette.mode === "dark";
  return { text: palette.text.primary, sub: dark ? palette.secondary[400] : palette.secondary.main, border: dark ? palette.secondary.light : palette.secondary[400], paper: palette.background.paper, accent: palette.primary.main, fuel: alpha(palette.primary.main, dark ? 0.35 : 0.18), soft: alpha(palette.secondary.main, dark ? 0.3 : 0.14), warn: palette.warning[dark ? "main" : "dark"] };
}

/**
 * Tangki dengan tongkat ukur: tanks = [{ label, cm, maxCm, liter, sub? }], paling banyak 4.
 * Tinggi solar digambar sesuai cm/maxCm. `between` = tulisan di antara dua tangki, misalnya "+8.000 L".
 */
export function TankLevels({ title, desc, tanks, between = [], note }) {
  const ink = useInk();
  const gap = between.length ? 120 : 56, w = 200, tankH = 150, top = 52;
  const width = 48 + tanks.length * w + (tanks.length - 1) * gap;
  return (
    <SvgFigure title={title} desc={desc} note={note} width={width} height={292}>
      {tanks.map((t, i) => {
        const x = 24 + i * (w + gap), body = x + 30, bw = w - 40;
        const level = Math.max(4, (t.cm / t.maxCm) * (tankH - 8));
        const surface = top + tankH - 4 - level, stick = body + bw * 0.32;
        return (
          <g key={t.label}>
            <text x={body} y={26} fontSize={13} fontWeight={600} fill={ink.text}>{t.label}</text>
            <rect x={body} y={top} width={bw} height={tankH} rx={10} fill={ink.paper} stroke={ink.border} strokeWidth={1.5} />
            <path d={`M${body + 4} ${surface}H${body + bw - 4}V${top + tankH - 12}Q${body + bw - 4} ${top + tankH - 4} ${body + bw - 12} ${top + tankH - 4}H${body + 12}Q${body + 4} ${top + tankH - 4} ${body + 4} ${top + tankH - 12}Z`} fill={ink.fuel} />
            <line x1={body + 4} x2={body + bw - 4} y1={surface} y2={surface} stroke={ink.accent} strokeWidth={1.5} />
            <rect x={stick - 3} y={top - 14} width={6} height={tankH + 10} rx={2} fill={ink.paper} stroke={ink.sub} strokeWidth={1} />
            {Array.from({ length: 7 }, (_, k) => <line key={k} x1={stick - 3} x2={stick + 1} y1={top + tankH - 4 - ((k + 1) * (tankH - 8)) / 8} y2={top + tankH - 4 - ((k + 1) * (tankH - 8)) / 8} stroke={ink.sub} strokeWidth={1} />)}
            <line x1={stick + 3} x2={stick + 12} y1={surface} y2={surface} stroke={ink.accent} strokeWidth={2} />
            <text x={stick + 16} y={surface - 8 < top + 16 ? surface + 18 : surface - 8} fontSize={13} fontWeight={600} fill={ink.accent}>{nf.format(t.cm)} cm</text>
            <text x={body} y={top + tankH + 26} fontSize={15} fontWeight={600} fill={ink.text}>{liter(t.liter)}</text>
            {t.sub ? <text x={body} y={top + tankH + 46} fontSize={11.5} fill={ink.sub}>{t.sub}</text> : null}
            {i < tanks.length - 1 && between[i] ? (
              <g>
                <text x={x + w + gap / 2} y={top + tankH / 2 - 10} fontSize={12.5} fontWeight={600} fill={ink.text} textAnchor="middle">{between[i]}</text>
                <path d={`M${x + w + 8} ${top + tankH / 2}H${x + w + gap + 14}m-7 -5l7 5l-7 5`} fill="none" stroke={ink.sub} strokeWidth={1.5} />
              </g>
            ) : null}
          </g>
        );
      })}
    </SvgFigure>
  );
}

/**
 * Jalannya stok: start = { label, value }, steps = [{ label, value }] (minus = keluar), end = { label }.
 * Nilai akhir dihitung di sini supaya gambar dan angkanya tidak bisa berbeda.
 */
export function StockWalk({ title, desc, start, steps, end, note }) {
  const ink = useInk();
  const levels = steps.reduce((acc, s) => [...acc, acc.at(-1) + s.value], [start.value]);
  const bars = [
    { label: start.label, from: 0, to: start.value, total: true },
    ...steps.map((s, i) => ({ label: s.label, from: levels[i], to: levels[i + 1], delta: s.value })),
    { label: end.label, from: 0, to: levels.at(-1), total: true },
  ];
  const pitch = 128, bw = 76, H = 190, top = 40, base = top + H;
  const max = Math.max(...levels);
  const y = (v) => base - (v / max) * H;
  const width = 32 + bars.length * pitch;
  return (
    <SvgFigure title={title} desc={desc} note={note} width={width} height={base + 56}>
      <line x1={16} x2={width - 16} y1={base} y2={base} stroke={ink.border} strokeWidth={1} />
      {bars.map((b, i) => {
        const x = 16 + i * pitch + (pitch - bw) / 2, hi = y(Math.max(b.from, b.to)), lo = y(Math.min(b.from, b.to));
        const words = b.label.split(" ");
        const cut = words.length > 1 && b.label.length > 15 ? Math.ceil(words.length / 2) : words.length;
        return (
          <g key={i}>
            <rect x={x} y={hi} width={bw} height={Math.max(2, lo - hi)} rx={3} fill={b.total ? ink.fuel : b.delta < 0 ? ink.paper : ink.soft} stroke={b.total ? ink.accent : ink.sub} strokeWidth={b.total ? 1.5 : 1} strokeDasharray={b.delta < 0 ? "4 3" : undefined} />
            {i < bars.length - 1 ? <line x1={x + bw} x2={x + pitch} y1={y(b.to)} y2={y(b.to)} stroke={ink.sub} strokeWidth={1} /> : null}
            <text x={x + bw / 2} y={b.delta < 0 ? lo + 16 : hi - 8} fontSize={12.5} fontWeight={600} fill={ink.text} textAnchor="middle">{b.total ? liter(b.to) : signed(b.delta)}</text>
            <text x={x + bw / 2} y={base + 20} fontSize={11.5} fill={ink.sub} textAnchor="middle">{words.slice(0, cut).join(" ")}</text>
            <text x={x + bw / 2} y={base + 36} fontSize={11.5} fill={ink.sub} textAnchor="middle">{words.slice(cut).join(" ")}</text>
          </g>
        );
      })}
    </SvgFigure>
  );
}

/** Hari operasional 07.00-06.59 WITA: day = "5 Februari", next = "6 Februari", events = [{ hour: 27, label, sub }] (jam 27 = 03.00 besok). */
export function OperationalDay({ title, desc, day, next, events = [], note }) {
  const ink = useInk();
  const width = 920, x0 = 40, x1 = width - 40, y = 96;
  const px = (h) => x0 + ((h - 5) / 28) * (x1 - x0);
  const mark = (h) => `${String(h % 24).padStart(2, "0")}.00`;
  return (
    <SvgFigure title={title} desc={desc} note={note} width={width} height={events.length ? 214 : 150}>
      <rect x={px(7)} y={y - 22} width={px(31) - px(7)} height={44} rx={6} fill={ink.fuel} stroke={ink.accent} strokeWidth={1.5} />
      <text x={(px(7) + px(31)) / 2} y={y + 5} fontSize={13} fontWeight={600} fill={ink.text} textAnchor="middle">{`Hari operasional ${day}`}</text>
      <line x1={px(24)} x2={px(24)} y1={24} y2={y - 46} stroke={ink.sub} strokeWidth={1} strokeDasharray="4 3" />
      <text x={px(24) - 10} y={34} fontSize={11.5} fill={ink.sub} textAnchor="end">{`Tanggal ${day}`}</text>
      <text x={px(24) + 10} y={34} fontSize={11.5} fill={ink.sub}>{`Tanggal ${next}`}</text>
      {[7, 12, 18, 24, 30, 31].map((h) => (
        <text key={h} x={px(h) + (h === 30 ? -8 : h === 31 ? 8 : 0)} y={y - 32} fontSize={11.5} fill={h === 7 || h === 31 ? ink.text : ink.sub} fontWeight={h === 7 || h === 31 ? 600 : 400} textAnchor={h === 24 ? "middle" : h === 31 ? "start" : h === 30 ? "end" : "middle"}>{h === 31 ? "06.59" : mark(h)}</text>
      ))}
      {events.map((e) => (
        <g key={e.label}>
          <circle cx={px(e.hour)} cy={y + 22} r={5} fill={e.tone === "warning" ? ink.warn : ink.accent} stroke={ink.paper} strokeWidth={2} />
          <line x1={px(e.hour)} x2={px(e.hour)} y1={y + 28} y2={y + 46} stroke={ink.sub} strokeWidth={1} />
          <text x={px(e.hour)} y={y + 62} fontSize={12} fontWeight={600} fill={ink.text} textAnchor={e.align || "middle"}>{e.label}</text>
          {(e.sub || "").split("\n").map((line, k) => <text key={k} x={px(e.hour)} y={y + 79 + k * 16} fontSize={11.5} fill={ink.sub} textAnchor={e.align || "middle"}>{line}</text>)}
        </g>
      ))}
    </SvgFigure>
  );
}
