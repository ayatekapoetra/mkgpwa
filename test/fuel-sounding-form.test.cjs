const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { transform } = require('next/dist/build/swc');

const root = path.resolve(__dirname, '..');
const V = 'src/views/fuel-management';
const cache = {};

async function loadFile(rel) {
  if (cache[rel]) return cache[rel];
  const { code } = await transform(fs.readFileSync(path.join(root, rel), 'utf8'), {
    filename: rel, jsc: { parser: { syntax: 'ecmascript' }, target: 'es2022' }, module: { type: 'commonjs' }
  });
  const mod = { exports: {} };
  const dir = path.dirname(rel);
  const req = (spec) => {
    if (spec.startsWith('.')) {
      const base = path.normalize(path.join(dir, spec));
      const file = fs.existsSync(path.join(root, `${base}.js`)) ? `${base}.js` : path.join(base, 'index.js');
      if (!cache[file]) throw new Error(`belum dimuat: ${file}`);
      return cache[file];
    }
    return require(spec);
  };
  new Function('module', 'exports', 'require', code)(mod, mod.exports, req);
  cache[rel] = mod.exports;
  return mod.exports;
}
async function load() {
  await loadFile(`${V}/master/utils.js`);
  await loadFile(`${V}/purchase-orders/utils.js`);
  const u = await loadFile(`${V}/soundings/utils.js`);
  const f = await loadFile(`${V}/soundings/form-utils.js`);
  return { u, f };
}

const S = JSON.parse(fs.readFileSync(path.join(root, 'test/fixtures/fuel-007-be-samples.json'), 'utf8'));
const sample = (k) => {
  assert.ok(S[k], `sampel BE tidak ada: ${k}`);
  return JSON.parse(JSON.stringify(S[k]));
};
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
// Persis interceptor src/utils/axios.js: Promise.reject(error.response.data) -> body langsung, tanpa response/status.
const interceptorReject = async (key) => {
  try {
    await Promise.reject(sample(key));
  } catch (err) {
    return err;
  }
  return null;
};
const DAY = 'GET /fuel-management/soundings?date_ops=2026-12-02';

test('REV-1: link form baru membawa date_ops & tank_id; kotak kunci -> form baru', async () => {
  const { f, u } = await load();
  assert.equal(f.SOUNDING_NEW_PATH, '/fuel-management/soundings/new');
  assert.equal(f.soundingNewLink({ dateOps: '2026-12-02', tankId: 2 }), '/fuel-management/soundings/new?date_ops=2026-12-02&tank_id=2');
  assert.equal(f.soundingNewLink(), '/fuel-management/soundings/new');
  const lock = u.parseSondingLock(await interceptorReject('POST /fuel-management/dispensing (422 SONDING_BELUM)'));
  assert.equal(f.lockFormLink(lock), '/fuel-management/soundings/new?date_ops=2026-12-02&tank_id=2');
  assert.equal(f.soundingListLink('2026-12-02'), '/fuel-management/soundings?date_ops=2026-12-02');
  assert.match(read(`${V}/soundings/lock-box.js`), /lockFormLink/);
});

test('REV-1: tangki fixture asli -> input hanya untuk belum disonding & berlaku; sisanya read-only', async () => {
  const { f, u } = await load();
  const day = u.normalizeSoundingDay(sample(DAY));
  assert.equal(day.canFill, true);
  const input = day.tanks.filter((t) => f.isFormInputTank(t, day, true));
  const ro = day.tanks.filter((t) => !f.isFormInputTank(t, day, true));
  assert.ok(input.length > 0 && ro.length > 0);
  assert.ok(input.every((t) => t.berlaku && t.soundingId === null));
  assert.ok(ro.every((t) => !t.berlaku || t.soundingId !== null));
  assert.equal(day.tanks.filter((t) => f.isFormInputTank(t, day, false)).length, 0, 'tanpa can_insert tidak ada input');
  assert.equal(f.isFormInputTank(input[0], { ...day, canFill: false }, true), false);
});

test('REV-1: tanggal default = hari terakhir yang bisa diisi & masih ada tangki belum; selain itu kemarin', async () => {
  const { f, u } = await load();
  const now = new Date('2026-12-06T05:00:00Z'); // 13.00 WITA 6 Des -> kemarin = 5 Des
  assert.deepEqual(f.candidateDates(now, 3), ['2026-12-05', '2026-12-04', '2026-12-03']);
  const day = u.normalizeSoundingDay(sample(DAY));
  const full = { ...day, tanks: day.tanks.map((t) => ({ ...t, soundingId: t.soundingId ?? 1 })) };
  assert.equal(f.pickDefaultDate([{ dateOps: '2026-12-05', day: full }, { dateOps: '2026-12-04', day }], now), '2026-12-04');
  assert.equal(f.pickDefaultDate([{ dateOps: '2026-12-05', day: { ...day, canFill: false } }], now), '2026-12-05');
  assert.equal(f.pickDefaultDate([], now), '2026-12-05');
});

