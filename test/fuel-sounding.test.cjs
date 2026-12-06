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
  return loadFile(`${V}/soundings/utils.js`);
}


// ---------------------------------------------------------------------------------------------
// FIXTURE ASLI BE (FUEL-007 T1, commit 928e36e): salinan byte-identik evidence/fuel-007/samples.json.
// Tes TIDAK boleh memakai bentuk karangan; semua respons dibaca dari file ini.
// ---------------------------------------------------------------------------------------------
const FIXTURE = path.join(root, 'test/fixtures/fuel-007-be-samples.json');
const FIXTURE_SHA256 = 'e18f2a4cd5fbe6d4ddba68fd5211d1f57d598064bd48f4d5eded37f878c5cd59';
const S = JSON.parse(fs.readFileSync(FIXTURE, 'utf8'));
const sample = (k) => {
  assert.ok(S[k], `sampel BE tidak ada: ${k}`);
  return S[k];
};
const httpErr = (status, key) => ({ response: { status, data: sample(key) } });
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

test('fixture = salinan byte-identik samples.json BE (sha256 terpasang)', () => {
  const sha = require('node:crypto').createHash('sha256').update(fs.readFileSync(FIXTURE)).digest('hex');
  assert.equal(sha, FIXTURE_SHA256);
  assert.equal(Object.keys(S).length, 18);
});

test('access BE: can_* ; useSoundingAccess fail-closed (tanpa fallback izin penuh)', () => {
  const r = sample('GET /fuel-management/soundings/access').rows;
  assert.deepEqual(Object.keys(r).sort(), ['can_insert', 'can_read', 'can_remove', 'can_update']);
  const api = read('src/api/fuel-management.js');
  const block = api.slice(api.indexOf('export const useSoundingAccess'), api.indexOf('export const useSoundingDay'));
  assert.match(block, /r\.can_read === true/);
  assert.match(block, /denied/);
  assert.ok(!/read: true, insert: true, update: true, remove: true/.test(block), 'fallback izin penuh harus hilang dari Sonding');
  assert.ok(!/useAccessOf/.test(block));
  const idx = read(`${V}/soundings/index.js`);
  assert.ok(!/: true;\s*\n\s*const canUpdate/.test(idx));
  assert.match(idx, /const canInsert = !!access\?\.insert/);
  assert.match(idx, /Akses Sonding Tutup ditolak/);
});

test('normalizeSoundingDay (GET ?date_ops=): tangki, ringkasan, buka-tutup dari BE', async () => {
  const u = await load();
  const d = u.normalizeSoundingDay(sample('GET /fuel-management/soundings?date_ops=2026-12-02'));
  assert.equal(d.dateOps, '2026-12-02');
  assert.equal(d.tanks.length, 7);
  assert.equal(d.total, 6);
  assert.equal(d.done, 2);
  assert.equal(d.missing, 4);
  assert.equal(d.lockedDate, '2026-12-03');
  assert.equal(d.canFill, true);
  assert.equal(d.fillFrom, '2026-12-03 06:00');
  assert.equal(d.toleransiPersen, 0.5);
  assert.equal(d.wajibMulai, '2026-12-02');
  const by = (k) => d.tanks.find((t) => t.kode === k);
  const t02 = by('T02');
  assert.equal(t02.tankId, 2);
  assert.equal(t02.inputMode, 'cm');
  assert.equal(t02.batasCm, 230.59);
  assert.equal(t02.soundingId, 4);
  assert.equal(t02.tinggiCm, 98.5);
  assert.equal(t02.liter, 8628.6);
  assert.equal(t02.stokSistem, 8590);
  assert.equal(t02.selisih, 38.6);
  assert.equal(t02.toleransi, 100);
  assert.equal(t02.status, 'OK');
  assert.equal(t02.editable, true);
  assert.equal(t02.updatedBy, 'QA E2E Staging');
  const ft03 = by('FT03');
  assert.equal(ft03.status, 'SELISIH');
  assert.equal(ft03.selisih, -3350);
  assert.equal(by('T01').status, 'BELUM');
  assert.equal(by('T01').soundingId, null);
  assert.equal(by('T01').editable, false);
  // FT04: belum berlaku (tgl_saldo_awal null, status null) -> bukan BELUM, tidak dihitung
  assert.equal(by('FT04').berlaku, false);
  assert.equal(by('FT04').status, 'TIDAK_BERLAKU');
  const p = u.progressSummary(d);
  assert.equal(p.doneText, '2 dari 6 tangki sudah disonding');
  assert.equal(p.lockText, '4 tangki belum \u2192 transaksi 03-12-2026 terkunci');
  assert.equal(u.formatOpsDateTime(d.fillFrom), '03-12-2026 06.00');
});

