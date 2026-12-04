const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const dir = path.join(__dirname, '..', 'src', 'views', 'fuel-management', 'master');
const tab = fs.readFileSync(path.join(dir, 'master-tab.js'), 'utf8');
const index = fs.readFileSync(path.join(dir, 'index.js'), 'utf8');

test('kolom aksi menempel kanan dan berupa ikon beraksesibilitas', () => {
  assert.match(tab, /position: 'sticky'/);
  assert.match(tab, /aria-label=\{`Edit /);
  assert.match(tab, /Nonaktifkan' : 'Aktifkan'\} \$\{NAME_OF/);
  assert.doesNotMatch(tab, />\s*Edit\s*<\/Button>/);
});

test('kolom panjang dibatasi ellipsis dengan tooltip nilai penuh', () => {
  assert.match(tab, /textOverflow: 'ellipsis'/);
  assert.match(tab, /<Tooltip title=\{String\(text\)\}/);
});

test('panel kalibrasi tangki bersebelahan hanya di xl; kontainer menyisakan ruang FAB', () => {
  assert.match(tab, /xl=\{7\}/);
  assert.doesNotMatch(tab, /lg=\{7\}/);
  assert.match(index, /FAB_SAFE_PX = 80/);
  assert.match(index, /pr: \{ xs: 2, md: `\$\{FAB_SAFE_PX\}px` \}/);
});
