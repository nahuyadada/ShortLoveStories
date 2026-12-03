// Builds a HyperFrames project for one part of an episode.
// Usage: node tools/build-episode.mjs episodes/001-the-promise/episode.mjs part1
//        node tools/build-episode.mjs reels/episodes/<id>/episode.mjs master|part-03   (Love Story Reels)
// Reads  episodes/<id>/build/vo/manifest.json (from tools/voices.py)
// Writes episodes/<id>/build/<part>/ (index.html, compositions/, assets/)
import { pathToFileURL } from 'node:url';
import { resolve, join, dirname } from 'node:path';
import { mkdirSync, writeFileSync, readFileSync, copyFileSync, existsSync } from 'node:fs';
import { sketchbook, notebook, contract, chart, book, phone, matchLight, handsTouch, candleOut, page } from '../engine/overlays.js';
import { execFileSync } from 'node:child_process';

const [specPath, part = 'part1'] = process.argv.slice(2);
const ep = (await import(pathToFileURL(resolve(specPath)).href)).default;
// Love Story Reels episodes (format: 'reels') build a 16:9 master or a 9:16 part: target 'master' | 'part-NN' (tools/lib/reels.mjs)
if (ep.format === 'reels') {
  const { buildReels } = await import('./lib/reels.mjs');
  await buildReels(specPath, ep, part === 'part1' ? 'master' : part);
  process.exit(0);
}
const epDir = dirname(resolve(specPath));
const voPath = join(epDir, 'build/vo/manifest.json');
const vo = existsSync(voPath) ? JSON.parse(readFileSync(voPath, 'utf8')) : {};
const out = join(epDir, 'build', part);
for (const d of ['compositions', 'assets/lib', 'assets/vo', 'assets/fonts']) mkdirSync(join(out, d), { recursive: true });
const ROOT = resolve('.');
copyFileSync(join(ROOT, 'engine/vendor/three.min.js'), join(out, 'assets/lib/three.min.js'));
copyFileSync(join(ROOT, 'engine/vendor/gsap.min.js'), join(out, 'assets/lib/gsap.min.js'));
copyFileSync(join(ROOT, 'engine/rig.js'), join(out, 'assets/lib/rig.js'));
copyFileSync(join(ROOT, 'engine/stage.js'), join(out, 'assets/lib/stage.js'));
copyFileSync(join(ROOT, 'engine/rig2.js'), join(out, 'assets/lib/rig2.js'));
copyFileSync(join(ROOT, 'engine/fonts/PatrickHand.woff2'), join(out, 'assets/fonts/PatrickHand.woff2'));
copyFileSync(join(ROOT, 'engine/fonts/LuckiestGuy.ttf'), join(out, 'assets/fonts/LuckiestGuy.ttf'));

const PRE = (ep.gaps || {}).pre ?? 0.04, POST = (ep.gaps || {}).post ?? 0.16, POST_NARRATOR = (ep.gaps || {}).narrator ?? 0.24; // ep.gaps tightens the pace
const PANEL_TOP = 556, PANEL_H = 608;
const PLUM = '#2A2433', PINK = '#E0566F';
const HANDLE = ep.handle || '@ShortyRom';
const SPEAKER_COLORS = { leo: '#2F5D50', mira: '#E0566F', theo: '#C98A12', teacher: '#5B6F8C', kidleo: '#2F5D50', kidmira: '#E0566F', ...(ep.colors || {}) };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const r3 = (v) => Math.round(v * 1000) / 1000;
const REWIND_DUR = 1.1;
const partNo = part.replace(/\D/g, '') || '1';
// timer values: seconds, or strings like '3d', '2d23h', '47y', '0:00:10', '10s'
function secs(v) {
  if (typeof v === 'number') return v;
  const s = String(v).trim().toLowerCase();
  if (/^\d+:\d\d:\d\d$/.test(s)) { const [h, m, x] = s.split(':').map(Number); return h * 3600 + m * 60 + x; }
  let total = 0; const U = { y: 365 * 86400, d: 86400, h: 3600, m: 60, s: 1 };
  for (const [, n, u] of s.matchAll(/(\d+(?:\.\d+)?)\s*([ydhms])/g)) total += parseFloat(n) * U[u];
  return total;
}
function timerKey(t, v) {
  if (v && typeof v === 'object') return v.dur ? { t, from: secs(v.from), to: secs(v.to), dur: v.dur } : { t, s: secs(v.s), tick: !!v.tick };
  return { t, s: secs(v) };
}

// ---------- consistency: one cast per story, shared by every part ----------
for (const scene of ep[part]) {
  for (const key of Object.keys(scene.actors || {})) {
    if (!ep.cast[key]) throw new Error(`scene ${scene.id}: "${key}" is not in this story's cast. Add them to ep.cast once; never define characters per part.`);
    if (scene.actors[key].kit) throw new Error(`scene ${scene.id}: "${key}" overrides its look. Characters keep the same look in every part.`);
  }
  for (const b of scene.beats) if (b.say && !ep.voices[b.say]) throw new Error(`scene ${scene.id}: speaker "${b.say}" has no voice in ep.voices.`);
}

// ---------- timing ----------
const scenes = ep[part].map((scene) => {
  let t = 0;
  const beats = scene.beats.map((b, i) => {
    const start = t;
    let dur, line = null;
    if (b.say) {
      const id = `${scene.id}-${i}`;
      const m = vo[id];
      if (!m) throw new Error(`missing voice line ${id}; run tools/voices.py`);
      dur = PRE + m.duration + (b.gap != null ? b.gap : b.say === 'narrator' ? POST_NARRATOR : POST);
      line = { id, start: start + PRE, dur: m.duration, speaker: b.say, text: b.text, env: m.env, vis: m.vis, file: m.file };
    } else dur = b.hold;
    t += dur;
    return { ...b, i, start, dur, line };
  });
  return { ...scene, beats, duration: r3(t) };
});
// Every part must run at least MIN_PART seconds (TikTok Creator Rewards only pays on videos over 1 minute).
const LONG = part === 'story'; // long-form: one continuous video, cut into parts afterwards by tools/cut_parts.py
const MIN_PART = LONG ? 0 : 65, MAX_PART = LONG ? 1e9 : 120; // every part 1:00-2:00 (owner's rule; 65 s keeps it safely over TikTok's 1-minute line)
{
  const total = scenes.reduce((n, s) => n + s.duration, 0);
  if (total < MIN_PART) {
    const last = scenes[scenes.length - 1], extra = r3(MIN_PART - total + 0.05);
    last.beats[last.beats.length - 1].dur += extra; last.duration = r3(last.duration + extra);
    console.warn(`WARNING: ${part} ran ${total.toFixed(2)}s; held the final shot ${extra}s longer to reach ${MIN_PART}s. Add story beats instead of padding.`);
  }
  if (total > MAX_PART) console.warn(`WARNING: ${part} runs ${total.toFixed(1)}s, over ${MAX_PART}s. Split it into another part.`);
}
let clock = 0;
for (const s of scenes) { s.at = r3(clock); clock += s.duration; }
const TOTAL = r3(clock);

// ---------- captions: split lines into short chunks ----------
function chunks(text, maxWords = 8) {
  const parts = text.replace(/…/g, '… ').split(/(?<=[.!?…])\s+/).filter(Boolean);
  const outp = [];
  for (const p of parts) {
    const w = p.trim().split(/\s+/);
    for (let i = 0; i < w.length; i += maxWords) outp.push(w.slice(i, i + maxWords).join(' '));
  }
  // merge tiny trailing chunks into the previous one
  for (let i = outp.length - 1; i > 0; i--) if (outp[i].split(' ').length <= 2 && outp[i - 1].split(' ').length + outp[i].split(' ').length <= 10) { outp[i - 1] += ' ' + outp[i]; outp.splice(i, 1); }
  return outp;
}

