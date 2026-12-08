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
  await loadFile(`${V}/soundings/utils.js`);
  await loadFile(`${V}/branches/utils.js`); // FUEL-008: reports/utils memakai reportBranchOptions
  return loadFile(`${V}/reports/utils.js`);
}
async function loadMenu() {
  const src = fs.readFileSync(path.join(root, 'src/api/menu.js'), 'utf8');
  const start = src.indexOf('export const FUEL_TRANSAKSI_ID');
  const end = src.indexOf('const menuIconsCache');
  const { code } = await transform(src.slice(start, end), {
    filename: 'menu-pure.js', jsc: { parser: { syntax: 'ecmascript' }, target: 'es2022' }, module: { type: 'commonjs' }
  });
  const mod = { exports: {} };
  new Function('module', 'exports', code)(mod, mod.exports);
  return mod.exports;
}
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const item = (id, title, url) => ({ id, title, type: 'item', url, icon: 'x' });
const fuel = (urls) => ({ id: 'fuel', title: 'Fuel Management', type: 'collapse', children: urls.map(([t, u]) => item(t, t, u)) });

test('menu: Fuel Management = Master | Transaksi | Laporan', async () => {
  const m = await loadMenu();
  const out = m.mergeFuelLaporanMenu(m.mergeFuelTransaksiMenu([fuel([
    ['Master', '/fuel-management/master'], ['Laporan', '/fuel-management/reports'],
    ['Stok Solar', '/fuel-management/stock'], ['Penerimaan', '/fuel-management/receipts']
  ])]));
  assert.deepEqual(out[0].children.map((k) => k.title), ['Master', 'Transaksi', 'Laporan']);
  const lap = out[0].children[2];
  assert.equal(lap.url, '/fuel-management/reports');
  assert.equal(m.isMenuItemActive(lap, '/fuel-management/reports'), true);
  assert.equal(m.isMenuItemActive(lap, '/fuel-management/reports?tab=pit'.split('?')[0]), true);
  assert.equal(m.isMenuItemActive(out[0].children[1], '/fuel-management/reports'), false);
});

test('menu: tanpa izin Laporan -> menu identik (referensi sama); menu non-fuel tak berubah', async () => {
  const m = await loadMenu();
  const input = [fuel([['Master', '/fuel-management/master']]), item('home', 'Home', '/home')];
  assert.equal(m.mergeFuelLaporanMenu(input), input);
});

test('menu: Laporan tanpa Transaksi tetap muncul di akhir', async () => {
  const m = await loadMenu();
  const out = m.mergeFuelLaporanMenu([fuel([['Laporan', '/fuel-management/reports'], ['Master', '/fuel-management/master']])]);
  assert.deepEqual(out[0].children.map((k) => k.title), ['Master', 'Laporan']);
});


// ===== FUEL-006 T2b: kontrak BE asli (fixture byte-identik samples.json BE 2b29291 (FIX-1)) =====
const FIXTURE_SHA256 = '288098903d1479e4f15210875d8eb30d13890aed4330243bb3c0d71e3757ce61';
const fixtureRaw = () => fs.readFileSync(path.join(root, 'test/fixtures/fuel-006-be-samples.json'));
const S = () => JSON.parse(fixtureRaw().toString('utf8'));
const KEYS = ['purchases', 'receipts', 'dispensing', 'stock-mutation', 'partners', 'efficiency', 'pit-usage', 'soundings'];
const sample = (name) => S()[name];

test('fixture = samples.json BE byte-identik (sha256)', () => {
  const crypto = require('node:crypto');
  assert.equal(crypto.createHash('sha256').update(fixtureRaw()).digest('hex'), FIXTURE_SHA256);
});

