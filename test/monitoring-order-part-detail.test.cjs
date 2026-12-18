// Monitoring Flow Order Part — drawer detail: kode dokumen FB/DO/SL/RO dan item barang ditampilkan.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { transform } = require('next/dist/build/swc');

const compile = (file) => transform(fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8'), {
  filename: file,
  jsc: { parser: { syntax: 'ecmascript', jsx: true }, transform: { react: { runtime: 'classic' } }, target: 'es2022' },
  module: { type: 'commonjs' }
}).then((r) => r.code);
const compiled = Promise.all([compile('src/views/laporan/monitoring-order-part/detail.js'), compile('src/views/laporan/monitoring-order-part/presentation.js')]);

function load(code, resolve) {
  const module = { exports: {} };
  vm.runInNewContext(code, { module, exports: module.exports, React, require: resolve, Intl, Date, Number, String });
  return module.exports;
}

async function render(context, { detail = null, stage = null } = {}) {
  const [detailCode, presentationCode] = await compiled;
  const tag = (name) => (props) => React.createElement('div', { 'data-mui': name, 'data-monitored': props['data-monitored'] }, props.children);
  const presentation = load(presentationCode, (name) => {
    if (name.startsWith('@mui/')) return { __esModule: true, default: tag(name) };
    throw new Error(`Unexpected: ${name}`);
  });
  const Detail = load(detailCode, (name) => {
    if (name === 'api/monitoring-order-part') {
      return {
        useMonitoringOrderPartDetail: () => ({ data: detail, loading: false, error: null }),
        useMonitoringOrderPartStageDetail: () => ({ data: stage, loading: false, error: null })
      };
    }
    if (name === './presentation') return presentation;
    if (name.startsWith('@mui/')) return { __esModule: true, default: tag(name.split('/').pop()) };
    throw new Error(`Unexpected: ${name}`);
  }).default;
  return renderToStaticMarkup(React.createElement(Detail, { context, onClose() {} }));
}

test('detail stage SL: kode dokumen dan item barang tampil, barang dimonitor ditandai', async () => {
  const html = await render({ trackingId: 37200, stage: 'shipping' }, {
    stage: {
      stage: 'shipping', tracking_id: 37200,
      header: { document_id: 5100, document_code: 'SL-26105100036', document_date: '2026-10-17T16:00:00.000Z', status: 'sent' },
      monitored_item: { item_id: 10972, item_code: 'C19A8M00B000-00199', item_name: 'Filter', qty: 5, uom: 'pcs' },
      documents: [{ id: 5100, code: 'SL-26105100036' }],
      items: [
        { id: 1, document_id: 5100, document_code: 'SL-26105100036', item_id: 10972, item_code: 'C19A8M00B000-00199', item_name: 'Filter', part_number: '1R-0750', qty: 5, uom: 'pcs', is_monitored: true },
        { id: 2, document_id: 5100, document_code: 'SL-26105100036', item_id: 11, item_code: 'C10A0M00B000-00088', item_name: 'Seal', qty: 1, uom: 'pcs', is_monitored: false }
      ]
    }
  });
  assert.match(html, /SL-26105100036/);
  assert.match(html, /C10A0M00B000-00088/);
  assert.match(html, /PN: 1R-0750/);
  assert.match(html, /data-monitored="true"/);
  assert.doesNotMatch(html, /Tidak ada item barang/);
  assert.doesNotMatch(html, />Dokumen</, 'kolom Dokumen hanya bila lebih dari satu dokumen');
});

test('detail stage dengan dua dokumen menampilkan kolom Dokumen', async () => {
  const html = await render({ trackingId: 1, stage: 'receipt' }, {
    stage: {
      stage: 'receipt', header: { document_code: 'RCP1, RCP2' }, monitored_item: {},
      documents: [{ id: 1, code: 'RCP1' }, { id: 2, code: 'RCP2' }],
      items: [{ id: 1, document_code: 'RCP1', item_code: 'A', item_name: 'A', qty: 1, uom: 'pcs' }, { id: 2, document_code: 'RCP2', item_code: 'A', item_name: 'A', qty: 2, uom: 'pcs' }]
    }
  });
  assert.match(html, />Dokumen</);
  assert.match(html, /RCP1, RCP2/);
});

test('detail lifecycle: dokumen FB/PAY/DO/SL/RO tampil dengan label dan kode', async () => {
  const html = await render({ trackingId: 37200 }, {
    detail: {
      tracking: { tracking_id: 37200, quantities: {} }, timeline: [], anomalies: [],
      documents: [
        { type: 'INVOICE', id: 1, code: '261010SUP022900001' }, { type: 'PAYMENT', id: 2, code: 'PAY/3/00024/X/2026' },
        { type: 'DELIVERY', id: 3, code: 'DO261002290002' }, { type: 'SHIPPING', id: 4, code: 'SL-26105100036' },
        { type: 'RECEIPT', id: 5, code: 'RCP261000189' }
      ]
    }
  });
  for (const text of ['FB - Faktur Pembelian', '261010SUP022900001', 'PAY/3/00024/X/2026', 'DO - Delivery Order', 'DO261002290002', 'SL - Shipping List', 'SL-26105100036', 'RO - Receiving Order', 'RCP261000189']) {
    assert.ok(html.includes(text), text);
  }
});
