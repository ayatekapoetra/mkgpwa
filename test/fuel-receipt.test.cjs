const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { transform } = require('next/dist/build/swc');

const root = path.resolve(__dirname, '..');
const R = 'src/views/fuel-management/receipts';

// Muat utils.js (ESM) sebagai CommonJS; import relatif dipetakan ke modul lain yang juga ditranspilasi.
const cache = {};
async function loadFile(rel) {
  if (cache[rel]) return cache[rel];
  const { code } = await transform(fs.readFileSync(path.join(root, rel), 'utf8'), {
    filename: rel, jsc: { parser: { syntax: 'ecmascript' }, target: 'es2022' }, module: { type: 'commonjs' }
  });
  const mod = { exports: {} };
  cache[rel] = mod.exports;
  const dir = path.dirname(rel);
  const req = (spec) => {
    if (spec.startsWith('.')) {
      const base = path.join(dir, spec);
      const file = fs.existsSync(path.join(root, `${base}.js`)) ? `${base}.js` : path.join(base, 'index.js');
      return cache[file] || loadSync(file);
    }
    return require(spec);
  };
  // Muat dependensi relatif secara sinkron (sudah ditranspilasi di loadAll).
  const loadSync = (file) => {
    if (!preloaded[file]) throw new Error(`belum dimuat: ${file}`);
    return preloaded[file];
  };
  new Function('module', 'exports', 'require', code)(mod, mod.exports, req);
  cache[rel] = mod.exports;
  return mod.exports;
}
const preloaded = {};
async function load() {
  preloaded['src/views/fuel-management/master/utils.js'] = await loadFile('src/views/fuel-management/master/utils.js');
  preloaded['src/views/fuel-management/purchase-orders/utils.js'] = await loadFile('src/views/fuel-management/purchase-orders/utils.js');
  return loadFile(`${R}/utils.js`);
}
const src = (f) => fs.readFileSync(path.join(root, f), 'utf8');

// Bentuk respons BE nyata: { diagnostic: { error, message }, rows: ... } (pelajaran FUEL-003 D-1).
const ok = (rows) => ({ diagnostic: { error: false, message: 'OK' }, rows });

const RECEIPT_ROW = {
  id: 11, nomor: 'TR-2611-0001', po_id: 5, po_nomor: '5142-260183', pemasok_nama: 'PT. Bunkerindo Jaya Makmur',
  tanggal_terima: '2026-11-29', transportir_id: 2, transportir_nama: 'PT. Katana Global Trade', no_plat: 'DW 8775 GY',
  qty_surat_jalan: '10000.00', t2_k1_cm: '131.5', t2_k2_cm: '131.5', tank_id: 1, tank_kode: 'T01',
  tank_snapshot: { kode: 'T01', metode: 'LINEAR', tera_per_cm: 87.6, kapasitas_liter: 20000 },
  sonding_awal_cm: '8.5', sonding_awal_liter: '744.60', sonding_akhir_cm: '122.6', sonding_akhir_liter: '10739.76',
  penambahan_liter: '0.00', penambahan_keterangan: null, total_masuk: '9995.16', selisih_liter: '-4.84', status: 'MENUNGGU',
  createdby: 7, createdby_nama: 'Aulia'
};

test('normalizeReceipt: kolom string desimal MySQL jadi angka, selisih % dihitung bila BE tidak mengirim', async () => {
  const u = await load();
  const r = u.normalizeReceipt(RECEIPT_ROW);
  assert.equal(r.total_masuk, 9995.16);
  assert.equal(r.selisih_liter, -4.84);
  assert.equal(Math.round(r.selisih_pct * 100) / 100, -0.05);
  assert.equal(r.tank_kode, 'T01');
  assert.equal(r.tank_tera, 87.6);
  assert.equal(r.t2_k2_cm, 131.5);
  assert.equal(r.po_nomor, '5142-260183');
});

