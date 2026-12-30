// KBT-001 lanjutan: helper form Transfer Bank-Kas — arah Bank→Bank & Kas→Kas (utils transfer-bank-kas).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { transform } = require('next/dist/build/swc');

const root = path.resolve(__dirname, '..');

async function loadUtils() {
  const file = 'src/views/cashier/transfer-bank-kas/utils.js';
  const { code } = await transform(fs.readFileSync(path.join(root, file), 'utf8'), {
    filename: file, jsc: { parser: { syntax: 'ecmascript' }, target: 'es2022' }, module: { type: 'commonjs' }
  });
  const mod = { exports: {} };
  const req = (name) => (name === 'moment' ? require(path.join(root, 'node_modules/moment')) : require(name));
  new Function('module', 'exports', 'require', code)(mod, mod.exports, req);
  return mod.exports;
}

test('empat arah: label, jenis dompet sumber/tujuan, bank penanggung biaya', async () => {
  const u = await loadUtils();
  assert.deepEqual(u.DIRECTIONS.map((d) => d.label), ['Bank → Kas', 'Kas → Bank', 'Bank → Bank', 'Kas → Kas']);
  assert.equal(u.directionLabel('CASH_TO_CASH'), 'Kas → Kas');
  assert.deepEqual(u.walletRoles('BANK_TO_BANK'), { source: 'BANK', target: 'BANK' });
  assert.deepEqual(u.walletRoles('CASH_TO_CASH'), { source: 'KAS', target: 'KAS' });
  assert.deepEqual(u.walletRoles(undefined), { source: 'BANK', target: 'KAS' });
  assert.deepEqual(['BANK_TO_CASH', 'CASH_TO_BANK', 'BANK_TO_BANK', 'CASH_TO_CASH'].map(u.feeSide), ['SOURCE', 'TARGET', 'SOURCE', null]);
  assert.equal(u.walletLabel('BANK_TO_BANK', 'target'), 'Rekening bank tujuan');
  assert.equal(u.walletLabel('CASH_TO_CASH', 'source'), 'Kas sumber');
});

test('arah aktif mengikuti be; be lama (tanpa directions) hanya arah lama', async () => {
  const u = await loadUtils();
  assert.equal(u.activeDirections(null), null);
  assert.equal(u.directionInactive(null, 'BANK_TO_BANK', 'BANK_TO_CASH'), false);
  assert.deepEqual(u.activeDirections({ banks: [] }), ['BANK_TO_CASH', 'CASH_TO_BANK']);
  assert.equal(u.directionInactive({ banks: [] }, 'BANK_TO_BANK', 'BANK_TO_CASH'), true);
  assert.equal(u.directionInactive({ banks: [] }, 'CASH_TO_BANK', 'BANK_TO_CASH'), false);
  const all = { directions: ['BANK_TO_CASH', 'CASH_TO_BANK', 'BANK_TO_BANK', 'CASH_TO_CASH'] };
  assert.equal(u.directionInactive(all, 'CASH_TO_CASH', 'BANK_TO_CASH'), false);
  const off = { directions: ['BANK_TO_CASH', 'CASH_TO_BANK'] };
  assert.equal(u.directionInactive(off, 'BANK_TO_BANK', 'BANK_TO_CASH'), true);
  assert.equal(u.directionInactive(off, 'BANK_TO_BANK', 'BANK_TO_BANK'), false);
});

test('efek saldo: biaya di bank penanggung; Kas→Kas mengabaikan biaya', async () => {
  const u = await loadUtils();
  assert.deepEqual(u.saldoEffect({ direction: 'BANK_TO_BANK', amount: '1.000.000', fee: '6500', inTransit: false }), { sourceOut: 1006500, targetIn: 1000000, feeSide: 'SOURCE', deferred: false });
  assert.deepEqual(u.saldoEffect({ direction: 'CASH_TO_BANK', amount: '1000000', fee: '2500', inTransit: true }), { sourceOut: 1000000, targetIn: 997500, feeSide: 'TARGET', deferred: true });
  assert.deepEqual(u.saldoEffect({ direction: 'CASH_TO_CASH', amount: '500000', fee: '2500', inTransit: false }), { sourceOut: 500000, targetIn: 500000, feeSide: null, deferred: false });
});