test('hari berjalan: POST 422 -> pesan BE (diagnostic.message), bukan hitungan FE; hari belum berakhir', async () => {
  const u = await load();
  const e = u.soundingSaveError(httpErr(422, 'POST /fuel-management/soundings (hari belum berakhir 422)'));
  assert.equal(e.status, 422);
  assert.equal(e.message, 'Baru bisa diisi mulai 2026-12-07 06:00 WITA');
  assert.equal(e.detail, 'Sonding tutup 2026-12-06 baru bisa diisi mulai 2026-12-07 06:00 WITA');
  assert.equal(e.refresh, false);
  assert.ok(!('canCloseDay' in u), 'FE tidak lagi menghitung buka/tutup sendiri');
});

test('409 sudah ada & 409 terkunci: pesan BE + muat ulang; bukan kunci SONDING_BELUM', async () => {
  const u = await load();
  const dup = httpErr(409, 'POST /fuel-management/soundings (409 sudah ada)');
  const e1 = u.soundingSaveError(dup);
  assert.equal(e1.status, 409);
  assert.equal(e1.message, 'Sonding tutup T02 2026-12-02 sudah ada; gunakan ubah (PUT)');
  assert.equal(e1.refresh, true);
  const lock = httpErr(409, 'PUT /fuel-management/soundings/:id (409 terkunci)');
  const e2 = u.soundingSaveError(lock);
  assert.equal(e2.code, 'SONDING_TERKUNCI');
  assert.match(e2.message, /terkunci: tangki sudah punya transaksi hari operasional 2026-12-03/);
  assert.equal(e2.refresh, true);
  assert.equal(u.parseSondingLock(dup), null);
  assert.equal(u.parseSondingLock(lock), null);
});

test('normalizeSoundingDetail (GET /:id & POST/PUT rows): rincian, transaksi, riwayat, terkunci', async () => {
  const u = await load();
  const d = u.normalizeSoundingDetail(sample('GET /fuel-management/soundings/:id'));
  assert.equal(d.id, 4);
  assert.equal(d.row.kode, 'T02');
  assert.equal(d.row.liter, 8628.6);
  assert.equal(d.row.stokSistem, 8590);
  assert.equal(d.row.status, 'OK');
  assert.equal(d.editable, false);
  assert.deepEqual(d.transaksiBerikutnya, ['SK-2612-0033', 'TRF-2612-0011', 'TRF-2612-0012']);
  const dl = u.normalizeSoundingDetail({ rows: { ...sample('GET /fuel-management/soundings/:id').rows, alasan_tidak_bisa_ubah: 'Tangki T02 sudah punya transaksi' } });
  assert.equal(dl.lockedReason, 'Tangki T02 sudah punya transaksi');
  assert.equal(d.lockedReason, '');
  assert.equal(d.periode, '02-12-2026 07.00 \u2013 03-12-2026 06.59 WITA');
  assert.equal(d.transaksi.length, 4);
  assert.deepEqual(d.transaksi.map((t) => t.liter), [-50, -100, 100, -60]);
  assert.equal(d.transaksi[2].jenis, 'KOREKSI');
  assert.equal(d.transaksi[0].waktu, '02-12-2026 07:30');
  assert.equal(d.riwayat.length, 1);
  assert.equal(d.riwayat[0].jenis, 'CREATE');
  assert.equal(d.riwayat[0].oleh, 'QA E2E Staging');
  assert.match(d.riwayat[0].perubahan, /Tinggi \(cm\): 98.5/);
  const put = u.normalizeSoundingDetail(sample('PUT /fuel-management/soundings/:id'));
  assert.equal(put.editable, true);
  assert.equal(put.riwayat.length, 2);
  assert.equal(put.riwayat[1].jenis, 'UPDATE');
  assert.equal(put.riwayat[1].alasan, 'QA FUEL-007 salah baca');
  assert.equal(put.riwayat[1].perubahan, 'Tinggi (cm): 5 \u2192 6; Sonding (L): 150 \u2192 180');
  const post = u.normalizeSoundingDetail(sample('POST /fuel-management/soundings'));
  assert.equal(post.id, 4);
});