test('daftar Penerimaan: Jumlah order (L) dari po_qty_liter, 2 desimal; kosong -> "-"; kolom lama dihapus dari index.js', async () => {
  const u = await load();
  const r = u.normalizeReceipt({ ...RECEIPT_ROW, po_qty_liter: '10000.5' });
  assert.equal(u.formatNumber(r.po_qty_liter, 2, 2), '10.000,50');
  assert.equal(u.formatNumber(u.normalizeReceipt(RECEIPT_ROW).po_qty_liter, 2, 2), '-');
  const src = fs.readFileSync(path.join(root, R, 'index.js'), 'utf8');
  for (const h of ['>Nomor<', '>Tanggal<', 'Transportir / Plat', '>Tangki<']) assert.ok(!src.includes(h), h);
  assert.ok(src.indexOf('Order (L)') < src.indexOf('Masuk (L)'));
  assert.match(src, /colSpan = 8;/);
});

test('daftar Penerimaan: Sisa (L) setelah Jumlah order, sebelum Total masuk; sisa_berjalan 2 desimal, negatif minus, kosong "-"', async () => {
  const u = await load();
  const f = (v) => u.formatNumber(u.normalizeReceipt({ ...RECEIPT_ROW, sisa_berjalan: v }).sisa_berjalan, 2, 2);
  assert.equal(f('1500.5'), '1.500,50');
  assert.equal(f(-250), '-250,00');
  assert.equal(f(0), '0,00');
  assert.equal(f(null), '-');
  assert.equal(f(undefined), '-');
  const src = fs.readFileSync(path.join(root, R, 'index.js'), 'utf8');
  const i = (t) => src.indexOf(t);
  assert.ok(i('Order (L)') < i('Sisa (L)') && i('Sisa (L)') < i('Masuk (L)'));
  assert.ok(i('row.po_qty_liter') < i('row.sisa_berjalan') && i('row.sisa_berjalan') < i('row.total_masuk') && i('row.total_masuk') < i('row.selisih_liter'));
});

test('normalizeReceiptRows: rows array maupun paginator rows.data', async () => {
  const u = await load();
  assert.equal(u.normalizeReceiptRows(ok([RECEIPT_ROW]).rows).length, 1);
  assert.equal(u.normalizeReceiptRows({ data: [RECEIPT_ROW, RECEIPT_ROW], total: 2 }).length, 2);
  assert.deepEqual(u.normalizeReceiptRows(undefined), []);
});

test('normalizeReceiptDetail: bentuk {diagnostic, rows:{receipt, po, arrivals, events, permissions}}', async () => {
  const u = await load();
  const payload = ok({
    receipt: RECEIPT_ROW,
    po: { id: 5, nomor: '5142-260183', pemasok_nama: 'PT. Bunkerindo Jaya Makmur', qty_liter: '20000.00', status_terima: 'SEBAGIAN', qty_terverifikasi: '0', qty_menunggu: '9995.16', sisa: '20000.00' },
    arrivals: [RECEIPT_ROW, { ...RECEIPT_ROW, id: 12, nomor: 'TR-2611-0002', status: 'DRAFT', total_masuk: '9872.52' }],
    events: [{ aksi: 'DIBUAT', waktu: '2026-11-29 14:10:00' }],
    permissions: { can_verify: true, can_reject: true }
  });
  const d = u.normalizeReceiptDetail(payload);
  assert.equal(d.receipt.nomor, 'TR-2611-0001');
  assert.equal(d.po.qty_liter, 20000);
  assert.equal(d.po.menunggu, 9995.16);
  assert.equal(d.po.terverifikasi, 0);
  assert.equal(d.po.sisa, 20000);
  assert.equal(d.po.arrivals.length, 2);
  assert.equal(d.events.length, 1);
  assert.equal(d.permissions.can_verify, true);
  // Bentuk tanpa pembungkus receipt (rows = baris itu sendiri) tetap ditoleransi.
  assert.equal(u.normalizeReceiptDetail(ok(RECEIPT_ROW)).receipt.id, 11);
  assert.equal(u.normalizeReceiptDetail(ok({})), null);
});

test('normalizePoSummary: tanpa angka BE dihitung dari daftar kedatangan (hanya TERVERIFIKASI / MENUNGGU)', async () => {
  const u = await load();
  const s = u.normalizePoSummary({ id: 5, nomor: 'X', qty_liter: '20000' }, [
    { ...RECEIPT_ROW, id: 1, status: 'TERVERIFIKASI', total_masuk: '9995.16' },
    { ...RECEIPT_ROW, id: 2, status: 'MENUNGGU', total_masuk: '5000' },
    { ...RECEIPT_ROW, id: 3, status: 'DRAFT', total_masuk: '777' }
  ]);
  assert.equal(s.terverifikasi, 9995.16);
  assert.equal(s.menunggu, 5000);
  assert.equal(s.sisa, 10004.84); // contoh AC-07
  assert.equal(s.status_terima, 'BELUM');
});

