#!/usr/bin/env node
// Love Story Reels: make one episode, 100% locally (Windows, macOS or Linux).
//
//   node tools/make-reels.mjs reels/episodes/001-room-402-403            # 16:9 master only (default, same as --master)
//   node tools/make-reels.mjs reels/episodes/001-room-402-403 --shorts   # 9:16 parts only
//   node tools/make-reels.mjs reels/episodes/001-room-402-403 --all      # master + every 9:16 part
//   node tools/make-reels.mjs reels/episodes/001-room-402-403 --parts part-02,part-05
// Options: --skip-voices (reuse build/vo), --build-only (no render), --skip-story-check,
//          --quality draft|looks|delivery (default looks), --workers N (default auto), --fps 30
//
// Steps: story-skills continuity check + chapter/episode script sync -> every voice line once (VoxCPM2 from the locked Kokoro clips in
// reels/series/voices/) -> Whisper check, redo bad lines (2 more rounds) -> build + render each target ->
// loudness check -> music credits. First run on a new PC: node tools/setup-local.mjs
//
// Outputs (reels/episodes/<id>/out/): epNNN-full-16x9.mp4 (1920x1080), epNNN-partNN-9x16.mp4 (1080x1920),
// and a credits .txt next to each (Kevin MacLeod CC BY 4.0: paste into every post's description).
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync, readFileSync, copyFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { localPaths } from './lib/local-paths.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2), VALUED = ['--quality', '--workers', '--fps', '--parts'];
const flag = (f) => args.includes(f);
const opt = (f, d) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : d; };
const epArg = args.find((a, i) => !a.startsWith('--') && !VALUED.includes(args[i - 1]));
if (!epArg) { console.error('usage: node tools/make-reels.mjs reels/episodes/<id> [--master|--shorts|--all|--parts part-02,...]'); process.exit(2); }
const EP = resolve(epArg), SPEC = join(EP, 'episode.mjs');
if (!existsSync(SPEC)) { console.error(`no episode.mjs in ${EP}`); process.exit(2); }
const ep = (await import(pathToFileURL(SPEC).href)).default;
if (ep.format !== 'reels') { console.error(`${SPEC} is not a Love Story Reels episode (format: 'reels'); use scripts/make-episode.sh for ShortyRom parts`); process.exit(2); }
const { reelsTargets } = await import('./lib/reels.mjs');
const all = await reelsTargets(SPEC, ep);
let targets = flag('--all') ? all : flag('--shorts') ? all.filter((t) => t !== 'master') : ['master'];
if (opt('--parts')) targets = opt('--parts').split(',').map((s) => s.trim());
if (flag('--master') && !targets.includes('master')) targets.unshift('master');
const NNN = String(ep.number || 1).padStart(3, '0');
const P = localPaths(ROOT);
const log = (s) => console.log(`\n== ${s}`);
const run = (cmd, a, o = {}) => { const r = spawnSync(cmd, a, { stdio: o.capture ? ['ignore', 'pipe', 'pipe'] : 'inherit', cwd: o.cwd || ROOT, env: { ...process.env, ...(o.env || {}) }, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }); if (r.error) throw r.error; return r; };
const node = process.execPath, HF = join(ROOT, '.claude/skills/hyperframes/scripts/plugin-cli.mjs');
mkdirSync(join(EP, 'build/vo'), { recursive: true }); mkdirSync(join(EP, 'out'), { recursive: true });
console.log(`episode ${ep.id}: targets ${targets.join(', ')}`);

// 0. preflight
log('preflight');
for (const t of ['ffmpeg', 'ffprobe']) if (run(t, ['-version'], { capture: true }).status !== 0) { console.error(`${t} not found on PATH. Run: node tools/setup-local.mjs`); process.exit(3); }
if (!flag('--skip-story-check')) {
  const story = join(ROOT, 'reels/story'), cli = join(ROOT, '.claude/skills/story-maintenance/scripts/story.js');
  const r = run(node, [cli, 'check', '.'], { cwd: story, capture: true });
  const lines = (r.stdout + r.stderr).split('\n').filter((l) => l && !/no-scene-records/.test(l));
  console.log(lines.slice(-8).join('\n'));
  if (r.status !== 0) { console.error('story-skills continuity check failed: fix reels/story before building (or --skip-story-check)'); process.exit(4); }
  const sync = run(node, [join(ROOT, 'tools/check-script-sync.mjs'), EP], { capture: true });
  console.log(sync.stdout.trim());
  if (sync.status !== 0) { console.error('the episode and its chapter script differ: fix one of them (or --skip-story-check)'); process.exit(4); }
}

