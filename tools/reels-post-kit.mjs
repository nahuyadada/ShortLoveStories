#!/usr/bin/env node
// Writes reels/episodes/<id>/out/post-kit.md: copy-ready titles, descriptions and captions for posting by hand.
//   node tools/reels-post-kit.mjs reels/episodes/<id>
// YouTube (16:9 master + Shorts) and TikTok/Reels (9:16 parts). Every description carries the credit lines
// from the matching *-credits.txt (CC BY 4.0 music and sounds). Nothing is uploaded or posted.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const EP = resolve(process.argv[2] || '');
const ep = (await import(pathToFileURL(join(EP, 'episode.mjs')).href)).default;
const NNN = String(ep.number || 1).padStart(3, '0'), series = (ep.channel || {}).series || ep.title;
const credits = (name) => { const f = join(EP, 'out', name + '-credits.txt'); return existsSync(f) ? readFileSync(f, 'utf8').trim() : '(render first: credits file missing)'; };
const dur = (name) => { const f = join(EP, 'build', name, 'timing.json'); if (!existsSync(f)) return ''; const s = JSON.parse(readFileSync(f, 'utf8')).reduce((n, x) => n + x.duration, 0); return ` (${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')})`; };
const tags = '#romance #lovestory #slowburn #animation #cafe #healing #storytime';
const segs = ep.segments || [];
let md = `# Post kit · ${series} · Episode ${ep.number}: ${ep.title}\n\nNothing here is posted automatically. Paste each block as is; keep the credit lines.\n\n`;
md += `## YouTube: full episode (16:9)${dur('master')}\n\nFile: \`out/ep${NNN}-full-16x9.mp4\`\n\n**Title**\n\n\`\`\`\n${series} | Ep. ${ep.number}: ${ep.title} (Animated Romance)\n\`\`\`\n\n**Description**\n\n\`\`\`\n`;
md += `${ep.logline || 'A cafe that closes at ten keeps its sign on until 10:15. Every night. For one person.'}\n\nChapters\n`;
const timing = existsSync(join(EP, 'build/master/timing.json')) ? JSON.parse(readFileSync(join(EP, 'build/master/timing.json'), 'utf8')) : null;
for (const g of segs) {
  const sc = timing && timing.find((s) => s.id === g.startBeat.split(':')[0]);
  const t = sc ? sc.at : 0;
  md += `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')} ${g.title}\n`;
}
md += `\nNew episode every week. Follow for Episode ${ep.number + 1}.\n\n${tags}\n\n${credits(`ep${NNN}-full-16x9`)}\n\`\`\`\n\n`;
md += `## Shorts / TikTok / Reels (9:16)\n\nPost in order. On TikTok: turn on "AI-generated content", don't add a sound.\n\n`;
for (const g of segs) {
  const name = `ep${NNN}-${g.id.replace('-', '')}-9x16`, last = g.n === segs.length || g === segs[segs.length - 1];
  const n = segs.indexOf(g) + 1;
  const hook = (g.reelHook && g.reelHook.title) || ep.title;
  md += `### Part ${n}: ${g.title}${dur(g.id)}\n\nFile: \`out/${name}.mp4\`\n\n**YouTube Shorts title**\n\n\`\`\`\n${hook} | ${series} Part ${n} #shorts\n\`\`\`\n\n**Caption (TikTok / Reels / Shorts description)**\n\n\`\`\`\n${hook}\n${n === 1 ? 'Part 2 is on my page.' : last ? `Watch Part 1 first. Full episode on YouTube.` : `Part ${n + 1} is on my page. Watch Part 1 first.`}\n\n${tags} #fyp\n\n${credits(name)}\n\`\`\`\n\n`;
}
writeFileSync(join(EP, 'out', 'post-kit.md'), md);
console.log(`wrote ${join(EP, 'out', 'post-kit.md')}`);