test('normalizeReceivable + info banner PO (mockup 1)', async () => {
  const u = await load();
  const list = u.normalizeReceivable(ok([{ id: 5, nomor: '5142-260183', pemasok_nama: 'PT. Bunkerindo Jaya Makmur', qty_liter: '20000.00', qty_terverifikasi: '0.00', qty_menunggu: '0', sisa: '20000.00', status_terima: 'BELUM' }]));
  assert.equal(list.length, 1);
  assert.equal(u.poOptionLabel(list[0]), '5142-260183 · PT. Bunkerindo Jaya Makmur');
  assert.equal(u.poInfoText(list[0]), 'Qty PO 20.000 L · sudah diterima (terverifikasi) 0 L · sisa 20.000 L · Status pengiriman: Belum diterima');
});

test('normalizePreview: oracle AC-02 744,60 → 10.739,76 = 9.995,16, selisih −4,84', async () => {
  const u = await load();
  const p = u.normalizePreview(ok({ sonding_awal_liter: 744.6, sonding_akhir_liter: 10739.76, total_masuk: 9995.16, selisih_liter: -4.84, selisih_pct: -0.05, warnings: [] }));
  assert.equal(p.total_masuk, 9995.16);
  assert.equal(u.formatSelisih(p.selisih_liter, p.selisih_pct), '\u22124,84 L (\u22120,05%)');
  assert.equal(u.fmtL(p.total_masuk), '9.995,16 L');
});

test('warna selisih: 0 hijau, <1% oranye, ≥1% merah, kosong abu', async () => {
  const u = await load();
  assert.equal(u.selisihColor(0, 0), 'success.main');
  assert.equal(u.selisihColor(-4.84, -0.05), 'warning.main');
  assert.equal(u.selisihColor(150, 1.5), 'error.main');
  assert.equal(u.selisihColor(-150, -1.5), 'error.main');
  assert.equal(u.selisihColor(null, null), 'text.secondary');
  assert.equal(u.formatSelisih(3, 0.03), '+3,00 L (+0,03%)');
});

test('validasi form: wajib, sonding akhir > awal, keterangan wajib bila penambahan ≠ 0, tanggal ≤ hari ini', async () => {
  const u = await load();
  const e0 = u.validateReceiptForm(u.EMPTY_RECEIPT_FORM('2026-12-05'), { today: '2026-12-05' });
  for (const k of ['po', 'transportir', 'no_plat', 'qty_surat_jalan', 't2_k1_cm', 'tank', 'sonding_awal_cm', 'sonding_akhir_cm']) assert.ok(e0[k], k);
  assert.equal(e0.t2_k2_cm, undefined); // opsional
  const good = {
    ...u.EMPTY_RECEIPT_FORM('2026-12-05'), po: { id: 5 }, transportir: { id: 2 }, no_plat: 'dw 8775 gy', qty_surat_jalan: '10.000', t2_k1_cm: '131,5', t2_k2_cm: '',
    tank: { id: 1 }, sonding_awal_cm: '8,5', sonding_akhir_cm: '122,6', penambahan_liter: '0'
  };
  assert.deepEqual(u.validateReceiptForm(good, { today: '2026-12-05' }), {});
  assert.ok(u.validateReceiptForm({ ...good, sonding_akhir_cm: '8,5' }, { today: '2026-12-05' }).sonding_akhir_cm);
  assert.ok(u.validateReceiptForm({ ...good, sonding_akhir_cm: '5' }, { today: '2026-12-05' }).sonding_akhir_cm);
  assert.ok(u.validateReceiptForm({ ...good, penambahan_liter: '-105' }, { today: '2026-12-05' }).penambahan_keterangan);
  assert.equal(u.validateReceiptForm({ ...good, penambahan_liter: '-105', penambahan_keterangan: 'solar terpakai saat bongkar' }, { today: '2026-12-05' }).penambahan_keterangan, undefined);
  assert.equal(u.validateReceiptForm({ ...good, penambahan_liter: '' }, { today: '2026-12-05' }).penambahan_liter, undefined); // kosong = 0
  assert.ok(u.validateReceiptForm({ ...good, penambahan_liter: 'abc' }, { today: '2026-12-05' }).penambahan_liter);
  assert.ok(u.validateReceiptForm({ ...good, tanggal_terima: '2026-12-06' }, { today: '2026-12-05' }).tanggal_terima);
});

