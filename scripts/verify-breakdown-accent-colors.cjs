// t_9c83b4fe: verifikasi warna aksen BEDA per kartu metrik Slide 2&3
// (Top10Column: MA/MTTFS/MTTR/MTBS) TANPA mengubah default panelSx (slide
// lain TETAP 1 warna info.main). Load fungsi nyata dari BreakdownSlides.js
// & METRIC_DEFS nyata dari breakdownPanelTransform.js via SWC (pola sama
// seperti scripts/verify-breakdown-blur-override.cjs).
const fs = require('node:fs');
const path = require('node:path');
const { transform } = require('next/dist/build/swc');

async function loadFromSource(src, filename, requireMap = {}) {
  const { code } = await transform(src, {
    filename, jsc: { parser: { syntax: 'ecmascript', jsx: true }, target: 'es2022' }, module: { type: 'commonjs' }
  });
  const moduleObj = { exports: {} };
  const fakeRequire = (id) => {
    if (requireMap[id]) return requireMap[id];
    return new Proxy(function () {}, { get: () => new Proxy(function () {}, { get: () => undefined }) });
  };
  new Function('module', 'exports', 'require', code)(moduleObj, moduleObj.exports, fakeRequire);
  return moduleObj.exports;
}

async function main() {
  const root = path.resolve(__dirname, '..');
  const neonFile = 'src/views/signages/production-monitoring/neonStyle.js';
  const neon = await loadFromSource(fs.readFileSync(path.resolve(root, neonFile), 'utf8'), neonFile);

  const transformFile = 'src/views/signages/breakdown/breakdownPanelTransform.js';
  const transformSrc = fs.readFileSync(path.resolve(root, transformFile), 'utf8');
  const transformMod = await loadFromSource(transformSrc, transformFile, {
    '../mining-dashboard/miningDashboardTransform': { chartValue: () => 0, formatMetric: (v) => v, lineSegments: () => [] }
  });
  const { METRIC_DEFS } = transformMod;

  const slidesFile = 'src/views/signages/breakdown/BreakdownSlides.js';
  const slidesSrc = fs.readFileSync(path.resolve(root, slidesFile), 'utf8');
  const slidesMod = await loadFromSource(slidesSrc, slidesFile, {
    '../production-monitoring/neonStyle': neon,
    './breakdownPanelTransform': transformMod
  });
  const { __panelSx: panelSx, __resolveAccentColor: resolveAccentColor } = slidesMod;

  let ok = true;
  const checks = [];

  // 1) METRIC_DEFS.accent sesuai spesifikasi owner.
  const expectedAccent = { ma: 'warning', mttfs: 'info', mttr: 'success', mtbs: 'secondary' };
  for (const m of METRIC_DEFS) {
    checks.push([`METRIC_DEFS.${m.key}.accent === '${expectedAccent[m.key]}'`, m.accent === expectedAccent[m.key]]);
  }

  // 2) resolveAccentColor memetakan ke token tema yang BENAR (bukan hex baru
  //    utk warning/info/success — langsung theme.palette[accent].main), dan
  //    'secondary' pakai fallback custom indigo (sudah diverifikasi theme
  //    aktif 'default' preset => secondary.main abu-abu, bukan ungu).
  const fakeTheme = { palette: { warning: { main: '#e58a00' }, info: { main: '#3ec9d6' }, success: { main: '#2ca87f' }, secondary: { main: '#DBE0E5' } } };
  checks.push(['resolveAccentColor warning -> theme.palette.warning.main (oranye)', resolveAccentColor(fakeTheme, 'warning') === '#e58a00']);
  checks.push(['resolveAccentColor info -> theme.palette.info.main (teal/cyan, lama)', resolveAccentColor(fakeTheme, 'info') === '#3ec9d6']);
  checks.push(['resolveAccentColor success -> theme.palette.success.main (hijau)', resolveAccentColor(fakeTheme, 'success') === '#2ca87f']);
  checks.push(["resolveAccentColor secondary -> fallback indigo '#6366f1' (BUKAN secondary.main abu-abu)", resolveAccentColor(fakeTheme, 'secondary') === '#6366f1' && resolveAccentColor(fakeTheme, 'secondary') !== fakeTheme.palette.secondary.main]);

  // 3) panelSx(theme) TANPA accentColor (slide 1/4/5/6/7) TETAP default info.main,
  //    SATU warna, TIDAK berubah dari sebelum kartu ini.
  const darkTheme = { palette: { mode: 'dark', info: { main: '#3ec9d6' } } };
  const defaultSx = panelSx(darkTheme);
  const infoRgb = neon.toRgb('#3ec9d6');
  checks.push(['panelSx(theme) tanpa accentColor -> tetap pakai info.main (default tidak berubah)', defaultSx.boxShadow.includes(`rgba(${infoRgb},0.95)`)]);

  // 4) panelSx(theme, accentColor) dgn 4 warna beda -> boxShadow BEDA per warna
  //    (bukti visual akan beda warna, bukan cuma param diterima tanpa efek).
  const colors = { ma: '#e58a00', mttfs: '#3ec9d6', mttr: '#2ca87f', mtbs: '#6366f1' };
  const shadows = Object.fromEntries(Object.entries(colors).map(([k, c]) => [k, panelSx(darkTheme, c).boxShadow]));
  const uniqueShadows = new Set(Object.values(shadows));
  checks.push(['panelSx 4 accentColor berbeda -> 4 boxShadow berbeda (bukti visual 4 warna)', uniqueShadows.size === 4]);
  checks.push(['panelSx(theme, mttfs/info color) SAMA dgn panelSx(theme) default (teal/cyan lama dipertahankan)', shadows.mttfs === defaultSx.boxShadow]);

  for (const [name, pass] of checks) {
    console.log(`${pass ? 'PASS' : 'FAIL'}: ${name}`);
    ok = ok && pass;
  }
  console.log(ok ? `\nHASIL: SEMUA ${checks.length} CEK LULUS.` : '\nHASIL: ADA YANG GAGAL.');
  process.exit(ok ? 0 : 1);
}
main();