test('8 tab = kunci rute BE persis; tab tampil hanya yang ada di access (fail-closed)', async () => {
  const u = await load();
  assert.deepEqual(u.REPORT_TABS.map((t) => t.key), KEYS);
  assert.deepEqual(u.REPORT_TABS.map((t) => t.endpoint), KEYS);
  assert.deepEqual(u.REPORT_TABS.map((t) => t.label), ['Pembelian', 'Penerimaan', 'Solar Keluar', 'Mutasi Stok', 'Utang/Piutang Mitra', 'Efisiensi Unit', 'Pemakaian per Pit', 'Rekonsiliasi Sonding']);
  const acc = u.resolveReportAccess({ data: sample('GET reports/access') });
  assert.equal(acc.status, 'ok');
  assert.deepEqual(acc.reports, KEYS);
  assert.equal(u.visibleReportTabs(acc.reports).length, 8);
  // subset
  const sub = u.resolveReportAccess({ data: { diagnostic: { error: false }, rows: { can_read: true, reports: ['receipts', 'pit-usage', 'tidak-dikenal'] } } });
  assert.deepEqual(u.visibleReportTabs(sub.reports).map((t) => t.key), ['receipts', 'pit-usage']);
  assert.equal(u.resolveReportTab('purchases', sub.reports), 'receipts');
  assert.equal(u.resolveReportTab('pit-usage', sub.reports), 'pit-usage');
  assert.equal(u.resolveReportTab('x', []), '');
});

test('akses fail-closed: 403 (body), 401 (body), error jaringan, can_read=false/hilang, daftar kosong, loading', async () => {
  const u = await load();
  const forbidden = sample('GET reports/purchases tanpa izin (403)');
  const unauth = sample('GET reports/purchases tanpa token (401)');
  // interceptor me-reject body TANPA status
  const r403 = u.resolveReportAccess({ error: forbidden });
  assert.equal(r403.status, 'denied');
  assert.equal(r403.message, 'Tidak memiliki akses membaca Laporan Fuel');
  assert.deepEqual(r403.reports, []);
  assert.equal(u.resolveReportAccess({ error: unauth }).message, 'Missing or invalid Authorization header');
  assert.equal(u.resolveReportAccess({ error: new Error('Network Error') }).status, 'denied');
  assert.equal(u.resolveReportAccess({ data: forbidden }).status, 'denied');
  assert.equal(u.resolveReportAccess({ data: null }).status, 'denied'); // belum ada data & tak loading
  assert.equal(u.resolveReportAccess({ data: { rows: { can_read: false, reports: KEYS } } }).status, 'denied');
  assert.equal(u.resolveReportAccess({ data: { rows: { reports: KEYS } } }).status, 'denied');
  assert.equal(u.resolveReportAccess({ data: { rows: { can_read: true, reports: [] } } }).status, 'denied');
  assert.equal(u.resolveReportAccess({ data: { rows: { can_read: 'true', reports: KEYS } } }).status, 'denied');
  assert.equal(u.resolveReportAccess({ loading: true }).status, 'loading');
});

test('error 401/403/422 dibaca dari body yang di-reject (Promise.reject(body)), tanpa status', async () => {
  const u = await load();
  for (const [name, expected] of [
    ['GET reports/purchases tanpa token (401)', 'Missing or invalid Authorization header'],
    ['GET reports/purchases tanpa izin (403)', 'Tidak memiliki akses membaca Laporan Fuel'],
    ['GET reports/dispensing rentang > 366 hari (422)', 'Rentang maksimal 366 hari (Maksimal 366 hari (rentang 705 hari))']
  ]) {
    const caught = await Promise.reject(sample(name)).catch((e) => e);
    assert.equal(caught.response, undefined);
    assert.equal(u.reportErrorMessage(caught), expected);
  }
  assert.equal(u.reportErrorMessage(null, 'cadangan'), 'cadangan');
  assert.equal(u.reportErrorMessage({}, 'cadangan'), 'cadangan');
  // bentuk unduhan blob (blobError mengisi err.diagnostic) dan bentuk {response:{data}}
  assert.equal(u.reportErrorMessage({ diagnostic: { message: 'format harus xlsx atau pdf' } }), 'format harus xlsx atau pdf');
  assert.equal(u.reportErrorMessage({ response: { data: sample('GET reports/purchases tanpa izin (403)') } }), 'Tidak memiliki akses membaca Laporan Fuel');
});

