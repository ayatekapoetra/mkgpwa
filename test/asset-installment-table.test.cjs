'use strict';

/** PRD Pembelian Aset v1.1 #15 — parser tabel angsuran leasing (format docs/contoh-table-angsuran.xlsx). */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const load = async () => {
  const source = fs.readFileSync(path.join(__dirname, '../src/views/asset-purchases/installment-table.js'), 'utf8');
  return import(`data:text/javascript,${encodeURIComponent(source)}`);
};

const HEADER = ['No', 'payment Amount', 'Interest', 'Principal', 'Principal Balance'];

// Dua blok berdampingan (kolom pemisah kosong) seperti file contoh.
const rows = [
  [null, 'PT Caterpillar Finance Indonesia', null, null, null, '805-20004655', null, 'PT Caterpillar Finance Indonesia', null, null, null, '805-20004801'],
  [null, ...HEADER, null, ...HEADER],
  // SPLIT: saldo awal 1.000; EMBEDDED: pokok 900 + bunga 100 = 1.000
  [null, 0, null, null, null, 1000, null, 0, null, 100, 900, 1000],
  [null, 1, 'Rp400', 'Rp-', 'Rp400', 600, null, 1, 400, 0, 400, 600],
  [null, 2, 'Rp306', 'Rp6', 'Rp300', 300, null, 2, 300, 0, 300, 300],
  [null, 3, 'Rp303', 'Rp3', 'Rp300', 0, null, 3, 300, 0, 300, 0]
];

const cents = (value) => Math.round(Number(value) * 100);

test('mengenali beberapa kontrak berdampingan beserta nama leasing & nomor kontrak', async () => {
  const { parseInstallmentRows } = await load();
  const blocks = parseInstallmentRows(rows);
  assert.equal(blocks.length, 2);
  assert.deepEqual(blocks.map((b) => [b.provider_name, b.contract_number, b.pattern, b.tenor_months]), [
    ['PT Caterpillar Finance Indonesia', '805-20004655', 'SPLIT', 3],
    ['PT Caterpillar Finance Indonesia', '805-20004801', 'EMBEDDED', 3]
  ]);
});

test('pola SPLIT: bunga per baris apa adanya, Σ pokok = saldo awal', async () => {
  const { parseInstallmentRows } = await load();
  const [split] = parseInstallmentRows(rows);
  assert.equal(split.principal_amount, '1000.00');
  assert.equal(split.total_interest, '9.00');
  assert.deepEqual(split.installments.map((r) => [r.principal_amount, r.interest_amount, r.balance_after]), [
    ['400.00', '0.00', '600.00'], ['300.00', '6.00', '300.00'], ['300.00', '3.00', '0.00']
  ]);
  assert.equal(split.estimated_rate, 12); // 6/600 per bulan × 12
});

test('pola EMBEDDED: total bunga dialokasikan proporsional, Σ pokok = pokok kontrak persis', async () => {
  const { parseInstallmentRows } = await load();
  const [, embedded] = parseInstallmentRows(rows);
  assert.equal(embedded.principal_amount, '900.00');
  assert.equal(embedded.total_interest, '100.00');
  const sumPrincipal = embedded.installments.reduce((s, r) => s + cents(r.principal_amount), 0);
  const sumInterest = embedded.installments.reduce((s, r) => s + cents(r.interest_amount), 0);
  assert.equal(sumPrincipal, 90000);
  assert.equal(sumInterest, 10000);
  assert.deepEqual(embedded.installments.map((r) => r.total_due), ['400.00', '300.00', '300.00']);
});

test('toCents memahami format Rp, ribuan koma/titik, dan Rp-', async () => {
  const { toCents } = await load();
  assert.equal(toCents('Rp4,982,000,000'), 498200000000);
  assert.equal(toCents('Rp1.234.567,89'), 123456789);
  assert.equal(toCents('Rp-'), 0);
  assert.equal(toCents(147851098.95), 14785109895);
});

test('tabel tanpa header yang dikenali menghasilkan nol blok', async () => {
  const { parseInstallmentRows } = await load();
  assert.deepEqual(parseInstallmentRows([['a', 'b'], [1, 2]]), []);
});

test('rupiah penuh: pokok dibulatkan ke atas, bunga = tagihan − pokok (tagihan per baris tetap)', async () => {
  const { parseInstallmentRows } = await load();
  const [block] = parseInstallmentRows([
    [null, 'PT Leasing', null, null, null, 'K-1'],
    [null, ...HEADER],
    [null, 0, null, null, null, 289875696.40],
    [null, 1, 190134000, 45196151.80, 144937848.20, 144937848.20],
    [null, 2, 190134000, 45196151.80, 144937848.20, 0]
  ]);
  assert.deepEqual(block.errors, []);
  assert.deepEqual(block.installments.map((r) => [r.principal_amount, r.interest_amount, r.total_due]), [
    ['144937849.00', '45196151.00', '190134000.00'],
    ['144937849.00', '45196151.00', '190134000.00']
  ]);
  assert.equal(block.principal_amount, '289875698.00');
});
