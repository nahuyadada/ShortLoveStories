// Love Story Reels builder: one ~10-minute 16:9 YouTube master and 9:16 Shorts/Reels from the same episode.
//
//   node tools/build-episode.mjs reels/episodes/001-open-until-1015/episode.mjs master    -> build/master/
//   node tools/build-episode.mjs reels/episodes/001-open-until-1015/episode.mjs part-03   -> build/part-03/
//
// The episode (format: 'reels') has one `scenes` list (the master timeline) and a `segments` list that cuts it
// into 6-7 standalone parts. A part's 9:16 cut = its reelHook (3-5 s, never in the master) + its scenes
// + its cliffhangerSting (1-2 s title card, never in the master). Same voice files, same scenes, same music.
// Cast and voices come from reels/series/cast.mjs and are checked against it; locations from reels/series/locations.mjs.
import { pathToFileURL } from 'node:url';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdirSync, writeFileSync, readFileSync, copyFileSync, existsSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { r3, chunks, sceneTrack } from './scene-core.mjs';
import { phone, stickyNote, voicemail, chat, plasters, palm, fingertips, penMug } from '../../engine/overlays.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const PRE = 0.04, POST = 0.16, POST_THOUGHT = 0.24;
const PLUM = '#2A2433', PINK = '#E0566F', CREAM = '#FFF3D6';
export const MASTER_RANGE = [540, 660], SHORT_RANGE = [65, 110];
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const LAYOUTS = {
  // 16:9 YouTube master: the scene fills the frame
  master: { W: 1920, H: 1080, panel: { x: 0, y: 0, w: 1920, h: 1080 }, cardScale: 2.0, cap: { bottom: 64, width: 1400, font: 52, words: 10 }, label: { font: 34 }, mark: 24, overlayW: 860 },
  // 9:16 Short/Reel: a 4:5 scene panel between a title band (hook text) and a bottom band; responsive framing in stage.js
  short: { W: 1080, H: 1920, panel: { x: 0, y: 250, w: 1080, h: 1350 }, cardScale: 2.0, cap: { bottom: 120, width: 780, font: 50, words: 7 }, label: { font: 32 }, mark: 24, overlayW: 820 },
};

