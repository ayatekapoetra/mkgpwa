const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { transform } = require('next/dist/build/swc');

async function load() {
  const file = 'src/views/fuel-management/master/utils.js';
  const { code } = await transform(fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8'), {
    filename: file, jsc: { parser: { syntax: 'ecmascript' }, target: 'es2022' }, module: { type: 'commonjs' }
  });
  const module = { exports: {} };
  new Function('module', 'exports', 'require', code)(module, module.exports, require);
  return module.exports;
}

test('format angka id-ID', async () => {
  const u = await load();
  assert.equal(u.formatNumber(6333.48), '6.333,48');
  assert.equal(u.formatNumber(20000), '20.000');
  assert.equal(u.formatNumber(null), '-');
  assert.equal(u.formatRupiah(126212640), 'Rp 126.212.640');
  assert.equal(u.parseDecimal('6.333,48'), 6333.48);
  assert.equal(u.parseDecimal('87,6'), 87.6);
  assert.equal(u.parseDecimal('87.6'), 87.6);
  assert.equal(u.parseDecimal('20.000'), 20000);
  assert.ok(Number.isNaN(u.parseDecimal('abc')));
  assert.ok(Number.isNaN(u.parseDecimal('')));
});

test('validasi persen R2', async () => {
  const u = await load();
  assert.equal(u.validatePercent('7,5'), '');
  assert.equal(u.validatePercent('0,25'), '');
  assert.ok(u.validatePercent('101'));
  assert.ok(u.validatePercent('-1'));
  assert.ok(u.validatePercent('1,23456'));
  assert.ok(u.validatePercent(''));
});

test('default & reset elemen harga + payload', async () => {
  const u = await load();
  const cfg = u.defaultPriceConfig();
  assert.equal(cfg.ppn_pct, '11');
  assert.equal(cfg.pbbkb_pct, '7,5');
  assert.equal(cfg.pph22_pct, '0,3');
  assert.equal(cfg.iuran_migas_pct, '0,25');
  const changed = u.resetPriceDefaults({ ...cfg, ppn_pct: '10', use_ppn: true });
  assert.equal(changed.ppn_pct, '11');
  assert.equal(changed.use_ppn, true);
  const p = u.priceConfigToPayload({ ...cfg, use_ppn: true, pbbkb_pct: '7,5', use_pbbkb: true });
  assert.equal(p.pbbkb_pct, 7.5);
  assert.equal(p.use_ppn, true);
  assert.equal(p.use_oat, false);
  assert.deepEqual(u.priceChips({ use_ppn: 1, ppn_pct: '11.0000', use_pbbkb: 1, pbbkb_pct: '7.5000', use_rounding: 'Y' }), ['PPN 11%', 'PBBKB 7,5%', 'Bulat']);
});

test('mapping kategori & kolom fuel rate', async () => {
  const u = await load();
  assert.equal(u.categoryFromTipe('dumptruck'), 'DT');
  assert.equal(u.categoryFromTipe('AD'), 'DT');
  assert.equal(u.categoryFromTipe('excavator'), 'HE');
  assert.equal(u.categoryFromTipe(null), 'HE');
  assert.deepEqual(u.rateFieldState('HE'), { liter_per_jam: true, liter_per_ritase: false });
  assert.deepEqual(u.rateFieldState('DT'), { liter_per_jam: false, liter_per_ritase: true });
  assert.ok(u.validateFuelRate({ model: 'X', kategori: 'HE', liter_per_jam: '0' }).liter_per_jam);
  assert.deepEqual(u.validateFuelRate({ model: 'X', kategori: 'DT', liter_per_ritase: '6,5' }), {});
});

test('validasi kalibrasi monoton & kapasitas', async () => {
  const u = await load();
  const ok = [{ cm: '0', liter: '0' }, { cm: '10', liter: '281' }, { cm: '102,5', liter: '5000' }];
  assert.equal(u.validateCalibration(ok, '5000').valid, true);
  assert.equal(u.validateCalibration([{ cm: 1, liter: 1 }], 5000).general, 'Minimal 2 titik kalibrasi');
  const bad = u.validateCalibration([{ cm: 0, liter: 0 }, { cm: 10, liter: 300 }, { cm: 10, liter: 400 }, { cm: 20, liter: 300 }], 5000);
  assert.ok(bad.rowErrors[2]);
  assert.ok(bad.rowErrors[3]);
  const over = u.validateCalibration([{ cm: 0, liter: 0 }, { cm: 10, liter: 6000 }], 5000);
  assert.match(over.rowErrors[1], /melebihi kapasitas/);
});

