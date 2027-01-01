// FUEL-ACC-001 §15: helper tampilan Pelunasan BBM Afiliasi (utils pelunasan-bbm-afiliasi).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { transform } = require('next/dist/build/swc');

const root = path.resolve(__dirname, '..');
const VIEW = 'src/views/cashier/pelunasan-bbm-afiliasi';

async function load(file, deps = {}) {
  const { code } = await transform(fs.readFileSync(path.join(root, file), 'utf8'), {
    filename: file, jsc: { parser: { syntax: 'ecmascript' }, target: 'es2022' }, module: { type: 'commonjs' }
  });
  const mod = { exports: {} };
  const req = (name) => deps[name] || (name === 'moment' ? require(path.join(root, 'node_modules/moment')) : require(name));
  new Function('module', 'exports', 'require', code)(mod, mod.exports, req);
  return mod.exports;
}
const loadUtils = async () => load(`${VIEW}/utils.js`, { '../transfer-bank-kas/utils': await load('src/views/cashier/transfer-bank-kas/utils.js') });

const PAIR = {
  debtor_company: 'MKG', creditor_company: 'MTK', sisa: 400000780.75,
  periods: [{ period: '2026-10', total: 150000480.5, settled: 0, pending: 0, sisa: 150000480.5 }, { period: '2026-11', total: 250000300.25, settled: 0, pending: 0, sisa: 250000300.25 }]
};
const bank = (over = {}) => ({ id: 1, name: 'Bank MKG', saldo: 500000000, submittable: true, ...over });
const RENT = { faktur_id: 7, number: 'INV-1', date: '2026-12-05', receivable_net: 21800000, pph_left: 400000, max: 21800000, ready: true, reasons: [] };
const NOW = '2026-12-31';
const state = (items, key) => items.find((i) => i.key === key)?.state;

test('bulan: label Indonesia & akhir bulan (Februari kabisat)', async () => {
  const u = await loadUtils();
  assert.equal(u.periodLabel('2026-10'), 'Oktober 2026');
  assert.equal(u.periodLabel(''), '—');
  assert.equal(u.periodEnd('2028-02'), '2028-02-29');
});

test('bulan terbuka: yang lunas disembunyikan, yang menunggu persetujuan tetap tampil', async () => {
  const u = await loadUtils();
  const pair = { periods: [{ period: '2026-10', sisa: 0, pending: 0 }, { period: '2026-11', sisa: 0, pending: 5 }, { period: '2026-12', sisa: 0.01, pending: 0 }] };
  assert.deepEqual(u.openPeriods(pair).map((p) => p.period), ['2026-11', '2026-12']);
});

test('isi otomatis dari bulan terlama, tidak melebihi sisa maupun batas invoice', async () => {
  const u = await loadUtils();
  assert.deepEqual(u.allocateOldest([...PAIR.periods].reverse()), { '2026-10': '150000480.5', '2026-11': '250000300.25' });
  assert.deepEqual(u.allocateOldest(PAIR.periods, 150000481), { '2026-10': '150000480.5', '2026-11': '0.5' });
  assert.deepEqual(u.allocateOldest(PAIR.periods, 0), {});
  assert.deepEqual(u.allocateOldest([{ period: '2026-10', sisa: -5 }]), {});
});

test('total memakai sen bulat; bulan kosong/nol tidak ikut terkirim', async () => {
  const u = await loadUtils();
  assert.equal(u.linesTotal({ a: '0,1', b: '0.2' }), 0.3);
  assert.equal(u.linesTotal({ '2026-10': '150.000.480,50', '2026-11': '100000000' }), 250000480.5);
  const body = u.payloadFromForm({ ...u.emptyForm(), debtor_company: 'MKG', creditor_company: 'MTK', debtor_bank_id: '1', creditor_bank_id: '6', faktur_id: '7', fee_amount: '6.500', fee_coa_id: '38', lines: { '2026-11': '1.000', '2026-10': '', '2026-09': '0' } });
  assert.deepEqual(body.lines, [{ period: '2026-11', amount: '1000.00' }]);
  assert.deepEqual([body.fee_amount, body.fee_coa_id, body.faktur_id], ['6500.00', '38', null]);
});