// ---------------------------------------------------------------- loading + checks
async function loadSeries(epDir) {
  const seriesDir = resolve(epDir, '../../series');
  const series = (await import(pathToFileURL(join(seriesDir, 'cast.mjs')).href)).default;
  const locs = (await import(pathToFileURL(join(seriesDir, 'locations.mjs')).href)).default;
  return { series, locs, seriesDir };
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export function parseRef(ref, scenes) {
  const [sid, bi] = String(ref).split(':');
  const si = scenes.findIndex((s) => s.id === sid);
  if (si < 0) throw new Error(`segment reference "${ref}": no scene "${sid}"`);
  const n = scenes[si].beats.length;
  const idx = bi === undefined || bi === 'end' ? (bi === 'end' ? n - 1 : 0) : Number(bi);
  if (!(idx >= 0 && idx < n)) throw new Error(`segment reference "${ref}": scene "${sid}" has beats 0-${n - 1}`);
  return { si, idx };
}

// Checks the consistency rules and resolves locations/marks. Returns { scenes, segments }.
export function normalize(ep, series, locs) {
  if (!same(ep.cast, series.cast)) throw new Error('episode cast differs from reels/series/cast.mjs. Characters are defined once, in the series cast; import it, never redefine or restyle them.');
  if (!same(ep.voices, series.voices)) throw new Error('episode voices differ from reels/series/cast.mjs. Voices are locked per character in the series cast.');
  for (const [k, c] of Object.entries(series.cast)) if (c.as) {
    const base = series.cast[c.as] || Object.values(series.cast).find((x) => !x.as && series.voices[c.as] && x === series.cast[c.as]);
    if (base && base.kit.hairColor !== c.kit.hairColor) throw new Error(`cast variant "${k}" changes ${c.as}'s hair colour`);
  }
  const ids = new Set();
  const scenes = ep.scenes.map((sc) => {
    if (ids.has(sc.id)) throw new Error(`duplicate scene id "${sc.id}"`); ids.add(sc.id);
    const L = locs.locations[sc.location];
    if (!L) throw new Error(`scene ${sc.id}: unknown location "${sc.location}" (see reels/series/locations.mjs)`);
    const mood = locs.lighting[sc.lighting || L.lighting];
    if (!mood) throw new Error(`scene ${sc.id}: unknown lighting "${sc.lighting}"`);
    const actors = {};
    for (const [key, v] of Object.entries(sc.actors || {})) {
      if (!ep.cast[key]) throw new Error(`scene ${sc.id}: "${key}" is not in the series cast`);
      if (v && v.kit) throw new Error(`scene ${sc.id}: "${key}" overrides its look; looks are locked in the series cast`);
      const spec = typeof v === 'string' ? { mark: v } : { ...v };
      if (spec.mark) { const m = L.marks[spec.mark]; if (!m) throw new Error(`scene ${sc.id}: location ${sc.location} has no mark "${spec.mark}" (have ${Object.keys(L.marks).join(', ')})`); Object.assign(spec, { ...m, ...v && typeof v === 'object' ? v : {} }); delete spec.mark; }
      if (spec.dx) { spec.x += spec.dx; delete spec.dx; }
      actors[key] = spec;
    }
    sc.beats.forEach((b, i) => {
      if (b.say && !ep.voices[b.say]) throw new Error(`scene ${sc.id}: speaker "${b.say}" has no voice in the series cast`);
      for (const f of ['face', 'pose', 'item', 'act', 'move']) for (const k of Object.keys(b[f] || {})) if (!actors[k]) throw new Error(`scene ${sc.id} beat ${i}: ${f} for "${k}", who is not in this scene`);
      for (const k of [...(b.hide || []), ...(b.show || [])]) if (!actors[k]) throw new Error(`scene ${sc.id} beat ${i}: hide/show "${k}", who is not in this scene`);
      if (b.move) for (const [k, m] of Object.entries(b.move)) if (typeof m === 'string' || m.mark) { const mk = L.marks[typeof m === 'string' ? m : m.mark]; if (!mk) throw new Error(`scene ${sc.id} beat ${i}: no mark "${m}"`); b.move[k] = { x: mk.x, z: mk.z, dur: (m && m.dur) || 1.2 }; }
    });
    return { ...sc, set: L.set, mood, actors, beats: sc.beats.map((b, i) => ({ ...b, _id: `${sc.id}-${i}` })) };
  });
  // segments: contiguous, scene-aligned, covering every scene once
  const segments = (ep.segments || []).map((g, k) => {
    const a = parseRef(g.startBeat, scenes), b = parseRef(g.endBeat, scenes);
    if (a.idx !== 0) throw new Error(`segment ${g.id}: startBeat must be the first beat of a scene ("${scenes[a.si].id}:0")`);
    if (b.idx !== scenes[b.si].beats.length - 1) throw new Error(`segment ${g.id}: endBeat must be the last beat of a scene ("${scenes[b.si].id}:end")`);
    if (b.si < a.si) throw new Error(`segment ${g.id}: ends before it starts`);
    if (k > 0 && !g.reelHook) throw new Error(`segment ${g.id}: parts 2-N need a reelHook (a 3-5 s cold open for the 9:16 cut)`);
    return { ...g, n: k + 1, from: a.si, to: b.si };
  });
  segments.forEach((g, k) => { if (g.from !== (k ? segments[k - 1].to + 1 : 0)) throw new Error(`segment ${g.id} must start right after the previous one`); });
  if (segments.length && segments[segments.length - 1].to !== scenes.length - 1) throw new Error('segments must cover every scene');
  return { scenes, segments };
}

// Every spoken line of the episode, once: master scenes + voiced reel hooks (for tools/voices.py).
// A hook (ep.coldOpen, or a segment's reelHook) as a list of beats:
//   { title, beats: [ { flash: 'scene:i', shot?, face?, hold? } | { say, text, at: 'scene:i', shot?, face? } | { hold, at } ], rewind: '18 MINUTES EARLIER', music? }
// Older forms still work: { flash: 'scene:i', hold } and { say, text, from: 'scene' }.
export function hookBeats(h, firstSceneId) {
  if (!h) return [];
  if (h.whatif && h.silent) return [{ hold: h.hold || 3.6, at: h.at || `${firstSceneId}:0`, shot: h.shot, face: h.face, whatif: h.whatif }];
  // spoken What-if: the narrator says the question while the scene acts it out
  //   { whatif, at: 'scene:beat', shot, face, say?: 'narrator', then: [ { frac: 0..1, shot?, cut?, face?, move?, act?, door?, show?, hide?, pose?, item?, sfx? } ] }
  if (h.whatif) return [{ say: h.say || 'narrator', text: h.whatif, at: h.at || `${firstSceneId}:0`, shot: h.shot, face: h.face, whatif: true, then: h.then || [], extra: h.beat || {} }];
  if (h.beats) return h.beats;
  if (h.flash) return [{ flash: h.flash, hold: h.hold }];
  if (h.say) return [{ say: h.say, text: h.text, at: `${h.from || firstSceneId}:0`, shot: h.shot, face: h.face, hold: h.hold }];
  return [];
}
// every hook as [prefix, spec, first scene id] (cold open first)
function allHooks(ep, scenes, segments) {
  const out = [];
  if (ep.coldOpen) out.push(['cold', ep.coldOpen, scenes[0].id]);
  for (const g of segments) if (g.reelHook && !(g.n === 1 && ep.coldOpen)) out.push([`hook-${g.id}`, g.reelHook, scenes[g.from].id]);
  return out;
}

export function allLines(ep, scenes, segments) {
  const lines = [];
  for (const s of scenes) for (const b of s.beats) if (b.say) lines.push({ id: b._id, speaker: b.say, text: b.text, voice: ep.voices[b.say] });
  for (const [prefix, h, first] of allHooks(ep, scenes, segments)) hookBeats(h, first).forEach((b, k) => { if (b.say) lines.push({ id: `${prefix}-${k}`, speaker: b.say, text: b.text, voice: ep.voices[b.say] }); });
  return lines;
}

// The scenes of a hook: one short scene per beat (state of the referenced moment), then the rewind card.
function hookScenes(h, prefix, scenes, firstSceneId) {
  const out = [];
  hookBeats(h, firstSceneId).forEach((hb, k) => {
    const ref = hb.flash || hb.at;
    if (!ref) throw new Error(`${prefix}: hook beat ${k} needs flash or at ('scene:beat')`);
    const { si, idx } = parseRef(ref, scenes);
    const sc = sceneAt(scenes[si], idx, `${prefix}-s${k}`);
    const b0 = sc.beats[0];
    const beat = hb.say ? { ...(hb.extra || {}), say: hb.say, text: hb.text, _id: `${prefix}-${k}`, shot: hb.shot || b0.shot, cut: true, face: { ...b0.face, ...(hb.face || {}) }, pose: { ...b0.pose, ...((hb.extra || {}).pose || {}) }, item: { ...b0.item, ...((hb.extra || {}).item || {}) }, overlay: hb.overlay, ...(hb.whatif === true ? { whatif: true, then: hb.then, gap: 0.35 } : {}) }
      : hb.text === undefined && !hb.flash ? { hold: hb.hold || 1.2, _id: `${prefix}-${k}`, shot: hb.shot || b0.shot, cut: true, face: { ...b0.face, ...(hb.face || {}) }, pose: b0.pose, item: b0.item }
      : { ...b0, shot: hb.shot || b0.shot, face: { ...b0.face, ...(hb.face || {}) } };
    if (hb.whatif) { beat.sfx = [{ name: 'whoosh', volume: 0.6 }, ...[].concat(beat.sfx || [])]; if (hb.whatif !== true) sc.hookTitle = hb.whatif; }
    sc.beats = [beat];
    if (hb.flash && hb.hold) sc.beats.push({ hold: hb.hold, _id: `${prefix}-${k}-hold` });
    sc.hook = true; out.push(sc);
  });
  if (h && h.rewind) out.push({ id: `${prefix}-rewind`, card: { line: h.rewind, kind: 'rewind' }, hook: true, beats: [{ hold: h.rewindHold || 1.4, _id: `${prefix}-rewind-0`, sfx: { name: 'rewind', volume: 0.7 } }] });
  return out;
}

// The state of a scene just before beat idx, as a one-scene clone that starts there (for flash-forward hooks).
function sceneAt(scene, idx, id) {
  const actors = JSON.parse(JSON.stringify(scene.actors));
  const carry = { face: {}, pose: {}, item: {} }, props = { ...(scene.props || {}) };
  let shot = null;
  for (let i = 0; i < idx; i++) {
    const b = scene.beats[i];
    for (const f of ['face', 'pose', 'item']) Object.assign(carry[f], b[f] || {});
    for (const [k, m] of Object.entries(b.move || {})) { actors[k].x = m.x; actors[k].z = m.z; }
    for (const k of b.hide || []) actors[k].hidden = true;
    for (const k of b.show || []) actors[k].hidden = false;
    for (const p of ['sign', 'clock', 'power', 'candles', 'blanket']) if (b[p] !== undefined) props[p] = typeof b[p] === 'object' && b[p] !== null ? (b[p].on ?? b[p].n) : b[p];
    if (b.shot) shot = b.shot;
  }
  const b = scene.beats[idx];
  const beat = { ...b, shot: b.shot || shot || 'wide', cut: true, face: { ...carry.face, ...(b.face || {}) }, pose: { ...carry.pose, ...(b.pose || {}) }, item: { ...carry.item, ...(b.item || {}) }, label: undefined, endCard: undefined, black: undefined };
  return { ...scene, id, actors, props, beats: [beat] };
}

// The scene list for one target. master = every scene; part-NN = hook + the segment's scenes + sting.
export function targetScenes(target, scenes, segments, ep = {}) {
  if (target === 'master') return { list: [...(ep.coldOpen ? hookScenes(ep.coldOpen, 'cold', scenes, scenes[0].id) : []), ...scenes.map((s) => ({ ...s, master: true }))], seg: null, hook: ep.coldOpen || null };
  const seg = segments.find((g) => g.id === target);
  if (!seg) throw new Error(`no segment "${target}" (have master, ${segments.map((g) => g.id).join(', ')})`);
  const h = seg.n === 1 && ep.coldOpen ? ep.coldOpen : seg.reelHook;
  const list = h ? hookScenes(h, seg.n === 1 && ep.coldOpen ? 'cold' : `hook-${seg.id}`, scenes, scenes[seg.from].id) : [];
  for (let i = seg.from; i <= seg.to; i++) list.push(scenes[i]);
  if (seg.cliffhangerSting) list.push({ id: `sting-${seg.id}`, sting: seg.cliffhangerSting, beats: [{ hold: seg.cliffhangerSting.hold || 1.6, _id: `sting-${seg.id}-0` }] });
  return { list, seg, hook: h || null };
}

// ---------------------------------------------------------------- timing
export function timeScenes(list, vo, ep) {
  let clock = 0;
  return list.map((sc) => {
    let t = 0;
    const beats = sc.beats.flatMap((b0) => {
      if (!(b0.say && b0.then && b0.then.length)) return [b0];
      const { then, ...b } = b0;
      return [{ ...b, _cues: then }, ...then.map((c) => ({ ...c, _cue: true }))];
    });
    let cueBase = null;
    const timed = beats.map((b, i) => {
      const start = t;
      let dur, line = null;
      if (b.say) {
        const m = vo[b._id];
        if (!m) throw new Error(`missing voice line ${b._id}; run the voice step (tools/voices.py)`);
        const thought = (ep.thoughts || []).includes(b.say);
        dur = PRE + m.duration + (b.gap != null ? b.gap : thought ? POST_THOUGHT : POST);
        line = { id: b._id, start: start + PRE, dur: m.duration, speaker: b.say, text: b.text, env: m.env, file: m.file };
        if (b._cues) {
          // the line's visual cues: the voiced beat ends at the first cue, each cue runs to the next one
          const full = dur, fr = b._cues.map((c) => Math.min(0.95, Math.max(0.05, c.frac)));
          cueBase = { start, full, fr, k: 0 };
          dur = full * fr[0];
        }
      } else if (b._cue) {
        const c = cueBase, k = c.k++;
        dur = c.full * ((k + 1 < c.fr.length ? c.fr[k + 1] : 1) - c.fr[k]);
      } else dur = b.hold;
      if (!(dur > 0)) throw new Error(`scene ${sc.id} beat ${i}: needs say or hold`);
      t += dur;
      const { _cues, _cue, frac, ...rest } = b;
      return { ...rest, i, start, dur, line };
    });
    const s = { ...sc, beats: timed, duration: r3(t), at: r3(clock) };
    clock += t;
    return s;
  });
}

// ---------------------------------------------------------------- compositions
function overlayArt(o, ep) {
  // overlay: 'note' | { kind: 'note', hidden: false } | a name from ep.overlays (whose own `kind` picks the art)
  const k = typeof o === 'string' ? { kind: o } : o;
  const base = (ep.overlays || {})[k.kind] || {}, kind = base.kind || k.kind, data = { ...base, ...k, kind };
  if (kind === 'note') return stickyNote(data);
  if (kind === 'voicemail') return voicemail(data);
  if (kind === 'phone') return phone(data);
  const ART = { chat, plasters, palm, fingertips, penMug };
  if (ART[kind]) return ART[kind](data);
  throw new Error(`unknown overlay "${k.kind}" (have note, voicemail, phone, ${Object.keys(ART).join(', ')}, or a name defined in ep.overlays)`);
}

function sceneHtml(s, ep, L, short) {
  const sid = s.id, end = s.duration, P = L.panel;
  const colors = ep.colors || {}, thoughts = ep.thoughts || [];
  let html = '', tweens = '';
  // captions (each line's last chunk lingers 0.25 s, but never past the next line's start)
  let ci = 0;
  const lineStarts = s.beats.filter((b) => b.line).map((b) => b.line.start);
  for (const b of s.beats) if (b.line && b.whatif) {
    const id = `${sid}-wi`, ws = b.line.text.split(/\s+/), total = ws.reduce((n, w) => n + w.length + 1, 0);
    let acc = 0;
    html += `<div id="${id}" class="clip whatif2" data-start="${r3(b.start)}" data-duration="${r3(end - b.start)}" data-track-index="3"><div class="wi-in" id="${id}-in">${ws.map((w, k) => `<span class="w" id="${id}-w${k}">${esc(w)}</span>`).join(' ')}</div></div>\n`;
    tweens += `tl.fromTo('#${id}-in', { scale: 1.15, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.25, ease: 'back.out(1.8)' }, ${r3(b.start + 0.02)});\n`;
    ws.forEach((w, k) => {
      const t0 = b.line.start + (b.line.dur * acc) / total; acc += w.length + 1;
      tweens += `tl.to('#${id}-w${k}', { color: '${k === 0 || k === 1 ? '#FFD36E' : '#FFFFFF'}', duration: 0.12 }, ${r3(t0)});\n`;
    });
  }
  for (const b of s.beats) if (b.line && !b.whatif) {
    const nextStart = lineStarts.find((x) => x > b.line.start + 0.001) ?? end;
    const cs = chunks(b.line.text, L.cap.words), total = cs.reduce((n, c) => n + c.length, 0);
    let t = b.line.start;
    cs.forEach((c, k) => {
      const d = k === cs.length - 1 ? Math.min(b.line.start + b.line.dur + 0.25, nextStart - 0.02) - t : (b.line.dur * c.length) / total;
      const id = `${sid}-cap${ci++}`, who = b.line.speaker, th = thoughts.includes(who);
      const pill = th ? '' : `<span class="pill" style="background:${colors[who] || PLUM}">${esc((ep.speakers || {})[who] || who)}</span>`;
      html += `<div id="${id}" class="clip cap${th ? ' thought' : ''}" data-start="${r3(t)}" data-duration="${r3(Math.min(d, end - t))}" data-track-index="3"><div class="cap-in" id="${id}-in">${pill}<span class="txt">${esc(c)}</span></div></div>\n`;
      tweens += `tl.fromTo('#${id}-in', { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.16, ease: 'power2.out' }, ${r3(t)});\n`;
      t += d;
    });
  }
  // overlays (consecutive beats with the same overlay merge)
  const spans = [];
  for (const b of s.beats) if (b.overlay) {
    const key = JSON.stringify(b.overlay), last = spans[spans.length - 1];
    if (last && last.key === key && Math.abs(last.end - b.start) < 0.01) last.end = b.start + b.dur; else spans.push({ key, o: b.overlay, start: b.start, end: b.start + b.dur });
  }
  spans.forEach((o, k) => {
    const id = `${sid}-ov${k}`;
    html += `<div id="${id}" class="clip ov" data-start="${r3(o.start)}" data-duration="${r3(o.end - o.start)}" data-track-index="2" data-layout-allow-overflow><div class="ov-in" id="${id}-in">${overlayArt(o.o, ep)}</div></div>\n`;
    tweens += `tl.fromTo('#${id}-in', { y: 50, rotation: -3, opacity: 0 }, { y: 0, rotation: -1, opacity: 1, duration: 0.4, ease: 'back.out(1.4)' }, ${r3(o.start)});\n`;
  });
  // action tags, black, end card (master only)
  s.beats.forEach((b, k) => {
    if (b.black) html += `<div id="${sid}-blk${k}" class="clip blk" data-start="${r3(b.start)}" data-duration="${r3(end - b.start)}" data-track-index="2"></div>\n`;
    if (b.label) {
      const id = `${sid}-lab${k}`, nextLab = s.beats.slice(k + 1).find((x) => x.label);
      html += `<div id="${id}" class="clip lab" data-start="${r3(b.start)}" data-duration="${r3(Math.min(2.4, end - b.start, nextLab ? nextLab.start - b.start - 0.02 : 99))}" data-track-index="2"><div class="lab-in" id="${id}-in">${esc(b.label)}</div></div>\n`;
      tweens += `tl.fromTo('#${id}-in', { scale: 1.4, opacity: 0, rotation: -6 }, { scale: 1, opacity: 1, rotation: -2, duration: 0.22, ease: 'back.out(2.2)' }, ${r3(b.start)});\n`;
    }
    if (b.endCard && s.master) {
      const id = `${sid}-end`;
      html += `<div id="${id}" class="clip endcard" data-start="${r3(b.start + 0.4)}" data-duration="${r3(end - b.start - 0.4)}" data-track-index="2"><div class="end-in" id="${id}-in"><div class="end-line">${esc(b.endCard.line)}</div><div class="end-next">${esc(b.endCard.next)}</div></div></div>\n`;
      tweens += `tl.fromTo('#${id}-in', { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: 'power3.out' }, ${r3(b.start + 0.4)});\n`;
    }
  });
  if (s.hookTitle) {
    html += `<div id="${sid}-whatif" class="whatif"><div class="whatif-in" id="${sid}-whatif-in">${esc(s.hookTitle)}</div></div>\n`;
    tweens += `tl.fromTo('#${sid}-whatif-in', { scale: 1.25, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.28, ease: 'back.out(1.8)' }, 0.05);\n`;
    tweens += `tl.to('#${sid}-whatif-in', { scale: 1.04, duration: ${r3(Math.max(0.5, end - 0.4))}, ease: 'none' }, 0.33);\n`;
  }
  const sepia = s.mood === 'sepia' ? `<div class="sepia"></div>` : '';
  const capBottom = L.cap.bottom;
  const css = `
  @font-face { font-family: 'Patrick Hand'; src: url('assets/fonts/PatrickHand.woff2') format('woff2'); }
  #root { position: absolute; inset: 0; }
  #${sid}-panel { position: absolute; left: ${P.x}px; top: ${P.y}px; width: ${P.w}px; height: ${P.h}px; overflow: hidden; background: #2A2433; }
  #${sid}-canvas { position: absolute; inset: 0; width: ${P.w}px; height: ${P.h}px; display: block; }
  #${sid}-panel .sepia { position: absolute; inset: 0; background: radial-gradient(ellipse at center, rgba(255,226,170,0) 40%, rgba(110,64,26,.55) 100%), linear-gradient(rgba(222,170,104,.42), rgba(222,170,104,.42)); mix-blend-mode: multiply; }
  #${sid}-panel .capbg { position: absolute; left: 0; right: 0; bottom: 0; height: ${capBottom + L.cap.font * 4}px; z-index: 6; background: linear-gradient(180deg, rgba(28,23,32,0) 0%, rgba(28,23,32,.55) 100%); pointer-events: none; }
  #${sid}-panel .cap { position: absolute; z-index: 8; left: ${(P.w - L.cap.width) / 2}px; width: ${L.cap.width}px; bottom: ${capBottom}px; display: flex; align-items: flex-end; justify-content: center; }
  #${sid}-panel .cap-in { display: flex; flex-direction: column; align-items: center; gap: 8px; text-align: center; }
  #${sid}-panel .cap .txt { font: 800 ${L.cap.font}px/1.18 Nunito, sans-serif; color: #fff; text-shadow: 0 3px 12px rgba(0,0,0,.85), 0 0 4px rgba(0,0,0,.9); text-wrap: balance; }
  #${sid}-panel .cap.thought .txt { font-style: italic; color: #FFE6C7; }
  #${sid}-panel .pill { font: 900 ${Math.round(L.cap.font * 0.5)}px/1 Nunito, sans-serif; color: #fff; padding: 6px 14px 7px; border-radius: 99px; letter-spacing: .06em; text-transform: uppercase; box-shadow: 0 2px 8px rgba(0,0,0,.35); }
  #${sid}-panel .lab { position: absolute; left: 36px; top: 36px; z-index: 7; }
  #${sid}-panel .lab-in { font: 900 ${L.label.font}px/1 Nunito, sans-serif; color: ${PLUM}; background: ${CREAM}; border: 4px solid ${PLUM}; border-radius: 12px; padding: 10px 18px; box-shadow: 4px 5px 0 ${PLUM}; letter-spacing: .03em; }
  #${sid}-panel .ov { position: absolute; inset: 0; background: rgba(42,36,51,.5); display: flex; align-items: center; justify-content: center; z-index: 5; }
  #${sid}-panel .ov-in { width: ${L.overlayW}px; }
  #${sid}-panel .ov-in svg { width: 100%; height: auto; display: block; filter: drop-shadow(8px 10px 0 rgba(42,36,51,.5)); }
  #${sid}-panel .blk { position: absolute; inset: 0; background: #000; z-index: 9; }
  #${sid}-panel .whatif { position: absolute; inset: 0; z-index: 9; display: flex; align-items: center; justify-content: center; background: radial-gradient(ellipse at center, rgba(20,16,26,.55), rgba(20,16,26,.78)); }
  #${sid}-panel .whatif2 { position: absolute; left: 0; right: 0; bottom: 0; z-index: 9; padding: ${L.W > L.H ? 150 : 200}px 0 ${L.W > L.H ? 56 : 70}px; display: flex; justify-content: center; background: linear-gradient(0deg, rgba(20,16,26,.78) 0%, rgba(20,16,26,.5) 60%, rgba(20,16,26,0) 100%); }
  #${sid}-panel .wi-in { width: ${L.W > L.H ? 1500 : 940}px; text-align: center; font: 900 ${L.W > L.H ? 72 : 64}px/1.14 Nunito, sans-serif; text-shadow: 0 4px 18px rgba(0,0,0,.85), 0 0 4px rgba(0,0,0,.9); text-wrap: balance; }
  #${sid}-panel .wi-in .w { color: rgba(255,255,255,.42); }
  #${sid}-panel .whatif-in { width: ${L.W > L.H ? 1400 : 900}px; text-align: center; font: 900 ${L.W > L.H ? 84 : 74}px/1.12 Nunito, sans-serif; color: #fff; text-shadow: 0 5px 22px rgba(0,0,0,.8); text-wrap: balance; }
  #${sid}-panel .endcard { position: absolute; inset: 0; z-index: 10; background: linear-gradient(180deg, rgba(42,36,51,0) 20%, rgba(42,36,51,.88) 75%); display: flex; align-items: flex-end; justify-content: center; }
  #${sid}-panel .end-in { display: flex; flex-direction: column; align-items: center; gap: 18px; padding-bottom: 90px; width: 1200px; text-align: center; }
  #${sid}-panel .end-line { font: 900 60px/1.1 Nunito, sans-serif; color: #fff; text-shadow: 0 4px 14px rgba(0,0,0,.8); text-wrap: balance; }
  #${sid}-panel .end-next { font: 900 34px/1 Nunito, sans-serif; color: #fff; background: ${PINK}; border: 4px solid #fff; border-radius: 99px; padding: 12px 28px; }`;
  return { html, tweens, css, sepia };
}

function sceneDoc(s, ep, L, short) {
  const sid = s.id, P = L.panel;
  if (s.card) s = { ...s, sting: { line: s.card.line, next: s.card.kind === 'rewind' ? '⏪' : '' }, rewind: s.card.kind === 'rewind' };
  if (s.sting) {
    // cliffhanger sting (9:16 only): a title card over a dark panel
    return `<template>
<style>
  #root { position: absolute; inset: 0; }
  #${sid}-panel { position: absolute; left: ${P.x}px; top: ${P.y}px; width: ${P.w}px; height: ${P.h}px; background: radial-gradient(ellipse at 50% 40%, #4A3A4A, #1C1720 75%); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 34px; }
  #${sid}-line { font: 900 64px/1.12 Nunito, sans-serif; color: #fff; text-align: center; width: 860px; text-wrap: balance; text-shadow: 0 4px 16px rgba(0,0,0,.6); }
  #${sid}-next { font: 900 38px/1 Nunito, sans-serif; color: #fff; background: ${PINK}; border: 4px solid #fff; border-radius: 99px; padding: 14px 32px; }
  ${s.rewind ? `#${sid}-panel { background: repeating-linear-gradient(0deg, rgba(255,255,255,.04) 0 3px, rgba(0,0,0,0) 3px 7px), radial-gradient(ellipse at 50% 45%, #3A4A6A, #12101A 75%); } #${sid}-line { font-size: ${L.W > L.H ? 96 : 76}px; letter-spacing: .04em; } #${sid}-next { background: none; border: none; font-size: ${L.W > L.H ? 90 : 72}px; padding: 0; }` : ''}
</style>
<div id="root" data-composition-id="${sid}" data-width="${L.W}" data-height="${L.H}">
  <div id="${sid}-panel">${s.rewind ? `<div id="${sid}-next">${esc(s.sting.next)}</div>` : ''}<div id="${sid}-line">${esc(s.sting.line)}</div>${s.rewind ? '' : `<div id="${sid}-next">${esc(s.sting.next || 'NEXT PART →')}</div>`}</div>
</div>
<script>
(function () {
  const tl = gsap.timeline({ paused: true });
  tl.fromTo('#${sid}-line', ${s.rewind ? `{ x: 60, opacity: 0 }, { x: 0, opacity: 1, duration: 0.25, ease: 'power3.out' }` : `{ y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35, ease: 'power3.out' }`}, 0);
  tl.fromTo('#${sid}-next', { scale: 0.7, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.3, ease: 'back.out(2)' }, 0.25);
  tl.to('#${sid}-next', { scale: 1.07, duration: 0.3, yoyo: true, repeat: 1, ease: 'sine.inOut' }, 0.8);
  window.__timelines['${sid}'] = tl;
})();
</script>
</template>
`;
  }
  const track = sceneTrack(s, ep, { width: P.w, height: P.h, end: s.duration });
  track.sharedGL = true; // one WebGL context for the whole video (see engine/stage.js)
  track.cardScale = L.cardScale;
  const { html, tweens, css, sepia } = sceneHtml(s, ep, L, short);
  return `<template>
<style>${css}
</style>
<div id="root" data-composition-id="${sid}" data-width="${L.W}" data-height="${L.H}">
  <div id="${sid}-panel" data-layout-allow-overlap>
    <canvas id="${sid}-canvas" width="${P.w}" height="${P.h}"></canvas>
    ${sepia}
    <div class="capbg"></div>
${html}  </div>
</div>
<script>
(function () {
  const SID = ${JSON.stringify(sid)}, DUR = ${s.duration};
  const TRACK = ${JSON.stringify(track)};
  const tl = gsap.timeline({ paused: true });
${tweens}
  const canvas = document.getElementById(SID + '-canvas');
  const ready = window.Stage.create(canvas, TRACK).then(function (stage) {
    const drv = { t: 0 };
    tl.fromTo(drv, { t: 0 }, { t: DUR, duration: DUR, ease: 'none', onUpdate: function () { stage.render(drv.t); } }, 0);
    stage.render(0);
    window.__timelines[SID] = tl;
  });
  window.__hf = window.__hf || {}; window.__hf.buildReady = window.__hf.buildReady || {}; window.__hf.buildReady[SID] = ready;
})();
</script>
</template>
`;
}

// frame: master = small episode title at the start + watermark; short = title band (hook text, then part title) + panel + bottom band
function frameDoc(ep, L, timed, seg, TOTAL, hookSpec) {
  const hookScene = [...timed].reverse().find((s) => s.hook), hookEnd = hookScene ? r3(hookScene.at + hookScene.duration) : 0;
  const hookText = hookSpec && hookSpec.title;
  const ch = ep.channel || {}, handle = ep.handle || ch.handle || '';
  const P = L.panel;
  if (!seg) {
    return `<template>
<style>
  #root { position: absolute; inset: 0; pointer-events: none; }
  #frame-mark { position: absolute; top: 26px; right: 34px; font: 800 ${L.mark}px/1 Nunito, sans-serif; color: #fff; opacity: .45; text-shadow: 0 1px 4px rgba(0,0,0,.6); white-space: nowrap; }
  #frame-title { position: absolute; top: 34px; left: 40px; display: flex; flex-direction: column; gap: 6px; opacity: 0; }
  #frame-series { font: 900 40px/1 Nunito, sans-serif; color: #fff; text-shadow: 0 3px 10px rgba(0,0,0,.7); letter-spacing: .02em; }
  #frame-ep { font: 800 24px/1 Nunito, sans-serif; color: ${CREAM}; text-shadow: 0 2px 8px rgba(0,0,0,.7); letter-spacing: .12em; text-transform: uppercase; }
  #frame-hook { position: absolute; left: 160px; right: 160px; top: 40px; text-align: center; font: 900 64px/1.1 Nunito, sans-serif; color: #fff; text-shadow: 0 4px 18px rgba(0,0,0,.85), 0 0 4px rgba(0,0,0,.9); text-wrap: balance; opacity: 0; }
</style>
<div id="root" data-composition-id="frame" data-width="${L.W}" data-height="${L.H}">
  <div id="frame-title"><div id="frame-series">${esc(ch.series || ep.title)}</div><div id="frame-ep">Episode ${esc(ep.number || '')} · ${esc(ep.title)}</div></div>
  <div id="frame-mark" data-layout-ignore>${esc(handle)}</div>
  ${hookText ? `<div id="frame-hook">${esc(hookText)}</div>` : ''}
</div>
<script>
  const tl = gsap.timeline({ paused: true });
  ${hookText ? `tl.fromTo('#frame-hook', { scale: 1.15, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.25, ease: 'back.out(2)' }, 0.05); tl.to('#frame-hook', { opacity: 0, duration: 0.3 }, ${Math.max(0.6, hookEnd - (timed.find((x) => x.card) ? timed.find((x) => x.card).duration : 0) - 0.3)});` : ''}
  tl.fromTo('#frame-title', { opacity: 0, x: -20 }, { opacity: 1, x: 0, duration: 0.6, ease: 'power2.out' }, ${r3(hookEnd + (ep.titleAt ?? 1.0))});
  tl.to('#frame-title', { opacity: 0, duration: 0.6 }, ${r3(hookEnd + (ep.titleAt ?? 1.0) + 5)});
  window.__timelines['frame'] = tl;
</script>
</template>
`;
  }
  return `<template>
<style>
  #root { position: absolute; inset: 0; }
  #frame-bg { position: absolute; inset: 0; background: linear-gradient(180deg, #2A2030 0%, #1C1720 100%); }
  #frame-top { position: absolute; left: 0; top: 0; width: ${L.W}px; height: ${P.y}px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; }
  #frame-series { font: 900 30px/1 Nunito, sans-serif; color: ${CREAM}; letter-spacing: .14em; text-transform: uppercase; opacity: .85; }
  #frame-pill { font: 900 30px/1 Nunito, sans-serif; color: #fff; background: ${PINK}; border-radius: 99px; padding: 9px 26px 11px; letter-spacing: .06em; }
  #frame-hook { position: absolute; left: 60px; top: 0; width: ${L.W - 120}px; height: ${P.y}px; display: flex; align-items: center; justify-content: center; text-align: center; font: 900 50px/1.12 Nunito, sans-serif; color: #fff; text-wrap: balance; background: linear-gradient(180deg, #2A2030 0%, #2A2030 100%); }
  #frame-bottom { position: absolute; left: 0; top: ${P.y + P.h}px; width: ${L.W}px; height: ${L.H - P.y - P.h}px; display: flex; align-items: flex-start; justify-content: center; padding-top: 26px; box-sizing: border-box; }
  #frame-sub { font: 800 28px/1.3 Nunito, sans-serif; color: ${CREAM}; opacity: .7; text-align: center; }
</style>
<div id="root" data-composition-id="frame" data-width="${L.W}" data-height="${L.H}">
  <div id="frame-bg"></div>
  <div id="frame-top"><div id="frame-series">${esc(ch.series || ep.title)} · Ep ${esc(ep.number || '')}</div><div id="frame-pill">PART ${seg.n}${seg.title ? ' · ' + esc(seg.title).toUpperCase() : ''}</div></div>
  ${hookText ? `<div id="frame-hook">${esc(hookText)}</div>` : ''}
  <div id="frame-bottom"><div id="frame-sub">${esc(ep.shortFooter || 'Full episode on YouTube')}</div></div>
</div>
<script>
  const tl = gsap.timeline({ paused: true });
  ${hookText ? `tl.fromTo('#frame-hook', { scale: 1.12, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.25, ease: 'back.out(2)' }, 0); tl.to('#frame-hook', { opacity: 0, duration: 0.35 }, ${Math.max(0.6, hookEnd - 0.2)});` : ''}
  tl.fromTo('#frame-pill', { scale: 1 }, { scale: 1.08, duration: 0.25, yoyo: true, repeat: 1, ease: 'sine.inOut' }, ${r3(hookEnd + 0.2)});
  window.__timelines['frame'] = tl;
</script>
</template>
`;
}

function markDoc(ep, L) {
  const handle = ep.handle || (ep.channel || {}).handle || '';
  return `<template>
<style>
  #root { position: absolute; inset: 0; pointer-events: none; }
  #mark-tag { position: absolute; top: ${L.panel.y + 18}px; right: 22px; font: 800 ${L.mark}px/1 Nunito, sans-serif; color: #fff; opacity: .45; text-shadow: 0 1px 4px rgba(0,0,0,.6); white-space: nowrap; }
</style>
<div id="root" data-composition-id="mark" data-width="${L.W}" data-height="${L.H}" data-no-timeline>
  <div id="mark-tag" data-layout-ignore>${esc(handle)}</div>
</div>
</template>
`;
}

// ---------------------------------------------------------------- audio placement
const probe = (f) => parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString());

// music entries are written against master scene ids; map them onto this target's timeline
function placeMusic(ep, timed, masterTimed, seg, hook) {
  const out = [];
  // a hook with its own cue (hook.music: { file, volume, mediaStart }) plays it under the hook only
  const hs = timed.filter((x) => x.hook), hookEnd = hs.length ? r3(hs[hs.length - 1].at + hs[hs.length - 1].duration) : 0;
  if (hook && hook.music && hookEnd) out.push({ ...hook.music, start: 0, end: r3(hookEnd + 0.2), mediaStart: hook.music.mediaStart || 0, fadeIn: hook.music.fadeIn ?? 0.15, fadeOut: hook.music.fadeOut ?? 0.5 });
  const mAt = Object.fromEntries(masterTimed.map((s) => [s.id, s]));
  const masterEnd = r3(masterTimed.reduce((n, s) => n + s.duration, 0));
  const entries = (ep.music || []).map((m, k, all) => {
    const a = mAt[m.from], b = mAt[m.to];
    if (!a || !b) throw new Error(`music ${m.file}: from/to must be scene ids`);
    const start = Math.max(0, r3(a.at - (m.lead || 0) + (m.delay || 0)));
    const end = m.until !== undefined ? r3(b.at + m.until) : k === all.length - 1 ? masterEnd : r3(b.at + b.duration + (m.tail ?? 0.6));
    return { ...m, mStart: start, mEnd: Math.min(end, masterEnd) };
  });
  if (!seg) return [...out, ...entries.map((e) => ({ ...e, start: e.mStart, end: e.mEnd, mediaStart: e.mediaStart || 0 }))];
  // segment range in master time and this target's offset
  const segScenes = timed.filter((s) => !s.hook && !s.sting);
  const A = mAt[segScenes[0].id].at, Bm = mAt[segScenes[segScenes.length - 1].id], B = r3(Bm.at + Bm.duration);
  const off = r3(segScenes[0].at - A); // target time = master time + off
  const hookDur = segScenes[0].at, total = timed.reduce((n, s) => n + s.duration, 0);
  for (const e of entries) {
    const s0 = Math.max(e.mStart, A), s1 = Math.min(e.mEnd, B);
    if (s1 - s0 < 0.3) continue;
    let start = r3(s0 + off), end = r3(s1 + off), mediaStart = r3((e.mediaStart || 0) + (s0 - e.mStart));
    if (s0 <= A + 0.01 && hookDur > 0 && !(hook && hook.music)) { const back = Math.min(hookDur, mediaStart); start = r3(start - hookDur); mediaStart = r3(mediaStart - back); if (back < hookDur) start = r3(start + (hookDur - back)); } // music from the first second
    if (s1 >= B - 0.7) end = r3(total); // carry under the sting
    out.push({ ...e, start, end, mediaStart, fadeIn: s0 > e.mStart ? 0.4 : e.fadeIn, fadeOut: end >= total - 0.01 ? Math.max(e.fadeOut || 0, 0.8) : e.fadeOut });
  }
  return out;
}

// ---------------------------------------------------------------- build
export async function buildReels(specPath, ep, target = 'master') {
  const epDir = dirname(resolve(specPath));
  const { series, locs } = await loadSeries(epDir);
  const { scenes, segments } = normalize(ep, series, locs);
  const voPath = join(epDir, 'build/vo/manifest.json');
  const vo = existsSync(voPath) ? JSON.parse(readFileSync(voPath, 'utf8')) : {};
  const { list, seg, hook } = targetScenes(target, scenes, segments, ep);
  const L = seg ? LAYOUTS.short : LAYOUTS.master;
  const timed = timeScenes(list, vo, ep);
  const masterTimed = seg ? timeScenes(scenes, vo, ep) : timed;
  const TOTAL = r3(timed.reduce((n, s) => n + s.duration, 0));

  // durations: never pad; warn so the story gets fixed instead
  const [lo, hi] = seg ? SHORT_RANGE : MASTER_RANGE;
  if (TOTAL < lo || TOTAL > hi) console.warn(`WARNING: ${target} runs ${TOTAL.toFixed(1)}s; ${seg ? '9:16 parts' : 'the 16:9 master'} should run ${lo}-${hi}s. Fix the story (add or cut beats), never pad.`);
  { const hs = timed.filter((s) => s.hook), hd = hs.reduce((n, s) => n + s.duration, 0); if (hs.length && (hd < 2.5 || hd > 12)) console.warn(`WARNING: ${target} hook runs ${hd.toFixed(1)}s; aim for 3-10s.`); }

  const out = join(epDir, 'build', target);
  rmSync(out, { recursive: true, force: true });
  for (const d of ['compositions', 'assets/lib', 'assets/vo', 'assets/fonts', 'assets/sfx', 'assets/music']) mkdirSync(join(out, d), { recursive: true });
  for (const [f, to] of [['engine/vendor/three.min.js', 'assets/lib/three.min.js'], ['engine/vendor/gsap.min.js', 'assets/lib/gsap.min.js'], ['engine/rig.js', 'assets/lib/rig.js'], ['engine/stage.js', 'assets/lib/stage.js'], ['engine/rig2.js', 'assets/lib/rig2.js'], ['engine/fonts/PatrickHand.woff2', 'assets/fonts/PatrickHand.woff2']].filter(([f]) => existsSync(join(ROOT, f)))) copyFileSync(join(ROOT, f), join(out, to));

  writeFileSync(join(out, 'compositions', 'frame.html'), frameDoc(ep, L, timed, seg, TOTAL, hook));
  if (seg) writeFileSync(join(out, 'compositions', 'mark.html'), markDoc(ep, L));
  for (const s of timed) writeFileSync(join(out, 'compositions', `${s.id}.html`), sceneDoc(s, ep, L, !!seg));

  // ---- root: scene hosts, voice, sfx, ambience, music
  let hosts = '', audio = '', sfx = '', music = '';
  for (const s of timed) hosts += `    <div id="${s.id}" data-composition-id="${s.id}" data-composition-src="compositions/${s.id}.html" data-start="${s.at}" data-duration="${s.duration}" data-track-index="1" data-track-kind="graphics" data-width="${L.W}" data-height="${L.H}" style="z-index: 2"></div>\n`;
  for (const s of timed) for (const b of s.beats) if (b.line) {
    copyFileSync(join(epDir, 'build/vo', b.line.file), join(out, 'assets/vo', b.line.file));
    audio += `    <audio id="vo-${b.line.id}-${s.id}" class="clip" src="assets/vo/${b.line.file}" data-start="${r3(s.at + b.line.start)}" data-duration="${r3(b.line.dur)}" data-track-index="2" data-volume="1"></audio>\n`;
  }
  let n = 0;
  for (const s of timed) for (const b of s.beats) for (const e of [].concat(b.sfx || [])) {
    const c = typeof e === 'string' ? { name: e } : e, src = join(ROOT, 'sfx', c.name + '.m4a');
    if (!existsSync(src)) throw new Error(`unknown sfx "${c.name}" (see sfx/ and tools/make_sfx.py)`);
    mkdirSync(dirname(join(out, 'assets/sfx', c.name + '.m4a')), { recursive: true }); // sfx/real/<name>
    copyFileSync(src, join(out, 'assets/sfx', c.name + '.m4a'));
    const t0 = r3(s.at + b.start + (c.delay || 0)), d = r3(Math.min(probe(src), TOTAL - t0));
    if (d > 0.05) sfx += `    <audio id="sfx-${n}" class="clip" src="assets/sfx/${c.name}.m4a" data-start="${t0}" data-duration="${d}" data-track-index="${30 + (n % 40)}" data-volume="${c.volume || 0.8}"></audio>\n`;
    n++;
  }
  // ambience: per scene ({ file, volume }), merged across consecutive scenes; loops by restarting the file
  const amb = [];
  for (const s of timed) { const a = s.ambience; if (!a) continue; const last = amb[amb.length - 1]; if (last && last.file === a.file && Math.abs(last.end - s.at) < 0.01) last.end = r3(s.at + s.duration); else amb.push({ ...a, start: s.at, end: r3(s.at + s.duration) }); }
  amb.forEach((a, k) => {
    const src = join(ROOT, 'sfx', a.file + '.m4a'); copyFileSync(src, join(out, 'assets/sfx', a.file + '.m4a'));
    const len = probe(src);
    for (let t = a.start, j = 0; t < a.end - 0.05; t += len - 1, j++) sfx += `    <audio id="amb-${k}-${j}" class="clip" src="assets/sfx/${a.file}.m4a" data-start="${r3(t)}" data-duration="${r3(Math.min(len, a.end - t))}" data-track-index="${8 + (j % 2)}" data-volume="${a.volume || 0.25}" data-fade-in="${j ? 1.0 : 0.4}" data-fade-out="1.0"></audio>\n`;
  });
  const credits = new Set();
  const creditsDb = JSON.parse(readFileSync(join(ROOT, 'music/kevin-macleod/CREDITS.json'), 'utf8'));
  placeMusic(ep, timed, masterTimed, seg, hook).forEach((m, k) => {
    // loudness-matched copy, made once per track and cached in .local/cache/music (git-ignored)
    const name = m.file.replace(/\.mp3$/, '.m4a'), dst = join(out, 'assets/music', name), cache = join(ROOT, '.local/cache/music', name);
    if (!existsSync(cache)) { mkdirSync(dirname(cache), { recursive: true }); execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', join(ROOT, 'music/kevin-macleod', m.file), '-vn', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', cache]); }
    if (!existsSync(dst)) copyFileSync(cache, dst);
    music += `    <audio id="bgm-${k}" class="clip" src="assets/music/${name}" data-start="${m.start}" data-duration="${r3(m.end - m.start)}" data-media-start="${m.mediaStart}" data-track-index="${k % 2 ? 6 : 4}" data-volume="${m.volume}" data-fade-in="${m.fadeIn ?? 1}" data-fade-out="${m.fadeOut ?? 1}"></audio>\n`;
    if (creditsDb[m.file]) credits.add(creditsDb[m.file].credit); else console.warn(`WARNING: no credit for ${m.file} in music/kevin-macleod/CREDITS.json`);
  });
  for (const a of amb) if (a.credit) credits.add(a.credit);
  writeFileSync(join(out, 'credits.txt'), [...credits].join('\n') + '\n');

  writeFileSync(join(out, 'index.html'), `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>${esc(ep.id)} · ${esc(target)}</title>
    <script src="assets/lib/gsap.min.js"></script>
    <script src="assets/lib/three.min.js"></script>
    <script src="assets/lib/rig.js"></script>
    ${existsSync(join(ROOT, 'engine/rig2.js')) ? '<script src="assets/lib/rig2.js"></script>\n    ' : ''}<script src="assets/lib/stage.js"></script>
    <style> html, body { margin: 0; background: #1C1720; } </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${TOTAL}" data-width="${L.W}" data-height="${L.H}">
    <div id="frame" data-composition-id="frame" data-composition-src="compositions/frame.html" data-start="0" data-duration="${TOTAL}" data-track-index="0" data-track-kind="graphics" data-width="${L.W}" data-height="${L.H}" style="z-index: ${seg ? 1 : 3}"></div>
${seg ? `    <div id="mark" data-composition-id="mark" data-composition-src="compositions/mark.html" data-start="0" data-duration="${TOTAL}" data-track-index="5" data-track-kind="graphics" data-width="${L.W}" data-height="${L.H}" style="z-index: 3"></div>\n` : ''}${hosts}${audio}${music}${sfx}    </div>
    <script>
      window.__timelines = window.__timelines || {};
      window.__timelines["main"] = gsap.timeline({ paused: true });
    </script>
  </body>
</html>
`);
  writeFileSync(join(out, 'timing.json'), JSON.stringify(timed.map((s) => ({ id: s.id, at: s.at, duration: s.duration, beats: s.beats.map((b) => ({ start: r3(s.at + b.start), dur: r3(b.dur), say: b.say, text: b.text })) })), null, 1));
  console.log(`built ${out}: ${timed.length} scenes, ${TOTAL}s (${L.W}x${L.H})`);
  for (const s of timed) console.log(`  ${s.id.padEnd(16)} @${s.at.toFixed(2).padStart(7)}s  ${s.duration.toFixed(2)}s`);
  return { out, TOTAL, timed };
}

// Lines JSON for tools/voices.py (every line of the episode, master + reel hooks, in one pass)
export async function dumpReelsLines(specPath, ep) {
  const epDir = dirname(resolve(specPath));
  const { series, locs } = await loadSeries(epDir);
  const { scenes, segments } = normalize(ep, series, locs);
  return { episode: ep.id, part: 'all', voices: ep.voices, refs: Object.fromEntries(Object.values(ep.voices).map((v) => [v.kokoro, join(resolve(epDir, '../../series/voices'), v.kokoro + '.wav')])), lines: allLines(ep, scenes, segments) };
}

// targets this episode can build: master + every segment id
export async function reelsTargets(specPath, ep) {
  const epDir = dirname(resolve(specPath));
  const { series, locs } = await loadSeries(epDir);
  const { segments } = normalize(ep, series, locs);
  return ['master', ...segments.map((g) => g.id)];
}
