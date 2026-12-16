// Ad hoc evidence harness (tidak dibundel) utk BRKDWN-REFRESH-001 t_9c83b4fe.
// Render 4 kartu Top10Column (MA/MTTFS/MTTR/MTBS) persis dgn panelSx +
// resolveAccentColor ASLI dari BreakdownSlides.js (via SWC, bukan re-implementasi
// manual) supaya screenshot HTML statis ini BUKTI visual warna 4 kartu beda,
// sama pola dgn scripts/render-neon-intensity-evidence.cjs.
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

function card(label, unit, sxResult) {
  const bg = sxResult.background || 'linear-gradient(145deg, rgba(8,24,38,1) 0%, rgba(8,24,38,1) 100%)';
  return `<div style="position:relative;overflow:visible;width:300px;height:420px;border-radius:12px;background:${bg};box-shadow:${sxResult.boxShadow};padding:16px;box-sizing:border-box;">
    <h3 style="color:#fff;font:800 18px sans-serif;margin:0 0 8px;">${label} (${unit})</h3>
    <div style="color:#cde;font:13px sans-serif;">1. Unit A &nbsp; 12.3</div>
    <div style="color:#cde;font:13px sans-serif;">2. Unit B &nbsp; 11.9</div>
    <div style="color:#cde;font:13px sans-serif;">3. Unit C &nbsp; 10.4</div>
  </div>`;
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

  // Palette persis theme dark-mode preset 'default' (config.js presetColor:'default').
  const darkTheme = {
    palette: {
      mode: 'dark',
      warning: { main: '#e58a00' },
      info: { main: '#3ec9d6' },
      success: { main: '#2ca87f' },
      secondary: { main: '#DBE0E5' }
    }
  };

  const cardsHtml = METRIC_DEFS.map((m) => {
    const accentColor = resolveAccentColor(darkTheme, m.accent);
    const sx = panelSx(darkTheme, accentColor);
    return card(m.label, m.unit, sx);
  }).join('\n');

  const html = `<!doctype html><html><body style="background:#07111d;margin:0;padding:48px;font-family:sans-serif;">
    <h2 style="color:#fff;">Slide 2&3 Top10Column — 4 kartu warna beda per metrik (t_9c83b4fe)</h2>
    <div style="display:flex;gap:24px;align-items:flex-start;flex-wrap:wrap;">
      ${cardsHtml}
    </div>
  </body></html>`;
  const outDir = path.resolve(root, 'evidence', 'brkdwn-refresh-001-accent-colors');
  fs.mkdirSync(outDir, { recursive: true });
  const outFile = path.join(outDir, 'compare.html');
  fs.writeFileSync(outFile, html);
  console.log('WROTE', outFile);
}
main();
