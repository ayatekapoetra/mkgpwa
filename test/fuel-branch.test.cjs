const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { transform } = require('next/dist/build/swc');

const root = path.resolve(__dirname, '..');
const V = 'src/views/fuel-management';
const cache = {};
const B = JSON.parse(fs.readFileSync(path.join(root, 'test/fixtures/fuel-008-be-samples.json'), 'utf8')); // samples.json BE 7fd92f5 byte-identik
const S = {
  my: B['GET /fuel-management/branches/my'],
  my_kosong: B['GET /fuel-management/branches/my (belum ada cabang diizinkan)'],
  my_dua: B['PUT /fuel-management/branches/my {branch_id:2}'],
  summary: B['GET /fuel-management/branches/:id/summary'],
  err_cabang_belum_dipilih: B['GET /fuel-management/receipts (user belum pilih cabang, 409)'],
  err_403: B['GET /fuel-management/purchase-orders?branch_id=9 (403)'],
  err_403_summary: B['GET /fuel-management/branches/:id/summary (403)'],
  err_422_move: B['POST /fuel-management/master/tanks/:id/move-branch (tanggal < hari operasional 422)'],
  err_422_alasan: B['POST /fuel-management/master/tanks/:id/move-branch (alasan kosong 422)'],
  history: B['GET /fuel-management/master/tanks/:id/branch-history'],
  users: B['GET /fuel-management/branches/:id/users'],
  branches: B['GET /fuel-management/branches?page=1&perPage=25'],
  report_access: B['GET /fuel-management/reports/access (+ cabang)'],
  tank_options: B['GET /fuel-management/transfers/tank-options'],
  master_tanks_all: B['GET /fuel-management/master/tanks?branch_id=all (Master > Tangki; +branch_id/branch_nama)']
};
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

async function loadFile(rel) {
  if (cache[rel]) return cache[rel];
  const { code } = await transform(read(rel), { filename: rel, jsc: { parser: { syntax: 'ecmascript' }, target: 'es2022' }, module: { type: 'commonjs' } });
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
  return loadFile(`${V}/branches/utils.js`);
}
async function loadReports() {
  await load();
  return loadFile(`${V}/reports/utils.js`);
}
async function loadMenu() {
  const src = read('src/api/menu.js');
  const { code } = await transform(src.slice(src.indexOf('export const FUEL_TRANSAKSI_ID'), src.indexOf('const menuIconsCache')), {
    filename: 'menu-pure.js', jsc: { parser: { syntax: 'ecmascript' }, target: 'es2022' }, module: { type: 'commonjs' }
  });
  const mod = { exports: {} };
  new Function('module', 'exports', code)(mod, mod.exports);
  return mod.exports;
}
const item = (id, title, url) => ({ id, title, type: 'item', url, icon: 'x' });

// ---------- tab Cabang di menu Transaksi ----------
test('tab Cabang = tab PERTAMA; url menu Transaksi tetap tab lama pertama; rute aktif', async () => {
  const m = await loadMenu();
  const fuel = { id: 'fuel', title: 'Fuel', type: 'collapse', children: [item('s', 'Stok Solar', '/fuel-management/stock'), item('p', 'Purchase Order', '/fuel-management/purchase-orders')] };
  const out = m.mergeFuelTransaksiMenu([fuel]);
  const t = out[0].children[0];
  assert.equal(t.url, '/fuel-management/purchase-orders');
  const tabs = m.withFuelBranchTab(m.findFuelTransaksiTabs(out));
  assert.deepEqual(tabs.map((x) => x.title), ['Cabang', 'Purchase Order', 'Stok Solar']);
  assert.equal(tabs[0].url, '/fuel-management/branch');
  assert.equal(m.getActiveFuelTabUrl(tabs, '/fuel-management/branch'), '/fuel-management/branch');
  assert.equal(m.isMenuItemActive(t, '/fuel-management/branch'), true);
  assert.deepEqual(m.withFuelBranchTab([]), []);
});

test('6 tab lama + Opname & Tutup Bulan (FUEL-ACC-001); halaman rute baru memasang tab', () => {
  const m = read('src/api/menu.js');
  const block = m.slice(m.indexOf('export const FUEL_TRANSAKSI_URLS'), m.indexOf('];', m.indexOf('export const FUEL_TRANSAKSI_URLS')));
  assert.deepEqual([...block.matchAll(/"(\/fuel-management\/[\w-]+)"/g)].map((x) => x[1]), ['/fuel-management/purchase-orders', '/fuel-management/receipts', '/fuel-management/dispensing', '/fuel-management/transfers', '/fuel-management/stock', '/fuel-management/soundings', '/fuel-management/opnames', '/fuel-management/period-close']);
  assert.match(read('src/app/(dashboard)/fuel-management/branch/page.js'), /<FuelTransaksiTabs \/>/);
});

