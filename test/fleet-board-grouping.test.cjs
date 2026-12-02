const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { transform } = require('next/dist/build/swc');

async function load() {
  const file = 'src/views/signages/fleet-monitoring/groupFleetBoard.js';
  const { code } = await transform(fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8'), {
    filename: file, jsc: { parser: { syntax: 'ecmascript' }, target: 'es2022' }, module: { type: 'commonjs' }
  });
  const module = { exports: {} };
  new Function('module', 'exports', code)(module, module.exports);
  return module.exports;
}

const u = (kode, pit, ctg, status, kegiatan, pitId) => ({
  equipment_abbr: kode, lokasi_pit_id: pit ? (pitId ?? pit) : null, lokasi_pit_nama: pit, ctgunit: ctg, status, kegiatan_name: kegiatan
});
const count = (groups) => groups.reduce((s, p) => s + p.categories.reduce((s2, c) => s2 + c.statuses.reduce((s3, st) =>
  s3 + (st.kinds ? st.kinds.reduce((s4, k) => s4 + k.units.length, 0) : st.units.length), 0), 0), 0);

const rows = [
  u('DT10', 'Pit B', 'DT', 'standby', 'STANDBY LICIN'),
  u('DT2', 'Pit B', 'DT', 'standby', 'STANDBY SOLAR'),
  u('DT1', 'Pit B', 'DT', 'standby', ' STANDBY SOLAR '),
  u('DT3', 'Pit B', 'DT', 'standby', 'STANDBY ARAHAN'),
  u('DT4', 'Pit B', 'DT', 'standby', ''),
  u('DT5', 'Pit B', 'DT', 'breakdown', null),
  u('DT6', 'Pit B', 'dt', 'beroperasi', 'HAULING'),
  u('EX2', 'Pit B', 'HE', 'breakdown', null),
  u('EX1', 'Pit B', 'HE', 'beroperasi', 'LOADING'),
  u('GR1', 'Pit B', 'GR', 'beroperasi', null),
  u('EX9', 'Pit A', 'HE', 'standby', 'STANDBY AB ARAHAN'),
  u('EX8', 'Pit A', 'HE', null, null),
  u('EX7', 'Pit A', 'HE', 'weird', null),
  u('DT9', null, 'DT', 'beroperasi', null),
  { equipment_abbr: 'DT11', ctgunit: null, equipment_kategori: 'dt', status: 'standby', kegiatan_name: null, lokasi_pit_nama: '' }
];

test('urutan pit alfabet, Tanpa Lokasi paling akhir', async () => {
  const { groupFleetBoard } = await load();
  assert.deepEqual(groupFleetBoard(rows).map((p) => p.name), ['Pit A', 'Pit B', 'Tanpa Lokasi']);
});

test('HE di atas DT, lalu Lainnya', async () => {
  const { groupFleetBoard } = await load();
  const pitB = groupFleetBoard(rows).find((p) => p.name === 'Pit B');
  assert.deepEqual(pitB.categories.map((c) => c.label), ['HE', 'DT', 'Lainnya']);
  assert.deepEqual(pitB.categories.map((c) => c.total), [2, 7, 1]);
  assert.equal(pitB.total, 10);
});

test('urutan status beroperasi -> standby -> breakdown -> Tanpa Status', async () => {
  const { groupFleetBoard } = await load();
  const pitB = groupFleetBoard(rows).find((p) => p.name === 'Pit B');
  assert.deepEqual(pitB.categories[1].statuses.map((s) => s.key), ['beroperasi', 'standby', 'breakdown']);
  const pitA = groupFleetBoard(rows).find((p) => p.name === 'Pit A');
  assert.deepEqual(pitA.categories[0].statuses.map((s) => s.key), ['standby', 'nostatus']);
  assert.deepEqual(pitA.categories[0].statuses[1].units.map((x) => x.equipment_abbr), ['EX7', 'EX8']);
});

test('standby dipecah per jenis: jumlah desc lalu alfabet, trim, kosong -> tanpa jenis', async () => {
  const { groupFleetBoard } = await load();
  const standby = groupFleetBoard(rows).find((p) => p.name === 'Pit B').categories[1].statuses[1];
  assert.deepEqual(standby.kinds.map((k) => [k.label, k.total]), [
    ['STANDBY SOLAR', 2], ['STANDBY ARAHAN', 1], ['STANDBY LICIN', 1], ['Standby (tanpa jenis)', 1]
  ]);
  assert.deepEqual(standby.kinds[0].units.map((x) => x.equipment_abbr), ['DT1', 'DT2']);
  assert.equal(standby.total, 5);
});

test('unit natural sort dan kategori dari equipment_kategori sebagai fallback', async () => {
  const { groupFleetBoard } = await load();
  const none = groupFleetBoard(rows).find((p) => p.name === 'Tanpa Lokasi');
  assert.deepEqual(none.categories.map((c) => c.label), ['DT']);
  assert.equal(none.total, 2);
  const standby = groupFleetBoard(rows).find((p) => p.name === 'Pit B').categories[1].statuses[1];
  assert.equal(standby.kinds.find((k) => k.label === 'STANDBY LICIN').units[0].equipment_abbr, 'DT10');
});

test('jumlah unit terkonservasi, grup kosong tidak ada, input kosong aman', async () => {
  const { groupFleetBoard } = await load();
  const g = groupFleetBoard(rows);
  assert.equal(count(g), rows.length);
  assert.equal(g.reduce((s, p) => s + p.total, 0), rows.length);
  g.forEach((p) => p.categories.forEach((c) => { assert.ok(c.total > 0); c.statuses.forEach((s) => assert.ok(s.total > 0)); }));
  assert.deepEqual(groupFleetBoard([]), []);
  assert.deepEqual(groupFleetBoard(undefined), []);
});

test('pit dengan nama sama tapi id berbeda tidak digabung', async () => {
  const { groupFleetBoard } = await load();
  const g = groupFleetBoard([u('A1', 'Pit X', 'HE', 'standby', null, 1), u('A2', 'Pit X', 'HE', 'standby', null, 2)]);
  assert.equal(g.length, 2);
});

test('nama pit dengan NBSP dinormalisasi dan digabung per id', async () => {
  const { groupFleetBoard } = await load();
  const g = groupFleetBoard([
    u('A1', 'PIT\u00a02C1', 'HE', 'beroperasi', null, 7),
    u('A2', 'PIT  2C1 ', 'HE', 'beroperasi', null, 7),
    { equipment_abbr: 'A3', ctgunit: 'HE', status: 'beroperasi', lokasi_pit_nama: 'pit 2c1' }
  ]);
  assert.equal(g.length, 1);
  assert.equal(g[0].name, 'PIT 2C1');
  assert.equal(g[0].total, 3);
});

test('konservasi jumlah unit', async () => {
  const { groupFleetBoard } = await load();
  assert.equal(count(groupFleetBoard(rows)), rows.length);
  assert.deepEqual(groupFleetBoard([]), []);
});