test('payload POST/PUT sonding = nama field BE (tank_id, date_ops, tinggi_cm | liter, alasan)', async () => {
  const u = await load();
  const d = u.normalizeSoundingDay(sample('GET /fuel-management/soundings?date_ops=2026-12-02'));
  const cm = d.tanks.find((t) => t.kode === 'T02');
  assert.deepEqual(u.toSoundingPayload(cm, '98,5', '2026-12-02'), { tank_id: 2, date_ops: '2026-12-02', tinggi_cm: 98.5 });
  assert.deepEqual(u.toSoundingPayload(cm, '99', '2026-12-02', { catatan: 'QA', alasan: ' salah baca ' }), { tinggi_cm: 99, catatan: 'QA', alasan: 'salah baca' });
  const lit = { ...cm, inputMode: 'liter' };
  assert.deepEqual(u.toSoundingPayload(lit, '1300', '2026-12-02'), { tank_id: 2, date_ops: '2026-12-02', liter: 1300 });
  const put = u.toSoundingPayload(lit, '1300', '2026-12-02', { alasan: 'x' });
  assert.ok(!('liter_sonding' in put) && !('liter_sonding' in u.toSoundingPayload(lit, '1', '2026-12-02')));
  assert.ok(!('tank_id' in put) && !('date_ops' in put));
  assert.notEqual(u.validateReason(''), '');
  assert.equal(u.validateReason('x'), '');
  assert.notEqual(u.validateReason('a'.repeat(501)), '');
});

test('validasi input: cm <= batas_cm BE; liter <= kapasitas+1%', async () => {
  const u = await load();
  const d = u.normalizeSoundingDay(sample('GET /fuel-management/soundings?date_ops=2026-12-02'));
  const t = d.tanks.find((x) => x.kode === 'T01');
  assert.equal(u.validateSoundingInput(t, ''), 'Isi tinggi (cm)');
  assert.equal(u.validateSoundingInput(t, '-1'), 'Tidak boleh negatif');
  assert.equal(u.validateSoundingInput(t, '230,59'), '');
  assert.match(u.validateSoundingInput(t, '230,6'), /batas tera/);
  const lit = { ...t, inputMode: 'liter', kapasitas: 5000 };
  assert.equal(u.validateSoundingInput(lit, '5050'), '');
  assert.match(u.validateSoundingInput(lit, '5051'), /Melebihi kapasitas/);
});

test('preview cm->liter dari BE: body & respons asli; FE tidak menghitung sendiri', async () => {
  const u = await load();
  const d = u.normalizeSoundingDay(sample('GET /fuel-management/soundings?date_ops=2026-12-02'));
  const t02 = d.tanks.find((t) => t.kode === 'T02');
  assert.deepEqual(u.toPreviewPayload(t02, '50'), { tank_id: 2, tinggi_cm: 50 });
  const pv = u.normalizePreview(sample('POST /fuel-management/soundings/preview'));
  assert.equal(pv.liter, 4380);
  assert.equal(pv.tinggiCm, 50);
  assert.equal(pv.via, 'CM');
  assert.equal(u.literFromInput(t02, '50', pv).liter, 4380);
  assert.equal(u.literFromInput(t02, '50', null).pending, true); // belum ada jawaban BE
  assert.equal(u.literFromInput(t02, '50', { error: 'x' }).ok, false);
  assert.equal(u.literFromInput(t02, '', pv).ok, false);
  assert.equal(u.literFromInput({ ...t02, inputMode: 'liter' }, '123,5').liter, 123.5);
  assert.ok(!('previewLiters' in u) && !('toleranceLiter' in u) && !('computeSelisih' in u) && !('computeStatus' in u));
  const api = read('src/api/fuel-management.js');
  assert.match(api, /\$\{SOUNDING_BASE\}\/preview/);
  assert.ok(!/calcLiters/.test(read(`${V}/soundings/utils.js`)));
});