test('ganti arah mempertahankan dompet yang cocok; arah sejenis tidak boleh dompet sama', async () => {
  const u = await loadUtils();
  const b2c = { ...u.EMPTY_FORM, direction: 'BANK_TO_CASH', source_id: '6', target_id: '8', fee_amount: '6500', fee_coa_id: '109' };
  // Bank→Kas ⇄ Kas→Bank: sisi ditukar.
  assert.deepEqual(pick(u.switchDirection(b2c, 'CASH_TO_BANK')), { direction: 'CASH_TO_BANK', source_id: '8', target_id: '6', fee_amount: '6500', fee_coa_id: '109' });
  // Bank→Kas → Bank→Bank: sumber bank tetap, tujuan dikosongkan (tidak boleh bank yang sama).
  assert.deepEqual(pick(u.switchDirection(b2c, 'BANK_TO_BANK')), { direction: 'BANK_TO_BANK', source_id: '6', target_id: '', fee_amount: '6500', fee_coa_id: '109' });
  // Bank→Kas → Kas→Kas: kas tujuan tetap, biaya admin dihapus.
  assert.deepEqual(pick(u.switchDirection(b2c, 'CASH_TO_CASH')), { direction: 'CASH_TO_CASH', source_id: '8', target_id: '', fee_amount: '', fee_coa_id: '' });
  const b2b = { ...u.EMPTY_FORM, direction: 'BANK_TO_BANK', source_id: '6', target_id: '7' };
  assert.deepEqual(pick(u.switchDirection(b2b, 'BANK_TO_CASH')), { direction: 'BANK_TO_CASH', source_id: '6', target_id: '', fee_amount: '', fee_coa_id: '' });
});

test('payload & form dari dokumen memakai source_id/target_id', async () => {
  const u = await loadUtils();
  const v = { ...u.EMPTY_FORM, bisnis_id: '3', direction: 'CASH_TO_CASH', source_id: '3', target_id: '8', amount: '500.000', fee_amount: '2500', fee_coa_id: '109', uraian: ' Isi kas site ' };
  const p = u.payloadFromForm(v);
  assert.equal(p.source_id, '3');
  assert.equal(p.target_id, '8');
  assert.equal(p.amount, '500000.00');
  assert.equal(p.fee_amount, '0.00');
  assert.equal(p.fee_coa_id, null);
  assert.equal('bank_id' in p || 'kas_id' in p, false);
  // Arah campuran: bank_id/kas_id ikut dikirim untuk be lama.
  const c2b = u.payloadFromForm({ ...u.EMPTY_FORM, bisnis_id: '3', direction: 'CASH_TO_BANK', source_id: '8', target_id: '6', amount: '1000', uraian: 'x' });
  assert.deepEqual([c2b.source_id, c2b.target_id, c2b.bank_id, c2b.kas_id], ['8', '6', '6', '8']);
  const f = u.formFromDoc({ bisnis: { id: 3 }, direction: 'BANK_TO_BANK', source: { id: 6, type: 'BANK' }, target: { id: 7, type: 'BANK' }, amount: 1000000, fee_amount: 0 });
  assert.equal(f.source_id, '6');
  assert.equal(f.target_id, '7');
});

function pick(v) {
  return { direction: v.direction, source_id: v.source_id, target_id: v.target_id, fee_amount: v.fee_amount, fee_coa_id: v.fee_coa_id };
}

