const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { transform } = require('next/dist/build/swc');

const root = path.resolve(__dirname, '..');

async function compile(file, jsx = false) {
  return transform(fs.readFileSync(path.join(root, file), 'utf8'), {
    filename: file, jsc: { parser: { syntax: 'ecmascript', jsx }, target: 'es2022' }, module: { type: 'commonjs' }
  });
}

async function load(file) {
  const { code } = await compile(file);
  const mod = { exports: {} };
  const req = (name) => (name === 'moment' ? require('moment') : require(name));
  new Function('module', 'exports', 'require', code)(mod, mod.exports, req);
  return mod.exports;
}

test('PCX utils: qty × harga = subtotal, payload qty/satuan/harga, form dari detail (termasuk baris lama)', async () => {
  const u = await load('src/views/cashier/petty-cash-expenses/utils.js');
  assert.equal(u.parseAmount('1.500.000,50'), 1500000.5);
  assert.equal(u.parseQty('2,5'), 2.5);
  assert.equal(u.lineSubtotal({ qty: '2,5', harga: '12.345,67' }), 30864.18);
  assert.equal(u.lineSubtotal({ qty: '', harga: '1000' }), 0);
  const form = u.formFromDoc({
    bisnis: { id: 3 }, kas: { id: 12 }, division_code: 'M', trx_date: '2026-12-22', uraian: 'Konsumsi',
    lines: [
      { coa_id: 101, uraian: 'Solar', qty: 2.5, satuan: 'liter', harga: 12345.67, amount: 30864.18 },
      { coa_id: 102, uraian: null, qty: 1, satuan: null, harga: 0, amount: 50000 }
    ]
  });
  assert.deepEqual(form.lines[1], { coa_id: '102', uraian: '', qty: '1', satuan: 'unit', harga: '50000' });
  const payload = u.payloadFromForm({ ...form, cabang_id: '' });
  assert.deepEqual(payload.lines[0], { coa_id: '101', uraian: 'Solar', qty: '2.5', satuan: 'liter', harga: '12345.67' });
  assert.equal(payload.cabang_id, null);
});

test('PCX saldo: total > saldo tersedia → tidak bisa diajukan; saldo tidak terbaca tidak dianggap kurang', async () => {
  const u = await load('src/views/cashier/petty-cash-expenses/utils.js');
  const kas = (saldo) => ({ id: 15, saldo });
  assert.deepEqual(u.balanceStatus(kas({ projected: 100000, in_flight: 0, available: 100000 }), 150000),
    { insufficient: true, available: 100000, shortfall: 50000, inFlight: 0 });
  assert.equal(u.balanceStatus(kas({ projected: 150000, available: 150000 }), 150000).insufficient, false);
  // pengajuan lain yang belum diterima mkgkeu mengurangi saldo tersedia
  const r = u.balanceStatus(kas({ projected: 200000, in_flight: 100000, available: 100000 }), 150000);
  assert.deepEqual([r.insufficient, r.shortfall, r.inFlight], [true, 50000, 100000]);
  // be lama tanpa `available` → projected
  assert.equal(u.saldoAvailable({ projected: 5000 }), 5000);
  assert.equal(u.balanceStatus(kas({ projected: -494500 }), 1).shortfall, 494501);
  // pecahan sen tidak membuat selisih semu
  assert.equal(u.balanceStatus(kas({ available: 0.3 }), 0.1 + 0.2).insufficient, false);
  assert.equal(u.balanceStatus(kas(null), 999999).insufficient, false);
  assert.equal(u.balanceStatus(null, 999999).insufficient, false);
});

test('PCX layar (daftar, tabel, filter drawer, form, detail) dapat dikompilasi', async () => {
  for (const f of ['index.js', 'list.js', 'filter.js', 'form.js', 'detail.js', 'parts.js']) {
    const { code } = await compile(`src/views/cashier/petty-cash-expenses/${f}`, true);
    assert.ok(code.length > 100, f);
  }
});

test('ikon menu emptyWallet terdaftar', () => {
  const src = fs.readFileSync(path.join(root, 'src/utils/getMenuIcon.js'), 'utf8');
  assert.match(src, /emptyWallet: EmptyWallet/);
});