test('normalizeReport: 8 laporan fixture asli -> kartu dari cards BE, tabel dari columns BE, total = total BE', async () => {
  const u = await load();
  const names = {
    purchases: 'GET reports/purchases', receipts: 'GET reports/receipts', dispensing: 'GET reports/dispensing', 'stock-mutation': 'GET reports/stock-mutation',
    partners: 'GET reports/partners', efficiency: 'GET reports/efficiency', 'pit-usage': 'GET reports/pit-usage', soundings: 'GET reports/soundings'
  };
  for (const key of KEYS) {
    const raw = sample(names[key]);
    const rep = u.normalizeReport(raw, key);
    assert.equal(rep.ok, true, key);
    assert.equal(rep.report, key);
    assert.equal(rep.cards.length, raw.rows.cards.length);
    const cards = u.buildCards(rep);
    assert.equal(cards.length, raw.rows.cards.length);
    cards.forEach((c, i) => {
      assert.equal(c.label, raw.rows.cards[i].label);
      assert.deepEqual(c.values.map((v) => v.key), ['hari_ini', 'mtd', 'ytd', 'rentang']);
    });
    assert.equal(rep.tables.length, Object.keys(raw.rows.tables).length);
    rep.tables.forEach((t) => {
      const src = raw.rows.tables[t.key];
      assert.deepEqual(t.columns, src.columns);
      assert.equal(t.rows.length, src.rows.length);
      assert.equal(t.title, src.title);
      assert.deepEqual(t.total, src.total || null);
    });
    // setiap sel baris terformat tanpa error; kolom BE dipakai apa adanya (tak ada kolom asumsi)
    rep.tables.forEach((t) => t.rows.forEach((r) => t.columns.forEach((c) => assert.equal(typeof u.formatCell(c, r), 'string'))));
  }
});

test('kartu: 4 jendela Hari ini/MTD/YTD/Rentang dari summary BE (bukan dihitung FE); angka id-ID', async () => {
  const u = await load();
  const rep = u.normalizeReport(sample('GET reports/purchases'), 'purchases');
  const [po, vol, rp] = u.buildCards(rep);
  assert.equal(po.label, 'Jumlah PO');
  assert.deepEqual(po.values.map((v) => v.value), ['0', '11', '11', '11']);
  assert.equal(vol.values[3].value, '188.000');
  assert.equal(rp.values[3].value, 'Rp 4.136.000.000');
  assert.equal(po.values[3].range, '01-11-2026 s/d 06-12-2026');
  assert.equal(po.values[0].range, '06-12-2026');
  const disp = u.buildCards(u.normalizeReport(sample('GET reports/dispensing'), 'dispensing'));
  assert.equal(disp[0].values[1].value, '3.440,75'); // MTD
  assert.equal(disp[0].values[3].value, '3.461,75'); // rentang
  // jendela hilang -> strip
  const noWin = u.buildCards({ cards: [{ key: 'a', label: 'A', type: 'num' }], summary: {} });
  assert.deepEqual(noWin[0].values.map((v) => v.value), ['\u2014', '\u2014', '\u2014', '\u2014']);
});

test('nol/kosong/negatif: format angka & sel null', async () => {
  const u = await load();
  assert.equal(u.fmtNum(0), '0');
  assert.equal(u.fmtNum(-43892.16), '\u221243.892,16');
  assert.equal(u.fmtNum(null), '\u2014');
  assert.equal(u.fmtInt(1234567), '1.234.567');
  assert.equal(u.fmtRp(0), 'Rp 0');
  assert.equal(u.fmtPct(3.33), '3,33%');
  assert.equal(u.fmtDay('2026-11'), '11-2026');
  assert.equal(u.fmtDay('2026-12-06'), '06-12-2026');
  assert.equal(u.formatByType('text', null), '\u2014');
  // unit tanpa standar (efisiensi): aktual/standar/efektivitas null -> strip, tidak diubah jadi 0
  const eff = u.normalizeReport(sample('GET reports/efficiency'), 'efficiency');
  const ab = eff.tables.find((t) => t.key === 'dump_truck');
  const row = ab.rows[0];
  assert.equal(row.standar, null);
  assert.equal(u.formatCell(ab.columns.find((c) => c.key === 'standar'), row), '\u2014');
  assert.equal(u.formatCell(ab.columns.find((c) => c.key === 'efektivitas_pct'), row), '\u2014');
});