test('parse tempel Excel', async () => {
  const u = await load();
  const r = u.parsePasteCalibration('cm\tliter\r\n0\t0\r\n10\t281\r\n51,3\t2.500\r\n\r\n40 1890');
  assert.deepEqual(r.rows, [
    { cm: '0', liter: '0' },
    { cm: '10', liter: '281' },
    { cm: '51,3', liter: '2500' },
    { cm: '40', liter: '1890' }
  ]);
  assert.deepEqual(r.skipped, [1]);
});

test('kalkulator tangki LINEAR & TABEL', async () => {
  const u = await load();
  const lin = u.calcLiters({ metode: 'LINEAR', tera_per_cm: '87,6', kapasitas: 20000 }, '72,3');
  assert.equal(lin.liter, 6333.48);
  assert.equal(u.calcLiters({ metode: 'LINEAR', tera_per_cm: 87.6, kapasitas: 20000 }, '500').liter, 20000);
  const cal = [0, 10, 20, 30, 40, 51.3, 60].map((cm, i) => ({ cm, liter: [0, 281, 746, 1295, 1890, 2500, 2985][i] }));
  const t = { metode: 'TABEL', calibrations: cal, kapasitas: 5000 };
  assert.equal(u.calcLiters(t, '45').liter, 2159.91);
  assert.equal(u.calcLiters(t, '999').liter, 2985);
  assert.equal(u.calcLiters(t, '0').liter, 0);
  assert.equal(u.calcLiters(t, '').ok, false);
});

test('validasi tangki & rekanan', async () => {
  const u = await load();
  assert.ok(u.validateTank({ kode: '', nama: '', kapasitas_liter: '', metode: 'LINEAR', tera_per_cm: '' }).kode);
  assert.deepEqual(u.validateTank({ kode: 'T01', nama: 'Tangki', kapasitas_liter: '20.000', metode: 'LINEAR', tera_per_cm: '87,6' }), {});
  assert.ok(u.validateTank({ kode: 'F', nama: 'F', kapasitas_liter: '5000', metode: 'TABEL', calibrations: [] }).calibrations);
  assert.ok(u.validatePartner({ nama: ' ' }).nama);
  assert.equal(u.resolveTab('tangki'), 'tangki');
  assert.equal(u.resolveTab('x'), 'supplier');
});

test('penanda pemasok BBM: bbm / unmarked / other', async () => {
  const u = await load();
  assert.equal(u.pemasokMarkStatus({ coakeu: '21003' }), 'bbm');
  assert.equal(u.pemasokMarkStatus({ coakeu: ' 21003 ' }), 'bbm');
  assert.equal(u.pemasokMarkStatus({ coakeu: '' }), 'unmarked');
  assert.equal(u.pemasokMarkStatus({ coakeu: null }), 'unmarked');
  assert.equal(u.pemasokMarkStatus({ coakeu: '11001' }), 'other');
  assert.match(u.pemasokDisabledReason({ coakeu: '11001' }), /11001/);
  assert.equal(u.pemasokDisabledReason({ coakeu: '' }), '');
  assert.equal(u.pemasokOptionLabel({ kode: 'SP001', nama: 'AKR' }), 'SP001 — AKR');
});

test('getRowId: supplier pakai pemasok_id, tab lain pakai id (regresi D-3)', async () => {
  const { getRowId } = await load();
  assert.equal(getRowId('supplier', { id: 1, pemasok_id: 77 }), 77);
  assert.equal(getRowId('supplier', { pemasok_id: 5 }), 5);
  assert.equal(getRowId('transportir', { id: 3, pemasok_id: 9 }), 3);
  assert.equal(getRowId('tangki', { id: 4 }), 4);
  assert.equal(getRowId('fuel-rate', { id: 6 }), 6);
  assert.equal(getRowId('supplier', {}), undefined);
});
