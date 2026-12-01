// Render a story's cast as one PNG, to show the owner before rendering the video.
// Usage: node tools/cast_sheet.mjs episodes/<id> [out.png] [expr,expr,...]
// Default expressions: neutral for everyone, plus happy/smitten/laugh for the first cast member.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { resolve, join } from 'node:path';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';

const require = createRequire(import.meta.url);
const [epDir, outArg, exprArg] = process.argv.slice(2);
if (!epDir) { console.error('usage: node tools/cast_sheet.mjs episodes/<id> [out.png] [expr,...]'); process.exit(1); }
require(resolve('engine/rig.js'));
const R = globalThis.Rig;
const ep = (await import(pathToFileURL(resolve(epDir, 'episode.mjs')).href)).default;
const out = resolve(outArg || join(epDir, 'out', 'cast.png'));
const keys = Object.keys(ep.cast).filter((k) => !ep.cast[k].as);           // skip outfit variants
const lead = keys.find((k) => ep.cast[k].kit.pretty) || keys[0];
const extra = exprArg ? exprArg.split(',') : ['happy', 'smitten', 'laugh'];
const cells = [[ep.cast[lead].name, lead, 'neutral'], ...extra.map((e) => [`${ep.cast[lead].name} · ${e}`, lead, e]),
  ...keys.filter((k) => k !== lead).map((k) => [ep.cast[k].name, k, 'neutral'])];
let h = '<html><body style="margin:0;background:#FDE7EC;display:flex;flex-wrap:wrap;width:1600px">';
for (const [t, k, e] of cells) h += `<div style="width:400px;text-align:center;font:800 24px Nunito,sans-serif;color:#2A2433">${R.svg(ep.cast[k].kit, R.face(e))}<div>${t}</div></div>`;
const dir = mkdtempSync(join(tmpdir(), 'cast-'));
writeFileSync(join(dir, 'sheet.html'), h + '</body></html>');
const { chromium } = require('playwright');
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1600, height: 600 } });
await p.goto('file://' + join(dir, 'sheet.html'));
await p.screenshot({ path: out, fullPage: true });
await b.close();
console.log(out);
