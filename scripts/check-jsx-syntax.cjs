const { transformSync } = require('next/dist/build/swc');
const fs = require('fs');
for (const f of ['src/views/signages/breakdown/BreakdownSlides.js', 'src/views/signages/breakdown/index.js']) {
  const src = fs.readFileSync(f, 'utf8');
  try {
    transformSync(src, { filename: f, jsc: { parser: { syntax: 'ecmascript', jsx: true }, target: 'es2022' }, module: { type: 'commonjs' } });
    console.log('OK parse:', f);
  } catch (e) {
    console.log('FAIL parse:', f, e.message);
  }
}
