// PRD-P2PAP-001 FR-0.5: aturan tanggal pengiriman di form Delivery Order.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { transform } = require('next/dist/build/swc');

const root = path.resolve(__dirname, '..');

async function loadRules() {
  const file = 'src/views/scm/delivery-order/create/date-rules.js';
  const { code } = await transform(fs.readFileSync(path.join(root, file), 'utf8'), {
    filename: file, jsc: { parser: { syntax: 'ecmascript' }, target: 'es2022' }, module: { type: 'commonjs' }
  });
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', code)(mod, mod.exports, require);
  return mod.exports;
}

const today = '2026-12-24';

test('DO: selisih hari dari format DD-MM-YYYY HH:mm dan YYYY-MM-DD', async () => {
  const r = await loadRules();
  assert.equal(r.deliveryDaysBack('24-12-2026 08:00', today), 0);
  assert.equal(r.deliveryDaysBack('16-12-2026 08:00', today), 8);
  assert.equal(r.deliveryDaysBack('2026-12-25 08:00:00', today), -1);
  assert.equal(r.deliveryDaysBack('31-02-2026 08:00', today), null);
  assert.equal(r.deliveryDaysBack('', today), null);
});

test('DO: masa depan ditandai; hari ini tidak', async () => {
  const r = await loadRules();
  assert.equal(r.isDeliveryInFuture('25-12-2026 00:01', today), true);
  assert.equal(r.isDeliveryInFuture('24-12-2026 23:59', today), false);
});

test('DO: alasan wajib bila mundur > 7 hari atau diminta server', async () => {
  const r = await loadRules();
  assert.equal(r.isBackdateReasonRequired({ delivered_at: '17-12-2026 08:00' }, today), false);
  assert.equal(r.isBackdateReasonRequired({ delivered_at: '16-12-2026 08:00' }, today), true);
  assert.equal(r.isBackdateReasonRequired({ delivered_at: '24-12-2026 08:00', backdate_reason_required: true }, today), true);
  assert.deepEqual(r.DO_REASON_ERROR_CODES, ['DO_BACKDATE_REASON_REQUIRED', 'DO_DATE_BEFORE_PO_CLOSE']);
});

test('DO: pesan error alasan (min 10, maks 200, spasi diabaikan)', async () => {
  const r = await loadRules();
  const backdated = { delivered_at: '01-12-2026 08:00' };
  assert.match(r.backdateReasonError({ ...backdated, backdate_reason: '   pendek  ' }, today), /minimal 10/);
  assert.equal(r.backdateReasonError({ ...backdated, backdate_reason: 'Surat jalan baru diterima' }, today), '');
  assert.match(r.backdateReasonError({ delivered_at: '24-12-2026 08:00', backdate_reason: 'x'.repeat(201) }, today), /maksimal 200/);
  assert.equal(r.backdateReasonError({ delivered_at: '24-12-2026 08:00', backdate_reason: '' }, today), '');
});