test('payload potong sewa tidak membawa rekening & biaya admin', async () => {
  const u = await loadUtils();
  const body = u.payloadFromForm({ ...u.emptyForm(), method: 'POTONG_SEWA', faktur_id: '7', debtor_bank_id: '1', creditor_bank_id: '6', fee_amount: '6500', fee_coa_id: '38', lines: { '2026-10': '1000' } });
  assert.deepEqual([body.faktur_id, body.debtor_bank_id, body.creditor_bank_id, body.fee_amount, body.fee_coa_id], ['7', null, null, '0.00', null]);
});

test('nilai yang tidak terbaca dikenali, bukan dianggap nol', async () => {
  const u = await loadUtils();
  assert.deepEqual(['', '0', '0,00', '1.000', '12,5'].map(u.unreadable), [false, false, false, false, false]);
  assert.deepEqual(['100000100.000.000', '1,2,3', '.'].map(u.unreadable), [true, true, false]);
  const items = u.readiness({ values: { ...u.emptyForm(), settlement_date: NOW, lines: { '2026-11': '100000100.000.000' } }, pair: PAIR, now: NOW });
  assert.equal(state(items, 'lines'), 'error');
});

test('PPh sewa ikut hanya bila invoice lunas (selisih < Rp1)', async () => {
  const u = await loadUtils();
  assert.equal(u.rentPph(RENT, 21800000), 400000);
  assert.equal(u.rentPph(RENT, 21799999.01), 400000);
  assert.equal(u.rentPph(RENT, 21799999), 0);
  assert.equal(u.rentPph(RENT, 0), 0);
  assert.equal(u.rentPph(null, 21800000), 0);
});

test('tanggal: tidak sebelum akhir bulan BBM terakhir / tanggal invoice, tidak melewati hari ini', async () => {
  const u = await loadUtils();
  const lines = [{ period: '2026-10' }, { period: '2026-11' }];
  assert.match(u.dateProblem({ date: '2026-11-29', lines, now: NOW }), /30 Nov 2026/);
  assert.equal(u.dateProblem({ date: '2026-11-30', lines, now: NOW }), null);
  assert.match(u.dateProblem({ date: '2026-12-04', lines, rentDate: '2026-12-05', now: NOW }), /tanggal invoice sewa/);
  assert.match(u.dateProblem({ date: '2027-01-01', lines, now: NOW }), /hari ini/);
  assert.match(u.dateProblem({ date: '', lines, now: NOW }), /Isi tanggal/);
});

test('perkiraan jurnal seimbang di kedua PT untuk kedua cara', async () => {
  const u = await loadUtils();
  const total = (j, side) => u.sum(j.lines.map((l) => l[side]));
  const paid = u.journalPreview({ method: 'BAYAR', debtor: 'MKG', creditor: 'MTK', amount: 250000480.5, fee: 6500, debtorBankName: 'Bank MKG', creditorBankName: 'Bank MTK', feeCoaName: 'Biaya Adm Bank' });
  assert.deepEqual(paid.map((j) => j.key), ['MKG', 'MTK']);
  assert.deepEqual(paid.map((j) => [total(j, 'debit'), total(j, 'credit')]), [[250006980.5, 250006980.5], [250000480.5, 250000480.5]]);
  const rent = u.journalPreview({ method: 'POTONG_SEWA', debtor: 'MKG', creditor: 'MTK', amount: 21800000, fee: 6500, pph: 400000, journalNos: { MKG: 'JU-1' } });
  assert.deepEqual(rent.map((j) => [total(j, 'debit'), total(j, 'credit')]), [[22200000, 22200000], [21800000, 21800000]]);
  assert.deepEqual(rent.map((j) => j.when), ['JU-1', 'saat disetujui']);
  assert.deepEqual(u.journalPreview({ method: 'BAYAR', debtor: 'MKG', creditor: 'MTK', amount: 0 }), []);
});