test('payload simpan & preview: angka id-ID jadi number, plat huruf besar, k2 kosong = null', async () => {
  const u = await load();
  const v = {
    ...u.EMPTY_RECEIPT_FORM('2026-11-29'), po: { id: 5 }, transportir: { id: 2 }, no_plat: ' dw 8775 gy ', qty_surat_jalan: '10.000', t2_k1_cm: '131,5', t2_k2_cm: '',
    tank: { id: 1 }, sonding_awal_cm: '8,5', sonding_akhir_cm: '122,6', penambahan_liter: '', penambahan_keterangan: ' '
  };
  const p = u.toReceiptPayload(v);
  assert.deepEqual(p, {
    po_id: 5, tanggal_terima: '2026-11-29', transportir_id: 2, no_plat: 'DW 8775 GY', qty_surat_jalan: 10000, t2_k1_cm: 131.5, t2_k2_cm: null,
    tank_id: 1, sonding_awal_cm: 8.5, sonding_akhir_cm: 122.6, penambahan_liter: 0, penambahan_keterangan: '', catatan: ''
  });
  assert.deepEqual(u.toPreviewPayload(v), { tank_id: 1, sonding_awal_cm: 8.5, sonding_akhir_cm: 122.6, penambahan_liter: 0, qty_surat_jalan: 10000 });
  assert.equal(u.canPreview(v), true);
  assert.equal(u.canPreview({ ...v, sonding_akhir_cm: '8,5' }), false);
  assert.equal(u.canPreview({ ...v, tank: null }), false);
});

test('receiptToForm: pemulihan data Edit ke input id-ID', async () => {
  const u = await load();
  const f = u.receiptToForm(u.normalizeReceipt(RECEIPT_ROW), {});
  assert.equal(f.tanggal_terima, '2026-11-29');
  assert.equal(f.qty_surat_jalan, '10000');
  assert.equal(f.sonding_akhir_cm, '122,6');
  assert.equal(f.penambahan_liter, '0');
  assert.equal(f.po.id, 5);
  assert.equal(f.tank.kode, 'T01');
});

test('aturan tombol per status & izin (receiptActions)', async () => {
  const u = await load();
  const acc = { read: true, insert: true, update: true, approve: true };
  const none = { read: true, insert: false, update: false, approve: false };
  const a = (status, perms, access) => u.receiptActions({ status }, perms, access);
  // DRAFT / DITOLAK: edit + ajukan bila izin update
  assert.deepEqual([a('DRAFT', null, acc).edit, a('DRAFT', null, acc).submit, a('DRAFT', null, acc).verify, a('DRAFT', null, acc).bast], [true, true, false, false]);
  assert.equal(a('DITOLAK', null, acc).submit, true);
  assert.equal(a('DRAFT', null, none).edit, false);
  // MENUNGGU: terkunci edit; verifikasi/tolak butuh izin approve
  assert.deepEqual([a('MENUNGGU', null, acc).edit, a('MENUNGGU', null, acc).verify, a('MENUNGGU', null, acc).reject, a('MENUNGGU', null, acc).bast], [false, true, true, false]);
  assert.equal(a('MENUNGGU', null, none).verify, false);
  // aturan self-verify: BE mengirim can_verify=false (pembuat) tetapi can_reject=true → hanya Tolak
  const self = a('MENUNGGU', { can_verify: false, can_reject: true, reason_if_disabled: 'Anda pembuatnya' }, acc);
  assert.deepEqual([self.verify, self.reject, self.reason], [false, true, 'Anda pembuatnya']);
  // TERVERIFIKASI: hanya BAST aktif
  const v = a('TERVERIFIKASI', null, acc);
  assert.deepEqual([v.edit, v.submit, v.verify, v.reject, v.bast], [false, false, false, false, true]);
  assert.equal(a('MENUNGGU', null, acc).bast, false); // BAST nonaktif sebelum TERVERIFIKASI
  // Tutup PO
  assert.equal(u.canClosePo({ status_terima: 'SEBAGIAN' }, null, acc), true);
  assert.equal(u.canClosePo({ status_terima: 'DITUTUP' }, null, acc), false);
  assert.equal(u.canClosePo({ status_terima: 'BELUM' }, null, none), false);
  assert.equal(u.canClosePo({ status_terima: 'BELUM' }, { can_close: true }, none), true);
});

