// AC-11 (FUEL-005): form Terima Solar nyaman di HP 360x800. Pemeriksaan statis pada sumber (tanpa browser).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const form = read('src/views/fuel-management/receipts/form.js');
const detail = read('src/views/fuel-management/receipts/detail.js');
const att = read('src/views/fuel-management/purchase-orders/PoAttachments.js');

test('form: semua Grid item satu kolom di layar kecil (xs=12), tak ada xs lain', () => {
  const items = form.match(/<Grid item [^>]*>/g) || [];
  assert.ok(items.length > 10);
  for (const g of items) assert.match(g, /xs=\{12\}/, g);
});

test('form: angka memakai inputMode decimal, tombol tangki besar & membungkus', () => {
  assert.match(form, /inputMode: 'decimal'/);
  assert.match(form, /flexWrap="wrap"[^>]*role="group" aria-label="No\. Tangki"/);
  assert.match(form, /minHeight: \{ xs: 44/);
});

test('form: kotak Hasil tampil sebelum tombol aksi', () => {
  assert.ok(form.indexOf('data-testid="receipt-hasil"') < form.indexOf('data-testid="receipt-actions"'));
});

test('form: tombol Simpan Draft / Ajukan lebar penuh di HP (xs: 1), desktop auto', () => {
  assert.match(form, /BTN_XS = \{ width: \{ xs: 1, sm: 'auto' \}/);
  assert.equal((form.match(/sx=\{BTN_XS\}/g) || []).length, 3);
  assert.match(form, /direction=\{\{ xs: 'column', sm: 'row' \}\}/);
});

test('lampiran: opsi kamera accept=image/* capture=environment, file picker lama tetap', () => {
  assert.match(att, /accept="image\/\*"/);
  assert.match(att, /capture="environment"/);
  assert.match(att, /camera = false/); // default mati: PO tidak berubah
  assert.match(att, /data-testid="po-att-input"/);
  assert.match(form, /<AttachButton[^>]*camera/);
});

test('detail: aksi tinggi sentuh di HP, label lebih sempit; logika tidak berubah', () => {
  assert.match(detail, /width: \{ xs: 120, sm: 170 \}/);
  assert.match(detail, /minHeight: \{ xs: 44/);
  assert.match(detail, /run\('submit', \(\) => submitReceipt\(id\)/);
});