test('kunci 422 SONDING_BELUM (Solar Keluar & Transfer): rows.date_ops dipakai apa adanya (D-1)', async () => {
  const u = await load();
  for (const key of ['POST /fuel-management/dispensing (422 SONDING_BELUM)', 'POST /fuel-management/transfers (422 SONDING_BELUM)']) {
    const lock = u.parseSondingLock(httpErr(422, key));
    assert.equal(lock.tankId, 2, key);
    assert.equal(lock.kode, 'T02');
    assert.equal(lock.dateOps, '2026-12-02'); // BUKAN 2026-12-01 (tidak dikurangi dua kali)
    assert.equal(lock.tanggalTransaksi, '2026-12-03');
    assert.equal(u.lockMessage(lock), 'Tangki T02 terkunci \u2014 sonding tutup 02-12-2026 belum diisi.');
    assert.equal(u.lockLink(lock), '/fuel-management/soundings?date_ops=2026-12-02&tank_id=2');
  }
  // bukan 422 / bukan SONDING_BELUM / tanpa body -> null
  // kunci dikenali dari rows.code, bukan status HTTP (interceptor runtime tidak membawa status)
  assert.ok(u.parseSondingLock({ response: { status: 500, data: sample('POST /fuel-management/dispensing (422 SONDING_BELUM)') } }));
  assert.equal(u.parseSondingLock(httpErr(422, 'POST /fuel-management/soundings (hari belum berakhir 422)')), null);
  assert.equal(u.parseSondingLock(new Error('x')), null);
  // bentuk karangan T2a (code di atas body) tidak lagi dikenali
  assert.equal(u.parseSondingLock({ response: { status: 422, data: { code: 'SONDING_BELUM', tank_id: 3 } } }), null);
});

test('kunci lepas hanya saat tangki/tanggal/jam berubah (coba ulang), tetap saat form sama', async () => {
  const u = await load();
  const lock = { ...u.parseSondingLock(httpErr(422, 'POST /fuel-management/dispensing (422 SONDING_BELUM)')), stamp: u.lockStamp({ tanggal: '2026-12-03', jam: '08:00' }) };
  const same = { tanggal: '2026-12-03', jam: '08:00' };
  assert.equal(u.lockAppliesTo(lock, [2], same), true);
  assert.equal(u.lockAppliesTo(lock, [2, 9], same), true); // transfer: salah satu tangki
  assert.equal(u.lockAppliesTo(lock, [1], same), false); // tangki lain
  assert.equal(u.lockAppliesTo(lock, [2], { tanggal: '2026-12-04', jam: '08:00' }), false); // tanggal berubah
  assert.equal(u.lockAppliesTo(lock, [2], { tanggal: '2026-12-03', jam: '06:59' }), false); // jam berubah (06:59 vs 07:00)
  assert.equal(u.lockAppliesTo(lock, [2], { tanggal: '2026-12-03', jam: '07:00' }), false);
  assert.equal(u.lockAppliesTo(lock, [2], { tanggal: '2026-12-03', jam: '' }), false); // tanpa jam != 08:00
  assert.equal(u.lockAppliesTo(null, [2], same), false);
  // form Solar Keluar & Transfer meneruskan nilai form + sidik; tombol tetap dimatikan saat terkunci
  for (const f of ['dispensing/form.js', 'transfers/form.js']) {
    const s = read(`${V}/${f}`);
    assert.match(s, /lockStamp\(values\)/, f);
    assert.match(s, /lockAppliesTo\(lock, \[[^\]]+\], values\)/, f);
    assert.match(s, /disabled=\{saving \|\| !canSave \|\| locked\}/, f);
  }
});

test('rekap (GET /recap): matriks hari x tangki, ringkasan BE, sel belum-berlaku', async () => {
  const u = await load();
  const r = u.normalizeRecap(sample('GET /fuel-management/soundings/recap'));
  assert.deepEqual(r.dates, ['2026-12-01', '2026-12-02', '2026-12-03']);
  assert.equal(r.tanks.length, 7);
  assert.equal(r.tanks[0].tankId, 3);
  assert.equal(r.cells.length, 21);
  assert.equal(r.summary.total, 12);
  assert.deepEqual({ ok: r.summary.ok, selisih: r.summary.selisih, belum: r.summary.belum, sonding: r.summary.sonding }, { ok: 1, selisih: 2, belum: 9, sonding: 3 });
  assert.equal(r.summary.totalSelisihAbs, 6723.6);
  assert.equal(r.summary.okPercent, 33.3);
  const c = u.recapCell(r, '2026-12-02', 2);
  assert.equal(c.soundingId, 4);
  assert.equal(c.selisih, 38.6);
  assert.equal(c.status, 'OK');
  const ft03 = u.recapCell(r, '2026-12-03', 5);
  assert.deepEqual({ id: ft03.soundingId, s: ft03.selisih, st: ft03.status }, { id: 6, s: -3335, st: 'SELISIH' });
  // sebelum wajib_mulai (status null, berlaku) -> bukan BELUM
  assert.equal(u.recapCell(r, '2026-12-01', 3).status, 'TIDAK_WAJIB');
  // tangki belum berlaku (FT04)
  assert.equal(u.recapCell(r, '2026-12-02', 6).status, 'TIDAK_BERLAKU');
  assert.equal(u.recapCell(r, '2026-12-02', 3).status, 'BELUM');
  assert.equal(u.RECAP_CARDS(r.summary).length, 4);
  // filter status=BELUM & tank_id=2 : hanya sel milik tangki terpilih
  const f = u.normalizeRecap(sample('GET /fuel-management/soundings/recap?status=BELUM&tank_id='));
  assert.equal(f.tanks.length, 1);
  assert.equal(f.cells.length, 1);
  assert.equal(f.summary.belum, 1);
  assert.equal(u.recapCell(f, '2026-12-03', 2).status, 'BELUM');
});

