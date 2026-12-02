const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { transform } = require('next/dist/build/swc');

async function loadFile(file, deps = {}) {
  const { code } = await transform(fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8'), {
    filename: file, jsc: { parser: { syntax: 'ecmascript' }, target: 'es2022' }, module: { type: 'commonjs' }
  });
  const module = { exports: {} };
  new Function('module', 'exports', 'require', code)(module, module.exports, (n) => deps[n] || require(n));
  return module.exports;
}
const dir = 'src/views/signages/fleet-monitoring/';
async function load() {
  const g = await loadFile(`${dir}groupFleetBoard.js`);
  const s = await loadFile(`${dir}slides.js`);
  return { ...g, ...s };
}

const mk = (kode, pit, ctg, status, kegiatan, extra = {}) => ({
  equipment_kode: kode, equipment_abbr: `ABBR-${kode}`, lokasi_pit_id: pit, lokasi_pit_nama: `Pit ${pit}`, ctgunit: ctg, status, kegiatan_name: kegiatan, ...extra
});
const many = (n, prefix, pit, ctg, status, kegiatan) => Array.from({ length: n }, (_, i) => mk(`${prefix} ${i + 1}`, pit, ctg, status, kegiatan));

test('R-KODE: label dari equipment_kode, buang kurung, trim, fallback abbr', async () => {
  const { getUnitLabel, getUnitFullCode } = await load();
  assert.equal(getUnitLabel({ equipment_kode: 'M 48 (CAT 26)', equipment_abbr: 'M0048' }), 'M 48');
  assert.equal(getUnitLabel({ equipment_kode: 'PC 09 (1278)' }), 'PC 09');
  assert.equal(getUnitLabel({ equipment_kode: 'DT 866', equipment_abbr: 'DT0866' }), 'DT 866');
  assert.equal(getUnitLabel({ equipment_kode: '  DT   866  (x ', equipment_abbr: 'A' }), 'DT 866');
  assert.equal(getUnitLabel({ equipment_kode: '', equipment_abbr: 'DT0866' }), 'DT0866');
  assert.equal(getUnitLabel({ equipment_kode: '(only)', equipment_abbr: 'Z1' }), 'Z1');
  assert.equal(getUnitLabel({}), '');
  assert.equal(getUnitFullCode({ equipment_kode: 'M 48 (CAT 26)', equipment_abbr: 'M0048' }), 'M 48 (CAT 26)');
});

test('R-KODE: natural sort memakai label kode', async () => {
  const { groupFleetBoard } = await load();
  const g = groupFleetBoard([
    mk('DT 10', 1, 'DT', 'beroperasi', null), mk('DT 9 (B)', 1, 'DT', 'beroperasi', null), mk('DT 866', 1, 'DT', 'beroperasi', null)
  ]);
  assert.deepEqual(g[0].categories[0].statuses[0].units.map((x) => x.equipment_kode), ['DT 9 (B)', 'DT 10', 'DT 866']);
});

test('paginasi: 10 kolom, satu halaman bila muat, tanpa kehilangan unit', async () => {
  const { groupFleetBoard, paginatePit } = await load();
  const rows = [...many(3, 'G', 1, 'HE', 'beroperasi', 'GETTING'), ...many(13, 'M', 1, 'HE', 'standby', 'AB NO JOB'), ...many(10, 'DT', 1, 'DT', 'beroperasi', 'HAULING')];
  const pit = groupFleetBoard(rows)[0];
  const pages = paginatePit(pit, { cols: 10, capacityRows: 8 });
  assert.equal(pages.length, 1);
  assert.equal(pages[0].sections.reduce((n, s) => n + s.units.length, 0), 26);
  assert.deepEqual(pages[0].sections.map((s) => s.category.key), ['HE', 'HE', 'DT']);
  assert.equal(pages[0].sections[0].showCategory, true);
  assert.equal(pages[0].sections[1].showCategory, false);
  assert.equal(pages[0].sections[1].units.length, 13);
});