test('kesiapan Dibayar: rekening belum dipetakan menghalangi, saldo kurang hanya peringatan', async () => {
  const u = await loadUtils();
  const values = { ...u.emptyForm(), settlement_date: NOW, fee_amount: '6500', lines: { '2026-10': '1000000' } };
  let items = u.readiness({ values, pair: PAIR, debtorBank: bank({ saldo: 1000000 }), creditorBank: bank({ name: 'Bank MTK' }), now: NOW });
  assert.deepEqual(['lines', 'date', 'banks', 'fee-coa', 'proof', 'saldo'].map((k) => state(items, k)), ['ok', 'ok', 'ok', 'todo', 'todo', 'warn']);
  items = u.readiness({ values: { ...values, lines: { '2026-10': '150000480,51' } }, pair: PAIR, debtorBank: bank(), creditorBank: bank({ submittable: false }), proofCount: 1, now: NOW });
  assert.deepEqual(['lines', 'banks', 'proof'].map((k) => state(items, k)), ['error', 'error', 'ok']);
});

test('kesiapan Potong sewa: invoice belum siap / melebihi sisa menghalangi, bukti tidak wajib', async () => {
  const u = await loadUtils();
  const values = { ...u.emptyForm(), method: 'POTONG_SEWA', settlement_date: NOW, lines: { '2026-10': '21800000' } };
  assert.equal(state(u.readiness({ values, pair: PAIR, rent: null, now: NOW }), 'rent'), 'todo');
  const ready = u.readiness({ values, pair: PAIR, rent: RENT, now: NOW });
  assert.ok(ready.every((i) => i.state === 'ok'));
  assert.equal(ready.some((i) => i.key === 'proof'), false);
  assert.equal(state(u.readiness({ values, pair: PAIR, rent: { ...RENT, max: 21799999.99 }, now: NOW }), 'rent'), 'error');
  assert.equal(state(u.readiness({ values, pair: PAIR, rent: { ...RENT, ready: false, reasons: ['x'] }, now: NOW }), 'rent'), 'error');
});

test('draf → form → payload tidak mengubah isi', async () => {
  const u = await loadUtils();
  const doc = { method: 'BAYAR', debtor: { code: 'MKG', bank: { id: 1 } }, creditor: { code: 'MTK', bank: { id: 6 } }, settlement_date: '2026-12-30', fee_amount: 6500, fee_coa: { id: 38 }, rent: null, reference: 'TRF-1', narration: null, lines: [{ period: '2026-10', amount: 150000480.5 }] };
  assert.deepEqual(u.payloadFromForm(u.formFromDoc(doc)), {
    method: 'BAYAR', debtor_company: 'MKG', creditor_company: 'MTK', settlement_date: '2026-12-30', debtor_bank_id: '1', creditor_bank_id: '6', fee_amount: '6500.00', fee_coa_id: '38', faktur_id: null, reference: 'TRF-1', narration: null,
    lines: [{ period: '2026-10', amount: '150000480.50' }]
  });
});

test('tahapan & status jurnal', async () => {
  const u = await loadUtils();
  const states = (doc) => u.statusSteps(doc).map((s) => s.state).join(',');
  assert.equal(states({ status: 'DRAFT' }), 'done,current,todo');
  // Pernah diajukan lalu dikembalikan: submitted_at masih terisi, tetapi langkahnya terbuka lagi.
  assert.equal(states({ status: 'DRAFT', submitted_at: 'x' }), 'done,current,todo');
  assert.equal(states({ status: 'DIAJUKAN', submitted_at: 'x' }), 'done,done,current');
  assert.equal(states({ status: 'DISETUJUI', approved_at: 'x' }), 'done,done,done');
  assert.equal(states({ status: 'DIBATALKAN', approved_at: 'x' }), 'done,done,done,error');
  assert.equal(states({ status: 'DIBATALKAN' }), 'done,skipped,skipped,error');
  assert.equal(u.accountingMeta(null, 'DRAFT'), null);
  assert.equal(u.accountingMeta({ kode: 'TERJURNAL' }, 'DISETUJUI').issue, false);
  assert.match(u.accountingMeta({ kode: 'GAGAL' }, 'DIBATALKAN').title, /Pembalikan jurnal tertahan/);
});