// ---------- normalizer cabang aktif & ringkasan (respons BE asli) ----------
test('normalizeMyBranches: rows.diizinkan + branch_id; kosong = tidak ada cabang', async () => {
  const u = await load();
  const my = u.normalizeMyBranches(S.my);
  assert.equal(my.selectedId, '1');
  assert.equal(my.all, false);
  assert.deepEqual(my.branches.map((b) => b.nama), ['Kolonodale — MTK']);
  assert.equal(u.branchLabel(my.branches[0]), 'Kolonodale — MTK (awalan PO 5142)');
  const dua = u.normalizeMyBranches(S.my_dua);
  assert.equal(dua.selectedId, '13');
  assert.deepEqual(dua.branches.map((b) => b.id), ['1', '13']);
  const none = u.normalizeMyBranches(S.my_kosong);
  assert.equal(none.none, true);
  assert.equal(none.selectedId, null);
  assert.equal(u.NO_BRANCH_MESSAGE, 'Belum ada cabang yang diizinkan, hubungi admin');
  // pilihan di luar daftar diizinkan tidak dipercaya (fail-closed)
  assert.equal(u.normalizeMyBranches({ rows: { branch_id: 99, diizinkan: S.my.rows.diizinkan } }).selectedId, null);
  // bentuk asing (rows.branches) TIDAK dibaca sebagai daftar diizinkan
  assert.equal(u.normalizeMyBranches({ rows: { selected_id: 1, branches: S.my.rows.diizinkan } }).none, true);
  assert.equal(u.normalizeMyBranches(null).none, true);
});

test('normalizeBranchSummary: kartu, 4 pekerjaan, tabel tangki + status sonding (respons BE asli)', async () => {
  const u = await load();
  const s = u.normalizeBranchSummary(S.summary);
  assert.equal(s.ok, true);
  assert.equal(s.tangki, 1);
  assert.deepEqual(s.po, { jumlah: 6, volume: 60000, nilai: 1320000000, menunggu: 4 });
  assert.deepEqual(s.poMenunggu, { jumlah: 4, volume: 40000, nilai: 880000000 });
  assert.equal(s.poMenunggu.jumlah, s.po.menunggu); // subset dari PO MTD, bukan tambahan
  assert.equal(u.normalizeBranchSummary({ rows: { ...S.summary.rows, po_menunggu_mtd: undefined } }).poMenunggu, null);
  assert.equal(s.menunggu.liter, 0);
  assert.deepEqual(s.solarKeluar.map((j) => [j.label, j.value]), [['Mining', 100], ['Barging', 50], ['Eksplorasi', 0], ['Operation', 0]]);
  assert.equal(s.stokTotal, 8155.96);
  assert.equal(s.tanks.length, 1);
  assert.deepEqual([s.tanks[0].kode, s.tanks[0].kapasitas, s.tanks[0].stok, s.tanks[0].persen], ['QAF8-A', 20000, 8155.96, 40.8]);
  assert.equal(s.tanks[0].sonding.label, 'SELISIH');
  assert.equal(s.tanks[0].sonding.color, 'error');
  assert.equal(u.mtdText(s.periode), 'MTD 01\u201306 Des 2026');
  assert.equal(u.fmtL(-525), '\u2212525,00');
  assert.equal(u.fmtLiter(13959.42), '13.959,42 L');
  assert.equal(u.fmtRp(1596000000), 'Rp 1.596.000.000');
  // sonding_kemarin: status null (tidak wajib) / BELUM / OK
  assert.equal(u.sondingStatus({ status: 'BELUM', ada: false }).label, 'Belum');
  assert.equal(u.sondingStatus({ status: null }).label, 'Belum');
  assert.equal(u.sondingStatus({ status: 'OK' }).color, 'success');
  assert.equal(u.normalizeBranchSummary({ diagnostic: { error: true, message: 'x' } }).ok, false);
  assert.equal(u.normalizeBranchSummary(null).ok, false);
});

