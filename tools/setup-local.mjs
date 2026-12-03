#!/usr/bin/env node
// One-time setup for making Love Story Reels episodes on your own PC (Windows, macOS or Linux).
//
//   node tools/setup-local.mjs            # CPU (works everywhere)
//   node tools/setup-local.mjs --cuda     # NVIDIA GPU: installs CUDA PyTorch (then run episodes with VOX_DEVICE=cuda)
//   node tools/setup-local.mjs --check    # only report what's missing
//
// Needs (install these yourself first): Node 18+, Python 3.10-3.12, FFmpeg (ffmpeg + ffprobe on PATH), Git.
//   Windows: winget install OpenJS.NodeJS.LTS Python.Python.3.12 Gyan.FFmpeg Git.Git
//   macOS:   brew install node python@3.12 ffmpeg git
//   Linux:   sudo apt install nodejs python3 python3-venv ffmpeg git
// It creates (all git-ignored, inside the repo):
//   .local/voice-venv  Python venv with VoxCPM2 (Apache-2.0), Kokoro (Apache-2.0), faster-whisper (MIT)
//   .local/kokoro      Kokoro model files (~340 MB)
// and checks the HyperFrames renderer's Chrome. The locked reference voice clips are already in
// reels/series/voices/ (committed), so every PC clones the same voices.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, createWriteStream } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { localPaths } from './lib/local-paths.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CHECK = process.argv.includes('--check'), CUDA = process.argv.includes('--cuda');
const P = localPaths(ROOT);
const sh = (cmd, a, o = {}) => spawnSync(cmd, a, { stdio: o.quiet ? 'pipe' : 'inherit', encoding: 'utf8', cwd: ROOT, ...o });
const ok = (cmd, a) => { try { return sh(cmd, a, { quiet: true }).status === 0; } catch { return false; } };
const problems = [];

console.log(`Love Story Reels local setup (${process.platform}, node ${process.version})`);
if (+process.versions.node.split('.')[0] < 18) problems.push('Node 18 or newer is required');
for (const t of ['ffmpeg', 'ffprobe']) if (!ok(t, ['-version'])) problems.push(`${t} is not on PATH (install FFmpeg)`);
// a system python to create the venv
const PY = [['py', ['-3.12']], ['py', ['-3.11']], ['python3.12', []], ['python3.11', []], ['python3', []], ['python', []]].find(([c, a]) => ok(c, [...a, '-c', 'import sys; assert (3,10) <= sys.version_info[:2] <= (3,12)']));
if (!PY && !existsSync(P.venvPy)) problems.push('Python 3.10-3.12 not found (VoxCPM2 needs one of these)');
if (problems.length) { console.error('\nMissing:\n  - ' + problems.join('\n  - ')); process.exit(1); }

// 1. voice venv
const venvOk = existsSync(P.venvPy) && ok(P.venvPy, ['-c', 'import voxcpm, kokoro_onnx, faster_whisper, soundfile']);
console.log(`voice venv (${P.venv}): ${venvOk ? 'ok' : 'missing'}`);
if (!venvOk && !CHECK) {
  if (!existsSync(P.venvPy)) sh(PY[0], [...PY[1], '-m', 'venv', P.venv]);
  const pip = (a) => { const r = sh(P.venvPy, ['-m', 'pip', ...a]); if (r.status !== 0) { console.error('pip failed: ' + a.join(' ')); process.exit(1); } };
  pip(['install', '-q', '--upgrade', 'pip']);
  // PyTorch first: CPU wheels unless --cuda (the default Linux wheel pulls ~2 GB of CUDA)
  if (CUDA) pip(['install', 'torch', 'torchaudio', '--index-url', 'https://download.pytorch.org/whl/cu121']);
  else if (process.platform !== 'darwin') pip(['install', 'torch', 'torchaudio', '--index-url', 'https://download.pytorch.org/whl/cpu']);
  pip(['install', 'voxcpm', 'kokoro-onnx', 'soundfile', 'faster-whisper', 'setuptools<80']);
}

// 2. Kokoro model files
const K = 'https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0';
mkdirSync(P.kokoroDir, { recursive: true });
for (const f of ['kokoro-v1.0.onnx', 'voices-v1.0.bin']) {
  const dst = join(P.kokoroDir, f);
  console.log(`kokoro ${f}: ${existsSync(dst) ? 'ok' : 'missing'}`);
  if (!existsSync(dst) && !CHECK) {
    console.log(`  downloading ${K}/${f}`);
    const r = await fetch(`${K}/${f}`); if (!r.ok) { console.error(`  download failed: ${r.status}`); process.exit(1); }
    await pipeline(Readable.fromWeb(r.body), createWriteStream(dst + '.part'));
    (await import('node:fs')).renameSync(dst + '.part', dst);
  }
}

// 3. locked reference voices (committed); voices.py recreates any that are missing with Kokoro
const cast = (await import(new URL('../reels/series/cast.mjs', import.meta.url).href)).voices;
for (const v of new Set(Object.values(cast).map((x) => x.kokoro))) console.log(`reference voice ${v}: ${existsSync(join(ROOT, 'reels/series/voices', v + '.wav')) ? 'ok (locked)' : 'missing (made on first run)'}`);

// 4. HyperFrames renderer (Chrome)
const HF = join(ROOT, '.claude/skills/hyperframes/scripts/plugin-cli.mjs');
if (!CHECK) sh(process.execPath, [HF, 'browser', 'ensure']);
console.log('\nReady. Make an episode with:\n  node tools/make-reels.mjs reels/episodes/001-open-until-1015 --all' + (CUDA ? '\n  (set VOX_DEVICE=cuda first to use the GPU)' : ''));
