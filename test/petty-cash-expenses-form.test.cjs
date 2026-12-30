// PRD-KEU-ENT-001 §18: helper tampilan form & detail Petty Cash Expenses (utils petty-cash-expenses).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { transform } = require('next/dist/build/swc');

const root = path.resolve(__dirname, '..');

async function loadUtils() {
  const file = 'src/views/cashier/petty-cash-expenses/utils.js';
  const { code } = await transform(fs.readFileSync(path.join(root, file), 'utf8'), {
    filename: file, jsc: { parser: { syntax: 'ecmascript' }, target: 'es2022' }, module: { type: 'commonjs' }
  });
  const mod = { exports: {} };
  const req = (name) => (name === 'moment' ? require(path.join(root, 'node_modules/moment')) : require(name));
  new Function('module', 'exports', 'require', code)(mod, mod.exports, req);
  return mod.exports;
}

const kas = (over = {}) => ({ id: 15, name: 'Kas Kecil Jakarta', submittable: true, keu_mapping: { status: 'MAPPED', keu_coa_code: '11012' },
  saldo: { projected: 3066000, in_flight: 0, available: 3066000 }, ...over });
const line = (over = {}) => ({ coa_id: '106', uraian: 'ATK', qty: '2', satuan: 'pack', harga: '75.000', ...over });

test('lineMissing: akun, qty > 0, satuan, harga > 0', async () => {
  const u = await loadUtils();
  assert.deepEqual(u.lineMissing(line()), []);
  assert.deepEqual(u.lineMissing(u.emptyLine()), ['akun', 'harga']);
  assert.deepEqual(u.lineMissing(line({ qty: '0', satuan: ' ', harga: 'abc' })), ['qty', 'satuan', 'harga']);
  assert.deepEqual(u.lineMissing(line({ qty: '1,5' })), []);
});

test('journalPreview: debit per baris beban, satu kredit kas = total', async () => {
  const u = await loadUtils();
  assert.deepEqual(u.journalPreview({ lines: [{ code: '51108', name: 'Perlengkapan', amount: 0 }], kas: { code: '11012', name: 'Kas' } }), []);
  const [j] = u.journalPreview({
    lines: [{ code: '51108', name: 'Biaya Perlengkapan', amount: 150000 }, { code: '51127', name: 'Biaya BBM', amount: 200000.5 }],
    kas: { code: '11012', name: 'Kas Kecil Jakarta' }
  });
  assert.equal(j.key, 'PCX');
  assert.deepEqual(j.lines.map((l) => [l.code, l.debit, l.credit]), [['51108', 150000, 0], ['51127', 200000.5, 0], ['11012', 0, 350000.5]]);
  // Kas tanpa kode (detail) → nama saja; kas belum dipilih → "—".
  assert.equal(u.journalPreview({ lines: [{ code: '51108', amount: 1 }], kas: { code: '', name: 'Kas X' } })[0].lines[1].code, '');
  assert.equal(u.journalPreview({ lines: [{ code: '51108', amount: 1 }] })[0].lines[1].code, '—');
});

test('journalPreview: lebih dari 5 baris diringkas, total kredit tetap utuh', async () => {
  const u = await loadUtils();
  const lines = [1, 2, 3, 4, 5, 6, 7].map((n) => ({ code: `5110${n}`, name: `Beban ${n}`, amount: n * 1000 }));
  const [j] = u.journalPreview({ lines, kas: { code: '11008', name: 'Kas' } });
  assert.equal(j.lines.length, 6);
  assert.deepEqual(j.lines[4], { code: '', name: '+3 baris lain', debit: 18000, credit: 0 });
  assert.equal(j.lines[5].credit, 28000);
  assert.equal(j.lines.reduce((s, l) => s + l.debit, 0), 28000);
});