// ---------- error: body langsung (meniru interceptor Promise.reject(body)) ----------
test('error helper membaca BODY langsung (bukan err.response) + kode asli BE', async () => {
  const u = await load();
  // Promise.reject(body): yang diterima catch adalah body JSON respons itu sendiri
  const rejected = await Promise.reject(S.err_403).catch((e) => e);
  assert.equal(rejected, S.err_403);
  assert.equal(u.errorCode(rejected), 'CABANG_TIDAK_DIIZINKAN');
  assert.equal(u.isBranchForbidden(rejected), true);
  assert.equal(u.isBranchNotSelected(rejected), false);
  assert.equal(u.branchErrorMessage(rejected), 'Cabang tidak diizinkan untuk Anda');
  assert.equal(u.errorCode(S.err_403_summary), 'CABANG_TIDAK_DIIZINKAN');
  const nb = await Promise.reject(S.err_cabang_belum_dipilih).catch((e) => e);
  assert.equal(u.isBranchNotSelected(nb), true);
  assert.equal(u.errorCode(nb), 'CABANG_BELUM_DIPILIH');
  assert.match(u.branchErrorMessage(nb), /Pilih cabang aktif di tab Cabang/);
  assert.deepEqual(u.branchFieldErrors(S.err_422_move), { tanggal_efektif: 'Minimal 2026-12-06' });
  assert.match(u.branchErrorMessage(S.err_422_move), /^Tanggal efektif tidak boleh sebelum hari operasional berjalan/);
  assert.deepEqual(u.branchFieldErrors(S.err_422_alasan), { alasan: 'Wajib' });
  assert.equal(u.branchErrorMessage({ message: 'Unauthenticated' }), 'Unauthenticated');
  assert.equal(u.branchErrorMessage(undefined, 'cadangan'), 'cadangan');
  // bentuk axios tetap terbaca
  assert.equal(u.branchErrorMessage({ response: { data: S.err_403 } }), 'Cabang tidak diizinkan untuk Anda');
  // errorMessage global (komponen pesan error 6 tab lama) memberi arahan ke tab Cabang
  const api = read('src/api/fuel-management.js');
  assert.match(api, /CABANG_BELUM_DIPILIH/);
  assert.match(api, /Buka tab Cabang/);
});

test('6 tab lama: pesan CABANG_BELUM_DIPILIH lewat errorMessage (body langsung) + tautan ke tab Cabang di FuelTransaksiTabs', async () => {
  const api = read('src/api/fuel-management.js');
  const { code } = await transform(api.slice(api.indexOf('export const errorMessage'), api.indexOf('// Detail error per kolom')), {
    filename: 'em.js', jsc: { parser: { syntax: 'ecmascript' }, target: 'es2022' }, module: { type: 'commonjs' }
  });
  const mod = { exports: {} };
  new Function('module', 'exports', code)(mod, mod.exports);
  const nb = await Promise.reject(S.err_cabang_belum_dipilih).catch((e) => e);
  assert.match(mod.exports.errorMessage(nb, 'x'), /tab Cabang/);
  assert.equal(mod.exports.errorMessage(await Promise.reject(S.err_403).catch((e) => e), 'x'), 'Cabang tidak diizinkan untuk Anda');
  assert.match(read(`${V}/FuelTransaksiTabs.js`), /href=\{FUEL_BRANCH_URL\}/);
});

