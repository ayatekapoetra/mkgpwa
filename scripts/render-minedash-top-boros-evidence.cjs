// Ad hoc SSR+Emotion evidence harness for MINEDASH-001 Top 3 Excavator/DT
// paling boros Fuel cards (t_f13fd0d4). Not committed to the app bundle.
const fs = require('node:fs');
const path = require('node:path');
const { transform } = require('next/dist/build/swc');
const React = require('react');
const { renderToString } = require('react-dom/server');
const createCache = require('@emotion/cache').default;
const { CacheProvider } = require('@emotion/react');
const { ThemeProvider, createTheme } = require('@mui/material/styles');
const CssBaseline = require('@mui/material/CssBaseline').default;

async function load(relative) {
  const filename = path.resolve(__dirname, '..', relative);
  const { code } = await transform(fs.readFileSync(filename, 'utf8'), { filename, jsc: { parser: { syntax: 'ecmascript', jsx: true }, target: 'es2022', transform: { react: { runtime: 'automatic' } } }, module: { type: 'commonjs' } });
  const imports = {};
  for (const match of code.matchAll(/require\("(\.[^"]+)"\)/g)) {
    imports[match[1]] = await load(path.relative(path.resolve(__dirname, '..'), path.resolve(path.dirname(filename), match[1] + '.js')));
  }
  const module = { exports: {} };
  new Function('module', 'exports', 'require', code)(module, module.exports, (name) => imports[name] || require(name));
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

async function main() {
  const { FuelSlide } = await load('src/views/signages/mining-dashboard/Slides.js');

  const emptyFuel = { mtd: {}, ratios: {}, mining_composition: [], daily: [], stock_today: { as_of: '2026-12-12' }, top_boros: { excavator: [], dt: [] } };
  const filledFuel = {
    mtd: { in_liters: 185000, out_liters: 182500, out_by_job: { mining: 120000, operation: 25000, barging: 15000, eksplorasi: 5000, rental: 10000, unclassified: 7500 } },
    ratios: { mining: 1.15, excavator: 0.62, dt: 0.41, barging: '-', barging_liters: '-' },
    mining_composition: [
      { key: 'DT', liters: 68000, pct: 32.1, liter_per_mt: 0.41 },
      { key: 'EXCAVATOR', liters: 52000, pct: 24.5, liter_per_mt: 0.62 },
      { key: 'WT', liters: 21000, pct: 9.9, liter_per_mt: 0.18 },
      { key: 'LV', liters: 14000, pct: 6.6, liter_per_mt: 0.09 },
      { key: 'DOZER', liters: 12500, pct: 5.9, liter_per_mt: 0.11 },
      { key: 'GRADER', liters: 9800, pct: 4.6, liter_per_mt: 0.08 },
      { key: 'VIBRO', liters: 7200, pct: 3.4, liter_per_mt: 0.06 },
      { key: 'TL', liters: 4100, pct: 1.9, liter_per_mt: 0.03 },
      { key: 'OTHER', liters: 3200, pct: 1.5, liter_per_mt: 0.02 }
    ],
    daily: [{ date: '2026-12-10', in_liters: 9000, out_liters: 8800, mining_liter_per_mt: 1.1 }, { date: '2026-12-11', in_liters: 9100, out_liters: 8950, mining_liter_per_mt: 1.12 }],
    stock_today: { as_of: '2026-12-12', total_liters: 42000 },
    top_boros: {
      excavator: [
        { equipment_id: 1, kode: 'EX-01', nama: 'Excavator Satu', liter_mtd: 5200.5 },
        { equipment_id: 2, kode: 'EX-02', nama: 'Excavator Dua', liter_mtd: 4100 },
        { equipment_id: 3, kode: 'EX-03', nama: 'Excavator Tiga', liter_mtd: 3000 }
      ],
      dt: [
        { equipment_id: 11, kode: 'DT-01', nama: 'Dump Truck Satu', liter_mtd: 6800 },
        { equipment_id: 12, kode: 'DT-02', nama: 'Dump Truck Dua', liter_mtd: 5500 },
        { equipment_id: 13, kode: 'DT-03', nama: 'Dump Truck Tiga', liter_mtd: 4200 }
      ]
    }
  };

  const outDir = path.resolve(__dirname, '..', 'evidence', 'minedash-001-top-boros');
  fs.mkdirSync(outDir, { recursive: true });

  // Full-shell harness mirroring index.js's outer chrome so scrollHeight===
  // innerHeight checks at 1920x1080 & 1366x768 cover the real page budget.
  function fullShell(SlideEl) {
    return React.createElement('main', { style: { height: '100vh', overflow: 'hidden', display: 'flex', flexDirection: 'column', boxSizing: 'border-box', padding: '10px 20px', fontFamily: 'Arial' } },
      React.createElement('div', { style: { maxWidth: 1920, margin: '0 auto', width: '100%', height: '100%', minHeight: 0, display: 'flex', flexDirection: 'column' } },
        React.createElement('header', { style: { flexShrink: 0, borderBottom: '1px solid #ccc', paddingBottom: 8, marginBottom: 8, display: 'flex', justifyContent: 'space-between' } },
          React.createElement('div', null, React.createElement('div', { style: { fontSize: 10, letterSpacing: 2, fontWeight: 800 } }, 'INTEGRATED CONTROL ROOM'), React.createElement('h1', { style: { fontSize: 20, fontWeight: 900, margin: 0 } }, 'MINING DASHBOARD'), React.createElement('div', { style: { fontSize: 12, color: '#666' } }, 'MTD s/d 2026-12-15 · WITA')),
          React.createElement('div', { style: { display: 'flex', gap: 8, alignItems: 'center' } },
            React.createElement('div', { style: { border: '1px solid #ccc', borderRadius: 4, padding: '6px 10px', fontSize: 13 } }, 'Area: Semua Area'),
            React.createElement('div', { style: { border: '1px solid #ccc', borderRadius: 4, padding: '6px 10px', fontSize: 13 } }, 'Penyewa: Semua Penyewa'),
            React.createElement('div', { style: { border: '1px solid #ccc', borderRadius: 4, padding: '6px 10px', fontSize: 13 } }, 'Reporting Date: 2026-12-15'),
            React.createElement('button', { style: { padding: '6px 14px' } }, 'Start'))),
        React.createElement('div', { style: { flexShrink: 0, display: 'flex', justifyContent: 'space-between', marginBottom: 6 } },
          React.createElement('div', null, React.createElement('h2', { style: { fontSize: 22, fontWeight: 900, margin: 0 } }, 'Fuel Consumption & Fuel Ratio'), React.createElement('div', { style: { fontSize: 12, color: '#666' } }, 'Area: Semua · Penyewa: Semua Penyewa · Periode 2026-12-01 — 2026-12-15')),
          React.createElement('div', { style: { fontSize: 11, color: '#666' } }, 'Refresh 60 detik · Terakhir: 2026-12-15 10:00')),
        React.createElement('div', { style: { flex: '1 1 auto', minHeight: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' } }, SlideEl),
        React.createElement('footer', { style: { flexShrink: 0, marginTop: 8, padding: 8, border: '1px solid #ccc', display: 'flex', justifyContent: 'space-between', fontSize: 12 } },
          React.createElement('span', null, 'Presentasi berhenti'),
          React.createElement('span', null, '◀ ❚❚ ▶'),
          React.createElement('span', null, '1 2 3 / 3'))));
  }

  const cases = [
    { file: 'empty-staging-state.html', data: emptyFuel },
    { file: 'filled-synthetic-test-data.html', data: filledFuel }
  ];
  for (const c of cases) {
    const { html, styleTags, bg } = renderPage(fullShell(React.createElement(FuelSlide, { data: c.data, warnings: [] })), 'light');
    const doc = `<!doctype html><html><head><meta charset="utf-8">${styleTags}<style>html,body{margin:0;background:${bg};}</style></head><body><div id="root">${html}</div></body></html>`;
    fs.writeFileSync(path.join(outDir, c.file), doc);
    console.log('wrote', path.join(outDir, c.file));
  }
}
main().catch((err) => { console.error(err); process.exit(1); });
