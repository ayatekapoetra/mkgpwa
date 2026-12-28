const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { transform } = require('next/dist/build/swc');

// Jam di test = WITA (zona produksi); harus diset sebelum moment/Date dipakai.
process.env.TZ = 'Asia/Makassar';

// utils.js meng-import moment → dimuat lewat swc + require (pola sama dengan daily-activity-unique-operator).
const utils = (async () => {
  const file = path.resolve(__dirname, '../src/views/operational/daily-activity/utils.js');
  const { code } = await transform(fs.readFileSync(file, 'utf8'), {
    filename: file, jsc: { parser: { syntax: 'ecmascript' }, target: 'es2022' }, module: { type: 'commonjs' }
  });
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', code)(mod, mod.exports, require);
  return mod.exports;
})();

test('grouping and serialization preserve source item IDs for in-place realization', async () => {
  const { groupItemsIntoBatches, serializeBatch } = await utils;
  const common = { status: 'beroperasi', start_time: '2026-10-13 07:00:00', finish_time: '2026-10-13 18:00:00', kegiatan_id: '9', material_id: '5' };
  const batches = groupItemsIntoBatches([
    { ...common, id: 101, equipment_id: '10', karyawan_id: '7' },
    { ...common, id: 102, equipment_id: '20', karyawan_id: '8' }
  ]);
  assert.equal(batches.length, 1);
  const payload = serializeBatch(batches[0]);
  assert.deepEqual(payload.item_ids, { 10: 101, 20: 102 });
  assert.deepEqual(payload.equipment_ids, ['10', '20']);
  assert.equal(payload.equipment_assignments['20'].karyawan_id, '8');
  assert.equal(payload.start_time, common.start_time);
});

test('duplicating a batch never reuses persisted source item IDs', async () => {
  const { groupItemsIntoBatches, nextBatch, serializeBatch } = await utils;
  const [batch] = groupItemsIntoBatches([{ id: 101, equipment_id: '10', status: 'beroperasi', start_time: '2026-10-13 07:00:00', finish_time: '2026-10-13 08:00:00' }]);
  const copy = nextBatch(batch);
  assert.deepEqual(serializeBatch(copy).item_ids, {});
  assert.deepEqual(batch.item_ids, { 10: 101 });
  assert.notEqual(copy.equipment_assignments, batch.equipment_assignments);
});

test('rescheduling cloned plans aligns night-shift finish to the following day', async () => {
  const { emptyBatch, moveBatchToSchedule, serializeBatch } = await utils;
  const batch = { ...emptyBatch('beroperasi', '2026-10-12', '1'), item_ids: {} };
  const shifted = moveBatchToSchedule(batch, '2026-10-13', '1', '2');
  const payload = serializeBatch(shifted);
  assert.equal(payload.start_time, '2026-10-13 18:00:00');
  assert.equal(payload.finish_time, '2026-10-14 05:00:00');
});

test('different equipment fuel estimates survive grouping, editing payloads and duplication', async () => {
  const { groupItemsIntoBatches, serializeBatch, nextBatch } = await utils;
  const common = { status: 'beroperasi', start_time: '2026-10-15 07:00:00', finish_time: '2026-10-15 18:00:00', kegiatan_id: '9' };
  const [batch] = groupItemsIntoBatches([
    { ...common, id: 101, equipment_id: '10', fuel_est: '35.50' },
    { ...common, id: 102, equipment_id: '20', fuel_est: '0.00' },
    { ...common, id: 103, equipment_id: '30', fuel_est: null }
  ]);
  const payload = serializeBatch(batch);
  assert.equal(payload.equipment_assignments['10'].fuel_est, '35.50');
  assert.equal(payload.equipment_assignments['20'].fuel_est, '0.00');
  assert.equal(payload.equipment_assignments['30'].fuel_est, null);
  const duplicate = nextBatch(batch);
  duplicate.equipment_assignments['10'].fuel_est = '50.25';
  assert.equal(batch.equipment_assignments['10'].fuel_est, '35.50');
  assert.deepEqual(duplicate.item_ids, {});
});

