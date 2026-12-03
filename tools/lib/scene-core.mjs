// Shared by tools/build-episode.mjs (ShortyRom 9:16 parts) and tools/lib/reels.mjs (Love Story Reels):
// beat timing, caption chunks and the per-scene stage track (camera, actors, props, counter).
export const r3 = (v) => Math.round(v * 1000) / 1000;
// timer values: seconds, or strings like '3d', '2d23h', '47y', '0:00:10', '10s'
export function secs(v) {
  if (typeof v === 'number') return v;
  const s = String(v).trim().toLowerCase();
  if (/^\d+:\d\d:\d\d$/.test(s)) { const [h, m, x] = s.split(':').map(Number); return h * 3600 + m * 60 + x; }
  let total = 0; const U = { y: 365 * 86400, d: 86400, h: 3600, m: 60, s: 1 };
  for (const [, n, u] of s.matchAll(/(\d+(?:\.\d+)?)\s*([ydhms])/g)) total += parseFloat(n) * U[u];
  return total;
}
export function timerKey(t, v) {
  if (v && typeof v === 'object') return v.dur ? { t, from: secs(v.from), to: secs(v.to), dur: v.dur } : { t, s: secs(v.s), tick: !!v.tick };
  return { t, s: secs(v) };
}


// ---------- captions: split lines into short chunks ----------
export function chunks(text, maxWords = 8) {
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


// Builds the stage track for one timed scene (beats carry start/dur/line from the timing pass).
// ep.cast[key].kit is the look; ep.cast[key].as links an outfit variant to its speaker.
export function sceneTrack(s, ep, { width, height, end = s.duration }) {
  const track = { set: s.set, mood: s.mood, width, height, camera: [], actors: {}, props: {}, counter: null };
  // camera
  let lastShot = null;
  for (const b of s.beats) if (b.shot && (b.shot !== lastShot || b.cut)) { track.camera.push({ t: r3(b.start), shot: b.shot, cut: !!b.cut || lastShot === null }); lastShot = b.shot; }
  // actors
  for (const [key, p] of Object.entries(s.actors || {})) {
    const a = { kit: ep.cast[key].kit, pos: [{ t: 0, x: p.x, z: p.z }], faces: [], poses: [], talk: [], hide: [], bus: [], timer: p.timer !== undefined ? [timerKey(0, p.timer)] : [], glow: p.glow ? [{ t: 0, v: p.glow }] : [], items: [], acts: [] };
    let lastItem = null;
    let lastFace = null, lastPose = null;
    let hiddenFrom = p.hidden ? 0 : null;
    s.beats.forEach((b, bi) => {
      const face = b.face && b.face[key];
      if (face && face !== lastFace) { a.faces.push({ t: r3(b.start), expr: face }); lastFace = face; }
      const pose = b.pose && b.pose[key];
      if (pose && pose !== lastPose) { a.poses.push({ t: r3(b.start), pose }); lastPose = pose; }
      if (b.move && b.move[key]) { const m = b.move[key]; a.pos.push({ t: r3(b.start), x: m.x, z: m.z, dur: m.dur }); }
      // props in hands (item: { hana: 'can' }, null to put it away) and acting moves (act: { hana: 'hop' | 'shake' | 'nod' | { kind: 'lunge', dx } })
      if (b.item && b.item[key] !== undefined && b.item[key] !== lastItem) { a.items.push({ t: r3(b.start), item: b.item[key] }); lastItem = b.item[key]; }
      if (b.act && b.act[key]) { const m = typeof b.act[key] === 'string' ? { kind: b.act[key] } : b.act[key]; a.acts.push({ t: r3(b.start + (m.delay || 0)), kind: m.kind, dx: m.dx }); }
      if (b.line && (b.line.speaker === key || ep.cast[key].as === b.line.speaker)) a.talk.push({ t0: r3(b.line.start), t1: r3(b.line.start + b.line.dur), env: b.line.env });
      if (hiddenFrom !== null && ((b.show && b.show.includes(key)) || b.onBus === key)) { a.hide.push([r3(hiddenFrom), r3(b.start)]); hiddenFrom = null; }
      if (b.hide && b.hide.includes(key) && hiddenFrom === null) hiddenFrom = b.start;
      if (b.onBus === key) a.bus.push([r3(b.start), r3(end + 1)]);
      if (b.timer && b.timer[key] !== undefined) a.timer.push(timerKey(r3(b.start + (b.timerDelay || 0)), b.timer[key]));
      // blush glow: glow: { hana: 1 } or { hana: { v: 3, dur: 0.6, delay: 0.4 } } (0 = off, 1 = glowing, 3+ = lights up the room)
      if (b.glow && b.glow[key] !== undefined) { const g = typeof b.glow[key] === 'number' ? { v: b.glow[key] } : b.glow[key]; a.glow.push({ t: r3(b.start + (g.delay || 0)), v: g.v, dur: g.dur === undefined ? 0.35 : g.dur }); }
    });
    if (hiddenFrom !== null) a.hide.push([r3(hiddenFrom), r3(end + 1)]);
    if (p.y) a.y = p.y; // raised off the floor (sitting on a bench, standing behind the counter)
    if (!a.faces.length || a.faces[0].t > 0) a.faces.unshift({ t: -9, expr: (a.faces[0] && a.faces[0].t <= 0.01) ? a.faces[0].expr : 'neutral' });
    track.actors[key] = a;
  }
  // props
  if (s.props && s.props.bus) track.props.bus = s.props.bus.map((k) => ({ ...k }));
  if (s.props && s.props.sign !== undefined) track.props.sign = [{ t: 0, on: !!s.props.sign }];
  if (s.props && s.props.clock !== undefined) track.props.clock = [{ t: 0, time: String(s.props.clock) }];
  for (const k of ['leak', 'labels']) if (s.props && s.props[k] !== undefined) track.props[k] = s.props[k];
  if (s.props && s.props.gift !== undefined) track.props.gift = [{ t: 0, on: !!s.props.gift }];
  if (s.props && s.props.spin !== undefined) track.props.spin = [{ t: 0, on: !!s.props.spin }];
  if (s.props && s.props.doors) track.props.doors = Object.entries(s.props.doors).map(([id, open]) => ({ t: 0, id, open: +open, dur: 0.01 }));
  if (s.props && s.props.departures !== undefined) track.props.departures = [{ t: 0, text: String(s.props.departures) }];
  for (const k of ['power', 'candles', 'blanket']) if (s.props && s.props[k] !== undefined) track.props[k] = [{ t: 0, ...(k === 'candles' ? { n: s.props[k] } : { on: !!s.props[k] }) }];
  for (const b of s.beats) {
    if (b.busLeaves) (track.props.bus = track.props.bus || []).push({ t: r3(b.start + 0.7), x: -14, dur: 3.2 });
    if (b.board) (track.props.board = track.props.board || []).push({ t: r3(b.start), v: b.board });
    // room lighting: power: false | { on, delay }, candles: n | { n, delay }, flash: delay (lightning), blanket: { on, delay }
    const at = (v) => r3(b.start + ((v && typeof v === 'object' && v.delay) || 0));
    if (b.power !== undefined) (track.props.power = track.props.power || []).push({ t: at(b.power), on: typeof b.power === 'object' ? !!b.power.on : !!b.power });
    if (b.candles !== undefined) (track.props.candles = track.props.candles || []).push({ t: at(b.candles), n: typeof b.candles === 'object' ? b.candles.n : b.candles });
    if (b.flash !== undefined) (track.props.flash = track.props.flash || []).push({ t: r3(b.start + (b.flash || 0)) });
    if (b.blanket !== undefined) (track.props.blanket = track.props.blanket || []).push({ t: at(b.blanket), on: typeof b.blanket === 'object' ? !!b.blanket.on : !!b.blanket });
    // Love Story Reels: the OPEN sign (sign: true | false | { on, delay }) and the wall clock (clock: '10:14')
    if (b.sign !== undefined) (track.props.sign = track.props.sign || []).push({ t: at(b.sign), on: typeof b.sign === 'object' ? !!b.sign.on : !!b.sign });
    // Room 402 & 403: door: { '403': 1 } (0 shut .. 1 open) | { id, open, dur, delay }, gift: true, spin: true
    if (b.door) for (const [id, v] of Object.entries(b.door)) { const o = typeof v === 'object' ? v : { open: v }; (track.props.doors = track.props.doors || []).push({ t: r3(b.start + (o.delay || 0)), id, open: +o.open, dur: o.dur || 0.5 }); }
    if (b.gift !== undefined) (track.props.gift = track.props.gift || []).push({ t: at(b.gift), on: typeof b.gift === 'object' ? !!b.gift.on : !!b.gift });
    if (b.spin !== undefined) (track.props.spin = track.props.spin || []).push({ t: r3(b.start), on: !!b.spin });
    if (b.clock !== undefined) (track.props.clock = track.props.clock || []).push({ t: r3(b.start), time: String(b.clock) });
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

  return track;
}