// ---------- per-scene track + HTML ----------
function buildScene(s) {
  const sid = s.id, end = s.duration;
  const track = { set: s.set, mood: s.mood, width: 1080, height: PANEL_H, camera: [], actors: {}, props: {}, counter: null, fx: { punch: [], shake: [] } };
  // camera emphasis: punch: true | amount (fast push-in), shake: true | amplitude. Shocked faces get a small automatic punch.
  for (const b of s.beats) {
    if (b.punch) track.fx.punch.push({ t: r3(b.start + (b.punchDelay || 0)), amt: b.punch === true ? 0.14 : b.punch });
    for (const v of Object.values(b.act || {})) if ((typeof v === 'string' ? v : v.kind) === 'sneeze') track.fx.shake.push({ t: r3(b.start + 0.66 + ((typeof v === 'object' && v.delay) || 0)), amp: 0.07, dur: 0.5 });
    if (b.shake) track.fx.shake.push({ t: r3(b.start + (b.shakeDelay || 0)), amp: b.shake === true ? 0.06 : b.shake, dur: 0.5 });
    else if (b.face && Object.values(b.face).some((f) => f === 'shocked') && !b.punch && /^close/.test(b.shot || '')) track.fx.punch.push({ t: r3(b.start), amt: 0.1 });
  }
  // camera
  let lastShot = null;
  for (const b of s.beats) {
    if (b.shot && (b.shot !== lastShot || b.cut || b.dutch)) { track.camera.push({ t: r3(b.start), shot: b.shot, cut: !!b.cut || lastShot === null, dutch: b.dutch || 0 }); lastShot = b.shot; }
    // extra cuts inside one beat: cuts: [{ at: 1.2, shot: 'ecu:mika', dutch: -8 }] (at = seconds into the beat)
    for (const c of b.cuts || []) { track.camera.push({ t: r3(b.start + c.at), shot: c.shot, cut: c.cut !== false, dutch: c.dutch || 0 }); lastShot = c.shot; }
  }
  track.camera.sort((a, b) => a.t - b.t);
  // inset circle: inset: { shot: 'feet:mika', label: 'BEHIND THE DOOR', dur, delay }
  track.insets = s.beats.filter((b) => b.inset).map((b, k) => ({ t: r3(b.start + (b.inset.delay || 0)), dur: r3(b.inset.dur || b.dur), shot: b.inset.shot, canvas: `${sid}-inset${k}-cv`, label: b.inset.label || '', side: b.inset.side || 'left' }));
  // actors
  for (const [key, p] of Object.entries(s.actors || {})) {
    const a = { kit: ep.cast[key].kit, pos: [{ t: 0, x: p.x, z: p.z }], faces: [], poses: [], talk: [], hide: [], bus: [], timer: p.timer !== undefined ? [timerKey(0, p.timer)] : [], glow: p.glow ? [{ t: 0, v: p.glow }] : [], items: [], acts: [], facing: p.facing !== undefined ? [{ t: 0, f: p.facing }] : [] };
    let lastItem = null;
    let lastFace = null, lastPose = null;
    let hiddenFrom = p.hidden ? 0 : null;
    s.beats.forEach((b, bi) => {
      const face = b.face && b.face[key];
      if (face && face !== lastFace) { a.faces.push({ t: r3(b.start), expr: face }); lastFace = face; }
      const pose = b.pose && b.pose[key];
      if (pose && pose !== lastPose) { a.poses.push({ t: r3(b.start), pose }); lastPose = pose; }
      if (b.move && b.move[key]) { const m = b.move[key]; a.pos.push({ t: r3(b.start + (m.delay || 0)), x: m.x, z: m.z, dur: m.dur }); }
      // props in hands (item: { hana: 'can' }, null to put it away) and acting moves (act: { hana: 'hop' | 'shake' | 'nod' | { kind: 'lunge', dx } })
      // facing (jointed characters): -1 profile left, 0 front, 1 profile right
      if (b.facing && b.facing[key] !== undefined) a.facing.push({ t: r3(b.start + (b.facingDelay || 0)), f: b.facing[key] });
      if (b.item && b.item[key] !== undefined && b.item[key] !== lastItem) { a.items.push({ t: r3(b.start), item: b.item[key] }); lastItem = b.item[key]; }
      if (b.act && b.act[key]) { const m = typeof b.act[key] === 'string' ? { kind: b.act[key] } : b.act[key]; a.acts.push({ t: r3(b.start + (m.delay || 0)), kind: m.kind, dx: m.dx }); }
      if (b.line && (b.line.speaker === key || ep.cast[key].as === b.line.speaker)) a.talk.push({ t0: r3(b.line.start), t1: r3(b.line.start + b.line.dur), env: b.line.env, vis: b.line.vis });
      if (hiddenFrom !== null && ((b.show && b.show.includes(key)) || b.onBus === key)) { a.hide.push([r3(hiddenFrom), r3(b.start)]); hiddenFrom = null; }
      if (b.hide && b.hide.includes(key) && hiddenFrom === null) hiddenFrom = b.start;
      if (b.onBus === key) a.bus.push([r3(b.start), r3(end + 1)]);
      if (b.timer && b.timer[key] !== undefined) a.timer.push(timerKey(r3(b.start + (b.timerDelay || 0)), b.timer[key]));
      // blush glow: glow: { hana: 1 } or { hana: { v: 3, dur: 0.6, delay: 0.4 } } (0 = off, 1 = glowing, 3+ = lights up the room)
      if (b.glow && b.glow[key] !== undefined) { const g = typeof b.glow[key] === 'number' ? { v: b.glow[key] } : b.glow[key]; a.glow.push({ t: r3(b.start + (g.delay || 0)), v: g.v, dur: g.dur === undefined ? 0.35 : g.dur }); }
    });
    if (hiddenFrom !== null) a.hide.push([r3(hiddenFrom), r3(end + 1)]);
    if (!a.faces.length || a.faces[0].t > 0) a.faces.unshift({ t: -9, expr: (a.faces[0] && a.faces[0].t <= 0.01) ? a.faces[0].expr : 'neutral' });
    track.actors[key] = a;
  }
  // props
  if (s.props && s.props.bus) track.props.bus = s.props.bus.map((k) => ({ ...k }));
  { const sb = s.beats.filter((b) => b.song !== undefined); sb.forEach((b, i) => { if (b.song) (track.props.song = track.props.song || []).push([r3(b.start), r3(sb[i + 1] ? sb[i + 1].start : end + 1)]); }); }
  if (s.props && s.props.cup) track.props.cup = [{ t: 0, ...(typeof s.props.cup === 'object' ? s.props.cup : { s: s.props.cup }) }, ...(track.props.cup || [])];
  for (const k of ['power', 'candles', 'blanket']) if (s.props && s.props[k] !== undefined) track.props[k] = [{ t: 0, ...(k === 'candles' ? { n: s.props[k] } : { on: !!s.props[k] }) }];
  for (const b of s.beats) {
    if (b.busLeaves) (track.props.bus = track.props.bus || []).push({ t: r3(b.start + 0.7), x: -14, dur: 3.2 });
    if (b.board) (track.props.board = track.props.board || []).push({ t: r3(b.start), v: b.board });
    // room lighting: power: false | { on, delay }, candles: n | { n, delay }, flash: delay (lightning), blanket: { on, delay }
    const at = (v) => r3(b.start + ((v && typeof v === 'object' && v.delay) || 0));
    if (b.power !== undefined) (track.props.power = track.props.power || []).push({ t: at(b.power), on: typeof b.power === 'object' ? !!b.power.on : !!b.power });
    if (b.candles !== undefined) (track.props.candles = track.props.candles || []).push({ t: at(b.candles), n: typeof b.candles === 'object' ? b.candles.n : b.candles });
    if (b.flash !== undefined) (track.props.flash = track.props.flash || []).push({ t: r3(b.start + (b.flash || 0)) });
    // story 005: latte cup state, rewinds (clock spins back), the cafe song (notes from the speaker)
    if (b.door) (track.props.door = track.props.door || []).push({ t: r3(b.start + (b.door.delay || 0)), id: b.door.id, open: b.door.open === undefined ? 1 : b.door.open, dur: b.door.dur || 0.45 });
    if (b.cup !== undefined) (track.props.cup = track.props.cup || []).push({ t: at(b.cup), ...(typeof b.cup === 'object' ? b.cup : { s: b.cup }) });
    if (b.rewind) (track.props.rewind = track.props.rewind || []).push([r3(b.start), r3(b.start + REWIND_DUR)]);
    if (b.blanket !== undefined) (track.props.blanket = track.props.blanket || []).push({ t: at(b.blanket), on: typeof b.blanket === 'object' ? !!b.blanket.on : !!b.blanket });
    if (b.string !== undefined) (track.props.string = track.props.string || []).push(b.string ? { t: r3(b.start), show: true, a: b.string.a, b: b.string.b, fray: b.string.fray || 0 } : { t: r3(b.start), show: false });
  }
  // counter
  const ctr = { label: s.counter && s.counter.label, base: s.counter && s.counter.value !== undefined ? s.counter.value : null, show: s.counter ? 0 : null, rolls: [], texts: s.counter && s.counter.text ? [{ t: 0, text: s.counter.text }] : [] };
  for (const b of s.beats) if (b.counter) {
    if (b.counter.label) ctr.label = b.counter.label;
    if (ctr.show === null) ctr.show = r3(b.start);
    if (b.counter.text) { ctr.texts.push({ t: r3(b.start + (b.counter.delay || 0)), text: b.counter.text }); continue; }
    if (ctr.base === null) ctr.base = b.counter.from;
    ctr.rolls.push({ t: r3(b.start + 0.25), from: b.counter.from, to: b.counter.to, dur: b.counter.roll || 1.2 });
  }
  if (ctr.label) track.counter = ctr;

  // ---- HTML parts
  let html = '', tweens = '';
  const P = (y) => y - PANEL_TOP; // panel-local y
  // captions
  let ci = 0;
  const POP = ep.captions === 'pop';
  const POP_COLORS = ['#FFE14D', '#8CFF5A', '#5CE1FF', '#FFFFFF', '#FFE14D', '#FF9EC4'];
  if (POP) for (const b of s.beats) if (b.line) {
    // reference style: one big word at a time, colored, thick outline, centered in the scene
    const words = b.line.text.replace(/…/g, '… ').split(/\s+/).filter(Boolean);
    const m = vo[b.line.id] || {};
    const lens = words.map((w) => w.length + 2), tot = lens.reduce((a, c) => a + c, 0);
    let acc = 0; const est = lens.map((l) => { const v = (acc / tot) * b.line.dur; acc += l; return v; });
    const starts = m.words && m.words.length === words.length ? m.words : est;
    words.forEach((w, k) => {
      const t0 = b.line.start + Math.min(starts[k], b.line.dur - 0.05);
      const t1 = k < words.length - 1 ? b.line.start + Math.min(starts[k + 1], b.line.dur) : b.line.start + b.line.dur + 0.2;
      if (t1 - t0 < 0.03) return;
      const id = `${sid}-cap${ci++}`, col = POP_COLORS[(ci * 7 + w.length) % POP_COLORS.length];
      const rot = ((ci * 37) % 7) - 3;
      html += `<div id="${id}" class="clip popw" data-start="${r3(t0)}" data-duration="${r3(t1 - t0)}" data-track-index="3"><div class="popw-in" id="${id}-in" style="color:${col}">${esc(w.replace(/[.,!?…;:"]+$/g, '').replace(/^["']+/, ''))}</div></div>\n`;
      tweens += `tl.fromTo('#${id}-in', { scale: 1.35, rotation: ${rot * 2} }, { scale: 1, rotation: ${rot}, duration: 0.12, ease: 'back.out(3)' }, ${r3(t0)});\n`;
    });
  }
  const BUBBLES = ep.captions === 'both' || ep.captions === 'bubbles';
  track.bubbles = [];
  if (BUBBLES) for (const b of s.beats) if (b.line && b.line.speaker !== 'narrator') {
    const who = Object.keys(s.actors || {}).find((k) => k === b.line.speaker || (ep.cast[k] || {}).as === b.line.speaker);
    if (!who) continue;
    const id = `${sid}-bub${ci++}`, t0 = r3(b.line.start - 0.05), d = r3(b.line.dur + 0.45);
    track.bubbles.push({ t: t0, dur: d, who, id });
    html += `<div id="${id}" class="clip bub" data-start="${t0}" data-duration="${d}" data-track-index="3"><div class="bub-in" id="${id}-in">${esc(b.line.text)}</div><div class="bub-tail"></div></div>\n`;
    tweens += `tl.fromTo('#${id}-in', { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.14, ease: 'back.out(2.4)' }, ${t0});\n`;
  }
  if (!POP) for (const b of s.beats) if (b.line && !(BUBBLES && b.line.speaker !== 'narrator' && track.bubbles.length && Object.keys(s.actors || {}).some((k) => k === b.line.speaker || (ep.cast[k] || {}).as === b.line.speaker))) {
    const cs = chunks(b.line.text);
    const total = cs.reduce((n, c) => n + c.length, 0);
    let t = b.line.start;
    cs.forEach((c, k) => {
      const d = k === cs.length - 1 ? b.line.start + b.line.dur + 0.25 - t : (b.line.dur * c.length) / total;
      const id = `${sid}-cap${ci++}`;
      const who = b.line.speaker;
      const pill = who === 'narrator' || ep.captions === 'minimal' ? '' : `<span class="pill" style="background:${SPEAKER_COLORS[who] || PLUM}">${esc(ep.speakers[who] || who)}</span>`;
      html += `<div id="${id}" class="clip cap${who === 'narrator' ? ' narr' : ''}" data-start="${r3(t)}" data-duration="${r3(d)}" data-track-index="3"><div class="cap-in" id="${id}-in">${pill}<span class="txt">${esc(c)}</span></div></div>\n`;
      tweens += `tl.fromTo('#${id}-in', { scale: 0.92, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.14, ease: 'back.out(2)' }, ${r3(t)});\n`;
      t += d;
    });
  }
  // overlays (merge consecutive beats with the same overlay)
  const spans = [];
  for (const b of s.beats) if (b.overlay) {
    const last = spans[spans.length - 1];
    if (last && last.kind === b.overlay && Math.abs(last.end - b.start) < 0.01) last.end = b.start + b.dur; else spans.push({ kind: b.overlay, start: b.start, end: b.start + b.dur });
  }
  spans.forEach((o, k) => {
    const id = `${sid}-ov${k}`;
    const FULL_ART = { matchLight, handsTouch, candleOut };
    if (FULL_ART[o.kind]) {
      html += `<div id="${id}" class="clip ov full" data-start="${r3(o.start)}" data-duration="${r3(o.end - o.start)}" data-track-index="2"><div class="ov-in" id="${id}-in">${FULL_ART[o.kind]()}</div></div>\n`;
      tweens += `tl.fromTo('#${id}-in', { opacity: 0 }, { opacity: 1, duration: 0.2, ease: 'none' }, ${r3(o.start)});\n`;
      return;
    }
    const ART = { chart: () => chart(), book: () => book(), notebook: () => notebook(), sketchbook: () => sketchbook(), contract: () => contract({ ...(ep.contract || {}), glow: false }), contractGlow: () => contract({ ...(ep.contract || {}), glow: true }), phone: () => phone(ep.phone || {}), ...Object.fromEntries(Object.entries(ep.pages || {}).map(([k, v]) => [k, () => page(v)])) };
    if (!ART[o.kind]) throw new Error(`scene ${sid}: unknown overlay "${o.kind}" (have ${Object.keys(ART).join(', ')})`);
    const art = ART[o.kind]();
    html += `<div id="${id}" class="clip ov" data-start="${r3(o.start)}" data-duration="${r3(o.end - o.start)}" data-track-index="2" data-layout-allow-overflow><div class="ov-in" id="${id}-in">${art}</div></div>\n`;
    tweens += `tl.fromTo('#${id}-in', { y: 60, rotation: -4, opacity: 0 }, { y: 0, rotation: -1.5, opacity: 1, duration: 0.45, ease: 'back.out(1.4)' }, ${r3(o.start)});\n`;
    if (o.kind === 'contractGlow') tweens += `tl.fromTo('#${id}-in svg', { scale: 1 }, { scale: 1.035, duration: 0.3, yoyo: true, repeat: ${Math.max(1, Math.floor((o.end - o.start) / 0.6) * 2 - 1)}, ease: 'sine.inOut' }, ${r3(o.start + 0.45)});\n`;
  });
  // labels, title stamps, end card
  s.beats.forEach((b, k) => {
    // small text pops next to the action: pop: 'BURRITO' | { text, x, y, color, delay, dur, size }
    for (const [j, pp] of [].concat(b.pop || []).entries()) {
      const o = typeof pp === 'string' ? { text: pp } : pp, id = `${sid}-pop${k}-${j}`, t0 = r3(b.start + (o.delay || 0));
      html += `<div id="${id}" class="clip tpop" data-start="${t0}" data-duration="${r3(Math.min(o.dur || 1.6, end - t0))}" data-track-index="4" style="left:${o.x ?? 620}px;top:${o.y ?? 70}px"><div class="tpop-in" id="${id}-in" style="color:${o.color || '#FFE14D'};font-size:${o.size || 44}px">${esc(o.text)}</div></div>\n`;
      tweens += `tl.fromTo('#${id}-in', { scale: 0.3, opacity: 0, rotation: -14 }, { scale: 1, opacity: 1, rotation: -6, duration: 0.18, ease: 'back.out(2.5)' }, ${t0});\n`;
    }
    if (b.inset) {
      const ins = track.insets.find((q) => q.t === r3(b.start + (b.inset.delay || 0)) && q.shot === b.inset.shot), id = ins.canvas.replace(/-cv$/, '');
      html += `<div id="${id}" class="clip inset ${ins.side}" data-start="${ins.t}" data-duration="${ins.dur}" data-track-index="5"><div class="inset-in" id="${id}-in"><canvas id="${ins.canvas}" width="300" height="300"></canvas>${ins.label ? `<div class="inset-lab">${esc(ins.label)}</div>` : ''}</div></div>\n`;
      tweens += `tl.fromTo('#${id}-in', { scale: 0, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.22, ease: 'back.out(2)' }, ${ins.t});\n`;
    }
    if (b.rewind) {
      const id = `${sid}-rw${b.i}`, t0 = r3(b.start);
      html += `<div id="${id}" class="clip rw" data-start="${t0}" data-duration="${REWIND_DUR}" data-track-index="2"><div class="rw-lines"></div><div class="rw-band" id="${id}-band"></div><div class="rw-tag">&#9664;&#9664; REWIND</div><div class="rw-tc">-00:01:00</div></div>\n`;
      tweens += `tl.fromTo('#${id}-band', { y: -120 }, { y: ${PANEL_H}, duration: ${REWIND_DUR}, ease: 'none' }, ${t0});\n`;
      tweens += `tl.fromTo('#${sid}-canvas', { filter: 'invert(0) hue-rotate(0deg) saturate(1)' }, { filter: 'invert(1) hue-rotate(180deg) saturate(1.6)', duration: 0.1, ease: 'none' }, ${t0});\n`;
      tweens += `tl.to('#${sid}-canvas', { filter: 'invert(0) hue-rotate(0deg) saturate(1)', duration: 0.15, ease: 'none' }, ${r3(t0 + REWIND_DUR - 0.15)});\n`;
    }
    if (b.black) html += `<div id="${sid}-blk${b.i}" class="clip blk" data-start="${r3(b.start)}" data-duration="${r3(end - b.start)}" data-track-index="2"></div>\n`;
    if (b.label) {
      const id = `${sid}-lab${k}`;
      html += `<div id="${id}" class="clip lab" data-start="${r3(b.start)}" data-duration="${r3(Math.min(2.4, end - b.start))}" data-track-index="2"><div class="lab-in" id="${id}-in">${esc(b.label)}</div></div>\n`;
      tweens += `tl.fromTo('#${id}-in', { scale: 1.5, opacity: 0, rotation: 8 }, { scale: 1, opacity: 1, rotation: 3, duration: 0.22, ease: 'back.out(2.2)' }, ${r3(b.start)});\n`;
    }
    if (b.title) {
      const id = `${sid}-stamp${k}`;
      html += `<div id="${id}" class="clip stamp" data-start="${r3(b.line ? b.line.start + b.line.dur * 0.45 : b.start)}" data-duration="${r3(b.dur * 0.6 + 0.6)}" data-track-index="2"><div class="stamp-in" id="${id}-in">${esc(b.title)}</div></div>\n`;
      tweens += `tl.fromTo('#${id}-in', { scale: 1.8, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.16, ease: 'power3.in' }, ${r3(b.line ? b.line.start + b.line.dur * 0.45 : b.start)});\n`;
    }
    if (b.endCard) {
      const id = `${sid}-end`;
      html += `<div id="${id}" class="clip endcard" data-start="${r3(b.start + 0.5)}" data-duration="${r3(end - b.start - 0.5)}" data-track-index="2"><div class="end-in" id="${id}-in"><div class="end-line">${esc(b.endCard.line)}</div><div class="end-next">${esc(b.endCard.next)}</div></div></div>\n`;
      tweens += `tl.fromTo('#${id}-in', { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: 'power3.out' }, ${r3(b.start + 0.5)});\n`;
      tweens += `tl.fromTo('#${id}-in .end-next', { scale: 1 }, { scale: 1.08, duration: 0.35, yoyo: true, repeat: 1, ease: 'sine.inOut' }, ${r3(b.start + 1.3)});\n`;
    }
  });
  let ctrHtml = '';
  if (track.counter) {
    const c = track.counter;
    const cls = c.show > 0 ? `clip` : '';
    const attrs = c.show > 0 ? ` data-start="${c.show}" data-duration="${r3(end - c.show)}" data-track-index="2"` : '';
    ctrHtml += `<div id="${sid}-ctr" class="ctr ${cls}"${attrs}><div class="ctr-in" id="${sid}-ctr-in"><div class="ctr-lbl">${esc(c.label)}</div><div class="ctr-num" id="${sid}-ctrn">${c.texts.length ? esc(c.texts[0].text) : Number(c.base).toLocaleString('en-US')}</div></div></div>\n`;
    if (c.show > 0) tweens += `tl.fromTo('#${sid}-ctr-in', { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.3, ease: 'back.out(2)' }, ${c.show});\n`;
    for (const r of c.rolls) tweens += `tl.fromTo('#${sid}-ctrn', { scale: 1 }, { scale: 1.18, duration: 0.18, yoyo: true, repeat: 1, ease: 'sine.inOut' }, ${r3(r.t + r.dur - 0.1)});\n`;
  }
  const sepia = s.mood === 'sepia' ? `<div id="${sid}-sepia" class="sepia"></div>` : '';

  const doc = `<template>
<style>
  @font-face { font-family: 'Patrick Hand'; src: url('assets/fonts/PatrickHand.woff2') format('woff2'); }
  @font-face { font-family: 'Luckiest Guy'; src: url('assets/fonts/LuckiestGuy.ttf') format('truetype'); }
  #root { position: absolute; inset: 0; }
  #${sid}-panel { position: absolute; left: 0; top: ${PANEL_TOP}px; width: 1080px; height: ${PANEL_H}px; overflow: hidden; background: #E9DCC8; }
  #${sid}-canvas { position: absolute; inset: 0; width: 1080px; height: ${PANEL_H}px; display: block; }
  #${sid}-panel .sepia { position: absolute; inset: 0; background: radial-gradient(ellipse at center, rgba(255,226,170,0) 40%, rgba(110,64,26,.55) 100%), linear-gradient(rgba(222,170,104,.42), rgba(222,170,104,.42)); mix-blend-mode: multiply; }
  #${sid}-panel .cap { position: absolute; z-index: 8; left: 130px; width: 760px; top: ${P(1018)}px; height: 130px; display: flex; align-items: flex-end; justify-content: center; }
  #${sid}-panel .cap-in { display: flex; flex-direction: column; align-items: center; gap: 6px; text-align: center; }
  #${sid}-panel .cap .txt { font: 900 40px/1.12 Nunito, sans-serif; color: #fff; -webkit-text-stroke: 9px ${PLUM}; paint-order: stroke fill; text-wrap: balance; }
  #${sid}-panel .cap.narr .txt { font-style: italic; color: #FFF3D6; }
  #${sid}-panel .popw { position: absolute; z-index: 8; left: 0; width: 1080px; top: ${PANEL_H * 0.6 - 60}px; height: 120px; display: flex; align-items: center; justify-content: center; }
  #${sid}-panel .popw-in { font: 400 92px/1 'Luckiest Guy', Nunito, sans-serif; text-transform: uppercase; -webkit-text-stroke: 16px #111; paint-order: stroke fill; letter-spacing: .02em; text-shadow: 0 6px 0 #111; white-space: nowrap; }
  #${sid}-panel .tpop { position: absolute; z-index: 7; }
  #${sid}-panel .bub { position: absolute; z-index: 8; max-width: 460px; }
  #${sid}-panel .bub-in { font: 800 30px/1.18 Nunito, sans-serif; color: ${PLUM}; background: #fff; border: 4px solid ${PLUM}; border-radius: 22px; padding: 10px 18px; text-align: center; transform-origin: 50% 100%; box-shadow: 0 5px 0 rgba(42,36,51,.18); text-wrap: balance; }
  #${sid}-panel .bub-tail { position: absolute; bottom: -14px; left: 40px; width: 0; height: 0; border-left: 10px solid transparent; border-right: 10px solid transparent; border-top: 16px solid ${PLUM}; }
  #${sid}-panel .tpop-in { font: 400 44px/1 'Luckiest Guy', Nunito, sans-serif; text-transform: uppercase; -webkit-text-stroke: 8px #111; paint-order: stroke fill; white-space: nowrap; }
  #${sid}-panel .inset { position: absolute; z-index: 6; top: 40px; }
  #${sid}-panel .inset.left { left: 40px; } #${sid}-panel .inset.right { right: 40px; }
  #${sid}-panel .inset-in { position: relative; width: 300px; height: 300px; }
  #${sid}-panel .inset canvas { width: 300px; height: 300px; border-radius: 50%; border: 6px solid #fff; box-shadow: 0 0 0 4px #111, 0 8px 18px rgba(0,0,0,.4); display: block; }
  #${sid}-panel .inset-lab { position: absolute; left: -10px; right: -10px; top: -30px; text-align: center; font: 400 26px/1 'Luckiest Guy', Nunito, sans-serif; color: #fff; -webkit-text-stroke: 6px #111; paint-order: stroke fill; white-space: nowrap; }
  #${sid}-panel .pill { font: 900 28px/1 Nunito, sans-serif; color: #fff; padding: 6px 14px 7px; border-radius: 99px; border: 3px solid ${PLUM}; letter-spacing: .04em; text-transform: uppercase; }
  #${sid}-ctr { position: absolute; left: 0; width: 1080px; top: ${PANEL_TOP + PANEL_H + 70}px; display: flex; justify-content: center; }
  #${sid}-ctr .ctr-in { background: #FFF6E8; border: 4px solid ${PLUM}; border-radius: 12px; padding: 10px 18px 6px; box-shadow: 4px 5px 0 ${PLUM}; text-align: center; min-width: 330px; box-sizing: border-box; } /* grows to fit long text */
  #${sid}-ctr .ctr-lbl { font: 900 28px/1.05 Nunito, sans-serif; color: ${PLUM}; }
  #${sid}-ctr .ctr-tag { font: 800 17px/1 Nunito, sans-serif; color: ${PLUM}; opacity: .55; margin-top: 4px; letter-spacing: .04em; }
  #${sid}-ctr .ctr-num { display: block; white-space: nowrap; font: 900 52px/1.05 Nunito, sans-serif; color: ${PINK}; font-variant-numeric: tabular-nums; }
  #${sid}-panel .lab { position: absolute; left: 680px; top: 30px; }
  #${sid}-panel .lab-in { font: 900 30px/1 Nunito, sans-serif; color: #fff; background: ${PINK}; border: 4px solid ${PLUM}; border-radius: 12px; padding: 10px 18px; box-shadow: 4px 5px 0 ${PLUM}; }
  #${sid}-panel .stamp { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; }
  #${sid}-panel .stamp-in { font: 900 58px/1.05 Nunito, sans-serif; color: ${PINK}; border: 8px solid ${PINK}; border-radius: 16px; padding: 14px 26px; background: rgba(255,246,232,.9); text-align: center; max-width: 700px; transform-origin: center; }
  #${sid}-panel .ov { position: absolute; inset: 0; background: rgba(42,36,51,.42); display: flex; align-items: flex-start; justify-content: center; padding-top: 22px; z-index: 5; }
  #${sid}-panel .ov-in { width: 640px; }
  #${sid}-panel .ov.full { background: none; padding: 0; z-index: 4; }
  #${sid}-panel .ov.full .ov-in { width: 1080px; }
  #${sid}-panel .ov.full .ov-in svg { filter: none; }
  #${sid}-panel .blk { position: absolute; inset: 0; background: #000; z-index: 9; }
  #${sid}-panel .rw { position: absolute; inset: 0; z-index: 7; pointer-events: none; overflow: hidden; }
  #${sid}-panel .rw-lines { position: absolute; inset: 0; background: repeating-linear-gradient(180deg, rgba(255,255,255,.10) 0 2px, rgba(0,0,0,0) 2px 6px); }
  #${sid}-panel .rw-band { position: absolute; left: 0; width: 1080px; height: 70px; background: linear-gradient(180deg, rgba(255,255,255,0), rgba(255,255,255,.35), rgba(255,255,255,0)); }
  #${sid}-panel .rw-tag { position: absolute; left: 28px; top: 22px; font: 900 44px/1 'Courier New', monospace; color: #fff; text-shadow: 3px 0 #E0566F, -3px 0 #4AB3E8; letter-spacing: .06em; }
  #${sid}-panel .rw-tc { position: absolute; left: 30px; top: 76px; font: 800 30px/1 'Courier New', monospace; color: #fff; text-shadow: 2px 0 #E0566F, -2px 0 #4AB3E8; }
  ${ep.captions === 'minimal' ? `#${sid}-panel .cap .txt { font: 800 36px/1.15 Nunito, sans-serif !important; color: #fff !important; -webkit-text-stroke: 0 !important; font-style: normal !important; text-shadow: 0 2px 10px rgba(0,0,0,.85), 0 0 3px rgba(0,0,0,.9); } #${sid}-panel .cap.narr .txt { font-style: italic !important; color: #FFE6C7 !important; }` : ''}
  #${sid}-panel .ov-in svg { width: 100%; height: auto; display: block; filter: drop-shadow(8px 10px 0 rgba(42,36,51,.5)); }
  #${sid}-panel .endcard { position: absolute; inset: 0; z-index: 10; background: linear-gradient(180deg, rgba(42,36,51,0) 15%, rgba(42,36,51,.86) 70%); display: flex; align-items: flex-end; justify-content: center; }
  #${sid}-panel .end-in { display: flex; flex-direction: column; align-items: center; gap: 18px; padding-bottom: 70px; width: 760px; text-align: center; }
  #${sid}-panel .end-line { font: 900 56px/1.08 Nunito, sans-serif; color: #fff; -webkit-text-stroke: 10px ${PLUM}; paint-order: stroke fill; text-wrap: balance; }
  #${sid}-panel .end-handle { font: 900 34px/1 Nunito, sans-serif; color: #fff; -webkit-text-stroke: 7px ${PLUM}; paint-order: stroke fill; }
  #${sid}-panel .end-next { font: 900 34px/1 Nunito, sans-serif; color: #fff; background: ${PINK}; border: 4px solid #fff; border-radius: 99px; padding: 12px 28px; }
</style>
<div id="root" data-composition-id="${sid}" data-width="1080" data-height="1920">
  <div id="${sid}-panel" data-layout-allow-overlap>
    <canvas id="${sid}-canvas" width="1080" height="${PANEL_H}"></canvas>
    ${sepia}
${html}  </div>
${ctrHtml}</div>
<script>
(function () {
  const SID = ${JSON.stringify(sid)}, DUR = ${end};
  const TRACK = ${JSON.stringify(track)};
  const tl = gsap.timeline({ paused: true });
${tweens}
  const numEl = document.getElementById(SID + '-ctrn');
  function counterAt(t) {
    const c = TRACK.counter; if (!c || !numEl) return;
    if (c.texts && c.texts.length) { let tx = c.texts[0].text; for (const k of c.texts) if (k.t <= t) tx = k.text; if (numEl.textContent !== tx) numEl.textContent = tx; return; }
    let v = c.base;
    for (const r of c.rolls) { if (t < r.t) break; const u = Math.min(1, (t - r.t) / r.dur); const e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; v = r.from + (r.to - r.from) * e; }
    numEl.textContent = Math.round(v).toLocaleString('en-US');
  }
  const canvas = document.getElementById(SID + '-canvas');
  const ready = window.Stage.create(canvas, TRACK).then(function (stage) {
    const drv = { t: 0 };
    tl.fromTo(drv, { t: 0 }, { t: DUR, duration: DUR, ease: 'none', onUpdate: function () { stage.render(drv.t); counterAt(drv.t); } }, 0);
    stage.render(0); counterAt(0);
    window.__timelines[SID] = tl;
  });
  window.__hf = window.__hf || {}; window.__hf.buildReady = window.__hf.buildReady || {}; window.__hf.buildReady[SID] = ready;
})();
</script>
</template>
`;
  writeFileSync(join(out, 'compositions', `${sid}.html`), doc);
}

// ---------- frame (paper + title) ----------
const HOOK = ep.hooks && ep.hooks[part], HOOK_SECS = 4;
const frame = `<template>
<style>
  #root { position: absolute; inset: 0; }
  #frame-bg { position: absolute; inset: 0; background-color: #FDE7EC; background-image: repeating-linear-gradient(180deg, rgba(0,0,0,0) 0 46px, #F3C5D0 46px 48px); }
  #frame-margin { position: absolute; top: 0; bottom: 0; left: 84px; width: 3px; background: #EE98AC; }
  #frame-part { position: absolute; top: 282px; left: 0; width: 1080px; display: flex; justify-content: center; }
  #frame-pill { font: 900 34px/1 Nunito, sans-serif; color: #fff; background: ${PINK}; border: 5px solid ${PLUM}; border-radius: 99px; padding: 10px 30px 12px; box-shadow: 4px 5px 0 ${PLUM}; letter-spacing: .06em; }
  #frame-title { position: absolute; top: 352px; left: 132px; width: 750px; text-align: center; font: 900 42px/1.1 Nunito, sans-serif; color: #fff; -webkit-text-stroke: 10px ${PLUM}; paint-order: stroke fill; text-transform: uppercase; text-wrap: balance; }
  #frame-hook { position: absolute; top: 352px; left: 132px; width: 750px; text-align: center; font: 900 42px/1.1 Nunito, sans-serif; color: #fff; -webkit-text-stroke: 10px ${PLUM}; paint-order: stroke fill; text-transform: uppercase; text-wrap: balance; } /* same look as the title */
  #frame-bar1, #frame-bar2 { position: absolute; left: 0; width: 1080px; height: 7px; background: ${PLUM}; }
  #frame-bar1 { top: ${PANEL_TOP - 7}px; } #frame-bar2 { top: ${PANEL_TOP + PANEL_H}px; }
  #frame-handle { position: absolute; top: ${PANEL_TOP + PANEL_H + 44}px; left: 0; width: 1080px; display: flex; justify-content: center; }
  #frame-handle-in { font: 900 38px/1 Nunito, sans-serif; color: ${PLUM}; background: #FFF6E8; border: 4px solid ${PLUM}; border-radius: 99px; padding: 10px 26px 12px; box-shadow: 4px 5px 0 ${PLUM}; }
  #frame-shadow { position: absolute; left: 0; width: 1080px; top: ${PANEL_TOP + PANEL_H + 7}px; height: 12px; background: rgba(42,36,51,.14); }
</style>
<div id="root" data-composition-id="frame" data-width="1080" data-height="1920">
  <div id="frame-bg"></div><div id="frame-margin"></div>
  <div id="frame-part"${LONG ? ' style="display:none"' : ''}><div id="frame-pill">PART ${partNo}</div></div>
  <div id="frame-title">${esc(ep.screenTitle || ep.title)}</div>${HOOK ? `\n  <div id="frame-hook">${esc(HOOK)}</div>` : ''}
  <div id="frame-bar1"></div><div id="frame-bar2"></div><div id="frame-shadow"></div>
</div>
<script>
  const tl = gsap.timeline({ paused: true });
${HOOK ? `  tl.set('#frame-title', { opacity: 0 }, 0); tl.to('#frame-hook', { opacity: 0, duration: 0.4 }, ${HOOK_SECS}); tl.to('#frame-title', { opacity: 1, duration: 0.4 }, ${HOOK_SECS + 0.2});\n` : ''}  tl.fromTo('#frame-pill', { scale: 1 }, { scale: 1.08, duration: 0.25, yoyo: true, repeat: 1, ease: 'sine.inOut' }, 0.4);
  window.__timelines['frame'] = tl;
</script>
</template>
`;
// reference-style frame (ep.frame === 'stripes'): grey diagonal stripes above, orange below,
// a white title pill over the scene and a white PART pill under it
const STRIPES = ep.frame === 'stripes';
const frameStripes = `<template>
<style>
  @font-face { font-family: 'Luckiest Guy'; src: url('assets/fonts/LuckiestGuy.ttf') format('truetype'); }
  #root { position: absolute; inset: 0; }
  #fs-top { position: absolute; left: 0; top: 0; width: 1080px; height: ${PANEL_TOP}px; background: repeating-linear-gradient(-32deg, #3A3A3E 0 26px, #8E8E94 26px 36px, #55555B 36px 62px, #C9C9CE 62px 68px); }
  #fs-bot { position: absolute; left: 0; top: ${PANEL_TOP + PANEL_H}px; width: 1080px; bottom: 0; background: repeating-linear-gradient(-32deg, #F07A2C 0 34px, #FFB070 34px 40px, #E3661B 40px 70px, #D9D9DE 70px 78px); }
  #fs-title { position: absolute; left: 60px; width: 960px; top: ${PANEL_TOP - 190}px; height: 160px; display: flex; align-items: center; justify-content: center; }
  #fs-title span { background: #fff; border-radius: 48px; padding: 22px 42px; font: italic 900 50px/1.12 Nunito, sans-serif; color: #111; text-align: center; text-wrap: balance; box-shadow: 0 8px 0 rgba(0,0,0,.25); }
  #fs-part { position: absolute; left: 0; width: 1080px; top: ${PANEL_TOP + PANEL_H + 46}px; display: flex; justify-content: center; }
  #fs-part span { background: #fff; border-radius: 99px; padding: 12px 40px; font: 800 40px/1 Nunito, sans-serif; color: #111; box-shadow: 0 6px 0 rgba(0,0,0,.25); }
</style>
<div id="root" data-composition-id="frame" data-width="1080" data-height="1920">
  <div id="fs-top"></div><div id="fs-bot"></div>
  <div id="fs-title"><span>${esc(ep.screenTitle || ep.title)}</span></div>
  <div id="fs-part"${LONG ? ' style="display:none"' : ''}><span>Part ${partNo}</span></div>
</div>
<script>
  const tl = gsap.timeline({ paused: true });
  window.__timelines['frame'] = tl;
</script>
</template>
`;
writeFileSync(join(out, 'compositions', 'frame.html'), STRIPES ? frameStripes : frame);
writeFileSync(join(out, 'frame.json'), JSON.stringify({ style: STRIPES ? 'stripes' : 'paper', nextCard: ep.nextCard !== false, partLength: ep.partLength || null }));

const mark = `<template>
<style>
  #root { position: absolute; inset: 0; pointer-events: none; }
  #mark-tag { position: absolute; top: ${PANEL_TOP + 16}px; right: 18px; font: 900 24px/1 Nunito, sans-serif; color: #fff; -webkit-text-stroke: 4px ${PLUM}; paint-order: stroke fill; opacity: .5; white-space: nowrap; }
</style>
<div id="root" data-composition-id="mark" data-width="1080" data-height="1920" data-no-timeline>
  <div id="mark-tag" data-layout-ignore>${esc(HANDLE)}</div>
</div>
</template>
`;
writeFileSync(join(out, 'compositions', 'mark.html'), mark);
for (const s of scenes) buildScene(s);

// ---------- root ----------
let hosts = '', audio = '';
for (const s of scenes) hosts += `    <div id="${s.id}" data-composition-id="${s.id}" data-composition-src="compositions/${s.id}.html" data-start="${s.at}" data-duration="${s.duration}" data-track-index="1" data-track-kind="graphics" data-width="1080" data-height="1920" style="z-index: 2"></div>\n`;
for (const s of scenes) for (const b of s.beats) if (b.line) {
  copyFileSync(join(epDir, 'build/vo', b.line.file), join(out, 'assets/vo', b.line.file));
  audio += `    <audio id="vo-${b.line.id}" class="clip" src="assets/vo/${b.line.file}" data-start="${r3(s.at + b.line.start)}" data-duration="${r3(b.line.dur)}" data-track-index="2" data-volume="1"></audio>\n`;
}
// sound effects (beat sfx: 'click' | { name, delay, volume } | [...]) and an ambience bed (ep.ambience)
const probe = (f) => parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString());
let sfx = '', sfxN = 0, songCredit = null; const sfxCredits = [];
const blackAbs = (() => { for (const s of scenes) for (const b of s.beats) if (b.black) return r3(s.at + b.start); return null; })();
mkdirSync(join(out, 'assets/sfx'), { recursive: true });
const REAL = existsSync(join(ROOT, 'sfx/real/index.json')) ? JSON.parse(readFileSync(join(ROOT, 'sfx/real/index.json'), 'utf8')) : {};
// hit = the moment in the action (seconds after it starts) the sound's loudest point should land on
const ACT_SFX = {
  knock: [0.42, 0.72, 1.0].map((d) => ({ name: 'knock', hit: d, volume: 0.9 })),
  flinch: [{ name: 'whoosh', hit: 0.1, volume: 0.5 }],
  jump: [{ name: 'whoosh', hit: 0.3, volume: 0.5 }],
  facepalm: [{ name: 'facepalm', hit: 0.35, volume: 0.8 }],
  sneeze: [{ name: 'whoosh', hit: 0.66, volume: 0.6 }], // the sneeze itself is narrated, never played (owner's rule)
};
const female = (key) => /^(af|bf)_/.test(((ep.voices || {})[(ep.cast[key] || {}).as || key] || {}).kokoro || '');
const actSfx = (b) => Object.entries(b.act || {}).flatMap(([who, v]) => {
  const k = typeof v === 'string' ? v : v.kind, d = (typeof v === 'object' && v.delay) || 0;
  return (ACT_SFX[k] || []).map((e) => {
    let name = e.name;
    if (name === 'sneeze' || name === 'gasp') name += female(who) ? '_f' : '_m';
    const peak = (REAL[name] || {}).peak || 0;
    return { name, volume: e.volume, delay: d + e.hit - peak }; // may start before the beat so the peak lands on the hit
  });
});
// reactions you can see are reactions you can hear: a face that starts laughing plays a laugh, a shocked face a gasp
const faceSfx = () => []; // owner's rule: vocal effects (laughs, gasps, snores) are narrated ("She laughs."), never played
for (const s of scenes) for (const b of s.beats) for (const e of [].concat(b.sfx || [], actSfx(b), b.quiet ? [] : faceSfx(b), b.rewind ? [{ name: 'rewind', volume: 0.7 }] : [], b.cup === 'spill' ? [{ name: 'splash', delay: 0.1, volume: 0.7 }] : [], b.door ? [{ name: 'door', delay: (b.door.delay || 0), volume: 0.6 }] : [])) {
  const c = typeof e === 'string' ? { name: e } : e;
  const alias = { door: 'door_open' }[c.name] || c.name;
  const src = existsSync(join(ROOT, 'sfx/real', alias + '.m4a')) ? join(ROOT, 'sfx/real', alias + '.m4a') : join(ROOT, 'sfx', c.name + '.m4a');
  if (REAL[alias] && REAL[alias].credit && !sfxCredits.includes(REAL[alias].credit)) sfxCredits.push(REAL[alias].credit);
  if (!existsSync(src)) throw new Error(`unknown sfx "${c.name}" (see sfx/ and tools/make_sfx.py)`);
  copyFileSync(src, join(out, 'assets/sfx', c.name + '.m4a'));
  const t0 = r3(Math.max(0, s.at + b.start + (c.delay || 0))), d = r3(Math.min(probe(src), TOTAL - t0));
  if (d > 0.05) sfx += `    <audio id="sfx-${sfxN}" class="clip" src="assets/sfx/${c.name}.m4a" data-start="${t0}" data-duration="${d}" data-track-index="${20 + sfxN}" data-volume="${c.volume || 0.8}"></audio>\n`;
  sfxN++;
}
// cafe song (ep.song = { file, volume }): every `song: true` beat restarts it from the top
if (ep.song) {
  const marks = []; for (const s of scenes) for (const b of s.beats) if (b.song !== undefined) marks.push({ t: r3(s.at + b.start), on: !!b.song });
  const src = join(ROOT, 'music/kevin-macleod', ep.song.file), dst = join(out, 'assets/music', 'song.m4a');
  mkdirSync(join(out, 'assets/music'), { recursive: true });
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', src, '-vn', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '48000', '-c:a', 'aac', '-b:a', '160k', dst]);
  marks.forEach((m, i) => { if (!m.on) return; const endT = marks[i + 1] ? marks[i + 1].t : TOTAL; sfx += `    <audio id="song-${i}" class="clip" src="assets/music/song.m4a" data-start="${m.t}" data-duration="${r3(endT - m.t)}" data-track-index="${60 + i}" data-volume="${ep.song.volume || 0.3}" data-fade-in="0.05" data-fade-out="0.1"></audio>\n`; });
  const cdb = JSON.parse(readFileSync(join(ROOT, 'music/kevin-macleod/CREDITS.json'), 'utf8')); if (cdb[ep.song.file]) songCredit = cdb[ep.song.file].credit;
}
// ambience: { file, volume (loud intro), duck (level once people talk; 0 = silent), credit }
if (ep.ambience) {
  const A = ep.ambience, src = join(ROOT, 'sfx', A.file + '.m4a'); copyFileSync(src, join(out, 'assets/sfx', A.file + '.m4a'));
  const len = probe(src), firstLine = (() => { for (const s of scenes) for (const b of s.beats) if (b.line) return r3(s.at + b.line.start); return TOTAL; })();
  const duckAt = Math.min(firstLine, TOTAL), endAt = blackAbs !== null ? blackAbs + 0.6 : TOTAL;
  sfx += `    <audio id="amb" class="clip" src="assets/sfx/${A.file}.m4a" data-start="0" data-duration="${r3(Math.min(duckAt + 0.6, len))}" data-track-index="9" data-volume="${A.volume || 0.5}" data-fade-in="0.2" data-fade-out="1.0"></audio>\n`;
  if (A.duck > 0 && endAt > duckAt + 1) sfx += `    <audio id="amb2" class="clip" src="assets/sfx/${A.file}.m4a" data-start="${r3(duckAt)}" data-duration="${r3(Math.min(endAt - duckAt, len - duckAt))}" data-media-start="${r3(duckAt)}" data-track-index="8" data-volume="${A.duck}" data-fade-in="1.0" data-fade-out="${r3(Math.min(1.0, endAt - duckAt - 0.5))}"></audio>\n`;
}
// background music: loudness-matched copies, placed over scene ranges
let music = '';
const credits = [];
mkdirSync(join(out, 'assets/music'), { recursive: true });
const creditsDb = JSON.parse(readFileSync(join(ROOT, 'music/kevin-macleod/CREDITS.json'), 'utf8'));
(((ep.music || {})[part]) || []).forEach((m, k) => {
  const a = scenes.find((s) => s.id === m.from), b = scenes.find((s) => s.id === m.to);
  const start = Math.max(0, r3(a.at - (m.lead || 0) + (m.delay || 0)));
  let endT = m.until !== undefined ? r3(b.at + m.until) : k === ((ep.music[part]).length - 1) ? TOTAL : r3(b.at + b.duration + 0.6);
  if (m.cutAtBlack && blackAbs !== null) endT = Math.min(endT, blackAbs); // hard cut to black: music stops dead
  const dst = join(out, 'assets/music', m.file.replace(/\.mp3$/, '.m4a'));
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', join(ROOT, 'music/kevin-macleod', m.file), '-vn', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', dst]);
  music += `    <audio id="bgm-${k}" class="clip" src="assets/music/${m.file.replace(/\.mp3$/, '.m4a')}" data-start="${start}" data-duration="${r3(Math.min(endT, TOTAL) - start)}" data-media-start="${m.mediaStart || 0}" data-track-index="${k % 2 ? 6 : 4}" data-volume="${m.volume}" data-fade-in="${m.fadeIn}" data-fade-out="${m.fadeOut}"></audio>\n`;
  if (creditsDb[m.file]) credits.push(creditsDb[m.file].credit);
});
if (ep.ambience && ep.ambience.credit) credits.push(ep.ambience.credit);
if (songCredit && !credits.includes(songCredit)) credits.push(songCredit);
for (const c of sfxCredits) credits.push(c);
writeFileSync(join(out, 'credits.txt'), credits.join('\n') + '\n');

const index = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>${esc(ep.id)} · ${esc(part)}</title>
    <script src="assets/lib/gsap.min.js"></script>
    <script src="assets/lib/three.min.js"></script>
    <script src="assets/lib/rig.js"></script>
    <script src="assets/lib/rig2.js"></script>
    <script src="assets/lib/stage.js"></script>
    <style> html, body { margin: 0; background: #FDE7EC; } </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${TOTAL}" data-width="1080" data-height="1920">
    <div id="frame" data-composition-id="frame" data-composition-src="compositions/frame.html" data-start="0" data-duration="${TOTAL}" data-track-index="0" data-track-kind="graphics" data-width="1080" data-height="1920" style="z-index: 1"></div>
    <div id="mark" data-composition-id="mark" data-composition-src="compositions/mark.html" data-start="0" data-duration="${TOTAL}" data-track-index="5" data-track-kind="graphics" data-width="1080" data-height="1920" style="z-index: 3"></div>
${hosts}${audio}${music}${sfx}    </div>
    <script>
      window.__timelines = window.__timelines || {};
      window.__timelines["main"] = gsap.timeline({ paused: true });
    </script>
  </body>
</html>
`;
writeFileSync(join(out, 'index.html'), index);
writeFileSync(join(out, 'timing.json'), JSON.stringify(scenes.map((s) => ({ id: s.id, at: s.at, duration: s.duration, beats: s.beats.map((b) => ({ start: r3(s.at + b.start), dur: r3(b.dur), say: b.say, text: b.text, cliff: b.cliff || undefined })) })), null, 1));
console.log(`built ${out}: ${scenes.length} scenes, ${TOTAL}s`);
for (const s of scenes) console.log(`  ${s.id.padEnd(10)} @${s.at.toFixed(2).padStart(6)}s  ${s.duration.toFixed(2)}s`);