test('terbilang & tampilan nominal', async () => {
  const u = await loadUtils();
  assert.equal(u.terbilang(25000000), 'Dua Puluh Lima Juta Rupiah');
  assert.equal(u.terbilang(1500000), 'Satu Juta Lima Ratus Ribu Rupiah');
  assert.equal(u.terbilang(1011), 'Seribu Sebelas Rupiah');
  assert.equal(u.terbilang(2500.5), 'Dua Ribu Lima Ratus Rupiah Lima Puluh Sen');
  assert.equal(u.terbilang(0), '');
  assert.equal(u.formatAmountInput('25000000'), '25.000.000');
  assert.equal(u.formatAmountInput('25.000.000'), '25.000.000');
  assert.equal(u.formatAmountInput('1500000,5'), '1.500.000,5');
  assert.equal(u.formatAmountInput(''), '');
  assert.equal(u.parseAmount(u.formatAmountInput('1234567')), 1234567);
});

test('tukar sisi: arah sejenis menukar dompet, arah campuran membalik arah', async () => {
  const u = await loadUtils();
  const b2b = u.swapSides({ ...u.EMPTY_FORM, direction: 'BANK_TO_BANK', source_id: '6', target_id: '8', fee_amount: '6500' });
  assert.equal(b2b.direction, 'BANK_TO_BANK');
  assert.deepEqual([b2b.source_id, b2b.target_id, b2b.fee_amount], ['8', '6', '6500']);
  const c2b = u.swapSides({ ...u.EMPTY_FORM, direction: 'BANK_TO_CASH', source_id: '6', target_id: '15' });
  assert.deepEqual([c2b.direction, c2b.source_id, c2b.target_id], ['CASH_TO_BANK', '15', '6']);
});

const wallet = (id, name, code, saldo = 0, submittable = true) => ({ id, name, saldo, submittable, keu_mapping: { keu_coa_code: code } });
const FEE = { id: 1, alias: '51129', kode: '600.29', nama: 'Beban Administrasi Bank' };
const TRANSIT = { id: 2, alias: '11027', kode: '100.16', nama: 'Dana Dalam Perjalanan' };
const lines = (j) => j.lines.map((l) => `${l.code} ${l.debit ? 'D' : 'K'} ${l.debit || l.credit}`);

test('perkiraan jurnal sama dengan mkgkeu buildTransferJournalLines', async () => {
  const u = await loadUtils();
  const bca = wallet(6, 'BCA', '11002');
  const mandiri = wallet(8, 'Mandiri', '11005');
  const kasA = wallet(15, 'Kas A', '11012');
  const kasB = wallet(11, 'Kas B', '11008');
  assert.deepEqual(u.journalPreview({ direction: 'BANK_TO_BANK', amount: '25000000', fee: '6500', source: bca, target: mandiri, feeCoa: FEE }).map(lines),
    [['11005 D 25000000', '11002 K 25000000', '51129 D 6500', '11002 K 6500']]);
  // Kas → Bank: biaya dipotong dari bank tujuan.
  assert.deepEqual(u.journalPreview({ direction: 'CASH_TO_BANK', amount: '1000', fee: '5', source: kasA, target: bca, feeCoa: FEE }).map(lines),
    [['11002 D 1000', '11012 K 1000', '51129 D 5', '11002 K 5']]);
  const transit = u.journalPreview({ direction: 'CASH_TO_CASH', amount: '1500000', fee: '999', inTransit: true, source: kasA, target: kasB, transitCoa: TRANSIT });
  assert.deepEqual(transit.map((j) => j.key), ['OUT', 'IN']);
  assert.deepEqual(transit.map(lines), [['11027 D 1500000', '11012 K 1500000'], ['11008 D 1500000', '11027 K 1500000']]);
  const cashToBankTransit = u.journalPreview({ direction: 'CASH_TO_BANK', amount: '1000', fee: '5', inTransit: true, source: kasA, target: bca, feeCoa: FEE, transitCoa: TRANSIT });
  assert.deepEqual(cashToBankTransit.map(lines), [['11027 D 1000', '11012 K 1000'], ['11002 D 1000', '11027 K 1000', '51129 D 5', '11002 K 5']]);
  assert.deepEqual(u.journalPreview({ direction: 'BANK_TO_CASH', amount: '', source: bca, target: kasA }), []);
});