test('total tabel = objek total BE (global), baris total tidak dihitung dari baris tampil', async () => {
  const u = await load();
  const rep = u.normalizeReport(sample('GET reports/dispensing'), 'dispensing');
  const rin = rep.tables.find((t) => t.key === 'rincian');
  assert.equal(rin.total.jumlah, 3461.75);
  const col = rin.columns.find((c) => c.key === 'jumlah');
  assert.equal(u.formatTotalCell(col, rin.total, 8), '3.461,75');
  assert.equal(u.formatTotalCell(rin.columns[0], rin.total, 0), 'Total'); // total.ops_day = 'Total' dari BE
  // total palsu lebih besar dari jumlah baris -> FE menampilkan angka BE
  const fake = { ...sample('GET reports/dispensing') };
  fake.rows = JSON.parse(JSON.stringify(fake.rows));
  fake.rows.tables.rincian.rows = fake.rows.tables.rincian.rows.slice(0, 2);
  fake.rows.tables.rincian.total = { ops_day: 'Total', jumlah: 99999.5 };
  const t2 = u.normalizeReport(fake, 'dispensing').tables.find((t) => t.key === 'rincian');
  assert.equal(u.formatTotalCell(col, t2.total, 8), '99.999,5');
  // BE tanpa total (null) -> tidak ada baris total
  const harian = u.normalizeReport(sample('GET reports/stock-mutation?mode=harian'), 'stock-mutation').tables.find((t) => t.key === 'harian');
  assert.equal(harian.total, null);
  assert.equal(u.formatTotalCell(col, null, 8), '');
});

test('Rincian Solar Keluar terpotong: catatan tampil hanya bila terpotong=true; total tetap global', async () => {
  const u = await load();
  const rin = u.normalizeReport(sample('GET reports/dispensing'), 'dispensing').tables.find((t) => t.key === 'rincian');
  assert.equal(rin.truncated, null);
  assert.equal(u.truncationNote(rin), '');
  const cut = JSON.parse(JSON.stringify(sample('GET reports/dispensing')));
  cut.rows.tables.rincian.terpotong = true;
  cut.rows.tables.rincian.total_baris = 5321;
  cut.rows.tables.rincian.total = { ops_day: 'Total', jumlah: 123456.75 };
  const t = u.normalizeReport(cut, 'dispensing').tables.find((x) => x.key === 'rincian');
  assert.deepEqual(t.truncated, { shown: 41, total: 5321 });
  const note = u.truncationNote(t);
  assert.match(note, /41 dari 5\.321 baris/);
  assert.match(note, /Excel\/PDF/);
  assert.equal(t.total.jumlah, 123456.75);
});

test('mode dispensing harian/bulanan dan stock-mutation harian mengikuti kolom BE', async () => {
  const u = await load();
  const h = u.normalizeReport(sample('GET reports/dispensing'), 'dispensing').tables.find((t) => t.key === 'per_tangki');
  const b = u.normalizeReport(sample('GET reports/dispensing?mode=bulanan'), 'dispensing').tables.find((t) => t.key === 'per_tangki');
  assert.equal(h.columns[0].label, 'Hari operasional');
  assert.equal(u.formatCell(h.columns[0], h.rows[0]), '30-11-2026');
  assert.equal(b.columns[0].label, 'Bulan');
  assert.equal(u.formatCell(b.columns[0], b.rows[0]), '2026-11'); // BE bertipe text untuk bulan
  const sm = u.normalizeReport(sample('GET reports/stock-mutation?mode=harian'), 'stock-mutation');
  assert.deepEqual(sm.tables.map((t) => t.key), ['per_tangki', 'harian']);
  assert.equal(sm.filters.mode, 'harian');
  const tab = u.getReportTab('dispensing');
  assert.deepEqual(tab.filters.find((f) => f.key === 'mode').options.map((o) => o[0]), ['harian', 'bulanan']);
  assert.deepEqual(u.getReportTab('stock-mutation').filters.find((f) => f.key === 'mode').options.map((o) => o[0]), ['ringkas', 'harian']);
});

