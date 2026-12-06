const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { transform } = require('next/dist/build/swc');

const root = path.resolve(__dirname, '..');

// Muat blok fungsi murni FUEL-005 REV-3 dari src/api/menu.js (tanpa SWR/react).
async function loadPure() {
  const src = fs.readFileSync(path.join(root, 'src/api/menu.js'), 'utf8');
  const start = src.indexOf('export const FUEL_TRANSAKSI_ID');
  const end = src.indexOf('const menuIconsCache');
  assert.ok(start > 0 && end > start, 'blok Transaksi tidak ditemukan');
  const { code } = await transform(src.slice(start, end), {
    filename: 'menu-pure.js', jsc: { parser: { syntax: 'ecmascript' }, target: 'es2022' }, module: { type: 'commonjs' }
  });
  const mod = { exports: {} };
  new Function('module', 'exports', code)(mod, mod.exports);
  return mod.exports;
}

const item = (id, title, url) => ({ id, title, type: 'item', url, icon: 'x' });
const fuel = (urls) => ({
  id: 'fuel', title: 'Fuel Management', type: 'collapse',
  children: urls.map(([t, u]) => item(t, t, u))
});
const ALL = [
  ['Master', '/fuel-management/master'],
  ['Stok Solar', '/fuel-management/stock'],
  ['Transfer', '/fuel-management/transfers'],
  ['Penerimaan', '/fuel-management/receipts'],
  ['Purchase Order', '/fuel-management/purchase-orders'],
  ['Solar Keluar', '/fuel-management/dispensing']
];

test('fuel digabung jadi satu item Transaksi, Master tetap', async () => {
  const { mergeFuelTransaksiMenu } = await loadPure();
  const out = mergeFuelTransaksiMenu([fuel(ALL)]);
  const kids = out[0].children;
  assert.deepEqual(kids.map((k) => k.title), ['Master', 'Transaksi']);
  const t = kids[1];
  assert.equal(t.type, 'item');
  assert.equal(t.url, '/fuel-management/purchase-orders');
  assert.deepEqual(t.tabs.map((x) => x.title), ['Purchase Order', 'Penerimaan', 'Solar Keluar', 'Transfer', 'Stok Solar']);
});

test('url Transaksi = tab pertama yang dimiliki user', async () => {
  const { mergeFuelTransaksiMenu } = await loadPure();
  const out = mergeFuelTransaksiMenu([fuel([ALL[1], ALL[2], ALL[5]])]);
  const t = out[0].children[0];
  assert.equal(t.url, '/fuel-management/dispensing');
  assert.deepEqual(t.tabs.map((x) => x.title), ['Solar Keluar', 'Transfer', 'Stok Solar']);
});

test('tanpa akses satu pun -> Transaksi tidak muncul, menu identik', async () => {
  const { mergeFuelTransaksiMenu } = await loadPure();
  const input = [fuel([ALL[0]])];
  const out = mergeFuelTransaksiMenu(input);
  assert.equal(out, input);
  assert.ok(!JSON.stringify(out).includes('Transaksi'));
});

test('menu non-fuel identik (referensi sama)', async () => {
  const { mergeFuelTransaksiMenu } = await loadPure();
  const input = [
    item('home', 'Home', '/home'),
    { id: 'pur', title: 'Purchasing', type: 'collapse', children: [item('po', 'Purchase Order', '/purchasing/purchase-orders'), item('r', 'Receipts', '/purchasing/receipts')] }
  ];
  const snapshot = JSON.stringify(input);
  const out = mergeFuelTransaksiMenu(input);
  assert.equal(out, input);
  assert.equal(JSON.stringify(out), snapshot);
  // modul lain tetap identik walau fuel berubah
  const mixed = [input[1], fuel(ALL)];
  const out2 = mergeFuelTransaksiMenu(mixed);
  assert.equal(out2[0], input[1]);
});

test('Transaksi aktif untuk 5 url dan sub-url, tidak untuk Master', async () => {
  const { mergeFuelTransaksiMenu, isMenuItemActive } = await loadPure();
  const t = mergeFuelTransaksiMenu([fuel(ALL)])[0].children[1];
  for (const p of ['/fuel-management/purchase-orders', '/fuel-management/receipts/new', '/fuel-management/dispensing/12', '/fuel-management/transfers/3/edit', '/fuel-management/stock']) {
    assert.equal(isMenuItemActive(t, p), true, p);
  }
  assert.equal(isMenuItemActive(t, '/fuel-management/master'), false);
  assert.equal(isMenuItemActive(t, '/fuel-management/receipts-x'), false);
});

test('tab aktif mengikuti prefix pathname', async () => {
  const { mergeFuelTransaksiMenu, getActiveFuelTabUrl, findFuelTransaksiTabs } = await loadPure();
  const tabs = findFuelTransaksiTabs(mergeFuelTransaksiMenu([fuel(ALL)]));
  assert.equal(tabs.length, 5);
  assert.equal(getActiveFuelTabUrl(tabs, '/fuel-management/receipts'), '/fuel-management/receipts');
  assert.equal(getActiveFuelTabUrl(tabs, '/fuel-management/transfers/9'), '/fuel-management/transfers');
  assert.equal(getActiveFuelTabUrl(tabs, '/fuel-management/master'), null);
  assert.deepEqual(findFuelTransaksiTabs([item('a', 'A', '/a')]), []);
});

test('tab dipasang di 5 halaman daftar saja', () => {
  for (const d of ['purchase-orders', 'receipts', 'dispensing', 'transfers', 'stock']) {
    const s = fs.readFileSync(path.join(root, `src/app/(dashboard)/fuel-management/${d}/page.js`), 'utf8');
    assert.match(s, /<FuelTransaksiTabs \/>/, d);
    assert.ok(!fs.existsSync(path.join(root, `src/app/(dashboard)/fuel-management/${d}/new/page.js`)) ||
      !/FuelTransaksiTabs/.test(fs.readFileSync(path.join(root, `src/app/(dashboard)/fuel-management/${d}/new/page.js`), 'utf8')));
  }
});