test('REV-1: Simpan semua berurutan, hasil per tangki, yang sukses tidak dikirim ulang', async () => {
  const { f, u } = await load();
  const day = u.normalizeSoundingDay(sample(DAY));
  const tanks = day.tanks.filter((t) => f.isFormInputTank(t, day, true)).slice(0, 3);
  assert.equal(tanks.length, 3);
  const [a, b, c] = tanks;
  const inputs = { [a.tankId]: '50', [b.tankId]: '60', [c.tankId]: '' };
  const calls = [];
  let failB = true;
  const deps = {
    save: async (p) => {
      calls.push(p.tank_id);
      if (p.tank_id === b.tankId && failB) await Promise.reject(sample('POST /fuel-management/soundings (hari belum berakhir 422)')); // body langsung
      return sample('POST /fuel-management/soundings');
    },
    upload: async () => {},
    fail: (err) => u.soundingSaveError(err)
  };
  const r1 = await f.saveAllSoundings({ tanks, inputs, notes: { [a.tankId]: 'QA' }, dateOps: '2026-12-02', deps });
  assert.deepEqual(calls, [a.tankId, b.tankId], 'berurutan, tangki kosong dilewati');
  assert.equal(r1.results[a.tankId].ok, true);
  assert.equal(r1.results[b.tankId].ok, false);
  assert.match(r1.results[b.tankId].message, /2026-12-07 06:00/);
  assert.equal(r1.allDone, false);
  failB = false;
  const r2 = await f.saveAllSoundings({ tanks, inputs, dateOps: '2026-12-02', results: r1.results, deps });
  assert.deepEqual(calls, [a.tankId, b.tankId, b.tankId], 'tangki A tidak dikirim ulang (tidak dobel)');
  assert.equal(r2.allDone, true);
  assert.equal(r2.savedCount, 2);
});

test('REV-1: foto diunggah sesudah sonding tersimpan; foto gagal -> ulang hanya unggah (tanpa POST ulang)', async () => {
  const { f, u } = await load();
  const day = u.normalizeSoundingDay(sample(DAY));
  const [a] = day.tanks.filter((t) => f.isFormInputTank(t, day, true));
  const order = [];
  let uploadFail = true;
  const deps = {
    save: async () => {
      order.push('save');
      return sample('POST /fuel-management/soundings');
    },
    upload: async (id) => {
      order.push(`upload:${id}`);
      if (uploadFail) await Promise.reject({ diagnostic: { error: true, message: 'Ukuran foto terlalu besar' }, rows: null });
    },
    fail: (err) => u.soundingSaveError(err)
  };
  const args = { tanks: [a], inputs: { [a.tankId]: '50' }, photos: { [a.tankId]: { name: 'f.jpg' } }, dateOps: '2026-12-02', deps };
  const r1 = await f.saveAllSoundings(args);
  assert.deepEqual(order, ['save', 'upload:4']);
  assert.equal(r1.results[a.tankId].ok, true);
  assert.equal(r1.results[a.tankId].photoPending, true);
  assert.match(r1.results[a.tankId].message, /Ukuran foto terlalu besar/);
  assert.equal(r1.allDone, false);
  uploadFail = false;
  const r2 = await f.saveAllSoundings({ ...args, results: r1.results });
  assert.deepEqual(order, ['save', 'upload:4', 'upload:4']);
  assert.equal(r2.allDone, true);
});

test('REV-1: input tidak valid tidak dikirim; 409 sudah ada -> refresh', async () => {
  const { f, u } = await load();
  const day = u.normalizeSoundingDay(sample(DAY));
  const [a, b] = day.tanks.filter((t) => f.isFormInputTank(t, day, true));
  const calls = [];
  const deps = {
    save: async (p) => {
      calls.push(p.tank_id);
      await Promise.reject(sample('POST /fuel-management/soundings (409 sudah ada)'));
    },
    upload: async () => {},
    fail: (err) => u.soundingSaveError(err)
  };
  const r = await f.saveAllSoundings({ tanks: [a, b], inputs: { [a.tankId]: '-5', [b.tankId]: '50' }, dateOps: '2026-12-02', deps });
  assert.deepEqual(calls, [b.tankId]);
  assert.equal(r.results[a.tankId].invalid, true);
  assert.equal(r.results[b.tankId].refresh, true);
  assert.equal(r.results[b.tankId].status, 409);
});

test('REV-1: selisih/status langsung memakai stok sistem & toleransi BE', async () => {
  const { f } = await load();
  const t = { stokSistem: 1000, toleransi: 25 };
  assert.deepEqual(f.liveEstimate(t, 1010), { selisih: 10, status: 'OK' });
  assert.deepEqual(f.liveEstimate(t, 900), { selisih: -100, status: 'SELISIH' });
  assert.equal(f.liveEstimate({ stokSistem: null, toleransi: 1 }, 5), null);
  assert.equal(f.liveEstimate(t, null), null);
});

test('REV-1: wiring - rute baru, tombol + Input Sonding, tabel tab Sonding tetap, receipts/axios tidak disentuh', () => {
  assert.match(read('src/app/(dashboard)/fuel-management/soundings/new/page.js'), /views\/fuel-management\/soundings\/form/);
  const idx = read(`${V}/soundings/index.js`);
  assert.match(idx, /\+ Input Sonding/);
  assert.match(idx, /access\?\.insert/);
  assert.match(idx, /SoundingTable/);
  assert.match(idx, /startEdit/);
  const form = read(`${V}/soundings/form.js`);
  assert.match(form, /saveAllSoundings/);
  assert.match(form, /sounding-form-cards/);
  assert.match(form, /sounding-form-table/);
  assert.match(form, /useMediaQuery\(theme\.breakpoints\.up\('md'\)/);
  assert.match(form, /sounding-form-not-open/);
  assert.ok(!/receipt/i.test(form));
});