test('rekap: filter (maks 62 hari inklusif seperti BE) & unduh Excel (meta BE)', async () => {
  const u = await load();
  assert.notEqual(u.validateRecapFilter({ dari: '2026-12-05', sampai: '2026-12-01' }), '');
  assert.equal(u.validateRecapFilter({ dari: '2026-10-01', sampai: '2026-12-01' }), ''); // 62 hari
  assert.notEqual(u.validateRecapFilter({ dari: '2026-10-01', sampai: '2026-12-02' }), ''); // 63 hari
  const meta = sample('GET /fuel-management/soundings/recap?format=xlsx (meta)');
  assert.equal(meta.sheets.join('|'), 'Rincian|Matriks Selisih');
  assert.match(meta.content_type, /spreadsheetml\.sheet/);
  const api = read('src/api/fuel-management.js');
  assert.match(api, /format: 'xlsx'/);
  assert.match(api, /responseType: 'blob'/);
  assert.equal(u.recapFilename('2026-12-01', '2026-12-03'), 'Rekap-Sonding-2026-12-01_2026-12-03.xlsx');
});

test('pengaturan: GET awal, PUT respons, riwayat; payload PUT = toleransi_persen/wajib_mulai/alasan', async () => {
  const u = await load();
  const s0 = u.normalizeSettings(sample('GET /fuel-management/settings/sounding (awal)'));
  assert.equal(s0.toleransiPersen, 0.5);
  assert.equal(s0.wajibMulai, '');
  assert.equal(s0.riwayat.length, 0);
  assert.match(u.settingsSummary(s0), /Toleransi 0,5% kapasitas .* Kunci belum aktif/);
  const s1 = u.normalizeSettings(sample('PUT /fuel-management/settings/sounding'));
  assert.equal(s1.wajibMulai, '2026-12-02');
  assert.equal(s1.riwayat[0].oleh, 'QA E2E Staging');
  assert.equal(s1.riwayat[0].alasan, 'QA FUEL-007 go-live uji');
  assert.equal(s1.riwayat[0].perubahan, 'Wajib mulai: - \u2192 2026-12-02');
  const s2 = u.normalizeSettings(sample('GET /fuel-management/settings/sounding'));
  assert.equal(s2.toleransiPersen, 100);
  assert.equal(s2.riwayat.length, 3);
  assert.equal(s2.riwayat[0].perubahan, 'Toleransi (%): 0.01 \u2192 100');
  assert.deepEqual(u.toSettingsPayload({ toleransiPersen: '0,4', wajibMulai: '2026-12-06' }), { toleransi_persen: 0.4, wajib_mulai: '2026-12-06' });
  assert.deepEqual(u.toSettingsPayload({ toleransiPersen: '0,5', wajibMulai: '' }, ' uji '), { toleransi_persen: 0.5, wajib_mulai: null, alasan: 'uji' });
  assert.deepEqual(u.validateSettings({ toleransiPersen: '0,5', wajibMulai: '' }), {});
  assert.ok(u.validateSettings({ toleransiPersen: '', wajibMulai: '' }).toleransiPersen);
  assert.ok(u.validateSettings({ toleransiPersen: '101', wajibMulai: '' }).toleransiPersen);
  assert.deepEqual(u.settingsErrors({ response: { data: { diagnostic: { errors: { toleransi_persen: 'x', wajib_mulai: 'y' } } } } }), { toleransiPersen: 'x', wajibMulai: 'y' });
});

