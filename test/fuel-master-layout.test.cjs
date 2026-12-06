const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const dir = path.join(__dirname, '..', 'src', 'views', 'fuel-management', 'master');
const tab = fs.readFileSync(path.join(dir, 'master-tab.js'), 'utf8');
const index = fs.readFileSync(path.join(dir, 'index.js'), 'utf8');

test('kolom aksi menempel kanan dan berupa ikon beraksesibilitas', () => {
  assert.match(tab, /position: 'sticky'/);
  assert.match(tab, /aria-label=\{`Edit /);
  assert.match(tab, /Nonaktifkan' : 'Aktifkan'\} \$\{NAME_OF/);
  assert.doesNotMatch(tab, />\s*Edit\s*<\/Button>/);
});

test('kolom panjang dibatasi ellipsis dengan tooltip nilai penuh', () => {
  assert.match(tab, /textOverflow: 'ellipsis'/);
  assert.match(tab, /<Tooltip title=\{String\(text\)\}/);
});

test('panel kalibrasi tangki bersebelahan hanya di xl; kontainer menyisakan ruang FAB', () => {
  assert.match(tab, /xl=\{7\}/);
  assert.doesNotMatch(tab, /lg=\{7\}/);
  assert.match(index, /FAB_SAFE_PX = 80/);
  assert.match(index, /pr: \{ xs: 2, md: `\$\{FAB_SAFE_PX\}px` \}/);
});

test('FIX-4: dialog supplier memakai master Pemasok (radio, konfirmasi BBM) dan tooltip nonaktif', () => {
  const dlg = fs.readFileSync(path.join(dir, 'supplier-dialog.js'), 'utf8');
  assert.match(dlg, /Pilih pemasok yang sudah ada/);
  assert.match(dlg, /confirm_mark_bbm = true/);
  assert.match(dlg, /Pemasok ini akan ditandai sebagai supplier BBM/);
  assert.match(dlg, /SP… \(otomatis\)/);
  assert.match(dlg, /getOptionDisabled/);
  assert.doesNotMatch(dlg, /getNextSupplierCode/);
  assert.match(tab, /tidak menghapus pemasok di master Pemasok/);
});

test('REV-1: tabel daftar Supplier tidak menampilkan kolom Elemen harga (hanya di dialog Edit)', () => {
  const tab = fs.readFileSync(path.join(dir, 'master-tab.js'), 'utf8');
  const sup = tab.slice(tab.indexOf('supplier: ['), tab.indexOf('transportir: ['));
  assert.doesNotMatch(sup, /elemen/i);
  assert.doesNotMatch(tab, /priceChips/);
  const ids = [...sup.matchAll(/id: '(\w+)'/g)].map((m) => m[1]);
  assert.deepEqual(ids, ['nama', 'kontak', 'alamat', 'tempo']);
  const dlg = fs.readFileSync(path.join(dir, 'supplier-dialog.js'), 'utf8');
  assert.match(dlg, /Elemen harga satuan/);
});

test('REV-1: tabel daftar Tangki tidak menampilkan kolom Nama (hanya di dialog Edit)', () => {
  const t = fs.readFileSync(path.join(dir, 'master-tab.js'), 'utf8');
  const tk = t.slice(t.indexOf('tangki: ['), t.indexOf("'fuel-rate': ["));
  const ids = [...tk.matchAll(/id: '(\w+)'/g)].map((m) => m[1]);
  assert.deepEqual(ids, ['kode', 'kapasitas', 'metode', 'cabang']);
  const dlg = fs.readFileSync(path.join(dir, 'tank-dialog.js'), 'utf8');
  assert.match(dlg, /Nama tangki/);
});

test('REV-2: tabel daftar Supplier tanpa kolom Kode; Kode tetap read-only di dialog Edit; pencarian kode tetap', () => {
  const tab = fs.readFileSync(path.join(dir, 'master-tab.js'), 'utf8');
  const sup = tab.slice(tab.indexOf('supplier: ['), tab.indexOf('transportir: ['));
  assert.doesNotMatch(sup, /id: 'kode'/);
  assert.match(tab, /supplier: 'Cari kode \/ nama supplier/);
  const dlg = fs.readFileSync(path.join(dir, 'supplier-dialog.js'), 'utf8');
  assert.match(dlg, /label="Kode"[\s\S]{0,200}disabled/);
});

test('REV-1 (FUEL-002): tabel daftar Harga Periode tanpa kolom OAT, "Total/L" jadi "Harga per Liter"; OAT tetap di dialog', () => {
  const t = fs.readFileSync(path.join(dir, 'master-tab.js'), 'utf8');
  const hp = t.slice(t.indexOf("'harga-periode': ["), t.indexOf("'alamat-kirim': ["));
  const ids = [...hp.matchAll(/id: '(\w+)'/g)].map((m) => m[1]);
  assert.deepEqual(ids, ['supplier', 'periode', 'harga_dasar', 'total_l', 'berlaku']);
  assert.match(hp, /label: 'Harga per Liter'[^\n]*total_per_liter_simulasi/);
  assert.doesNotMatch(hp, /Total\/L|'OAT'/);
  const dlg = fs.readFileSync(path.join(dir, 'price-period-dialog.js'), 'utf8');
  assert.match(dlg, /OAT/);
});
