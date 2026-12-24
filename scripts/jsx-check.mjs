// Syntax-check JSX/JS files with Next's bundled SWC (no build output). Usage: node scripts/jsx-check.mjs <files...>
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const swc = require('next/dist/build/swc/index.js');
await swc.loadBindings();
const { transform } = swc;
let failed = 0;
for (const file of process.argv.slice(2)) {
  try {
    await transform(readFileSync(file, 'utf8'), { filename: file, jsc: { parser: { syntax: 'ecmascript', jsx: true }, transform: { react: { runtime: 'automatic' } } } });
  } catch (e) { failed++; console.error('✖', file, '\n', String(e.message || e).slice(0, 800)); }
}
console.log(failed ? `${failed} file(s) failed` : 'syntax ok');
process.exit(failed ? 1 : 0);
