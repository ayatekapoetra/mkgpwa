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

async function loadPdDivision() {
  const file = 'src/views/accounting/pengajuan-dana/division-field.js';
  const { code } = await transform(fs.readFileSync(path.join(root, file), 'utf8'), {
    filename: file, jsc: { parser: { syntax: 'ecmascript', jsx: true }, transform: { react: { runtime: 'classic' } }, target: 'es2022' }, module: { type: 'commonjs' }
  });
  const mod = { exports: {} };
  const req = (name) => {
    if (name === 'react') return { useEffect: () => {}, useMemo: (fn) => fn(), createElement: () => null };
    if (name === '@mui/material') return { MenuItem: () => null, TextField: () => null };
    if (name === 'api/bisnis-unit') return { usePublicBisnis: () => ({ bisnisUnit: [] }) };
    throw new Error(`Unexpected dependency: ${name}`);
  };
  new Function('module', 'exports', 'require', code)(mod, mod.exports, req);
  return mod.exports;
}

test('Pengajuan Dana: MKG divisi otomatis Rental; MTK wajib pilih R/M/D/U; unit tanpa routing tanpa divisi', async () => {
  const d = await loadPdDivision();
  assert.deepEqual(d.pdDivisionStateFor({ id: 1, pd_division_fixed: 'R', pd_division_options: ['R'] }), { fixed: 'R', options: ['R'], required: false });
  assert.deepEqual(d.pdDivisionStateFor({ id: 3, pd_division_fixed: null, pd_division_options: ['R', 'M', 'D', 'U'] }), { fixed: null, options: ['R', 'M', 'D', 'U'], required: true });
  assert.deepEqual(d.pdDivisionStateFor({ id: 4, pd_division_options: [] }), { fixed: null, options: [], required: false });
  assert.equal(d.pdDivisionLabel('U'), 'Umum (biaya bersama)');
  assert.equal(d.pdDivisionLabel(null), '-');
});

test('Pengajuan Dana: filter Divisi daftar — semua divisi + Belum dipilih; MKG hanya Rental; unit tanpa routing kosong', async () => {
  const d = await loadPdDivision();
  const values = (state) => d.pdDivisionFilterOptions(state).map((o) => o.value);
  assert.deepEqual(values(null), ['R', 'M', 'D', 'U', 'NONE']);
  assert.deepEqual(values(d.pdDivisionStateFor({ pd_division_fixed: 'R', pd_division_options: ['R'] })), ['R']);
  assert.deepEqual(values(d.pdDivisionStateFor({ pd_division_options: ['R', 'M', 'D', 'U'] })), ['R', 'M', 'D', 'U', 'NONE']);
  assert.deepEqual(values(d.pdDivisionStateFor({ pd_division_options: [] })), []);
  assert.equal(d.pdDivisionFilterLabel('NONE'), 'Belum dipilih (MTK)');
  assert.equal(d.pdDivisionFilterLabel('M'), 'Mining (termasuk barging)');
});

test('Invoice Eksternal: division_code ikut payload & terbaca dari detail (Tahap 2)', async () => {
  const u = await load('src/views/accounting/invoice-eksternal/utils.js');
  const form = u.formFromInvoice({ jenis: 'SEWA_DT', bisnis: { id: 3 }, division_code: 'M', lines: [] });
  assert.equal(form.division_code, 'M');
  assert.equal(u.payloadFromForm({ ...form, lines: [] }).division_code, 'M');
  assert.equal(u.payloadFromForm({ ...form, division_code: '', lines: [] }).division_code, null);
});