test('paginasi: pit besar dipecah, kapasitas baris dihormati, urutan dan jumlah terjaga', async () => {
  const { groupFleetBoard, paginatePit, HEADER_COST, SLIDE_COLUMNS } = await load();
  assert.equal(SLIDE_COLUMNS, 10);
  const rows = [...many(45, 'M', 1, 'HE', 'beroperasi', 'GETTING'), ...many(25, 'DT', 1, 'DT', 'beroperasi', 'HAULING')];
  const pit = groupFleetBoard(rows)[0];
  const capacityRows = 4;
  const pages = paginatePit(pit, { cols: 10, capacityRows });
  assert.ok(pages.length >= 2);
  const seen = [];
  pages.forEach((p) => {
    let used = 0;
    p.sections.forEach((s) => {
      used += Math.ceil(s.units.length / 10)
        + (s.showCategory ? HEADER_COST.category : 0) + (s.showStatus ? HEADER_COST.status : 0);
      s.units.forEach((x) => seen.push(x.equipment_kode));
    });
    assert.ok(used <= capacityRows + 1e-9, `halaman melebihi kapasitas: ${used}`);
    assert.equal(p.sections[0].showCategory, true, 'header kategori diulang di halaman baru');
  });
  assert.equal(seen.length, 70);
  assert.equal(new Set(seen).size, 70);
  assert.equal(seen[0], 'M 1');
  assert.equal(seen[seen.length - 1], 'DT 25');
});

test('paginasi: kapasitas sangat kecil tetap progres (min 1 baris) dan tidak loop tak hingga', async () => {
  const { groupFleetBoard, paginatePit } = await load();
  const pit = groupFleetBoard(many(25, 'M', 1, 'HE', 'standby', 'X'))[0];
  const pages = paginatePit(pit, { cols: 10, capacityRows: 0.2 });
  assert.equal(pages.reduce((n, p) => n + p.sections.reduce((m, s) => m + s.units.length, 0), 0), 25);
});

test('buildSlides: urutan pit mengikuti groupFleetBoard, ringkasan = jumlah unit, label halaman', async () => {
  const { groupFleetBoard, buildSlides, pitPosition } = await load();
  const rows = [
    ...many(3, 'M', 2, 'HE', 'beroperasi', 'GETTING'), mk('DT 1', 2, 'DT', 'breakdown', null),
    ...many(60, 'DT', 1, 'DT', 'standby', 'ARAHAN'),
    mk('X 1', null, 'HE', 'standby', null, { lokasi_pit_nama: '', lokasi_pit_id: null })
  ];
  const slides = buildSlides(groupFleetBoard(rows), { cols: 10, capacityRows: 4 });
  assert.deepEqual([...new Set(slides.map((s) => s.pitName))], ['Pit 1', 'Pit 2', 'Tanpa Lokasi']);
  const pit1 = slides.filter((s) => s.pitName === 'Pit 1');
  assert.ok(pit1.length >= 2);
  assert.deepEqual(pit1.map((s) => s.page), pit1.map((_, i) => i + 1));
  pit1.forEach((s) => assert.equal(s.pageCount, pit1.length));
  const pit2 = slides.find((s) => s.pitName === 'Pit 2');
  assert.deepEqual([pit2.summary.beroperasi, pit2.summary.standby, pit2.summary.breakdown, pit2.summary.total], [3, 0, 1, 4]);
  assert.equal(pit1[0].summary.total, 60);
  assert.deepEqual(pitPosition(slides, slides.length - 1), { pitIndex: 3, pitCount: 3 });
  assert.deepEqual(buildSlides([]), []);
});

test('resolveActiveIndex: refresh mempertahankan pit aktif; pit hilang lanjut ke berikutnya', async () => {
  const { groupFleetBoard, buildSlides, resolveActiveIndex } = await load();
  const mkRows = (pits) => pits.flatMap((p) => many(2, `U${p}-`, p, 'HE', 'beroperasi', 'G'));
  const opts = { cols: 10, capacityRows: 6 };
  const s1 = buildSlides(groupFleetBoard(mkRows([1, 2, 3])), opts);
  const active = { pitKey: 'id:2', page: 1 };
  assert.equal(resolveActiveIndex(s1, active, 1), 1);
  // data refresh dengan isi berubah: tetap di pit 2
  const s2 = buildSlides(groupFleetBoard([...mkRows([1, 2, 3]), mk('NEW', 2, 'DT', 'standby', 'Y')]), opts);
  assert.equal(s2[resolveActiveIndex(s2, active, 1)].pitKey, 'id:2');
  // pit 2 hilang: ke pit berikutnya (posisi lama)
  const s3 = buildSlides(groupFleetBoard(mkRows([1, 3])), opts);
  assert.equal(s3[resolveActiveIndex(s3, active, 1)].pitKey, 'id:3');
  // pit terakhir hilang: kembali ke awal
  const s4 = buildSlides(groupFleetBoard(mkRows([1, 2])), opts);
  assert.equal(resolveActiveIndex(s4, { pitKey: 'id:3', page: 1 }, 2), 0);
  // halaman berkurang: ke halaman terakhir pit itu
  assert.equal(resolveActiveIndex(s1, { pitKey: 'id:1', page: 5 }, 0), 0);
  assert.equal(resolveActiveIndex([], active, 3), 0);
});