// ---------- master cabang ----------
test('form cabang: awalan 4 digit, terkunci tidak dikirim, payload', async () => {
  const u = await load();
  assert.deepEqual(Object.keys(u.validateBranchForm(u.EMPTY_BRANCH_FORM)).sort(), ['awalan_po', 'kode', 'nama']);
  assert.ok(u.validateBranchForm({ kode: 'A', nama: 'B', awalan_po: '514' }).awalan_po);
  assert.ok(u.validateBranchForm({ kode: 'A', nama: 'B', awalan_po: '51420' }).awalan_po);
  assert.deepEqual(u.validateBranchForm({ kode: 'A', nama: 'B', awalan_po: '5142' }), {});
  const f = { kode: ' mti ', nama: ' Motui ', awalan_po: '6142', address_id: '4', aktif: true };
  assert.deepEqual(u.branchToPayload(f), { kode: 'MTI', nama: 'Motui', address_id: 4, aktif: 1, awalan_po: '6142' });
  assert.equal('awalan_po' in u.branchToPayload(f, { locked: true }), false);
  // baris asli GET /branches (jumlah_tangki / jumlah_user / jumlah_po / alamat_nama / awalan_terkunci)
  const row = u.normalizeBranchRow(S.branches.rows.data[0]);
  assert.deepEqual([row.id, row.kode, row.awalanPo, row.tangki, row.user, row.aktif, row.locked], [1, 'KLD', '5142', 7, 16, true, true]);
  assert.equal(row.addressNama, 'PT MTK, Kolonodale, Kabupaten Morowali Utara');
  assert.equal(S.branches.rows.total, 1);
  assert.equal(u.normalizeBranchRow({ id: 2, aktif: 0, jumlah_po: 0, awalan_terkunci: false }).locked, false);
  assert.equal(u.normalizeBranchRow({ id: 2, aktif: 1, jumlah_po: 3, awalan_terkunci: false }).locked, true);
  // user cabang asli: user_id / username / usertype / diizinkan / semua_cabang
  const users = u.normalizeBranchUsers(S.users);
  assert.equal(users.length, S.users.rows.users.length);
  const pakde = users.find((x) => x.username === 'pakde');
  assert.deepEqual([pakde.id, pakde.role, pakde.checked, pakde.all], ['2440', 'user', false, false]);
  const adm = users.find((x) => x.username === 'admin');
  assert.deepEqual([adm.role, adm.checked, adm.all], ['administrator', true, true]);
  // error 409 awalan terkunci: kolom awalan_po terbaca dari body langsung
  const locked = B['PUT /fuel-management/branches/:id (awalan terkunci 409)'];
  assert.deepEqual(u.branchFieldErrors(locked), { awalan_po: 'Terkunci setelah dipakai PO' });
});

test('Master: tab Cabang terdaftar, Tangki 4 perubahan, user/ubah di BranchTab', async () => {
  const mu = read(`${V}/master/utils.js`);
  const keys = [...mu.slice(mu.indexOf('export const TABS'), mu.indexOf('];')).matchAll(/key: '([\w-]+)', label/g)].map((m) => m[1]);
  assert.deepEqual(keys, ['supplier', 'transportir', 'tangki', 'fuel-rate', 'harga-periode', 'alamat-kirim', 'mitra-transfer', 'cabang']);
  const bt = read(`${V}/master/branch-tab.js`);
  for (const h of ['Kode', 'Nama cabang', 'Awalan PO', 'Alamat kirim default', 'Tangki', 'User', 'Status', 'Aksi']) assert.match(bt, new RegExp(`>${h}<`));
  assert.match(bt, /Centang user yang boleh memilih cabang ini/);
  assert.match(bt, /Developer, administrator, superadmin otomatis bisa memilih semua cabang/);
  const tab = read(`${V}/master/master-tab.js`);
  const tk = tab.slice(tab.indexOf('tangki: ['), tab.indexOf("'fuel-rate': ["));
  assert.deepEqual([...tk.matchAll(/id: '(\w+)'/g)].map((m) => m[1]), ['kode', 'kapasitas', 'metode', 'cabang']);
  assert.match(tk, /r\.branch_nama/);
  assert.match(tab, /import \{[^}]*\bClock\b[^}]*\} from 'iconsax-react'/);
  assert.match(tab, /<Clock size=\{18\} \/>/);
  assert.match(tab, /Pindah cabang/);
  // tombol Pindah cabang tepat sebelum "+ Tambah Tangki" (addLabel)
  assert.ok(tab.indexOf('Pindah cabang\n') < tab.lastIndexOf('{meta.addLabel}'));
});

