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
