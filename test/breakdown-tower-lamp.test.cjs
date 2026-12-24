const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const React = require('react');
const { transform } = require('next/dist/build/swc');

const apiFile = 'src/api/daily-breakdown-form.js';
const formFile = 'src/views/maintenance/breakdown/form.js';
const utilsFile = 'src/views/maintenance/breakdown/utils.js';
const equipmentFile = 'src/views/maintenance/breakdown/equipment-autocomplete.js';
const compiled = Promise.all([apiFile, formFile, utilsFile, equipmentFile].map(async (file) => [file, (await transform(
  fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8'),
  { filename: file, jsc: { parser: { syntax: 'ecmascript', jsx: true }, transform: { react: { runtime: 'classic' } }, target: 'es2022' }, module: { type: 'commonjs' } }
)).code])).then(Object.fromEntries);
const flush = () => new Promise((resolve) => setImmediate(resolve));
const towerLamp = { id: 900, kode: 'TL-001', nama: 'Tower Lamp 6 kW', kategori: 'TL' };
const towerLampTLS = { id: 901, kode: 'TLS-001', nama: 'Tower Lamp Solar', kategori: 'TLS' };
const forklift = { id: 720, kode: 'FL 03', nama: 'Forklift', kategori: 'FL' };
const allEquipment = [{ id: 1, kode: 'EX-001', kategori: 'HE' }, { id: 2, kode: 'LT-001', kategori: 'LT' }, towerLampTLS, towerLamp, forklift];

async function load(file, dependencies) {
  const module = { exports: {} };
  vm.runInNewContext((await compiled)[file], {
    module, exports: module.exports, React, console, URLSearchParams,
    require(name) { if (name in dependencies) return dependencies[name]; throw new Error(`Unexpected dependency: ${name}`); }
  });
  return module.exports;
}

function transport({ paginated = false, failure, duplicate = false } = {}) {
  const requests = [];
  const posts = [];
  return {
    requests, posts,
    async get(url, config) {
      requests.push({ url, config });
      if (failure === url) throw new Error('Network error');
      assert.notEqual(url, '/master/equipment/produksi', '/produksi membatasi kategori; breakdown harus memakai /master/equipment/list');
      if (url === '/master/equipment/list') {
        assert.equal(config?.params?.kategori, undefined, 'daftar equipment breakdown tidak boleh dibatasi kategori');
        const rows = duplicate ? [...allEquipment, { ...towerLamp, id: '900' }, { ...forklift, id: '720' }] : allEquipment;
        return { data: { rows: paginated ? { data: rows, page: 1, lastPage: 1 } : rows } };
      }
      const data = {
        '/master/cabang/list': [{ id: 3, nama: 'Site' }],
        '/master/lokasi-kerja/list': [{ id: 4, nama: 'Pit' }],
        '/master/penyewa/list': [{ id: 5, nama: 'Penyewa' }],
        '/master/shift/list': [{ id: 6, nama: 'Malam' }],
        '/master/karyawan/pengawas': [{ id: 7, nama: 'Pengawas' }]
      };
      assert.ok(data[url], `Unexpected master URL ${url}`);
      return { data: { rows: data[url] } };
    },
    async post(url, body) {
      posts.push({ url, body });
      return { data: { rows: { id: 55, ...body } } };
    }
  };
}

async function api(client, hooks = { useMemo: (factory) => factory() }, detail) {
  return load(apiFile, {
    react: hooks,
    swr: () => ({ data: detail ? { rows: detail } : undefined, isLoading: false }),
    'utils/axios': client
  });
}

for (const paginated of [false, true]) {
  test(`breakdown masters load every active equipment category (HE/LT/TLS/TL/FL) for ${paginated ? 'paginated' : 'flat'} responses`, async () => {
    const client = transport({ paginated });
    const { getBreakdownMasters } = await api(client);
    const result = await getBreakdownMasters();
    assert.deepEqual(Array.from(result.equipments, (row) => row.kategori), ['HE', 'LT', 'TLS', 'TL', 'FL']);
    assert.equal(result.equipments.find((row) => row.id === 900).nama, towerLamp.nama);
    assert.equal(result.equipments.find((row) => row.id === 901).nama, towerLampTLS.nama);
    assert.equal(result.equipments.find((row) => row.id === 720).kode, forklift.kode);
    assert.equal(result._failed.length, 0);
    assert.equal(result.pengawases[0].id, 7);
    assert.equal(client.requests.length, 6);
    assert.equal(client.requests.filter((r) => r.url.startsWith('/master/equipment/')).length, 1);
  });
}

