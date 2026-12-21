const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { transform } = require('next/dist/build/swc');

const root = path.resolve(__dirname, '..');

async function load(file) {
  const { code } = await transform(fs.readFileSync(path.join(root, file), 'utf8'), {
    filename: file, jsc: { parser: { syntax: 'ecmascript' }, target: 'es2022' }, module: { type: 'commonjs' }
  });
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', code)(mod, mod.exports, require);
  return mod.exports;
}

const options = {
  divisions: [
    { code: 'R', prefix: 'MTKR', name: 'Rental alat & DT', selectable: true },
    { code: 'M', prefix: 'MTKM', name: 'Mining (termasuk barging)', selectable: true },
    { code: 'D', prefix: 'MTKD', name: 'Eksplorasi (Drilling)', selectable: true },
    { code: 'B', prefix: 'MTKB', name: 'Barging (lama)', selectable: false },
    { code: 'I', prefix: 'MTKI', name: 'Divisi I (lama)', selectable: false }
  ],
  entities: [
    { id: 1, initial: 'MKG', divisions: ['R'], fixed_division_code: 'R', accepts_new_documents: true },
    { id: 3, initial: 'MTK', divisions: ['R', 'M', 'D'], fixed_division_code: null, accepts_new_documents: true },
    { id: 5, initial: 'MTKE', divisions: ['D'], fixed_division_code: 'D', accepts_new_documents: false }
  ]
};

test('Invoices: MKG hanya Rental, MTK Rental/Mining/Eksplorasi; B & I tidak ditawarkan (K14)', async () => {
  const u = await load('src/views/cashier/invoices/entity-divisions.js');
  assert.deepEqual(u.divisionsForEntity(options, options.entities[0]).map((d) => d.code), ['R']);
  assert.deepEqual(u.divisionsForEntity(options, options.entities[1]).map((d) => d.code), ['R', 'M', 'D']);
  assert.deepEqual(u.divisionsForEntity(options, null).map((d) => d.code), ['R', 'M', 'D']);
});

test('Invoices: bisnis 5 tidak ditawarkan untuk invoice baru, tetap tampil saat mengubah invoicenya (K15)', async () => {
  const u = await load('src/views/cashier/invoices/entity-divisions.js');
  assert.deepEqual(u.entitiesForForm(options, null).map((e) => e.id), [1, 3]);
  assert.deepEqual(u.entitiesForForm(options, 5).map((e) => e.id), [1, 3, 5]);
});

test('Invoices: ganti entitas → divisi tetap MKG = R; MTK mempertahankan divisi yang masih berlaku', async () => {
  const u = await load('src/views/cashier/invoices/entity-divisions.js');
  assert.equal(u.divisionAfterEntityChange(options, options.entities[0], 'M'), 'R');
  assert.equal(u.divisionAfterEntityChange(options, options.entities[1], 'M'), 'M');
  assert.equal(u.divisionAfterEntityChange(options, options.entities[1], 'B'), '');
  assert.equal(u.divisionAfterEntityChange(options, null, 'D'), 'D');
});

test('unit bisnis tertutup disaring dari form dokumen baru, kecuali nilai yang sedang dipilih', async () => {
  const u = await load('src/utils/business-unit-policy.js');
  const units = [{ id: 1 }, { id: 3, accepts_new_documents: true }, { id: 5, terima_dokumen_baru: 'N' }, { id: 6, accepts_new_documents: false }];
  assert.deepEqual(u.unitsForNewDocument(units).map((x) => x.id), [1, 3]);
  assert.deepEqual(u.unitsForNewDocument(units, '5').map((x) => x.id), [1, 3, 5]);
  assert.equal(u.acceptsNewDocuments(null), false);
});

test('Integration Issues: filter perusahaan MKG/MTK; kode lama diberi label entitas barunya', async () => {
  const p = await load('src/views/integration-issues/presentation.js');
  assert.deepEqual(p.COMPANY_OPTIONS.map((c) => c.value), ['MKG', 'MTK']);
  assert.equal(p.companyLabel('MTK-EKS'), 'MTK (dulu MTK-EKS)');
  assert.equal(p.companyLabel('MKG'), 'MKG');
});
