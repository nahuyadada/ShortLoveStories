// Builds a HyperFrames project for one part of an episode.
// Usage: node tools/build-episode.mjs episodes/001-the-promise/episode.mjs part1
// Reads  episodes/<id>/build/vo/manifest.json (from tools/voices.py)
// Writes episodes/<id>/build/<part>/ (index.html, compositions/, assets/)
import { pathToFileURL } from 'node:url';
import { resolve, join, dirname } from 'node:path';
import { mkdirSync, writeFileSync, readFileSync, copyFileSync, existsSync } from 'node:fs';
import { sketchbook, notebook, contract, chart, book } from '../engine/overlays.js';
import { execFileSync } from 'node:child_process';

const [specPath, part = 'part1'] = process.argv.slice(2);
const ep = (await import(pathToFileURL(resolve(specPath)).href)).default;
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
copyFileSync(join(ROOT, 'engine/fonts/PatrickHand.woff2'), join(out, 'assets/fonts/PatrickHand.woff2'));

const PRE = 0.04, POST = 0.16, POST_NARRATOR = 0.24;
const PANEL_TOP = 556, PANEL_H = 608;
const PLUM = '#2A2433', PINK = '#E0566F';
const HANDLE = ep.handle || '@ShortyRom';
const SPEAKER_COLORS = { leo: '#2F5D50', mira: '#E0566F', theo: '#C98A12', teacher: '#5B6F8C', kidleo: '#2F5D50', kidmira: '#E0566F' };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const r3 = (v) => Math.round(v * 1000) / 1000;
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
      line = { id, start: start + PRE, dur: m.duration, speaker: b.say, text: b.text, env: m.env, file: m.file };
    } else dur = b.hold;
    t += dur;
    return { ...b, i, start, dur, line };
  });
  return { ...scene, beats, duration: r3(t) };
});
// Every part must run at least MIN_PART seconds (TikTok Creator Rewards only pays on videos over 1 minute).
const MIN_PART = 65, MAX_PART = 120; // every part 1:00-2:00 (owner's rule; 65 s keeps it safely over TikTok's 1-minute line)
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
  const track = { set: s.set, mood: s.mood, width: 1080, height: PANEL_H, camera: [], actors: {}, props: {}, counter: null };
  // camera
  let lastShot = null;
  for (const b of s.beats) if (b.shot && (b.shot !== lastShot || b.cut)) { track.camera.push({ t: r3(b.start), shot: b.shot, cut: !!b.cut || lastShot === null }); lastShot = b.shot; }
  // actors
  for (const [key, p] of Object.entries(s.actors || {})) {
    const a = { kit: ep.cast[key].kit, pos: [{ t: 0, x: p.x, z: p.z }], faces: [], poses: [], talk: [], hide: [], bus: [], timer: p.timer !== undefined ? [timerKey(0, p.timer)] : [] };
    let lastFace = null, lastPose = null;
    let hiddenFrom = p.hidden ? 0 : null;
    s.beats.forEach((b, bi) => {
      const face = b.face && b.face[key];
      if (face && face !== lastFace) { a.faces.push({ t: r3(b.start), expr: face }); lastFace = face; }
      const pose = b.pose && b.pose[key];
      if (pose && pose !== lastPose) { a.poses.push({ t: r3(b.start), pose }); lastPose = pose; }
      if (b.move && b.move[key]) { const m = b.move[key]; a.pos.push({ t: r3(b.start), x: m.x, z: m.z, dur: m.dur }); }
      if (b.line && b.line.speaker === key) a.talk.push({ t0: r3(b.line.start), t1: r3(b.line.start + b.line.dur), env: b.line.env });
      if (hiddenFrom !== null && ((b.show && b.show.includes(key)) || b.onBus === key)) { a.hide.push([r3(hiddenFrom), r3(b.start)]); hiddenFrom = null; }
      if (b.hide && b.hide.includes(key) && hiddenFrom === null) hiddenFrom = b.start;
      if (b.onBus === key) a.bus.push([r3(b.start), r3(end + 1)]);
      if (b.timer && b.timer[key] !== undefined) a.timer.push(timerKey(r3(b.start + (b.timerDelay || 0)), b.timer[key]));
    });
    if (hiddenFrom !== null) a.hide.push([r3(hiddenFrom), r3(end + 1)]);
    if (!a.faces.length || a.faces[0].t > 0) a.faces.unshift({ t: -9, expr: (a.faces[0] && a.faces[0].t <= 0.01) ? a.faces[0].expr : 'neutral' });
    track.actors[key] = a;
  }
  // props
  if (s.props && s.props.bus) track.props.bus = s.props.bus.map((k) => ({ ...k }));
  for (const b of s.beats) {
    if (b.busLeaves) (track.props.bus = track.props.bus || []).push({ t: r3(b.start + 0.7), x: -14, dur: 3.2 });
    if (b.board) (track.props.board = track.props.board || []).push({ t: r3(b.start), v: b.board });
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
  for (const b of s.beats) if (b.line) {
    const cs = chunks(b.line.text);
    const total = cs.reduce((n, c) => n + c.length, 0);
    let t = b.line.start;
    cs.forEach((c, k) => {
      const d = k === cs.length - 1 ? b.line.start + b.line.dur + 0.25 - t : (b.line.dur * c.length) / total;
      const id = `${sid}-cap${ci++}`;
      const who = b.line.speaker;
      const pill = who === 'narrator' ? '' : `<span class="pill" style="background:${SPEAKER_COLORS[who] || PLUM}">${esc(ep.speakers[who] || who)}</span>`;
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
    const ART = { chart: () => chart(), book: () => book(), notebook: () => notebook(), sketchbook: () => sketchbook(), contract: () => contract({ ...(ep.contract || {}), glow: false }), contractGlow: () => contract({ ...(ep.contract || {}), glow: true }) };
    if (!ART[o.kind]) throw new Error(`scene ${sid}: unknown overlay "${o.kind}" (have ${Object.keys(ART).join(', ')})`);
    const art = ART[o.kind]();
    html += `<div id="${id}" class="clip ov" data-start="${r3(o.start)}" data-duration="${r3(o.end - o.start)}" data-track-index="2" data-layout-allow-overflow><div class="ov-in" id="${id}-in">${art}</div></div>\n`;
    tweens += `tl.fromTo('#${id}-in', { y: 60, rotation: -4, opacity: 0 }, { y: 0, rotation: -1.5, opacity: 1, duration: 0.45, ease: 'back.out(1.4)' }, ${r3(o.start)});\n`;
    if (o.kind === 'contractGlow') tweens += `tl.fromTo('#${id}-in svg', { scale: 1 }, { scale: 1.035, duration: 0.3, yoyo: true, repeat: ${Math.max(1, Math.floor((o.end - o.start) / 0.6) * 2 - 1)}, ease: 'sine.inOut' }, ${r3(o.start + 0.45)});\n`;
  });
  // labels, title stamps, end card
  s.beats.forEach((b, k) => {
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
      html += `<div id="${id}" class="clip endcard" data-start="${r3(b.start + 0.5)}" data-duration="${r3(end - b.start - 0.5)}" data-track-index="2"><div class="end-in" id="${id}-in"><div class="end-line">${esc(b.endCard.line)}</div><div class="end-next">${esc(b.endCard.next)}</div><div class="end-handle">${esc(HANDLE)}</div></div></div>\n`;
      tweens += `tl.fromTo('#${id}-in', { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: 'power3.out' }, ${r3(b.start + 0.5)});\n`;
      tweens += `tl.fromTo('#${id}-in .end-next', { scale: 1 }, { scale: 1.08, duration: 0.35, yoyo: true, repeat: 1, ease: 'sine.inOut' }, ${r3(b.start + 1.3)});\n`;
    }
  });
  if (track.counter) {
    const c = track.counter;
    const cls = c.show > 0 ? `clip` : '';
    const attrs = c.show > 0 ? ` data-start="${c.show}" data-duration="${r3(end - c.show)}" data-track-index="2"` : '';
    html += `<div id="${sid}-ctr" class="ctr ${cls}"${attrs}><div class="ctr-in" id="${sid}-ctr-in"><div class="ctr-lbl">${esc(c.label)}</div><div class="ctr-num" id="${sid}-ctrn">${c.texts.length ? esc(c.texts[0].text) : Number(c.base).toLocaleString('en-US')}</div><div class="ctr-tag" data-layout-ignore>${esc(HANDLE)}</div></div></div>\n`;
    if (c.show > 0) tweens += `tl.fromTo('#${sid}-ctr-in', { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.3, ease: 'back.out(2)' }, ${c.show});\n`;
    for (const r of c.rolls) tweens += `tl.fromTo('#${sid}-ctrn', { scale: 1 }, { scale: 1.18, duration: 0.18, yoyo: true, repeat: 1, ease: 'sine.inOut' }, ${r3(r.t + r.dur - 0.1)});\n`;
  }
  const sepia = s.mood === 'sepia' ? `<div id="${sid}-sepia" class="sepia"></div>` : '';

  const doc = `<template>
<style>
  @font-face { font-family: 'Patrick Hand'; src: url('assets/fonts/PatrickHand.woff2') format('woff2'); }
  #root { position: absolute; inset: 0; }
  #${sid}-panel { position: absolute; left: 0; top: ${PANEL_TOP}px; width: 1080px; height: ${PANEL_H}px; overflow: hidden; background: #E9DCC8; }
  #${sid}-canvas { position: absolute; inset: 0; width: 1080px; height: ${PANEL_H}px; display: block; }
  #${sid}-panel .sepia { position: absolute; inset: 0; background: radial-gradient(ellipse at center, rgba(255,226,170,0) 40%, rgba(110,64,26,.55) 100%), linear-gradient(rgba(222,170,104,.42), rgba(222,170,104,.42)); mix-blend-mode: multiply; }
  #${sid}-panel .cap { position: absolute; z-index: 8; left: 130px; width: 760px; top: ${P(1018)}px; height: 130px; display: flex; align-items: flex-end; justify-content: center; }
  #${sid}-panel .cap-in { display: flex; flex-direction: column; align-items: center; gap: 6px; text-align: center; }
  #${sid}-panel .cap .txt { font: 900 40px/1.12 Nunito, sans-serif; color: #fff; -webkit-text-stroke: 9px ${PLUM}; paint-order: stroke fill; text-wrap: balance; }
  #${sid}-panel .cap.narr .txt { font-style: italic; color: #FFF3D6; }
  #${sid}-panel .pill { font: 900 28px/1 Nunito, sans-serif; color: #fff; padding: 6px 14px 7px; border-radius: 99px; border: 3px solid ${PLUM}; letter-spacing: .04em; text-transform: uppercase; }
  #${sid}-panel .ctr { position: absolute; left: 132px; top: 22px; }
  #${sid}-panel .ctr-in { background: #FFF6E8; border: 4px solid ${PLUM}; border-radius: 12px; padding: 10px 18px 6px; box-shadow: 4px 5px 0 ${PLUM}; text-align: center; width: 330px; }
  #${sid}-panel .ctr-lbl { font: 900 28px/1.05 Nunito, sans-serif; color: ${PLUM}; }
  #${sid}-panel .ctr-tag { font: 800 17px/1 Nunito, sans-serif; color: ${PLUM}; opacity: .55; margin-top: 4px; letter-spacing: .04em; }
  #${sid}-panel .ctr-num { display: block; white-space: nowrap; font: 900 52px/1.05 Nunito, sans-serif; color: ${PINK}; font-variant-numeric: tabular-nums; }
  #${sid}-panel .lab { position: absolute; left: 680px; top: 30px; }
  #${sid}-panel .lab-in { font: 900 30px/1 Nunito, sans-serif; color: #fff; background: ${PINK}; border: 4px solid ${PLUM}; border-radius: 12px; padding: 10px 18px; box-shadow: 4px 5px 0 ${PLUM}; }
  #${sid}-panel .stamp { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; }
  #${sid}-panel .stamp-in { font: 900 58px/1.05 Nunito, sans-serif; color: ${PINK}; border: 8px solid ${PINK}; border-radius: 16px; padding: 14px 26px; background: rgba(255,246,232,.9); text-align: center; max-width: 700px; transform-origin: center; }
  #${sid}-panel .ov { position: absolute; inset: 0; background: rgba(42,36,51,.42); display: flex; align-items: flex-start; justify-content: center; padding-top: 22px; z-index: 5; }
  #${sid}-panel .ov-in { width: 640px; }
  #${sid}-panel .ov-in svg { width: 100%; height: auto; display: block; filter: drop-shadow(8px 10px 0 rgba(42,36,51,.5)); }
  #${sid}-panel .endcard { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(42,36,51,0) 15%, rgba(42,36,51,.86) 70%); display: flex; align-items: flex-end; justify-content: center; }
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
</div>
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
const frame = `<template>
<style>
  #root { position: absolute; inset: 0; }
  #frame-bg { position: absolute; inset: 0; background-color: #FDE7EC; background-image: repeating-linear-gradient(180deg, rgba(0,0,0,0) 0 46px, #F3C5D0 46px 48px); }
  #frame-margin { position: absolute; top: 0; bottom: 0; left: 84px; width: 3px; background: #EE98AC; }
  #frame-part { position: absolute; top: 282px; left: 0; width: 1080px; display: flex; justify-content: center; }
  #frame-pill { font: 900 34px/1 Nunito, sans-serif; color: #fff; background: ${PINK}; border: 5px solid ${PLUM}; border-radius: 99px; padding: 10px 30px 12px; box-shadow: 4px 5px 0 ${PLUM}; letter-spacing: .06em; }
  #frame-title { position: absolute; top: 352px; left: 132px; width: 750px; text-align: center; font: 900 42px/1.1 Nunito, sans-serif; color: #fff; -webkit-text-stroke: 10px ${PLUM}; paint-order: stroke fill; text-transform: uppercase; text-wrap: balance; }
  #frame-bar1, #frame-bar2 { position: absolute; left: 0; width: 1080px; height: 7px; background: ${PLUM}; }
  #frame-bar1 { top: ${PANEL_TOP - 7}px; } #frame-bar2 { top: ${PANEL_TOP + PANEL_H}px; }
  #frame-handle { position: absolute; top: ${PANEL_TOP + PANEL_H + 44}px; left: 0; width: 1080px; display: flex; justify-content: center; }
  #frame-handle-in { font: 900 38px/1 Nunito, sans-serif; color: ${PLUM}; background: #FFF6E8; border: 4px solid ${PLUM}; border-radius: 99px; padding: 10px 26px 12px; box-shadow: 4px 5px 0 ${PLUM}; }
  #frame-shadow { position: absolute; left: 0; width: 1080px; top: ${PANEL_TOP + PANEL_H + 7}px; height: 12px; background: rgba(42,36,51,.14); }
</style>
<div id="root" data-composition-id="frame" data-width="1080" data-height="1920">
  <div id="frame-bg"></div><div id="frame-margin"></div>
  <div id="frame-part"><div id="frame-pill">PART ${partNo}</div></div>
  <div id="frame-title">${esc(ep.screenTitle || ep.title)}</div>
  <div id="frame-bar1"></div><div id="frame-bar2"></div><div id="frame-shadow"></div>
  <div id="frame-handle"><div id="frame-handle-in">♡ ${esc(HANDLE)}</div></div>
</div>
<script>
  const tl = gsap.timeline({ paused: true });
  tl.fromTo('#frame-pill', { scale: 1 }, { scale: 1.08, duration: 0.25, yoyo: true, repeat: 1, ease: 'sine.inOut' }, 0.4);
  window.__timelines['frame'] = tl;
</script>
</template>
`;
writeFileSync(join(out, 'compositions', 'frame.html'), frame);

const tileSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="380" height="190"><text x="190" y="105" text-anchor="middle" transform="rotate(-18 190 95)" font-family="Nunito, sans-serif" font-weight="900" font-size="34" fill="#ffffff" fill-opacity=".10" stroke="${PLUM}" stroke-opacity=".08" stroke-width="2">${HANDLE}</text></svg>`;
// edge slots only: clear of faces (centre), the counter (top-left), tags (top-right) and captions (bottom)
const SLOTS = [[820, 132], [36, 262], [800, 336], [36, 410], [820, 244], [36, 336]];
const SLOT = 3.2;
let markEnd = TOTAL;
for (const sc of scenes) for (const b of sc.beats) if (b.endCard) markEnd = Math.min(markEnd, r3(sc.at + b.start + 0.4));
const nSlots = Math.ceil(markEnd / SLOT);
let markTweens = '';
for (let k = 0; k < nSlots; k++) {
  const [x, y] = SLOTS[k % SLOTS.length], t = r3(k * SLOT), d = r3(Math.max(0.05, Math.min(SLOT, markEnd - t)));
  const ir = k === 0 ? '' : ', immediateRender: false';
  markTweens += `  tl.fromTo('#mark-float', { x: ${x}, y: ${PANEL_TOP + y} }, { x: ${x + 34}, y: ${PANEL_TOP + y - 12}, duration: ${d}, ease: 'none'${ir} }, ${t});\n`;
  markTweens += `  tl.fromTo('#mark-float-in', { opacity: 0 }, { opacity: 0.62, duration: 0.3, ease: 'sine.out'${ir} }, ${t});\n`;
}
const mark = `<template>
<style>
  #root { position: absolute; inset: 0; pointer-events: none; }
  #mark-tile { position: absolute; left: 0; top: ${PANEL_TOP}px; width: 1080px; height: ${PANEL_H}px; background-image: url("data:image/svg+xml;utf8,${encodeURIComponent(tileSvg)}"); background-repeat: repeat; }
  #mark-float { position: absolute; left: 0; top: 0; }
  #mark-float-in { font: 900 32px/1 Nunito, sans-serif; color: #fff; -webkit-text-stroke: 6px ${PLUM}; paint-order: stroke fill; white-space: nowrap; }
</style>
<div id="root" data-composition-id="mark" data-width="1080" data-height="1920">
  <div id="mark-tile" data-layout-ignore></div>
  <div id="mark-float" data-layout-ignore><div id="mark-float-in">♡ ${esc(HANDLE)}</div></div>
</div>
<script>
  const tl = gsap.timeline({ paused: true });
${markTweens}  tl.to('#mark-float-in', { opacity: 0, duration: 0.25 }, ${markEnd});
  window.__timelines['mark'] = tl;
</script>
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
// background music: loudness-matched copies, placed over scene ranges
let music = '';
const credits = [];
mkdirSync(join(out, 'assets/music'), { recursive: true });
const creditsDb = JSON.parse(readFileSync(join(ROOT, 'music/kevin-macleod/CREDITS.json'), 'utf8'));
(((ep.music || {})[part]) || []).forEach((m, k) => {
  const a = scenes.find((s) => s.id === m.from), b = scenes.find((s) => s.id === m.to);
  const start = Math.max(0, r3(a.at - (m.lead || 0)));
  const endT = k === ((ep.music[part]).length - 1) ? TOTAL : r3(b.at + b.duration + 0.6);
  const dst = join(out, 'assets/music', m.file.replace(/\.mp3$/, '.m4a'));
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', join(ROOT, 'music/kevin-macleod', m.file), '-vn', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', dst]);
  music += `    <audio id="bgm-${k}" class="clip" src="assets/music/${m.file.replace(/\.mp3$/, '.m4a')}" data-start="${start}" data-duration="${r3(Math.min(endT, TOTAL) - start)}" data-media-start="${m.mediaStart || 0}" data-track-index="${k % 2 ? 6 : 4}" data-volume="${m.volume}" data-fade-in="${m.fadeIn}" data-fade-out="${m.fadeOut}"></audio>\n`;
  if (creditsDb[m.file]) credits.push(creditsDb[m.file].credit);
});
writeFileSync(join(out, 'credits.txt'), credits.join('\n') + '\n');

const index = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>${esc(ep.id)} · ${esc(part)}</title>
    <script src="assets/lib/gsap.min.js"></script>
    <script src="assets/lib/three.min.js"></script>
    <script src="assets/lib/rig.js"></script>
    <script src="assets/lib/stage.js"></script>
    <style> html, body { margin: 0; background: #FDE7EC; } </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${TOTAL}" data-width="1080" data-height="1920">
    <div id="frame" data-composition-id="frame" data-composition-src="compositions/frame.html" data-start="0" data-duration="${TOTAL}" data-track-index="0" data-track-kind="graphics" data-width="1080" data-height="1920" style="z-index: 1"></div>
    <div id="mark" data-composition-id="mark" data-composition-src="compositions/mark.html" data-start="0" data-duration="${TOTAL}" data-track-index="5" data-track-kind="graphics" data-width="1080" data-height="1920" style="z-index: 3"></div>
${hosts}${audio}${music}    </div>
    <script>
      window.__timelines = window.__timelines || {};
      window.__timelines["main"] = gsap.timeline({ paused: true });
    </script>
  </body>
</html>
`;
writeFileSync(join(out, 'index.html'), index);
writeFileSync(join(out, 'timing.json'), JSON.stringify(scenes.map((s) => ({ id: s.id, at: s.at, duration: s.duration, beats: s.beats.map((b) => ({ start: r3(s.at + b.start), dur: r3(b.dur), say: b.say, text: b.text })) })), null, 1));
console.log(`built ${out}: ${scenes.length} scenes, ${TOTAL}s`);
for (const s of scenes) console.log(`  ${s.id.padEnd(10)} @${s.at.toFixed(2).padStart(6)}s  ${s.duration.toFixed(2)}s`);
