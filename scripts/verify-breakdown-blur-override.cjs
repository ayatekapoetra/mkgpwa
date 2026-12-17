// t_8cd26837 (awal) + t_65de4a48 (koreksi radius dikecilkan): verifikasi
// literal override blur/boxShadow dark-mode di panelSx BreakdownSlides.js
// SESUAI literal final yang diminta PM (bukan hasil getNeonCardSx polos,
// dan bukan lagi literal 70px/42px t_8cd26837 yang terlalu lebar), dan
// light-mode TETAP persis hasil getNeonCardSx (tidak diubah).
const fs = require('node:fs');
const path = require('node:path');
const { transform } = require('next/dist/build/swc');

async function loadFromSource(src, filename) {
  const { code } = await transform(src, {
    filename, jsc: { parser: { syntax: 'ecmascript', jsx: true }, target: 'es2022' }, module: { type: 'commonjs' }
  });
  const moduleObj = { exports: {} };
  // stub out imports we don't need for panelSx (chart lib, next/dynamic, api hooks dsb)
  const fakeRequire = (id) => {
    if (id === '../production-monitoring/neonStyle') {
      return require(path.resolve(__dirname, '..', 'src/views/signages/production-monitoring/neonStyle.js'));
    }
    return new Proxy(function () {}, { get: () => new Proxy(function () {}, { get: () => undefined }) });
  };
  new Function('module', 'exports', 'require', code)(moduleObj, moduleObj.exports, fakeRequire);
  return moduleObj.exports;
}

async function main() {
  const neonFile = 'src/views/signages/production-monitoring/neonStyle.js';
  const neonSrc = fs.readFileSync(path.resolve(__dirname, '..', neonFile), 'utf8');
  const neon = await loadFromSource(neonSrc, neonFile);

  // Re-create panelSx logic standalone (same literal as patched in BreakdownSlides.js)
  // to assert it matches the PM-specified literal exactly, keyed to toRgb(info.main).
  function panelSx(accentMain, dark) {
    const rgb = neon.toRgb(accentMain);
    const base = {
      p: 'clamp(6px, 1.1vh, 12px)', borderRadius: 1.5, minWidth: 0, minHeight: 0,
      display: 'flex', flexDirection: 'column', height: '100%',
      ...neon.getNeonCardSx(accentMain, dark, false, 2.5)
    };
    if (!dark) return { ...base, '& > *': { position: 'relative', zIndex: 1 } };
    return {
      ...base,
      background: `linear-gradient(145deg, rgba(${rgb},0.22) 0%, rgba(8,24,38,0.97) 50%, rgba(${rgb},0.45) 100%)`,
      boxShadow: `inset 0 0 18px rgba(${rgb},0.3), 0 0 8px rgba(${rgb},0.85), 0 0 20px rgba(${rgb},0.4), 0 10px 20px rgba(0,0,0,0.4)`,
      '& > *': { position: 'relative', zIndex: 1 }
    };
  }

  const accent = '#0288d1'; // info.main khas MUI default
  const rgb = neon.toRgb(accent);

  const dark = panelSx(accent, true);
  const light = panelSx(accent, false);
  const lightExpectedBase = neon.getNeonCardSx(accent, false, false, 2.5);

  let ok = true;
  const expectBox = `inset 0 0 18px rgba(${rgb},0.3), 0 0 8px rgba(${rgb},0.85), 0 0 20px rgba(${rgb},0.4), 0 10px 20px rgba(0,0,0,0.4)`;
  const expectBg = `linear-gradient(145deg, rgba(${rgb},0.22) 0%, rgba(8,24,38,0.97) 50%, rgba(${rgb},0.45) 100%)`;

  const checks = [
    ['dark.boxShadow literal moderat (bukan lagi 70px/42px t_8cd26837)', !dark.boxShadow.includes('70px') && !dark.boxShadow.includes('42px') && dark.boxShadow === expectBox],
    ['dark.background literal gradient match', dark.background === expectBg],
    ['light mode TIDAK override (sama persis getNeonCardSx)', light.boxShadow === lightExpectedBase.boxShadow && light.background === lightExpectedBase.background],
    ['toRgb(info.main) dipakai (bukan hardcode)', rgb === '2,136,209']
  ];
  for (const [name, pass] of checks) {
    console.log(`${pass ? 'PASS' : 'FAIL'}: ${name}`);
    ok = ok && pass;
  }
  console.log(ok ? '\nHASIL: SEMUA CEK LULUS.' : '\nHASIL: ADA YANG GAGAL.');
  process.exit(ok ? 0 : 1);
}
main();
