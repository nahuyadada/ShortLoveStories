#!/usr/bin/env node
// Checks that a Love Story Reels episode says exactly what its story-skills chapter says.
//   node tools/check-script-sync.mjs reels/episodes/<id>
// The chapter (reels/story/chapters/<ep.chapter>.md, "## Chapter Text") is the script: lines written as
// **NAME:** text. The episode's spoken lines (master scenes in order, then voiced reel hooks) must match
// it one for one (case, punctuation and quotes ignored). Exits 1 on any difference.
import { readFileSync, existsSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const EP = resolve(process.argv[2] || '');
const ep = (await import(pathToFileURL(join(EP, 'episode.mjs')).href)).default;
const chapterFile = join(ROOT, 'reels/story/chapters', `${ep.chapter}.md`);
if (!ep.chapter || !existsSync(chapterFile)) { console.error(`episode has no chapter file (ep.chapter = ${ep.chapter})`); process.exit(1); }
const norm = (s) => s.toLowerCase().replace(/[‘’]/g, "'").replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();

const body = readFileSync(chapterFile, 'utf8').split('## Chapter Text')[1] || '';
const script = [...body.matchAll(/^\*\*[^*]+:\*\* (.+?)(?: \*\([^)]*\)\*)?$/gm)].map((m) => norm(m[1]));
const spoken = [];
for (const s of ep.scenes) for (const b of s.beats) if (b.say) spoken.push(norm(b.text));
const { hookBeats } = await import(pathToFileURL(join(ROOT, 'tools/lib/reels.mjs')).href);
const hooks = [ep.coldOpen, ...(ep.segments || []).map((g) => g.reelHook)].flatMap((h) => hookBeats(h, '')).filter((b) => b.say).map((b) => norm(b.text));

let bad = 0, i = 0;
for (const line of spoken) {
  // skip hook-only lines that sit in the chapter between master lines
  while (i < script.length && script[i] !== line && hooks.includes(script[i])) i++;
  if (script[i] !== line) { console.log(`MISMATCH at script line ${i + 1}:\n  episode: ${line}\n  chapter: ${script[i] ?? '(end)'}`); bad++; const j = script.indexOf(line, i); i = j >= 0 ? j + 1 : i; continue; }
  i++;
}
for (const h of hooks) if (!script.includes(h)) { console.log(`reel hook line missing from the chapter: ${h}`); bad++; }
console.log(bad ? `${bad} difference(s) between ${ep.chapter}.md and episode.mjs` : `script in sync: ${spoken.length} lines + ${hooks.length} hook line(s) match ${ep.chapter}.md`);
process.exit(bad ? 1 : 0);
