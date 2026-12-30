// Tanggal terima & tanggal pemakaian barang tidak boleh melebihi hari ini (WITA) — helper form persediaan.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Yup = require('yup');
const { transform } = require('next/dist/build/swc');

const root = path.resolve(__dirname, '..');

async function loadHelper() {
  const file = 'src/utils/wita-date.js';
  const { code } = await transform(fs.readFileSync(path.join(root, file), 'utf8'), {
    filename: file, jsc: { parser: { syntax: 'ecmascript' }, target: 'es2022' }, module: { type: 'commonjs' }
  });
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', code)(mod, mod.exports, require);
  return mod.exports;
}

// Jalankan fn dengan zona waktu perangkat tertentu (Node membaca ulang process.env.TZ saat diubah).
function withTimezone(tz, fn) {
  const previous = process.env.TZ;
  process.env.TZ = tz;
  try {
    return fn();
  } finally {
    if (previous === undefined) delete process.env.TZ;
    else process.env.TZ = previous;
  }
}

test('todayWita: tanggal kalender WITA (UTC+8), bukan zona perangkat', async () => {
  const { todayWita } = await loadHelper();
  assert.equal(todayWita(new Date('2026-12-30T15:59:59Z')), '2026-12-30');
  assert.equal(todayWita(new Date('2026-12-30T16:30:00Z')), '2026-12-31');
  assert.equal(todayWita(new Date('2026-12-31T16:00:00Z')), '2027-01-01');
  for (const tz of ['UTC', 'America/New_York', 'Asia/Jayapura']) {
    assert.equal(withTimezone(tz, () => todayWita(new Date('2026-12-30T16:30:00Z'))), '2026-12-31', tz);
  }
});

test('isAfterTodayWita: string YYYY-MM-DD — hari ini & mundur boleh, besok ditolak', async () => {
  const { isAfterTodayWita } = await loadHelper();
  const today = '2026-12-31';
  assert.equal(isAfterTodayWita('2026-12-31', today), false);
  assert.equal(isAfterTodayWita('2026-12-30', today), false);
  assert.equal(isAfterTodayWita('2023-01-01', today), false);
  assert.equal(isAfterTodayWita('2027-01-01', today), true);
  assert.equal(isAfterTodayWita(' 2027-01-01 ', today), true);
});

test('isAfterTodayWita: batas hari WITA — 2026-12-30T16:30Z sudah 31 Des', async () => {
  const { isAfterTodayWita, todayWita } = await loadHelper();
  assert.equal(isAfterTodayWita('2026-12-31', todayWita(new Date('2026-12-30T16:30:00Z'))), false);
  assert.equal(isAfterTodayWita('2026-12-31', todayWita(new Date('2026-12-30T15:30:00Z'))), true);
});

test('isAfterTodayWita: kosong/tidak valid → false', async () => {
  const { isAfterTodayWita } = await loadHelper();
  for (const value of [undefined, null, '', '31-12-2027', '2027-02-30', '2027-13-01', 'abc', 20271231, new Date('invalid')]) {
    assert.equal(isAfterTodayWita(value, '2026-12-31'), false, String(value));
  }
});

test('isAfterTodayWita: Date dari Yup.date() dibaca per kalender lokal, di zona perangkat mana pun', async () => {
  const { isAfterTodayWita } = await loadHelper();
  for (const tz of ['Asia/Makassar', 'Asia/Jakarta', 'Asia/Jayapura', 'UTC', 'America/New_York', 'Pacific/Kiritimati']) {
    withTimezone(tz, () => {
      assert.equal(isAfterTodayWita(Yup.date().cast('2026-12-31'), '2026-12-31'), false, tz);
      assert.equal(isAfterTodayWita(Yup.date().cast('2027-01-01'), '2026-12-31'), true, tz);
    });
  }
});

test('futureDateMessage: label + tanggal hari ini (DD MMM YYYY, bulan Indonesia)', async () => {
  const { futureDateMessage } = await loadHelper();
  assert.equal(futureDateMessage('Tanggal terima', '2026-12-31'), 'Tanggal terima tidak boleh melebihi hari ini (31 Des 2026)');
  assert.equal(futureDateMessage('Tanggal pemakaian', '2026-08-05'), 'Tanggal pemakaian tidak boleh melebihi hari ini (05 Agu 2026)');
  assert.match(futureDateMessage('Tanggal terima'), /^Tanggal terima tidak boleh melebihi hari ini \(\d{2} [A-Za-z]{3} \d{4}\)$/);
});

test('Yup: pola schema form (date + required + not-future) memakai helper', async () => {
  const { futureDateMessage, isAfterTodayWita, todayWita } = await loadHelper();
  const schema = Yup.object().shape({
    received_at: Yup.date()
      .required('Tanggal terima wajib diisi')
      .test('not-future', () => futureDateMessage('Tanggal terima'), (value) => !isAfterTodayWita(value))
  });
  const today = todayWita();
  const [y, m, d] = today.split('-').map(Number);
  const tomorrow = new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);

  await schema.validate({ received_at: today });
  await assert.rejects(schema.validate({ received_at: tomorrow }), { message: futureDateMessage('Tanggal terima') });
  await assert.rejects(schema.validate({ received_at: undefined }), { message: 'Tanggal terima wajib diisi' });
});
