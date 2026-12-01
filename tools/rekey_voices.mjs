// After adding, removing or reordering beats in a recorded story, re-match the existing voice clips to the
// new beat ids (scene-index) by their text, so make-episode.sh only records the lines that are new or changed.
// Usage: node tools/rekey_voices.mjs episodes/<id>
import { pathToFileURL } from 'node:url';
import { resolve, join } from 'node:path';
import { readFileSync, writeFileSync } from 'node:fs';

const epDir = resolve(process.argv[2] || '');
const ep = (await import(pathToFileURL(join(epDir, 'episode.mjs')).href)).default;
const mp = join(epDir, 'build/vo/manifest.json');
const old = JSON.parse(readFileSync(mp, 'utf8'));
const out = {}, toRecord = [];
for (const [part, scenes] of Object.entries(ep).filter(([k, v]) => (k === 'story' || /^part\d+$/.test(k)) && Array.isArray(v))) {
  for (const sc of scenes) sc.beats.forEach((b, i) => {
    if (!b.say) return;
    const id = `${sc.id}-${i}`;
    const k = Object.keys(old).find((k) => k.startsWith(sc.id + '-') && /^\d+$/.test(k.slice(sc.id.length + 1)) && old[k].text === b.text && old[k].speaker === b.say);
    if (k) out[id] = old[k]; else toRecord.push(`${id}: ${b.text}`);
  });
}
writeFileSync(mp, JSON.stringify(out, null, 1));
console.log(`kept ${Object.keys(out).length} clips; ${toRecord.length} lines will be recorded:`);
for (const l of toRecord) console.log('  ' + l);