test('label BAST, chip status & status terima', async () => {
  const u = await load();
  const r = { total_masuk: 9995.16, qty_surat_jalan: 10000 };
  assert.equal(u.bastLabel(u.BAST_OPTIONS[0], r), 'Sesuai aktual + toleransi (9.995,16 L)');
  assert.equal(u.bastLabel(u.BAST_OPTIONS[1], r), 'Sesuai qty surat jalan (10.000,00 L)');
  assert.equal(u.receiptStatusChip('MENUNGGU').label, 'Menunggu verifikasi');
  assert.equal(u.terimaChip('SEBAGIAN').label, 'Diterima sebagian');
  assert.equal(u.terimaChip(undefined).label, 'Belum diterima');
});

test('wiring: route, API receipts, kartu Penerimaan di Detail PO, tanpa mengubah fungsi lama', () => {
  assert.match(src('src/app/(dashboard)/fuel-management/receipts/page.js'), /views\/fuel-management\/receipts/);
  assert.match(src('src/app/(dashboard)/fuel-management/receipts/new/page.js'), /receipts\/form/);
  assert.match(src('src/app/(dashboard)/fuel-management/receipts/[id]/page.js'), /receipts\/detail/);
  assert.match(src('src/app/(dashboard)/fuel-management/receipts/[id]/edit/page.js'), /ReceiptForm key=\{id\} id=\{id\}/);
  const api = src('src/api/fuel-management.js');
  for (const f of ['/fuel-management/receipts', 'bast.pdf', '/preview', '${PO_BASE}/receivable', '/close', "'verify'", "'reject'", "'submit'"]) assert.ok(api.includes(f), f);
  assert.match(src('src/views/fuel-management/purchase-orders/detail.js'), /<PoReceiptCard[\s\S]*title="Penerimaan"/);
});

test('form memakai ulang komponen lampiran FUEL-003 dan tombol sesuai mockup', () => {
  const f = src(`${R}/form.js`);
  assert.match(f, /AttachButton, AttachmentChips/);
  for (const t of ['Simpan Draft', 'Ajukan Verifikasi', 'Batal', 'Total masuk = (sonding akhir']) assert.ok(f.includes(t), t);
  // N-1 (pelajaran FUEL-003): ulang Simpan/Ajukan setelah gagal sebagian memperbarui draft yang sama.
  assert.match(f, /postSave\?\.id \|\| id/);
});

// D-1 FIX-1: bentuk ASLI BE GET /purchase-orders/:id (FuelPoService.show + FuelReceiptService.poSummary):
// rows.po TANPA status_terima/alasan_tutup; ringkasan di rows.penerimaan { status_terima, qty_liter, terverifikasi, menunggu, sisa, alasan_tutup, ditutup_at, kedatangan[] }.
const bePoDetail = (pen) => ({ diagnostic: { ok: true }, rows: { po: { id: 15, nomor: '5142-260187', status: 'DISETUJUI', qty_liter: '13000.00', pemasok_nama: 'PT. Bunkerindo Jaya Makmur' }, permissions: {}, penerimaan: pen } });
const KED = [{ id: 7, nomor: 'TR-2612-0007', tanggal_terima: '2026-12-05', status: 'TERVERIFIKASI', total_masuk: 10035.16 }];
const penBase = { qty_liter: 13000, terverifikasi: 10035.16, menunggu: 0, sisa: 2964.84, alasan_tutup: null, ditutup_at: null, kedatangan: KED };

