/**
 * Tata letak diagram dokumentasi (fungsi murni, tanpa React). Gambarnya dibuat Diagram.js.
 *
 * Diagram ditulis sebagai data: kotak diletakkan pada kisi kolom × baris, garis disebut dari-ke.
 * Ukuran kotak, jarak, belokan, dan letak tulisan dihitung di sini; checkDiagram memeriksa hasilnya
 * (kotak bertumpuk, garis lewat di belakang kotak, tulisan menutup garis) dan dijalankan test/dokumentasi.test.cjs.
 *
 * { title, desc, lanes?: ["Petugas" | { label, rows }], nodeW?, legend?, note?,
 *   nodes: [{ id, col, row, title, sub?, icon?, kind?, tone?, no?, href? }],
 *   edges: [{ from, to, label?, path?, shift?, fromAt?, toAt?, lift?, labelSide?, labelSeg?, dash?, focus? }] }
 *
 * kind : step (bawaan) | focus (1-2 kotak terpenting) | decision (pertanyaan) | data (catatan/kartu) | external (pihak luar) | state (status dokumen, warnanya dari tone)
 * tone : success | warning | error | info | default
 * path : h, v (lurus) | hv, vh (satu belokan) | hvh, vhv (dua belokan) | over, under (memutar di atas/bawah) | left, right (memutar di samping)
 */

export const GEOMETRY = { nodeW: 172, minH: 52, gapX: 48, gapY: 48, margin: 24, laneLabelW: 100, lanePad: 24, radius: 8, channel: 28, titleSize: 13, subSize: 11.5, labelSize: 11.5, titleLine: 18, subLine: 16, labelH: 20 };
const G = GEOMETRY;

/** Lebar huruf Poppins ASCII 32-126 per 100 px, hasil ukur di peramban. */
const W400 = [27, 30, 29, 84, 62, 76, 74, 16, 45, 45, 49, 68, 20, 55, 21, 48, 63, 32, 58, 59, 63, 63, 64, 55, 63, 63, 21, 26, 56, 72, 54, 52, 101, 67, 61, 77, 71, 51, 50, 78, 69, 25, 53, 60, 43, 86, 70, 79, 58, 79, 61, 59, 54, 68, 68, 98, 62, 58, 54, 42, 66, 42, 63, 73, 26, 68, 68, 61, 68, 62, 33, 68, 64, 25, 25, 52, 25, 103, 64, 64, 68, 68, 37, 52, 36, 64, 56, 82, 48, 56, 46, 46, 29, 46, 52];
const W600 = [24, 35, 36, 89, 65, 83, 78, 20, 49, 49, 52, 67, 25, 58, 26, 49, 65, 36, 57, 60, 66, 64, 64, 55, 64, 63, 26, 32, 58, 74, 57, 54, 105, 72, 64, 77, 72, 53, 53, 77, 72, 28, 57, 66, 46, 90, 74, 79, 61, 79, 64, 61, 58, 70, 71, 102, 69, 64, 58, 50, 76, 50, 68, 79, 27, 68, 68, 60, 68, 62, 35, 68, 66, 28, 28, 58, 28, 105, 66, 64, 68, 68, 40, 55, 39, 66, 60, 84, 54, 61, 48, 51, 31, 51, 59];

export function textWidth(text, size, bold = false) {
  const table = bold ? W600 : W400;
  return ([...String(text)].reduce((sum, ch) => sum + (table[ch.charCodeAt(0) - 32] ?? 75), 0) * size) / 100;
}

export function wrap(text, maxWidth, size, bold) {
  if (!text) return [];
  return String(text).split("\n").flatMap((part) => part.split(" ").reduce((lines, word) => {
    const last = lines.at(-1);
    if (last !== undefined && textWidth(`${last} ${word}`, size, bold) <= maxWidth) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
    return lines;
  }, []));
}

const up4 = (n) => Math.ceil(n / 4) * 4;
const laneList = (d) => (d.lanes || []).map((l) => ({ rows: 1, ...(typeof l === "string" ? { label: l } : l) }));
const SIDES = { h: null, v: null, hv: null, vh: null, hvh: null, vhv: null, over: ["t", "t"], under: ["b", "b"], left: ["l", "l"], right: ["r", "r"] };

