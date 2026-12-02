const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { transform } = require('next/dist/build/swc');

async function load() {
  const file = 'src/views/signages/fleet-monitoring/unitCardStyle.js';
  const { code } = await transform(fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8'), {
    filename: file, jsc: { parser: { syntax: 'ecmascript' }, target: 'es2022' }, module: { type: 'commonjs' }
  });
  const module = { exports: {} };
  new Function('module', 'exports', 'require', code)(module, module.exports, require);
  return module.exports;
}

test('gaya kotak unit: terang = latar putih/tint, gelap = gradient gelap', async () => {
  const { getUnitCardVisual } = await load();
  const light = getUnitCardVisual('beroperasi', false);
  const dark = getUnitCardVisual('beroperasi', true);
  assert.match(light.background, /#ffffff/);
  assert.doesNotMatch(light.background, /8,24,38/);
  assert.match(dark.background, /8,24,38/);
  assert.equal(light.codeColor, 'text.primary');
  assert.equal(dark.codeColor, '#f5f9fc');
  assert.equal(light.neon.main, '#27e879');
});

test('status tak dikenal jatuh ke nostatus; rivet 4 sudut', async () => {
  const { getUnitCardVisual, getRivetSx, getUnitCardSx, RIVET_KEYS } = await load();
  assert.equal(getUnitCardVisual('', false).neon.main, '#7f93a8');
  assert.deepEqual(RIVET_KEYS, ['tl', 'tr', 'bl', 'br']);
  const r = getRivetSx('standby', false, 'br', { offset: '0.26vw', size: '0.26vw' });
  assert.equal(r.bottom, '0.26vw');
  assert.equal(r.right, '0.26vw');
  assert.equal(r.bgcolor, '#dce3e9');
  assert.equal(getUnitCardSx('standby', true).borderColor, '#ffc928');
});
