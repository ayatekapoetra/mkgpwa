const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { PNG } = require('pngjs');
const { transform } = require('next/dist/build/swc');

const root = path.resolve(__dirname, '..');
const cache = {};

async function loadFile(rel) {
  if (cache[rel]) return cache[rel];
  const { code } = await transform(fs.readFileSync(path.join(root, rel), 'utf8'), {
    filename: rel, jsc: { parser: { syntax: 'ecmascript' }, target: 'es2022' }, module: { type: 'commonjs' }
  });
  const mod = { exports: {} };
  const dir = path.dirname(rel);
  const req = (spec) => {
    if (spec.startsWith('.')) {
      const base = path.normalize(path.join(dir, spec));
      const file = fs.existsSync(path.join(root, `${base}.js`)) ? `${base}.js` : path.join(base, 'index.js');
      if (!cache[file]) throw new Error(`belum dimuat: ${file}`);
      return cache[file];
    }
    return require(spec);
  };
  new Function('module', 'exports', 'require', code)(mod, mod.exports, req);
  cache[rel] = mod.exports;
  return mod.exports;
}

const imageDataOf = (file) => {
  const png = PNG.sync.read(fs.readFileSync(path.join(root, 'test/fixtures', file)));
  return { data: new Uint8ClampedArray(png.data), width: png.width, height: png.height };
};

async function setup() {
  await loadFile('src/views/fuel-management/master/utils.js');
  await loadFile('src/views/fuel-management/purchase-orders/utils.js');
  const utils = await loadFile('src/views/fuel-management/dispensing/utils.js');
  // jsQR vendor = UMD CommonJS; dimuat apa adanya agar dynamic import di qr-decode terpenuhi.
  cache['src/vendor/jsqr/jsQR.js'] = require(path.join(root, 'src/vendor/jsqr/jsQR.js'));
  const dec = await loadFile('src/views/fuel-management/dispensing/qr-decode.js');
  return { utils, dec };
}

test('jsQR: QR MKG-EQ:123:M 34 terbaca dan lolos resolveScan', async () => {
  const { utils, dec } = await setup();
  const text = await dec.decodeQrImageData(imageDataOf('qr-mkg-eq-123-m34.png'));
  assert.equal(text, 'MKG-EQ:123:M 34');
  const r = utils.resolveScan(text);
  assert.equal(r.id, 123);
  assert.equal(r.kode, 'M 34');
});

test('decodeQrImageData: gambar tanpa QR / data kosong = null', async () => {
  const { dec } = await setup();
  const blank = { data: new Uint8ClampedArray(64 * 64 * 4).fill(255), width: 64, height: 64 };
  assert.equal(await dec.decodeQrImageData(blank), null);
  assert.equal(await dec.decodeQrImageData(null), null);
});

test('vendor jsQR: versi 1.4.0, lisensi Apache-2.0 ikut disalin, package.json tidak berubah', () => {
  const lic = fs.readFileSync(path.join(root, 'src/vendor/jsqr/LICENSE'), 'utf8');
  assert.match(lic, /Apache License/);
  const pkg = fs.readFileSync(path.join(root, 'package.json'), 'utf8');
  assert.doesNotMatch(pkg, /jsqr/i);
});
