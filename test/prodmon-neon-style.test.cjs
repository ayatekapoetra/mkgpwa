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

// BRKDWN-REFRESH-001 t_2ee8d6a4: parameter intensity baru, backward-compat.
test('intensity default (1) identik persis dgn perilaku lama (no regression)', async () => {
  const { getNeonCardVisual, getNeonCardSx } = await load();
  const withoutArg = getNeonCardVisual('#ed6c02', true, false);
  const withDefaultArg = getNeonCardVisual('#ed6c02', true, false, 1);
  assert.deepEqual(withoutArg, withDefaultArg);
  const sxWithoutArg = getNeonCardSx('#0288d1', false, false);
  const sxWithDefaultArg = getNeonCardSx('#0288d1', false, false, 1);
  assert.deepEqual(sxWithoutArg, sxWithDefaultArg);
});

test('intensity > 1 memperkuat opacity background & shadow secara signifikan', async () => {
  const { getNeonCardVisual } = await load();
  const weak = getNeonCardVisual('#0288d1', true, false, 1);
  const strong = getNeonCardVisual('#0288d1', true, false, 2.5);
  assert.match(weak.background, /rgba\(2,136,209,0\.05\)/);
  assert.match(weak.background, /rgba\(2,136,209,0\.12\)/);
  assert.match(strong.background, /rgba\(2,136,209,0\.13\)/); // 0.05*2.5=0.125 -> round 0.13
  assert.match(strong.background, /rgba\(2,136,209,0\.3\)/); // 0.12*2.5=0.3
  assert.ok(strong.glowOpacity > weak.glowOpacity);
  // shadow 0.7 base -> 0.7*2.5=1.75 clamp ke 1 (valid CSS, tidak >1)
  assert.match(strong.boxShadow, /rgba\(2,136,209,1\)/);
  assert.ok(!/rgba\([^)]*,\s*1\.\d/.test(strong.boxShadow), 'tidak boleh ada opacity >1 di boxShadow');
  assert.ok(!/rgba\([^)]*,\s*1\.\d/.test(strong.background), 'tidak boleh ada opacity >1 di background');
});

// Regresi ditemukan & diperbaiki saat implementasi: background gradient TIDAK
// pernah diredupkan oleh `dim` di kode lama (hanya boxShadow/glowOpacity yg
// diredupkan). Pastikan default intensity=1 TETAP begitu, walau dim=true
// (zero-value card di production-monitoring Slides.js).
test('intensity=1 dim=true: background TIDAK ikut diredupkan (sama persis dgn dim=false), hanya shadow/glow', async () => {
  const { getNeonCardVisual } = await load();
  const notDim = getNeonCardVisual('#0288d1', true, false, 1);
  const dimmed = getNeonCardVisual('#0288d1', true, true, 1);
  assert.equal(notDim.background, dimmed.background, 'background harus identik terlepas dari dim (perilaku lama)');
  assert.notEqual(notDim.boxShadow, dimmed.boxShadow, 'boxShadow tetap diredupkan oleh dim seperti sebelumnya');
  assert.ok(dimmed.glowOpacity < notDim.glowOpacity);
});
