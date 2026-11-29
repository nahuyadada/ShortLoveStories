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

  const MOODS = {
    day: { sky: 0xBFE3F5, bg: 0xF3E6D2, hemi: [0xffffff, 0xb9a88e, 0.6], sun: [0xfff4e0, 0.7], window: 0xbfe3f5, tint: 0xffffff },
    sunset: { sky: 0xF4A97A, bg: 0xF1D2B2, hemi: [0xffe2c4, 0x8f7666, 0.6], sun: [0xffa76a, 0.62], window: 0xf7a86a, tint: 0xffe8d4 },
    night: { sky: 0x1E2A4A, bg: 0x2a2f4a, hemi: [0x8a96d6, 0x2a2440, 0.55], sun: [0xb8c4ff, 0.45], window: 0x1e2a4a, tint: 0xb9c3e8 },
    magic: { sky: 0xB9A2EA, bg: 0xE9D9F6, hemi: [0xf6dcff, 0x6f5a9c, 0.66], sun: [0xffb8e8, 0.7], window: 0xc9b2f2, tint: 0xfbefff, particles: true },
    sepia: { sky: 0xF2C48C, bg: 0xF2C48C, hemi: [0xffe2b8, 0x957556, 0.6], sun: [0xffb36b, 0.72], window: 0xf7c08a, tint: 0xfff0dc },
  };

  // ---------- small helpers ----------
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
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
      m.position.set(x, y, z); if (o.rx) m.rotation.x = o.rx;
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
      this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
      this.renderer.setPixelRatio(1);
      this.renderer.setSize(W, H, false);
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(34, W / H, 0.1, 120);
      const M = MOODS[track.mood] || MOODS.day;
      this.mood = M;
      this.scene.background = new THREE.Color(track.set === 'classroom' ? M.bg : M.sky);
      const world = new THREE.Group(); this.scene.add(world);
      world.add(new THREE.HemisphereLight(M.hemi[0], M.hemi[1], M.hemi[2]));
      const sun = new THREE.DirectionalLight(M.sun[0], M.sun[1]);
      sun.position.set(5, 8, 6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
      Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 30 });
      sun.shadow.bias = -0.0008; world.add(sun);
      if (track.mood === 'night') { const lamp = new THREE.PointLight(0xffd59a, 1.0, 10); lamp.position.set(0, 3.4, 1.2); world.add(lamp); }
      this.set = SETS[track.set](new Builder(world), M, track.props || {});
      this.actors = {};
      for (const [key, a] of Object.entries(track.actors || {})) {
        const g = new THREE.Group();
        const cv = document.createElement('canvas'); cv.width = 400; cv.height = 560;
        const tex = new THREE.CanvasTexture(cv);
        tex.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
        const card = new THREE.Mesh(new THREE.PlaneGeometry(CARD_W, CARD_H), new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.04 }));
        card.material.color.setHex(M.tint);
        const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.34, 32), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.2, depthWrite: false }));
        shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.012; shadow.scale.set(1, 0.55, 1);
        g.add(card, shadow); world.add(g);
        let timer = null;
        if (a.timer && a.timer.length) {
          const tc = document.createElement('canvas'); tc.width = 512; tc.height = 128;
          const tt = new THREE.CanvasTexture(tc);
          const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tt, transparent: true, depthWrite: false }));
          sp.scale.set(0.84, 0.21, 1); sp.position.y = (HEAD_Y[(a.kit || {}).body] || HEAD_Y.tall) + 0.54;
          g.add(sp); timer = { sp, tc, ctx: tc.getContext('2d'), tt, text: null };
        }
        this.actors[key] = { ...a, g, card, shadow, cv, ctx: cv.getContext('2d'), tex, shown: null, seed: Object.keys(this.actors).length + 1, timerObj: timer };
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
      const hy = (a) => (HEAD_Y[(a.kit || {}).body] || HEAD_Y.tall) * 0.62;
      const p0 = new THREE.Vector3(pa.x + 0.18, hy(A), pa.z + 0.05), p2 = new THREE.Vector3(pb.x - 0.18, hy(B), pb.z + 0.05);
      const mid = p0.clone().lerp(p2, 0.5); mid.y -= 0.28 + Math.sin(t * 1.7) * 0.03; mid.z += 0.25;
      const pts = new THREE.CatmullRomCurve3([p0, mid, p2]).getPoints(60);
      const fray = Math.max(0, Math.min(1, k.fray || 0)), gap = fray * 0.22;
      const pieces = gap > 0 ? [pts.slice(0, Math.floor(60 * (0.5 - gap)) + 1), pts.slice(Math.ceil(60 * (0.5 + gap)))] : [pts];
      for (const seg of pieces) if (seg.length > 2) this.stringGroup.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(seg), 40, 0.022 * (1 - fray * 0.4), 8), this.stringMat));
    }
    stateKey(expr, pose, talk, blink) { return `${expr}|${pose}|${talk ? 1 : 0}|${blink ? 1 : 0}`; }
    async loadCards() {
      const jobs = [];
      for (const [key, a] of Object.entries(this.actors)) {
        const exprs = new Set((a.faces || []).map((k) => k.expr)); if (!exprs.size) exprs.add('neutral');
        const poses = new Set((a.poses || []).map((k) => k.pose)); poses.add('down');
        for (const e of exprs) for (const p of poses) for (const talk of [0, 1]) for (const blink of [0, 1]) {
          const sk = key + ':' + this.stateKey(e, p, talk, blink);
          const svg = Rig.svg(a.kit, Rig.face(e, { talk: !!talk, blink: !!blink, pose: p }));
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
        const e = ease(u); x = x + (k.x - x) * e; z = z + (k.z - z) * e;
      }
      return { x, z, moving };
    }
    within(ranges, t) { return (ranges || []).some(([a, b]) => t >= a && t < b); }
    shotPose(name, t) {
      const set = this.set.shots[name];
      if (typeof set === 'function') return set(t);
      if (set) return set;
      const vis = Object.entries(this.actors).filter(([, a]) => !this.within(a.hide, t)).map(([k, a]) => ({ k, a, p: this.actorPos(a, t) }));
      const headY = (a) => HEAD_Y[(a.kit || {}).body] || HEAD_Y.tall;
      const pick = (keys) => vis.filter((v) => keys.includes(v.k));
      let group = vis;
      if (name.startsWith('two:')) group = pick(name.slice(4).split(','));
      if (name.startsWith('close:')) group = pick([name.slice(6)]);
      if (name === 'closeL' || name === 'closeR') { const s = [...vis].sort((u, v) => u.p.x - v.p.x); group = s.length ? [name === 'closeL' ? s[0] : s[s.length - 1]] : []; }
      if (!group.length) return this.set.shots.wide;
      const cx = group.reduce((s, v) => s + v.p.x, 0) / group.length, cz = group.reduce((s, v) => s + v.p.z, 0) / group.length;
      const hy = group.reduce((s, v) => s + headY(v.a), 0) / group.length;
      const lift = group.some((v) => v.a.timer && v.a.timer.length) ? 0.16 : 0;
      if (group.length === 1) return { pos: [cx + 0.35, hy + 0.12 + lift, cz + 2.35 + lift], at: [cx, hy - 0.12 + lift, cz] };
      const spread = Math.abs(group[0].p.x - group[group.length - 1].p.x);
      const dist = 2.6 + spread * 1.1;
      return { pos: [cx + 0.15, hy + 0.3 + lift, cz + dist + lift], at: [cx, hy - 0.32 + lift, cz] };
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
      pos.x += Math.sin(t * 0.45) * 0.04; pos.y += Math.sin(t * 0.31 + 1) * 0.02;
      this.camera.position.copy(pos); this.camera.lookAt(at);
      // set props
      this.set.update && this.set.update(t);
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
      for (const [key, a] of Object.entries(this.actors)) {
        const hidden = this.within(a.hide, t);
        a.g.visible = !hidden;
        if (hidden) continue;
        let { x, z, moving } = this.actorPos(a, t);
        let y = 0, scale = 1;
        if (this.within(a.bus, t) && this.set.busX) { x = this.set.busX(t) + 0.8; z = -2.05; y = 0.55; scale = 0.82; }
        a.shadow.visible = y === 0;
        const fk = lastKey(a.faces, t) || { t: -9, expr: 'neutral' };
        const pk = lastKey(a.poses, t) || { pose: 'down' };
        const next = (a.faces || []).find((k) => k.t > t);
        // talking: mouth open when the voice envelope is loud
        let talk = false;
        for (const s of a.talk || []) if (t >= s.t0 && t < s.t1) { const e = s.env[Math.floor((t - s.t0) * 15)] || 0; talk = e > 0.32; }
        // blinking: seeded schedule, ~every 3-4.5 s, 0.13 s long
        const per = 3.7, ph = hash(a.seed) * per, n = Math.floor((t + ph) / per);
        const bStart = n * per - ph + hash(a.seed * 31 + n) * 1.4;
        const blink = t - bStart >= 0 && t - bStart < 0.13;
        const sk = key + ':' + this.stateKey(fk.expr, pk.pose, talk, blink);
        if (a.shown !== sk) {
          const img = this.images.get(sk) || this.images.get(key + ':' + this.stateKey(fk.expr, 'down', talk, blink));
          if (img) { a.ctx.clearRect(0, 0, 400, 560); a.ctx.drawImage(img, 0, 0, 400, 560); a.tex.needsUpdate = true; }
          a.shown = sk;
        }
        // acting: anticipation before a face change, stretch-and-settle after it
        let sy = 1 + 0.008 * Math.sin((t / 3.4) * Math.PI * 2 + a.seed);
        const since = t - fk.t;
        if (since >= 0 && since < 0.45) sy *= 1 + 0.06 * Math.exp(-since * 9) * Math.cos(since * 16);
        if (next && next.t - t < 0.1) sy *= 1 - 0.05 * (1 - (next.t - t) / 0.1);
        const sx = 1 / Math.sqrt(sy);
        if (moving) y += Math.abs(Math.sin(t * Math.PI * 3.6)) * 0.045;
        a.g.position.set(x, y, z);
        a.card.scale.set(sx * scale, sy * scale, 1);
        a.card.position.y = (CARD_H / 2) * sy * scale;
        a.card.rotation.y = Math.atan2(this.camera.position.x - x, this.camera.position.z - z);
        a.card.rotation.z = pk.pose === 'wave' ? Math.sin(t * 13) * 0.035 : 0;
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
            T.sp.position.y = (HEAD_Y[(a.kit || {}).body] || HEAD_Y.tall) + 0.54 + Math.sin(t * 2.1 + a.seed) * 0.02;
          }
        }
      }
      this.renderer.render(this.scene, this.camera);
    }
  }

  G.Stage = Stage;
  G.STAGE_MOODS = MOODS;
})(typeof window !== 'undefined' ? window : globalThis);
