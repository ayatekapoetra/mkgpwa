const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { transform } = require('next/dist/build/swc');
async function load(file, imports = {}) {
  const { code } = await transform(fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8'), { filename: file, jsc: { parser: { syntax: 'ecmascript', jsx: true }, target: 'es2022' }, module: { type: 'commonjs' } });
  const module = { exports: {} };
  new Function('module', 'exports', 'require', code)(module, module.exports, (name) => imports[name] || require(name));
  return module.exports;
}
test('authenticated hook sends only locked filters, polls60 and does not retain cross-filter data', async () => {
  let args;
  const model = await load('src/views/signages/mining-dashboard/miningDashboardTransform.js');
  const api = await load('src/api/mining-dashboard.js', { swr: (...values) => { args = values; return { data: undefined }; }, 'utils/axios': { fetcher: () => {} }, 'views/signages/mining-dashboard/miningDashboardTransform': model });
  api.useMiningDashboard({ area: 'MORUT', penyewa: '7', date: '2026-12-01' });
  assert.equal(args[0][0], '/api/panel/mining-dashboard/summary?area=MORUT&penyewa=7&date=2026-12-01');
  assert.equal(args[0][1].skipOfflineQueue, true);
  assert.equal(args[0][1].skipAuthRedirect, undefined);
  assert.equal(args[2].refreshInterval, 60000);
  assert.equal(args[2].keepPreviousData, false);
  assert.equal(args[2].shouldRetryOnError, false);
  api.useMiningDashboard({ date: '' }); assert.equal(args[0], null);
});
test('unchanged middleware redirects unauthenticated mining panel and admits internal session', async () => {
  let token = null;
  const middleware = await load('middleware.js', { 'next/server': { NextResponse: { next: () => ({ headers: new Map(), allowed: true }), redirect: (url) => ({ redirect: url.pathname }) } }, 'next-auth/jwt': { getToken: async () => token } });
  const request = { nextUrl: { pathname: '/panel/mining-dashboard' }, url: 'https://mkg.stagging.kenzieputra.my.id/panel/mining-dashboard' };
  assert.equal((await middleware.middleware(request)).redirect, '/login');
  token = { usertype: 'internal' };
  assert.equal((await middleware.middleware(request)).allowed, true);
});
test('BE ac5f2d9 final serializer fixture passes decoder with nested raw unavailable values and scope warnings', async () => {
  const fixture = JSON.parse(fs.readFileSync(path.resolve(__dirname, 'fixtures/mining-dashboard/MINEDASH-001-final-serialized-synthesized.json'), 'utf8'));
  const model = await load('src/views/signages/mining-dashboard/miningDashboardTransform.js');
  const api = await load('src/api/mining-dashboard.js', { swr: () => {}, 'utils/axios': { fetcher: async () => fixture }, 'views/signages/mining-dashboard/miningDashboardTransform': model });
  const result = await api.miningDashboardFetcher(['url', {}]);
  assert.equal(result.production.cards.ore.actual_mt, '-');
  assert.equal(result.production.daily[0].ore.plan_mt, '-');
  assert.equal(result.fuel.mining_composition.length, 9);
  assert.equal(result.fuel.daily[0].mining_liter_per_mt, '-');
  assert.equal(result.filters.fuel_scope.fuel_penyewa_applied, false);
  assert.equal(result.fuel.stock_today.as_of, '2026-12-12');
  assert.equal(model.scopeWarnings(result, { area: 'MORUT', penyewa: '1' }).length, 2);
});
test('filter options expose failures instead of silently looking empty', async () => {
  const failure = new Error('offline');
  const api = await load('src/api/mining-dashboard.js', { swr: () => ({ error: failure, isLoading: false }), 'utils/axios': { fetcher: () => {} }, 'views/signages/mining-dashboard/miningDashboardTransform': {} });
  const result = api.useMiningDashboardFilterOptions();
  assert.equal(result.error, failure); assert.deepEqual(result.areas, []); assert.deepEqual(result.penyewa, []);
});
test('fetch errors 401/403/500 and diagnostic failures propagate, never successful empty summaries', async () => {
  const model = await load('src/views/signages/mining-dashboard/miningDashboardTransform.js');
  for (const error of [{ diagnostic: { code: 'FORBIDDEN', message: 'Forbidden' } }, new Error('timeout'), { message: 'Unauthorized' }, { diagnostic: { code: 'SUMMARY_FAILED', message: 'Gagal mengambil mining dashboard' } }]) {
    const api = await load('src/api/mining-dashboard.js', { swr: () => {}, 'utils/axios': { fetcher: async () => { throw error; } }, 'views/signages/mining-dashboard/miningDashboardTransform': model });
    await assert.rejects(api.miningDashboardFetcher(['url', {}]), (caught) => caught === error);
    assert.ok(api.miningDashboardErrorMessage(error));
  }
  const api = await load('src/api/mining-dashboard.js', { swr: () => {}, 'utils/axios': { fetcher: async () => ({ diagnostic: { error: true, message: 'Forbidden' }, rows: null }) }, 'views/signages/mining-dashboard/miningDashboardTransform': model });
  await assert.rejects(api.miningDashboardFetcher(['url', {}]), /Forbidden/);
});
