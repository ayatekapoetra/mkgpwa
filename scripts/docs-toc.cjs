/**
 * Membuat daftar isi (toc.js) tiap panduan dari judul yang tertulis di halamannya.
 * Jalankan setelah mengubah judul bagian: node scripts/docs-toc.cjs [slug ...]
 * Kecocokannya dijaga test/dokumentasi.test.cjs.
 */
const fs = require('node:fs');
const path = require('node:path');

const VIEWS = path.resolve(__dirname, '../src/views/dokumentasi');
const read = (...parts) => fs.readFileSync(path.join(VIEWS, ...parts), 'utf8');
const slugs = () => fs.readdirSync(VIEWS, { withFileTypes: true }).filter((d) => d.isDirectory() && d.name !== 'beranda').map((d) => d.name).sort();
const attr = (tag, name) => new RegExp(`\\b${name}=(?:"([^"]*)"|\\{([^}]*)\\})`).exec(tag)?.slice(1).find(Boolean);

/** Judul dan id bagian sebagaimana tertulis di halaman, berurutan seperti dirender index.js. */
function sectionsInSource(slug) {
  const files = [...read(slug, 'index.js').matchAll(/from "\.\/(sec-[a-z-]+)"/g)].map((m) => m[1]);
  const sections = [];
  for (const file of files) {
    for (const m of read(slug, `${file}.js`).matchAll(/<DocSection\b([^>]*)>|<SubTitle id="([^"]+)">([^<]*)<\/SubTitle>|<CaseCard\b([^>]*)>/g)) {
      if (m[1]) sections.push({ number: Number(attr(m[1], 'number')), id: attr(m[1], 'id'), title: attr(m[1], 'title'), items: [] });
      else if (m[2]) sections.at(-1).items.push({ id: m[2], title: m[3] });
      else sections.at(-1).items.push({ id: attr(m[4], 'id'), title: `Kasus ${attr(m[4], 'number')}: ${attr(m[4], 'title')}` });
    }
  }
  return sections;
}

function tocSource(slug) {
  const line = (s) => `  { id: ${JSON.stringify(s.id)}, title: ${JSON.stringify(s.title)}, items: [${s.items.map((i) => `\n    { id: ${JSON.stringify(i.id)}, title: ${JSON.stringify(i.title)} },`).join('')}${s.items.length ? '\n  ' : ''}] },`;
  return `// Dibuat scripts/docs-toc.cjs dari judul di halaman ini; jangan diubah langsung.\nconst toc = [\n${sectionsInSource(slug).map(line).join('\n')}\n];\n\nexport default toc;\n`;
}

module.exports = { VIEWS, slugs, sectionsInSource, tocSource };

if (require.main === module) {
  for (const slug of process.argv.length > 2 ? process.argv.slice(2) : slugs()) {
    fs.writeFileSync(path.join(VIEWS, slug, 'toc.js'), tocSource(slug));
    console.log(`${slug}/toc.js`);
  }
}
