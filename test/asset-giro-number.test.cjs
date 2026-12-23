'use strict';

// Form Tambah Giro — nomor giro berikutnya untuk mode "per angsuran".
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const src = fs.readFileSync(path.resolve(__dirname, '../src/views/asset-purchases/giro-form.js'), 'utf8');
const start = src.indexOf('export const nextGiroNumber');
const body = src.slice(start, src.indexOf('};', start) + 2).replace('export ', '');
// eslint-disable-next-line no-new-func
const nextGiroNumber = new Function(`${body}; return nextGiroNumber;`)();

test('nomor giro berikutnya: angka akhir +offset, nol depan dipertahankan', () => {
  assert.equal(nextGiroNumber('BG 001234', 0), 'BG 001234');
  assert.equal(nextGiroNumber('BG 001234', 1), 'BG 001235');
  assert.equal(nextGiroNumber('BG 009999', 1), 'BG 010000');
  assert.equal(nextGiroNumber('AB12-X', 2), 'AB14-X');
  assert.equal(nextGiroNumber('ABC', 1), 'ABC-2');
  assert.equal(nextGiroNumber('', 3), '');
});