test('fuel validation permits zero/empty, rejects negatives/excess precision and formats decimal values', async () => {
  const { fuelEstimateError, formatFuelEstimate } = await utils;
  for (const fuel of [0, '', null, undefined, '12.34', '.5', '99999999.99']) assert.equal(fuelEstimateError(fuel), '');
  for (const fuel of [-1, '12.345', '100000000', Infinity, true, 'abc']) assert.notEqual(fuelEstimateError(fuel), '');
  assert.equal(formatFuelEstimate('0.00'), '0,00');
  assert.equal(formatFuelEstimate('35.50'), '35,50');
  assert.equal(formatFuelEstimate(null), '-');
});

// Bug 28 Des 2026 (header 9843): LIST_BY_HEADER mengirim jam sebagai ISO UTC. Form edit dulu memotong teks
// (slice 0..16) → 07:00 WITA terbaca 23:00, lalu Simpan menyimpan 23:00 s.d. 10:00 hari berikutnya.
test('form edit membaca jam ISO UTC dari API sebagai jam WITA', async () => {
  const { groupItemsIntoBatches, alignBatchToOperation, serializeBatch } = await utils;
  const [batch] = groupItemsIntoBatches([{
    id: 1, equipment_id: '10', status: 'beroperasi',
    start_time: '2026-12-27T23:00:00.000Z', finish_time: '2026-12-28T10:00:00.000Z'
  }]);
  assert.equal(batch.start_time, '2026-12-28T07:00');
  assert.equal(batch.finish_time, '2026-12-28T18:00');

  const saved = serializeBatch(alignBatchToOperation(batch, '2026-12-28', '1'));
  assert.equal(saved.start_time, '2026-12-28 07:00:00');
  assert.equal(saved.finish_time, '2026-12-28 18:00:00');
});

test('shift malam dari ISO UTC tetap 18:00 s.d. 06:00 hari berikutnya', async () => {
  const { groupItemsIntoBatches, alignBatchToOperation, serializeBatch } = await utils;
  const [batch] = groupItemsIntoBatches([{
    id: 2, equipment_id: '10', status: 'beroperasi',
    start_time: '2026-12-28T10:00:00.000Z', finish_time: '2026-12-28T22:00:00.000Z'
  }]);
  const saved = serializeBatch(alignBatchToOperation(batch, '2026-12-28', '2'));
  assert.equal(saved.start_time, '2026-12-28 18:00:00');
  assert.equal(saved.finish_time, '2026-12-29 06:00:00');
});

test('jam tanpa zona (YYYY-MM-DD HH:mm:ss) tetap dibaca apa adanya', async () => {
  const { toInputDateTime } = await utils;
  assert.equal(toInputDateTime('2026-12-28 07:30:00'), '2026-12-28T07:30');
  assert.equal(toInputDateTime('2026-12-28T07:30'), '2026-12-28T07:30');
  assert.equal(toInputDateTime(''), '');
  assert.equal(toInputDateTime('bukan tanggal'), '');
});

test('batch kosong shift malam selesai 06:00 hari berikutnya', async () => {
  const { emptyBatch } = await utils;
  const batch = emptyBatch('beroperasi', '2026-12-31', '2');
  assert.equal(batch.start_time, '2026-12-31T18:00');
  assert.equal(batch.finish_time, '2027-01-01T06:00');
});

test('muat rencana terakhir (ISO UTC) dipindah ke shift lain tanpa geser zona', async () => {
  const { groupItemsIntoBatches, moveBatchToSchedule } = await utils;
  const [batch] = groupItemsIntoBatches([{
    id: 3, equipment_id: '10', status: 'beroperasi',
    start_time: '2026-12-27T23:00:00.000Z', finish_time: '2026-12-28T10:00:00.000Z'
  }]);
  const moved = moveBatchToSchedule(batch, '2026-12-29', '1', '2');
  assert.equal(moved.start_time, '2026-12-29T18:00');
  assert.equal(moved.finish_time, '2026-12-30T05:00');
});
