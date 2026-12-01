// Write the post files for a long-form story after tools/cut_parts.py has cut it:
//   out/partN-credits.txt  music (and ambience / sound) credits for the tracks that play in that part
//   out/partN-post.json    YouTube title, description, tags (privacy public; NOT uploaded by this tool)
//   out/tiktok.txt         copy-ready TikTok captions for every part + reminders
//   out/post-kit.md        the owner's checklist
// Captions come from the spec: ep.post = { hooks: { 1: '…', 2: '…' }, tags: ['#crush', …] }.
// Usage: node tools/post_kit.mjs episodes/<id>
import { pathToFileURL } from 'node:url';
import { resolve, join } from 'node:path';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const epDir = resolve(process.argv[2] || '');
const ep = (await import(pathToFileURL(join(epDir, 'episode.mjs')).href)).default;
const out = join(epDir, 'out');
const timing = JSON.parse(readFileSync(join(epDir, 'build/story/timing.json'), 'utf8'));
const cuts = JSON.parse(readFileSync(join(out, 'cuts.json'), 'utf8'));
const post = ep.post || {};
if (!post.hooks) { console.error('add ep.post = { hooks: { 1: "…", 2: "…" }, tags: [...] } to the spec first'); process.exit(1); }

const credits = JSON.parse(readFileSync(resolve('music/kevin-macleod/CREDITS.json'), 'utf8'));
const scene = Object.fromEntries(timing.map((s) => [s.id, s]));
const LIC = 'Kevin MacLeod (incompetech.com) · Licensed under Creative Commons: By Attribution 4.0 · http://creativecommons.org/licenses/by/4.0/';
const title = ep.screenTitle || ep.title;
const n = cuts.length;
const tags = post.tags || ['#whatif', '#crush', '#lovestory', '#romance'];
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

const parts = cuts.map((c) => {
  // music tracks whose range overlaps this part, in play order, each named once
  const names = [];
  for (const m of ((ep.music || {}).story || [])) {
    const a = scene[m.from], b = scene[m.to]; if (!a || !b) continue;
    const s0 = a.at - (m.lead || 0), s1 = m.until !== undefined ? a.at + m.until : b.at + b.duration;
    const nm = (credits[m.file] && credits[m.file].credit.match(/"([^"]+)"/) || [])[1] || m.file.replace(/_/g, ' ').replace(/\.mp3$/, '');
    if (s1 > c.start + 0.5 && s0 < c.end - 0.5 && !names.includes(nm)) names.push(nm);
  }
  const lines = [];
  if (names.length) lines.push(`🎵 ${names.map((x) => `"${x}"`).join(' & ')} ${LIC}`);
  if (ep.ambience && ep.ambience.credit) lines.push(`🌧️ ${ep.ambience.credit}`);
  return { ...c, credit: lines.join('\n') };
});

let tt = '';
parts.forEach((p, i) => {
  const k = i + 1, last = k === n;
  const hook = post.hooks[k] || post.hooks[String(k)] || '';
  const next = last ? (n > 1 ? 'Final part ♡ watch Part 1 first' : 'Follow for more stories ♡') : `Part ${k + 1} on my page 👀`;
  writeFileSync(join(out, `part${k}-credits.txt`), p.credit + '\n');
  const ytNext = last ? 'The end ♡ Follow for more stories' : `Part ${k + 1} is on my channel 👀`;
  writeFileSync(join(out, `part${k}-post.json`), JSON.stringify({
    title: `${title} (Part ${k})`.slice(0, 100),
    description: `${hook}\n${ytNext}\n\n#shorts ${tags.join(' ')} #storytime #animation #part${k}\n\n${p.credit}`,
    tags: tags.map((t) => t.replace('#', '')).concat(['whatif', 'animation']), privacy: 'public', categoryId: '1', madeForKids: false,
  }, null, 1));
  tt += `PART ${k}\n${hook}\n${next}\n#fyp ${tags.join(' ')} #animation #part${k}\n${p.credit}\n\n`;
});
tt += 'Reminders: turn ON "AI-generated content". Don\'t add a TikTok sound (music is already in the video).\n';
writeFileSync(join(out, 'tiktok.txt'), tt);
const yt = parts.map((p, i) => existsSync(join(out, `part${i + 1}-youtube.json`)) ? `- Part ${i + 1}: ${JSON.parse(readFileSync(join(out, `part${i + 1}-youtube.json`), 'utf8')).url}` : null).filter(Boolean);
writeFileSync(join(out, 'post-kit.md'), `# ${ep.id}: post kit\n\n${parts.map((p, i) => `- Part ${i + 1}: ${fmt(p.dur)}`).join('\n')}\n- YouTube: ${yt.length ? '\n' + yt.join('\n') : 'not uploaded (only when the owner says "upload to YT")'}\n\n## YouTube titles\n${parts.map((p, i) => `- Part ${i + 1}: ${title} (Part ${i + 1})`).join('\n')}\n\n## TikTok\n${tt}`);
console.log(tt);