test('lampiran: GET /:id/attachments (BE) ; kontrak upload file multipart', async () => {
  const u = await load();
  const a = u.normalizeAttachments(sample('GET /fuel-management/soundings/:id/attachments'));
  assert.deepEqual(a, { rows: [], canManage: false });
  const api = read('src/api/fuel-management.js');
  assert.match(api, /data\.append\('file', file, file\.name\)/);
  assert.match(api, /\$\{SOUNDING_BASE\}\/\$\{id\}\/attachments/);
});

test('hari operasional WITA: 06.59 vs 07.00, default kemarin (tampilan saja)', async () => {
  const u = await load();
  assert.equal(u.operationalDay(new Date('2026-12-05T22:59:00Z')), '2026-12-05');
  assert.equal(u.operationalDay(new Date('2026-12-05T23:00:00Z')), '2026-12-06');
  assert.equal(u.defaultSoundingDate(new Date('2026-12-05T23:00:00Z')), '2026-12-05');
  assert.equal(u.addDays('2026-12-31', 1), '2027-01-01');
  assert.match(u.periodText('2026-12-05'), /07\.00 .* 06\.59 WITA/);
});

test('status: BE null/BELUM/OK/SELISIH; signedLiter', async () => {
  const u = await load();
  assert.equal(u.normalizeStatus(null), 'TIDAK_WAJIB');
  assert.equal(u.normalizeStatus(null, false), 'TIDAK_BERLAKU');
  assert.equal(u.normalizeStatus('BELUM'), 'BELUM');
  assert.equal(u.signedLiter(-30), '\u221230,00 L');
  assert.equal(u.signedLiter(25), '+25,00 L');
});

test('integrasi file: rute, tab, API, UI pakai hasil BE, Terima Solar tidak disentuh', () => {
  assert.match(read('src/app/(dashboard)/fuel-management/soundings/page.js'), /<FuelTransaksiTabs \/>/);
  assert.match(read('src/api/menu.js'), /"\/fuel-management\/soundings"/);
  const api = read('src/api/fuel-management.js');
  assert.match(api, /SOUNDING_BASE = '\/fuel-management\/soundings'/);
  assert.match(api, /SOUNDING_SETTING_URL = '\/fuel-management\/settings\/sounding'/);
  const dv = read(`${V}/soundings/day-views.js`);
  assert.ok(!/lockedReason/.test(dv), 'kolom Aksi/kartu HP tidak merender alasan terkunci (REV-2)');
  assert.ok(!/Terkunci/.test(dv), 'tidak ada teks Terkunci di daftar (REV-2)');
  const dd = read(`${V}/soundings/detail-dialog.js`);
  assert.match(dd, /d\.lockedReason/);
  assert.match(dd, /transaksiBerikutnya/);
  assert.match(dd, /Terkunci/);
  assert.match(dv, /previewSounding/);
  assert.match(dv, /setTimeout/); // debounce preview
  const idx = read(`${V}/soundings/index.js`);
  assert.match(idx, /closable = day\.canFill/);
  assert.match(idx, /pendingUploads/); // retry foto tanpa simpan ulang sonding (cegah duplikat)
  for (const f of ['dispensing/form.js', 'transfers/form.js']) assert.match(read(`${V}/${f}`), /SoundingLockBox/, f);
  assert.ok(!/sounding/i.test(read(`${V}/receipts/form.js`)), 'Terima Solar tidak boleh disentuh');
  assert.match(read(`${V}/master/index.js`), /SoundingSettingsCard/);
});

// ---------------------------------------------------------------------------------------------
// FUEL-007 FIX-1 (D-1): bentuk error RUNTIME. src/utils/axios.js me-reject dengan BODY langsung
// (`Promise.reject(error.response.data)`), TANPA response/status. Tes meniru persis itu.
// ---------------------------------------------------------------------------------------------
const interceptorReject = async (key) => {
  try {
    await Promise.reject(sample(key)); // persis interceptor
  } catch (err) {
    return err;
  }
  return null;
};