// 1-2. voices (one pass for the whole episode) + Whisper check
if (!flag('--skip-voices')) {
  if (!P.voxPy) { console.error('voice tools not set up. Run: node tools/setup-local.mjs   (or set VOX_PY to a python with voxcpm, kokoro-onnx, faster-whisper)'); process.exit(3); }
  log(`voices (VoxCPM2 on ${process.env.VOX_DEVICE || 'cpu'}; about 3.5x real time on CPU)`);
  const linesFile = join(EP, 'build/lines-all.json');
  const dump = run(node, [join(ROOT, 'tools/dump-lines.mjs'), SPEC], { capture: true });
  if (dump.status !== 0) { console.error(dump.stderr); process.exit(5); }
  writeFileSync(linesFile, dump.stdout);
  const venv = { HF_HUB_DISABLE_XET: '1' };
  const gen = (extra = [], env = {}) => { const r = run(P.voxPy, ['-I', join(ROOT, 'tools/voices.py'), linesFile, P.kokoroDir, join(EP, 'build/vo'), ...extra], { env: { ...venv, ...env } }); if (r.status !== 0) { console.error('voice generation failed'); process.exit(5); } };
  gen();
  log('whisper check');
  for (let round = 1; round <= 3; round++) {
    const r = run(P.voxPy, ['-I', join(ROOT, 'tools/verify_voices.py'), join(EP, 'build/vo'), '0.8'], { capture: true, env: venv });
    const out = (r.stdout || '') + (r.stderr || '');
    for (const l of out.split('\n')) if (/^BAD|NEEDS/.test(l)) console.log(l);
    const bad = (out.match(/^NEEDS REDO: (.*)$/m) || [])[1];
    if (!bad || bad === 'none') { console.log('all lines match the script'); break; }
    if (round === 3) { console.error(`STILL BAD after retries: ${bad}. Rewrite those lines more simply in the episode and rerun.`); process.exit(6); }
    gen([bad], { VOICE_SEED_BASE: String(round * 100) });
  }
}

// 3-5. build, render, loudness, credits
const name = (t) => (t === 'master' ? `ep${NNN}-full-16x9` : `ep${NNN}-${t.replace('-', '')}-9x16`);
const summary = [];
for (const t of targets) {
  log(`build ${t}`);
  const b = run(node, [join(ROOT, 'tools/build-episode.mjs'), SPEC, t]);
  if (b.status !== 0) { console.error(`build ${t} failed`); process.exit(7); }
  const dir = join(EP, 'build', t), mp4 = join(EP, 'out', name(t) + '.mp4');
  copyFileSync(join(dir, 'credits.txt'), join(EP, 'out', name(t) + '-credits.txt'));
  if (flag('--build-only')) continue;
  log(`render ${t} -> out/${name(t)}.mp4`);
  const ra = [HF, 'render', '-o', mp4, '-q', opt('--quality', 'looks'), '-w', opt('--workers', 'auto')];
  if (opt('--fps')) ra.push('-f', opt('--fps'));
  // the ~10-min master page takes longer than the renderer's 45 s readiness budget on slower PCs
  const r = run(node, ra, { cwd: dir, env: { PRODUCER_PLAYER_READY_TIMEOUT_MS: process.env.PRODUCER_PLAYER_READY_TIMEOUT_MS || '300000', PRODUCER_PAGE_NAVIGATION_TIMEOUT_MS: process.env.PRODUCER_PAGE_NAVIGATION_TIMEOUT_MS || '300000' } });
  if (r.status !== 0 || !existsSync(mp4)) { console.error(`render ${t} failed`); process.exit(8); }
  const a = run(node, [HF, 'audio', mp4, '--json'], { cwd: dir, capture: true });
  try {
    const l = JSON.parse(a.stdout).items[0].loudness, timing = JSON.parse(readFileSync(join(dir, 'timing.json'), 'utf8'));
    const dur = timing.reduce((n, s) => n + s.duration, 0);
    const line = `${name(t)}: ${dur.toFixed(1)}s  loudness ${l.lufsIntegrated} LUFS  true peak ${l.truePeakDb} dBTP  clipping ${l.clipping.count}`;
    console.log(line); summary.push(line);
  } catch { summary.push(`${name(t)}: rendered (loudness check unavailable)`); }
}
run(node, [join(ROOT, 'tools/reels-post-kit.mjs'), EP]);
log(`done: ${join(EP, 'out')}`);
for (const l of summary) console.log('  ' + l);
