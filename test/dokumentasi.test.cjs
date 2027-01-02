// Dokumentasi mkgapp: daftar dokumen (registry) harus sama dengan isi halamannya, pencarian, dan menu tab baru.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { transform, transformSync } = require('next/dist/build/swc');

const { sectionsInSource, tocSource } = require('../scripts/docs-toc.cjs');

const root = path.resolve(__dirname, '..');
const views = 'src/views/dokumentasi';
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const swc = (file) => ({
  filename: file, jsc: { parser: { syntax: 'ecmascript', jsx: true }, transform: { react: { runtime: 'automatic' } }, target: 'es2022' }, module: { type: 'commonjs' }
});

const stub = new Proxy({}, { get: (_, key) => (key === '__esModule' ? true : () => null) });
function run(file, code, deps) {
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', code)(mod, mod.exports, (name) => {
    if (deps[name]) return deps[name];
    if (!name.startsWith('.')) return require(name);
    const next = `${path.join(path.dirname(file), name)}.js`;
    return run(next, transformSync(read(next), swc(next)).code, deps);
  });
  return mod.exports;
}
const load = async (file, deps = {}) => run(file, (await transform(read(file), swc(file))).code, deps);

const loadRegistry = () => load(`${views}/registry.js`, { 'iconsax-react': stub });
const loadErrorFaq = (slug) => load(`${views}/${slug}/sec-error-faq.js`, { '../components': stub });
const loadData = (slug) => (fs.existsSync(path.join(root, views, slug, 'data.js')) ? load(`${views}/${slug}/data.js`) : { DIAGRAMS: {}, FORMS: {} });

/** Semua sumber satu panduan kecuali daftar isinya. */
const pageSource = (slug) => fs.readdirSync(path.join(root, views, slug)).filter((f) => f !== 'toc.js').map((f) => read(`${views}/${slug}/${f}`)).join('\n');

test('daftar isi di registry sama persis dengan judul di halaman', async () => {
  const { DOCS } = await loadRegistry();
  const folders = fs.readdirSync(path.join(root, views), { withFileTypes: true }).filter((d) => d.isDirectory() && d.name !== 'beranda').map((d) => d.name);
  assert.deepEqual(DOCS.map((d) => d.slug).sort(), folders.sort());
  for (const doc of DOCS) {
    const source = sectionsInSource(doc.slug);
    assert.ok(source.length, `${doc.slug}: belum ada isi`);
    assert.equal(read(`${views}/${doc.slug}/toc.js`), tocSource(doc.slug), `${doc.slug}: jalankan node scripts/docs-toc.cjs ${doc.slug}`);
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
    extras[slug] = { errors: m.ERRORS, faq: m.FAQ, forms: (await loadData(slug)).FORMS };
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

test('diagram mengikuti aturan tata letak dan dipakai di halamannya', async () => {
  const { DOCS } = await loadRegistry();
  const { checkDiagram } = await load(`${views}/diagram-layout.js`);
  const icons = new Set([.../DIAGRAM_ICONS = \{([\s\S]*?)\n\};/.exec(read(`${views}/Diagram.js`))[1].matchAll(/(\w+):/g)].map((m) => m[1]));
  for (const { slug } of DOCS) {
    const page = pageSource(slug);
    for (const [id, d] of Object.entries((await loadData(slug)).DIAGRAMS)) {
      assert.deepEqual(checkDiagram(d), [], `${slug}: diagram ${id}`);
      for (const n of d.nodes) assert.ok(!n.icon || icons.has(n.icon), `${slug}: ikon ${n.icon}`);
      assert.match(page, new RegExp(`DIAGRAMS\\.${id}\\b`), `${slug}: diagram ${id} belum dipasang`);
    }
  }
});

test('panduan isian form lengkap dan dipakai di halamannya', async () => {
  const { DOCS } = await loadRegistry();
  const types = ['text', 'number', 'date', 'time', 'select', 'toggle', 'textarea', 'upload', 'check', 'scan', 'readonly'];
  for (const { slug } of DOCS) {
    const page = pageSource(slug);
    for (const [id, form] of Object.entries((await loadData(slug)).FORMS)) {
      assert.match(page, new RegExp(`id="${id}"[^>]*FORMS\\.${id}\\b`), `${slug}: form ${id} belum dipasang`);
      for (const f of form.groups.flatMap((g) => g.fields)) {
        const at = `${slug}/${id}: ${f.label}`;
        assert.ok(f.label && f.how?.length > 20, `${at}: penjelasan kurang`);
        assert.ok(types.includes(f.type), `${at}: type ${f.type}`);
        assert.ok(['wajib', 'opsional', 'otomatis', 'bersyarat'].includes(f.need), `${at}: need ${f.need}`);
        assert.ok(f.need !== 'bersyarat' || f.when, `${at}: isi when`);
        assert.ok(f.type !== 'toggle' || f.options?.includes(f.sample), `${at}: sample harus salah satu options`);
      }
    }
  }
});

test('tautan antar panduan menuju bagian yang ada', async () => {
  const { DOCS } = await loadRegistry();
  const { formItems } = await load(`${views}/search.js`);
  const ids = new Map();
  for (const doc of DOCS) {
    const { ERRORS, FAQ } = await loadErrorFaq(doc.slug);
    const { FORMS } = await loadData(doc.slug);
    const list = [
      ...doc.sections.flatMap((s) => [s.id, ...s.items.map((i) => i.id)]), ...ERRORS.map((_, i) => `error-${i + 1}`), ...FAQ.map((_, i) => `faq-${i + 1}`),
      ...Object.entries(FORMS).flatMap(([id, form]) => formItems(id, form).flatMap((g) => g.fields.map((f) => f.id)))
    ];
    assert.equal(new Set(list).size, list.length, `${doc.slug}: id ganda`);
    ids.set(doc.slug, new Set(['', ...list]));
  }
  for (const { slug } of DOCS) {
    for (const m of pageSource(slug).matchAll(/\(doc:([a-z0-9-]*)#?([a-z0-9-]*)\)|"\/dokumentasi\/([a-z0-9-]+)#?([a-z0-9-]*)"|href="#([a-z0-9-]+)"/g)) {
      const target = m[1] || m[3] || slug;
      assert.ok(ids.get(target)?.has(m[2] || m[4] || m[5] || ''), `${slug}: tautan ${m[0]}`);
    }
  }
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