test('catatan & pengaturan sonding dari BE tampil; sonding parsial tidak disebut lengkap', async () => {
  const u = await load();
  const s = u.normalizeReport(sample('GET reports/soundings'), 'soundings');
  assert.equal(s.pengaturan.label, '(wajib belum aktif)');
  assert.equal(s.periode.sampai, '2026-12-05');
  const rentang = u.buildCards(s).find((c) => c.key === 'hari_wajib').values[3];
  assert.equal(rentang.value, '30');
  const ok = u.buildCards(s).find((c) => c.key === 'ok').values[3].value;
  const selisih = u.buildCards(s).find((c) => c.key === 'selisih').values[3].value;
  const belum = u.buildCards(s).find((c) => c.key === 'belum').values[3].value;
  assert.deepEqual([ok, selisih, belum], ['1', '12', '17']);
  assert.ok(u.normalizeReport(sample('GET reports/efficiency'), 'efficiency').catatan.length >= 3);
  assert.ok(u.normalizeReport(sample('GET reports/pit-usage'), 'pit-usage').catatan.length >= 2);
  // warna status sonding
  const st = s.tables.find((t) => t.key === 'rincian_harian').columns.find((c) => c.key === 'status');
  assert.equal(u.cellTone(st, 'SELISIH'), 'error.main');
  assert.equal(u.cellTone(st, 'OK'), 'success.main');
  assert.equal(u.cellTone({ key: 'ok' }, 'OK'), undefined);
});

test('respons usang / salah tab / error / bentuk aneh ditolak (rapid filter & tab change)', async () => {
  const u = await load();
  assert.equal(u.normalizeReport(sample('GET reports/receipts'), 'purchases').ok, false); // respons tab lain
  assert.equal(u.normalizeReport(sample('GET reports/purchases tanpa izin (403)'), 'purchases').ok, false);
  assert.equal(u.normalizeReport(sample('GET reports/purchases tanpa izin (403)'), 'purchases').message, 'Tidak memiliki akses membaca Laporan Fuel');
  assert.equal(u.normalizeReport(null, 'purchases').ok, false);
  assert.equal(u.normalizeReport({ rows: null }, 'purchases').ok, false);
  assert.equal(u.normalizeReport({ diagnostic: { error: false }, rows: { report: 'purchases' } }, 'purchases').ok, false);
  const src = read(`${V}/reports/index.js`);
  assert.match(src, /normalizeReport\(raw, tab\.key\)/);
  assert.match(src, /key=\{tabKey\}/); // ReportBody dipasang ulang per tab
  assert.match(read('src/api/fuel-management.js'), /keepPreviousData: false, shouldRetryOnError: false/);
});

test('rentang >366 hari: validasi FE + pesan 422 BE; param ke BE; default rentang', async () => {
  const u = await load();
  const now = new Date('2026-12-06T09:00:00+08:00');
  assert.deepEqual(u.defaultReportRange('dispensing', now), { dari: '2026-12-01', sampai: '2026-12-06' });
  assert.deepEqual(u.defaultReportRange('soundings', now), { dari: '2026-12-01', sampai: '2026-12-05' });
  assert.equal(u.defaultReportRange('purchases', new Date('2026-12-06T06:59:00+08:00')).sampai, '2026-12-05');
  assert.equal(u.validateReportFilter({ dari: '2026-01-01', sampai: '2026-12-31' }), '');
  assert.match(u.validateReportFilter({ dari: '2025-01-01', sampai: '2026-12-06' }), /366/);
  assert.match(u.validateReportFilter({ dari: '2026-12-07', sampai: '2026-12-06' }), /tidak boleh/);
  assert.match(u.validateReportFilter({ dari: '', sampai: '' }), /Isi tanggal/);
  assert.equal(u.defaultFilters('purchases', now).status, 'DISETUJUI');
  assert.equal(u.defaultFilters('dispensing', now).mode, 'harian');
  assert.equal(u.defaultFilters('stock-mutation', now).mode, 'ringkas');
  assert.deepEqual(u.buildReportParams({ dari: 'a', sampai: 'b', tank_id: '', mode: 'harian', include_menunggu: '0' }), { dari: 'a', sampai: 'b', mode: 'harian' });
  assert.deepEqual(u.buildReportParams({ dari: 'a', sampai: 'b', include_menunggu: '1' }), { dari: 'a', sampai: 'b', include_menunggu: '1' });
  // nama filter FE = nama filter BE (filters di fixture)
  const be = (n) => Object.keys(sample(n).rows.filters);
  const fe = (k) => u.getReportTab(k).filters.map((f) => f.key);
  assert.ok(fe('purchases').every((k) => be('GET reports/purchases').includes(k)));
  assert.ok(fe('receipts').every((k) => be('GET reports/receipts').includes(k)));
  assert.ok(fe('dispensing').every((k) => be('GET reports/dispensing').includes(k)));
  assert.ok(fe('stock-mutation').every((k) => be('GET reports/stock-mutation').includes(k)));
  assert.ok(fe('partners').every((k) => be('GET reports/partners').includes(k)));
  assert.ok(fe('efficiency').every((k) => be('GET reports/efficiency').includes(k)));
  assert.ok(fe('soundings').every((k) => be('GET reports/soundings').includes(k)));
  assert.ok(fe('pit-usage').every((k) => be('GET reports/pit-usage').includes(k)));
});

