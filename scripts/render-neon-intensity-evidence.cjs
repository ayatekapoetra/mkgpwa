// Ad hoc evidence harness (tidak dibundel) utk BRKDWN-REFRESH-001 t_2ee8d6a4.
// Compute getNeonCardVisual() nilai CSS PERSIS (background/boxShadow) pakai kode
// production asli (neonStyle.js, bukan re-implementasi manual), lalu render div
// statis dgn inline style tsb supaya bisa discreenshot & dibandingkan visual.
const fs = require('node:fs');
const path = require('node:path');
const { transform } = require('next/dist/build/swc');

async function load(relative) {
  const filename = path.resolve(__dirname, '..', relative);
  const { code } = await transform(fs.readFileSync(filename, 'utf8'), {
    filename, jsc: { parser: { syntax: 'ecmascript' }, target: 'es2022' }, module: { type: 'commonjs' }
  });
  const module = { exports: {} };
  new Function('module', 'exports', 'require', code)(module, module.exports, require);
  return module.exports;
}

function card(label, v) {
  return `<div style="position:relative;overflow:visible;border:1px solid ${v.main};background:${v.background};box-shadow:${v.boxShadow};border-radius:12px;width:420px;height:230px;margin:60px;display:inline-flex;align-items:center;justify-content:center;">
    <div style="position:absolute;left:18%;right:18%;bottom:-2px;height:5px;border-radius:50%;background-color:${v.main};filter:blur(5px);opacity:${v.glowOpacity};"></div>
    <div style="position:absolute;inset:0;border-radius:inherit;box-shadow:${v.innerRing};"></div>
    <span style="position:relative;z-index:1;color:${v.valueColor};font:700 26px sans-serif;text-shadow:${v.valueShadow};">${label}</span>
  </div>`;
}

async function main() {
  const { getNeonCardVisual } = await load('src/views/signages/production-monitoring/neonStyle.js');
  const accent = '#0288d1'; // theme.palette.info.main (MUI default)
  const weak = getNeonCardVisual(accent, true, false, 1); // production-monitoring, default identik lama
  const strong = getNeonCardVisual(accent, true, false, 2.5); // breakdown panel, intensity baru
  const dimOld = getNeonCardVisual(accent, true, true); // production-monitoring zero-value card, no 4th arg (cara lama dipanggil)
  const dimNew = getNeonCardVisual(accent, true, true, 1); // sama tapi eksplisit intensity=1 (harus identik dgn dimOld)

  const html = `<!doctype html><html><body style="background:#07111d;margin:0;padding:40px;font-family:sans-serif;">
    <div style="display:flex;gap:40px;align-items:flex-start;">
      <div>
        <h2 style="color:#fff;max-width:420px;">SEBELUM — intensity=1 (default, production-monitoring, TIDAK berubah)</h2>
        ${card('intensity=1', weak)}
      </div>
      <div>
        <h2 style="color:#fff;max-width:420px;">SESUDAH — intensity=2.5 (BreakdownSlides.js, BARU)</h2>
        ${card('intensity=2.5', strong)}
      </div>
      <div>
        <h2 style="color:#fff;max-width:420px;">production-monitoring: kartu zero-value (dim=true), panggilan LAMA tanpa arg ke-4</h2>
        ${card('dim, no 4th arg', dimOld)}
      </div>
    </div>
    <pre style="color:#9cf;white-space:pre-wrap;max-width:1000px;">weak.background = ${weak.background}\nweak.boxShadow = ${weak.boxShadow}\nweak.glowOpacity = ${weak.glowOpacity}\n\nstrong.background = ${strong.background}\nstrong.boxShadow = ${strong.boxShadow}\nstrong.glowOpacity = ${strong.glowOpacity}\n\ndim no-4th-arg === dim intensity=1 (byte identical)? ${JSON.stringify(dimOld) === JSON.stringify(dimNew)}</pre>
  </body></html>`;
  const outDir = path.resolve(__dirname, '..', 'evidence', 'brkdwn-refresh-001-intensity');
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'compare.html'), html);
  console.log('WROTE', path.join(outDir, 'compare.html'));
  console.log(JSON.stringify({ weak, strong }, null, 2));
}
main();