test('equipment options stay unique by ID even when the response repeats an ID as string', async () => {
  const { getBreakdownMasters } = await api(transport({ duplicate: true }));
  const result = await getBreakdownMasters();
  assert.equal(result.equipments.length, 5);
  assert.equal(result.equipments.filter((row) => String(row.id) === '900').length, 1);
  assert.equal(result.equipments.filter((row) => String(row.id) === '720').length, 1);
});

test('an equipment request failure keeps other masters and reports equipments as failed', async () => {
  const { getBreakdownMasters } = await api(transport({ failure: '/master/equipment/list' }));
  const result = await getBreakdownMasters();
  assert.equal(result.equipments.length, 0);
  assert.deepEqual(Array.from(result._failed), ['equipments']);
  assert.equal(result.lokasis.length, 1);
});

function hookRuntime() {
  let cursor = 0;
  const slots = [];
  const effects = [];
  return {
    react: {
      ...React,
      useMemo(factory) { cursor++; return factory(); },
      useState(initial) {
        const index = cursor++;
        if (!slots[index]) slots[index] = { value: initial };
        return [slots[index].value, (value) => { slots[index].value = typeof value === 'function' ? value(slots[index].value) : value; }];
      },
      useEffect(callback, deps) {
        const index = cursor++;
        const previous = slots[index];
        if (!previous || deps.some((value, i) => !Object.is(value, previous.deps[i]))) {
          effects.push(() => { previous?.cleanup?.(); slots[index] = { deps, cleanup: callback() }; });
        }
      }
    },
    render(callback) { cursor = 0; const result = callback(); effects.splice(0).forEach((effect) => effect()); return result; }
  };
}

// Komponen fungsi lokal (mis. EquipmentAutocomplete) ikut dirender agar Autocomplete di dalamnya terbaca.
function walk(node) {
  if (!React.isValidElement(node)) return [];
  if (typeof node.type === 'function') return walk(node.type(node.props));
  return [node, ...React.Children.toArray(node.props.children).flatMap(walk)];
}

async function formFixture(detail) {
  const h = hookRuntime();
  const client = transport();
  const masters = await api(client, h.react, detail);
  const utils = await load(utilsFile, { moment: require('moment'), 'moment/locale/id': {} });
  const equipmentAutocomplete = await load(equipmentFile, { react: h.react, '@mui/material': new Proxy({}, { get: (_, name) => name }) });
  const { default: Form } = await load(formFile, {
    react: h.react,
    'next/navigation': { useRouter: () => ({ push() {}, refresh() {} }) }, 'next/link': 'NextLink',
    moment: require('moment'), 'moment/locale/id': {},
    '@mui/material': new Proxy({}, { get: (_, name) => name }), 'iconsax-react': { Add: 'Add', Trash: 'Trash' },
    'components/@extended/Breadcrumbs': 'Breadcrumbs', 'components/@extended/LoadingButton': 'LoadingButton', 'components/MainCard': 'MainCard',
    'api/notification': { openNotification() {} }, 'api/daily-breakdown-form': masters, './utils': utils,
    './equipment-autocomplete': equipmentAutocomplete
  });
  const render = () => h.render(() => walk(Form({ headerId: detail?.id })));
  render();
  await flush();
  return { client, render };
}

const autocomplete = (nodes, label) => nodes.find((node) => node.type === 'Autocomplete' && node.props.renderInput({}).props.label === label);

test('Tower Lamp is selectable in the actual create form and submitted as equipment_id', async () => {
  const f = await formFixture();
  let nodes = f.render();
  const equipment = autocomplete(nodes, 'Equipment');
  const lamp = equipment.props.options.find((row) => row.kategori === 'TL');
  assert.ok(lamp);
  assert.match(equipment.props.getOptionLabel(lamp), /TL-001.*Tower Lamp/);
  equipment.props.onChange(null, lamp);
  for (const label of ['Lokasi Kerja', 'Pengawas', 'Penyewa']) {
    const input = autocomplete(nodes, label);
    input.props.onChange(null, input.props.options[0]);
  }
  nodes.find((node) => node.type === 'TextField' && node.props.label === 'Waktu Breakdown').props.onChange({ target: { value: '2026-10-22T19:00' } });
  nodes.find((node) => node.type === 'Select' && node.props.label === 'Kategori *').props.onChange({ target: { value: 'ELECTRICAL' } });
  nodes.find((node) => node.type === 'TextField' && node.props.label === 'Deskripsi Problem').props.onChange({ target: { value: 'Lampu tidak menyala' } });
  nodes = f.render();
  assert.equal(autocomplete(nodes, 'Equipment').props.value.id, 900);
  await nodes.find((node) => node.type === 'form').props.onSubmit({ preventDefault() {} });
  assert.equal(f.client.posts.length, 1);
  assert.equal(f.client.posts[0].url, '/operation/daily-breakdown/create');
  assert.equal(f.client.posts[0].body.equipment_id, 900);
  assert.equal(f.client.posts[0].body.items[0].problem_issue, 'Lampu tidak menyala');
});

