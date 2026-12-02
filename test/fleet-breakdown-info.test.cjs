const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { transform } = require('next/dist/build/swc');

async function loadFile(file) {
  const { code } = await transform(fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8'), {
    filename: file, jsc: { parser: { syntax: 'ecmascript' }, target: 'es2022' }, module: { type: 'commonjs' }
  });
  const module = { exports: {} };
  new Function('module', 'exports', 'require', code)(module, module.exports, require);
  return module.exports;
}
const dir = 'src/views/signages/fleet-monitoring/';
const load = async () => ({
  ...(await loadFile(`${dir}breakdownInfo.js`)),
  ...(await loadFile(`${dir}groupFleetBoard.js`)),
  ...(await loadFile(`${dir}slides.js`))
});

const MIN = 60000;
const HOUR = 60 * MIN;

test('formatBdDuration: m, j m, hari j', async () => {
  const { formatBdDuration } = await load();
  assert.equal(formatBdDuration(0), '0m');
  assert.equal(formatBdDuration(45 * MIN), '45m');
  assert.equal(formatBdDuration(59 * MIN + 59000), '59m');
  assert.equal(formatBdDuration(HOUR), '1j 0m');
  assert.equal(formatBdDuration(10 * HOUR + 20 * MIN), '10j 20m');
  assert.equal(formatBdDuration(24 * HOUR), '1 hari 0j');
  assert.equal(formatBdDuration(3 * 24 * HOUR + 2 * HOUR + 30 * MIN), '3 hari 2j');
  assert.equal(formatBdDuration(-5 * MIN), '0m');
  assert.equal(formatBdDuration(undefined), '0m');
});

test('getBreakdownInfo: hanya untuk breakdown dengan bd_since + label', async () => {
  const { getBreakdownInfo } = await load();
  const now = Date.parse('2026-12-02T10:00:00Z');
  const base = { status: 'breakdown', bd_since: '2026-12-02T00:00:00Z', bd_status_label: 'WAITING PART', bd_issue: 'Hose bocor' };
  const info = getBreakdownInfo(base, now);
  assert.equal(info.line, 'WAITING PART · 10j 0m');
  assert.equal(info.issue, 'Hose bocor');
  assert.equal(getBreakdownInfo({ ...base, bd_issue: null }, now).issue, '');
  assert.equal(getBreakdownInfo({ status: 'breakdown' }, now), null);
  assert.equal(getBreakdownInfo({ ...base, bd_status_label: '' }, now), null);
  assert.equal(getBreakdownInfo({ ...base, bd_since: 'bukan-tanggal' }, now), null);
  assert.equal(getBreakdownInfo({ ...base, status: 'standby' }, now), null);
  assert.equal(getBreakdownInfo(null, now), null);
});

test('buildBreakdownTooltip: model, sejak, status, keluhan, lokasi', async () => {
  const { getBreakdownInfo, buildBreakdownTooltip } = await load();
  const item = { status: 'breakdown', equipment_model: 'PC2000', bd_since: '2026-12-01T00:00:00Z', bd_status_label: 'IN PROGRESS', bd_issue: 'Mesin overheat panjang sekali' };
  const info = getBreakdownInfo(item, Date.parse('2026-12-02T00:30:00Z'));
  const lines = buildBreakdownTooltip(item, info, { unitCode: 'PC 09 (1278)', location: 'Pit 1' }).split('\n');
  assert.equal(lines[0], 'PC 09 (1278) · PC2000');
  assert.match(lines[1], /^Breakdown sejak .+ \(1 hari 0j\)$/);
  assert.equal(lines[2], 'Status perbaikan: IN PROGRESS');
  assert.equal(lines[3], 'Keluhan: Mesin overheat panjang sekali');
  assert.equal(lines[4], 'Lokasi: Pit 1');
});

test('groupHasDailyBreakdown: hanya bila ada bd_source daily_breakdown', async () => {
  const { groupHasDailyBreakdown } = await load();
  assert.equal(groupHasDailyBreakdown({ units: [{ bd_source: 'daily_activity' }, {}] }), false);
  assert.equal(groupHasDailyBreakdown({ units: [{ bd_source: 'daily_activity' }, { bd_source: 'daily_breakdown' }] }), true);
  assert.equal(groupHasDailyBreakdown({ kinds: [{ units: [{}] }, { units: [{ bd_source: 'daily_breakdown' }] }] }), true);
  assert.equal(groupHasDailyBreakdown(null), false);
});

test('paginasi: tanpa isTall hasil identik; dengan isTall baris breakdown memakan tinggi lebih', async () => {
  const { groupFleetBoard, paginatePit } = await load();
  const mk = (i, bd) => ({ equipment_kode: `DT ${i}`, lokasi_pit_id: 1, lokasi_pit_nama: 'Pit 1', ctgunit: 'DT', status: 'breakdown', bd_since: bd ? '2026-12-02T00:00:00Z' : undefined, bd_status_label: bd ? 'WAITING PART' : undefined });
  const units = Array.from({ length: 40 }, (_, i) => mk(i + 1, true));
  const pit = groupFleetBoard(units)[0];
  const isTall = (u) => Boolean(u.bd_since);
  const plain = paginatePit(pit, { cols: 10, capacityRows: 6 });
  const same = paginatePit(pit, { cols: 10, capacityRows: 6, isTall, tallExtra: 0 });
  assert.deepEqual(same, plain);
  const tall = paginatePit(pit, { cols: 10, capacityRows: 6, isTall, tallExtra: 0.4 });
  assert.ok(tall.length >= plain.length);
  assert.equal(tall.reduce((n, p) => n + p.sections.reduce((m, s) => m + s.units.length, 0), 0), 40);
  // kapasitas 3 baris: 4 baris breakdown (tinggi 1.4 + header) tidak muat satu halaman
  const small = paginatePit(pit, { cols: 10, capacityRows: 3, isTall, tallExtra: 0.4 });
  const smallPlain = paginatePit(pit, { cols: 10, capacityRows: 3 });
  assert.ok(small.length > smallPlain.length);
  // kotak non-breakdown tidak terpengaruh
  const none = groupFleetBoard(Array.from({ length: 40 }, (_, i) => mk(i + 1, false)))[0];
  assert.deepEqual(paginatePit(none, { cols: 10, capacityRows: 3, isTall, tallExtra: 0.4 }), paginatePit(none, { cols: 10, capacityRows: 3 }));
});
