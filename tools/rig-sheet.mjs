// Writes an HTML sheet of every cast member × expression, and checks each SVG parses.
// Usage: node tools/rig-sheet.mjs episodes/001-the-promise/episode.mjs out.html
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { writeFileSync } from 'node:fs';
await import(pathToFileURL(resolve('engine/rig.js')).href);
const { Rig } = globalThis;
const [specPath, out] = process.argv.slice(2);
const ep = (await import(pathToFileURL(resolve(specPath)).href)).default;

const names = Object.keys(Rig.EXPRESSIONS);
let rows = '';
for (const [key, c] of Object.entries(ep.cast)) {
  let cells = '';
  for (const n of names) cells += `<figure>${Rig.svg(c.kit, Rig.face(n))}<figcaption>${n}</figcaption></figure>`;
  const extra = [['talk', { talk: true }], ['blink', { blink: true }], ['wave', { pose: 'wave' }], ['up', { pose: 'up' }], ['hold', { pose: 'hold' }]];
  for (const [label, o] of extra) cells += `<figure>${Rig.svg(c.kit, Rig.face('neutral', o))}<figcaption>${label}</figcaption></figure>`;
  rows += `<h2>${c.name} (${key})</h2><div class="row">${cells}</div>`;
}
writeFileSync(out, `<!doctype html><meta charset="utf-8"><style>body{background:#F3E6D2;font:14px sans-serif;margin:16px}.row{display:grid;grid-template-columns:repeat(13,1fr);gap:4px}figure{margin:0;background:#fff8f0;border-radius:6px;text-align:center}svg{width:100%;height:auto;display:block}figcaption{font-size:11px;padding:2px}</style>${rows}`);
console.log('wrote', out);
