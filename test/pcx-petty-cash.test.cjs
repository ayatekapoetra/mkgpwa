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

test('PCX utils: nominal format Indonesia, payload & form dari detail', async () => {
  const u = await load('src/views/cashier/petty-cash-expenses/utils.js');
  assert.equal(u.parseAmount('1.500.000,50'), 1500000.5);
  assert.equal(u.parseAmount('150000'), 150000);
  assert.equal(u.parseAmount('12,5'), 12.5);
  const form = u.formFromDoc({ bisnis: { id: 3 }, kas: { id: 12 }, division_code: 'M', trx_date: '2026-12-22', uraian: 'Konsumsi', lines: [{ coa_id: 101, uraian: null, amount: 150000 }] });
  assert.equal(form.kas_id, '12');
  const payload = u.payloadFromForm({ ...form, cabang_id: '' });
  assert.deepEqual(payload.lines, [{ coa_id: '101', uraian: null, amount: '150000.00' }]);
  assert.equal(payload.cabang_id, null);
  assert.equal(payload.division_code, 'M');
});

test('PCX layar (daftar, tabel, filter drawer, form, detail) dapat dikompilasi', async () => {
  for (const f of ['index.js', 'list.js', 'filter.js', 'form.js', 'detail.js']) {
    const { code } = await compile(`src/views/cashier/petty-cash-expenses/${f}`, true);
    assert.ok(code.length > 100, f);
  }
});

test('ikon menu emptyWallet terdaftar', () => {
  const src = fs.readFileSync(path.join(root, 'src/utils/getMenuIcon.js'), 'utf8');
  assert.match(src, /emptyWallet: EmptyWallet/);
});