for (const [status, extra] of [
  ['BELUM', { terverifikasi: 0, sisa: 13000, kedatangan: [] }],
  ['SEBAGIAN', {}],
  ['PENUH', { terverifikasi: 13002.5, sisa: -2.5 }],
  ['DITUTUP', { alasan_tutup: 'Supplier tidak mengirim sisa', ditutup_at: '2026-12-05 18:30:00' }]
]) {
  test(`normalizePoDetailSummary: payload BE asli ${status}`, async () => {
    const u = await load();
    const body = bePoDetail({ ...penBase, ...extra, status_terima: status });
    const s = u.normalizePoDetailSummary({ ...body.rows.po, id: 15 }, body.rows.penerimaan, []);
    assert.equal(s.status_terima, status);
    assert.equal(s.qty_liter, 13000);
    assert.equal(s.terverifikasi, extra.terverifikasi ?? 10035.16);
    assert.equal(s.sisa, extra.sisa ?? 2964.84);
    assert.equal(s.arrivals.length, (extra.kedatangan || KED).length);
    assert.equal(s.alasan_tutup, extra.alasan_tutup || '');
    // Tombol Tutup PO: tersembunyi hanya saat DITUTUP.
    assert.equal(u.canClosePo(s, null, { approve: true }), status !== 'DITUTUP');
    if (status === 'DITUTUP') assert.equal(s.ditutup_at, '2026-12-05 18:30:00');
  });
}

test('normalizePoDetailSummary: tanpa rows.penerimaan memakai po.* lalu daftar receipts', async () => {
  const u = await load();
  const s = u.normalizePoDetailSummary({ id: 1, qty_liter: '100', status_terima: 'SEBAGIAN' }, null, [{ ...RECEIPT_ROW, status: 'TERVERIFIKASI', total_masuk: '40' }]);
  assert.equal(s.status_terima, 'SEBAGIAN');
  assert.equal(s.terverifikasi, 40);
  assert.equal(s.sisa, 60);
});

test('detail.js memakai normalizePoDetailSummary(detail.penerimaan); kartu menampilkan alasan + waktu tutup', () => {
  const d = fs.readFileSync(path.join(root, 'src/views/fuel-management/purchase-orders/detail.js'), 'utf8');
  assert.match(d, /normalizePoDetailSummary\(\{ \.\.\.po, id: po\.id \?\? id \}, detail\?\.penerimaan/);
  const c = fs.readFileSync(path.join(root, R, 'PoReceiptCard.js'), 'utf8');
  assert.match(c, /formatDateTime\(summary\.ditutup_at\)/);
});

// REV-2 FUEL-005: panel ringkasan (fixture = respons BE asli staging 479c4d3).
test('REV-2 summary: normalizer respons BE asli + teks "<po> PO, <liter> L"', async () => {
  const u = await load();
  const real = { diagnostic: { ver: 1, error: false }, rows: { dalam_perjalanan: { po: 0, liter: 0 }, menunggu_verifikasi: { po: 1, liter: 9986.4 } } };
  const s = u.normalizeReceiptSummary(real);
  assert.deepEqual(s.dalam_perjalanan, { po: 0, liter: 0 });
  assert.equal(u.summaryText(s.dalam_perjalanan), '0 PO, 0 L');
  assert.equal(u.summaryText(s.menunggu_verifikasi), '1 PO, 9.986,4 L');
  const nz = u.normalizeReceiptSummary({ diagnostic: { ver: 1, error: false }, rows: { dalam_perjalanan: { po: 2, liter: 20000 }, menunggu_verifikasi: { po: 1, liter: 9995.16 } } });
  assert.equal(u.summaryText(nz.dalam_perjalanan), '2 PO, 20.000 L');
  assert.equal(u.summaryText(nz.menunggu_verifikasi), '1 PO, 9.995,16 L');
});

test('REV-2 summary: gagal/kosong -> "-"; index.js memakai hook & judul panel', async () => {
  const u = await load();
  for (const bad of [null, undefined, {}, { diagnostic: { error: true }, rows: {} }]) {
    const s = u.normalizeReceiptSummary(bad);
    assert.equal(u.summaryText(s.dalam_perjalanan), '-');
    assert.equal(u.summaryText(s.menunggu_verifikasi), '-');
  }
  const idx = src(`${R}/index.js`);
  assert.match(idx, /useReceiptSummary/);
  assert.match(idx, /Dalam perjalanan/);
  assert.match(idx, /Menunggu verifikasi/);
  assert.match(src('src/api/fuel-management.js'), /RECEIPT_BASE\}\/summary/);
});