test('unduhan: nama file dari Content-Disposition, cadangan pola BE; error JSON tidak disimpan sebagai berkas', async () => {
  const u = await load();
  assert.equal(u.filenameFromDisposition('attachment; filename="laporan-fuel-purchases-2026-11-01_2026-12-06.pdf"'), 'laporan-fuel-purchases-2026-11-01_2026-12-06.pdf');
  assert.equal(u.filenameFromDisposition('attachment; filename=laporan.xlsx'), 'laporan.xlsx');
  assert.equal(u.filenameFromDisposition("attachment; filename*=UTF-8''laporan%20a.pdf"), 'laporan a.pdf');
  assert.equal(u.filenameFromDisposition('attachment; filename="../../etc/x.pdf"'), '.._.._etc_x.pdf');
  assert.equal(u.filenameFromDisposition(undefined), '');
  assert.equal(u.reportFilename('pit-usage', { dari: '2026-12-01', sampai: '2026-12-06' }, 'pdf'), 'laporan-fuel-pit-usage-2026-12-01_2026-12-06.pdf');
  assert.equal(u.reportFilename('receipts', { dari: '2026-12-01', sampai: '2026-12-06' }, 'xlsx'), 'laporan-fuel-receipts-2026-12-01_2026-12-06.xlsx');
  // meta BE di fixture: header nama file cocok pola cadangan FE
  const meta = sample('GET reports/receipts?format=pdf (meta)');
  assert.equal(u.filenameFromDisposition(meta.content_disposition), u.reportFilename('receipts', { dari: '2026-11-01', sampai: '2026-12-06' }, 'pdf'));
  const api = read('src/api/fuel-management.js');
  assert.match(api, /responseType: 'blob'/);
  assert.match(api, /toQuery\(\{ \.\.\.params, format \}\)/);
  assert.match(api, /filenameFromDisposition\(res\.headers\?\.\['content-disposition'\]\) \|\| fallbackName/);
  assert.match(api, /type\.includes\(wanted\)/); // body JSON bukan xlsx/pdf -> error
  assert.match(api, /throw await blobError\(err\)/);
  const ui = read(`${V}/reports/index.js`);
  assert.match(ui, /reportErrorMessage\(err, format === 'pdf'/); // error unduh ditampilkan
  assert.match(ui, /if \(downloading\) return/); // anti klik ganda
});

test('halaman: fail-closed (denied tanpa tab), tab geser, tombol hijau/merah, tanpa tautan baru ke halaman terlindungi', () => {
  const ui = read(`${V}/reports/index.js`);
  assert.match(ui, /useReportAccess/);
  assert.match(ui, /access\.status === 'denied'/);
  assert.match(ui, /access\.status === 'ok' && tabKey/);
  assert.match(ui, /variant="scrollable"/);
  assert.match(ui, /color="success"/);
  assert.match(ui, /color="error"/);
  assert.match(ui, /Cetak PDF/);
  assert.match(ui, /xs=\{12\} sm=\{6\} md=\{3\}/);
  assert.match(ui, /overflowX: 'auto'/);
  assert.match(ui, /reportLink\(reportKey/); // tautan FIX-2 (G-1) dibentuk dari ID BE
  const api = read('src/api/fuel-management.js');
  assert.doesNotMatch(api, /useReportAccess = \(\) => useAccessOf/); // tidak ada fallback "akses terbuka"
  const page = read('src/app/(dashboard)/fuel-management/reports/page.js');
  assert.match(page, /views\/fuel-management\/reports/);
});

test('halaman Penerimaan/Solar Keluar/Transfer/PO/Master dan axios.js tidak disentuh (cek dari git)', () => {
  const { execFileSync } = require('node:child_process');
  const base = '509c733'; // FUEL-008 sengaja menyentuh master + transfers/form.js; FUEL-009 sengaja menyentuh receipts/detail.js + utils.js (form.js Terima Solar tetap dijaga): dites di fuel-branch / fuel-receipt-toleransi
  const out = execFileSync('git', ['diff', '--name-only', base, '--', ...['receipts', 'dispensing', 'purchase-orders'].map((d) => `${V}/${d}`), 'src/utils/axios.js', ':(exclude)'+`${V}/receipts/detail.js`, ':(exclude)'+`${V}/receipts/utils.js`], { cwd: root, encoding: 'utf8' });
  assert.equal(out.trim(), '');
});

// ===== FUEL-006 FIX-2 (G-1): tautan dari baris laporan, dibentuk dari fixture BE asli =====
async function loadWith(files) {
  await load();
  for (const f of files) await loadFile(`${V}/${f}`);
}
const tbl = (name, key) => S()[name].rows.tables[key];

test('tautan: PO, Penerimaan, Solar Keluar, Transfer dibentuk dari ID fixture BE', async () => {
  const u = await load();
  const po = tbl('GET reports/purchases', 'daftar_po').rows[0];
  assert.equal(u.reportLink('purchases', 'daftar_po', 'nomor', po), `/fuel-management/purchase-orders/${po.po_id}`);
  const rc = tbl('GET reports/receipts', 'daftar').rows[0];
  assert.equal(u.reportLink('receipts', 'daftar', 'nomor', rc), `/fuel-management/receipts/${rc.receipt_id}`);
  const withPo = tbl('GET reports/receipts', 'daftar').rows.find((r) => r.po_id);
  if (withPo) assert.equal(u.reportLink('receipts', 'daftar', 'po_nomor', withPo), `/fuel-management/purchase-orders/${withPo.po_id}`);
  const dsp = tbl('GET reports/dispensing', 'rincian').rows[0];
  assert.equal(u.reportLink('dispensing', 'rincian', 'nomor', dsp), `/fuel-management/dispensing/${dsp.id}`);
  const tr = tbl('GET reports/partners', 'rincian').rows[0];
  assert.equal(u.reportLink('partners', 'rincian', 'mitra', tr), `/fuel-management/transfers/${tr.transfer_id}`);
});

test('tautan: tangki Mutasi Stok -> Kartu Stok; tangki Rekonsiliasi -> Rekap, membawa tank_id/dari/sampai', async () => {
  const u = await load();
  const f = { dari: '2026-11-01', sampai: '2026-12-06', mode: 'ringkas' };
  const st = tbl('GET reports/stock-mutation', 'per_tangki').rows[0];
  assert.equal(u.reportLink('stock-mutation', 'per_tangki', 'tangki', st, f), `/fuel-management/stock?tank_id=${st.tank_id}&dari=2026-11-01&sampai=2026-12-06`);
  const hr = tbl('GET reports/stock-mutation?mode=harian', 'harian').rows[0];
  assert.match(u.reportLink('stock-mutation', 'harian', 'tangki', hr, f), /^\/fuel-management\/stock\?tank_id=\d+&dari=/);
  const so = tbl('GET reports/soundings', 'per_tangki').rows[0];
  assert.equal(u.reportLink('soundings', 'per_tangki', 'tangki', so, f), `/fuel-management/soundings?tab=rekap&tank_id=${so.tank_id}&dari=2026-11-01&sampai=2026-12-06`);
  assert.match(u.reportLink('soundings', 'rincian_harian', 'tangki', tbl('GET reports/soundings', 'rincian_harian').rows[0], f), /tab=rekap&tank_id=\d+/);
});

test('tautan: tanpa ID (null/0/kosong) atau kolom lain -> tidak ada tautan', async () => {
  const u = await load();
  // semua baris daftar penerimaan fixture punya receipt_id; po_id null -> nomor PO tanpa tautan
  const noPo = tbl('GET reports/receipts', 'daftar').rows.find((r) => r.po_id === null);
  assert.ok(noPo);
  assert.equal(u.reportLink('receipts', 'daftar', 'po_nomor', noPo), null);
  assert.equal(u.reportLink('purchases', 'daftar_po', 'nomor', { po_id: null }), null);
  assert.equal(u.reportLink('purchases', 'daftar_po', 'nomor', { po_id: 0 }), null);
  assert.equal(u.reportLink('purchases', 'daftar_po', 'nomor', { po_id: '' }), null);
  assert.equal(u.reportLink('purchases', 'daftar_po', 'pemasok_nama', tbl('GET reports/purchases', 'daftar_po').rows[0]), null);
  assert.equal(u.reportLink('stock-mutation', 'per_tangki', 'tangki', { tangki: 'T01' }, {}), null);
  assert.equal(u.reportLink('soundings', 'per_tangki', 'tangki', { tank_id: null }, {}), null);
  assert.equal(u.reportLink('efficiency', 'alat_berat', 'unit', { equipment_id: 102 }), null);
  assert.equal(u.reportLink('stock-mutation', 'per_tangki', 'tangki', { tank_id: 3 }, { dari: 'x', sampai: '' }), '/fuel-management/stock?tank_id=3');
});

test('tautan: setiap baris fixture ber-ID menghasilkan tautan ke rute yang ada di app', async () => {
  const u = await load();
  const routes = { 'purchase-orders': 'purchase-orders/[id]', receipts: 'receipts/[id]', dispensing: 'dispensing/[id]', transfers: 'transfers/[id]' };
  const cases = [['purchases', 'GET reports/purchases', 'daftar_po', 'nomor'], ['receipts', 'GET reports/receipts', 'daftar', 'nomor'], ['dispensing', 'GET reports/dispensing', 'rincian', 'nomor'], ['partners', 'GET reports/partners', 'rincian', 'mitra']];
  for (const [rk, name, tk, ck] of cases) {
    for (const row of tbl(name, tk).rows) {
      const href = u.reportLink(rk, tk, ck, row);
      const m = /^\/fuel-management\/([a-z-]+)\/(\d+)$/.exec(href);
      assert.ok(m, `${rk}/${tk}: ${href}`);
      assert.ok(fs.existsSync(path.join(root, 'src/app/(dashboard)/fuel-management', routes[m[1]], 'page.js')), href);
    }
  }
});

test('Stok & Rekap membaca query awal; nilai tak valid diabaikan; tampilan tidak berubah', async () => {
  await loadWith(['stock/utils.js']);
  const st = await loadFile(`${V}/stock/utils.js`);
  const sp = (q) => new URLSearchParams(q);
  assert.deepEqual(st.parseCardQuery((k) => sp('tank_id=3&dari=2026-11-01&sampai=2026-12-06').get(k)), { tankId: '3', dari: '2026-11-01', sampai: '2026-12-06' });
  assert.deepEqual(st.parseCardQuery((k) => sp('').get(k)), { tankId: '', dari: '', sampai: '' });
  assert.deepEqual(st.parseCardQuery((k) => sp('tank_id=abc&dari=besok&sampai=2026-12-06').get(k)), { tankId: '', dari: '', sampai: '2026-12-06' });
  assert.deepEqual(st.parseCardQuery((k) => sp('tank_id=3&dari=2026-12-07&sampai=2026-12-06').get(k)), { tankId: '3', dari: '', sampai: '' });
  const so = await loadFile(`${V}/soundings/utils.js`);
  const def = { dari: '2026-11-30', sampai: '2026-12-05', tank_id: '', status: '' };
  assert.deepEqual(so.parseRecapQuery((k) => sp('').get(k), def), def);
  assert.deepEqual(so.parseRecapQuery((k) => sp('tab=rekap&tank_id=3&dari=2026-11-01&sampai=2026-12-06').get(k), def), { dari: '2026-11-01', sampai: '2026-12-06', tank_id: '3', status: '' });
  assert.deepEqual(so.parseRecapQuery((k) => sp('tank_id=x&dari=2026-12-07&sampai=2026-12-06').get(k), def), def);
  // wiring: komponen memakai parser; ?tab=rekap membuka Rekap
  assert.match(read(`${V}/stock/index.js`), /parseCardQuery\(\(k\) => searchParams\.get\(k\)\)/);
  assert.match(read(`${V}/stock/index.js`), /useState\(initial\.tankId\)/);
  assert.match(read(`${V}/soundings/recap.js`), /parseRecapQuery\(\(k\) => searchParams\.get\(k\)/);
  assert.match(read(`${V}/soundings/index.js`), /searchParams\.get\('tab'\) === 'rekap'/);
});
