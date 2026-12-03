// Where the local voice tools live. Override with VOX_PY and KOKORO_DIR.
// Defaults (made by tools/setup-local.mjs): <repo>/.local/voice-venv and <repo>/.local/kokoro.
// Falls back to the cloud image's /opt paths when those exist, so the same scripts run anywhere.
import { existsSync } from 'node:fs';
import { join } from 'node:path';

export function localPaths(root) {
  const venv = join(root, '.local/voice-venv');
  const venvPy = process.platform === 'win32' ? join(venv, 'Scripts/python.exe') : join(venv, 'bin/python');
  const voxPy = process.env.VOX_PY || [venvPy, '/opt/slsvx/bin/python'].find((p) => existsSync(p)) || null;
  const kokoroDir = process.env.KOKORO_DIR || [join(root, '.local/kokoro'), '/opt/kokoro'].find((p) => existsSync(join(p, 'kokoro-v1.0.onnx'))) || join(root, '.local/kokoro');
  return { venv, venvPy, voxPy, kokoroDir };
}
