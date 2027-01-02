// Dokumentasi mkgapp: daftar dokumen (registry) harus sama dengan isi halamannya, pencarian, dan menu tab baru.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { transform } = require('next/dist/build/swc');

const root = path.resolve(__dirname, '..');
const views = 'src/views/dokumentasi';
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

async function load(file, deps = {}) {
  const { code } = await transform(read(file), {
    filename: file, jsc: { parser: { syntax: 'ecmascript', jsx: true }, transform: { react: { runtime: 'automatic' } }, target: 'es2022' }, module: { type: 'commonjs' }
  });
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', code)(mod, mod.exports, (name) => deps[name] || require(name));
  return mod.exports;
}

const stub = new Proxy({}, { get: (_, key) => (key === '__esModule' ? true : () => null) });
const loadRegistry = () => load(`${views}/registry.js`, { 'iconsax-react': stub });
const loadErrorFaq = (slug) => load(`${views}/${slug}/sec-error-faq.js`, { '../components': stub });
const attr = (tag, name) => new RegExp(`\\b${name}=(?:"([^"]*)"|\\{([^}]*)\\})`).exec(tag)?.slice(1).find(Boolean);

/** Judul dan id bagian sebagaimana tertulis di halaman, berurutan seperti dirender index.js. */
function sectionsInSource(slug) {
  const files = [...read(`${views}/${slug}/index.js`).matchAll(/from "\.\/(sec-[a-z-]+)"/g)].map((m) => m[1]);
  const sections = [];
  for (const file of files) {
    for (const m of read(`${views}/${slug}/${file}.js`).matchAll(/<DocSection\b([^>]*)>|<SubTitle id="([^"]+)">([^<]*)<\/SubTitle>|<CaseCard\b([^>]*)>/g)) {
      if (m[1]) sections.push({ number: Number(attr(m[1], 'number')), id: attr(m[1], 'id'), title: attr(m[1], 'title'), items: [] });
      else if (m[2]) sections.at(-1).items.push({ id: m[2], title: m[3] });
      else sections.at(-1).items.push({ id: attr(m[4], 'id'), title: `Kasus ${attr(m[4], 'number')}: ${attr(m[4], 'title')}` });
    }
  }
  return sections;
}

test('daftar isi di registry sama persis dengan judul di halaman', async () => {
  const { DOCS } = await loadRegistry();
  const folders = fs.readdirSync(path.join(root, views), { withFileTypes: true }).filter((d) => d.isDirectory() && d.name !== 'beranda').map((d) => d.name);
  assert.deepEqual(DOCS.map((d) => d.slug).sort(), folders.sort());
  for (const doc of DOCS) {
    const source = sectionsInSource(doc.slug);
    assert.deepEqual(source.map((s) => s.number), source.map((_, i) => i + 1), `${doc.slug}: nomor bagian berurutan`);
    assert.deepEqual(doc.sections, source.map(({ id, title, items }) => ({ id, title, items })), doc.slug);
    assert.match(read(`src/app/(dokumentasi)/dokumentasi/${doc.slug}/page.js`), new RegExp(`views/dokumentasi/${doc.slug}'[\\s\\S]*title: '${doc.title}'`));
  }
});

test('tautan "Buka fitur" menuju halaman yang ada', async () => {
  const { DOCS } = await loadRegistry();
  const routes = fs.readdirSync(path.join(root, 'src/app/(dashboard)'), { recursive: true })
    .filter((f) => f.endsWith('page.js')).map((f) => `/${path.dirname(f).split(path.sep).filter((p) => !p.startsWith('(')).join('/')}`);
  for (const link of DOCS.flatMap((d) => d.links)) assert.ok(routes.includes(link.href), link.href);
});

test('pencarian: judul, pesan error dari layar, tanya jawab, dan kata yang tidak ada', async () => {
  const { DOCS } = await loadRegistry();
  const { buildIndex, searchDocs } = await load(`${views}/search.js`);
  const extras = {};
  for (const { slug } of DOCS) {
    const m = await loadErrorFaq(slug);
    assert.ok(m.ERRORS.length && m.FAQ.length, slug);
    extras[slug] = { errors: m.ERRORS, faq: m.FAQ };
  }
  const index = buildIndex(DOCS, extras);
  const top = (q) => searchDocs(index, q)[0];

  assert.deepEqual([top('petty cash').slug, top('petty cash').id], ['petty-cash-expenses', '']);
  // Pesan yang disalin dari layar memuat nomor dokumen yang tidak ada di dokumentasi.
  const pasted = top('Faktur PO ini sudah punya Invoice Masukan aktif (IVX1-2612-0001)');
  assert.deepEqual([pasted.slug, pasted.kind, pasted.id], ['invoice-masukan', 'Pesan error', 'error-2']);
  assert.equal(extras['invoice-masukan'].errors[1].pesan, pasted.title);
  const saldo = top('Total pengeluaran Rp 1.500.000 melebihi saldo kas kecil Rp 643.546; kurang Rp 856.454');
  assert.deepEqual([saldo.slug, saldo.id], ['petty-cash-expenses', 'error-1']);
  assert.equal(top('tombol ajukan abu-abu').kind, 'Tanya jawab');
  assert.deepEqual(searchDocs(index, 'zzz'), []);
  assert.deepEqual(searchDocs(index, ' '), []);
  assert.ok(searchDocs(index, 'invoice').length <= 12);
});

test('menu Dokumentasi: satu item, dibuka di tab baru, di luar layout dashboard', async () => {
  const { MenuFromAPI } = await load('src/menu-items/dashboard.js', {
    'react-intl': stub, 'iconsax-react': stub, 'utils/getMenuIcon': { getMenuIcon: () => null }
  });
  const menu = MenuFromAPI({ menu: { id: 'dashboard', title: 'dashboard', children: [] }, menuLoading: false, messages: {} });
  const docs = menu.children.at(-1);
  assert.deepEqual([docs.type, docs.url, docs.target], ['item', '/dokumentasi', true]);
  assert.match(read('src/layout/DashboardLayout/Drawer/DrawerContent/Navigation/NavItem.js'), /if \(item\.target\) \{\s*itemTarget = '_blank';/);
  assert.ok(!fs.existsSync(path.join(root, 'src/app/(dashboard)/dokumentasi')));
});