test('kesiapan: akun sama & belum dipetakan menghalangi, saldo kurang hanya peringatan', async () => {
  const u = await loadUtils();
  const base = { ...u.EMPTY_FORM, direction: 'BANK_TO_CASH', amount: '5000000', fee_amount: '2500', fee_coa_id: '1', uraian: 'x' };
  const state = (items) => Object.fromEntries(items.map((i) => [i.key, i.state]));
  const same = state(u.readiness({ values: base, source: wallet(14, 'BCA 77', '11003', 3250000), target: wallet(13, 'Kas P', '11003'), proofCount: 0 }));
  assert.equal(same['same-account'], 'error');
  assert.equal(same.saldo, 'warn');
  assert.equal(same.proof, 'todo');
  const unmapped = state(u.readiness({ values: base, source: wallet(6, 'BCA', '11002', 1e9), target: wallet(12, 'Kas M', null, 0, false), proofCount: 1 }));
  assert.equal(unmapped.mapping, 'error');
  assert.equal(unmapped.proof, 'ok');
  assert.equal(unmapped.saldo, 'ok');
  const empty = state(u.readiness({ values: { ...u.EMPTY_FORM }, source: null, target: null }));
  assert.deepEqual([empty.wallets, empty.mapping, empty.amount, empty.uraian], ['todo', 'todo', 'todo', 'todo']);
  const feeTooBig = state(u.readiness({ values: { ...base, direction: 'CASH_TO_BANK', amount: '1000', fee_amount: '1000' }, source: wallet(15, 'Kas', '11012', 1e6), target: wallet(6, 'BCA', '11002') }));
  assert.equal(feeTooBig.amount, 'error');
});

test('detail: tahapan status & mutasi bersih per dompet', async () => {
  const u = await loadUtils();
  const hist = [{ action: 'SUBMIT', created_at: '2026-12-29 09:30' }, { action: 'CREATE', created_at: '2026-12-29 09:10' }];
  const pick = (steps) => steps.map((s) => `${s.key}:${s.state}`);
  assert.deepEqual(pick(u.statusSteps({ status: 'DRAFT', in_transit: false, histories: hist.slice(1) })), ['DRAFT:done', 'SUBMIT:current']);
  assert.equal(u.statusSteps({ status: 'DRAFT', histories: hist.slice(1) })[0].at, '2026-12-29 09:10');
  assert.deepEqual(pick(u.statusSteps({ status: 'SELESAI', in_transit: false, submitted_at: 'x', histories: hist })), ['DRAFT:done', 'SUBMIT:done']);
  assert.deepEqual(pick(u.statusSteps({ status: 'DALAM_PERJALANAN', in_transit: true, submitted_at: 'x' })), ['DRAFT:done', 'SUBMIT:done', 'RECEIVE:current']);
  assert.deepEqual(pick(u.statusSteps({ status: 'DIBATALKAN', in_transit: true, submitted_at: 'x', cancelled_at: 'y' })), ['DRAFT:done', 'SUBMIT:done', 'RECEIVE:skipped', 'CANCEL:error']);
  assert.deepEqual(u.statusSteps({ status: 'LEGACY' }), []);
  const net = u.netMutations([
    { wallet: 'BANK', wallet_id: 6, wallet_name: 'BCA', amount: -25000000 },
    { wallet: 'BANK', wallet_id: 6, wallet_name: 'BCA', amount: -6500 },
    { wallet: 'BANK', wallet_id: 8, wallet_name: 'Mandiri', amount: 25000000 },
    { wallet: 'BANK', wallet_id: 6, wallet_name: 'BCA', amount: 25006500 },
    { wallet: 'KAS', wallet_id: 6, wallet_name: 'Kas 6', amount: 0.1 },
    { wallet: 'KAS', wallet_id: 6, wallet_name: 'Kas 6', amount: 0.2 }
  ]);
  assert.deepEqual(net.map((n) => [n.key, n.total]), [['BANK:6', 0], ['BANK:8', 25000000], ['KAS:6', 0.3]]);
});
