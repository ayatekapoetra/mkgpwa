// Not committed to the app bundle — ad hoc SSR+Emotion evidence harness for
// BRKDWN-REFRESH-001 (t_c076fbd5) manual visual verification of Top10Column
// (font besar/no nomor/spacing lega/conditional formatting), same approach as
// scripts/render-minedash-evidence.cjs. 10 mock rows per metrik supaya AC-11
// overflow check (scrollHeight===innerHeight) dites dgn kondisi TERPADAT.
const fs = require('node:fs');
const path = require('node:path');
const { transform } = require('next/dist/build/swc');
const React = require('react');
const { renderToString } = require('react-dom/server');
const createCache = require('@emotion/cache').default;
const { CacheProvider } = require('@emotion/react');
const { ThemeProvider, createTheme } = require('@mui/material/styles');
const CssBaseline = require('@mui/material/CssBaseline').default;

// Stub non-relative app aliases (webpack 'api/...' path alias, next/dynamic —
// Top10Column tidak pakai chart, jadi dynamic() cukup dikembalikan no-op).
const EXTRA_STUBS = {
  'api/breakdown-panel': { breakdownPanelErrorMessage: () => 'stub', useBreakdownDailyRootCause: () => ({}), useBreakdownDtReadiness: () => ({}) },
  'next/dynamic': { __esModule: true, default: () => () => null }
};

async function load(relative) {
  const filename = path.resolve(__dirname, '..', relative);
  const { code } = await transform(fs.readFileSync(filename, 'utf8'), { filename, jsc: { parser: { syntax: 'ecmascript', jsx: true }, target: 'es2022', transform: { react: { runtime: 'automatic' } } }, module: { type: 'commonjs' } });
  const imports = {};
  for (const match of code.matchAll(/require\("(\.[^"]+)"\)/g)) {
    imports[match[1]] = await load(path.relative(path.resolve(__dirname, '..'), path.resolve(path.dirname(filename), match[1] + '.js')));
  }
  const module = { exports: {} };
  new Function('module', 'exports', 'require', code)(module, module.exports, (name) => imports[name] || EXTRA_STUBS[name] || require(name));
  return module.exports;
}

function renderPage(element, mode) {
  const cache = createCache({ key: 'css' });
  const theme = createTheme({ palette: { mode } });
  const html = renderToString(React.createElement(CacheProvider, { value: cache }, React.createElement(ThemeProvider, { theme }, React.createElement(CssBaseline), element)));
  const css = Object.keys(cache.inserted).map((key) => (typeof cache.inserted[key] === 'string' ? cache.inserted[key] : '')).join('\n');
  const styleTags = `<style data-emotion="css">${css.replace(/label:[^;]+;/g, '')}</style>`;
  return { html, styleTags, bg: mode === 'dark' ? '#07111d' : '#fff' };
}

function tenItems(key, values) {
  return values.map((v, i) => ({ equipment_id: i + 1, kode: `${key.toUpperCase()}-UNIT-${String(i + 1).padStart(2, '0')}`, nama: `Unit ${i + 1}`, value: v }));
}

async function main() {
  const { Top10MetricsSlide } = await load('src/views/signages/breakdown/BreakdownSlides.js');

  // HE: campuran merah/kuning/hijau utk MA/MTTFS/MTTR/MTBS (semua threshold aktif).
  const rowsHe = {
    range: { start: '2026-12-01', end: '2026-12-16' },
    ma: tenItems('ma', [65, 72, 78, 83, 86, 88, 91, 93, 95, 98]),
    mttfs: tenItems('mttfs', [90, 110, 140, 160, 180, 195, 205, 220, 250, 300]),
    mttr: tenItems('mttr', [12, 10, 9, 8.5, 7, 6, 5.5, 5, 3, 1]),
    mtbs: tenItems('mtbs', [50, 60, 70, 80, 90, 95, 105, 120, 150, 200])
  };
  // DT: sama nilainya, tapi MTTFS/MTBS HARUS netral (tanpa warna threshold).
  const rowsDt = {
    range: { start: '2026-12-01', end: '2026-12-16' },
    ma: tenItems('ma', [65, 72, 78, 83, 86, 88, 91, 93, 95, 98]),
    mttfs: tenItems('mttfs', [90, 110, 140, 160, 180, 195, 205, 220, 250, 300]),
    mttr: tenItems('mttr', [12, 10, 9, 8.5, 7, 6, 5.5, 5, 3, 1]),
    mtbs: tenItems('mtbs', [50, 60, 70, 80, 90, 95, 105, 120, 150, 200])
  };

  const outDir = path.resolve(__dirname, '..', 'evidence', 'brkdwn-refresh-001-top10-formatting');
  fs.mkdirSync(outDir, { recursive: true });

  function fullShell(SlideEl, title, viewportH) {
    return React.createElement('main', { style: { height: `${viewportH}px`, width: '100%', overflow: 'hidden', display: 'flex', flexDirection: 'column', boxSizing: 'border-box', padding: '10px 20px', fontFamily: 'Arial', background: '#07111d', color: '#e8f4fb' } },
      React.createElement('div', { style: { flexShrink: 0, marginBottom: 6 } },
        React.createElement('h2', { style: { fontSize: 20, fontWeight: 900, margin: 0 } }, title),
        React.createElement('div', { style: { fontSize: 12, color: '#9fb3c8' } }, 'Area: Semua · Penyewa: Semua Penyewa')),
      React.createElement('div', { style: { flex: '1 1 auto', minHeight: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' } }, SlideEl),
      React.createElement('footer', { style: { flexShrink: 0, marginTop: 8, padding: 8, border: '1px solid #233', display: 'flex', justifyContent: 'space-between', fontSize: 12 } },
        React.createElement('span', null, 'Presentasi berhenti'),
        React.createElement('span', null, '◀ ❚❚ ▶'),
        React.createElement('span', null, '2 / 7')));
  }

  const query = (rows) => ({ data: { rows }, error: null, isLoading: false });
  const cases = [];
  for (const vp of [{ w: 1920, h: 1080 }, { w: 1366, h: 768 }]) {
    cases.push({ file: `he-${vp.w}x${vp.h}.html`, el: React.createElement(Top10MetricsSlide, { query: query(rowsHe), category: 'HE' }), title: 'Top 10 HE Terendah per Kategori Metrik', vp });
    cases.push({ file: `dt-${vp.w}x${vp.h}.html`, el: React.createElement(Top10MetricsSlide, { query: query(rowsDt), category: 'DT' }), title: 'Top 10 DT Terendah per Kategori Metrik', vp });
  }
  for (const c of cases) {
    const { html, styleTags, bg } = renderPage(fullShell(c.el, c.title, c.vp.h), 'dark');
    const doc = `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:${bg};width:${c.vp.w}px;}</style>${styleTags}</head><body><div id="root">${html}</div></body></html>`;
    fs.writeFileSync(path.join(outDir, c.file), doc);
    console.log('wrote', path.join(outDir, c.file));
  }
}
main().catch((err) => { console.error(err); process.exit(1); });
