const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { transform } = require('next/dist/build/swc');
async function load(file) {
  const { code } = await transform(fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8'), {
    filename: file, jsc: { parser: { syntax: 'ecmascript', jsx: true }, target: 'es2022', transform: { react: { runtime: 'automatic' } } }, module: { type: 'commonjs' }
  });
  const module = { exports: {} };
  new Function('module', 'exports', 'require', code)(module, module.exports, require);
  return module.exports;
}
const model = () => load('src/views/signages/mining-dashboard/miningDashboardTransform.js');
test('metric formatting preserves unavailable and genuine zero, exactly two Indonesian decimals', async () => {
  const { formatMetric, chartValue } = await model();
  assert.equal(formatMetric(1234.5), '1.234,50');
  assert.equal(formatMetric(0), '0,00');
  for (const value of ['-', null, undefined, NaN, Infinity, '123']) {
    assert.equal(formatMetric(value), '-'); assert.equal(chartValue(value), null);
  }
  assert.equal(chartValue(0), 0);
});
test('line gaps never bridge unavailable points; zero remains a measured point', async () => {
  const { lineSegments } = await model();
  assert.deepEqual(lineSegments([1, '-', 0, 2, null]), [[[0, 1]], [[2, 0], [3, 2]]]);
});
test('persistent Fuel scope warning follows selected penyewa and unmapped area', async () => {
  const { scopeWarnings, PENYEWA_WARNING } = await model();
  const summary = { filters: { fuel_scope: { area_mapping_applied: false, fuel_penyewa_applied: false, warnings: [] } } };
  assert.ok(scopeWarnings(summary, { penyewa: '7', area: 'MORUT' }).includes(PENYEWA_WARNING));
  assert.match(scopeWarnings(summary, { penyewa: 'all', area: 'MORUT' }).join(' '), /semua cabang yang diizinkan/);
  assert.ok(!scopeWarnings(summary, { penyewa: 'all', area: 'all' }).includes(PENYEWA_WARNING));
});
test('slideshow reducer wraps, pauses, stops, and data refresh cannot reset slide', async () => {
  const { presentationReducer: reduce, INITIAL_PRESENTATION: initial } = await model();
  let state = reduce(initial, { type: 'start' });
  for (let i = 0; i < 15; i += 1) state = reduce(state, { type: 'tick' });
  assert.equal(state.index, 1); assert.equal(state.countdown, 15);
  state = reduce(state, { type: 'pause' });
  assert.deepEqual(reduce(state, { type: 'tick' }), state);
  assert.deepEqual(reduce(state, { type: 'refresh' }), state);
  assert.equal(reduce(state, { type: 'go', delta: -2 }).index, 2);
  assert.equal(reduce(state, { type: 'stop' }).running, false);
});
test('summary envelope rejects diagnostic errors and malformed success instead of empty data', async () => {
  const { decodeSummary } = await model();
  assert.throws(() => decodeSummary({ diagnostic: { error: true, message: 'Forbidden' }, rows: {} }), /Forbidden/);
  assert.throws(() => decodeSummary({ rows: {} }), /kontrak/i);
  const rows = { contract_version: 1, production: {}, fuel: {}, inventory: {}, filters: {}, period: {} };
  assert.equal(decodeSummary({ diagnostic: { error: false }, rows }), rows);
});
test('fuel composition chart data: all 9 units always present, sorted Liter DESC (Pareto)', async () => {
  const { buildFuelCompositionChart } = await model();
  const empty = buildFuelCompositionChart([]);
  assert.equal(empty.length, 9);
  assert.deepEqual(empty.map((item) => item.key), ['EXCAVATOR', 'DT', 'WT', 'VIBRO', 'DOZER', 'GRADER', 'TL', 'LV', 'OTHER']);
  assert.ok(empty.every((item) => item.liters === null));
  const composition = [
    { key: 'EXCAVATOR', liters: 500, pct: 25, liter_per_mt: 1.2 },
    { key: 'DT', liters: 1500, pct: 75, liter_per_mt: 0.8 },
    { key: 'WT', liters: '-', pct: '-', liter_per_mt: '-' },
  ];
  const sorted = buildFuelCompositionChart(composition);
  assert.equal(sorted.length, 9);
  assert.deepEqual(sorted.map((item) => item.key).slice(0, 2), ['DT', 'EXCAVATOR']);
  assert.equal(sorted[0].liters, 1500); assert.equal(sorted[0].literPerMt, 0.8);
  // unavailable units sort last but keep stable FUEL_GROUP_NAMES order among themselves
  const unavailableTail = sorted.slice(2).map((item) => item.key);
  assert.deepEqual(unavailableTail, ['WT', 'VIBRO', 'DOZER', 'GRADER', 'TL', 'LV', 'OTHER']);
});
test('route protected by unchanged middleware and Panel Index links new panel', () => {
  const middleware = fs.readFileSync(path.resolve(__dirname, '../middleware.js'), 'utf8');
  assert.ok(!middleware.includes('mining-dashboard'));
  const index = fs.readFileSync(path.resolve(__dirname, '../src/views/signages/panel-index.js'), 'utf8');
  assert.match(index, /href: '\/panel\/mining-dashboard'/);
  assert.ok(fs.existsSync(path.resolve(__dirname, '../src/app/(signageboard)/panel/mining-dashboard/page.js')));
});
