/* 2.5D toon stage: three.js sets + camera-facing Soft Chibi cards.
 * Everything drawn by render(t) is a pure function of t (frames may render out of order).
 *
 *   const stage = await Stage.create(canvas, track)   // track built by tools/build-episode.mjs
 *   stage.render(t)
 *
 * track = {
 *   set, mood, width, height,
 *   camera: [{ t, shot, cut }],
 *   actors: { key: { kit, pos: [{t, x, z, dur}], faces: [{t, expr}], poses: [{t, pose}],
 *                    talk: [{t0, t1, env}], hide: [[t0, t1]], bus: [[t0, t1]] } },
 *   props: { bus: [{t, x, dur}], board: [{t, v}], notebook: [[t0, t1]] },
 * }
 */
(function (G) {
  const THREE = G.THREE, Rig = G.Rig;
  const CARD_W = 1.57, CARD_H = 2.2;
  const HEAD_Y = { tall: 1.34, kid: 0.83, cat: 0.75 };
  const OUTLINE = 0x24202b;
  // sitting characters (kit.sit) carry their head about 0.4 lower
  const headOf = (kit) => (kit && kit.rig === 2 ? 1.56 : kit && kit.sit ? HEAD_Y.tall - 0.4 : HEAD_Y[(kit || {}).body] || HEAD_Y.tall);
  // Rig2 (jointed 2D characters, series look): one canvas redrawn every frame; 400 x 600 art, feet at y = 585
  const R2_H = 2.6, R2_W = R2_H * 400 / 600, R2_RES = 1.6;

  const MOODS = {
    day: { sky: 0xBFE3F5, bg: 0xF3E6D2, hemi: [0xffffff, 0xb9a88e, 0.6], sun: [0xfff4e0, 0.7], window: 0xbfe3f5, tint: 0xffffff },
    sunset: { sky: 0xF4A97A, bg: 0xF1D2B2, hemi: [0xffe2c4, 0x8f7666, 0.6], sun: [0xffa76a, 0.62], window: 0xf7a86a, tint: 0xffe8d4 },
    night: { sky: 0x1E2A4A, bg: 0x2a2f4a, hemi: [0x8a96d6, 0x2a2440, 0.55], sun: [0xb8c4ff, 0.45], window: 0x1e2a4a, tint: 0xb9c3e8 },
    lamp: { sky: 0x1E2A4A, bg: 0x2a2f4a, hemi: [0xfff1dc, 0x6a5a6a, 0.72], sun: [0xffe6c2, 0.5], window: 0x1E2A4A, tint: 0xfff6ee },
    magic: { sky: 0xB9A2EA, bg: 0xE9D9F6, hemi: [0xf6dcff, 0x6f5a9c, 0.66], sun: [0xffb8e8, 0.7], window: 0xc9b2f2, tint: 0xfbefff, particles: true },
    sepia: { sky: 0xF2C48C, bg: 0xF2C48C, hemi: [0xffe2b8, 0x957556, 0.6], sun: [0xffb36b, 0.72], window: 0xf7c08a, tint: 0xfff0dc },
    // Love Story Reels presets: warm_10pm (cafe after dark), rainy_night (outdoors in the rain)
    cafe: { sky: 0x1E2A4A, bg: 0x3A2F38, hemi: [0xffe6c8, 0x5a4a50, 0.72], sun: [0xffd9a8, 0.55], window: 0x1E2A4A, tint: 0xfff3e6 },
    rainnight: { sky: 0x161D33, bg: 0x161D33, hemi: [0x9aa6d6, 0x2a2440, 0.62], sun: [0xc4ccff, 0.42], window: 0x1E2A4A, tint: 0xd3d8f0, rain: true },
    // Room 402 & 403: dorm night (warm desk lamps), fluorescent (hallway / basement), morning
    dormnight: { sky: 0x1A2238, bg: 0x2E2A3A, hemi: [0xffe9d0, 0x4a4256, 0.68], sun: [0xffe2bc, 0.5], window: 0x1A2238, tint: 0xfff1e6 },
    fluoro: { sky: 0x1A2238, bg: 0x2E3440, hemi: [0xe8eef6, 0x4a5062, 0.5], sun: [0xe6eefc, 0.32], window: 0x1A2238, tint: 0xf0f3fa },
    morning: { sky: 0xCFE6F5, bg: 0xF1E7D8, hemi: [0xffffff, 0xb9a88e, 0.66], sun: [0xfff4e0, 0.7], window: 0xCFE6F5, tint: 0xffffff },
  };

  // ---------- small helpers ----------
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  // moves settle with a little overshoot (reads as weight, not a slide)
  const easeMove = (u) => { const c1 = 0.9, c2 = c1 * 1.525; return u < 0.5 ? (Math.pow(2 * u, 2) * ((c2 + 1) * 2 * u - c2)) / 2 : (Math.pow(2 * u - 2, 2) * ((c2 + 1) * (u * 2 - 2) + c2) + 2) / 2; };
  const ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
  const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const lastKey = (keys, t) => { let k = null; for (const e of keys || []) if (e.t <= t) k = e; return k; };
  function gradTex(steps) {
    const data = new Uint8Array(steps.length * 4);
    steps.forEach((v, i) => { const b = Math.round(v * 255); data.set([b, b, b, 255], i * 4); });
    const t = new THREE.DataTexture(data, steps.length, 1, THREE.RGBAFormat);
    t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
  }
  const GRAD = gradTex([0.5, 0.78, 1]);
  // soulmate-style timers above heads: keys { t, s } | { t, s, tick: true } | { t, from, to, dur }
  const Y = 365 * 86400;
  function fmtTimer(sec) {
    const s = Math.max(0, Math.round(sec));
    const n = (v, w) => `${v} ${w}${v === 1 ? '' : 'S'}`; // 1 DAY, 2 DAYS
    if (s >= Y) { const y = Math.floor(s / Y), d = Math.floor((s % Y) / 86400); return d ? `${n(y, 'YEAR')} ${n(d, 'DAY')}` : n(y, 'YEAR'); }
    if (s >= 86400) { const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600); return h ? `${n(d, 'DAY')} ${h} ${h === 1 ? 'HR' : 'HRS'}` : n(d, 'DAY'); }
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
    return `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}`;
  }
  function timerValue(keys, t) {
    let k = null; for (const e of keys || []) if (e.t <= t) k = e;
    if (!k) return null;
    if (k.dur) { const u = clamp((t - k.t) / k.dur); return k.from + (k.to - k.from) * ease(u); }
    if (k.tick) return k.s - (t - k.t);
    return k.s;
  }
  // blush glow: keys { t, v, dur } -> value eases from the previous value to v over dur
  function glowValue(keys, t) {
    let v = 0;
    for (const k of keys || []) {
      if (t < k.t) break;
      const u = k.dur ? ease(clamp((t - k.t) / k.dur)) : 1;
      v = v + (k.v - v) * u;
    }
    return v;
  }
  function radialTex(stops, w = 256, h = 256, blobs = [[0.5, 0.5, 0.5]]) {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const x = cv.getContext('2d');
    for (const [bx, by, br] of blobs) {
      const g = x.createRadialGradient(bx * w, by * h, 0, bx * w, by * h, br * Math.min(w, h));
      for (const [o, c] of stops) g.addColorStop(o, c);
      x.fillStyle = g; x.fillRect(0, 0, w, h);
    }
    return new THREE.CanvasTexture(cv);
  }
  function starsAndMoon(b) {
    const pts = []; for (let i = 0; i < 160; i++) pts.push((hash(i) - 0.5) * 80, 6 + hash(i + 200) * 20, -30 - hash(i + 400) * 10);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    b.g.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xfff6d8, size: 0.25 })));
    const moon = new THREE.Mesh(new THREE.CircleGeometry(1.4, 32), new THREE.MeshBasicMaterial({ color: 0xF4F1D0 })); moon.position.set(9, 12, -32); b.g.add(moon);
  }
  const basic = (color, extra = {}) => new THREE.MeshBasicMaterial({ color, ...extra });
  const toon = (color, extra = {}) => new THREE.MeshToonMaterial({ color, gradientMap: GRAD, ...extra });

  class Builder {
    constructor(group) { this.g = group; }
    add(mesh, outline = 0.022) {
      mesh.castShadow = true; mesh.receiveShadow = true; this.g.add(mesh);
      if (outline) {
        const o = new THREE.Mesh(mesh.geometry, new THREE.MeshBasicMaterial({ color: OUTLINE, side: THREE.BackSide }));
        o.position.copy(mesh.position); o.rotation.copy(mesh.rotation);
        const p = mesh.geometry.parameters || {};
        const size = Math.max(p.width || 0, p.height || 0, p.depth || 0, (p.radius || p.radiusTop || 0) * 2) || 1;
        o.scale.copy(mesh.scale).multiplyScalar(1 + (outline * 2) / size);
        this.g.add(o);
      }
      return mesh;
    }
    box(w, h, d, color, x, y, z, o = {}) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), o.material || toon(color));
      m.position.set(x, y, z); if (o.ry) m.rotation.y = o.ry;
      if (o.cast === false) { m.receiveShadow = true; this.g.add(m); return m; }
      return this.add(m, o.outline === undefined ? 0.022 : o.outline);
    }
    cyl(r, h, color, x, y, z, o = {}) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(o.r2 || r, r, h, 28), toon(color));
      m.position.set(x, y, z); if (o.rx) m.rotation.x = o.rx; if (o.rz) m.rotation.z = o.rz;
      return this.add(m, o.outline === undefined ? 0.022 : o.outline);
    }
    blob(r, color, x, y, z, detail = 1) {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, detail), toon(color));
      m.position.set(x, y, z); return this.add(m, 0.035);
    }
    flat(w, d, color, x, y, z, o = {}) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), o.basic ? new THREE.MeshBasicMaterial({ color }) : toon(color));
      m.rotation.x = -Math.PI / 2; if (o.rz) m.rotation.z = o.rz; m.position.set(x, y, z); m.receiveShadow = true; this.g.add(m); return m;
    }
  }

  function chalkTexture(kind) {
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 410;
    const x = cv.getContext('2d');
    x.fillStyle = '#2F6B4F'; x.fillRect(0, 0, 1024, 410);
    for (let i = 0; i < 40; i++) { x.fillStyle = 'rgba(255,255,255,.05)'; x.fillRect(hash(i) * 1024, hash(i + 99) * 410, 120, 3); }
    x.strokeStyle = '#F5F2E8'; x.fillStyle = '#F5F2E8'; x.lineCap = 'round'; x.lineJoin = 'round';
    if (kind === 'tree') {
      x.lineWidth = 9;
      x.beginPath(); x.moveTo(488, 365); x.quadraticCurveTo(500, 290, 482, 225); x.moveTo(548, 365); x.quadraticCurveTo(532, 290, 552, 225); x.stroke();
      x.beginPath();
      for (let i = 0; i <= 120; i++) { const a = (i / 120) * Math.PI * 2, r = 1 + 0.1 * Math.sin(a * 7); const px = 517 + Math.cos(a) * 150 * r, py = 150 + Math.sin(a) * 92 * r; i ? x.lineTo(px, py) : x.moveTo(px, py); }
      x.stroke();
      x.lineWidth = 7; x.beginPath(); x.moveTo(150, 380); x.bezierCurveTo(330, 345, 680, 400, 900, 360); x.stroke();
      x.font = '700 54px Nunito, system-ui, sans-serif'; x.textAlign = 'left'; x.fillText('REMEMBER?', 700, 95);
      x.strokeStyle = '#F7A1B0'; x.lineWidth = 6; x.beginPath(); x.moveTo(400, 330); x.bezierCurveTo(390, 316, 370, 326, 400, 352); x.bezierCurveTo(430, 326, 410, 316, 400, 330); x.stroke();
    } else {
      x.font = '700 64px Nunito, system-ui, sans-serif'; x.textAlign = 'left';
      x.fillText('Math · Ch. 7', 70, 110);
      x.font = '600 50px Nunito, system-ui, sans-serif';
      x.fillText('x² + 5x + 6 = 0', 70, 210); x.fillText('(x + 2)(x + 3) = 0', 70, 290);
    }
    const t = new THREE.CanvasTexture(cv); return t;
  }


  // ---------- Love Story Reels helpers: neon sign, wall clock, text boards, rain ----------
  function canvasTex(w, h, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.anisotropy = 4; return t; }
  function neonTex(text, on) {
    return canvasTex(512, 200, (x, w, h) => {
      x.font = '900 120px Nunito, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.lineJoin = 'round'; x.lineWidth = 16;
      if (on) { x.shadowColor = '#FF5C93'; x.shadowBlur = 36; x.strokeStyle = '#FF7AA8'; x.strokeText(text, w / 2, h / 2 + 6); x.shadowBlur = 10; x.lineWidth = 6; x.strokeStyle = '#FFE3EE'; x.strokeText(text, w / 2, h / 2 + 6); }
      else { x.strokeStyle = '#5A4B57'; x.strokeText(text, w / 2, h / 2 + 6); x.lineWidth = 5; x.strokeStyle = '#7B6A77'; x.strokeText(text, w / 2, h / 2 + 6); }
    });
  }
  function boardTex(lines, { bg = '#1B1E27', fg = '#FFC94A', w = 512, h = 160, font = 64 } = {}) {
    return canvasTex(w, h, (x) => {
      x.fillStyle = bg; x.fillRect(0, 0, w, h);
      x.fillStyle = fg; x.font = `800 ${font}px Nunito, system-ui, sans-serif`; x.textBaseline = 'middle';
      lines.forEach((ln, i) => { x.textAlign = 'center'; x.fillText(ln, w / 2, (h / (lines.length + 1)) * (i + 1)); });
    });
  }
  function drawClock(x, w, time) {
    const [hh, mm] = String(time || '10:09').split(':').map(Number), c = w / 2, r = w * 0.44;
    x.clearRect(0, 0, w, w);
    x.fillStyle = '#FFF8EC'; x.strokeStyle = '#2A2433'; x.lineWidth = w * 0.04; x.beginPath(); x.arc(c, c, r, 0, Math.PI * 2); x.fill(); x.stroke();
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; x.lineWidth = w * (i % 3 ? 0.012 : 0.025); x.beginPath(); x.moveTo(c + Math.sin(a) * r * 0.78, c - Math.cos(a) * r * 0.78); x.lineTo(c + Math.sin(a) * r * 0.9, c - Math.cos(a) * r * 0.9); x.stroke(); }
    const ha = (((hh % 12) + mm / 60) / 12) * Math.PI * 2, ma = (mm / 60) * Math.PI * 2;
    x.lineCap = 'round'; x.lineWidth = w * 0.035; x.beginPath(); x.moveTo(c, c); x.lineTo(c + Math.sin(ha) * r * 0.5, c - Math.cos(ha) * r * 0.5); x.stroke();
    x.lineWidth = w * 0.022; x.beginPath(); x.moveTo(c, c); x.lineTo(c + Math.sin(ma) * r * 0.74, c - Math.cos(ma) * r * 0.74); x.stroke();
    x.fillStyle = '#E0566F'; x.beginPath(); x.arc(c, c, w * 0.03, 0, Math.PI * 2); x.fill();
  }
  // a neon sign with on/off keys (props.sign [{t, on}]); returns update(t)
  function neonSign(b, text, x, y, z, { w = 1.3, ry = 0, keys = [], light = true } = {}) {
    const onM = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.39), new THREE.MeshBasicMaterial({ map: neonTex(text, true), transparent: true, depthWrite: false, toneMapped: false }));
    const offM = new THREE.Mesh(onM.geometry, new THREE.MeshBasicMaterial({ map: neonTex(text, false), transparent: true, depthWrite: false }));
    for (const m of [onM, offM]) { m.position.set(x, y, z); m.rotation.y = ry; b.g.add(m); }
    const pl = light ? new THREE.PointLight(0xff6f9f, 0, 3.2, 2) : null; if (pl) { pl.position.set(x, y, z + (ry ? 0 : 0.4)); b.g.add(pl); }
    return (t) => { const k = lastKey(keys, t), on = k ? k.on : true; onM.visible = on; offM.visible = !on; if (pl) pl.intensity = on ? 0.9 + 0.05 * Math.sin(t * 9) : 0; };
  }
  // falling rain streaks in a box; positions are a pure function of t
  function rainField(b, { x0, x1, z0, z1, y0 = 0, y1 = 4.4, n = 240, color = 0xB4C6EC, opacity = 0.5, speed = 7.5 }) {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }), geo = new THREE.PlaneGeometry(0.014, 0.38), drops = [];
    for (let i = 0; i < n; i++) { const m = new THREE.Mesh(geo, mat); m.position.set(x0 + hash(i + 11) * (x1 - x0), 0, z0 + hash(i + 57) * (z1 - z0)); m.rotation.z = 0.07; b.g.add(m); drops.push({ m, ph: hash(i + 101), sp: speed * (0.8 + hash(i + 7) * 0.4) }); }
    const H = y1 - y0;
    return (t) => { for (const d of drops) d.m.position.y = y1 - ((d.ph * H + t * d.sp) % H); };
  }
  function windowDrops(b, cx, cy, z, w, h, n = 30) {
    const drops = [];
    for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.012, 0.14 + hash(i + 3) * 0.12), basic(0x9FB6D9, { transparent: true, opacity: 0.7 })); m.position.set(cx - w / 2 + hash(i + 7) * w, cy, z); b.g.add(m); drops.push({ m, ph: hash(i + 31), sp: 1.6 + hash(i + 3) * 1.4 }); }
    return (t) => { for (const d of drops) { const u = (d.ph + t * d.sp * 0.6) % 1; d.m.position.y = cy + h / 2 - u * h; } };
  }

  // ---------- sets ----------
  const SETS = {
    classroom(b, M, props) {
      b.box(14, 0.2, 12, 0xC99A6B, 0, -0.1, 0, { cast: false });
      for (let i = -6; i <= 6; i++) b.box(0.02, 0.01, 12, 0xB0855A, i, 0.005, 0, { cast: false });
      b.box(14, 4.4, 0.2, 0xEDE3D1, 0, 2.2, -4, { cast: false, outline: 0 });
      b.box(14, 1.0, 0.24, 0xB98B5E, 0, 0.5, -3.96, { cast: false, outline: 0.02 });
      b.box(0.2, 4.4, 12, 0xE6DAC4, -6.5, 2.2, 0, { cast: false, outline: 0 });
      b.box(4.4, 1.9, 0.08, 0x8B5E3C, -0.9, 2.15, -3.86);
      const boards = { welcome: chalkTexture('welcome'), tree: chalkTexture('tree') };
      const board = new THREE.Mesh(new THREE.PlaneGeometry(4.1, 1.64), toon(0xffffff, { map: boards.welcome }));
      board.position.set(-0.9, 2.15, -3.81); b.g.add(board);
      b.box(4.4, 0.08, 0.2, 0x8B5E3C, -0.9, 1.18, -3.76);
      // window
      b.box(2.2, 2.0, 0.1, 0x8B5E3C, 2.7, 2.3, -3.88);
      b.box(1.95, 1.75, 0.04, M.window, 2.7, 2.3, -3.82, { outline: 0, material: new THREE.MeshBasicMaterial({ color: M.window }) });
      b.box(0.06, 1.75, 0.08, 0x8B5E3C, 2.7, 2.3, -3.8, { outline: 0 });
      b.box(1.95, 0.06, 0.08, 0x8B5E3C, 2.7, 2.3, -3.8, { outline: 0 });
      // door
      b.box(1.4, 2.7, 0.12, 0xB27B4C, 5.2, 1.35, -3.86);
      b.box(0.08, 0.3, 0.06, 0x8C8F96, 4.65, 1.3, -3.78, { outline: 0 });
      b.box(0.9, 0.6, 0.04, 0xBFE3F5, 5.2, 2.05, -3.79, { outline: 0, material: new THREE.MeshBasicMaterial({ color: M.window }) });
      // clock
      b.cyl(0.28, 0.06, 0xffffff, -4.2, 3.3, -3.86, { rx: Math.PI / 2 });
      b.box(0.03, 0.18, 0.02, 0x222222, -4.2, 3.36, -3.81, { outline: 0 });
      b.box(0.13, 0.03, 0.02, 0x222222, -4.15, 3.3, -3.81, { outline: 0 });
      // cubbies
      b.box(0.5, 1.2, 3.0, 0xC6905A, -6.15, 0.6, -1.6);
      [0xE14B4B, 0x2E86DE, 0xF4C542, 0x3BB273, 0xF4F1E8, 0x2E86DE].forEach((c, i) => b.box(0.05, 0.42, 0.78, c, -5.89, 0.33 + (i % 2) * 0.52, -2.6 + Math.floor(i / 2) * 0.98, { outline: 0 }));
      // desks
      for (const [x, z] of [[-2.8, 0.2], [-2.8, -1.7], [2.8, 0.2], [2.8, -1.7], [-2.8, -3.1], [2.8, -3.1], [-5, 0.2], [5, 0.2]]) {
        b.box(1.1, 0.07, 0.7, 0xD9A66B, x, 0.78, z);
        for (const [dx, dz] of [[-0.48, -0.28], [0.48, -0.28], [-0.48, 0.28], [0.48, 0.28]]) b.box(0.05, 0.76, 0.05, 0x8C8F96, x + dx, 0.38, z + dz, { outline: 0 });
        b.box(0.5, 0.05, 0.45, 0xD9A66B, x, 0.46, z + 0.65);
        b.box(0.5, 0.42, 0.05, 0xD9A66B, x, 0.7, z + 0.88);
      }
      b.box(1.8, 0.85, 0.8, 0xB27B4C, -0.9, 0.425, -2.75);
      b.box(0.35, 0.22, 0.25, 0x3BB273, -1.5, 0.96, -2.75);
      return {
        shots: {
          wide: { pos: [0, 2.8, 7.8], at: [0, 1.2, -0.6] },
          door: { pos: [2.0, 1.7, 2.6], at: [4.8, 1.3, -3.0] },
          board: { pos: [0.9, 1.75, 1.6], at: [-0.3, 1.8, -3.6] },
        },
        update(t) {
          const k = lastKey(props.board, t);
          const want = boards[(k && k.v) || 'welcome'];
          if (board.material.map !== want) { board.material.map = want; board.material.needsUpdate = true; }
        },
      };
    },

    riverside(b, M) {
      b.flat(60, 40, 0x7FAE5E, 0, 0, -6, {});
      // river: a curved band behind the tree
      const shape = new THREE.Shape();
      shape.moveTo(-30, -4.2); shape.bezierCurveTo(-8, -4.8, -2, -2.6, 6, -3.4); shape.bezierCurveTo(12, -4.0, 20, -5.4, 30, -5.0);
      shape.lineTo(30, -8.4); shape.bezierCurveTo(20, -8.8, 12, -7.4, 6, -6.8); shape.bezierCurveTo(-2, -6.0, -8, -8.2, -30, -7.6); shape.closePath();
      const river = new THREE.Mesh(new THREE.ShapeGeometry(shape), toon(0x6FC3E0, { side: THREE.DoubleSide }));
      river.rotation.x = Math.PI / 2; river.position.y = 0.02; river.receiveShadow = true; b.g.add(river);
      for (let i = 0; i < 14; i++) b.flat(0.6 + hash(i) * 0.8, 0.05, 0xE6F6FB, -12 + i * 1.9, 0.03, -5.3 - hash(i + 5) * 1.6, { basic: true });
      // bridge
      b.box(1.6, 0.18, 4.4, 0xB27B4C, 6.5, 0.45, -5.3);
      for (const dx of [-0.75, 0.75]) { b.box(0.08, 0.5, 4.4, 0x8B5E3C, 6.5 + dx, 0.8, -5.3); for (const dz of [-2, -1, 0, 1, 2]) b.box(0.1, 0.6, 0.1, 0x8B5E3C, 6.5 + dx, 0.7, -5.3 + dz); }
      // the tree
      b.cyl(0.38, 3.2, 0x8B5E3C, -0.2, 1.6, -1.9, { r2: 0.3 });
      b.box(0.16, 1.1, 0.16, 0x8B5E3C, 0.45, 2.7, -1.9, { outline: 0 }).rotation.z = -0.6;
      for (const [x, y, z, r, c] of [[-0.2, 3.9, -1.9, 1.6, 0x5E9E4A], [-1.4, 3.3, -1.7, 1.15, 0x6BAF55], [1.1, 3.4, -1.6, 1.2, 0x5E9E4A], [-0.4, 4.6, -2.3, 1.1, 0x6BAF55], [0.6, 3.0, -1.0, 0.9, 0x72B85C]]) b.blob(r, c, x, y, z);
      // hills, bushes, grass tufts
      for (const [x, z, r, c] of [[-12, -16, 7, 0x9CC97A], [0, -19, 8, 0x8FBF70], [13, -15, 6.5, 0x9CC97A]]) b.blob(r, c, x, -r * 0.55, z, 2);
      for (const [x, z] of [[-4, -2.2], [3.6, -1.6], [-6, -0.4], [5.5, 0.4]]) b.blob(0.55, 0x5E9E4A, x, 0.35, z);
      for (let i = 0; i < 18; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.3, 5), toon(0x5E9E4A)); c.position.set(-7 + hash(i) * 14, 0.15, -2.5 + hash(i + 40) * 4.5); b.g.add(c); }
      if (M === MOODS.night) {
        const pts = []; for (let i = 0; i < 160; i++) pts.push((hash(i) - 0.5) * 80, 6 + hash(i + 200) * 20, -30 - hash(i + 400) * 10);
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
        b.g.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xfff6d8, size: 0.25 })));
        const moon = new THREE.Mesh(new THREE.CircleGeometry(1.4, 32), new THREE.MeshBasicMaterial({ color: 0xF4F1D0 })); moon.position.set(9, 12, -32); b.g.add(moon);
      } else {
        const sun = new THREE.Mesh(new THREE.CircleGeometry(2.2, 32), new THREE.MeshBasicMaterial({ color: M === MOODS.day ? 0xFFF1B8 : 0xFFD18A })); sun.position.set(-10, M === MOODS.day ? 14 : 4, -34); b.g.add(sun);
      }
      return { shots: { wide: { pos: [0, 1.9, 8.6], at: [0, 2.1, -1.2] } }, update() {} };
    },

    busstop(b, M, props, actorsRef) {
      // sidewalk and road meet at the curb (no overlap: overlapping planes at the same height flicker)
      b.flat(60, 5.0, 0xCFC8BC, 0, 0, 2.7);
      b.flat(60, 4.4, 0x4A4E5A, 0, 0, -2.0);
      for (let i = -8; i <= 8; i++) b.flat(1.2, 0.12, 0xF4F1E8, i * 2.6, 0.03, -2.0, { basic: true });
      b.box(60, 0.18, 0.3, 0xB7AFA2, 0, 0.09, 0.2, { cast: false });
      // shelter + sign
      b.box(3.2, 0.12, 1.4, 0x5B6F8C, -3.4, 2.5, 1.6);
      for (const x of [-4.9, -1.9]) b.box(0.1, 2.5, 0.1, 0x5B6F8C, x, 1.25, 1.0);
      b.box(3.0, 1.6, 0.05, 0xBFE3F5, -3.4, 1.6, 2.25, { outline: 0.015, material: new THREE.MeshToonMaterial({ color: 0xBFE3F5, gradientMap: GRAD, transparent: true, opacity: 0.45 }) });
      b.box(2.4, 0.12, 0.5, 0xB27B4C, -3.4, 0.55, 1.95);
      b.cyl(0.05, 2.6, 0x8C8F96, 0.9, 1.3, 0.6);
      b.cyl(0.32, 0.06, 0x2E86DE, 0.9, 2.55, 0.6, { rx: Math.PI / 2 });
      // buildings far behind
      for (let i = 0; i < 9; i++) {
        const w = 2.6 + hash(i) * 1.8, h = 3 + hash(i + 7) * 4, x = -16 + i * 4.1;
        b.box(w, h, 2, [0xE9C9B5, 0xD9B0A0, 0xC9D3E0, 0xE8D7B0][i % 4], x, h / 2, -7.5);
        for (let r = 0; r < Math.floor(h / 1.2); r++) for (let c = 0; c < 2; c++) b.box(0.5, 0.55, 0.04, M === MOODS.night ? 0xFFE08A : 0x8FB3D9, x - 0.6 + c * 1.2, 1 + r * 1.2, -6.48, { outline: 0 });
      }
      // the bus (group moved along x by props.bus)
      const bus = new THREE.Group(); b.g.add(bus);
      const bb = new Builder(bus);
      bb.box(6.2, 0.9, 2.3, 0xF2C14E, 0, 0.85, 0);
      bb.box(6.2, 0.35, 2.3, 0xF2C14E, 0, 2.55, 0);
      for (const x of [-3.05, -1.55, 0.05, 1.55, 3.05]) for (const z of [-1.12, 1.12]) bb.box(0.14, 1.35, 0.06, 0xF2C14E, x, 1.72, z, { outline: 0.012 });
      const glass = new THREE.Mesh(new THREE.BoxGeometry(6.0, 1.35, 0.04), new THREE.MeshBasicMaterial({ color: 0xBFE3F5, transparent: true, opacity: 0.28 }));
      glass.position.set(0, 1.72, 1.16); bus.add(glass);
      bb.box(6.0, 1.35, 0.04, 0x30384A, 0, 1.72, -1.1, { outline: 0 });
      for (const x of [-2.1, 2.1]) for (const z of [-1.16, 1.16]) bb.cyl(0.42, 0.25, 0x2B2B2B, x, 0.42, z, { rx: Math.PI / 2 });
      bus.position.set(40, 0, -2.0);
      const busX = (t) => {
        const keys = props.bus || []; if (!keys.length) return 40;
        let x = keys[0].x;
        for (const k of keys) {
          if (t < k.t) break;
          const u = k.dur ? ease(clamp((t - k.t) / k.dur)) : 1;
          x = x + (k.x - x) * u;
        }
        return x;
      };
      return {
        shots: {
          wide: { pos: [0.4, 2.0, 7.2], at: [0, 1.25, -1.0] },
          bus: (t) => { const x = busX(t); return { pos: [x + 0.85, 1.72, 1.15], at: [x + 0.8, 1.62, -2.05] }; },
        },
        busX,
        update(t) { bus.position.x = busX(t); },
      };
    },

    // commuter train at night: bench under a row of windows, city lights streaming past
    train(b, M) {
      const dark = M.window === 0x1E2A4A;
      b.box(18, 0.2, 9, 0x7C8494, 0, -0.1, 0, { cast: false });
      b.flat(18, 0.5, 0xF2C14E, 0, 0.02, 1.6, { basic: true });                       // yellow safety line
      b.box(18, 3.4, 0.2, 0xE8E4DC, 0, 1.7, -2.4, { cast: false, outline: 0 });
      b.box(18, 0.12, 9, 0xD9D6CF, 0, 3.3, 0, { cast: false, outline: 0 });
      for (const x of [-4, 0, 4]) b.box(2.6, 0.05, 0.22, 0xFFF8E6, x, 3.22, -0.6, { outline: 0, material: basic(0xFFF8E6) });
      // bench + backrest
      b.box(15, 0.42, 0.62, 0x3E6FA8, 0, 0.46, -1.95);
      b.box(15, 0.7, 0.16, 0x35609A, 0, 1.0, -2.24);
      b.box(15, 0.25, 0.7, 0x8C8F96, 0, 0.13, -1.95, { outline: 0 });
      // windows with lights streaming past (pure function of t)
      const streaks = [];
      for (let i = -3; i <= 3; i++) {
        const wx = i * 2.4;
        b.box(2.0, 1.05, 0.06, 0xB8BCC4, wx, 2.0, -2.28);
        b.box(1.84, 0.9, 0.04, M.window, wx, 2.0, -2.25, { outline: 0, material: basic(dark ? 0x172240 : M.window) });
        for (let k = 0; k < 4; k++) {
          const m = new THREE.Mesh(new THREE.PlaneGeometry(0.22 + hash(i * 9 + k) * 0.3, 0.05), basic(dark ? [0xFFD98A, 0xFFF3D6, 0x9FD3F2, 0xF7A1B0][k] : 0xFFFFFF, { transparent: true, opacity: dark ? 0.95 : 0.5 }));
          m.position.set(wx, 1.7 + hash(i * 5 + k) * 0.6, -2.22); b.g.add(m); streaks.push({ m, wx, ph: hash(i * 13 + k), sp: 0.9 + hash(k + 50) * 1.2 });
        }
      }
      // ads above the windows
      [0xF7A1B0, 0x9FD3F2, 0xFFD36B, 0xB9E4C9, 0xC9B2F2].forEach((c, i) => b.box(1.5, 0.42, 0.04, c, -4.8 + i * 2.4, 2.86, -2.27, { outline: 0.012 }));
      // grab rail + hanging handles + poles
      b.cyl(0.03, 18, 0xB8BCC4, 0, 2.95, -1.0, { rz: Math.PI / 2 });
      for (let i = -6; i <= 6; i++) {
        b.box(0.04, 0.32, 0.04, 0xF4F1E8, i * 1.1, 2.78, -1.0, { outline: 0 });
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.018, 8, 20), toon(0xF4F1E8)); ring.position.set(i * 1.1, 2.56, -1.0); b.g.add(ring);
      }
      for (const x of [-4.2, 4.2]) b.cyl(0.035, 3.3, 0xB8BCC4, x, 1.65, 0.2);
      // door at the end
      b.box(1.7, 2.7, 0.14, 0xB8BCC4, 7.4, 1.35, -2.25);
      b.box(1.2, 0.8, 0.04, M.window, 7.4, 1.95, -2.16, { outline: 0, material: basic(dark ? 0x172240 : M.window) });
      return {
        shots: { wide: { pos: [0, 2.25, 7.4], at: [0, 1.4, -1.2] } },
        update(t) { for (const s of streaks) { const u = ((s.ph - t * s.sp * 0.5) % 1 + 1) % 1; s.m.position.x = s.wx - 0.8 + u * 1.6; s.m.visible = u > 0.05 && u < 0.95; } },
      };
    },

    // convenience store at night: fridge wall, snack shelves, counter
    konbini(b, M) {
      b.box(16, 0.2, 10, 0xEDEFF2, 0, -0.1, 0, { cast: false });
      for (let i = -8; i <= 8; i++) b.box(0.02, 0.01, 10, 0xD5D9DF, i, 0.005, 0, { cast: false, outline: 0 });
      b.box(16, 6.0, 0.2, 0xF4F4F0, 0, 3.0, -3.6, { cast: false, outline: 0 });
      [0x3BB273, 0xF2994A, 0x2E86DE].forEach((c, i) => b.box(16, 0.16, 0.05, c, 0, 3.0 - i * 0.16, -3.48, { outline: 0, material: basic(c) }));
      // fridge wall (glowing glass doors full of drinks)
      for (let i = 0; i < 4; i++) {
        const x = -5.4 + i * 1.25;
        b.box(1.2, 2.5, 0.5, 0xC9CED6, x, 1.25, -3.25);
        b.box(1.04, 2.2, 0.04, 0xDDF2FF, x, 1.3, -2.99, { outline: 0, material: basic(0xDDF2FF) });
        for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) b.box(0.16, 0.34, 0.04, [0xE14B4B, 0x2E86DE, 0xF4C542, 0x3BB273, 0xF7A1B0][(i + r * 2 + c) % 5], x - 0.36 + c * 0.24, 0.45 + r * 0.55, -2.96, { outline: 0, material: basic([0xE14B4B, 0x2E86DE, 0xF4C542, 0x3BB273, 0xF7A1B0][(i + r * 2 + c) % 5]) });
        b.box(0.04, 0.5, 0.06, 0x8C8F96, x + 0.42, 1.3, -2.94, { outline: 0 });
      }
      // snack shelves on the right
      for (const sx of [1.6, 4.2]) {
        b.box(2.3, 2.0, 0.6, 0xD9DCE2, sx, 1.0, -3.1);
        for (let r = 0; r < 4; r++) {
          b.box(2.3, 0.05, 0.62, 0xB8BCC4, sx, 0.2 + r * 0.5, -2.85, { outline: 0 });
          for (let c = 0; c < 6; c++) { const col = [0xF2994A, 0xE14B4B, 0xF4C542, 0x9B6BD6, 0x3BB273, 0xF7A1B0][(r + c * 3) % 6]; b.box(0.3, 0.32, 0.2, col, sx - 0.9 + c * 0.36, 0.4 + r * 0.5, -2.7, { outline: 0.01 }); }
        }
      }
      // counter + register + steamer
      b.box(2.6, 1.0, 0.8, 0xB8BCC4, -5.2, 0.5, 0.9);
      b.box(2.6, 0.08, 0.86, 0xF4F4F0, -5.2, 1.03, 0.9);
      b.box(0.5, 0.35, 0.4, 0x4A4E5A, -4.6, 1.25, 0.9);
      b.box(0.7, 0.45, 0.45, 0xFFE6B8, -5.7, 1.3, 0.9);
      return { shots: { wide: { pos: [0, 2.4, 7.4], at: [0, 1.35, -1.4] } }, update() {} };
    },

    // school rooftop: chain-link fence, water tank, city behind
    rooftop(b, M) {
      const night = M.window === 0x1E2A4A;
      b.box(30, 0.2, 16, 0xBDB8B0, 0, -0.1, -2, { cast: false });
      for (let i = -7; i <= 7; i++) b.box(0.03, 0.01, 16, 0xA9A49C, i * 2, 0.005, -2, { cast: false, outline: 0 });
      b.box(30, 0.5, 0.4, 0xA9A49C, 0, 0.25, -3.4);
      // fence
      const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128; const c = cv.getContext('2d');
      c.strokeStyle = 'rgba(70,74,90,.75)'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 0); c.lineTo(128, 128); c.moveTo(128, 0); c.lineTo(0, 128); c.stroke();
      const tex = new THREE.CanvasTexture(cv); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(60, 5);
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(30, 2.3), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
      mesh.position.set(0, 1.65, -3.4); b.g.add(mesh);
      for (let i = -12; i <= 12; i++) b.cyl(0.04, 2.4, 0x8C8F96, i * 1.25, 1.7, -3.4, { outline: 0.012 });
      for (const y of [0.5, 2.85]) b.cyl(0.035, 30, 0x8C8F96, 0, y, -3.4, { outline: 0.012, rz: Math.PI / 2 });
      // skyline
      for (let i = 0; i < 14; i++) {
        const w = 2 + hash(i + 3) * 2.4, h = 3 + hash(i + 11) * 8, x = -26 + i * 4, z = -16 - hash(i + 21) * 6;
        b.box(w, h, 2, night ? [0x3A4466, 0x46507A, 0x2F3858][i % 3] : [0xD9C4B8, 0xC9D3E0, 0xE8D7B0, 0xBFC9D9][i % 4], x, h / 2 - 1.5, z, { outline: 0 });
        for (let r = 0; r < Math.floor(h / 1.3); r++) for (let cc = 0; cc < 2; cc++) if (hash(i * 31 + r * 7 + cc) > 0.35) b.box(0.4, 0.45, 0.04, night ? 0xFFE08A : 0x8FB3D9, x - 0.5 + cc, r * 1.3, z + 1.02, { outline: 0, material: basic(night ? 0xFFE08A : 0x9FBFE0) });
      }
      // water tank on legs + stair hut
      for (const [dx, dz] of [[-0.5, -0.4], [0.5, -0.4], [-0.5, 0.4], [0.5, 0.4]]) b.box(0.1, 1.0, 0.1, 0x8C8F96, 6.0 + dx, 0.5, -1.6 + dz, { outline: 0.012 });
      b.cyl(0.85, 1.3, 0xDDE3EA, 6.0, 1.65, -1.6);
      b.box(2.6, 2.8, 2.4, 0xD8D2C8, -6.2, 1.4, -1.6);
      b.box(1.0, 2.0, 0.08, 0x6E7FA0, -5.6, 1.0, -0.38);
      if (night) starsAndMoon(b);
      else { const sun = new THREE.Mesh(new THREE.CircleGeometry(2.2, 32), basic(M === MOODS.day ? 0xFFF1B8 : 0xFFD18A)); sun.position.set(-10, M === MOODS.day ? 14 : 3, -34); b.g.add(sun); }
      return { shots: { wide: { pos: [0, 2.0, 7.6], at: [0, 1.5, -1.4] } }, update() {} };
    },

    // her bedroom at night: bed, window with the moon, desk lamp, plushie
    bedroom(b, M) {
      const night = M.window === 0x1E2A4A;
      b.box(12, 0.2, 9, 0xC99A6B, 0, -0.1, 0, { cast: false });
      for (let i = -6; i <= 6; i++) b.box(0.02, 0.01, 9, 0xB0855A, i, 0.005, 0, { cast: false, outline: 0 });
      const rug = b.cyl(1.6, 0.03, 0xF4C7D2, 0.2, 0.02, 0.4, { outline: 0 }); rug.scale.z = 0.6;
      b.box(12, 3.6, 0.2, 0xF6D9DE, 0, 1.8, -2.9, { cast: false, outline: 0 });
      b.box(0.2, 3.6, 9, 0xEFCFD6, -5.2, 1.8, 0, { cast: false, outline: 0 });
      b.box(12, 0.12, 0.24, 0xE7B9C4, 0, 0.06, -2.78, { outline: 0 });
      // window + curtains
      b.box(2.0, 1.6, 0.1, 0xFFFFFF, 2.2, 2.1, -2.82);
      b.box(1.8, 1.4, 0.04, M.window, 2.2, 2.1, -2.76, { outline: 0, material: basic(night ? 0x22305A : M.window) });
      if (night) { const moon = new THREE.Mesh(new THREE.CircleGeometry(0.18, 24), basic(0xF4F1D0)); moon.position.set(2.6, 2.45, -2.73); b.g.add(moon); }
      b.box(0.06, 1.4, 0.06, 0xFFFFFF, 2.2, 2.1, -2.74, { outline: 0 });
      for (const dx of [-1.25, 1.25]) b.box(0.45, 2.0, 0.08, 0xC9B2F2, 2.2 + dx, 2.0, -2.7);
      // bed with blanket + pillow
      b.box(2.4, 0.5, 2.0, 0xB27B4C, -3.6, 0.25, -1.7);
      b.box(2.3, 0.3, 1.9, 0xFFFFFF, -3.6, 0.62, -1.7, { outline: 0.015 });
      b.box(2.32, 0.18, 1.3, 0xC9B2F2, -3.6, 0.82, -1.35);
      b.box(0.9, 0.24, 0.5, 0xFFF4E6, -3.6, 0.92, -2.4);
      b.box(2.4, 1.2, 0.12, 0xB27B4C, -3.6, 0.9, -2.74);
      // plushie bear on the bed
      b.blob(0.22, 0xE9C29A, -4.3, 1.1, -2.3); b.blob(0.16, 0xE9C29A, -4.3, 1.42, -2.28); for (const d of [-1, 1]) b.blob(0.06, 0xE9C29A, -4.3 + d * 0.11, 1.56, -2.3);
      // desk + lamp + shelf + posters
      b.box(1.8, 0.08, 0.8, 0xD9A66B, 4.0, 0.9, -2.3);
      for (const [dx, dz] of [[-0.8, -0.3], [0.8, -0.3], [-0.8, 0.3], [0.8, 0.3]]) b.box(0.06, 0.9, 0.06, 0xB27B4C, 4.0 + dx, 0.45, -2.3 + dz, { outline: 0 });
      b.cyl(0.03, 0.55, 0x4A4E5A, 4.5, 1.2, -2.4, { outline: 0.01 });
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.24, 20, 1, true), toon(0xFFD36B, { side: THREE.DoubleSide })); shade.position.set(4.5, 1.5, -2.4); b.g.add(shade);
      if (night) { const lamp = new THREE.PointLight(0xffc98a, 1.1, 6); lamp.position.set(4.4, 1.45, -2.1); b.g.add(lamp); }
      b.box(1.6, 0.06, 0.3, 0xB27B4C, -1.0, 2.3, -2.7);
      [0xE14B4B, 0x2E86DE, 0xF4C542, 0x3BB273, 0xF7A1B0, 0x9B6BD6].forEach((c, i) => b.box(0.14, 0.34 + hash(i) * 0.1, 0.22, c, -1.6 + i * 0.2, 2.5, -2.7, { outline: 0.01 }));
      b.box(0.9, 1.2, 0.03, 0x9FD3F2, -1.0, 1.4, -2.78, { outline: 0.012 });
      b.box(0.7, 0.9, 0.03, 0xFFD36B, 0.2, 1.7, -2.78, { outline: 0.012 });
      return { shots: { wide: { pos: [0, 2.3, 6.9], at: [0, 1.25, -1.1] } }, update() {} };
    },

    // cozy living room on a stormy night: rug, couch, rainy window, floor lamp, candles on the floor
    livingroom(b, M, props) {
      b.box(14, 0.2, 10, 0x7A5A44, 0, -0.1, 0, { cast: false });
      for (let i = -7; i <= 7; i++) b.box(0.02, 0.01, 10, 0x664a37, i * 0.9, 0.005, 0, { cast: false, outline: 0 });
      const rug = b.cyl(2.3, 0.03, 0xB8876A, 0, 0.02, 0.2, { outline: 0 }); rug.scale.z = 0.62;
      const rug2 = b.cyl(1.9, 0.035, 0xC99A7C, 0, 0.025, 0.2, { outline: 0 }); rug2.scale.z = 0.6;
      b.box(14, 4.0, 0.2, 0xC8B49C, 0, 2.0, -2.7, { cast: false, outline: 0 });
      b.box(0.2, 4.0, 10, 0xBFA98F, -4.6, 2.0, 0, { cast: false, outline: 0 });
      b.box(14, 0.14, 0.22, 0x9C7E64, 0, 0.07, -2.58, { outline: 0 });
      // couch behind them
      b.box(3.6, 0.42, 1.0, 0x6F7F99, -0.2, 0.32, -1.85);
      b.box(3.6, 0.8, 0.3, 0x65748C, -0.2, 0.85, -2.25);
      for (const d of [-1, 1]) b.box(0.32, 0.7, 1.0, 0x65748C, -0.2 + d * 1.95, 0.45, -1.85);
      for (const d of [-0.85, 0.85]) b.box(1.6, 0.18, 0.9, 0x7C8CA6, -0.2 + d, 0.6, -1.8);
      b.box(0.5, 0.42, 0.18, 0xE6B8A2, -1.4, 0.85, -2.0);
      const throwB = b.box(1.1, 0.12, 0.85, 0xE8C9A0, 1.0, 0.75, -1.75); throwB.rotation.z = 0.08;
      // window with rain + lightning
      b.box(1.9, 1.7, 0.1, 0x5A4636, 2.4, 2.2, -2.62);
      const glass = b.box(1.7, 1.5, 0.04, 0x1A2238, 2.4, 2.2, -2.56, { outline: 0, material: basic(0x1A2238) });
      b.box(0.06, 1.5, 0.06, 0x5A4636, 2.4, 2.2, -2.53, { outline: 0 }); b.box(1.7, 0.06, 0.06, 0x5A4636, 2.4, 2.2, -2.53, { outline: 0 });
      for (const d of [-1.1, 1.1]) b.box(0.4, 2.1, 0.08, 0x8E5B5B, 2.4 + d, 2.15, -2.5);
      const drops = [];
      for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.012, 0.16 + hash(i) * 0.12), basic(0x9FB6D9, { transparent: true, opacity: 0.7 })); m.position.set(2.4 - 0.8 + hash(i + 7) * 1.6, 2.2, -2.535); b.g.add(m); drops.push({ m, ph: hash(i + 31), sp: 1.6 + hash(i + 3) * 1.4 }); }
      // floor lamp (glows when the power is on)
      b.cyl(0.18, 0.05, 0x3A3340, 3.4, 0.03, -1.4);
      b.cyl(0.03, 1.9, 0x3A3340, 3.4, 0.98, -1.4, { outline: 0.012 });
      const shadeMat = toon(0xF2D7A6, { side: THREE.DoubleSide, emissive: new THREE.Color(0xFFD28A), emissiveIntensity: 0.6 });
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.4, 24, 1, true), shadeMat); shade.position.set(3.4, 2.0, -1.4); b.g.add(shade);
      // shelf with books + plant
      b.box(1.4, 0.06, 0.32, 0x6B4E3A, -2.9, 1.7, -2.5); b.box(1.4, 0.06, 0.32, 0x6B4E3A, -2.9, 1.2, -2.5);
      [0x8E5B5B, 0x6F7F99, 0xC9A27A, 0x7A8C6E, 0xB8876A].forEach((c, i) => b.box(0.16, 0.36, 0.24, c, -3.4 + i * 0.2, 1.38, -2.5, { outline: 0.01 }));
      b.cyl(0.12, 0.2, 0xB8876A, -2.5, 1.83, -2.5, { outline: 0.012 }); b.blob(0.2, 0x6E8F5E, -2.5, 2.05, -2.5);
      // playing cards scattered on the rug
      for (let i = 0; i < 7; i++) { const c = b.box(0.16, 0.012, 0.23, 0xF6F1E7, -0.5 + hash(i + 2) * 1.0, 0.045, 0.5 + hash(i + 9) * 0.35, { outline: 0.006 }); c.rotation.y = hash(i + 4) * 2; }
      // two pillar candles in the foreground
      const candles = [];
      for (const [cx, cz, h] of [[-1.05, 1.05, 0.34], [1.15, 0.95, 0.26]]) {
        b.cyl(0.085, h, 0xF4ECDD, cx, h / 2, cz, { outline: 0.01 });
        const flame = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.1, 12), basic(0xFFC266, { toneMapped: false })); flame.position.set(cx, h + 0.06, cz); b.g.add(flame);
        const halo = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshBasicMaterial({ map: radialTex([[0, 'rgba(255,214,140,.85)'], [0.4, 'rgba(255,170,90,.25)'], [1, 'rgba(255,150,80,0)']]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
        halo.position.set(cx, h + 0.07, cz + 0.02); b.g.add(halo);
        const light = new THREE.PointLight(0xffa860, 0, 4, 2); light.position.set(cx, h + 0.25, cz + 0.2); b.g.add(light);
        candles.push({ flame, halo, light, seed: cx });
      }
      const blanketKeys = props.blanket || [];
      return {
        shots: {
          wide: { pos: [0, 1.35, 5.4], at: [0, 0.8, -0.6] },
          window: { pos: [2.1, 2.05, -0.2], at: [2.4, 2.15, -2.6] },             // rain on the glass
          candles: { pos: [0.05, 0.62, 2.9], at: [0.0, 0.5, 0.6] },               // low, candles in front, them behind
        },
        update(t, L) {
          for (const d of drops) { const u = ((d.ph + t * d.sp * 0.6) % 1); d.m.position.y = 2.2 + 0.7 - u * 1.4; }
          const n = L ? L.candles : 0;
          candles.forEach((c, i) => {
            const on = i < n, fl = 1 + 0.12 * Math.sin(t * 11 + c.seed * 7) + 0.08 * Math.sin(t * 23 + c.seed);
            c.flame.visible = c.halo.visible = on; c.flame.scale.set(1, fl, 1);
            c.light.intensity = on ? 0.75 * fl : 0;
          });
          const flash = L ? L.flash : 0;
          glass.material.color.setHex(flash > 0 ? 0xE8F0FF : 0x1A2238);
          shadeMat.emissiveIntensity = L && L.power ? 0.9 : 0;
          const bk = lastKey(blanketKeys, t); throwB.visible = !bk || bk.on;
        },
      };
    },

    // cosy cafe: a tall window table in front of them (hides legs), latte cup, wall clock, speaker playing a song
    cafe(b, M, props) {
      b.box(14, 0.2, 10, 0xB98B5E, 0, -0.1, 0, { cast: false });
      for (let i = -7; i <= 7; i++) b.box(0.02, 0.01, 10, 0xA57A50, i * 0.8, 0.005, 0, { cast: false, outline: 0 });
      b.box(14, 4.2, 0.2, 0xD9BE9C, 0, 2.1, -2.8, { cast: false, outline: 0 });
      b.box(14, 1.1, 0.24, 0x7A5A44, 0, 0.55, -2.76, { cast: false, outline: 0.02 });
      // menu board + shelves + plants
      b.box(2.4, 1.3, 0.08, 0x2E3B35, -3.2, 2.5, -2.66);
      const mcv = document.createElement('canvas'); mcv.width = 512; mcv.height = 280; const mx = mcv.getContext('2d');
      mx.fillStyle = '#2E3B35'; mx.fillRect(0, 0, 512, 280); mx.fillStyle = '#F5F2E8'; mx.font = '700 46px Nunito, sans-serif'; mx.fillText('MENU', 190, 60);
      mx.font = '600 30px Nunito, sans-serif'; ['latte ........ 4', 'iced latte ... 5', 'cocoa ........ 4', 'cake ......... 6'].forEach((l, i) => mx.fillText(l, 60, 110 + i * 42));
      const menu = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.2), toon(0xffffff, { map: new THREE.CanvasTexture(mcv) })); menu.position.set(-3.2, 2.5, -2.61); b.g.add(menu);
      for (const [x, y] of [[2.9, 2.9], [-5.2, 1.8]]) { b.box(1.4, 0.06, 0.3, 0x7A5A44, x, y, -2.62); b.cyl(0.13, 0.22, 0xC9A27A, x - 0.3, y + 0.14, -2.6, { outline: 0.01 }); b.blob(0.22, 0x6E9F5A, x - 0.3, y + 0.38, -2.6); b.cyl(0.11, 0.2, 0xE0566F, x + 0.3, y + 0.13, -2.6, { outline: 0.01 }); }
      b.cyl(0.25, 0.5, 0xC9A27A, 5.2, 0.25, -2.2); b.blob(0.55, 0x5E9E4A, 5.2, 0.95, -2.2);
      // window to the street
      b.box(3.0, 1.9, 0.1, 0x7A5A44, 0.6, 2.2, -2.68);
      b.box(2.8, 1.7, 0.04, M.window, 0.6, 2.2, -2.62, { outline: 0, material: basic(M.window) });
      for (const [x, h, c] of [[-0.3, 0.9, 0xD9B0A0], [0.5, 1.2, 0xC9D3E0], [1.4, 0.8, 0xE8D7B0]]) b.box(0.7, h, 0.02, c, x, 1.35 + h / 2, -2.6, { outline: 0, material: basic(c) });
      b.box(0.06, 1.7, 0.06, 0x7A5A44, 0.6, 2.2, -2.6, { outline: 0 });
      // wall clock (hands spin back during a rewind)
      b.cyl(0.36, 0.06, 0xFFFFFF, 3.4, 3.35, -2.67, { rx: Math.PI / 2 });
      const hand = (len, w) => { const g = new THREE.Group(); g.position.set(3.4, 3.35, -2.62); const m = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.02), basic(0x2A2433)); m.position.y = len / 2; g.add(m); b.g.add(g); return g; };
      const hourH = hand(0.18, 0.04), minH = hand(0.28, 0.03);
      // speaker on the wall + notes when the song plays
      b.box(0.36, 0.5, 0.26, 0x3A3340, -1.2, 3.2, -2.6); b.cyl(0.11, 0.03, 0x1E1A22, -1.2, 3.25, -2.46, { rx: Math.PI / 2, outline: 0.008 });
      const ncv = document.createElement('canvas'); ncv.width = ncv.height = 64; const nx = ncv.getContext('2d');
      nx.fillStyle = '#7A5BB5'; nx.font = '900 54px sans-serif'; nx.fillText('♪', 14, 52);
      const notes = []; for (let i = 0; i < 4; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(ncv), transparent: true, depthWrite: false })); s.scale.set(0.2, 0.2, 1); b.g.add(s); notes.push(s); }
      // counter + espresso machine at the side
      b.box(2.6, 1.1, 0.8, 0x7A5A44, -5.0, 0.55, -1.2); b.box(2.6, 0.08, 0.86, 0xF4F1E8, -5.0, 1.12, -1.2);
      b.box(0.7, 0.55, 0.45, 0x9AA3AE, -5.4, 1.42, -1.25); b.cyl(0.05, 0.12, 0x3A3340, -5.4, 1.26, -1.0, { outline: 0.008 });
      // the window table in front of them
      b.box(2.6, 0.08, 0.7, 0xD9A66B, 0, 1.02, 0.95);
      b.box(2.4, 0.06, 0.06, 0x8C8F96, 0, 0.6, 0.95, { outline: 0 });
      for (const dx of [-1.15, 1.15]) b.box(0.07, 1.0, 0.07, 0x8C8F96, dx, 0.5, 0.95, { outline: 0 });
      // her latte (props.cup keys: { t, s: 'up' | 'spill' | 'moved', x })
      const cup = new THREE.Group(); b.g.add(cup);
      const cb = new Builder(cup);
      cb.cyl(0.075, 0.2, 0xF4F1E8, 0, 0.1, 0, { r2: 0.09, outline: 0.008 }); cb.cyl(0.092, 0.03, 0xE0566F, 0, 0.21, 0, { outline: 0.006 }); cb.cyl(0.078, 0.06, 0xC9A27A, 0, 0.1, 0, { outline: 0 });
      const puddle = new THREE.Mesh(new THREE.CircleGeometry(0.22, 24), basic(0xC9A27A)); puddle.rotation.x = -Math.PI / 2; puddle.scale.set(1.4, 0.8, 1); b.g.add(puddle);
      const ck = props.cup || [];
      return {
        shots: {
          wide: { pos: [0, 2.1, 6.4], at: [0, 1.35, -0.8] },
          cup: { pos: [0.55, 1.42, 2.25], at: [0.45, 1.05, 0.95] },
          clock: { pos: [3.1, 3.2, -1.2], at: [3.4, 3.35, -2.66] },
          speaker: { pos: [-0.6, 2.9, 0.6], at: [-1.2, 3.25, -2.6] },
        },
        update(t) {
          // clock: normal time, but every rewind spins the hands back
          let back = 0; for (const [a, z] of props.rewind || []) back += clamp((t - a) / (z - a));
          const ang = t * 0.05 - back * Math.PI * 2;
          minH.rotation.z = -ang * 12; hourH.rotation.z = -ang;
          // notes float out of the speaker while the song plays
          const playing = (props.song || []).some(([a, z]) => t >= a && t < z);
          notes.forEach((s, i) => { const u = ((t * 0.5 + i / 4) % 1); s.visible = playing; s.position.set(-1.2 + Math.sin(u * 6 + i) * 0.25, 3.45 + u * 0.7, -2.4); s.material.opacity = 1 - u; });
          // latte
          const k = lastKey(ck, t) || { t: 0, s: 'up' };
          const x0 = k.x != null ? k.x : 0.42, u = clamp((t - k.t) / 0.35);
          cup.position.set(k.s === 'moved' ? x0 + 0.55 * ease(u) : x0, 1.06, 0.9);
          cup.rotation.z = k.s === 'spill' ? -Math.PI / 2 * ease(clamp((t - k.t) / 0.18)) : 0;
          if (k.s === 'spill') cup.position.y = 1.06 + 0.08;
          puddle.visible = k.s === 'spill' && t - k.t > 0.12; puddle.position.set(x0 + 0.22, 1.065, 0.92);
          const ps = clamp((t - k.t - 0.12) / 0.4); puddle.scale.set(1.4 * ps + 0.01, 0.8 * ps + 0.01, 1);
        },
      };
    },

    // park path at sunset: bench, lamp post, trees, the walk home
    park(b, M) {
      b.flat(60, 40, 0x86B86A, 0, 0, -6, {});
      b.flat(60, 2.2, 0xD8C3A0, 0, 0.01, 0.6, {});
      b.box(2.4, 0.08, 0.55, 0x8B5E3C, -2.2, 0.55, -1.1); b.box(2.4, 0.5, 0.08, 0x8B5E3C, -2.2, 0.85, -1.35);
      for (const dx of [-1.05, 1.05]) b.box(0.08, 0.55, 0.5, 0x3A3340, -2.2 + dx, 0.28, -1.1, { outline: 0.01 });
      b.cyl(0.05, 3.2, 0x3A3340, 2.6, 1.6, -0.9, { outline: 0.012 });
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), basic(M === MOODS.night ? 0xFFE08A : 0xFFF1C9)); lamp.position.set(2.6, 3.25, -0.9); b.g.add(lamp);
      for (const [x, z, s] of [[-5, -3, 1.2], [5.5, -3.5, 1.4], [-1, -5, 1.0], [8, -2, 1.1], [-8, -2.5, 1.3]]) { b.cyl(0.18 * s, 1.6 * s, 0x8B5E3C, x, 0.8 * s, z, { r2: 0.13 * s }); b.blob(0.95 * s, 0x5E9E4A, x, 2.0 * s, z); b.blob(0.7 * s, 0x6BAF55, x + 0.5 * s, 1.7 * s, z + 0.3); }
      for (const [x, z, r, c] of [[-12, -16, 7, 0x9CC97A], [0, -19, 8, 0x8FBF70], [13, -15, 6.5, 0x9CC97A]]) b.blob(r, c, x, -r * 0.55, z, 2);
      if (M === MOODS.night) starsAndMoon(b);
      else { const sun = new THREE.Mesh(new THREE.CircleGeometry(2.4, 32), basic(M === MOODS.day ? 0xFFF1B8 : 0xFFC27A)); sun.position.set(-9, M === MOODS.day ? 14 : 3, -34); b.g.add(sun); }
      return { shots: { wide: { pos: [0, 1.9, 7.6], at: [0, 1.3, -1.0] } }, update() {} };
    },

    // a rich family's study: tall bookshelves, a huge window with curtains, a chandelier, a desk for two, a whiteboard
    study(b, M) {
      const night = M === MOODS.night || M === MOODS.lamp;
      b.box(14, 0.2, 10, 0x8A5A3C, 0, -0.1, 0, { cast: false });
      for (let i = -7; i <= 7; i++) b.box(0.02, 0.01, 10, 0x74492F, i * 0.7, 0.005, 0, { cast: false, outline: 0 });
      b.flat(5.2, 3.0, 0x7A2E3A, 0, 0.012, 0.2, {});                                       // red rug
      b.flat(4.8, 2.6, 0xA8434F, 0, 0.014, 0.2, {});
      b.box(14, 4.6, 0.2, 0xEDE3D0, 0, 2.3, -3.0, { cast: false, outline: 0 });              // back wall
      b.box(14, 0.9, 0.08, 0xD8C8AA, 0, 0.45, -2.88, { cast: false, outline: 0.012 });       // wainscot
      // bookshelves left and right
      for (const x of [-4.3, 4.3]) {
        b.box(2.4, 3.6, 0.5, 0x5A3A26, x, 1.8, -2.65);
        for (let r = 0; r < 5; r++) {
          b.box(2.2, 0.06, 0.44, 0x4A2E1E, x, 0.4 + r * 0.7, -2.62, { outline: 0 });
          for (let c = 0; c < 9; c++) { const col = [0x8C2F39, 0x2E5D7A, 0xC99A3B, 0x3C6E47, 0x6B4A8C][(r * 3 + c + (x > 0 ? 2 : 0)) % 5]; b.box(0.18, 0.5, 0.3, col, x - 0.95 + c * 0.235, 0.68 + r * 0.7, -2.6, { outline: 0.006 }); }
        }
      }
      // big window with curtains
      b.box(2.8, 2.6, 0.06, 0x6B4A34, 0, 2.2, -2.88);
      b.box(2.6, 2.4, 0.04, night ? 0x1E2A4A : M.window, 0, 2.2, -2.84, { outline: 0, material: basic(night ? 0x1E2A4A : M.window) });
      b.box(0.06, 2.4, 0.05, 0x6B4A34, 0, 2.2, -2.82, { outline: 0 }); b.box(2.6, 0.06, 0.05, 0x6B4A34, 0, 2.2, -2.82, { outline: 0 });
      for (const x of [-1.7, 1.7]) b.box(0.6, 3.2, 0.14, 0xB8434F, x, 2.0, -2.76);
      // chandelier
      b.cyl(0.02, 0.8, 0xC9A23B, 0, 4.0, -0.6, { outline: 0 });
      b.cyl(0.5, 0.12, 0xC9A23B, 0, 3.55, -0.6, { outline: 0.01 });
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), basic(0xFFF1C9)); bulb.position.set(Math.cos(a) * 0.48, 3.66, -0.6 + Math.sin(a) * 0.48); b.g.add(bulb); }
      const ch = new THREE.PointLight(0xffe7b8, night ? 0.6 : 0.25, 7); ch.position.set(0, 3.3, -0.4); b.g.add(ch);
      // the study desk (in front of them) and a whiteboard
      b.box(2.8, 0.1, 0.9, 0x6B4A34, 0, 0.95, 1.1); for (const dx of [-1.3, 1.3]) b.box(0.1, 0.9, 0.8, 0x5A3A26, dx, 0.45, 1.1);
      b.box(0.5, 0.06, 0.36, 0xFFFDF4, -0.55, 1.03, 1.05, { outline: 0.006 }); b.box(0.5, 0.06, 0.36, 0xFFFDF4, 0.5, 1.03, 1.1, { outline: 0.006 });
      b.box(1.8, 1.1, 0.06, 0xFFFFFF, 2.2, 2.0, -2.82, { outline: 0.012 }); b.box(1.9, 1.2, 0.04, 0x8C8F96, 2.2, 2.0, -2.86, { outline: 0 });
      return {
        shots: {
          wide: { pos: [0, 2.2, 6.6], at: [0, 1.4, -0.8] },
          desk: { pos: [0.4, 1.55, 2.6], at: [0, 1.0, 1.0] },
          window: { pos: [0.3, 2.1, 0.9], at: [0, 2.2, -2.8] },
          board: { pos: [1.9, 1.9, 0.8], at: [2.2, 2.0, -2.8] },
        },
        update() {},
      };
    },

    // a small hilltop shrine: torii gate, stone path, lanterns, a rack of wish boards, an offering box
    shrine(b, M) {
      const night = M === MOODS.night;
      b.flat(60, 40, 0x7FA866, 0, 0, -6, {});
      b.flat(2.2, 30, 0xC9BFAF, 0, 0.01, -2, {});                                        // stone path
      for (let z = 2; z > -14; z -= 0.9) b.box(1.9, 0.05, 0.7, 0xB5AA98, 0, 0.03, z, { outline: 0.006 });
      // torii
      for (const x of [-1.6, 1.6]) b.cyl(0.13, 3.4, 0xD2452F, x, 1.7, -2.6, { outline: 0.014 });
      b.box(4.4, 0.24, 0.32, 0xD2452F, 0, 3.25, -2.6); b.box(4.9, 0.16, 0.38, 0x2A2433, 0, 3.45, -2.6);
      b.box(3.6, 0.16, 0.22, 0xD2452F, 0, 2.7, -2.6); b.box(0.22, 0.55, 0.24, 0xD2452F, 0, 2.98, -2.6);
      // shrine hall behind
      b.box(3.2, 1.6, 1.8, 0xB8432F, 0, 0.8, -7.2); b.box(4.0, 0.25, 2.6, 0x3A3340, 0, 1.75, -7.2);
      b.box(3.4, 0.7, 2.2, 0x3A3340, 0, 2.15, -7.2, {});
      b.box(1.2, 0.6, 0.6, 0x8B5E3C, 0, 0.3, -5.9);                                       // offering box
      // stone lanterns
      for (const x of [-1.5, 1.5]) {
        b.box(0.4, 0.12, 0.4, 0x9A9488, x, 0.06, -1.0); b.cyl(0.08, 0.7, 0x9A9488, x, 0.45, -1.0, { outline: 0.01 });
        b.box(0.44, 0.34, 0.44, night ? 0xFFE08A : 0xD8D2C4, x, 0.97, -1.0, { material: night ? basic(0xFFE08A) : undefined, outline: 0.012 });
        b.box(0.6, 0.12, 0.6, 0x9A9488, x, 1.2, -1.0);
        if (night) { const l = new THREE.PointLight(0xffd48a, 0.5, 3.5); l.position.set(x, 1.0, -0.8); b.g.add(l); }
      }
      // wish-board rack (ema) on the right
      b.box(1.8, 0.08, 0.12, 0x5A4636, 2.9, 1.7, -1.6); for (const x of [2.1, 3.7]) b.box(0.1, 1.7, 0.1, 0x5A4636, x, 0.85, -1.6);
      for (let i = 0; i < 6; i++) b.box(0.22, 0.17, 0.03, 0xE8D3A8, 2.25 + i * 0.27, 1.5 - (i % 2) * 0.05, -1.52, { outline: 0.006 });
      // trees
      for (const [x, z, sc] of [[-4.5, -4, 1.4], [4.8, -4.5, 1.5], [-6.5, -8, 1.8], [6.8, -8.5, 1.7], [-3, -10, 1.6], [3.2, -11, 1.5]]) { b.cyl(0.18 * sc, 1.6 * sc, 0x6B4A34, x, 0.8 * sc, z, { r2: 0.13 * sc }); b.blob(1.0 * sc, 0x3F7A45, x, 2.1 * sc, z); b.blob(0.75 * sc, 0x4C8A50, x + 0.5 * sc, 1.8 * sc, z + 0.3); }
      if (night) starsAndMoon(b);
      else { const sun = new THREE.Mesh(new THREE.CircleGeometry(2.4, 32), basic(M === MOODS.day ? 0xFFF1B8 : 0xFFC27A)); sun.position.set(-9, M === MOODS.day ? 14 : 3, -34); b.g.add(sun); }
      return {
        shots: {
          wide: { pos: [0, 1.9, 7.2], at: [0, 1.5, -1.5] },
          torii: { pos: [0, 0.6, 5.0], at: [0, 2.4, -2.6] },
          ema: { pos: [2.4, 1.5, 0.6], at: [2.9, 1.45, -1.6] },
        },
        update() {},
      };
    },

    // "Thin Walls": the 4th-floor hallway of an old apartment building, doors 4B (hers) and 4C (his)
    hallway(b, M, props) {
      b.box(16, 0.2, 8, 0x8E6A4E, 0, -0.1, 0, { cast: false });
      b.flat(16, 1.3, 0x9C4A4A, 0, 0.012, 0.3, {});                                   // runner rug
      // back wall built in pieces around two real doorways (4B, 4C), each with a small lit room behind it,
      // so a character can walk out through the door instead of appearing in front of the wall
      const DOORS = [['4B', -1.7, 0xE9D2B4], ['4C', 1.7, 0xC9D6E3]], DW = 1.16, DH = 2.3;
      const gaps = DOORS.map(([, x]) => [x - DW / 2, x + DW / 2]);
      const strips = (y, h, d, z, color, o) => {           // a horizontal strip with holes where the doors are
        let from = -8;
        for (const [a, c] of [...gaps, [8, 8]]) { if (c > from && a > from) b.box(a - from, h, d, color, (a + from) / 2, y, z, o); from = c; }
      };
      strips(2.1, 4.2, 0.2, -1.7, 0xC9B293, { cast: false, outline: 0 });
      for (const [, x] of DOORS) b.box(DW, 4.2 - DH, 0.2, 0xC9B293, x, DH + (4.2 - DH) / 2, -1.7, { cast: false, outline: 0 }); // above each door
      strips(0.45, 0.9, 0.06, -1.58, 0xB89B78, { cast: false, outline: 0.012 }); // wainscot
      strips(0.92, 0.08, 0.1, -1.56, 0x7A5A44, { outline: 0 });
      strips(0.07, 0.14, 0.16, -1.56, 0x7A5A44, { outline: 0 });
      const doors = {};
      for (const [id, x, roomColor] of DOORS) {
        // frame: two posts and a head, around the opening
        b.box(0.12, DH + 0.1, 0.18, 0x5A4636, x - DW / 2 - 0.06, (DH + 0.1) / 2, -1.56);
        b.box(0.12, DH + 0.1, 0.18, 0x5A4636, x + DW / 2 + 0.06, (DH + 0.1) / 2, -1.56);
        b.box(DW + 0.24, 0.12, 0.18, 0x5A4636, x, DH + 0.06, -1.56);
        // the room behind: side walls, back wall, a coat hook and a warm light
        b.box(0.12, 3.0, 2.2, roomColor, x - 0.95, 1.5, -2.85, { cast: false, outline: 0 });
        b.box(0.12, 3.0, 2.2, roomColor, x + 0.95, 1.5, -2.85, { cast: false, outline: 0 });
        b.box(2.0, 3.0, 0.12, roomColor, x, 1.5, -3.95, { cast: false, outline: 0 });
        b.flat(1.8, 2.2, 0xA88464, x, 0.004, -2.85, {});
        b.box(0.5, 0.06, 0.1, 0x5A4636, x + 0.45, 1.7, -3.86, { outline: 0.008 });
        b.box(0.34, 0.5, 0.04, 0x5B7DB1, x + 0.45, 1.4, -3.84, { outline: 0.008 });
        const roomL = new THREE.PointLight(0xffe2b0, 0.5, 3); roomL.position.set(x, 2.4, -2.8); b.g.add(roomL);
        const hinge = new THREE.Group(); hinge.position.set(x - 0.58, 0, -1.5); b.g.add(hinge);
        const hb = new Builder(hinge);
        hb.box(1.16, 2.3, 0.07, 0x9C6B48, 0.58, 1.15, 0);
        hb.box(0.9, 0.9, 0.02, 0x8A5C3C, 0.58, 1.65, 0.045, { outline: 0.008 }); hb.box(0.9, 0.7, 0.02, 0x8A5C3C, 0.58, 0.6, 0.045, { outline: 0.008 });
        hb.cyl(0.05, 0.08, 0xF2C14E, 1.02, 1.1, 0.07, { rx: Math.PI / 2, outline: 0.006 });
        const pc = document.createElement('canvas'); pc.width = 128; pc.height = 64; const px = pc.getContext('2d');
        px.fillStyle = '#F4E9D2'; px.fillRect(0, 0, 128, 64); px.fillStyle = '#2A2433'; px.font = '900 44px Nunito, sans-serif'; px.textAlign = 'center'; px.fillText(id, 64, 48);
        const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.18), toon(0xffffff, { map: new THREE.CanvasTexture(pc) })); plate.position.set(x, 2.68, -1.48); b.g.add(plate);
        doors[id] = hinge;
      }
      // wall lamps, a fire extinguisher, a window at the end
      for (const x of [-4.2, 0, 4.2]) { b.box(0.3, 0.2, 0.12, 0xF2E2B8, x, 2.95, -1.55, { outline: 0.01 }); }
      const lampL = new THREE.PointLight(0xffe2b0, 0.25, 6); lampL.position.set(0, 2.8, -0.6); b.g.add(lampL);
      b.cyl(0.12, 0.5, 0xC0392B, 3.6, 0.6, -1.5, { outline: 0.012 });
      b.box(1.2, 1.3, 0.08, 0x5A4636, -4.6, 1.9, -1.58); b.box(1.04, 1.14, 0.04, M.window, -4.6, 1.9, -1.53, { outline: 0, material: basic(M.window) });
      const dk = props.door || [];
      return {
        shots: {
          wide: { pos: [0, 2.0, 6.6], at: [0, 1.4, -0.6] },
          door4B: { pos: [-1.2, 1.7, 3.4], at: [-1.6, 1.4, -1.2] },
          door4C: { pos: [1.2, 1.7, 3.4], at: [1.6, 1.4, -1.2] },
          room4B: { pos: [-1.45, 1.45, -1.85], at: [-1.7, 1.3, -3.0] },   // inside 4B, just behind the door
          room4C: { pos: [1.95, 1.45, -1.85], at: [1.7, 1.3, -3.0] },
        },
        update(t) {
          for (const [id, hinge] of Object.entries(doors)) {
            let open = 0;
            for (const k of dk) if (k.id === id && t >= k.t) { const u = clamp((t - k.t) / k.dur); open = open + (k.open - open) * ease(u); }
            hinge.rotation.y = open * 1.45;
          }
        },
      };
    },

    // ===== Love Story Reels sets =====
    // Tomoshibi cafe at night: corner booth under the clock (left), window with the OPEN sign (middle), counter (right)
    tomoshibi(b, M, props) {
      const night = M.window === 0x1E2A4A;
      b.box(12, 0.2, 10, 0x8A6448, 0, -0.1, 0, { cast: false });
      for (let i = -7; i <= 7; i++) b.box(0.02, 0.01, 10, 0x74533A, i * 0.8, 0.005, 0, { cast: false, outline: 0 });
      b.box(12, 4.4, 0.2, 0xE9D8BF, 0, 2.2, -3.1, { cast: false, outline: 0 });
      b.box(12, 1.0, 0.24, 0x9C6B4A, 0, 0.5, -2.98, { cast: false, outline: 0.02 });
      b.box(0.2, 4.4, 10, 0xE0CCAE, -5.4, 2.2, 0, { cast: false, outline: 0 });
      b.box(0.2, 4.4, 10, 0xE0CCAE, 5.4, 2.2, 0, { cast: false, outline: 0 });
      // window (middle of the back wall) with the night street, rain on the glass and the OPEN sign
      b.box(2.9, 2.1, 0.12, 0x6B4A36, -1.6, 2.05, -3.02);
      b.box(2.7, 1.9, 0.04, M.window, -1.6, 2.05, -2.95, { outline: 0, material: basic(night ? 0x1A2238 : M.window) });
      for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.CircleGeometry(0.05 + hash(i + 2) * 0.05, 16), basic([0xFFD98A, 0xFFF3D6, 0xF7A1B0][i % 3], { transparent: true, opacity: 0.55 })); m.position.set(-2.8 + hash(i + 5) * 2.4, 1.3 + hash(i + 9) * 0.7, -2.925); b.g.add(m); }
      b.box(0.06, 1.9, 0.06, 0x6B4A36, -1.6, 2.05, -2.9, { outline: 0 });
      b.box(2.9, 0.12, 0.4, 0x8E6448, -1.6, 0.98, -2.82);
      [[-2.6, 0x6E8F5E], [-0.6, 0x7A9C68]].forEach(([px, c]) => { b.cyl(0.12, 0.2, 0xC57B57, px, 1.14, -2.82, { outline: 0.012 }); b.blob(0.17, c, px, 1.34, -2.82); });
      const signUpd = neonSign(b, 'OPEN', -1.6, 2.45, -2.86, { w: 1.25, keys: props.sign || [] });
      const dropsUpd = windowDrops(b, -1.6, 2.05, -2.92, 2.6, 1.8, 34);
      // corner booth under the clock (back left)
      b.box(1.7, 1.25, 0.32, 0x8E4F4A, -4.5, 0.95, -2.78);
      b.box(1.7, 0.16, 0.62, 0x9E5C55, -4.5, 0.47, -2.42);
      b.box(1.7, 0.4, 0.62, 0x6B4A36, -4.5, 0.2, -2.42, { outline: 0.015 });
      b.box(0.8, 0.06, 0.7, 0xB07A50, -3.25, 0.66, -2.2);
      b.cyl(0.05, 0.64, 0x4A3A30, -3.25, 0.33, -2.2, { outline: 0.012 });
      const clockCv = document.createElement('canvas'); clockCv.width = clockCv.height = 256;
      const clockTex = new THREE.CanvasTexture(clockCv), clockKeys = props.clock || [];
      const clock = new THREE.Mesh(new THREE.CircleGeometry(0.36, 40), new THREE.MeshBasicMaterial({ map: clockTex, transparent: true }));
      clock.position.set(-4.5, 2.75, -2.9); b.g.add(clock);
      b.cyl(0.39, 0.06, 0x6B4A36, -4.5, 2.75, -2.97, { rx: Math.PI / 2, outline: 0.01 });
      let clockShown = null;
      // Mr. Sato's table for two by the window
      b.cyl(0.36, 0.06, 0xB07A50, -1.55, 0.66, -2.1, { outline: 0.015 });
      b.cyl(0.05, 0.64, 0x4A3A30, -1.55, 0.33, -2.1, { outline: 0.01 });
      for (const cx of [-2.3, -0.8]) { b.box(0.5, 0.06, 0.46, 0x9C6B4A, cx, 0.44, -2.25); b.box(0.5, 0.6, 0.06, 0x8A5A3B, cx, 0.75, -2.48); for (const dx of [-0.2, 0.2]) b.box(0.05, 0.42, 0.05, 0x4A3A30, cx + dx, 0.21, -2.1, { outline: 0.008 }); }
      // counter (right) with machine, toaster, cake case, register
      b.box(4.4, 0.86, 0.6, 0x7A4E36, 2.9, 0.43, -1.75);
      b.box(4.6, 0.08, 0.74, 0xD9C3A0, 2.9, 0.9, -1.75);
      b.box(0.55, 0.6, 0.44, 0x9EA3AC, 4.75, 1.24, -1.85);
      b.box(0.45, 0.1, 0.34, 0x5A5F68, 4.75, 1.55, -1.85, { outline: 0.01 });
      b.box(0.36, 0.22, 0.28, 0xE8E2D6, 4.15, 1.05, -1.9);
      b.box(0.5, 0.16, 0.34, 0xF4F1E8, 3.6, 1.0, -1.7);
      b.box(0.42, 0.26, 0.36, 0x3E4A5E, 1.0, 1.07, -1.85);
      b.box(0.34, 0.08, 0.06, 0x2A2433, 1.0, 1.0, -1.65, { outline: 0 });
      b.box(0.22, 0.18, 0.06, 0xFFF3D6, 1.0, 1.23, -1.72, { outline: 0, material: basic(0xFFF3D6) });
      for (const sx of [0.3, 4.5]) { b.cyl(0.2, 0.08, 0xC9553F, sx, 0.64, -1.0, { outline: 0.012 }); b.cyl(0.04, 0.6, 0x3A3340, sx, 0.3, -1.0, { outline: 0.01 }); }
      // shelves, Yoko's photo, the menu board behind the counter
      for (const sy of [2.0, 2.6]) b.box(3.4, 0.06, 0.3, 0x6B4A36, 3.0, sy, -2.92);
      for (let i = 0; i < 9; i++) b.cyl(0.08, 0.16, [0xF4F1E8, 0xE0566F, 0x9FD3F2, 0xF2C14E][i % 4], 1.6 + i * 0.34, 2.12, -2.9, { outline: 0.008 });
      for (let i = 0; i < 6; i++) b.cyl(0.1, 0.3, [0xC9A27A, 0xF2C14E, 0x8E5B5B][i % 3], 1.8 + i * 0.5, 2.78, -2.9, { outline: 0.008 });
      b.box(0.5, 0.62, 0.04, 0x6B4A36, 1.0, 3.3, -2.98, { outline: 0.01 });
      b.box(0.42, 0.54, 0.02, 0xF2D7A6, 1.0, 3.3, -2.95, { outline: 0, material: basic(0xF2D7A6) });
      const menu = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.8), new THREE.MeshBasicMaterial({ map: boardTex(['HONEY TOAST', 'COFFEE · COCOA'], { bg: '#2F3A33', fg: '#F4F1E8', font: 46, h: 200 }) }));
      menu.position.set(3.2, 3.35, -2.97); b.g.add(menu);
      // pendant lamps
      for (const [lx, lz] of [[-4.3, -1.7], [-1.6, -1.75], [1.9, -1.6], [3.7, -1.6]]) {
        b.cyl(0.006, 1.0, 0x2A2433, lx, 3.9, lz, { outline: 0 });
        const shade = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.3, 20, 1, true), toon(0xE8B85A, { side: THREE.DoubleSide, emissive: new THREE.Color(0xFFC46A), emissiveIntensity: night ? 0.85 : 0.3 }));
        shade.position.set(lx, 3.3, lz); b.g.add(shade);
      }
      for (const [lx, lz] of [[-3.6, -1.2], [2.6, -1.0]]) { const pl = new THREE.PointLight(0xffc98a, night ? 0.7 : 0.25, 6, 2); pl.position.set(lx, 3.0, lz); b.g.add(pl); }
      // the door (left wall, front)
      b.box(0.14, 2.5, 1.2, 0x6B4A36, -5.3, 1.25, 0.9);
      b.box(0.06, 1.2, 0.8, M.window, -5.22, 1.7, 0.9, { outline: 0, material: basic(night ? 0x1A2238 : M.window) });
      const bell = b.cyl(0.07, 0.1, 0xF2C14E, -5.15, 2.6, 0.4, { outline: 0.01 });
      return {
        shots: {
          wide: { pos: [0, 2.25, 7.3], at: [0, 1.3, -1.6] },
          counter: { pos: [2.5, 1.7, 2.3], at: [2.5, 1.2, -1.7] },
          booth: { pos: [-3.7, 1.45, 1.3], at: [-4.2, 1.0, -2.3] },
          sign: { pos: [-1.6, 2.2, 0.2], at: [-1.6, 2.35, -3.0] },
          clock: { pos: [-4.5, 2.65, -1.2], at: [-4.5, 2.72, -3.0] },
          register: { pos: [1.2, 1.6, -0.6], at: [1.0, 1.05, -1.8] },
          door: { pos: [-2.6, 1.6, 2.8], at: [-5.3, 1.4, 0.8] },
          table: { pos: [-1.55, 1.5, 1.3], at: [-1.55, 0.95, -2.1] },
        },
        update(t) {
          signUpd(t); dropsUpd(t);
          const ck = lastKey(clockKeys, t), time = ck ? ck.time : '10:09';
          if (time !== clockShown) { drawClock(clockCv.getContext('2d'), 256, time); clockTex.needsUpdate = true; clockShown = time; }
          bell.rotation.z = 0;
        },
      };
    },
    // the street outside Tomoshibi on a rainy night: cafe front with the OPEN sign, steps, vending machine, streetlamp
    street(b, M, props) {
      b.box(16, 0.2, 12, 0x2B2F3A, 0, -0.12, 1.5, { cast: false });
      b.box(16, 0.16, 3.4, 0x575B68, 0, -0.02, -1.0, { cast: false, outline: 0.015 });
      for (let i = -4; i <= 4; i++) b.box(0.6, 0.012, 0.1, 0xE8E4DC, i * 1.9, 0.0, 2.4, { cast: false, outline: 0, material: basic(0xB8BCC4) });
      // puddles that catch the warm window and the pink sign
      [[-1.4, 0.4, 0xFF8FB3], [1.8, 1.2, 0xFFD59A], [-3.6, 1.6, 0x8FA3D9]].forEach(([px, pz, c], i) => { const m = b.flat(1.2 + i * 0.3, 0.5, c, px, 0.075, pz, { basic: true }); m.material.transparent = true; m.material.opacity = 0.32; });
      // building with the cafe front
      b.box(16, 5.0, 0.3, 0x5A4A48, 0, 2.5, -2.7, { cast: false, outline: 0 });
      b.box(3.4, 2.3, 0.14, 0x3A2A22, -1.1, 1.75, -2.52);
      b.box(3.2, 2.1, 0.04, 0xFFD59A, -1.1, 1.75, -2.44, { outline: 0, material: basic(0xFFC98A) });
      for (let i = 0; i < 3; i++) b.box(0.5, 0.9, 0.02, 0xE0A86A, -2.3 + i * 1.2, 1.2, -2.41, { outline: 0, material: basic(0xE7AE72) });
      b.box(1.2, 2.4, 0.14, 0x3A2A22, 1.55, 1.3, -2.52);
      b.box(0.8, 1.4, 0.04, 0xFFD59A, 1.55, 1.6, -2.44, { outline: 0, material: basic(0xFFC98A) });
      b.box(1.6, 0.16, 0.5, 0x6E6A70, 1.55, 0.16, -2.25); b.box(1.6, 0.16, 0.3, 0x6E6A70, 1.55, 0.32, -2.4);
      const awn = b.box(5.2, 0.12, 1.0, 0x2F5D50, -0.2, 3.15, -2.15); awn.rotation.x = 0.28;
      const name = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.42), new THREE.MeshBasicMaterial({ map: boardTex(['TOMOSHIBI'], { bg: '#2F5D50', fg: '#FFF3D6', font: 64, h: 112 }) }));
      name.position.set(-0.2, 3.32, -2.52); b.g.add(name);
      const signUpd = neonSign(b, 'OPEN', -1.1, 2.4, -2.4, { w: 1.3, keys: props.sign || [] });
      const warm = new THREE.PointLight(0xffc27a, 0.9, 6, 2); warm.position.set(-0.4, 1.6, -1.2); b.g.add(warm);
      // vending machine and streetlamp
      b.box(0.9, 1.9, 0.7, 0xE8E4DC, 4.3, 0.95, -2.1);
      b.box(0.72, 1.1, 0.04, 0xBFE3F5, 4.3, 1.25, -1.74, { outline: 0, material: basic(0xCFEFFF) });
      for (let i = 0; i < 6; i++) b.box(0.1, 0.2, 0.02, [0xE0566F, 0xF2C14E, 0x2F5D50][i % 3], 4.05 + (i % 3) * 0.25, 1.5 - Math.floor(i / 3) * 0.4, -1.71, { outline: 0, material: basic([0xE0566F, 0xF2C14E, 0x2F5D50][i % 3]) });
      const vl = new THREE.PointLight(0xbfe8ff, 0.6, 3, 2); vl.position.set(4.3, 1.3, -1.2); b.g.add(vl);
      b.cyl(0.06, 4.0, 0x3A3F46, -4.6, 2.0, -1.6, { outline: 0.015 });
      const lampHead = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), basic(0xFFF1C9, { toneMapped: false })); lampHead.position.set(-4.6, 4.0, -1.6); b.g.add(lampHead);
      const sl = new THREE.PointLight(0xfff1c9, 0.8, 7, 2); sl.position.set(-4.6, 3.8, -1.2); b.g.add(sl);
      const rainUpd = rainField(b, { x0: -8, x1: 8, z0: -2.2, z1: 4.0, n: 320 });
      return {
        shots: {
          wide: { pos: [0, 1.9, 7.0], at: [0, 1.35, -1.6] },
          sign: { pos: [-1.1, 2.0, 0.6], at: [-1.1, 2.25, -2.6] },
          steps: { pos: [1.4, 1.1, 1.5], at: [1.55, 0.55, -2.2] },
          vending: { pos: [3.4, 1.6, 0.8], at: [4.3, 1.3, -2.0] },
        },
        update(t) { signUpd(t); rainUpd(t); },
      };
    },
    // a small commuter platform at night: canopy, bench, departure board for the 10:32, rain over the tracks
    platform(b, M, props) {
      b.box(16, 0.4, 4.6, 0x8A8D96, 0, -0.2, 0.4, { cast: false });
      b.flat(16, 0.3, 0xF2C14E, 0, 0.005, -1.45, { basic: true });
      b.box(16, 0.2, 4, 0x3E3A3A, 0, -0.95, -4.0, { cast: false, outline: 0 });
      for (const rz of [-3.3, -4.4]) b.box(16, 0.08, 0.1, 0x9EA3AC, 0, -0.8, rz, { outline: 0.01 });
      b.box(16, 1.2, 0.1, 0x4A4E58, 0, -0.6, -1.85, { cast: false, outline: 0 });
      // city lights beyond the tracks
      for (let i = 0; i < 34; i++) { const m = new THREE.Mesh(new THREE.CircleGeometry(0.06 + hash(i + 1) * 0.08, 14), basic([0xFFD98A, 0xFFF3D6, 0x9FD3F2, 0xF7A1B0][i % 4], { transparent: true, opacity: 0.6 })); m.position.set(-9 + hash(i + 3) * 18, 0.2 + hash(i + 8) * 2.4, -9); b.g.add(m); }
      // canopy + pillars + light strips
      b.box(16, 0.16, 4.0, 0xD9D6CF, 0, 3.3, 0.2, { outline: 0.015 });
      for (const px of [-5.2, 4.0]) b.box(0.24, 3.3, 0.24, 0x6E7480, px, 1.65, -0.9);
      for (const lx of [-3.2, 2.6]) b.box(2.0, 0.05, 0.16, 0xFFFFFF, lx, 3.2, 0.0, { outline: 0, material: basic(0xF8FBFF) });
      const pl = new THREE.PointLight(0xe8f0ff, 0.7, 8, 2); pl.position.set(0, 3.0, 0.6); b.g.add(pl);
      // bench
      b.box(1.8, 0.1, 0.5, 0x3E6FA8, 2.2, 0.46, -0.6); b.box(1.8, 0.5, 0.08, 0x35609A, 2.2, 0.78, -0.82);
      for (const d of [-0.75, 0.75]) b.box(0.08, 0.42, 0.42, 0x3A3F46, 2.2 + d, 0.21, -0.6, { outline: 0.01 });
      // departure board and station name
      const board = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.5), new THREE.MeshBasicMaterial({ map: boardTex([String((props.departures && props.departures[0] && props.departures[0].text) || '22:32  LOCAL')]), toneMapped: false }));
      board.position.set(-1.8, 2.75, -0.3); b.g.add(board);
      b.box(1.7, 0.6, 0.06, 0x2A2433, -1.8, 2.75, -0.34, { outline: 0.01 });
      b.box(0.02, 0.4, 0.02, 0x2A2433, -1.8, 3.15, -0.34, { outline: 0 });
      const st = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.36), new THREE.MeshBasicMaterial({ map: boardTex(['SAKURAGAWA'], { bg: '#F4F1E8', fg: '#2A2433', font: 56, h: 120 }) }));
      st.position.set(4.0, 2.2, -0.77); b.g.add(st);
      const rainUpd = rainField(b, { x0: -8, x1: 8, z0: -4.6, z1: -1.9, y0: -0.9, y1: 4.0, n: 240 });
      return {
        shots: {
          wide: { pos: [0, 1.9, 6.8], at: [0, 1.25, -1.0] },
          board: { pos: [-1.8, 2.2, 1.7], at: [-1.8, 2.6, -0.3] },
          bench: { pos: [2.2, 1.25, 2.6], at: [2.2, 0.85, -0.6] },
        },
        update(t) { rainUpd(t); },
      };
    },
    // ===== Room 402 & 403 sets =====
    // floor-4 dorm hallway: doors 401-404 on the back wall (402 and 403 open onto lit rooms), fluorescent tubes,
    // a rainy window at the end. props.doors [{t, id:'402', open:0..1, dur}], props.gift (coffee + note at 402)
    dormhall(b, M, props) {
      const night = M.window === 0x1A2238;
      b.box(16, 0.2, 8, 0x9C978C, 0, -0.1, 0, { cast: false });
      for (let i = -8; i <= 8; i++) b.box(0.02, 0.01, 8, 0xA39A8E, i * 0.9, 0.005, 0, { cast: false, outline: 0 });
      const D = [['401', -4.6, null], ['402', -1.5, 0xE6DCCB], ['403', 1.5, 0xF2D9DD], ['404', 4.6, null]], DW = 1.1, DH = 2.3, WZ = -1.8;
      const gaps = D.filter((d) => d[2]).map(([, x]) => [x - DW / 2, x + DW / 2]);
      const strip = (y, h, d, z, color, o) => { let from = -8; for (const [a, c] of [...gaps, [8, 8]]) { if (a > from) b.box(a - from, h, d, color, (a + from) / 2, y, z, o); from = c; } };
      strip(2.0, 4.0, 0.2, WZ, 0xCFC9B8, { cast: false, outline: 0 });
      for (const [, x, room] of D) if (room) b.box(DW, 4.0 - DH, 0.2, 0xCFC9B8, x, DH + (4.0 - DH) / 2, WZ, { cast: false, outline: 0 });
      strip(0.06, 0.12, 0.24, WZ + 0.12, 0x8A8F99, { outline: 0 });
      const doors = {};
      for (const [id, x, room] of D) {
        b.box(0.1, DH + 0.1, 0.2, 0x6B5A4A, x - DW / 2 - 0.05, (DH + 0.1) / 2, WZ + 0.12);
        b.box(0.1, DH + 0.1, 0.2, 0x6B5A4A, x + DW / 2 + 0.05, (DH + 0.1) / 2, WZ + 0.12);
        b.box(DW + 0.2, 0.1, 0.2, 0x6B5A4A, x, DH + 0.05, WZ + 0.12);
        const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.2), new THREE.MeshBasicMaterial({ map: boardTex([id], { bg: '#2F3A4A', fg: '#F4F1E8', font: 80, w: 256, h: 120 }) }));
        plate.position.set(x, DH + 0.3, WZ + 0.12); b.g.add(plate);
        if (!room) { b.box(DW, DH, 0.08, 0x8A6F57, x, DH / 2, WZ + 0.06); continue; }
        // a lit room behind the doorway
        b.box(0.1, 3.0, 2.0, room, x - 0.9, 1.5, WZ - 1.05, { cast: false, outline: 0 });
        b.box(0.1, 3.0, 2.0, room, x + 0.9, 1.5, WZ - 1.05, { cast: false, outline: 0 });
        b.box(1.9, 3.0, 0.1, room, x, 1.5, WZ - 2.0, { cast: false, outline: 0 });
        b.flat(1.8, 2.0, 0x9C8A74, x, 0.004, WZ - 1.05, {});
        const rl = new THREE.PointLight(0xffe2b0, 0.6, 3); rl.position.set(x, 2.3, WZ - 1.0); b.g.add(rl);
        // door leaf on a hinge (opens into the room)
        const hinge = new THREE.Group(); hinge.position.set(x - DW / 2, 0, WZ - 0.02); b.g.add(hinge);
        const leaf = new THREE.Mesh(new THREE.BoxGeometry(DW, DH, 0.07), toon(0x8A6F57)); leaf.position.set(DW / 2, DH / 2, 0); hinge.add(leaf);
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), toon(0xD9C38A)); knob.position.set(DW - 0.12, 1.05, 0.06); hinge.add(knob);
        doors[id] = hinge;
      }
      // fluorescent tubes, a corkboard, the rainy end window
      for (const lx of [-4, 0, 4]) b.box(1.6, 0.05, 0.14, 0xffffff, lx, 3.6, -0.4, { outline: 0, material: basic(0xF8FBFF) });
      const hl = new THREE.PointLight(night ? 0xeef4ff : 0xfff6e0, 0.35, 9); hl.position.set(0, 3.2, 0.4); b.g.add(hl);
      b.box(1.0, 0.7, 0.05, 0xB88A5A, 3.05, 1.7, WZ + 0.12, { outline: 0.01 });
      [[2.8, 1.85, 0xFFE27A], [3.2, 1.6, 0x9FD3F2], [3.0, 1.9, 0xF7A1B0]].forEach(([nx, ny, c]) => b.box(0.22, 0.2, 0.02, c, nx, ny, WZ + 0.16, { outline: 0, material: basic(c) }));
      b.box(0.2, 4, 8, 0xDDD6C9, 7.2, 2, 0, { cast: false, outline: 0 });
      b.box(0.06, 1.6, 1.4, M.window, 7.08, 2.0, -0.6, { outline: 0, material: basic(night ? 0x1A2238 : M.window) });
      const dropsUpd = night ? windowDrops(b, 7.04, 2.0, -0.6, 1.2, 1.5, 18) : () => {};
      // the gift at 402: a coffee cup on the floor and a sticky note on the door
      const cup = b.cyl(0.07, 0.18, 0xE9D8BF, -1.25, 0.09, -1.45, { outline: 0 });
      const lid = b.cyl(0.075, 0.03, 0x6B4A36, -1.25, 0.195, -1.45, { outline: 0 });
      const note = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.16), basic(0xFFE27A)); note.position.set(DW / 2 - 0.25, 1.45, 0.04); doors['402'].add(note);
      const giftKeys = props.gift || [];
      const doorKeys = props.doors || [];
      return {
        shots: {
          wide: { pos: [0, 1.9, 7.2], at: [0, 1.3, -1.5] },
          both: { pos: [0, 1.7, 4.4], at: [0, 1.3, -1.8] },
          d402: { pos: [-1.5, 1.6, 2.6], at: [-1.5, 1.3, -2.2] },
          d403: { pos: [1.5, 1.6, 2.6], at: [1.5, 1.3, -2.2] },
          gift: { pos: [-1.2, 0.9, 0.9], at: [-1.3, 0.5, -1.8] },
          end: { pos: [3.2, 1.8, 1.6], at: [7.0, 1.8, -0.6] },
        },
        update(t) {
          dropsUpd(t);
          for (const [id, h] of Object.entries(doors)) {
            let open = 0;
            for (const k of doorKeys) if (k.id === id && t >= k.t) { const u = clamp((t - k.t) / (k.dur || 0.5)); open = open + (k.open - open) * ease(u); }
            h.rotation.y = open * 1.5;
          }
          const g = lastKey(giftKeys, t), on = !!(g && g.on);
          cup.visible = lid.visible = note.visible = on;
        },
      };
    },
    // basement laundry room at midnight: washers and dryers on the back wall, a bench in front of them,
    // a high window strip with rain, a flickering tube. props.spin [{t, on}] spins dryer 2; L.flash = thunder
    laundry(b, M, props) {
      b.box(14, 0.2, 9, 0x737A84, 0, -0.1, 0, { cast: false });
      for (let i = -7; i <= 7; i++) b.box(0.02, 0.01, 9, 0x7A8088, i * 0.9, 0.005, 0, { cast: false, outline: 0 });
      b.box(14, 4.0, 0.2, 0xB7BDB2, 0, 2.0, -2.9, { cast: false, outline: 0 });
      b.box(0.2, 4.0, 9, 0xC4C9C2, -6.2, 2.0, 0, { cast: false, outline: 0 });
      // high window strip with rain
      b.box(5.2, 0.6, 0.1, 0x5A6068, -0.6, 3.25, -2.82);
      const glass = b.box(5.0, 0.48, 0.04, 0x1A2238, -0.6, 3.25, -2.76, { outline: 0, material: basic(0x1A2238) });
      const dropsUpd = windowDrops(b, -0.6, 3.25, -2.74, 4.8, 0.45, 26);
      // machines: 6 in a row (washers left, dryers right)
      const drums = [];
      for (let i = 0; i < 6; i++) {
        const x = -4.2 + i * 1.15, dry = i >= 3;
        b.box(1.0, 1.15, 0.85, dry ? 0xD6D4CE : 0xE0E0DC, x, 0.575, -2.35);
        b.box(1.0, 0.16, 0.2, 0xBFC3C8, x, 1.08, -1.95, { outline: 0.008 });
        b.cyl(0.32, 0.05, 0x5A6068, x, 0.55, -1.91, { rx: Math.PI / 2, outline: 0.01 });
        const drum = new THREE.Mesh(new THREE.CircleGeometry(0.26, 24), basic(dry ? 0x34405A : 0x5B7DB1, { transparent: true, opacity: 0.85 }));
        drum.position.set(x, 0.55, -1.88); b.g.add(drum);
        const sock = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.08), basic([0xF7A1B0, 0xFFE27A, 0x9FD3F2][i % 3])); sock.position.set(x + 0.08, 0.5, -1.875); b.g.add(sock);
        const led = new THREE.Mesh(new THREE.CircleGeometry(0.03, 10), basic(0x6BD38A)); led.position.set(x + 0.36, 1.08, -1.84); b.g.add(led);
        drums.push({ drum, sock, led, x, i });
      }
      b.box(2.0, 1.0, 0.6, 0xC9B293, 3.2, 0.5, -2.45);                       // folding table
      b.box(2.1, 0.08, 0.7, 0xE8D7B0, 3.2, 1.02, -2.45);
      b.box(0.5, 0.35, 0.4, 0x8FB3D9, 2.8, 1.23, -2.45, { outline: 0.01 });    // detergent
      b.box(0.3, 0.45, 0.3, 0xF2C14E, 3.5, 1.28, -2.45, { outline: 0.01 });
      // bench in front of the machines
      b.box(2.4, 0.08, 0.5, 0x9C6B4A, -0.9, 0.45, -1.15);
      for (const dx of [-1.0, 1.0]) b.box(0.08, 0.44, 0.44, 0x4A4E58, -0.9 + dx, 0.22, -1.15, { outline: 0.01 });
      // fluorescent tube (flickers on thunder)
      const tube = b.box(2.4, 0.06, 0.14, 0xffffff, -0.5, 3.7, -0.6, { outline: 0, material: basic(0xF8FBFF) });
      const tl = new THREE.PointLight(0xeef4ff, 0.45, 10); tl.position.set(-0.5, 3.4, 0.2); b.g.add(tl);
      const spinKeys = props.spin || [];
      return {
        shots: {
          wide: { pos: [0, 1.9, 6.6], at: [-0.4, 1.2, -1.6] },
          bench: { pos: [-0.9, 1.25, 2.5], at: [-0.9, 0.95, -1.2] },
          machines: { pos: [-0.6, 1.1, 1.6], at: [-0.6, 0.6, -2.0] },
          dryer: { pos: [-0.75, 0.75, 0.2], at: [-0.75, 0.55, -1.9] },
          window: { pos: [-0.6, 2.5, 0.4], at: [-0.6, 3.25, -2.8] },
        },
        update(t, L) {
          dropsUpd(t);
          const k = lastKey(spinKeys, t), on = !!(k && k.on);
          for (const d of drums) { if (d.i === 3 || (on && d.i === 1)) { const a = t * (d.i === 3 ? 7 : 5); d.sock.position.set(d.x + Math.cos(a) * 0.12, 0.55 + Math.sin(a) * 0.12, -1.875); d.sock.rotation.z = a; } }
          const flash = L ? L.flash : 0;
          glass.material.color.setHex(flash > 0 ? 0xE8F0FF : 0x1A2238);
          const flick = flash > 0 ? 0.2 : 1; tube.material.color.setScalar(flick); tl.intensity = 0.45 * flick;
        },
      };
    },
    // two dorm rooms side by side, cut open like a dollhouse: 402 (Ethan, left) | wall | 403 (Maya, right).
    // Desks back to back across the shared wall. props.leak (drip onto the left desk), props.labels ['211', '']
    rooms(b, M, props) {
      b.box(14, 0.2, 9, 0xB8926A, 0, -0.1, 0, { cast: false });
      for (let i = -7; i <= 7; i++) b.box(0.02, 0.01, 9, 0xA37F58, i * 0.9, 0.005, 0, { cast: false, outline: 0 });
      b.box(14, 3.6, 0.2, 0xE6DCCB, -3.5, 1.8, -2.9, { cast: false, outline: 0 });
      b.box(7, 3.6, 0.2, 0xF2D9DD, 3.5, 1.8, -2.88, { cast: false, outline: 0 });
      b.box(0.24, 3.6, 4.0, 0xD9CDBB, 0, 1.8, -0.9);                                       // the shared wall
      b.box(0.28, 0.2, 4.0, 0x8A7560, 0, 3.6, -0.9, { outline: 0.01 });
      const side = (d) => {
        const L = d < 0, x0 = d * 3.2;
        // window with rain
        b.box(1.6, 1.3, 0.1, 0x7A6450, x0 + d * 0.4, 2.15, -2.82);
        const glass = b.box(1.44, 1.14, 0.04, M.window, x0 + d * 0.4, 2.15, -2.76, { outline: 0, material: basic(M.window === 0x1A2238 ? 0x1A2238 : M.window) });
        // bed along the outer wall
        b.box(1.2, 0.42, 2.4, 0x6B5A4A, d * 5.2, 0.21, -1.6);
        b.box(1.1, 0.16, 2.3, L ? 0xC9D3E0 : 0xF7D1DA, d * 5.2, 0.5, -1.6);
        b.box(0.9, 0.14, 0.5, 0xF4F1E8, d * 5.2, 0.62, -2.55);
        // desk against the shared wall, lamp, chair
        b.box(1.5, 0.06, 0.75, 0xA88464, d * 1.05, 0.78, -2.3);
        for (const dx of [-0.65, 0.65]) b.box(0.06, 0.76, 0.06, 0x6B5A4A, d * 1.05 + dx, 0.38, -2.0, { outline: 0.008 });
        b.box(0.5, 0.06, 0.45, 0x5A6068, d * 1.05, 0.46, -1.4); b.box(0.5, 0.55, 0.06, 0x5A6068, d * 1.05, 0.75, -1.62);
        b.cyl(0.1, 0.03, 0x2A2433, d * 0.55, 0.82, -2.5, { outline: 0.008 }); b.cyl(0.015, 0.45, 0x2A2433, d * 0.55, 1.04, -2.5, { outline: 0 });
        const shade = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.18, 16, 1, true), toon(L ? 0xF2D7A6 : 0xF7A1B0, { side: THREE.DoubleSide, emissive: new THREE.Color(0xFFD28A), emissiveIntensity: 0.8 }));
        shade.position.set(d * 0.55, 1.3, -2.5); b.g.add(shade);
        const lamp = new THREE.PointLight(0xffd59a, 0.75, 4.5, 2); lamp.position.set(d * 0.9, 1.4, -1.9); b.g.add(lamp);
        return glass;
      };
      side(-1); side(1);
      // Ethan (402): one cardboard box, a cup of black pens, a stack of textbooks
      b.box(0.6, 0.45, 0.5, 0xC9A27A, -3.4, 0.225, -2.3); b.box(0.62, 0.02, 0.52, 0xB8926A, -3.4, 0.46, -2.3, { outline: 0.006 });
      b.cyl(0.06, 0.14, 0x5A6068, -1.45, 0.88, -2.45, { outline: 0.006 }); for (let i = 0; i < 3; i++) b.box(0.012, 0.18, 0.012, 0x1A1A1A, -1.47 + i * 0.02, 0.98, -2.45, { outline: 0 });
      [0x5B7DB1, 0x8E5B5B, 0x2F5D50].forEach((c, i) => b.box(0.45, 0.07, 0.32, c, -1.0, 0.85 + i * 0.07, -2.4, { outline: 0.006 }));
      // Maya (403): fairy lights, plant, posters, a ceramic mug of BLUE pens (five), a candy jar
      for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), basic([0xFFE27A, 0xF7A1B0, 0x9FD3F2][i % 3], { toneMapped: false })); m.position.set(1.0 + i * 0.4, 3.0 - Math.sin((i / 13) * Math.PI) * 0.3, -2.76); b.g.add(m); }
      b.cyl(0.12, 0.2, 0xC57B57, 6.2, 1.08, -2.6, { outline: 0.01 }); b.blob(0.2, 0x6E8F5E, 6.2, 1.3, -2.6);
      [[2.4, 0x9FD3F2], [5.3, 0xFFE27A]].forEach(([px, c]) => b.box(0.7, 0.9, 0.02, c, px, 2.4, -2.76, { outline: 0.008 }));
      b.cyl(0.075, 0.16, 0xF4F1E8, 1.4, 0.89, -2.45, { outline: 0.008 });
      for (let i = 0; i < 5; i++) { const pen = b.box(0.014, 0.2, 0.014, 0x3D6FD9, 1.36 + i * 0.02, 1.0, -2.45, { outline: 0 }); pen.rotation.z = (i - 2) * 0.12; }
      b.cyl(0.08, 0.16, 0xE9F4F8, 0.85, 0.89, -2.4, { outline: 0.008 }); b.blob(0.05, 0xF2D04E, 0.85, 0.92, -2.4);
      // the leak (left room): a drip from the ceiling onto the desk, a growing puddle
      const leak = props.leak !== undefined;
      const drip = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), basic(0x9FD3F2)); drip.visible = false; b.g.add(drip);
      const puddle = new THREE.Mesh(new THREE.CircleGeometry(0.3, 24), basic(0x9FD3F2, { transparent: true, opacity: 0.6 })); puddle.rotation.x = -Math.PI / 2; puddle.position.set(-1.1, 0.815, -2.2); puddle.visible = false; b.g.add(puddle);
      const label = props.labels && props.labels[0];
      if (label) { const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.24), new THREE.MeshBasicMaterial({ map: boardTex([label], { bg: '#2F3A4A', fg: '#F4F1E8', font: 80, w: 256, h: 120 }) })); pl.position.set(-3.2, 3.2, -2.78); b.g.add(pl); }
      return {
        shots: {
          wide: { pos: [0, 2.3, 8.2], at: [0, 1.3, -1.4] },
          left: { pos: [-2.7, 1.7, 3.6], at: [-2.7, 1.15, -1.6] },
          right: { pos: [2.7, 1.7, 3.6], at: [2.7, 1.15, -1.6] },
          deskL: { pos: [-1.1, 1.5, 0.9], at: [-1.1, 0.95, -2.4] },
          deskR: { pos: [1.1, 1.5, 0.9], at: [1.1, 0.95, -2.4] },
          mug: { pos: [1.35, 1.15, -1.55], at: [1.4, 0.95, -2.45] },
          wall: { pos: [0, 1.6, 3.0], at: [0, 1.4, -1.2] },
          ceiling: { pos: [-1.1, 1.3, 0.2], at: [-1.1, 2.6, -2.2] },
        },
        update(t) {
          if (!leak) return;
          const u = (t * 0.9) % 1; drip.visible = true; drip.position.set(-1.1, 3.5 - u * 2.7, -2.2);
          puddle.visible = true; const r = Math.min(1.6, 0.3 + t * 0.08); puddle.scale.set(r, r, 1);
        },
      };
    },
  };

  // ---------- the stage ----------
  class Stage {
    static async create(canvas, track) {
      const s = new Stage(canvas, track);
      await s.loadCards();
      return s;
    }
    constructor(canvas, track) {
      this.track = track;
      const W = track.width || 1080, H = track.height || 608;
      if (track.sharedGL) {
        // long videos (the ~10-min reels master has 17+ scenes): browsers keep ~16 WebGL contexts and drop the oldest,
        // so every scene shares one renderer per frame size and copies its frame onto its own canvas
        const key = W + 'x' + H, pool = (G.__sharedGL = G.__sharedGL || {});
        if (!pool[key]) { pool[key] = new THREE.WebGLRenderer({ canvas: document.createElement('canvas'), antialias: true, preserveDrawingBuffer: true }); pool[key].setPixelRatio(1); pool[key].setSize(W, H, false); }
        this.renderer = pool[key]; this.out = canvas.getContext('2d');
      } else {
        this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
        this.renderer.setPixelRatio(1);
        this.renderer.setSize(W, H, false);
      }
      this.renderer.shadowMap.enabled = true;
      this.renderer.toneMapping = THREE.LinearToneMapping; this.renderer.toneMappingExposure = 1; // exposure dims the whole room when the power goes out
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(34, W / H, 0.1, 120);
      this.aspect = W / H; // < 1.2 = vertical frame (9:16 Shorts): responsive framing in shotPose
      const M = MOODS[track.mood] || MOODS.day;
      this.mood = M;
      this.scene.background = new THREE.Color(['classroom', 'train', 'konbini', 'bedroom', 'livingroom', 'cafe', 'hallway', 'tomoshibi', 'dormhall', 'laundry', 'rooms'].includes(track.set) ? M.bg : M.sky);
      const world = new THREE.Group(); this.scene.add(world);
      this.hemi = new THREE.HemisphereLight(M.hemi[0], M.hemi[1], M.hemi[2]); world.add(this.hemi);
      const sun = new THREE.DirectionalLight(M.sun[0], M.sun[1]);
      sun.position.set(5, 8, 6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
      Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 30 });
      sun.shadow.bias = -0.0008; world.add(sun); this.sun = sun;
      if (track.mood === 'night') { const lamp = new THREE.PointLight(0xffd59a, 1.0, 10); lamp.position.set(0, 3.4, 1.2); world.add(lamp); }
      this.set = SETS[track.set](new Builder(world), M, track.props || {});
      this.actors = {};
      for (const [key, a] of Object.entries(track.actors || {})) {
        const g = new THREE.Group();
        const CS = track.cardScale || 1;
        // puppet: three layers drawn by the rig (back hair, body, head). The head and back hair hang
        // from a neck pivot so the head can tilt, nod and react on its own.
        const mkLayer = () => {
          const cv = document.createElement('canvas'); cv.width = Math.round(400 * CS); cv.height = Math.round(560 * CS); // CS: track.cardScale (1 = ShortyRom)
          const tex = new THREE.CanvasTexture(cv); tex.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
          const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.04 }); mat.color.setHex(M.tint);
          return { cv, ctx: cv.getContext('2d'), tex, mat, mesh: new THREE.Mesh(new THREE.PlaneGeometry(CARD_W, CARD_H), mat), shown: null };
        };
        let layers;
        if (a.kit && a.kit.rig === 2) {
          const cv = document.createElement('canvas'); cv.width = 400 * R2_RES; cv.height = 600 * R2_RES;
          const tex = new THREE.CanvasTexture(cv); tex.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
          const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.04 }); mat.color.setHex(M.tint);
          layers = { body: { cv, ctx: cv.getContext('2d'), tex, mat, mesh: new THREE.Mesh(new THREE.PlaneGeometry(R2_W, R2_H), mat) }, back: { mesh: new THREE.Group(), mat: { color: new THREE.Color() } }, head: { mesh: new THREE.Group(), mat: { color: new THREE.Color() } } };
        } else layers = { back: mkLayer(), body: mkLayer(), head: mkLayer() };
        const card = new THREE.Group();
        const neckLocal = (0.5 - Rig.neckY(a.kit || {}) / 280) * CARD_H;
        const pivot = new THREE.Group(); pivot.position.y = neckLocal; pivot.userData.y0 = neckLocal;
        layers.back.mesh.position.set(0, -neckLocal, -0.008); layers.head.mesh.position.set(0, -neckLocal, 0.008);
        pivot.add(layers.back.mesh, layers.head.mesh); card.add(layers.body.mesh, pivot);
        const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.34, 32), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.2, depthWrite: false }));
        shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.012; shadow.scale.set(1, 0.55, 1);
        g.add(card, shadow); world.add(g);
        let timer = null;
        if (a.timer && a.timer.length) {
          const tc = document.createElement('canvas'); tc.width = 512; tc.height = 128;
          const tt = new THREE.CanvasTexture(tc);
          const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tt, transparent: true, depthWrite: false }));
          sp.scale.set(0.84, 0.21, 1); sp.position.y = headOf(a.kit) + 0.54;
          g.add(sp); timer = { sp, tc, ctx: tc.getContext('2d'), tt, text: null };
        }
        // blush glow (story 003): two glowing cheeks + a halo on the card, and a warm light that spills on the set
        let glow = null;
        if (a.glow && a.glow.length) {
          const cheekY = 0.133, add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
          const cheeks = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.2), new THREE.MeshBasicMaterial({ ...add, map: radialTex([[0, 'rgba(255,250,220,1)'], [0.35, 'rgba(255,170,150,.95)'], [1, 'rgba(255,120,140,0)']], 256, 82, [[0.2, 0.5, 0.5], [0.8, 0.5, 0.5]]) }));
          const halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ ...add, map: radialTex([[0, 'rgba(255,214,170,.9)'], [0.3, 'rgba(255,170,140,.45)'], [1, 'rgba(255,140,150,0)']]) }));
          cheeks.position.set(0, cheekY, 0.012); halo.position.set(0, cheekY, 0.01);
          cheeks.renderOrder = halo.renderOrder = 5;
          layers.head.mesh.add(halo, cheeks);
          const light = new THREE.PointLight(0xffb27a, 0, 4.5, 2); world.add(light);
          glow = { cheeks, halo, light };
        }
        this.actors[key] = { ...a, g, card, pivot, layers, shadow, seed: Object.keys(this.actors).length + 1, timerObj: timer, glowObj: glow };
      }
      this.images = new Map();
      // magic hour: glowing motes drifting upward (positions are a pure function of t)
      if (M.particles) {
        const N = 90, base = new Float32Array(N * 4);
        for (let i = 0; i < N; i++) base.set([(hash(i) - 0.5) * 12, hash(i + 300) * 4.2, -4 + hash(i + 600) * 6, 0.18 + hash(i + 900) * 0.35], i * 4);
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(N * 3), 3));
        const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xFFE7A8, size: 0.09, transparent: true, opacity: 0.9, depthWrite: false }));
        world.add(pts); this.motes = { pts, base, N };
      }
      // red string of fate between two actors (props.string keys)
      this.stringGroup = new THREE.Group(); world.add(this.stringGroup);
      this.stringMat = new THREE.MeshBasicMaterial({ color: 0xE0364F });
    }
    drawString(t) {
      const keys = (this.track.props || {}).string; if (!keys) return;
      for (const c of [...this.stringGroup.children]) { c.geometry.dispose(); this.stringGroup.remove(c); }
      const k = lastKey(keys, t); if (!k || !k.show) return;
      const A = this.actors[k.a], B = this.actors[k.b]; if (!A || !B || this.within(A.hide, t) || this.within(B.hide, t)) return;
      const pa = this.actorPos(A, t), pb = this.actorPos(B, t);
      const hy = (a) => headOf(a.kit) * 0.62;
      const p0 = new THREE.Vector3(pa.x + 0.18, hy(A), pa.z + 0.05), p2 = new THREE.Vector3(pb.x - 0.18, hy(B), pb.z + 0.05);
      const mid = p0.clone().lerp(p2, 0.5); mid.y -= 0.28 + Math.sin(t * 1.7) * 0.03; mid.z += 0.25;
      const pts = new THREE.CatmullRomCurve3([p0, mid, p2]).getPoints(60);
      const fray = Math.max(0, Math.min(1, k.fray || 0)), gap = fray * 0.22;
      const pieces = gap > 0 ? [pts.slice(0, Math.floor(60 * (0.5 - gap)) + 1), pts.slice(Math.ceil(60 * (0.5 + gap)))] : [pts];
      for (const seg of pieces) if (seg.length > 2) this.stringGroup.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(seg), 40, 0.022 * (1 - fray * 0.4), 8), this.stringMat));
    }
    // head art only depends on pose for poses whose hands reach the face
    headPose(pose) { return ['cover', 'eyes', 'chin', 'reach', 'reachR'].includes(pose) ? pose : 'down'; }
    layerKey(layer, expr, pose, talk, blink, item) {
      if (layer === 'back') return 'back';
      if (layer === 'body') return `body|${pose}|${item || ''}`;
      return `head|${expr}|${this.headPose(pose)}|${talk || 0}|${blink ? 1 : 0}`;
    }
    async loadCards() {
      const jobs = [];
      for (const [key, a] of Object.entries(this.actors)) {
        if (a.kit && a.kit.rig === 2) continue; // drawn live every frame
        // only the (expression, pose, item) combinations that actually occur on this actor's timeline
        const times = [0, ...(a.faces || []).map((k) => k.t), ...(a.poses || []).map((k) => k.t), ...(a.items || []).map((k) => k.t)];
        const combos = new Map();
        for (const t of times) {
          const e = (lastKey(a.faces, t) || { expr: 'neutral' }).expr, p = (lastKey(a.poses, t) || { pose: 'down' }).pose, it = (lastKey(a.items, t) || { item: null }).item;
          combos.set(`${e}|${p}|${it || ''}`, [e, p, it]);
          combos.set(`${e}|down|`, [e, 'down', null]);
        }
        const want = new Map();
        for (const [e, p, it] of combos.values()) {
          want.set(this.layerKey('back'), [e, p, it, 0, 0, 'back']);
          want.set(this.layerKey('body', e, p, 0, 0, it), [e, p, it, 0, 0, 'body']);
          for (const talk of [0, 'M', 'S', 'A', 'D', 'E', 'O']) for (const blink of [0, 1]) want.set(this.layerKey('head', e, p, talk, blink, it), [e, p, it, talk, blink, 'head']);
        }
        for (const [lk, [e, p, it, talk, blink, layer]] of want) {
          const sk = key + ':' + lk;
          const svg = Rig.svg(a.kit, Rig.face(e, { talk: talk || false, blink: !!blink, pose: p, item: it }), layer);
          jobs.push(new Promise((res, rej) => {
            const img = new Image();
            img.onload = () => { this.images.set(sk, img); res(); };
            img.onerror = () => rej(new Error('card failed: ' + sk));
            img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
          }));
        }
      }
      await Promise.all(jobs);
      await Promise.all([...this.images.values()].map((im) => (im.decode ? im.decode().catch(() => {}) : null)));
    }
    actorPos(a, t) {
      let x = a.pos[0].x, z = a.pos[0].z, moving = 0;
      for (const k of a.pos) {
        if (t < k.t) break;
        const u = k.dur ? clamp((t - k.t) / k.dur) : 1;
        if (u > 0 && u < 1) moving = 1;
        const e = a.kit && a.kit.rig === 2 ? ease(u) : easeMove(u); x = x + (k.x - x) * e; z = z + (k.z - z) * e;   // jointed characters: same curve their feet use
      }
      return { x, z, moving };
    }
    within(ranges, t) { return (ranges || []).some(([a, b]) => t >= a && t < b); }
    shotPose(name, t) {
      const set = this.set.shots[name];
      const portrait = this.aspect < 1.2;
      if (typeof set === 'function') return set(t);
      // vertical frames: the set's 'wide' becomes a full-body group shot of everyone on screen (same blocking, no re-staging)
      if (set && !(portrait && name === 'wide' && Object.keys(this.actors).length)) return set;
      const vis = Object.entries(this.actors).filter(([, a]) => !this.within(a.hide, t)).map(([k, a]) => ({ k, a, p: this.actorPos(a, t) }));
      const headY = (a) => headOf(a.kit) + (a.y || 0); // raised actors (a.y) keep their head in frame
      const pick = (keys) => vis.filter((v) => keys.includes(v.k));
      let group = vis;
      if (name.startsWith('two:')) group = pick(name.slice(4).split(','));
      if (name.startsWith('close:')) group = pick([name.slice(6)]);
      // reference-style angles: ecu:<who> (face fills the frame), low:<who> (from the floor, looking up),
      // high:<who> / top (from above, looking down), feet:<who> (the floor, shoes in frame)
      const m = /^(ecu|low|high|feet):(.+)$/.exec(name);
      if (m || name === 'top') {
        const g = m ? pick(m[2].split(',')) : vis;
        if (g.length) {
          const x = g.reduce((s, v) => s + v.p.x, 0) / g.length, z = g.reduce((s, v) => s + v.p.z, 0) / g.length, hy = headY(g[0].a);
          const kind = m ? m[1] : 'top';
          if (kind === 'ecu') return { pos: [x + 0.06, hy - 0.12, z + 1.4], at: [x, hy - 0.2, z] };
          if (kind === 'low') return { pos: [x + 0.4, 0.35, z + 1.7], at: [x, hy - 0.05, z] };
          if (kind === 'feet') return { pos: [x + 0.3, 0.5, z + 1.5], at: [x, 0.15, z] };
          const spread = g.length > 1 ? Math.abs(g[0].p.x - g[g.length - 1].p.x) : 0;
          return { pos: [x + 0.1, hy + 1.5 + spread * 0.5, z + 1.6 + spread * 0.4], at: [x, hy - 0.45, z] };
        }
      }
      if (name === 'closeL' || name === 'closeR') { const s = [...vis].sort((u, v) => u.p.x - v.p.x); group = s.length ? [name === 'closeL' ? s[0] : s[s.length - 1]] : []; }
      if (!group.length) return this.set.shots.wide;
      const cx = group.reduce((s, v) => s + v.p.x, 0) / group.length, cz = group.reduce((s, v) => s + v.p.z, 0) / group.length;
      const hy = group.reduce((s, v) => s + headY(v.a), 0) / group.length;
      const lift = group.some((v) => v.a.timer && v.a.timer.length) ? 0.16 : 0;
      if (group.length === 1) return { pos: [cx + 0.35, hy + 0.12 + lift, cz + 2.35 + lift], at: [cx, hy - 0.12 + lift, cz] };
      const xs = group.map((v) => v.p.x), spread = portrait ? Math.max(...xs) - Math.min(...xs) : Math.abs(group[0].p.x - group[group.length - 1].p.x);
      let dist = 2.6 + spread * 1.1;
      let mx = cx;
      if (portrait) {
        // fit everyone across the narrow frame: half-width of the group (+ a body) over the horizontal half-FOV
        mx = (Math.max(...xs) + Math.min(...xs)) / 2;
        const tanH = Math.tan((17 * Math.PI) / 180) * this.aspect;
        dist = Math.max(dist, (spread / 2 + 0.62) / tanH);
        if (name === 'wide') return { pos: [mx, hy + 0.55, cz + dist + 0.4], at: [mx, hy - 0.5, cz] };
      }
      return { pos: [mx + 0.15, hy + 0.3 + lift, cz + dist + lift], at: [mx, hy - 0.32 + lift, cz] };
    }
    render(t) {
      const tr = this.track;
      // camera
      const keys = tr.camera || [{ t: 0, shot: 'wide' }];
      let i = 0; for (let j = 0; j < keys.length; j++) if (keys[j].t <= t) i = j;
      const cur = this.shotPose(keys[i].shot, t);
      let pos = new THREE.Vector3(...cur.pos), at = new THREE.Vector3(...cur.at);
      if (i > 0 && !keys[i].cut) {
        const prev = this.shotPose(keys[i - 1].shot, keys[i].t);
        const u = ease(clamp((t - keys[i].t) / 0.9));
        pos = new THREE.Vector3(...prev.pos).lerp(pos, u); at = new THREE.Vector3(...prev.at).lerp(at, u);
      }
      const held = t - keys[i].t;
      pos.lerp(at, 0.05 * clamp(held / 5));                       // slow push-in while a shot holds
      // punch-in (fast push on an emphasis beat) and camera shake (shocks, thunder, slams)
      const fx = tr.fx || {};
      const pk2 = lastKey(fx.punch, t);
      if (pk2 && pk2.t >= keys[i].t - 0.001) pos.lerp(at, (pk2.amt || 0.12) * ease(clamp((t - pk2.t) / 0.14)));
      for (const sh of fx.shake || []) {
        const u = t - sh.t; if (u < 0 || u > (sh.dur || 0.5)) continue;
        const amp = (sh.amp || 0.05) * (1 - u / (sh.dur || 0.5));
        pos.x += amp * Math.sin(u * 47 + 1.3); pos.y += amp * 0.7 * Math.sin(u * 61); at.x += amp * 0.4 * Math.sin(u * 53);
      }
      pos.x += Math.sin(t * 0.45) * 0.04; pos.y += Math.sin(t * 0.31 + 1) * 0.02;
      this.camera.position.copy(pos); this.camera.lookAt(at);
      // dutch angle: camera keys can carry a roll in degrees (eases with the move, snaps on a cut)
      let roll = keys[i].dutch || 0;
      if (i > 0 && !keys[i].cut) roll = (keys[i - 1].dutch || 0) + (roll - (keys[i - 1].dutch || 0)) * ease(clamp((t - keys[i].t) / 0.9));
      if (roll) this.camera.rotateZ((roll * Math.PI) / 180);
      // power / candles / lightning (props.power [{t,on}], props.candles [{t,n}], props.flash [{t}])
      const P = tr.props || {}, M = this.mood;
      const pk = lastKey(P.power, t), power = pk ? pk.on : true;
      const ck = lastKey(P.candles, t), candles = ck ? ck.n : 0;
      const fk2 = lastKey(P.flash, t), flash = fk2 && t - fk2.t < 0.16 ? 1 : 0;
      const L = { power, candles, flash };
      const lvl = power ? 1 : 0.05 + candles * 0.1;
      this.hemi.intensity = M.hemi[2] * lvl + flash * 0.9; this.sun.intensity = M.sun[1] * (power ? 1 : 0.02) + flash * 0.5;
      const warm = power ? null : candles ? [1.0, 0.88, 0.74] : [0.85, 0.88, 1.0];
      this.lighting = { warm, flash };
      this.renderer.toneMappingExposure = (power ? 1 : 0.3 + candles * 0.24) + flash * 0.8;
      // set props
      this.set.update && this.set.update(t, L);
      this.drawString(t);
      if (this.motes) {
        const { pts, base, N } = this.motes, arr = pts.geometry.attributes.position.array;
        for (let i = 0; i < N; i++) {
          const bx = base[i * 4], by = base[i * 4 + 1], bz = base[i * 4 + 2], sp = base[i * 4 + 3];
          arr[i * 3] = bx + Math.sin(t * 0.7 + i) * 0.15; arr[i * 3 + 1] = (by + t * sp) % 4.2; arr[i * 3 + 2] = bz;
        }
        pts.geometry.attributes.position.needsUpdate = true;
      }
      // actors
      const speakers = Object.entries(this.actors).filter(([, a]) => !this.within(a.hide, t) && (a.talk || []).some((s) => t >= s.t0 && t < s.t1)).map(([k]) => k);
      for (const [key, a] of Object.entries(this.actors)) {
        const hidden = this.within(a.hide, t);
        a.g.visible = !hidden;
        if (hidden) continue;
        let { x, z, moving } = this.actorPos(a, t);
        let y = a.y || 0, scale = 1;
        if (this.within(a.bus, t) && this.set.busX) { x = this.set.busX(t) + 0.8; z = -2.05; y = 0.55; scale = 0.82; }
        a.shadow.visible = y === 0;
        const fk = lastKey(a.faces, t) || { t: -9, expr: 'neutral' };
        const pk = lastKey(a.poses, t) || { pose: 'down' };
        const next = (a.faces || []).find((k) => k.t > t);
        // talking: mouth open when the voice envelope is loud
        let talk = 0, env = 0;
        for (const s of a.talk || []) if (t >= s.t0 && t < s.t1) {
          const f = Math.floor((t - s.t0) * 15); env = s.env[f] || 0;
          talk = s.vis ? s.vis[f] || 'M' : env > 0.55 ? 'D' : env > 0.32 ? 'A' : env > 0.14 ? 'S' : 'M';
        }
        // blinking: seeded schedule, ~every 3-4.5 s, 0.13 s long
        const per = 3.7, ph = hash(a.seed) * per, n = Math.floor((t + ph) / per);
        const bStart = n * per - ph + hash(a.seed * 31 + n) * 1.4;
        const blink = t - bStart >= 0 && t - bStart < 0.13;
        const ik = lastKey(a.items, t) || { item: null };
        const R2 = a.kit && a.kit.rig === 2;
        if (R2) {
          const S = G.Rig2.solve({ ...a.kit, seed: a.seed }, { pos: a.pos, facing: a.facing, poses: a.poses2 || a.poses, acts: a.acts, faces: a.faces, talk: a.talk, items: a.items }, t);
          const c2 = a.layers.body.ctx; c2.setTransform(R2_RES, 0, 0, R2_RES, 0, 0);
          G.Rig2.draw(c2, { ...a.kit, seed: a.seed }, S); a.layers.body.tex.needsUpdate = true;
          a.r2shake = S.shake;
        }
        if (!R2) for (const layer of ['back', 'body', 'head']) {
          const Ly = a.layers[layer], sk = key + ':' + this.layerKey(layer, fk.expr, pk.pose, talk, blink, ik.item);
          if (Ly.shown === sk) continue;
          const img = this.images.get(sk) || this.images.get(key + ':' + this.layerKey(layer, fk.expr, 'down', 0, blink, null));
          if (img) { const cw = Ly.cv.width, ch = Ly.cv.height; Ly.ctx.clearRect(0, 0, cw, ch); Ly.ctx.drawImage(img, 0, 0, cw, ch); Ly.tex.needsUpdate = true; }
          Ly.shown = sk;
        }
        // acting: anticipation before a face change, stretch-and-settle after it
        let sy = 1 + 0.008 * Math.sin((t / 3.4) * Math.PI * 2 + a.seed);
        const since = t - fk.t;
        if (since >= 0 && since < 0.45) sy *= 1 + 0.06 * Math.exp(-since * 9) * Math.cos(since * 16);
        if (next && next.t - t < 0.1) sy *= 1 - 0.05 * (1 - (next.t - t) / 0.1);
        const sx = 1 / Math.sqrt(sy);
        if (moving && !R2) y += Math.abs(Math.sin(t * Math.PI * 3.6)) * 0.045;
        for (const m of a.acts || []) {
          const u = t - m.t; if (u < 0 || u > 0.8) continue;
          if (m.kind === 'hop' && u < 0.36) { y += 0.26 * Math.sin((u / 0.36) * Math.PI); sy *= 1 + 0.08 * Math.sin((u / 0.36) * Math.PI); }
          if (m.kind === 'shake' && u < 0.7) x += 0.035 * Math.sin(u * 70) * (1 - u / 0.7);
          if (m.kind === 'lunge' && u < 0.6) x += (m.dx || 0.3) * Math.sin((u / 0.6) * Math.PI);
          if (m.kind === 'nod' && u < 0.6) y -= 0.04 * Math.abs(Math.sin((u / 0.6) * Math.PI * 2));
        }
        if (this.lighting && (P.power || P.flash)) {
          const Lg = this.lighting, tc = new THREE.Color(M.tint), w = Lg.warm || [1, 1, 1];
          for (const Ly of Object.values(a.layers)) Ly.mat.color.setRGB(tc.r * w[0], tc.g * w[1], tc.b * w[2]);
        }
        a.g.position.set(x, y, z);
        a.card.scale.set(sx * scale, sy * scale, 1);
        a.card.position.y = R2 ? (R2_H / 2 - R2_H * 15 / 600) * sy * scale : (CARD_H / 2) * sy * scale;
        a.card.rotation.order = 'YXZ';
        a.card.rotation.y = Math.atan2(this.camera.position.x - x, this.camera.position.z - z);
        { // a camera above the head tips the card back toward it, so overhead shots don't squash the character
          const dh = Math.hypot(this.camera.position.x - x, this.camera.position.z - z), up = this.camera.position.y - a.card.position.y - y;
          a.card.rotation.x = up > 1.0 ? -Math.atan2(up - 1.0, dh) * 0.85 : 0;
        }
        // body: lean into a walk, lean back just before it starts (anticipation), settle after (follow-through)
        let lean = pk.pose === 'wave' ? Math.sin(t * 13) * 0.035 : 0;
        for (const k of a.pos) if (k.dur) {
          const dir = Math.sign(k.x - (this.actorPos(a, k.t - 0.001).x)) || 0, u = (t - k.t) / k.dur;
          if (t >= k.t - 0.2 && t < k.t) lean += dir * 0.05 * Math.sin(((t - (k.t - 0.2)) / 0.2) * Math.PI);
          else if (u >= 0 && u < 1) lean -= dir * 0.06 * Math.sin(u * Math.PI);
          else if (u >= 1 && u < 1 + 0.5 / k.dur) { const v = (t - k.t - k.dur) / 0.5; lean += dir * 0.04 * Math.exp(-v * 4) * Math.sin(v * 9); }
        }
        a.card.rotation.z = R2 ? 0 : lean;
        // head: idle sway, talking bob driven by the voice, tilt toward whoever is speaking, jolt on big reactions
        let hz = 0.018 * Math.sin(t * 0.8 + a.seed * 2.1) + 0.008 * Math.sin(t * 1.9 + a.seed);
        let hy = 0;
        if (talk) { hz += 0.035 * env * Math.sin(t * 6.1 + a.seed); hy -= 0.012 * env; }
        else if (speakers.length && !speakers.includes(key)) {
          const sx = speakers.map((k) => this.actorPos(this.actors[k], t).x).reduce((p, q) => p + q, 0) / speakers.length;
          hz += (sx < x ? 1 : -1) * 0.045;
          hy -= 0.006 * Math.max(0, Math.sin(t * 2.4 + a.seed));
        }
        if (since >= 0 && since < 0.6 && ['shocked', 'stunned', 'excited', 'spellbound', 'poofed'].includes(fk.expr)) { hy += 0.035 * Math.exp(-since * 7); hz += 0.05 * Math.exp(-since * 6) * Math.sin(since * 22); }
        for (const m of a.acts || []) { const u = t - m.t; if (m.kind === 'hop' && u > 0.1 && u < 0.7) hz += 0.05 * Math.exp(-(u - 0.1) * 6) * Math.sin((u - 0.1) * 16); }
        if (!R2) { a.pivot.rotation.z = hz; a.pivot.position.y = a.pivot.userData.y0 + hy; }
        if (a.glowObj) {
          const v = glowValue(a.glow, t), G2 = a.glowObj, flick = 1 + 0.06 * Math.sin(t * 9 + a.seed);
          G2.cheeks.visible = G2.halo.visible = v > 0.01;
          G2.cheeks.material.opacity = clamp(v * 1.2);
          G2.halo.material.opacity = clamp(0.25 + v * 0.35);
          const hs = (0.5 + v * 0.9) * flick; G2.halo.scale.set(hs, hs, 1);
          G2.light.intensity = Math.min(v, 2.5) * 0.9 * flick;
          G2.light.position.set(x, y + 1.25, z + 0.45);
        }
        if (a.timerObj) {
          const v = timerValue(a.timer, t), T = a.timerObj;
          T.sp.visible = v !== null;
          if (v !== null) {
            const text = fmtTimer(v), zero = Math.round(v) <= 0;
            if (text !== T.text) {
              const c = T.ctx; c.clearRect(0, 0, 512, 128);
              const w = Math.min(500, 90 + text.length * 30);
              c.fillStyle = zero ? 'rgba(255,214,102,0.95)' : 'rgba(42,36,51,0.82)';
              c.strokeStyle = zero ? '#FFF4C2' : '#C9B8F2'; c.lineWidth = 8;
              const x0 = (512 - w) / 2; c.beginPath(); c.roundRect(x0, 20, w, 88, 44); c.fill(); c.stroke();
              c.fillStyle = zero ? '#2A2433' : '#FFFFFF'; c.font = '900 52px Nunito, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
              c.fillText(text, 256, 66); T.tt.needsUpdate = true; T.text = text;
            }
            T.sp.position.y = headOf(a.kit) + 0.54 + Math.sin(t * 2.1 + a.seed) * 0.02;
          }
        }
      }
      // speech bubbles (track.bubbles [{ t, dur, who, id }]): the HTML bubble follows the speaker's head on screen
      for (const bb of tr.bubbles || []) {
        if (t < bb.t - 0.05 || t >= bb.t + bb.dur + 0.05) continue;
        const el = document.getElementById(bb.id), a = this.actors[bb.who]; if (!el || !a) continue;
        const v = new THREE.Vector3(a.g.position.x, a.g.position.y + headOf(a.kit) + 0.42, a.g.position.z).project(this.camera);
        const W = this.track.width || 1080, H = this.track.height || 608;
        const bw = el.offsetWidth || 300, bh = el.offsetHeight || 80;
        const px = Math.max(16, Math.min(W - bw - 16, (v.x * 0.5 + 0.5) * W - bw / 2));
        const py = Math.max(12, Math.min(H - bh - 140, (-v.y * 0.5 + 0.5) * H - bh));
        el.style.left = px + 'px'; el.style.top = py + 'px';
        const tail = el.querySelector('.bub-tail'); if (tail) tail.style.left = Math.max(18, Math.min(bw - 34, (v.x * 0.5 + 0.5) * W - px - 8)) + 'px';
      }
      // inset circle (track.insets [{ t, dur, shot, canvas }]): a second camera's view drawn into a small round canvas
      for (const ins of tr.insets || []) {
        if (t < ins.t || t >= ins.t + ins.dur) continue;
        const el = document.getElementById(ins.canvas); if (!el) continue;
        const sp = this.shotPose(ins.shot, t), keepP = this.camera.position.clone(), keepQ = this.camera.quaternion.clone();
        this.camera.position.set(...sp.pos); this.camera.lookAt(new THREE.Vector3(...sp.at));
        this.renderer.render(this.scene, this.camera);
        const src = this.renderer.domElement, h = src.height, cx = el.getContext('2d');
        cx.clearRect(0, 0, el.width, el.height); cx.drawImage(src, (src.width - h) / 2, 0, h, h, 0, 0, el.width, el.height);
        this.camera.position.copy(keepP); this.camera.quaternion.copy(keepQ);
      }
      this.renderer.render(this.scene, this.camera);
      if (this.out) { const c = this.out.canvas; this.out.clearRect(0, 0, c.width, c.height); this.out.drawImage(this.renderer.domElement, 0, 0, c.width, c.height); }
    }
  }

  G.Stage = Stage;
  G.STAGE_MOODS = MOODS;
})(typeof window !== 'undefined' ? window : globalThis);
