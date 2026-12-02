const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { transform } = require('next/dist/build/swc');

async function loadFile(file, req) {
  const { code } = await transform(fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8'), {
    filename: file, jsc: { parser: { syntax: 'ecmascript' }, target: 'es2022' }, module: { type: 'commonjs' }
  });
  const module = { exports: {} };
  new Function('module', 'exports', 'require', code)(module, module.exports, req || ((n) => require(n)));
  return module.exports;
}
const dir = 'src/views/signages/work-order/';
const read = (f) => fs.readFileSync(path.resolve(__dirname, '..', dir, f), 'utf8');

async function load() {
  const constants = await loadFile(`${dir}utils/workOrderConstants.js`);
  return loadFile(`${dir}utils/workOrderHelpers.js`, (n) => (n.includes('workOrderConstants') ? constants : require(n)));
}

const data = [
  { id: 1, kode_unit: 'U1', items: [
    { id: 11, kode_wo: 'WO-1', status: 'WT' }, { id: 12, kode_wo: 'WO-2', status: 'DONE' },
    { id: 13, kode_wo: 'WO-3', status: 'done' }, { id: 14, kode_wo: 'WO-4', status: 'WS' } ] },
  { id: 2, kode_unit: 'U2', items: [{ id: 21, kode_wo: 'WO-5', status: 'DONE' }, { id: 22, kode_wo: 'WO-6', status: 'WP' }] },
];

test('transformToKanbanData: tanpa kolom DONE dan WO DONE tidak dimuat', async () => {
  const { transformToKanbanData, calculateColumnStats } = await load();
  const k = transformToKanbanData(data);
  assert.deepEqual(Object.keys(k).sort(), ['WP', 'WS', 'WT']);
  const all = Object.values(k).flat().map((w) => w.woNumber).sort();
  assert.deepEqual(all, ['WO-1', 'WO-4', 'WO-6']);
  const s = calculateColumnStats(k);
  assert.equal(s.total, 3);
  assert.equal('DONE' in s, false);
});

test('unit hanya berisi WO DONE menghasilkan daftar kosong', async () => {
  const { transformToKanbanData } = await load();
  const k = transformToKanbanData([{ id: 9, kode_unit: 'U9', items: [{ id: 1, status: 'DONE' }] }]);
  assert.equal(Object.values(k).flat().length, 0);
});

test('UI: tidak ada label Completed/DONE, kolom hanya WT/WP/WS, apiParams exclude_done', () => {
  assert.match(read('index.js'), /exclude_done:\s*1/);
  const c = fs.readFileSync(path.resolve(__dirname, '..', dir, 'utils/workOrderConstants.js'), 'utf8');
  assert.match(c, /COLUMN_ORDER = \["WT", "WP", "WS"\]/);
  for (const f of ['components/WODashboard.js', 'components/StatusColumn.js', 'components/WorkOrderCard.js', 'components/StatusProgressIndicator.js', 'components/WorkOrderList.js', 'components/KanbanBoard.js', 'components/WorkOrderHeader.js']) {
    const s = read(f);
    assert.doesNotMatch(s, /Completed['"<]/, f);
    assert.doesNotMatch(s, /STATUS_LABELS\.DONE|STATUS_COLORS\.DONE|stats\.DONE/, f);
  }
  assert.doesNotMatch(c, /DONE:\s*"Completed"/);
});