test('the edit form resolves a stored TL equipment ID against the loaded options', async () => {
  const f = await formFixture({ id: 55, equipment_id: '900', breakdown_at: '2026-10-22 19:00:00', items: [] });
  const equipment = autocomplete(f.render(), 'Equipment');
  assert.equal(equipment.props.value.id, 900);
  assert.equal(equipment.props.value.kategori, 'TL');
  assert.equal(equipment.props.isOptionEqualToValue(equipment.props.value, { id: '900' }), true);
});

test('Forklift (FL) is selectable in the actual create form and submitted as equipment_id', async () => {
  const f = await formFixture();
  let nodes = f.render();
  const equipment = autocomplete(nodes, 'Equipment');
  const fl = equipment.props.options.find((row) => row.kategori === 'FL');
  assert.ok(fl, 'equipment kategori FL harus ada di pilihan');
  assert.match(equipment.props.getOptionLabel(fl), /FL 03.*Forklift/);
  equipment.props.onChange(null, fl);
  for (const label of ['Lokasi Kerja', 'Pengawas', 'Penyewa']) {
    const input = autocomplete(nodes, label);
    input.props.onChange(null, input.props.options[0]);
  }
  nodes.find((node) => node.type === 'TextField' && node.props.label === 'Waktu Breakdown').props.onChange({ target: { value: '2026-12-14T08:00' } });
  nodes.find((node) => node.type === 'Select' && node.props.label === 'Kategori *').props.onChange({ target: { value: 'ELECTRICAL' } });
  nodes.find((node) => node.type === 'TextField' && node.props.label === 'Deskripsi Problem').props.onChange({ target: { value: 'Forklift tidak bisa start' } });
  nodes = f.render();
  assert.equal(autocomplete(nodes, 'Equipment').props.value.id, 720);
  await nodes.find((node) => node.type === 'form').props.onSubmit({ preventDefault() {} });
  assert.equal(f.client.posts.length, 1);
  assert.equal(f.client.posts[0].body.equipment_id, 720);
});

test('the edit form resolves a stored FL equipment ID against the loaded options', async () => {
  const f = await formFixture({ id: 57, equipment_id: '720', breakdown_at: '2026-12-14 08:00:00', items: [] });
  const equipment = autocomplete(f.render(), 'Equipment');
  assert.equal(equipment.props.value.id, 720);
  assert.equal(equipment.props.value.kategori, 'FL');
});

test('Tower Lamp TLS is selectable in the actual create form and submitted as equipment_id', async () => {
  const f = await formFixture();
  let nodes = f.render();
  const equipment = autocomplete(nodes, 'Equipment');
  const lamp = equipment.props.options.find((row) => row.kategori === 'TLS');
  assert.ok(lamp);
  assert.match(equipment.props.getOptionLabel(lamp), /TLS-001.*Tower Lamp Solar/);
  equipment.props.onChange(null, lamp);
  for (const label of ['Lokasi Kerja', 'Pengawas', 'Penyewa']) {
    const input = autocomplete(nodes, label);
    input.props.onChange(null, input.props.options[0]);
  }
  nodes.find((node) => node.type === 'TextField' && node.props.label === 'Waktu Breakdown').props.onChange({ target: { value: '2026-10-22T19:00' } });
  nodes.find((node) => node.type === 'Select' && node.props.label === 'Kategori *').props.onChange({ target: { value: 'ELECTRICAL' } });
  nodes.find((node) => node.type === 'TextField' && node.props.label === 'Deskripsi Problem').props.onChange({ target: { value: 'Solar cell tidak berfungsi' } });
  nodes = f.render();
  assert.equal(autocomplete(nodes, 'Equipment').props.value.id, 901);
  await nodes.find((node) => node.type === 'form').props.onSubmit({ preventDefault() {} });
  assert.equal(f.client.posts.length, 1);
  assert.equal(f.client.posts[0].url, '/operation/daily-breakdown/create');
  assert.equal(f.client.posts[0].body.equipment_id, 901);
  assert.equal(f.client.posts[0].body.items[0].problem_issue, 'Solar cell tidak berfungsi');
});

test('the edit form resolves a stored TLS equipment ID against the loaded options', async () => {
  const f = await formFixture({ id: 56, equipment_id: '901', breakdown_at: '2026-10-22 19:00:00', items: [] });
  const equipment = autocomplete(f.render(), 'Equipment');
  assert.equal(equipment.props.value.id, 901);
  assert.equal(equipment.props.value.kategori, 'TLS');
  assert.equal(equipment.props.isOptionEqualToValue(equipment.props.value, { id: '901' }), true);
});
