/* Rig2: a jointed 2D anime character drawn on a canvas every frame (series look for "Thin Walls").
 *
 *   const c = Rig2.create(kit)            // kit: { hair, hairColor, skin, top, bottom, skirt, shoes, accent }
 *   Rig2.draw(ctx, c, state)              // state from Rig2.solve(c, timeline, t)
 *
 * Skeleton (canvas units, 400 x 600 card, feet at y = 585):
 *   hips -> spine -> chest -> neck -> head;  chest -> shoulders -> upper arm -> forearm -> hand (2-bone IK)
 *   hips -> thigh -> shin -> foot.
 * Views: facing 0 = front, +1 = profile facing right, -1 = profile facing left. In profile the near arm/leg
 * draws in front of the body, the far ones behind it (a shade darker).
 * Motion = a blend of poses (keyed by an action timeline) + procedural layers: breathing, idle sway,
 * walk cycle, overlapping hair, head lag, blinks, lip sync.
 */
(function (G) {
  const LINE = '#2A2433', LW = 3.2;
  const SKIN = '#FFE6D6', BLUSH = 'rgba(247,140,160,0.55)', MOUTH = '#7A2E3A', TONGUE = '#F08A9B';
  const L = { spine: 96, neck: 14, head: 54, ua: 64, fa: 60, hand: 12.5, th: 84, sh: 82, foot: 28, shoulderW: 36, hipW: 16 };
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
  const lerp = (a, b, u) => a + (b - a) * u;
  // pose changes overshoot a touch and settle (weight), instead of stopping dead
  const settle = (u) => { const c1 = 1.25, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
  const PX_PER_M = 600 / 2.6;   // canvas px per world metre (card is 2.6 m tall)
  const CYCLE_M = 1.16;          // one full walk cycle (two steps) covers this many metres: feet stay planted
  const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); const f = (c) => Math.max(0, Math.min(255, Math.round(c * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };

  // ---------------- poses (joint targets) ----------------
  // arm: { a: shoulder angle, e: elbow } (radians; a=0 hangs down, + swings forward / outward)
  //   or { ik: [x, y] } hand target relative to that shoulder (x forward/outward, y down)
  // leg: { t: thigh angle (+ forward), k: knee bend }
  const POSES = {
    stand:   { lean: 0, drop: 0, tilt: 0, armN: { a: 0.08, e: 0.18 }, armF: { a: -0.05, e: 0.12 }, legN: { t: 0.04, k: 0.02 }, legF: { t: -0.04, k: 0.02 } },
    hips:    { lean: 0, drop: 0, tilt: 0.06, armN: { ik: [24, 80], bend: 1 }, armF: { ik: [24, 80], bend: 1 }, legN: { t: 0.1, k: 0 }, legF: { t: -0.06, k: 0 } },
    cross:   { lean: -0.04, drop: 0, tilt: -0.05, armN: { ik: [-22, 52] }, armF: { ik: [-22, 46] }, legN: { t: 0.04, k: 0 }, legF: { t: -0.04, k: 0 } },
    wave:    { lean: 0.02, drop: 0, tilt: 0.08, armN: { a: 2.55, e: 0.6 }, armF: { a: 0.08, e: 0.15 }, legN: { t: 0.04, k: 0 }, legF: { t: -0.04, k: 0 } },
    knockUp: { lean: 0.06, drop: 0, tilt: -0.02, armN: { a: 1.35, e: 1.25 }, armF: { a: -0.05, e: 0.2 }, legN: { t: 0.12, k: 0.05 }, legF: { t: -0.1, k: 0.04 } },
    knockHit:{ lean: 0.1, drop: 0, tilt: -0.02, armN: { a: 1.4, e: 0.55 }, armF: { a: -0.05, e: 0.2 }, legN: { t: 0.12, k: 0.05 }, legF: { t: -0.1, k: 0.04 } },
    facepalm:{ lean: 0.08, drop: 0, tilt: 0.12, armN: { ik: [-6, -70], bend: 1 }, armF: { a: 0.05, e: 0.3 }, legN: { t: 0.04, k: 0 }, legF: { t: -0.04, k: 0 } },
    handMouth:{ lean: 0.18, drop: 6, tilt: 0.22, armN: { ik: [18, -46] }, armF: { a: 0.2, e: 0.5 }, legN: { t: 0.06, k: 0.1 }, legF: { t: -0.04, k: 0.1 } },
    ahh:     { lean: -0.2, drop: -4, tilt: -0.32, armN: { a: 0.35, e: 0.9 }, armF: { a: 0.25, e: 0.7 }, legN: { t: 0.02, k: 0 }, legF: { t: -0.02, k: 0 } },
    shrug:   { lean: 0, drop: -3, tilt: 0.12, armN: { a: 0.3, e: 1.35 }, armF: { a: 0.3, e: 1.35 }, legN: { t: 0.04, k: 0 }, legF: { t: -0.04, k: 0 } },
    point:   { lean: 0.04, drop: 0, tilt: 0, armN: { a: 1.5, e: 0.05 }, armF: { a: 0.05, e: 0.2 }, legN: { t: 0.06, k: 0 }, legF: { t: -0.06, k: 0 } },
    armsUp:  { lean: -0.04, drop: -6, tilt: -0.1, armN: { a: 2.8, e: 0.2 }, armF: { a: 2.8, e: 0.2 }, legN: { t: 0.04, k: 0 }, legF: { t: -0.04, k: 0 } },
    stretch: { lean: -0.12, drop: -8, tilt: -0.2, armN: { a: 2.95, e: 0.05 }, armF: { a: 2.95, e: 0.05 }, legN: { t: 0.02, k: 0 }, legF: { t: -0.02, k: 0 } },
    hold:    { lean: 0, drop: 0, tilt: 0.04, armN: { ik: [30, 30] }, armF: { ik: [30, 34] }, legN: { t: 0.04, k: 0 }, legF: { t: -0.04, k: 0 } },
    phone:   { lean: 0.06, drop: 0, tilt: 0.2, armN: { ik: [34, 6] }, armF: { a: 0.05, e: 0.2 }, legN: { t: 0.04, k: 0 }, legF: { t: -0.04, k: 0 } },
    guitar:  { lean: 0.08, drop: 0, tilt: 0.14, armN: { ik: [30, 52] }, armF: { ik: [44, 16] }, legN: { t: 1.45, k: 1.5 }, legF: { t: 1.35, k: 1.45 }, sit: 1 },
    sit:     { lean: 0.02, drop: 0, tilt: 0.02, armN: { ik: [36, 70] }, armF: { ik: [30, 70] }, legN: { t: 1.5, k: 1.5 }, legF: { t: 1.42, k: 1.45 }, sit: 1 },
    slump:   { lean: 0.32, drop: 10, tilt: 0.4, armN: { a: 0.12, e: 0.25 }, armF: { a: 0.08, e: 0.2 }, legN: { t: 0.06, k: 0.16 }, legF: { t: -0.02, k: 0.16 } },
    jump:    { lean: -0.05, drop: -10, tilt: -0.1, armN: { a: 2.5, e: 0.4 }, armF: { a: 2.4, e: 0.4 }, legN: { t: 0.5, k: 1.2 }, legF: { t: 0.2, k: 1.0 } },
    crouch:  { lean: 0.25, drop: 36, tilt: 0.05, armN: { a: 0.4, e: 0.6 }, armF: { a: 0.3, e: 0.6 }, legN: { t: 0.9, k: 1.7 }, legF: { t: 0.6, k: 1.5 } },
    hug:     { lean: 0.1, drop: 0, tilt: 0.1, armN: { a: 1.4, e: 1.3 }, armF: { a: 1.3, e: 1.4 }, legN: { t: 0.06, k: 0 }, legF: { t: -0.06, k: 0 } },
    cover:   { lean: 0.06, drop: 2, tilt: 0.1, armN: { ik: [-14, -58], bend: 1 }, armF: { ik: [-14, -58], bend: 1 }, legN: { t: 0.04, k: 0.06 }, legF: { t: -0.04, k: 0.06 } },
  };
  const blendArm = (a, b, u, sh) => {
    const A = a.ik ? null : a, B = b.ik ? null : b;
    if (A && B) return { a: lerp(A.a, B.a, u), e: lerp(A.e, B.e, u) };
    const pa = a.ik ? a.ik : fk(sh, a), pb = b.ik ? b.ik : fk(sh, b);
    return { ik: [lerp(pa[0], pb[0], u), lerp(pa[1], pb[1], u)], bend: (u < 0.5 ? a.bend : b.bend) || -1 };
  };
  const fk = (sh, arm) => { const x1 = Math.sin(arm.a) * L.ua, y1 = Math.cos(arm.a) * L.ua; return [x1 + Math.sin(arm.a + arm.e) * L.fa, y1 + Math.cos(arm.a + arm.e) * L.fa]; };
  function blendPose(p, q, u) {
    const o = {};
    for (const k of ['lean', 'drop', 'tilt', 'sit']) o[k] = lerp(p[k] || 0, q[k] || 0, u);
    o.armN = blendArm(p.armN, q.armN, u); o.armF = blendArm(p.armF, q.armF, u);
    o.legN = { t: lerp(p.legN.t, q.legN.t, u), k: lerp(p.legN.k, q.legN.k, u) };
    o.legF = { t: lerp(p.legF.t, q.legF.t, u), k: lerp(p.legF.k, q.legF.k, u) };
    return o;
  }

  // ---------------- actions: short pose sequences (times in seconds from the action start) ----------------
  // each step: [time, pose, extra] ; extra may set { fx, face, shake, sfx }
  const ACTIONS = {
    knock:    { dur: 1.5, steps: [[0, 'stand'], [0.25, 'knockUp'], [0.42, 'knockHit', { fx: 'knock' }], [0.56, 'knockUp'], [0.72, 'knockHit', { fx: 'knock' }], [0.86, 'knockUp'], [1.0, 'knockHit', { fx: 'knock' }], [1.18, 'knockUp'], [1.5, 'stand']] },
    wave:     { dur: 1.6, steps: [[0, 'stand'], [0.3, 'wave'], [1.3, 'wave'], [1.6, 'stand']], wiggle: true },
    facepalm: { dur: 1.8, steps: [[0, 'stand'], [0.35, 'facepalm'], [1.45, 'facepalm'], [1.8, 'stand']] },
    sneeze:   { dur: 1.7, steps: [[0, 'stand'], [0.55, 'ahh'], [0.66, 'handMouth', { fx: 'sneeze', shake: 1 }], [1.15, 'handMouth'], [1.7, 'stand']] },
    shrug:    { dur: 1.2, steps: [[0, 'stand'], [0.3, 'shrug'], [0.85, 'shrug'], [1.2, 'stand']] },
    jump:     { dur: 0.9, steps: [[0, 'stand'], [0.12, 'crouch'], [0.3, 'jump'], [0.62, 'crouch'], [0.9, 'stand']], hop: true },
    stretch:  { dur: 2.2, steps: [[0, 'stand'], [0.6, 'stretch'], [1.6, 'stretch'], [2.2, 'stand']] },
    slump:    { dur: 1.6, steps: [[0, 'stand'], [0.4, 'slump'], [1.2, 'slump'], [1.6, 'stand']] },
    point:    { dur: 1.2, steps: [[0, 'stand'], [0.2, 'point'], [0.95, 'point'], [1.2, 'stand']] },
    flinch:   { dur: 0.8, steps: [[0, 'stand'], [0.1, 'cover', { shake: 0.5 }], [0.55, 'cover'], [0.8, 'stand']] },
  };

  // ---------------- 2-bone IK ----------------
  function ik2(tx, ty, l1, l2, bend) {
    const d = Math.min(Math.hypot(tx, ty), l1 + l2 - 0.01);
    const base = Math.atan2(tx, ty); // angle from straight down toward +x
    const c = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1);
    const a = base + bend * Math.acos(c);
    const ex = Math.sin(a) * l1, ey = Math.cos(a) * l1;
    return { a, e: Math.atan2(tx - ex, ty - ey) - a };
  }

  // ---------------- solve: timeline -> state at time t ----------------
  // tl = { pos: [{t, x, dur}], facing: [{t, f}], poses: [{t, pose, dur}], acts: [{t, a}], faces: [{t, expr}], talk: [{t0,t1,vis,env}] }
  const lastKey = (keys, t) => { let k = null; for (const e of keys || []) if (e.t <= t) k = e; return k; };
  function poseAt(tl, t) {
    // base pose (blends over 0.35 s, or the key's dur)
    const keys = tl.poses && tl.poses.length ? tl.poses : [{ t: 0, pose: 'stand' }];
    let i = 0; for (let j = 0; j < keys.length; j++) if (keys[j].t <= t) i = j;
    let p = POSES[keys[i].pose] || POSES.stand;
    if (i > 0) { const u = settle(clamp((t - keys[i].t) / (keys[i].dur || 0.4))); p = blendPose(POSES[keys[i - 1].pose] || POSES.stand, p, u); }
    else p = blendPose(p, p, 1);
    let fx = null, shake = 0, wiggle = false, hop = 0;
    for (const A of tl.acts || []) {
      const def = ACTIONS[A.a || A.kind]; if (!def) continue;
      const u = t - A.t; if (u < 0 || u > def.dur) continue;
      const st = def.steps; let k = 0; for (let j = 0; j < st.length; j++) if (st[j][0] <= u) k = j;
      const s0 = st[k], s1 = st[Math.min(k + 1, st.length - 1)];
      const w = s1 === s0 ? 1 : settle(clamp((u - s0[0]) / (s1[0] - s0[0])));
      const from = s0[1] === 'stand' ? p : blendPose(POSES[s0[1]], POSES[s0[1]], 1), to = s1[1] === 'stand' ? p : blendPose(POSES[s1[1]], POSES[s1[1]], 1);
      p = blendPose(from, to, w);
      if (s0[2] && u - s0[0] < 0.25) { fx = s0[2].fx || fx; shake = s0[2].shake || shake; }
      if (def.wiggle && u > 0.3 && u < 1.3) wiggle = true;
      if (def.hop && u > 0.3 && u < 0.62) hop = Math.sin(((u - 0.3) / 0.32) * Math.PI) * 70;
    }
    return { p, fx, shake, wiggle, hop };
  }
  function posAt(tl, t) {
    let x = 0, z = 0, moving = 0, dir = 0, walked = 0;
    const ks = tl.pos && tl.pos.length ? tl.pos : [{ t: 0, x: 0 }]; x = ks[0].x; z = ks[0].z || 0;
    for (const k of ks) {
      if (t < k.t) break;
      const u = k.dur ? clamp((t - k.t) / k.dur) : 1, e = ease(u), x0 = x, z0 = z;
      x = lerp(x0, k.x, e); z = lerp(z0, k.z == null ? z0 : k.z, e);
      if (u > 0 && u < 1) { moving = 1; dir = Math.sign(k.x - x0); walked = Math.hypot(x - x0, z - z0); }
    }
    return { x, moving, dir, walked };
  }
  // facing over time: explicit keys plus walking (face where you walk), each change animated as a quick turn
  function facingAt(tl, t) {
    const ev = (tl.facing || []).map((k) => ({ t: k.t, f: k.f }));
    const ks = tl.pos && tl.pos.length ? tl.pos : [];
    let x = ks.length ? ks[0].x : 0;
    for (const k of ks) { if (k.dur && Math.abs(k.x - x) > 0.05) { ev.push({ t: k.t, f: Math.sign(k.x - x), walk: 1 }); ev.push({ t: k.t + k.dur, f: null }); } x = k.x; }
    ev.sort((a, b) => a.t - b.t);
    let cur = 0, prev = 0, at = -9, explicit = 0;
    for (const e of ev) {
      if (e.t > t) break;
      const nf = e.f === null ? explicit : e.f;
      if (!e.walk && e.f !== null) explicit = e.f;
      if (nf !== cur) { prev = cur; cur = nf; at = e.t; }
    }
    const u = clamp((t - at) / 0.28);
    return { f: u < 0.5 ? prev : cur, turn: u < 1 ? Math.max(0.12, Math.abs(Math.cos(u * Math.PI))) : 1 };
  }

  // ---------------- drawing ----------------
  function limb(ctx, x0, y0, x1, y1, w0, w1, fill) {
    const a = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(a), ny = Math.cos(a);
    ctx.beginPath();
    ctx.moveTo(x0 + nx * w0, y0 + ny * w0); ctx.lineTo(x1 + nx * w1, y1 + ny * w1);
    ctx.arc(x1, y1, w1, a + Math.PI / 2, a - Math.PI / 2, true);
    ctx.lineTo(x0 - nx * w0, y0 - ny * w0);
    ctx.arc(x0, y0, w0, a - Math.PI / 2, a + Math.PI / 2, true);
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
    ctx.save(); ctx.clip();
    const sgn = nx > 0 ? 1 : -1, bx = nx * sgn, by = ny * sgn;     // shadow on the side facing away from the light (screen right)
    ctx.beginPath();
    ctx.moveTo(x0 + bx * w0 * 0.25, y0 + by * w0 * 0.25); ctx.lineTo(x1 + bx * w1 * 0.25, y1 + by * w1 * 0.25);
    ctx.lineTo(x1 + bx * w1 * 2, y1 + by * w1 * 2); ctx.lineTo(x0 + bx * w0 * 2, y0 + by * w0 * 2); ctx.closePath();
    ctx.fillStyle = 'rgba(42,36,51,0.17)'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(x0 - bx * w0 * 0.55, y0 - by * w0 * 0.55); ctx.lineTo(x1 - bx * w1 * 0.55, y1 - by * w1 * 0.55);
    ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = Math.max(2, w1 * 0.35); ctx.lineCap = 'round'; ctx.stroke();   // highlight
    ctx.restore();
    ctx.beginPath(); ctx.moveTo(x0 + nx * w0, y0 + ny * w0); ctx.lineTo(x1 + nx * w1, y1 + ny * w1);
    ctx.arc(x1, y1, w1, a + Math.PI / 2, a - Math.PI / 2, true); ctx.lineTo(x0 - nx * w0, y0 - ny * w0);
    ctx.arc(x0, y0, w0, a - Math.PI / 2, a + Math.PI / 2, true); ctx.closePath();
    ctx.lineWidth = LW; ctx.strokeStyle = LINE; ctx.lineCap = 'butt'; ctx.stroke();
  }
  function circle(ctx, x, y, r, fill, lw = LW) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill(); if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = LINE; ctx.stroke(); } }

  const EXPR = {
    neutral: { eyes: 'open', brows: 0, mouth: 'smile' }, happy: { eyes: 'happy', brows: 0.3, mouth: 'smile', blush: 1 },
    grin: { eyes: 'happy', brows: 0.4, mouth: 'open', blush: 1 }, laugh: { eyes: 'happy', brows: 0.5, mouth: 'open', blush: 1 },
    shocked: { eyes: 'wide', brows: 0.8, mouth: 'o', fx: 'exclaim' }, stunned: { eyes: 'wide', brows: 0.6, mouth: 'flat' },
    annoyed: { eyes: 'half', brows: -0.7, mouth: 'flat' }, angry: { eyes: 'open', brows: -1, mouth: 'frown' },
    sad: { eyes: 'down', brows: -0.3, worried: 1, mouth: 'frown' }, nervous: { eyes: 'small', brows: 0.2, worried: 1, mouth: 'wobble', fx: 'sweat' },
    smug: { eyes: 'half', brows: 0.3, mouth: 'smirk' }, deadpan: { eyes: 'half', brows: 0, mouth: 'flat' },
    blush: { eyes: 'open', brows: 0.3, worried: 1, mouth: 'wobble', blush: 2 }, smitten: { eyes: 'happy', brows: 0.5, mouth: 'smile', blush: 2, fx: 'hearts' },
    sleepy: { eyes: 'closed', brows: -0.2, mouth: 'flat' }, squint: { eyes: 'squeeze', brows: -0.4, mouth: 'flat' },
    ahh: { eyes: 'squeeze', brows: 0.6, mouth: 'o' }, sneeze: { eyes: 'squeeze', brows: -0.5, mouth: 'wide', blush: 1 },
    sweat: { eyes: 'small', brows: 0.3, worried: 1, mouth: 'flat', fx: 'sweat' }, soft: { eyes: 'open', brows: 0.3, mouth: 'smile', blush: 1 },
  };
  Object.assign(EXPR, { excited: EXPR.grin, hopeful: EXPR.soft, tearyhappy: EXPR.smitten, crushed: EXPR.sad, cry: EXPR.sad, determined: EXPR.annoyed, proud: EXPR.grin, lookaway: EXPR.deadpan, suspicious: EXPR.annoyed, pouty: EXPR.annoyed, tender: EXPR.sleepy, cold: EXPR.deadpan });
  function drawEye(ctx, kind, x, y, s, side) {
    ctx.save(); ctx.translate(x, y); ctx.lineWidth = 3; ctx.strokeStyle = LINE; ctx.lineCap = 'round';
    if (kind === 'happy') { ctx.beginPath(); ctx.moveTo(-7 * s, 3); ctx.quadraticCurveTo(0, -7, 7 * s, 3); ctx.stroke(); }
    else if (kind === 'closed') { ctx.beginPath(); ctx.moveTo(-7 * s, 0); ctx.quadraticCurveTo(0, 5, 7 * s, 0); ctx.stroke(); }
    else if (kind === 'squeeze') { ctx.beginPath(); ctx.moveTo(6 * side, -6); ctx.lineTo(-5 * side, 0); ctx.lineTo(6 * side, 6); ctx.stroke(); }
    else if (kind === 'half') { ctx.beginPath(); ctx.ellipse(0, 2, 5.5 * s, 4.5, 0, 0, Math.PI); ctx.fillStyle = LINE; ctx.fill(); ctx.beginPath(); ctx.moveTo(-8 * s, 1); ctx.lineTo(8 * s, 1); ctx.stroke(); }
    else if (kind === 'wide') { ctx.beginPath(); ctx.ellipse(0, 0, 9 * s, 10, 0, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke(); circle(ctx, 0, 0, 3, LINE, 0); }
    else if (kind === 'small') { ctx.beginPath(); ctx.ellipse(0, 0, 4 * s, 5, 0, 0, Math.PI * 2); ctx.fillStyle = LINE; ctx.fill(); circle(ctx, 1.2, -1.8, 1.4, '#fff', 0); }
    else if (kind === 'down') { ctx.beginPath(); ctx.ellipse(0, 3, 5 * s, 5.5, 0, 0, Math.PI * 2); ctx.fillStyle = LINE; ctx.fill(); circle(ctx, 1.5, 1.5, 1.6, '#fff', 0); }
    else { ctx.beginPath(); ctx.ellipse(0, 0, 6 * s, 8, 0, 0, Math.PI * 2); ctx.fillStyle = LINE; ctx.fill(); circle(ctx, 2 * s, -3, 2.3, '#fff', 0); circle(ctx, -1.5 * s, 3, 1.1, '#fff', 0); }
    ctx.restore();
  }
  function drawMouth(ctx, kind, x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.lineWidth = 3; ctx.strokeStyle = LINE; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const fillM = () => { ctx.fillStyle = MOUTH; ctx.fill(); ctx.stroke(); };
    switch (kind) {
      case 'open': case 'D': ctx.beginPath(); ctx.moveTo(-8 * s, -2); ctx.lineTo(8 * s, -2); ctx.quadraticCurveTo(7 * s, 11, 0, 11); ctx.quadraticCurveTo(-7 * s, 11, -8 * s, -2); fillM(); ctx.beginPath(); ctx.ellipse(0, 7, 4 * s, 2.4, 0, 0, Math.PI * 2); ctx.fillStyle = TONGUE; ctx.fill(); break;
      case 'A': ctx.beginPath(); ctx.ellipse(0, 3, 5.5 * s, 5, 0, 0, Math.PI * 2); fillM(); break;
      case 'S': ctx.beginPath(); ctx.ellipse(0, 2, 4.5 * s, 2.6, 0, 0, Math.PI * 2); fillM(); break;
      case 'o': case 'O': ctx.beginPath(); ctx.ellipse(0, 3, 4.5 * s, 6, 0, 0, Math.PI * 2); fillM(); break;
      case 'wide': case 'E': ctx.beginPath(); ctx.moveTo(-9 * s, 0); ctx.quadraticCurveTo(0, -2, 9 * s, 0); ctx.quadraticCurveTo(0, 8, -9 * s, 0); fillM(); ctx.beginPath(); ctx.moveTo(-7 * s, 1); ctx.quadraticCurveTo(0, 2.5, 7 * s, 1); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); break;
      case 'flat': ctx.beginPath(); ctx.moveTo(-5 * s, 2); ctx.lineTo(5 * s, 2); ctx.stroke(); break;
      case 'frown': ctx.beginPath(); ctx.moveTo(-6 * s, 5); ctx.quadraticCurveTo(0, -2, 6 * s, 5); ctx.stroke(); break;
      case 'smirk': ctx.beginPath(); ctx.moveTo(-5 * s, 2); ctx.quadraticCurveTo(2 * s, 4, 7 * s, -2); ctx.stroke(); break;
      case 'wobble': ctx.beginPath(); ctx.moveTo(-8 * s, 2); for (let i = 1; i <= 4; i++) ctx.quadraticCurveTo((-8 + 4 * i - 2) * s, i % 2 ? -2 : 6, (-8 + 4 * i) * s, 2); ctx.stroke(); break;
      default: ctx.beginPath(); ctx.moveTo(-6 * s, 0); ctx.quadraticCurveTo(0, 6, 6 * s, 0); ctx.stroke();
    }
    ctx.restore();
  }

  function drawBackHair(ctx, kit, hx, hy, f, hairSwing) {
    if (kit.hair !== 'long' && kit.hair !== 'bob') return;
    const R = L.head, prof = Math.abs(f) > 0.5, dir = f >= 0 ? 1 : -1, hc = kit.hairColor || '#3B2A22';
    ctx.save(); ctx.translate(hx, hy); ctx.rotate(hairSwing * 0.6); ctx.beginPath();
    const len = kit.hair === 'long' ? 2.0 : 1.15, ox = 0;
    if (prof) {
      const d = dir;
      ctx.moveTo(-d * 0.1 * R, -0.95 * R); ctx.quadraticCurveTo(-d * 1.38 * R, -0.75 * R, -d * 1.22 * R, 0.7 * R);
      ctx.quadraticCurveTo(-d * 1.15 * R, (len - 0.3) * R, -d * 0.78 * R, len * R); ctx.quadraticCurveTo(-d * 0.42 * R, (len + 0.06) * R, -d * 0.28 * R, (len - 0.35) * R);
      ctx.quadraticCurveTo(-d * 0.3 * R, 0.75 * R, 0, 0.1 * R); ctx.closePath();
      ctx.fillStyle = hc; ctx.fill(); ctx.lineWidth = LW; ctx.strokeStyle = LINE; ctx.stroke(); ctx.restore(); return;
    }
    ctx.moveTo(ox - 1.04 * R, -0.25 * R); ctx.quadraticCurveTo(ox - 1.28 * R, len * 0.55 * R, ox - 0.95 * R, len * R);
    ctx.quadraticCurveTo(ox, (len + 0.14) * R, ox + 0.95 * R, len * R); ctx.quadraticCurveTo(ox + 1.28 * R, len * 0.55 * R, ox + 1.04 * R, -0.25 * R);
    ctx.closePath(); ctx.fillStyle = hc; ctx.fill(); ctx.lineWidth = LW; ctx.strokeStyle = LINE; ctx.stroke(); ctx.restore();
  }
  function drawHead(ctx, kit, hx, hy, f, face, viseme, blink, hairSwing, t) {
    const R = L.head, prof = Math.abs(f) > 0.5, dir = f >= 0 ? 1 : -1;
    const hc = kit.hairColor || '#3B2A22', skin = kit.skin || SKIN;
    ctx.save(); ctx.translate(hx, hy);
    if (false) {
      ctx.save(); ctx.rotate(hairSwing * 0.6); ctx.beginPath();
      const len = kit.hair === 'long' ? 1.9 : 1.15;
      const ox = prof ? -dir * 0.28 * R : 0;
      ctx.moveTo(ox - 1.02 * R, -0.2 * R); ctx.quadraticCurveTo(ox - 1.22 * R, len * 0.55 * R, ox - 0.9 * R, len * R);
      ctx.quadraticCurveTo(ox, (len + 0.12) * R, ox + 0.9 * R, len * R); ctx.quadraticCurveTo(ox + 1.22 * R, len * 0.55 * R, ox + 1.02 * R, -0.2 * R);
      ctx.closePath(); ctx.fillStyle = hc; ctx.fill(); ctx.lineWidth = LW; ctx.strokeStyle = LINE; ctx.stroke(); ctx.restore();
    }
    // face shape
    ctx.beginPath(); ctx.ellipse(0, 0, R, R * 1.02, 0, 0, Math.PI * 2); ctx.fillStyle = skin; ctx.fill();
    const g = ctx.createRadialGradient(-0.2 * R, -0.25 * R, R * 0.4, 0, 0, R * 1.05); g.addColorStop(0, 'rgba(233,166,166,0)'); g.addColorStop(1, 'rgba(217,140,140,0.32)');
    ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = LW; ctx.strokeStyle = LINE; ctx.stroke();
    if (prof) { ctx.beginPath(); ctx.moveTo(dir * 0.96 * R, 0.08 * R); ctx.quadraticCurveTo(dir * 1.1 * R, 0.2 * R, dir * 0.95 * R, 0.3 * R); ctx.fillStyle = skin; ctx.fill(); ctx.stroke(); }
    // face features (shift toward the facing side in profile)
    const fc = EXPR[face] || EXPR.neutral, cx = prof ? dir * 0.42 * R : 0, sx = prof ? 0.7 : 1;
    const eyeY = 0.08 * R, eyes = blink && ['open', 'small', 'down', 'wide', 'half'].includes(fc.eyes) ? 'closed' : fc.eyes;
    if (fc.blush) { ctx.fillStyle = fc.blush > 1 ? 'rgba(247,140,160,0.85)' : BLUSH; for (const s of prof ? [dir] : [-1, 1]) { ctx.beginPath(); ctx.ellipse(cx + s * 0.55 * R * (prof ? 0.5 : 1), eyeY + 0.3 * R, 0.2 * R, 0.11 * R, 0, 0, Math.PI * 2); ctx.fill(); } }
    for (const s of prof ? [dir] : [-1, 1]) {
      const ex = cx + s * 0.36 * R * (prof ? 0.45 : 1);
      drawEye(ctx, eyes, ex, eyeY, sx, s);
      // brows
      const by = eyeY - 0.36 * R - fc.brows * 4, inner = ex - s * 6, outer = ex + s * 8;
      ctx.beginPath(); ctx.moveTo(outer, by + (fc.worried ? 4 : -fc.brows * 2)); ctx.lineTo(inner, by + (fc.brows < 0 ? 5 : 0) - (fc.worried ? 3 : 0));
      ctx.lineWidth = 3.4; ctx.strokeStyle = LINE; ctx.lineCap = 'round'; ctx.stroke();
    }
    const mouth = viseme && viseme !== 'M' ? viseme : fc.mouth;
    drawMouth(ctx, mouth, cx + (prof ? dir * 0.12 * R : 0), 0.46 * R, sx);
    // front hair / bangs
    ctx.save(); ctx.beginPath(); ctx.ellipse(0, 0, R, R * 1.02, 0, 0, Math.PI * 2); ctx.clip();
    ctx.beginPath();
    if (prof) {
      const d = dir, spiky = kit.hair === 'messy' || kit.hair === 'short';
      ctx.moveTo(d * 0.86 * R, -0.02 * R);
      if (spiky) { ctx.lineTo(d * 0.62 * R, -0.32 * R); ctx.lineTo(d * 0.7 * R, -0.12 * R); ctx.lineTo(d * 0.42 * R, -0.42 * R); }
      else ctx.quadraticCurveTo(d * 0.78 * R, -0.52 * R, d * 0.36 * R, -0.5 * R);
      ctx.quadraticCurveTo(-d * 0.02 * R, -0.44 * R, -d * 0.3 * R, -0.08 * R);
      ctx.quadraticCurveTo(-d * 0.42 * R, (spiky ? 0.22 : 0.42) * R, -d * 0.66 * R, (spiky ? 0.48 : 0.8) * R);
      ctx.lineTo(-d * 1.2 * R, 0.85 * R); ctx.lineTo(-d * 1.2 * R, -1.2 * R); ctx.lineTo(d * 1.2 * R, -1.2 * R); ctx.lineTo(d * 1.2 * R, -0.02 * R);
    } else if (kit.hair === 'messy' || kit.hair === 'short') {
      ctx.moveTo(-1.1 * R, 0.05 * R); ctx.quadraticCurveTo(-0.7 * R, -0.5 * R, -0.25 * R, -0.18 * R); ctx.quadraticCurveTo(0.1 * R, -0.62 * R, 0.45 * R, -0.22 * R);
      ctx.quadraticCurveTo(0.85 * R, -0.5 * R, 1.1 * R, 0.08 * R); ctx.lineTo(1.1 * R, -1.2 * R); ctx.lineTo(-1.1 * R, -1.2 * R);
    } else {
      ctx.moveTo(-1.1 * R, 0.4 * R); ctx.lineTo(-0.86 * R, 0.3 * R); ctx.quadraticCurveTo(-0.8 * R, -0.2 * R, -0.5 * R, -0.3 * R); ctx.quadraticCurveTo(-0.25 * R, -0.1 * R, 0, -0.36 * R);
      ctx.quadraticCurveTo(0.25 * R, -0.1 * R, 0.5 * R, -0.3 * R); ctx.quadraticCurveTo(0.8 * R, -0.2 * R, 0.86 * R, 0.3 * R); ctx.lineTo(1.1 * R, 0.4 * R); ctx.lineTo(1.1 * R, -1.2 * R); ctx.lineTo(-1.1 * R, -1.2 * R);
    }
    ctx.closePath(); ctx.fillStyle = hc; ctx.fill(); ctx.lineWidth = LW; ctx.strokeStyle = LINE; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-0.6 * R, -0.78 * R); ctx.quadraticCurveTo(-0.1 * R, -1.0 * R, 0.42 * R, -0.86 * R); ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 0.12 * R; ctx.stroke();
    ctx.restore();
    ctx.beginPath(); ctx.ellipse(0, 0, R, R * 1.02, 0, 0, Math.PI * 2); ctx.lineWidth = LW; ctx.strokeStyle = LINE; ctx.stroke();
    if (kit.hair === 'messy') { ctx.beginPath(); ctx.moveTo(0, -0.98 * R); ctx.quadraticCurveTo(-0.05 * R, -1.32 * R, 0.3 * R, -1.3 * R + Math.sin(t * 3) * 2); ctx.lineWidth = 0.13 * R; ctx.strokeStyle = LINE; ctx.stroke(); ctx.lineWidth = 0.07 * R; ctx.strokeStyle = hc; ctx.stroke(); }
    if (kit.clip) { ctx.save(); ctx.translate(prof ? -dir * 0.12 * R : 0.6 * R, prof ? -0.78 * R : -0.62 * R); ctx.rotate(-0.42); ctx.fillStyle = kit.clip; ctx.fillRect(-0.2 * R, -0.08 * R, 0.4 * R, 0.16 * R); ctx.strokeStyle = LINE; ctx.lineWidth = 2; ctx.strokeRect(-0.2 * R, -0.08 * R, 0.4 * R, 0.16 * R); ctx.restore(); }
    // marks
    if (fc.fx === 'sweat') { ctx.beginPath(); ctx.moveTo(1.05 * R, -0.62 * R); ctx.quadraticCurveTo(1.3 * R, -0.25 * R, 1.05 * R, -0.18 * R); ctx.quadraticCurveTo(0.8 * R, -0.25 * R, 1.05 * R, -0.62 * R); ctx.fillStyle = '#A9DBF5'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = LINE; ctx.stroke(); }
    if (fc.fx === 'exclaim') { ctx.fillStyle = '#E0566F'; ctx.strokeStyle = LINE; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(1.05 * R, -1.45 * R); ctx.lineTo(1.25 * R, -1.45 * R); ctx.lineTo(1.18 * R, -0.95 * R); ctx.lineTo(1.12 * R, -0.95 * R); ctx.closePath(); ctx.fill(); ctx.stroke(); circle(ctx, 1.15 * R, -0.78 * R, 0.08 * R, '#E0566F', 2); }
    if (fc.fx === 'hearts') for (const [ax, ay, z] of [[1.1, -1.0, 1], [-1.15, -0.9, 0.75]]) { ctx.save(); ctx.translate(ax * R, ay * R + Math.sin(t * 3 + ax) * 3); ctx.scale(1.4 * z, 1.4 * z); ctx.beginPath(); ctx.moveTo(0, 2); ctx.bezierCurveTo(0, -2, -6, -2, -6, 2); ctx.bezierCurveTo(-6, 6, 0, 9, 0, 11); ctx.bezierCurveTo(0, 9, 6, 6, 6, 2); ctx.bezierCurveTo(6, -2, 0, -2, 0, 2); ctx.fillStyle = '#E0566F'; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = LINE; ctx.stroke(); ctx.restore(); }
    ctx.restore();
  }

  // state = solve(...) ; draw everything for one character into ctx (canvas 400 x 600)
  function solve(kit, tl, t) {
    const { p, fx, shake, wiggle, hop } = poseAt(tl, t);
    const P = posAt(tl, t);
    const FA = facingAt(tl, t), f = FA.f;
    const face = (lastKey(tl.faces, t) || { expr: 'neutral' }).expr;
    let viseme = null, env = 0;
    for (const s of tl.talk || []) if (t >= s.t0 && t < s.t1) { const i = Math.floor((t - s.t0) * 15); env = (s.env || [])[i] || 0; viseme = s.vis ? s.vis[i] || 'M' : env > 0.5 ? 'D' : env > 0.3 ? 'A' : env > 0.12 ? 'S' : 'M'; }
    // blink: seeded schedule
    const seed = (kit.seed || 1), per = 3.6, ph = ((seed * 7.13) % 1) * per, n = Math.floor((t + ph) / per);
    const bS = n * per - ph + (((seed * 31 + n) * 0.6180339) % 1) * 1.3, blink = t - bS >= 0 && t - bS < 0.12;
    // walk cycle
    // walk cycle from the distance walked (not from time), so planted feet don't slide
    let walk = 0; if (P.moving) walk = (P.walked / CYCLE_M) * 2 * Math.PI;
    const it = lastKey(tl.items, t);
    return { p, fx, shake, wiggle, hop, x: P.x, moving: P.moving, f, turn: FA.turn, face, viseme, env, blink, walk, t, item: it ? it.item : null };
  }

  function draw(ctx, kit, S) {
    const W = 400, Hh = 600, t = S.t, p = S.p, prof = Math.abs(S.f) > 0.5, dir = S.f >= 0 ? 1 : -1;
    ctx.clearRect(0, 0, W, Hh); S.hands = [];
    ctx.save();
    if (S.turn < 1) { ctx.translate(200, 0); ctx.scale(S.turn, 1 + (1 - S.turn) * 0.04); ctx.translate(-200, 0); }   // turning: squash through the middle
    const skin = kit.skin || SKIN, top = kit.top || '#5B7DB1', bottom = kit.bottom || '#3E4A5E', shoes = kit.shoes || '#2B2B2B';
    // breathing + idle sway
    const breath = Math.sin(t * 2.1 + (kit.seed || 1)) * 2.4, sway = Math.sin(t * 0.8 + (kit.seed || 1)) * 0.018;
    const shift = S.moving || p.sit ? 0 : Math.sin(t * 0.55 + (kit.seed || 1) * 1.7) * 3.5;   // idle weight shift between the feet
    const walkLift = S.moving ? Math.abs(Math.sin(S.walk)) * -7 : 0;
    const hipX = 200 + shift, hipY = 585 - L.th - L.sh - 8 + (p.drop || 0) + walkLift - S.hop + (p.sit ? 64 : 0);
    const lean = (p.lean || 0) * (prof ? dir : 0.3) + sway + (S.moving ? dir * 0.08 : 0);
    const chestX = hipX + Math.sin(lean) * L.spine, chestY = hipY - Math.cos(lean) * L.spine - breath;
    const neckX = chestX + Math.sin(lean) * L.neck, neckY = chestY - L.neck;
    // head lags the body a little (overlapping action) and bobs with speech
    const tilt = (p.tilt || 0) * (prof ? dir : 1) + sway * 1.5 + (S.env ? Math.sin(t * 6.3) * 0.04 * S.env : 0);
    const headX = neckX + Math.sin(lean + tilt) * (L.head * 0.95), headY = neckY - Math.cos(lean + tilt) * (L.head * 0.95);
    const hairSwing = -lean * 0.8 + (S.moving ? Math.sin(S.walk * 2) * 0.05 : 0) + Math.sin(t * 1.3) * 0.02;

    // limb helpers: side view uses the facing direction for "forward"; front view spreads arms/legs outward
    const sides = prof ? [{ k: 'F', s: dir, shade: 0.82, ox: -dir * 6 }, { k: 'N', s: dir, shade: 1, ox: dir * 6 }] : [{ k: 'F', s: -1, shade: 1, ox: 0 }, { k: 'N', s: 1, shade: 1, ox: 0 }];
    const drawLeg = (side, phase) => {
      const lg = p['leg' + side.k];
      let ta = lg.t, kn = lg.k;
      if (S.moving) { ta += Math.sin(S.walk + phase) * 0.42; kn += Math.max(0, Math.sin(S.walk + phase + 1.2)) * 0.7; }
      const hx = hipX + (prof ? side.ox * 0.6 : side.s * L.hipW), hy = hipY;
      const fx = prof ? side.s : side.s * 0.25; // front view: legs mostly straight down
      const kx = hx + Math.sin(ta) * L.th * fx, ky = hy + Math.cos(ta) * L.th;
      const sa = ta - kn, ax = kx + Math.sin(sa) * L.sh * fx, ay = ky + Math.cos(sa) * L.sh;
      const col = shade(bottom, side.shade);
      limb(ctx, hx, hy, kx, ky, 16, 13, col); limb(ctx, kx, ky, ax, ay, 11, 9, kit.skirt ? shade(skin.length === 7 ? skin : '#FFE6D6', side.shade) : col);
      const fdir = prof ? side.s : side.s * 0.6;
      ctx.beginPath(); ctx.ellipse(ax + fdir * 10, ay + 2, 17, 9, 0, 0, Math.PI * 2); ctx.fillStyle = shade(shoes, side.shade); ctx.fill(); ctx.lineWidth = LW; ctx.strokeStyle = LINE; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ax + fdir * 10 - 15, ay + 6); ctx.quadraticCurveTo(ax + fdir * 10, ay + 11, ax + fdir * 10 + 15, ay + 6); ctx.strokeStyle = '#F4F1E8'; ctx.lineWidth = 3; ctx.stroke();
    };
    const drawArm = (side, phase) => {
      const arm = p['arm' + side.k];
      const shx = chestX + (prof ? side.ox * 0.5 : side.s * L.shoulderW), shy = chestY + 10;
      let a, e;
      if (arm.ik) { const r = ik2(arm.ik[0], arm.ik[1], L.ua, L.fa, arm.bend || -1); a = r.a; e = r.e; }
      else { a = arm.a; e = arm.e; }
      if (S.moving && !arm.ik && a < 0.6) { a += Math.sin(S.walk + phase + Math.PI) * 0.4; }
      if (S.wiggle && side.k === 'N') e += Math.sin(t * 14) * 0.35;
      const fx = side.s;
      const ex = shx + Math.sin(a) * L.ua * fx, ey = shy + Math.cos(a) * L.ua;
      const hx = ex + Math.sin(a + e) * L.fa * fx, hy = ey + Math.cos(a + e) * L.fa;
      const col = shade(kit.sleeve || top, side.shade);
      limb(ctx, shx, shy, ex, ey, 13, 11, col); limb(ctx, ex, ey, hx, hy, 11, 9, col);
      circle(ctx, hx, hy, L.hand, shade(skin, side.shade));
      const th = Math.atan2(hy - ey, hx - ex) - fx * 1.1; circle(ctx, hx + Math.cos(th) * L.hand * 0.85, hy + Math.sin(th) * L.hand * 0.85, L.hand * 0.42, shade(skin, side.shade), 2.4);
      S.hands.push([hx, hy]);
      return [hx, hy];
    };
    drawBackHair(ctx, kit, headX, headY, S.f, hairSwing);
    // far limbs behind the body
    if (prof) { drawLeg(sides[0], Math.PI); drawArm(sides[0], Math.PI); }
    else { drawLeg(sides[0], Math.PI); drawLeg(sides[1], 0); }
    // torso
    ctx.save(); ctx.translate(hipX, hipY); ctx.rotate(lean);
    const tw = prof ? 24 : 34, cw = prof ? 26 : 38;
    ctx.beginPath(); ctx.moveTo(-tw, 4); ctx.quadraticCurveTo(-cw - 2, -L.spine * 0.55, -cw + 4, -L.spine - 4); ctx.quadraticCurveTo(0, -L.spine - 14, cw - 4, -L.spine - 4);
    ctx.quadraticCurveTo(cw + 2, -L.spine * 0.55, tw, 4); ctx.closePath(); ctx.fillStyle = top; ctx.fill();
    ctx.save(); ctx.clip(); ctx.fillStyle = 'rgba(42,36,51,0.16)'; ctx.beginPath(); ctx.ellipse(cw * 0.9, -L.spine * 0.5, cw * 0.55, L.spine * 0.75, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(42,36,51,0.18)'; ctx.fillRect(-cw - 4, -L.spine - 16, cw * 2 + 8, 14);   // shadow under the chin
    ctx.restore();
    ctx.beginPath(); ctx.moveTo(-tw, 4); ctx.quadraticCurveTo(-cw - 2, -L.spine * 0.55, -cw + 4, -L.spine - 4); ctx.quadraticCurveTo(0, -L.spine - 14, cw - 4, -L.spine - 4);
    ctx.quadraticCurveTo(cw + 2, -L.spine * 0.55, tw, 4); ctx.closePath(); ctx.lineWidth = LW; ctx.strokeStyle = LINE; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-12, -L.spine - 8); ctx.quadraticCurveTo(0, -L.spine + 4, 12, -L.spine - 8); ctx.strokeStyle = LINE; ctx.lineWidth = 2.4; ctx.stroke();
    if (kit.skirt) { ctx.beginPath(); ctx.moveTo(-tw - 2, -6); ctx.lineTo(tw + 2, -6); ctx.lineTo(tw + 18, 48); ctx.lineTo(-tw - 18, 48); ctx.closePath(); ctx.fillStyle = bottom; ctx.fill(); ctx.stroke(); }
    else { ctx.beginPath(); ctx.moveTo(-tw, -6); ctx.lineTo(tw, -6); ctx.lineTo(tw + 2, 14); ctx.lineTo(-tw - 2, 14); ctx.closePath(); ctx.fillStyle = bottom; ctx.fill(); ctx.stroke(); }
    if (kit.accent) { ctx.beginPath(); ctx.moveTo(-10, -L.spine - 6); ctx.lineTo(0, -L.spine + 10); ctx.lineTo(10, -L.spine - 6); ctx.strokeStyle = kit.accent; ctx.lineWidth = 5; ctx.stroke(); }
    ctx.restore();
    // neck
    limb(ctx, chestX, chestY + 4, neckX, neckY - 6, 8, 8, skin);
    // near limbs
    if (prof) { drawLeg(sides[1], 0); }
    const headDraw = () => drawHead(ctx, kit, headX, headY, S.f, S.face, S.viseme, S.blink, hairSwing, t);
    // arms that reach the face draw after the head
    const reachesFace = (arm) => arm.ik && arm.ik[1] < 0;
    if (!prof) { if (!reachesFace(p.armF)) drawArm(sides[0], Math.PI); if (!reachesFace(p.armN)) drawArm(sides[1], 0); headDraw(); if (reachesFace(p.armF)) drawArm(sides[0], Math.PI); if (reachesFace(p.armN)) drawArm(sides[1], 0); }
    else { if (!reachesFace(p.armN)) { headDraw(); drawArm(sides[1], 0); } else { headDraw(); drawArm(sides[1], 0); } }
    // held item (tl.items): drawn at the near hand (or between both hands for a box)
    if (S.item && S.hands.length) {
      const [hx2, hy2] = S.hands[S.hands.length - 1], mid = S.hands.length > 1 ? [(S.hands[0][0] + S.hands[1][0]) / 2, (S.hands[0][1] + S.hands[1][1]) / 2] : [hx2, hy2];
      ctx.save(); ctx.lineWidth = LW; ctx.strokeStyle = LINE;
      if (S.item === 'box') { ctx.translate(mid[0], mid[1] - 22); ctx.fillStyle = '#C9955E'; ctx.fillRect(-40, -30, 80, 60); ctx.strokeRect(-40, -30, 80, 60); ctx.fillStyle = '#E8D3A8'; ctx.fillRect(-40, -6, 80, 12); ctx.strokeRect(-40, -6, 80, 12); ctx.fillStyle = '#fff'; ctx.fillRect(4, 10, 28, 14); ctx.strokeRect(4, 10, 28, 14); }
      else if (S.item === 'mug') { ctx.translate(hx2, hy2 - 14); ctx.fillStyle = '#F4F1E8'; ctx.fillRect(-14, -16, 28, 32); ctx.strokeRect(-14, -16, 28, 32); ctx.beginPath(); ctx.arc(16, 0, 8, -1.2, 1.2); ctx.stroke(); }
      else if (S.item === 'phone') { ctx.translate(hx2, hy2 - 10); ctx.fillStyle = '#2A2433'; ctx.fillRect(-10, -18, 20, 36); ctx.fillStyle = '#BFE3F5'; ctx.fillRect(-7, -14, 14, 26); }
      ctx.restore();
    }
    // action fx
    if (S.fx === 'sneeze') { ctx.save(); ctx.translate(headX + dir * 60, headY + 10); ctx.strokeStyle = LINE; ctx.lineWidth = 4; ctx.lineCap = 'round'; for (const a of [-0.5, -0.2, 0.1, 0.4]) { ctx.beginPath(); ctx.moveTo(Math.cos(a) * 10 * (prof ? dir : 1), Math.sin(a) * 10); ctx.lineTo(Math.cos(a) * 34 * (prof ? dir : 1), Math.sin(a) * 34); ctx.stroke(); } ctx.fillStyle = '#fff'; ctx.font = '900 34px Nunito, sans-serif'; ctx.lineWidth = 7; ctx.strokeText('CHOO!', -60, -40); ctx.fillText('CHOO!', -60, -40); ctx.restore(); }
    if (S.fx === 'knock') { ctx.save(); ctx.translate(chestX + dir * 120, chestY - 30); ctx.strokeStyle = LINE; ctx.lineWidth = 4; ctx.lineCap = 'round'; for (const a of [-0.6, 0, 0.6]) { ctx.beginPath(); ctx.moveTo(Math.cos(a) * 8 * dir, Math.sin(a) * 8); ctx.lineTo(Math.cos(a) * 24 * dir, Math.sin(a) * 24); ctx.stroke(); } ctx.fillStyle = '#fff'; ctx.font = '900 28px Nunito, sans-serif'; ctx.lineWidth = 7; ctx.strokeText('KNOCK', -46, -30); ctx.fillText('KNOCK', -46, -30); ctx.restore(); }
    ctx.restore();
  }

  G.Rig2 = { POSES, ACTIONS, EXPR, solve, draw, L };
})(typeof window !== 'undefined' ? window : globalThis);