test('Master Tangki: Pengaturan Sonding dipindah ke BAWAH tabel & kalibrasi', () => {
  const idx = read(`${V}/master/index.js`);
  const iTab = idx.indexOf('<MasterTab');
  const iCard = idx.indexOf('<SoundingSettingsCard access');
  assert.ok(iTab > 0 && iCard > iTab, 'SoundingSettingsCard harus sesudah MasterTab');
  assert.match(idx, /tab === 'tangki' && \(/);
});

// ---------- dialog pindah cabang ----------
test('dialog pindah: tangki, cabang tujuan, tanggal efektif, alasan wajib', async () => {
  const u = await load();
  const now = new Date('2026-12-06T03:00:00Z'); // 11.00 WITA -> hari operasional 2026-12-06
  const f = u.EMPTY_MOVE_FORM(now);
  assert.equal(f.tanggal_efektif, '2026-12-06');
  const empty = u.validateMove(f, { now });
  assert.deepEqual(Object.keys(empty).sort(), ['alasan', 'branch_id', 'tank_id']);
  const ok = { tank_id: '3', branch_id: '2', tanggal_efektif: '2026-12-10', alasan: ' Dipindah ke site Motui ' };
  assert.deepEqual(u.validateMove(ok, { tank: { id: 3, branch_id: 1 }, now }), {});
  assert.ok(u.validateMove({ ...ok, alasan: '   ' }, { now }).alasan);
  assert.ok(u.validateMove({ ...ok, tanggal_efektif: '2026-12-05' }, { now }).tanggal_efektif);
  assert.ok(u.validateMove({ ...ok, tanggal_efektif: '' }, { now }).tanggal_efektif);
  assert.ok(u.validateMove(ok, { tank: { id: 3, branch_id: 2 }, now }).branch_id);
  // sebelum 07.00 WITA masih hari operasional kemarin
  assert.equal(u.EMPTY_MOVE_FORM(new Date('2026-12-05T22:00:00Z')).tanggal_efektif, '2026-12-05');
  assert.deepEqual(u.moveToPayload(ok), { branch_id: 2, tanggal_efektif: '2026-12-10', alasan: 'Dipindah ke site Motui' });
  const h = u.normalizeBranchHistory(S.history);
  assert.deepEqual(h.map((x) => [x.cabang, x.mulai, x.selesai, x.oleh]), [['QA FUEL-008 Makassar (ubah)', '2026-12-08', '', 'QA E2E Staging'], ['Kolonodale — MTK', '2026-12-06', '2026-12-07', 'kenzie']]);
  // Master Tangki memakai branch_id=all (BE) dan tabel tangki membawa branch_id/branch_nama
  assert.ok(S.master_tanks_all.rows.data.every((t) => t.branch_id && t.branch_nama));
  assert.match(read('src/api/fuel-management.js'), /tab === 'tangki' \? \{ \.\.\.rawParams, branch_id: 'all' \}/);
  // validasi 422 BE tetap terbaca dari body langsung
  assert.deepEqual(u.branchFieldErrors(S.err_422_alasan), { alasan: 'Wajib' });
  const api = read('src/api/fuel-management.js');
  assert.match(api, /tanks\/\$\{tankId\}\/move-branch/);
  assert.match(api, /tanks\/\$\{tankId\}\/branch-history/);
  const dlg = read(`${V}/master/tank-branch-dialogs.js`);
  assert.match(dlg, /Pindah cabang tangki/);
  assert.match(dlg, /Stok ikut tangki; transaksi sebelum tanggal efektif tetap cabang lama\./);
  assert.match(dlg, /Riwayat cabang — /);
});

// ---------- Transfer: label lintas cabang ----------
test('transfer: tujuan menampilkan cabang + label "Lintas cabang" bila lintas_cabang', async () => {
  const u = await load();
  assert.deepEqual(u.tankBranchInfo({ id: 7, branch_nama: 'Motui', lintas_cabang: true }), { nama: 'Motui', lintas: true });
  assert.deepEqual(u.tankBranchInfo({ id: 1, branch_nama: 'Kolonodale', lintas_cabang: 0 }), { nama: 'Kolonodale', lintas: false });
  assert.deepEqual(u.tankBranchInfo(null), { nama: '', lintas: false });
  const note = read(`${V}/branches/cross-branch-note.js`);
  assert.match(note, /Lintas cabang/);
  const form = read(`${V}/transfers/form.js`);
  assert.equal((form.match(/<CrossBranchNote selected=\{values\.to\} \/>/g) || []).length, 2); // laptop + HP
  // respons asli GET /transfers/tank-options: asal = cabang aktif; tujuan = semua cabang + lintas_cabang
  const o = u.normalizeTransferTankOptions(S.tank_options);
  assert.ok(o.asal.length >= 1 && o.asal.every((t) => t.lintas_cabang === false && t.branch_id === 13));
  assert.ok(o.tujuan.length > o.asal.length);
  const lintas = o.tujuan.find((t) => t.kode === 'FT01');
  assert.deepEqual(u.tankBranchInfo(lintas), { nama: 'Kolonodale — MTK', lintas: true });
  assert.deepEqual(u.tankBranchInfo(o.tujuan.find((t) => t.kode === 'QAF8-A')), { nama: 'QA FUEL-008 Makassar (ubah)', lintas: false });
  assert.deepEqual(u.normalizeTransferTankOptions(null), { asal: [], tujuan: [] });
  // form Transfer memakai /transfers/tank-options (bukan daftar master tersaring) untuk asal & tujuan
  assert.match(read('src/api/fuel-management.js'), /\$\{TRANSFER_BASE\}\/tank-options/);
  assert.match(form, /fetchTransferTankOptions\(\)/);
  assert.doesNotMatch(form, /fetchTankOptions/);
  assert.match(form, /toTanks\.filter/);
});

// ---------- filter Cabang Laporan ----------
test('laporan: filter Cabang dari /reports/access, dikirim sebagai branch_id; Semua = tidak dikirim', async () => {
  const r = await loadReports();
  const acc = r.resolveReportAccess({ data: S.report_access });
  assert.equal(acc.status, 'ok');
  // respons asli: rows.cabang = { semua_cabang, diizinkan[] } (BUKAN rows.branches)
  assert.deepEqual(acc.branches.map((b) => [b.id, b.nama]), [['1', 'Kolonodale — MTK'], ['13', 'QA FUEL-008 Makassar (ubah)']]);
  assert.deepEqual(r.resolveReportAccess({ data: { rows: { can_read: true, reports: ['purchases'] } } }).branches, []);
  assert.deepEqual(r.resolveReportAccess({ data: { rows: { can_read: true, reports: ['purchases'], branches: [{ id: 1, nama: 'x' }] } } }).branches, []);
  // laporan dengan branch_id: BE mengembalikan filters.branch_id + branch_nama
  const rep = B['GET /fuel-management/reports/purchases?branch_id=1 (filters.branch_id; kosong = semua cabang diizinkan)'];
  assert.equal(rep.rows.filters.branch_id, 1);
  // 403 laporan dari body langsung
  const forbidden = await Promise.reject(B['GET /fuel-management/reports/purchases?branch_id=9 (403)']).catch((e) => e);
  assert.equal(r.reportErrorMessage(forbidden, 'x'), 'Cabang tidak diizinkan untuk Anda');
  const f = r.defaultFilters('purchases', new Date('2026-12-06T03:00:00Z'));
  assert.equal(f.branch_id, '');
  assert.equal('branch_id' in r.buildReportParams(f), false);
  assert.equal(r.buildReportParams({ ...f, branch_id: '2' }).branch_id, '2');
  // berlaku untuk 8 tab
  for (const t of r.REPORT_TABS) assert.equal(r.defaultFilters(t.key).branch_id, '');
  const idx = read(`${V}/reports/index.js`);
  assert.match(idx, /label="Cabang"/);
  assert.match(idx, /branches=\{access\.branches\}/);
});

test('tab Cabang UI: pesan tanpa cabang, simpan -> revalidate semua, 2 breakpoint', () => {
  const ui = read(`${V}/branches/index.js`);
  assert.match(ui, /NO_BRANCH_MESSAGE/);
  assert.match(ui, /saveMyBranch/);
  for (const t of ['Tangki', 'PO MTD', 'Menunggu verifikasi', 'Stok solar hari ini', 'Solar keluar MTD per pekerjaan', 'Sonding tutup kemarin']) assert.ok(ui.toLowerCase().includes(t.toLowerCase()), t);
  assert.match(ui, /xs=\{12\} sm=\{6\} md=\{2\.4\}/);
  assert.match(ui, /label="Menunggu persetujuan"/);
  assert.match(ui, /testId="kpi-po-menunggu"/);
  assert.match(ui, /label="PO MTD" value=\{`\$\{fmtInt\(summary\.po\.jumlah\)\} PO`\}/); // kartu PO MTD tidak berubah
  assert.ok(ui.indexOf('kpi-po"') < ui.indexOf('kpi-po-menunggu') && ui.indexOf('kpi-po-menunggu') < ui.indexOf('kpi-menunggu"'));
  const api = read('src/api/fuel-management.js');
  assert.match(api, /method: 'PUT', data: \{ branch_id/);
  assert.match(api, /startsWith\('\/fuel-management\/'\)/);
});

test('6 tab lama + form Terima Solar: tidak diubah (receipts tanpa diff; lainnya tanpa perubahan di luar label Transfer)', () => {
  const form = read(`${V}/transfers/form.js`);
  assert.doesNotMatch(read(`${V}/receipts/form.js`), /branch|cabang/i);
  assert.doesNotMatch(form.replace(/CrossBranchNote/g, ''), /lintas/i);
});
