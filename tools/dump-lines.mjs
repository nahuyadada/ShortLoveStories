// Prints the spoken lines of an episode part as JSON, for tools/voices.py.
// Usage: node tools/dump-lines.mjs episodes/001-the-promise/episode.mjs part1
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const [specPath, part = 'part1'] = process.argv.slice(2);
const ep = (await import(pathToFileURL(resolve(specPath)).href)).default;
if (ep.format === 'reels') { // every line of the episode at once (master + reel hooks), with the locked reference clips
  const { dumpReelsLines } = await import('./lib/reels.mjs');
  process.stdout.write(JSON.stringify(await dumpReelsLines(specPath, ep), null, 2));
  process.exit(0);
}
const lines = [];
for (const scene of ep[part]) {
  scene.beats.forEach((b, i) => {
    if (b.say) lines.push({ id: `${scene.id}-${i}`, speaker: b.say, text: b.text, voice: ep.voices[b.say] });
  });
}
process.stdout.write(JSON.stringify({ episode: ep.id, part, voices: ep.voices, lines }, null, 2));
