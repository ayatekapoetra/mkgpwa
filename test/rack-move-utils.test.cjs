const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { transform } = require('next/dist/build/swc');

async function load() {
  const source = fs.readFileSync(path.resolve(__dirname, '../src/views/warehouse/pindah-rack/utils.js'), 'utf8');
  const { code } = await transform(source, {
    jsc: { parser: { syntax: 'ecmascript' }, target: 'es2022' },
    module: { type: 'commonjs' }
  });
  const module = { exports: {} };
  vm.runInNewContext(code, { module, exports: module.exports, Date, Number, String, Map });
  return module.exports;
}

const oli = { id: 10, kode: 'OLI-15W40', nama: 'Oli', satuan: 'DRUM', stn_pakai: 'LTR', pembagi_pakai: 200 };
const filter = { id: 20, kode: 'FLT-001', nama: 'Filter', satuan: 'PCS', stn_pakai: 'PCS', pembagi_pakai: 1 };

test('satuan pakai dikonversi ke satuan order seperti server; pilihan satuan hanya bila berbeda', async () => {
  const u = await load();
  assert.equal(u.toOrderQty(oli, 50, 'LTR'), 0.25);
  assert.equal(u.toOrderQty(oli, 2, 'DRUM'), 2);
  assert.equal(u.uomOptions(oli).length, 2);
  assert.equal(u.uomOptions(filter).length, 1);
});

test('validasi: rack sama, qty kosong, dan total per rack asal melebihi stok', async () => {
  const u = await load();
  const racks = [{ id: 1, kode: 'A-01', stok: 1 }];
  const line = (patch) => u.createEmptyLine({ barang: oli, rack_from: 1, rack_to: 2, uom: 'LTR', qty: '100', sourceRacks: racks, ...patch });
  assert.equal(u.validateLines([line()]).length, 0);
  assert.match(u.validateLines([line({ rack_to: 1 })])[0], /tidak boleh sama/);
  assert.match(u.validateLines([line({ qty: '' })])[0], /qty harus lebih dari 0/);
  // 150 L + 100 L = 1,25 drum > stok 1 drum di A-01
  const errors = u.validateLines([line({ qty: '150' }), line({ qty: '100', rack_to: 3 })]);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /OLI-15W40 di rack A-01: total dipindah 1.25 melebihi stok 1 \(baris 1, 2\)/);
  assert.match(u.validateLines([])[0], /Minimal satu barang/);
});

test('payload & mode pindah seluruh isi rack', async () => {
  const u = await load();
  const lines = u.linesFromRackContents([{ ...oli, stok: 1.5 }, { ...filter, stok: 0 }], 1, 2, { id: 1, kode: 'A-01' });
  assert.equal(lines.length, 1);
  assert.equal(lines[0].qty, '1.5');
  assert.equal(lines[0].uom, 'DRUM');
  assert.equal(u.validateLines(lines).length, 0);
  const payload = u.buildPayload({ trx_date: '2026-12-05', gudang_id: '5', mode: 'RACK', alasan: ' Tata ulang ', lines });
  assert.deepEqual(JSON.parse(JSON.stringify(payload)), {
    trx_date: '2026-12-05', gudang_id: 5, mode: 'RACK', alasan: 'Tata ulang',
    items: [{ barang_id: 10, rack_from: 1, rack_to: 2, qty: 1.5, uom: 'DRUM', narasi: '' }]
  });
  assert.equal(u.movementLabel('RACK_MOVE_VOID', 'REVERSAL_OUT'), 'Void · keluar dari rack tujuan');
});