function sidesOf(path, a, b) {
  if (SIDES[path]) return SIDES[path];
  const hx = b.col > a.col ? ["r", "l"] : ["l", "r"];
  const vy = b.row > a.row ? ["b", "t"] : ["t", "b"];
  return { h: hx, v: vy, hvh: hx, vhv: vy, hv: [hx[0], vy[1]], vh: [vy[0], hx[1]] }[path];
}

function defaultPath(a, b, nodes) {
  const between = (k, other) => nodes.some((n) => n !== a && n !== b && n[other] === a[other] && n[k] > Math.min(a[k], b[k]) && n[k] < Math.max(a[k], b[k]));
  if (a.row === b.row) return between("col", "row") ? "under" : "h";
  if (a.col === b.col) return between("row", "col") ? "right" : "v";
  return "hv";
}

/** Titik tempel garis pada tiap sisi kotak: garis lurus di tengah, sisanya disebar ke arah tujuannya. */
function assignPorts(edges, size) {
  const groups = new Map();
  for (const e of edges) {
    for (const end of ["from", "to"]) {
      const node = e[end === "from" ? "a" : "b"];
      const other = e[end === "from" ? "b" : "a"];
      const key = `${node.id}:${e[`${end}Side`]}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push({ e, end, node, other, side: e[`${end}Side`] });
    }
  }
  for (const list of groups.values()) {
    const vertical = list[0].side === "l" || list[0].side === "r";
    const open = [];
    let straight = false;
    for (const p of list) {
      const given = p.e[p.end === "from" ? "fromAt" : "toAt"];
      const isStraight = p.e.path === "h" || p.e.path === "v";
      if (isStraight) straight = true;
      if (given !== undefined) p.e[`${p.end}Port`] = given;
      else if (isStraight) p.e[`${p.end}Port`] = p.e.shift || 0;
      else open.push(p);
    }
    const dir = (p) => (vertical ? p.other.row - p.node.row : p.other.col - p.node.col);
    open.sort((p, q) => dir(p) - dir(q));
    const length = vertical ? size(list[0].node).h : size(list[0].node).w;
    if (!straight) {
      const step = Math.min(20, length / (open.length + 1));
      open.forEach((p, i) => { p.e[`${p.end}Port`] = (i - (open.length - 1) / 2) * step; });
    } else {
      const neg = open.filter((p) => dir(p) < 0).reverse();
      const pos = open.filter((p) => dir(p) >= 0);
      const step = vertical ? 14 : 28;
      neg.forEach((p, i) => { p.e[`${p.end}Port`] = -step * (i + 1); });
      pos.forEach((p, i) => { p.e[`${p.end}Port`] = step * (i + 1); });
    }
  }
}

const portPoint = (box, side, at) => ({
  l: [box.x, box.y + box.h / 2 + at], r: [box.x + box.w, box.y + box.h / 2 + at],
  t: [box.x + box.w / 2 + at, box.y], b: [box.x + box.w / 2 + at, box.y + box.h],
}[side]);

function roundedPath(points) {
  const out = [`M${points[0][0]} ${points[0][1]}`];
  for (let i = 1; i < points.length - 1; i++) {
    const [px, py] = points[i - 1], [x, y] = points[i], [nx, ny] = points[i + 1];
    const r = Math.min(G.radius, Math.hypot(x - px, y - py) / 2, Math.hypot(nx - x, ny - y) / 2);
    const back = [x - Math.sign(x - px) * r, y - Math.sign(y - py) * r];
    const ahead = [x + Math.sign(nx - x) * r, y + Math.sign(ny - y) * r];
    out.push(`L${back[0]} ${back[1]}`, `Q${x} ${y} ${ahead[0]} ${ahead[1]}`);
  }
  const last = points.at(-1);
  out.push(`L${last[0]} ${last[1]}`);
  return out.join(" ");
}

export function layoutDiagram(d) {
  const nodeW = d.nodeW || G.nodeW;
  const lanes = laneList(d);
  const byId = new Map(d.nodes.map((n) => [n.id, n]));
  const sizes = new Map(d.nodes.map((n) => {
    const textX = n.icon ? 42 : n.kind === "decision" ? 22 : 14;
    const inner = nodeW - textX - (n.kind === "decision" ? 20 : 12);
    const titleLines = wrap(n.title, inner, G.titleSize, true);
    const subLines = wrap(n.sub, inner, G.subSize, false);
    const h = up4(Math.max(G.minH, 24 + titleLines.length * G.titleLine + (subLines.length ? 2 + subLines.length * G.subLine : 0)));
    return [n.id, { w: nodeW, h, textX, inner, titleLines, subLines }];
  }));
  const size = (n) => sizes.get(n.id);

  const edges = d.edges.map((raw) => {
    const a = byId.get(raw.from), b = byId.get(raw.to);
    if (!a || !b) throw new Error(`Garis ${raw.from} → ${raw.to}: kotak tidak ada`);
    const path = raw.path || defaultPath(a, b, d.nodes);
    const [fromSide, toSide] = sidesOf(path, a, b);
    return { ...raw, a, b, path, fromSide, toSide, labelW: raw.label ? Math.ceil(textWidth(raw.label, G.labelSize, false)) + 12 : 0 };
  });
  // Dua garis lurus bolak-balik antara kotak yang sama digeser supaya tidak bertumpuk.
  for (const e of edges) {
    if (e.shift !== undefined || (e.path !== "h" && e.path !== "v")) continue;
    if (edges.some((o) => o !== e && o.path === e.path && o.from === e.to && o.to === e.from)) e.shift = (e.path === "h" ? e.b.col > e.a.col : e.b.row > e.a.row) ? -12 : 12;
  }

  const colCount = Math.max(...d.nodes.map((n) => n.col)) + 1;
  const rowCount = Math.max(...d.nodes.map((n) => n.row), lanes.reduce((s, l) => s + l.rows, 0) - 1) + 1;
  const gapX = Array.from({ length: Math.max(colCount - 1, 0) }, () => G.gapX);
  for (const e of edges) {
    if (e.path === "h" && Math.abs(e.a.col - e.b.col) === 1 && e.label) {
      const i = Math.min(e.a.col, e.b.col);
      gapX[i] = Math.max(gapX[i], up4(e.labelW + 20));
    }
  }
  const rowH = Array.from({ length: rowCount }, (_, r) => Math.max(G.minH, ...d.nodes.filter((n) => n.row === r).map((n) => size(n).h)));
  const channels = { t: 0, b: 0 };
  const gapY = Array.from({ length: rowCount }, () => 0); // ruang tambahan di atas baris r
  const need = (r, e) => G.channel + 16 * (e.lift || 0) + (e.label ? G.labelH + 12 : 8);
  for (const e of edges) {
    if (e.path === "over") { const r = Math.min(e.a.row, e.b.row); gapY[r] = Math.max(gapY[r], need(r, e)); }
    if (e.path === "under") {
      const r = Math.max(e.a.row, e.b.row) + 1;
      if (r < rowCount) gapY[r] = Math.max(gapY[r], need(r, e));
      else channels.b = Math.max(channels.b, need(r, e) - G.margin + 8);
    }
  }

  const sideRoom = { l: 0, r: 0 };
  for (const e of edges) {
    const room = 28 + 16 * (e.lift || 0) + (e.label ? e.labelW + 8 : 0) - G.margin;
    if (e.path === "left" && Math.min(e.a.col, e.b.col) === 0) sideRoom.l = Math.max(sideRoom.l, room);
    if (e.path === "right" && Math.max(e.a.col, e.b.col) === colCount - 1) sideRoom.r = Math.max(sideRoom.r, room);
  }

  const left = (lanes.length ? G.laneLabelW + 12 : G.margin) + up4(sideRoom.l);
  const colX = [left];
  for (let i = 1; i < colCount; i++) colX[i] = colX[i - 1] + nodeW + gapX[i - 1];
  const width = colX.at(-1) + nodeW + G.margin + up4(sideRoom.r);

  const rowY = [];
  const laneBoxes = [];
  let y = lanes.length ? 0 : G.margin;
  if (lanes.length) {
    let r = 0;
    for (const lane of lanes) {
      const top = y;
      y += G.lanePad;
      for (let k = 0; k < lane.rows; k++, r++) {
        if (k) y += G.gapY;
        y += Math.max(0, gapY[r] - (k ? G.gapY : G.lanePad));
        rowY[r] = y;
        y += rowH[r];
      }
      y += G.lanePad;
      laneBoxes.push({ label: lane.label, lines: wrap(lane.label, G.laneLabelW - 20, 12, true), y: top, h: 0 });
    }
    laneBoxes.forEach((l, i) => { l.h = (laneBoxes[i + 1]?.y ?? y + channels.b) - l.y; });
    y += channels.b;
  } else {
    for (let r = 0; r < rowCount; r++) {
      y += r ? Math.max(G.gapY, gapY[r] + 12) : Math.max(0, gapY[0] - 8);
      rowY[r] = y;
      y += rowH[r];
    }
    y += Math.max(G.margin, channels.b + G.margin);
  }
  const height = up4(y);

  const nodes = d.nodes.map((n) => {
    const s = size(n);
    return { ...n, ...s, x: colX[n.col], y: rowY[n.row] + (rowH[n.row] - s.h) / 2 };
  });
  const box = new Map(nodes.map((n) => [n.id, n]));
  assignPorts(edges, size);

  const laid = edges.map((e) => {
    const from = box.get(e.from), to = box.get(e.to);
    const p = portPoint(from, e.fromSide, e.fromPort), q = portPoint(to, e.toSide, e.toPort);
    let points;
    if (e.path === "h") points = [p, [q[0], p[1]]];
    else if (e.path === "v") points = [p, [p[0], q[1]]];
    else if (e.path === "hv") points = [p, [q[0], p[1]], q];
    else if (e.path === "vh") points = [p, [p[0], q[1]], q];
    else if (e.path === "hvh") {
      const near = e.mid === "to" ? q[0] : p[0];
      const sign = Math.sign(q[0] - p[0]) * (e.mid === "to" ? -1 : 1);
      const x = near + sign * (G.gapX / 2 + 14 * (e.lift || 0));
      points = [p, [x, p[1]], [x, q[1]], q];
    } else if (e.path === "vhv") {
      const near = e.mid === "to" ? q[1] : p[1];
      const sign = Math.sign(q[1] - p[1]) * (e.mid === "to" ? -1 : 1);
      const yy = near + sign * (G.gapY / 2 + 14 * (e.lift || 0));
      points = [p, [p[0], yy], [q[0], yy], q];
    } else if (e.path === "over") {
      const yy = Math.min(rowY[e.a.row], rowY[e.b.row]) - G.channel - 16 * (e.lift || 0);
      points = [p, [p[0], yy], [q[0], yy], q];
    } else if (e.path === "under") {
      const yy = Math.max(rowY[e.a.row] + rowH[e.a.row], rowY[e.b.row] + rowH[e.b.row]) + G.channel + 16 * (e.lift || 0);
      points = [p, [p[0], yy], [q[0], yy], q];
    } else {
      const right = e.path === "right";
      const edge = right ? Math.max(from.x, to.x) + nodeW : Math.min(from.x, to.x);
      const x = edge + (right ? 1 : -1) * (24 + 16 * (e.lift || 0));
      points = [p, [x, p[1]], [x, q[1]], q];
    }
    const segs = points.slice(1).map((pt, i) => ({ x1: points[i][0], y1: points[i][1], x2: pt[0], y2: pt[1], h: points[i][1] === pt[1], len: Math.hypot(pt[0] - points[i][0], pt[1] - points[i][1]) }));
    let label = null;
    if (e.label) {
      const seg = e.labelSeg !== undefined ? segs[e.labelSeg] : segs.reduce((best, s) => (s.h && s.len >= e.labelW && (!best.h || s.len > best.len) ? s : !best.h && !s.h && s.len > best.len ? s : best), segs[0]);
      const mx = (seg.x1 + seg.x2) / 2, my = (seg.y1 + seg.y2) / 2;
      const beside = e.labelSide || (seg.h ? "top" : "right");
      label = {
        text: e.label, w: e.labelW, h: G.labelH,
        x: seg.h ? mx - e.labelW / 2 : beside === "left" ? mx - 6 - e.labelW : mx + 6,
        y: seg.h ? (beside === "bottom" ? my + 6 : my - 6 - G.labelH) : my - G.labelH / 2,
      };
    }
    return { from: e.from, to: e.to, dash: !!e.dash, focus: !!e.focus, points, segs, d: roundedPath(points), label };
  });

  return { width, height, lanes: laneBoxes, nodes, edges: laid };
}

// ---------- pemeriksaan ----------
const overlap = (a, b, pad = 0) => a.x < b.x + b.w + pad && b.x < a.x + a.w + pad && a.y < b.y + b.h + pad && b.y < a.y + a.h + pad;
const segBox = (s) => ({ x: Math.min(s.x1, s.x2), y: Math.min(s.y1, s.y2), w: Math.abs(s.x2 - s.x1), h: Math.abs(s.y2 - s.y1) });

/** Daftar pelanggaran aturan diagram; kosong = boleh dipakai. */
export function checkDiagram(d) {
  const bad = [];
  if (!d.title || d.title.length > 70) bad.push("title wajib, paling panjang 70 huruf");
  if (!d.desc || d.desc.length < 40) bad.push("desc wajib: satu-dua kalimat isi diagram untuk pembaca layar");
  if (d.nodes.length > 9) bad.push(`kotak ${d.nodes.length}, paling banyak 9: pecah jadi dua diagram`);
  if (d.edges.length > 12) bad.push(`garis ${d.edges.length}, paling banyak 12`);
  if (d.nodes.filter((n) => n.kind === "focus").length > 2) bad.push("kind focus paling banyak 2 kotak");
  if (new Set(d.nodes.map((n) => n.id)).size !== d.nodes.length) bad.push("id kotak ganda");
  let L;
  try { L = layoutDiagram(d); } catch (e) { return [...bad, e.message]; }
  if (L.width > 1000) bad.push(`lebar ${L.width}, paling lebar 1000: kurangi kolom atau pendekkan tulisan garis`);
  const name = (e) => `${e.from} → ${e.to}`;
  for (const n of L.nodes) {
    if (n.titleLines.length > 2) bad.push(`${n.id}: judul lebih dari 2 baris`);
    if (n.subLines.length > 3) bad.push(`${n.id}: keterangan lebih dari 3 baris`);
    for (const line of n.titleLines) if (textWidth(line, G.titleSize, true) > n.inner) bad.push(`${n.id}: "${line}" lebih lebar dari kotak`);
    for (const line of n.subLines) if (textWidth(line, G.subSize) > n.inner) bad.push(`${n.id}: "${line}" lebih lebar dari kotak`);
    if (d.nodes.length > 1 && !d.edges.some((e) => e.from === n.id || e.to === n.id)) bad.push(`${n.id}: tidak terhubung garis`);
  }
  L.nodes.forEach((a, i) => L.nodes.slice(i + 1).forEach((b) => { if (overlap(a, b)) bad.push(`kotak ${a.id} dan ${b.id} bertumpuk`); }));
  L.edges.forEach((e, i) => {
    for (const n of L.nodes) {
      e.segs.forEach((s) => {
        const own = n.id === e.from || n.id === e.to;
        const inside = { x: n.x + 2, y: n.y + 2, w: n.w - 4, h: n.h - 4 };
        if (overlap(segBox(s), own ? inside : { x: n.x - 6, y: n.y - 6, w: n.w + 12, h: n.h + 12 })) bad.push(`garis ${name(e)} lewat di belakang kotak ${n.id}`);
      });
      if (e.label && overlap(e.label, n, 2)) bad.push(`tulisan "${e.label.text}" menutup kotak ${n.id}`);
    }
    if (e.segs.some((s) => s.len < 12)) bad.push(`garis ${name(e)}: ada ruas terlalu pendek`);
    if (e.points.some(([x, y]) => x < 4 || y < 4 || x > L.width - 4 || y > L.height - 4)) bad.push(`garis ${name(e)} keluar dari bidang`);
    if (e.label) {
      if (e.label.text.length > 24) bad.push(`tulisan "${e.label.text}" lebih dari 24 huruf`);
      const minX = L.lanes.length ? G.laneLabelW : 4;
      if (e.label.x < minX || e.label.y < 2 || e.label.x + e.label.w > L.width - 2 || e.label.y + e.label.h > L.height - 2) bad.push(`tulisan "${e.label.text}" keluar dari bidang`);
      L.edges.forEach((o) => o.segs.forEach((s) => { if (overlap(segBox(s), e.label)) bad.push(`tulisan "${e.label.text}" menutup garis ${name(o)}`); }));
      L.edges.slice(i + 1).forEach((o) => { if (o.label && overlap(e.label, o.label)) bad.push(`tulisan "${e.label.text}" dan "${o.label.text}" bertumpuk`); });
    }
    L.edges.slice(i + 1).forEach((o) => {
      for (const s of e.segs) for (const t of o.segs) {
        const a = segBox(s), b = segBox(t);
        if (s.h === t.h) { if (overlap(a, b, 11)) bad.push(`garis ${name(e)} dan ${name(o)} terlalu rapat atau bertumpuk`); }
        else if (overlap(a, b)) bad.push(`garis ${name(e)} dan ${name(o)} bersilangan`);
      }
    });
  });
  return [...new Set(bad)];
}
