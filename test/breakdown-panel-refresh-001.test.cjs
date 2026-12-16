const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { transform } = require('next/dist/build/swc');

async function loadFile(file, deps = {}) {
  const { code } = await transform(fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8'), {
    filename: file, jsc: { parser: { syntax: 'ecmascript' }, target: 'es2022' }, module: { type: 'commonjs' }
  });
  const module = { exports: {} };
  new Function('module', 'exports', 'require', code)(module, module.exports, (n) => deps[n] || require(n));
  return module.exports;
}

async function load() {
  const mining = await loadFile('src/views/signages/mining-dashboard/miningDashboardTransform.js');
  return loadFile('src/views/signages/breakdown/breakdownPanelTransform.js', {
    '../mining-dashboard/miningDashboardTransform': mining
  });
}

test('AC-04: statusSeriesFor menghasilkan 2 batang HE vs DT berdampingan dari rows.he/rows.dt', async () => {
  const { statusSeriesFor } = await load();
  const series = statusSeriesFor({ labels: ['Menunggu Teknisi', 'Menunggu Part', 'Sedang Dikerjakan', 'Maintenance'], he: [3, 1, 2, 0], dt: [5, 0, 1, 2] });
  assert.deepEqual(series.map((s) => s.name), ['HE', 'DT']);
  assert.deepEqual(series[0].data, [3, 1, 2, 0]);
  assert.deepEqual(series[1].data, [5, 0, 1, 2]);
});

test('statusSeriesFor fail closed: tanpa data mengembalikan array kosong (bukan nol palsu)', async () => {
  const { statusSeriesFor } = await load();
  assert.deepEqual(statusSeriesFor(null), []);
  assert.deepEqual(statusSeriesFor(undefined), []);
});

test('decodeStatusByCategory (AC-03/AC-04): menolak payload tanpa rows.labels/he/dt (fail closed)', async () => {
  const { decodeStatusByCategory } = await load();
  assert.throws(() => decodeStatusByCategory({ diagnostic: { error: false }, rows: { he: [1] } }));
  assert.throws(() => decodeStatusByCategory({ diagnostic: { error: true, message: 'boom' } }));
  const rows = decodeStatusByCategory({ diagnostic: { error: false }, rows: { labels: ['Menunggu Teknisi'], he: [1], dt: [2] } });
  assert.deepEqual(rows.he, [1]);
  assert.deepEqual(rows.dt, [2]);
});

test('decodeTop10Metrics (AC-05): butuh keempat metrik MA/MTTFS/MTTR/MTBS sebagai array', async () => {
  const { decodeTop10Metrics } = await load();
  assert.throws(() => decodeTop10Metrics({ diagnostic: { error: false }, rows: { ma: [] } }));
  const rows = decodeTop10Metrics({ diagnostic: { error: false }, rows: { ma: [], mttfs: [], mttr: [], mtbs: [] } });
  assert.deepEqual(Object.keys(rows).sort(), ['ma', 'mtbs', 'mttfs', 'mttr']);
});

test('decodeTop10Metrics: MTTFS boleh lebih pendek dari 10 (unit tanpa event servis dikecualikan, bukan 0)', async () => {
  const { decodeTop10Metrics } = await load();
  const rows = decodeTop10Metrics({
    diagnostic: { error: false },
    rows: {
      ma: Array.from({ length: 10 }, (_, i) => ({ equipment_id: i, kode: `HE${i}`, value: i })),
      mttfs: [{ equipment_id: 3, kode: 'HE3', value: 48 }],
      mttr: [],
      mtbs: []
    }
  });
  assert.equal(rows.mttfs.length, 1);
  assert.equal(rows.ma.length, 10);
});

test('decodeRootCauseDaily (AC-09): butuh rows.categories + rows.series array (jumlah series tidak di-hardcode)', async () => {
  const { decodeRootCauseDaily } = await load();
  assert.throws(() => decodeRootCauseDaily({ diagnostic: { error: false }, rows: { series: [] } }));
  const rc = decodeRootCauseDaily({
    diagnostic: { error: false },
    rows: { categories: ['2026-12-01'], series: [{ name: 'Menunggu Teknisi (WT)', data: [1] }] }
  });
  assert.deepEqual(rc.categories, ['2026-12-01']);
  assert.equal(rc.series.length, 1);
});

test('decodeDtReadiness (AC-10): butuh rows.categories/series/readiness_pct/unknown', async () => {
  const { decodeDtReadiness } = await load();
  assert.throws(() => decodeDtReadiness({ diagnostic: { error: false }, rows: { categories: ['01'] } }));
  const rd = decodeDtReadiness({
    diagnostic: { error: false },
    rows: {
      categories: ['2026-12-01'],
      series: [{ name: 'Running', data: [1] }, { name: 'Breakdown', data: [1] }],
      unknown: [1],
      readiness_pct: [50]
    }
  });
  assert.deepEqual(rd.categories, ['2026-12-01']);
  assert.deepEqual(rd.unknown, [1]);
  assert.deepEqual(rd.readiness_pct, [50]);
});

test('presentationReducer: go/tick membungkus modulo 7 slide (bukan 3 seperti MINEDASH)', async () => {
  const { presentationReducer, INITIAL_PRESENTATION, SLIDE_COUNT } = await load();
  assert.equal(SLIDE_COUNT, 7);
  let state = presentationReducer(INITIAL_PRESENTATION, { type: 'go', delta: -1 });
  assert.equal(state.index, 6);
  state = presentationReducer({ ...state, index: 6 }, { type: 'go', delta: 1 });
  assert.equal(state.index, 0);
  state = presentationReducer({ running: true, paused: false, countdown: 1, index: 6 }, { type: 'tick' });
  assert.equal(state.index, 0);
  assert.equal(state.countdown, 15);
});

test('firstOfMonthWita/todayWita: format YYYY-MM-DD, firstOfMonth selalu tanggal 01', async () => {
  const { todayWita, firstOfMonthWita } = await load();
  assert.match(todayWita(), /^\d{4}-\d{2}-\d{2}$/);
  assert.match(firstOfMonthWita(), /^\d{4}-\d{2}-01$/);
});