test('readiness: kas, rincian, saldo, uraian, nota', async () => {
  const u = await loadUtils();
  const values = { bisnis_id: '3', kas_id: '15', uraian: 'Belanja ATK', lines: [line()] };
  const state = (items) => Object.fromEntries(items.map((i) => [i.key, i.state]));

  assert.deepEqual(state(u.readiness({ values, kas: kas(), total: 150000, notaCount: 1 })), { kas: 'ok', lines: 'ok', saldo: 'ok', uraian: 'ok', nota: 'ok' });
  assert.deepEqual(state(u.readiness({ values: { ...values, kas_id: '', uraian: ' ', lines: [line(), u.emptyLine()] }, kas: null, total: 150000 })),
    { kas: 'todo', lines: 'todo', saldo: 'todo', uraian: 'todo', nota: 'todo' });
  assert.match(u.readiness({ values: { ...values, lines: [line(), u.emptyLine()] }, kas: kas(), total: 1 }).find((i) => i.key === 'lines').hint, /Baris 2/);

  const over = u.readiness({ values, kas: kas({ saldo: { projected: 100000, in_flight: 0, available: 100000 } }), total: 150000 }).find((i) => i.key === 'saldo');
  assert.equal(over.state, 'error');
  assert.match(over.hint, /Kurang Rp 50\.000/);
  assert.equal(u.readiness({ values, kas: kas({ saldo: null }), total: 150000 }).find((i) => i.key === 'saldo').state, 'warn');

  const unmapped = state(u.readiness({ values, kas: kas({ submittable: false, saldo: null }), total: 150000 }));
  assert.equal(unmapped.kas, 'error');
  assert.equal(unmapped.saldo, 'todo');
  // kas_id terisi tetapi opsi belum termuat → bukan "terpetakan".
  assert.equal(state(u.readiness({ values, kas: null, total: 150000 })).kas, 'todo');
});

test('statusSteps & deliveredText', async () => {
  const u = await loadUtils();
  const hist = [{ action: 'CREATE', created_at: '2026-12-30T09:02:00+08:00' }];
  const steps = (doc) => u.statusSteps({ histories: hist, accounting: [], ...doc }).map((s) => `${s.key}:${s.state}`);

  assert.deepEqual(steps({ status: 'DRAFT' }), ['DRAFT:done', 'SUBMIT:current', 'JOURNAL:todo']);
  assert.equal(u.statusSteps({ status: 'DRAFT', histories: hist })[0].at, '2026-12-30T09:02:00+08:00');
  const sub = { status: 'DIAJUKAN', submitted_at: '2026-12-30T09:20:00+08:00' };
  assert.deepEqual(steps(sub), ['DRAFT:done', 'SUBMIT:done', 'JOURNAL:current']);
  assert.deepEqual(steps({ ...sub, accounting: [{ event_type: 'PETTY_CASH_EXPENSE_SUBMITTED', status: 'DELIVERED' }] }), ['DRAFT:done', 'SUBMIT:done', 'JOURNAL:done']);
  assert.deepEqual(steps({ ...sub, accounting: [{ event_type: 'PETTY_CASH_EXPENSE_SUBMITTED', status: 'BLOCKED_MAPPING' }] }), ['DRAFT:done', 'SUBMIT:done', 'JOURNAL:error']);
  assert.deepEqual(steps({ status: 'DIBATALKAN', cancel_reason: 'Draf dihapus' }), ['DRAFT:done', 'SUBMIT:skipped', 'JOURNAL:skipped', 'CANCEL:error']);
  assert.equal(u.statusSteps({ status: 'DIBATALKAN', cancel_reason: 'Draf dihapus' })[3].label, 'Draf dihapus');
  assert.equal(u.statusSteps({ ...sub, status: 'DIBATALKAN', cancel_reason: 'Salah input' })[3].label, 'Dibatalkan');
  assert.deepEqual(u.statusSteps(null), []);

  assert.equal(u.deliveredText('PETTY_CASH_EXPENSE_SUBMITTED', 'DIAJUKAN'), u.OUTBOX_LABELS.DELIVERED);
  assert.match(u.deliveredText('PETTY_CASH_EXPENSE_SUBMITTED', 'DIBATALKAN'), /kemudian dibatalkan/);
  assert.match(u.deliveredText('PETTY_CASH_EXPENSE_CANCELLED', 'DIBATALKAN'), /ditolak/);
});
