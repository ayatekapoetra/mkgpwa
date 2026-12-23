'use strict';

// Fitur aset — nilai Rupiah tampil tanpa sen, dibulatkan ke atas (407.576.999,14 → 407.577.000).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const src = fs.readFileSync(path.resolve(__dirname, '../src/views/asset-purchases/presentation.js'), 'utf8');
const pick = (name, end) => { const start = src.indexOf(`export const ${name}`); return src.slice(start, src.indexOf(end, start) + end.length).replace('export ', ''); };
// eslint-disable-next-line no-new-func
const { ceilRupiah, money } = new Function(`${pick('ceilRupiah', '\n};')}\n${pick('money', ');\n')}\nreturn { ceilRupiah, money };`)();
const plain = (text) => text.replace(/\s/g, ' ');

test('ceilRupiah: sen dibulatkan ke atas, sisa float diabaikan, negatif menjauhi nol', () => {
  assert.equal(ceilRupiah('407576999.14'), 407577000);
  assert.equal(ceilRupiah('190134000.00'), 190134000);
  assert.equal(ceilRupiah(300000000.0000001), 300000000);
  assert.equal(ceilRupiah('1.10'), 2);
  assert.equal(ceilRupiah(-0.14), -1);
  assert.equal(ceilRupiah(null), 0);
});

test('money: IDR tanpa sen (dibulatkan ke atas); mata uang lain tetap 2 desimal', () => {
  assert.equal(plain(money('407576999.14')), 'Rp 407.577.000');
  assert.equal(plain(money('144937848.20')), 'Rp 144.937.849');
  assert.equal(plain(money(0)), 'Rp 0');
  assert.match(plain(money('10.5', 'USD')), /10,50/);
});
