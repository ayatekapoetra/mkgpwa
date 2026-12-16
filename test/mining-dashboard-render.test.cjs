const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { transform } = require('next/dist/build/swc');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
async function load(relative) {
  const filename = path.resolve(__dirname, '..', relative);
  const { code } = await transform(fs.readFileSync(filename, 'utf8'), { filename, jsc: { parser: { syntax: 'ecmascript', jsx: true }, target: 'es2022', transform: { react: { runtime: 'automatic' } } }, module: { type: 'commonjs' } });
  const imports = {};
  for (const match of code.matchAll(/require\("(\.[^"]+)"\)/g)) {
    imports[match[1]] = await load(path.relative(path.resolve(__dirname, '..'), path.resolve(path.dirname(filename), match[1] + '.js')));
  }
  const module = { exports: {} };
  new Function('module', 'exports', 'require', code)(module, module.exports, (name) => imports[name] || require(name));
  return module.exports;
}
test('slide components render unavailable inventory, survey and barging without invented measurements', async () => {
  const { ProductionSlide, InventorySlide, FuelSlide } = await load('src/views/signages/mining-dashboard/Slides.js');
  const inventory = renderToStaticMarkup(React.createElement(InventorySlide));
  for (const label of ['Stockpile ETO', 'Stockpile EFO', 'Total Stock Ore', 'Daily Ore Barging', 'menunggu fitur input']) assert.ok(inventory.includes(label));
  assert.ok(!inventory.includes('0,00'));
  const production = renderToStaticMarkup(React.createElement(ProductionSlide, { data: { cards: {}, daily: [], cumulative: [] } }));
  assert.ok(production.includes('Survey')); assert.ok(production.includes('Ore Barging'));
  const fuel = renderToStaticMarkup(React.createElement(FuelSlide, { data: { mtd: {}, ratios: {}, mining_composition: [], daily: [], stock_today: { as_of: '2026-12-12' } }, warnings: ['PERINGATAN CAKUPAN'] }));
  assert.ok(fuel.includes('PERINGATAN CAKUPAN')); assert.ok(fuel.includes('2026-12-12')); assert.ok(fuel.includes('Fuel Ratio Barging'));
});
test('Top 3 Excavator/DT paling boros Fuel cards: empty state shows "menunggu fitur input", filled state renders BE order as-is', async () => {
  const { FuelSlide } = await load('src/views/signages/mining-dashboard/Slides.js');
  const emptyHtml = renderToStaticMarkup(React.createElement(FuelSlide, { data: { mtd: {}, ratios: {}, mining_composition: [], daily: [], stock_today: {}, top_boros: { excavator: [], dt: [] } } }));
  assert.ok(emptyHtml.includes('Top 3 Excavator Paling Boros Fuel (MTD)'));
  assert.ok(emptyHtml.includes('Top 3 DT Paling Boros Fuel (MTD)'));
  assert.ok(emptyHtml.includes('- · menunggu fitur input'));
  const topBoros = {
    excavator: [
      { equipment_id: 1, kode: 'EX-01', nama: 'Excavator Satu', liter_mtd: 5200.5 },
      { equipment_id: 2, kode: 'EX-02', nama: 'Excavator Dua', liter_mtd: 4100 },
      { equipment_id: 3, kode: 'EX-03', nama: 'Excavator Tiga', liter_mtd: 3000 }
    ],
    dt: [
      { equipment_id: 11, kode: 'DT-01', nama: 'Dump Truck Satu', liter_mtd: 6800 },
      { equipment_id: 12, kode: 'DT-02', nama: 'Dump Truck Dua', liter_mtd: 5500 },
      { equipment_id: 13, kode: 'DT-03', nama: 'Dump Truck Tiga', liter_mtd: 4200 }
    ]
  };
  const filledHtml = renderToStaticMarkup(React.createElement(FuelSlide, { data: { mtd: {}, ratios: {}, mining_composition: [], daily: [], stock_today: {}, top_boros: topBoros } }));
  // BE already sorts desc; FE must render as-is (no re-sort) — first row stays the largest liter_mtd.
  assert.ok(filledHtml.indexOf('Excavator Satu (EX-01)') < filledHtml.indexOf('Excavator Dua (EX-02)'));
  assert.ok(filledHtml.indexOf('Excavator Dua (EX-02)') < filledHtml.indexOf('Excavator Tiga (EX-03)'));
  assert.ok(filledHtml.indexOf('Dump Truck Satu (DT-01)') < filledHtml.indexOf('Dump Truck Dua (DT-02)'));
  assert.ok(filledHtml.includes('5.200,50 L'));
  assert.ok(filledHtml.includes('6.800,00 L'));
  // Filled Top 3 cards themselves must not show the empty-state note (other unrelated
  // empty metrics on this slide, e.g. Fuel Ratio Barging, legitimately still show it).
  // Layout 15 Des 2026 (koreksi posisi): Top 3 cards now sit to the RIGHT of
  // the Komposisi chart (same row), so they render AFTER it in the DOM.
  assert.ok(filledHtml.indexOf('Komposisi Fuel Mining per Jenis Unit') < filledHtml.indexOf('Top 3 Excavator Paling Boros Fuel (MTD)'));
  const topBorosSection = filledHtml.slice(filledHtml.indexOf('Top 3 Excavator Paling Boros Fuel (MTD)'));
  assert.ok(!topBorosSection.includes('menunggu fitur input'));
  // top_boros missing entirely (defensive) still renders empty-state, not blank/error.
  const missingHtml = renderToStaticMarkup(React.createElement(FuelSlide, { data: { mtd: {}, ratios: {}, mining_composition: [], daily: [], stock_today: {} } }));
  assert.ok(missingHtml.includes('- · menunggu fitur input'));
  // Kontrak BE: top_boros di level atas respons (sejajar fuel), BUKAN di dalam fuel.
  // Dashboard mengoper data.fuel + data.top_boros terpisah; kartu harus terisi dari prop topBoros.
  const contract = JSON.parse(fs.readFileSync(path.resolve(__dirname, 'fixtures/mining-dashboard/MINEDASH-001-final-serialized-synthesized.json'), 'utf8')).rows;
  assert.ok(contract.top_boros && Array.isArray(contract.top_boros.excavator) && Array.isArray(contract.top_boros.dt));
  assert.equal(contract.fuel.top_boros, undefined);
  const wiredHtml = renderToStaticMarkup(React.createElement(FuelSlide, { data: { ...contract.fuel }, topBoros }));
  assert.ok(wiredHtml.includes('Excavator Satu (EX-01)'));
  assert.ok(wiredHtml.includes('Dump Truck Satu (DT-01)'));
  const dashboardSource = fs.readFileSync(path.resolve(__dirname, '../src/views/signages/mining-dashboard/index.js'), 'utf8');
  assert.match(dashboardSource, /<FuelSlide data=\{data\.fuel\} topBoros=\{data\.top_boros\}/);
});
test('final BE fixture renders all slides and persistent Fuel warnings in both themes', async () => {
  const { ThemeProvider, createTheme } = require('@mui/material/styles');
  const fixture = JSON.parse(fs.readFileSync(path.resolve(__dirname, 'fixtures/mining-dashboard/MINEDASH-001-final-serialized-synthesized.json'), 'utf8')).rows;
  const { ProductionSlide, FuelSlide, InventorySlide } = await load('src/views/signages/mining-dashboard/Slides.js');
  const { scopeWarnings, PENYEWA_WARNING } = await load('src/views/signages/mining-dashboard/miningDashboardTransform.js');
  for (const mode of ['light', 'dark']) {
    const render = (Component, props) => renderToStaticMarkup(React.createElement(ThemeProvider, { theme: createTheme({ palette: { mode } }) }, React.createElement(Component, props)));
    assert.ok(render(ProductionSlide, { data: fixture.production }).includes('Kumulatif Ore'));
    assert.ok(render(InventorySlide).includes('menunggu fitur input'));
    const warning = scopeWarnings(fixture, { area: 'MORUT', penyewa: '1' });
    const html = render(FuelSlide, { data: fixture.fuel, warnings: warning });
    assert.ok(html.includes(PENYEWA_WARNING));
    assert.ok(html.includes('semua cabang yang diizinkan'));
    for (const group of ['Excavator', 'Dump Truck', 'Water Truck', 'Vibro', 'Dozer', 'Grader', 'Tower Light', 'Light Vehicle', 'Lainnya']) assert.ok(html.includes(group));
    assert.ok(html.includes('Fuel In: -; Fuel Out: -; Ratio Mining: -'));
    assert.ok(!html.includes('<td style="text-align:center">0,00'));
    // Axis origin is legitimately 0,00; only measurements must stay unavailable.
    assert.equal(render(FuelSlide, { data: structuredClone(fixture.fuel), warnings: warning }).includes(PENYEWA_WARNING), true);
  }
});
test('chart uses gaps, paired bars, accessible exact decimal values and separate ratio axis', async () => {
  const { default: Chart } = await load('src/views/signages/mining-dashboard/MiningChart.js');
  const html = renderToStaticMarkup(React.createElement(Chart, { title: 'Harian', rows: [{ date: '2026-12-01', actual: 1200.5, plan: '-', ratio: 0 }], bars: [{ key: 'actual', label: 'Aktual', color: '#00f' }, { key: 'plan', label: 'Plan', color: '#f00' }], lines: [{ key: 'ratio', label: 'Rasio', color: '#0f0', right: true }], unit: 'MT', rightUnit: '%' }));
  assert.ok(html.includes('1.200,50')); assert.ok(html.includes('Plan: -')); assert.ok(html.includes('Rasio: 0,00')); assert.ok(html.includes('data-axis="right"'));
});
test('fuel composition combo chart: Pareto-sorted bar+line, all 9 units, no table/scrollbar, empty state message', async () => {
  const { FuelCompositionChart } = await load('src/views/signages/mining-dashboard/MiningChart.js');
  const { buildFuelCompositionChart } = await load('src/views/signages/mining-dashboard/miningDashboardTransform.js');
  const emptyHtml = renderToStaticMarkup(React.createElement(FuelCompositionChart, { title: 'Komposisi Fuel Mining per Jenis Unit', items: buildFuelCompositionChart([]), barColor: '#00f', lineColor: '#0a0' }));
  assert.ok(!emptyHtml.includes('<table')); assert.ok(!emptyHtml.includes('overflow:auto')); assert.ok(!emptyHtml.includes('overflow:scroll'));
  assert.ok(emptyHtml.includes('menunggu fitur input'));
  for (const name of ['Excavator', 'Dump Truck', 'Water Truck', 'Vibro', 'Dozer', 'Grader', 'Tower Light', 'Light Vehicle', 'Lainnya']) assert.ok(emptyHtml.includes(name));
  const composition = [
    { key: 'EXCAVATOR', liters: 500, pct: 25, liter_per_mt: 1.2 },
    { key: 'DT', liters: 1500, pct: 75, liter_per_mt: 0.8 },
  ];
  const items = buildFuelCompositionChart(composition);
  const html = renderToStaticMarkup(React.createElement(FuelCompositionChart, { title: 'Komposisi Fuel Mining per Jenis Unit', items, barColor: '#00f', lineColor: '#0a0' }));
  assert.ok(!html.includes('<table'));
  assert.ok(!html.includes('menunggu fitur input'));
  // Pareto order: largest Liter (Dump Truck, 1500) appears before Excavator (500) as an x-axis label.
  // Revisi 15 Des 2026 (50464a0): label sumbu X font 20, satu baris, nama berkurung disingkat
  // (DT/WT/LV/TL); nama lengkap tetap ada di <title> tooltip bar/titik.
  const axisLabels = [...html.matchAll(/font-size="20"[^>]*>([^<]*)</g)].map((m) => m[1]);
  assert.deepEqual(axisLabels, ['DT', 'Excavator', 'WT', 'Vibro', 'Dozer', 'Grader', 'TL', 'LV', 'Lainnya']);
  assert.ok(!html.includes('<tspan'));
  assert.ok(html.includes('<title>Dump Truck (DT): Liter 1.500'));
  assert.ok(!html.includes('rotate(-45'));
  assert.ok(html.includes('data-axis="right"'));
  for (const name of ['Excavator', 'Dump Truck', 'Water Truck', 'Vibro', 'Dozer', 'Grader', 'Tower Light', 'Light Vehicle', 'Lainnya']) assert.ok(html.includes(name));
});
