const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { transform } = require('next/dist/build/swc');

async function load() {
  const file = 'src/views/signages/production-monitoring/neonStyle.js';
  const { code } = await transform(fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8'), {
    filename: file, jsc: { parser: { syntax: 'ecmascript' }, target: 'es2022' }, module: { type: 'commonjs' }
  });
  const module = { exports: {} };
  new Function('module', 'exports', 'require', code)(module, module.exports, require);
  return module.exports;
}

test('toRgb: hex 6/3 digit dan rgb()', async () => {
  const { toRgb } = await load();
  assert.equal(toRgb('#ed6c02'), '237,108,2');
  assert.equal(toRgb('#fff'), '255,255,255');
  assert.equal(toRgb('rgb(1, 2, 3)'), '1,2,3');
});

test('neon: glow memakai warna aksen, gelap lebih kuat dari terang', async () => {
  const { getNeonCardVisual } = await load();
  const d = getNeonCardVisual('#ed6c02', true);
  const l = getNeonCardVisual('#ed6c02', false);
  assert.match(d.boxShadow, /rgba\(237,108,2,0\.7\)/);
  assert.match(d.background, /rgba\(8,24,38,0\.96\)/);
  assert.match(l.background, /^linear-gradient\(145deg, #ffffff/);
  assert.ok(d.glowOpacity > l.glowOpacity);
  assert.equal(l.valueColor, 'text.primary');
  assert.equal(d.valueColor, '#f5f9fc');
});

test('neon: kartu 0 / "-" tetap berwarna tapi lebih redup', async () => {
  const { getNeonCardVisual, isZeroValue } = await load();
  assert.equal(isZeroValue('0'), true);
  assert.equal(isZeroValue('0%'), true);
  assert.equal(isZeroValue('-'), true);
  assert.equal(isZeroValue('1.250'), false);
  const n = getNeonCardVisual('#0288d1', true);
  const z = getNeonCardVisual('#0288d1', true, true);
  assert.match(z.boxShadow, /rgba\(2,136,209,/);
  assert.ok(z.glowOpacity > 0 && z.glowOpacity < n.glowOpacity);
});

test('getNeonCardSx: border penuh neon + glow bawah + ring', async () => {
  const { getNeonCardSx } = await load();
  const sx = getNeonCardSx('#2e7d32', true);
  assert.equal(sx.border, '1px solid');
  assert.equal(sx.borderColor, '#2e7d32');
  assert.ok(sx['&::before'] && sx['&::after']);
});