test('FIX-1 runtime: Solar Keluar & Transfer 422 SONDING_BELUM (body langsung) -> kunci dikenali', async () => {
  const u = await load();
  for (const key of ['POST /fuel-management/dispensing (422 SONDING_BELUM)', 'POST /fuel-management/transfers (422 SONDING_BELUM)']) {
    const err = await interceptorReject(key);
    assert.equal(err.response, undefined, 'bentuk runtime tidak punya response');
    const lock = u.parseSondingLock(err);
    assert.ok(lock, key);
    assert.equal(lock.tankId, 2);
    assert.equal(lock.kode, 'T02');
    assert.equal(lock.dateOps, '2026-12-02');
    assert.equal(lock.tanggalTransaksi, '2026-12-03');
    assert.equal(u.lockLink(lock), '/fuel-management/soundings?date_ops=2026-12-02&tank_id=2');
    assert.equal(u.lockMessage(lock), 'Tangki T02 terkunci \u2014 sonding tutup 02-12-2026 belum diisi.');
    const stamped = { ...lock, stamp: u.lockStamp({ tanggal: '2026-12-03', jam: '08:00' }) };
    assert.equal(u.lockAppliesTo(stamped, [2], { tanggal: '2026-12-03', jam: '08:00' }), true); // Simpan nonaktif
    assert.equal(u.lockAppliesTo(stamped, [2], { tanggal: '2026-12-04', jam: '08:00' }), false); // ganti tanggal -> aktif
    assert.equal(u.lockAppliesTo(stamped, [1], { tanggal: '2026-12-03', jam: '08:00' }), false); // ganti tangki -> aktif
  }
  // bukan SONDING_BELUM / bukan body BE -> null
  assert.equal(u.parseSondingLock(await interceptorReject('POST /fuel-management/soundings (hari belum berakhir 422)')), null);
  assert.equal(u.parseSondingLock(await interceptorReject('POST /fuel-management/soundings (409 sudah ada)')), null);
  assert.equal(u.parseSondingLock(await interceptorReject('PUT /fuel-management/soundings/:id (409 terkunci)')), null);
  assert.equal(u.parseSondingLock(new Error('Network Error')), null);
  assert.equal(u.parseSondingLock(null), null);
});

test('FIX-1 runtime: 409 terkunci/sudah ada (body langsung) -> pesan BE + muat ulang', async () => {
  const u = await load();
  const e1 = u.soundingSaveError(await interceptorReject('POST /fuel-management/soundings (409 sudah ada)'));
  assert.equal(e1.refresh, true);
  assert.equal(e1.status, 409);
  assert.equal(e1.message, 'Sonding tutup T02 2026-12-02 sudah ada; gunakan ubah (PUT)');
  const e2 = u.soundingSaveError(await interceptorReject('PUT /fuel-management/soundings/:id (409 terkunci)'));
  assert.equal(e2.code, 'SONDING_TERKUNCI');
  assert.equal(e2.refresh, true);
  assert.match(e2.message, /terkunci: tangki sudah punya transaksi hari operasional 2026-12-03/);
  // 422 hari berjalan (body langsung): pesan kolom BE, tanpa muat ulang
  const e3 = u.soundingSaveError(await interceptorReject('POST /fuel-management/soundings (hari belum berakhir 422)'));
  assert.equal(e3.refresh, false);
  assert.equal(e3.message, 'Baru bisa diisi mulai 2026-12-07 06:00 WITA');
  // kunci SONDING_BELUM bukan 409
  assert.equal(u.soundingSaveError(await interceptorReject('POST /fuel-management/dispensing (422 SONDING_BELUM)')).refresh, false);
  // galat jaringan tanpa body
  const e4 = u.soundingSaveError(new Error('Network Error'));
  assert.equal(e4.refresh, false);
  assert.equal(e4.message, 'Network Error');
});

test('FIX-1: halaman Sonding & form memakai helper (409 -> pesan + mutate; form -> setLock + kotak kunci)', () => {
  const idx = read(`${V}/soundings/index.js`);
  assert.match(idx, /if \(e\.refresh\) \{[\s\S]*setFormError\(e\.message\);[\s\S]*mutate\(\)/);
  for (const f of ['dispensing/form.js', 'transfers/form.js']) {
    const s = read(`${V}/${f}`);
    assert.match(s, /parseSondingLock\(err\)/, f);
    assert.match(s, /setLock\(/, f);
    assert.match(s, /SondingLockBox|lock-box/, f);
  }
  assert.match(read(`${V}/soundings/lock-box.js`), /sounding-lock-box/);
  assert.match(read(`${V}/soundings/lock-box.js`), /Isi sonding/);
});
