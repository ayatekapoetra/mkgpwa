const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const src = fs.readFileSync(path.join(__dirname, '../src/views/signages/production-monitoring/index.js'), 'utf8');

test('PRODMON D-1: padding kanan mode presentasi >= 72px (ruang Fab tema)', () => {
  const m = src.match(/PRESENTATION_FAB_SAFE_PX\s*=\s*(\d+)/);
  assert.ok(m, 'konstanta PRESENTATION_FAB_SAFE_PX ada');
  assert.ok(Number(m[1]) >= 72);
  assert.match(src, /pr:\s*isPresentation \? `\$\{PRESENTATION_FAB_SAFE_PX\}px`/);
});
