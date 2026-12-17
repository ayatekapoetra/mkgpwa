// Evidence tambahan: pastikan default intensity=1 di neonStyle.js BARU
// menghasilkan output BYTE-IDENTICAL dgn versi LAMA (git HEAD, sebelum patch
// BRKDWN-REFRESH-001 t_2ee8d6a4) — no regression di production-monitoring.
const fs = require('node:fs');
const path = require('node:path');
const { execSync } = require('node:child_process');
const { transform } = require('next/dist/build/swc');

async function loadFromSource(src, filename) {
  const { code } = await transform(src, {
    filename, jsc: { parser: { syntax: 'ecmascript' }, target: 'es2022' }, module: { type: 'commonjs' }
  });
  const module = { exports: {} };
  new Function('module', 'exports', 'require', code)(module, module.exports, require);
  return module.exports;
}

async function main() {
  const file = 'src/views/signages/production-monitoring/neonStyle.js';
  const oldSrc = execSync(`git show HEAD:${file}`, { cwd: path.resolve(__dirname, '..'), encoding: 'utf8' });
  const newSrc = fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8');
  const oldMod = await loadFromSource(oldSrc, file);
  const newMod = await loadFromSource(newSrc, file);

  const cases = [
    ['#ed6c02', true, false],
    ['#ed6c02', false, false],
    ['#0288d1', true, true],
    ['#2e7d32', true, false]
  ];
  let allMatch = true;
  for (const [accent, dark, dim] of cases) {
    const oldV = JSON.stringify(oldMod.getNeonCardVisual(accent, dark, dim));
    const newV = JSON.stringify(newMod.getNeonCardVisual(accent, dark, dim)); // tanpa arg ke-4 = default intensity=1
    const match = oldV === newV;
    allMatch = allMatch && match;
    console.log(`accent=${accent} dark=${dark} dim=${dim}: ${match ? 'IDENTIK' : 'BEDA!'}`);
    if (!match) { console.log('  OLD:', oldV); console.log('  NEW:', newV); }

    const oldSx = JSON.stringify(oldMod.getNeonCardSx(accent, dark, dim));
    const newSx = JSON.stringify(newMod.getNeonCardSx(accent, dark, dim));
    const matchSx = oldSx === newSx;
    allMatch = allMatch && matchSx;
    console.log(`  getNeonCardSx: ${matchSx ? 'IDENTIK' : 'BEDA!'}`);
  }
  console.log(allMatch ? '\nHASIL: SEMUA KASUS IDENTIK — TIDAK ADA REGRESI di production-monitoring.' : '\nHASIL: ADA PERBEDAAN — REGRESI!');
  process.exit(allMatch ? 0 : 1);
}
main();
