// Monitoring Flow Order Part — ringkasan di header dapat disembunyikan/ditampilkan dan sejajar dengan tabel.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { transform } = require('next/dist/build/swc');

const FILE = 'src/views/laporan/monitoring-order-part/index.js';
const compiled = transform(fs.readFileSync(path.resolve(__dirname, '..', FILE), 'utf8'), {
  filename: FILE,
  jsc: { parser: { syntax: 'ecmascript', jsx: true }, transform: { react: { runtime: 'classic' } }, target: 'es2022' },
  module: { type: 'commonjs' }
}).then((r) => r.code);

async function render() {
  const code = await compiled;
  const props = {};
  const tag = (name) => (p) => {
    (props[name] = props[name] || []).push(p);
    return React.createElement('div', { 'data-mui': name, 'aria-label': p['aria-label'], 'data-testid': p['data-testid'], id: p.id }, p.children);
  };
  const module = { exports: {} };
  vm.runInNewContext(code, {
    module, exports: module.exports, React, Number, String, Date, window: {},
    require(name) {
      if (name === 'react') return React;
      if (name === 'notistack') return { useSnackbar: () => ({ enqueueSnackbar() {} }) };
      if (name === 'hooks/useFilterStorage') return { __esModule: true, default: (key, defaults) => [defaults(), () => {}, () => {}] };
      if (name === 'api/monitoring-order-part') {
        return {
          downloadMonitoringOrderPart() {},
          useMonitoringOrderPartAccess: () => ({ canRead: true, canExport: true, loading: false, error: null }),
          useMonitoringOrderPart: () => ({ summary: { total_items: 12, open_items: 3 }, total: 12, generatedAt: null, refreshing: false, error: null, retry() {} })
        };
      }
      if (name === 'iconsax-react') return new Proxy({}, { get: (_, key) => tag(`icon-${String(key)}`) });
      if (name === './presentation') return { errorMessage: (e) => String(e), formatQuantity: (v) => String(v) };
      if (['./detail', './filter', './list'].includes(name)) return { __esModule: true, default: tag(name) };
      if (name.startsWith('@mui/') || name.startsWith('components/')) return { __esModule: true, default: tag(name.split('/').pop()) };
      throw new Error(`Unexpected dependency: ${name}`);
    }
  });
  const html = renderToStaticMarkup(React.createElement(module.exports.default));
  return { html, props };
}

test('ringkasan dalam kartu ber-header (padding sama dengan header tabel), default tersembunyi', async () => {
  const { html, props } = await render();
  assert.match(html, /data-testid="monitoring-summary"/);
  assert.match(html, /Ringkasan/);
  assert.match(html, /aria-label="Tampilkan ringkasan"/);
  // Header ringkasan memakai p:2 seperti header tabel "Lifecycle Order Part"; kartu di px:2.
  const header = props.Stack.find((p) => p.direction === 'row' && p.sx && p.sx.p === 2);
  assert.ok(header, 'header ringkasan p:2');
  const collapse = props.Collapse[0];
  assert.equal(collapse.in, false, 'tersembunyi secara default');
  assert.equal(collapse.unmountOnExit, true);
  // Isi Collapse (kartu) dirender saat tampil — padding kiri px:2 sejajar header tabel.
  const body = React.Children.only(collapse.children);
  assert.equal(body.props.id, 'monitoring-summary-cards');
  assert.equal(body.props.sx.px, 2);
  const toggle = props.IconButton.find((p) => p['aria-controls'] === 'monitoring-summary-cards');
  assert.equal(toggle['aria-expanded'], false);
  assert.equal(typeof toggle.onClick, 'function');
});
