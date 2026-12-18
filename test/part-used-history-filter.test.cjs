// Filter Part Used History: autocomplete Equipment harus bisa diketik (pencarian server-side).
// Bug: value dihitung ulang (array baru) tiap render → MUI multiple mengosongkan input → user tidak bisa mengetik.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { transform } = require('next/dist/build/swc');

const FILE = 'src/views/laporan/part-used-history/filter.js';
const compiled = transform(fs.readFileSync(path.resolve(__dirname, '..', FILE), 'utf8'), {
  filename: FILE,
  jsc: { parser: { syntax: 'ecmascript', jsx: true }, transform: { react: { runtime: 'classic' } }, target: 'es2022' },
  module: { type: 'commonjs' }
}).then((r) => r.code);

async function renderFilter({ search = '' } = {}) {
  const code = await compiled;
  const autocompletes = [];
  const setters = [];
  const optionCalls = [];
  const equipmentOptions = [{ id: 7, kode: 'DT-07', model: 'HINO 500' }];
  const react = {
    ...React,
    useState(initial) {
      const [value, set] = React.useState(initial === '' ? search : initial);
      const spy = (v) => { setters.push(v); set(v); };
      return [value, spy];
    }
  };
  const Stub = (name) => (props) => React.createElement('div', { 'data-stub': name }, props.children);
  const Autocomplete = (props) => { autocompletes.push(props); return null; };
  const mui = (name) => ({ __esModule: true, default: name === 'Autocomplete' ? Autocomplete : Stub(name) });
  const module = { exports: {} };
  vm.runInNewContext(code, {
    module, exports: module.exports, React, window: { setTimeout, clearTimeout },
    require(name) {
      if (name === 'react') return react;
      if (name === 'api/part-used-history') {
        return { usePartUsedHistoryOptions(type, open, params) { optionCalls.push({ type, params }); return { options: type === 'equipment' ? equipmentOptions : [], loading: false }; } };
      }
      const m = name.match(/^@mui\/(?:material|icons-material)\/(\w+)$/);
      if (m) return mui(m[1]);
      throw new Error(`Unexpected dependency: ${name}`);
    }
  });
  const Filter = module.exports.default;
  const draftParams = { date_from: '2026-12-01', date_to: '2026-12-18', bisnis_id: '', gudang_id: '', equipment_owner_id: '', equipment_ids: [{ id: 7, kode: 'DT-07' }], item_search: '', narrative: '', receiver: '' };
  renderToStaticMarkup(React.createElement(Filter, { open: true, count: 0, draftParams, setDraftParams() {}, onApply() {}, onReset() {}, onClose() {} }));
  const equipment = autocompletes.find((p) => p.multiple);
  return { equipment, setters, optionCalls };
}

test('autocomplete Equipment: input terkontrol oleh state pencarian', async () => {
  const { equipment } = await renderFilter({ search: 'DT-0' });
  assert.ok(equipment, 'Autocomplete Equipment (multiple) dirender');
  assert.equal(equipment.inputValue, 'DT-0');
  assert.equal(equipment.value.length, 1);
  assert.equal(equipment.value[0].kode, 'DT-07', 'nilai terpilih memakai objek opsi dari server');
});

test("ketikan diteruskan ke pencarian; event 'reset' MUI tidak mengosongkan teks", async () => {
  const { equipment, setters } = await renderFilter();
  equipment.onInputChange(null, 'HINO', 'input');
  equipment.onInputChange(null, '', 'reset');
  equipment.onInputChange(null, '', 'clear');
  assert.deepEqual(setters, ['HINO', '']);
});

test('pencarian equipment dikirim ke server dan opsi tidak difilter ulang di klien', async () => {
  const { equipment, optionCalls } = await renderFilter();
  const call = optionCalls.find((c) => c.type === 'equipment');
  assert.ok('search' in call.params);
  const all = [{ id: 1 }, { id: 2 }];
  assert.equal(equipment.filterOptions(all, { inputValue: 'x' }), all);
  assert.equal(equipment.disableCloseOnSelect, true);
});
