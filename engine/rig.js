/* Soft Chibi character rig (locked style). Draws a character as an SVG string.
 *   Rig.svg(kit, face) -> '<svg ...>' (viewBox 0 0 200 280, feet at y = 274)
 *   Rig.face(expressionName, { talk, blink, pose, look }) -> face params
 *   Rig.EXPRESSIONS -> named expressions used in episode specs
 * kit: { body: 'tall'|'kid', hair: 'messy'|'long'|'buzz', hairColor, outfit, tie, clip,
 *        skirt, glasses, skin, pants, hat, patch, apron }  poses: down, wave, up, hold, cover (hands on cheeks)
 * Works in the browser (window.Rig) and in Node (globalThis.Rig after import).
 */
(function (G) {
  const LINE = '#2A2433', LW = 2.6;
  const SKIN = '#FFEBDF', BLUSH = '#F7A1B0', MOUTH_IN = '#7A2E3A', TONGUE = '#F08A9B';
  const HEART = 'M0 2C0-2-6-2-6 2C-6 6 0 9 0 11C0 9 6 6 6 2C6-2 0-2 0 2Z';
  const f = (v) => +(+v).toFixed(2);
  let uid = 0;

  const BODIES = {
    tall: { R: 38, tw: 0.8, th: 1.38, lh: 1.85, lg: 0.21, neck: 0.26 },
    kid: { R: 40, tw: 0.84, th: 0.82, lh: 0.66, lg: 0.24, neck: 0.16 },
  };

  const EXPRESSIONS = {
    neutral: { eyes: 'open', brows: 'neutral', mouth: 'smile' },
    happy: { eyes: 'happy', brows: 'neutral', mouth: 'smile', blush: 1 },
    hopeful: { eyes: 'sparkly', brows: 'up', mouth: 'smile', blush: 2 },
    grin: { eyes: 'happy', brows: 'up', mouth: 'toothy', blush: 1, fx: ['sparkle'] },
    excited: { eyes: 'happy', brows: 'up', mouth: 'open', blush: 1 },
    deadpan: { eyes: 'flat', brows: 'neutral', mouth: 'flat' },
    shocked: { eyes: 'wide', brows: 'up', mouth: 'o', fx: ['exclaim'] },
    stunned: { eyes: 'wide', brows: 'up', mouth: 'flat' },
    cold: { eyes: 'open', brows: 'neutral', mouth: 'flat', look: 0.22 },
    lookaway: { eyes: 'open', brows: 'neutral', mouth: 'flat', look: 0.34 },
    crushed: { eyes: 'down', brows: 'worried', mouth: 'wobble', fx: ['gloom', 'cloud'] },
    smug: { eyes: 'flat', brows: 'up', mouth: 'smirk' },
    pouty: { eyes: 'flat', brows: 'angry', mouth: 'pout', blush: 1 },
    determined: { eyes: 'open', brows: 'angry', mouth: 'smile', fx: ['sparkle'] },
    proud: { eyes: 'happy', brows: 'up', mouth: 'toothy', blush: 1, fx: ['sparkle'] },
    nervous: { eyes: 'small', brows: 'worried', mouth: 'wobble', fx: ['sweat'] },
    squint: { eyes: 'flat', brows: 'angry', mouth: 'o' },
    sparkly: { eyes: 'sparkly', brows: 'up', mouth: 'open', blush: 1 },
    suspicious: { eyes: 'flat', brows: 'angry', mouth: 'flat' },
    sad: { eyes: 'down', brows: 'worried', mouth: 'frown' },
    cry: { eyes: 'teary', brows: 'worried', mouth: 'frown', blush: 1, fx: ['tears'] },
    smitten: { eyes: 'heart', brows: 'up', mouth: 'smile', blush: 2, fx: ['hearts'] },
    tearyhappy: { eyes: 'happy', brows: 'worried', mouth: 'open', blush: 2, fx: ['tears'] },
    enchanted: { eyes: 'sparkly', brows: 'up', mouth: 'smile', blush: 2, fx: ['magic'] },
    spellbound: { eyes: 'wide', brows: 'up', mouth: 'o', blush: 1, fx: ['magic'] },
    poofed: { eyes: 'wide', brows: 'up', mouth: 'o', fx: ['poof'] },
    tender: { eyes: 'closed', brows: 'up', mouth: 'smile', blush: 2 },
    soft: { eyes: 'open', brows: 'up', mouth: 'smile', blush: 1 },
    fixed: { eyes: 'fixed', brows: 'up', mouth: 'smile', blush: 1 },     // looks normal and sweet, but never blinks (the early hint)
    stare: { eyes: 'stare', brows: 'up', mouth: 'grinwide', blush: 2, fx: ['gloom'] },   // under a spell: crazy wide stare, tiny pupils, never blinks
    starecold: { eyes: 'stare', brows: 'neutral', mouth: 'flat', fx: ['gloom'] },
    laugh: { eyes: 'happy', brows: 'up', mouth: 'open', blush: 1 },
    humming: { eyes: 'happy', brows: 'neutral', mouth: 'o', blush: 1, fx: ['notes'] },
    humnervous: { eyes: 'small', brows: 'worried', mouth: 'o', blush: 1, fx: ['notes', 'sweat'] },
    sneeze: { eyes: 'squeeze', brows: 'worried', mouth: 'o', blush: 1, fx: ['sweat', 'poof'] },
  };
  const OPEN_MOUTHS = new Set(['toothy', 'open', 'o']);
  const BLINKABLE = new Set(['open', 'small', 'down', 'sparkly', 'teary', 'wide', 'flat']);

  function face(name, opts = {}) {
    const base = EXPRESSIONS[name] || EXPRESSIONS.neutral;
    const fc = { ...base, fx: [...(base.fx || [])] };
    if (opts.look != null) fc.look = opts.look;
    // talk: true, or a viseme from the audio: M closed, S small, A open, D wide open, E wide (ee), O round (oo)
    const V = { S: 'talkSmall', A: 'talk', D: 'open', E: 'wide', O: 'o' };
    if (opts.talk === 'M') { /* lips together: keep the expression's resting mouth */ }
    else if (opts.talk && V[opts.talk]) fc.mouth = (fc.mouth === 'frown' || fc.mouth === 'wobble') && opts.talk !== 'O' ? 'talkSmall' : V[opts.talk];
    else if (opts.talk && !OPEN_MOUTHS.has(fc.mouth)) fc.mouth = fc.mouth === 'frown' || fc.mouth === 'wobble' ? 'talkSmall' : 'talk';
    if (opts.blink && BLINKABLE.has(fc.eyes)) fc.eyes = 'closed';
    fc.pose = opts.pose || 'down';
    fc.item = opts.item || null;
    return fc;
  }

  function headPath(cx, cy, r) {
    return `M${f(cx - r)} ${cy}A${r} ${r} 0 1 0 ${f(cx + r)} ${cy}A${r} ${r} 0 1 0 ${f(cx - r)} ${cy}Z`;
  }

  // kit.pretty: big coloured irises with two highlights and a lash flick at the outer corner (owner: "super pretty")
  function prettyEye(state, x, y, r, s, col) {
    const k = r / 34, ox = s; // s = -1 left eye, 1 right eye: the flick points outward
    const lash = (yy) => `<path d="M${f(x + ox * 5.2 * k)} ${f(yy)}Q${f(x + ox * 8.4 * k)} ${f(yy - 1.2 * k)} ${f(x + ox * 9.6 * k)} ${f(yy - 4.2 * k)}" stroke="${LINE}" stroke-width="${f(LW * 0.9)}" fill="none" stroke-linecap="round"/>`;
    if (state === 'stare') {               // crazy stare: big pale eye, a ring of colour, a pin-prick pupil, no shine
      return `<ellipse cx="${x}" cy="${y}" rx="${f(7.2 * k)}" ry="${f(8.8 * k)}" fill="#fff" stroke="${LINE}" stroke-width="${f(LW * 0.9)}"/>` +
        `<circle cx="${x}" cy="${f(y + 0.6 * k)}" r="${f(3.6 * k)}" fill="none" stroke="${col}" stroke-width="${f(1.6 * k)}"/>` +
        `<circle cx="${x}" cy="${f(y + 0.6 * k)}" r="${f(1.3 * k)}" fill="${LINE}"/>` +
        `<path d="M${f(x - 7.8 * k)} ${f(y - 5.6 * k)}Q${x} ${f(y - 12.4 * k)} ${f(x + 7.8 * k)} ${f(y - 5.6 * k)}" stroke="${LINE}" stroke-width="${f(LW * 1.3)}" fill="none" stroke-linecap="round"/>` + lash(y - 5.6 * k) +
        `<path d="M${f(x - 5 * k)} ${f(y + 11 * k)}Q${x} ${f(y + 12.5 * k)} ${f(x + 5 * k)} ${f(y + 11 * k)}" stroke="#8C6BA8" stroke-opacity=".6" stroke-width="${f(1.4 * k)}" fill="none" stroke-linecap="round"/>`;
    }
    if (state === 'open' || state === 'fixed' || state === 'sparkly' || state === 'down' || !state) {
      const cy = state === 'down' ? y + 2 * k : y;
      return `<ellipse cx="${x}" cy="${f(cy)}" rx="${f(6.4 * k)}" ry="${f(8.2 * k)}" fill="${col}" stroke="${LINE}" stroke-width="${f(LW * 0.8)}"/>` +
        `<ellipse cx="${x}" cy="${f(cy + 1 * k)}" rx="${f(3.4 * k)}" ry="${f(4.8 * k)}" fill="${LINE}"/>` +
        `<path d="M${f(x - 7.2 * k)} ${f(cy - 5.4 * k)}Q${x} ${f(cy - 11.4 * k)} ${f(x + 7.2 * k)} ${f(cy - 5.4 * k)}" stroke="${LINE}" stroke-width="${f(LW * 1.3)}" fill="none" stroke-linecap="round"/>` + lash(cy - 5 * k) +
        `<circle cx="${f(x + 2 * k)}" cy="${f(cy - 2.6 * k)}" r="${f(2.1 * k)}" fill="#fff"/><circle cx="${f(x - 2 * k)}" cy="${f(cy + 3 * k)}" r="${f(1 * k)}" fill="#fff"/>` +
        `<path d="M${f(x - 3.6 * k)} ${f(cy + 5 * k)}Q${x} ${f(cy + 6.6 * k)} ${f(x + 3.6 * k)} ${f(cy + 5 * k)}" stroke="#fff" stroke-opacity=".55" stroke-width="${f(1.2 * k)}" fill="none" stroke-linecap="round"/>`;
    }
    if (state === 'happy' || state === 'closed') return eye(state, x, y, r, s) + lash(y + (state === 'happy' ? 1.6 : -1) * k);
    return eye(state, x, y, r, s);
  }

  function eye(state, x, y, r, s) {
    const k = r / 34;
    const st = `stroke="${LINE}" stroke-width="${f(LW * 1.05)}" stroke-linecap="round" stroke-linejoin="round" fill="none"`;
    switch (state) {
      case 'happy': return `<path d="M${f(x - 6 * k)} ${f(y + 2 * k)}Q${x} ${f(y - 6 * k)} ${f(x + 6 * k)} ${f(y + 2 * k)}" ${st}/>`;
      case 'closed': return `<path d="M${f(x - 6 * k)} ${f(y - 1 * k)}Q${x} ${f(y + 4 * k)} ${f(x + 6 * k)} ${f(y - 1 * k)}" ${st}/>`;
      case 'squeeze': return `<path d="M${f(x + s * 5 * k)} ${f(y - 5 * k)}L${f(x - s * 4 * k)} ${y}L${f(x + s * 5 * k)} ${f(y + 5 * k)}" ${st}/>`;
      case 'heart': return `<g transform="translate(${x} ${f(y - 7 * k)}) scale(${f(1.35 * k)})"><path d="${HEART}" fill="#E0566F" stroke="${LINE}" stroke-width="${f(1.2 / k)}"/></g>`;
      case 'wide': return `<circle cx="${x}" cy="${y}" r="${f(8 * k)}" fill="#fff" stroke="${LINE}" stroke-width="${f(LW * 0.9)}"/><circle cx="${x}" cy="${y}" r="${f(2.4 * k)}" fill="${LINE}"/>`;
      case 'flat': return `<path d="M${f(x - 5 * k)} ${f(y - 1 * k)}Q${x} ${f(y + 6.5 * k)} ${f(x + 5 * k)} ${f(y - 1 * k)}Z" fill="${LINE}"/><path d="M${f(x - 6.5 * k)} ${f(y - 1.5 * k)}H${f(x + 6.5 * k)}" ${st}/>`;
      case 'small': return `<ellipse cx="${x}" cy="${y}" rx="${f(3.2 * k)}" ry="${f(4.2 * k)}" fill="${LINE}"/><circle cx="${f(x + 1 * k)}" cy="${f(y - 1.5 * k)}" r="${f(1.1 * k)}" fill="#fff"/>`;
      case 'down': return `<ellipse cx="${x}" cy="${f(y + 2.5 * k)}" rx="${f(4.2 * k)}" ry="${f(4.6 * k)}" fill="${LINE}"/><circle cx="${f(x + 1.3 * k)}" cy="${f(y + 1 * k)}" r="${f(1.4 * k)}" fill="#fff"/>`;
      case 'teary': return `<ellipse cx="${x}" cy="${y}" rx="${f(5.6 * k)}" ry="${f(7.2 * k)}" fill="${LINE}"/><circle cx="${f(x + 2 * k)}" cy="${f(y - 2.8 * k)}" r="${f(2.3 * k)}" fill="#fff"/><circle cx="${f(x - 2 * k)}" cy="${f(y + 2.6 * k)}" r="${f(1.2 * k)}" fill="#fff"/><path d="M${f(x - 6 * k)} ${f(y + 4.5 * k)}Q${x} ${f(y + 9 * k)} ${f(x + 6 * k)} ${f(y + 4.5 * k)}" stroke="#8FD0F0" stroke-width="${f(2.2 * k)}" fill="none" stroke-linecap="round"/>`;
      case 'sparkly': return `<ellipse cx="${x}" cy="${y}" rx="${f(5.4 * k)}" ry="${f(7 * k)}" fill="${LINE}"/><path d="M${f(x + 2 * k)} ${f(y - 6 * k)}Q${f(x + 2.6 * k)} ${f(y - 3.4 * k)} ${f(x + 5 * k)} ${f(y - 3 * k)}Q${f(x + 2.6 * k)} ${f(y - 2.4 * k)} ${f(x + 2 * k)} ${y}Q${f(x + 1.4 * k)} ${f(y - 2.4 * k)} ${f(x - 1 * k)} ${f(y - 3 * k)}Q${f(x + 1.4 * k)} ${f(y - 3.4 * k)} ${f(x + 2 * k)} ${f(y - 6 * k)}Z" fill="#fff"/><circle cx="${f(x - 2 * k)}" cy="${f(y + 3 * k)}" r="${f(1.2 * k)}" fill="#fff"/>`;
      default: return `<ellipse cx="${x}" cy="${y}" rx="${f(4.4 * k)}" ry="${f(5.8 * k)}" fill="${LINE}"/><circle cx="${f(x + 1.5 * k)}" cy="${f(y - 2.2 * k)}" r="${f(1.7 * k)}" fill="#fff"/>`;
    }
  }

  function brow(type, x, y, r, s, thick, pretty) {
    const k = r / 34, by = y - (pretty ? 15.5 : 10) * k;
    const inner = x - s * 5 * k, outer = x + s * 6 * k;
    let a, b;
    if (type === 'up') { a = by - 5 * k; b = by - 6 * k; }
    else if (type === 'worried') { a = by; b = by - 5 * k; }
    else if (type === 'angry') { a = by - 5 * k; b = by + 1 * k; }
    else { a = by - 1 * k; b = by - 2 * k; }
    if (pretty) { // kit.pretty: thin, short, softly curved brows sitting well above the lashes
      const o2 = x + s * 4.6 * k, i2 = x - s * 3.6 * k, mid = (o2 + i2) / 2;
      return `<path d="M${f(o2)} ${f(a + 0.6 * k)}Q${f(mid)} ${f(Math.min(a, b) - 1.6 * k)} ${f(i2)} ${f(b)}" stroke="${LINE}" stroke-width="${f(LW * 0.6)}" fill="none" stroke-linecap="round"/>`;
    }
    return `<path d="M${f(outer)} ${f(a)}L${f(inner)} ${f(b)}" stroke="${LINE}" stroke-width="${f(LW * (thick ? 1.6 : 0.95))}" stroke-linecap="round"/>`;
  }

  function mouth(type, x, y, r) {
    const k = r / 34;
    const sw = `stroke="${LINE}" stroke-width="${f(LW * 0.95)}" stroke-linecap="round" stroke-linejoin="round"`;
    switch (type) {
      case 'toothy': {
        const w = 11 * k, d = 10 * k;
        return `<path d="M${f(x - w)} ${f(y - 3 * k)}Q${x} ${f(y + 1 * k)} ${f(x + w)} ${f(y - 3 * k)}Q${f(x + w * 0.85)} ${f(y + d)} ${x} ${f(y + d)}Q${f(x - w * 0.85)} ${f(y + d)} ${f(x - w)} ${f(y - 3 * k)}Z" fill="#fff" ${sw}/>` +
          `<path d="M${f(x - w * 0.9)} ${f(y + 2.5 * k)}Q${x} ${f(y + 5 * k)} ${f(x + w * 0.9)} ${f(y + 2.5 * k)}M${f(x - 4 * k)} ${f(y - 1.5 * k)}V${f(y + d - 1 * k)}M${f(x + 4 * k)} ${f(y - 1.5 * k)}V${f(y + d - 1 * k)}" stroke="${LINE}" stroke-width="${f(LW * 0.55)}" stroke-linecap="round" fill="none"/>`;
      }
      case 'open': return `<path d="M${f(x - 7 * k)} ${f(y - 2 * k)}H${f(x + 7 * k)}Q${f(x + 6 * k)} ${f(y + 8 * k)} ${x} ${f(y + 8 * k)}Q${f(x - 6 * k)} ${f(y + 8 * k)} ${f(x - 7 * k)} ${f(y - 2 * k)}Z" fill="${MOUTH_IN}" ${sw}/><ellipse cx="${x}" cy="${f(y + 5 * k)}" rx="${f(3.6 * k)}" ry="${f(2 * k)}" fill="${TONGUE}"/>`;
      case 'talk': return `<ellipse cx="${x}" cy="${f(y + 2 * k)}" rx="${f(4.6 * k)}" ry="${f(4 * k)}" fill="${MOUTH_IN}" ${sw}/><ellipse cx="${x}" cy="${f(y + 3.8 * k)}" rx="${f(2.6 * k)}" ry="${f(1.4 * k)}" fill="${TONGUE}"/>`;
      case 'wide': return `<path d="M${f(x - 7.5 * k)} ${f(y)}Q${x} ${f(y - 1.5 * k)} ${f(x + 7.5 * k)} ${f(y)}Q${x} ${f(y + 6.5 * k)} ${f(x - 7.5 * k)} ${f(y)}Z" fill="${MOUTH_IN}" ${sw}/><path d="M${f(x - 6 * k)} ${f(y + 0.6 * k)}Q${x} ${f(y + 2.2 * k)} ${f(x + 6 * k)} ${f(y + 0.6 * k)}" stroke="#fff" stroke-width="${f(2 * k)}" fill="none" stroke-linecap="round"/>`;
      case 'talkSmall': return `<ellipse cx="${x}" cy="${f(y + 2 * k)}" rx="${f(3.4 * k)}" ry="${f(2.8 * k)}" fill="${MOUTH_IN}" ${sw}/>`;
      case 'o': return `<ellipse cx="${x}" cy="${f(y + 3 * k)}" rx="${f(4 * k)}" ry="${f(5.6 * k)}" fill="${MOUTH_IN}" ${sw}/>`;
      case 'wobble': return `<path d="M${f(x - 7 * k)} ${f(y + 1 * k)}q${f(1.75 * k)} ${f(-3 * k)} ${f(3.5 * k)} 0t${f(3.5 * k)} 0t${f(3.5 * k)} 0t${f(3.5 * k)} 0" fill="none" ${sw}/>`;
      case 'grinwide': return `<path d="M${f(x - 8 * k)} ${f(y - 1 * k)}Q${x} ${f(y + 9 * k)} ${f(x + 8 * k)} ${f(y - 1 * k)}Q${x} ${f(y + 2.5 * k)} ${f(x - 8 * k)} ${f(y - 1 * k)}Z" fill="${MOUTH_IN}" ${sw}/><path d="M${f(x - 6.4 * k)} ${f(y + 0.6 * k)}Q${x} ${f(y + 3.4 * k)} ${f(x + 6.4 * k)} ${f(y + 0.6 * k)}" stroke="#fff" stroke-width="${f(1.8 * k)}" fill="none" stroke-linecap="round"/>`;
      case 'flat': return `<path d="M${f(x - 4 * k)} ${f(y + 1 * k)}H${f(x + 4 * k)}" fill="none" ${sw}/>`;
      case 'pout': return `<path d="M${f(x - 4 * k)} ${f(y + 3 * k)}Q${x} ${f(y - 1 * k)} ${f(x + 4 * k)} ${f(y + 3 * k)}" fill="none" ${sw}/>`;
      case 'frown': return `<path d="M${f(x - 5.5 * k)} ${f(y + 4 * k)}Q${x} ${f(y - 1.5 * k)} ${f(x + 5.5 * k)} ${f(y + 4 * k)}" fill="none" ${sw}/>`;
      case 'smirk': return `<path d="M${f(x - 5 * k)} ${f(y + 1.5 * k)}Q${f(x + 1 * k)} ${f(y + 3 * k)} ${f(x + 6 * k)} ${f(y - 2 * k)}" fill="none" ${sw}/>`;
      default: return `<path d="M${f(x - 5 * k)} ${y}Q${x} ${f(y + 5 * k)} ${f(x + 5 * k)} ${y}" fill="none" ${sw}/>`;
    }
  }

  function fx(list, cx, cy, r) {
    const k = r / 34; let s = '';
    for (const e of list || []) {
      if (e === 'sweat') s += `<path transform="translate(${f(cx + 1.05 * r)} ${f(cy - 0.5 * r)}) scale(${f(k)})" d="M0 -9Q8 4 0 7Q-8 4 0 -9Z" fill="#A9DBF5" stroke="${LINE}" stroke-width="1.6"/>`;
      if (e === 'exclaim') s += `<g transform="translate(${f(cx + 1.12 * r)} ${f(cy - 1.4 * r)}) scale(${f(k)})"><path d="M-3.5 0H3.5L2 18H-2Z" fill="#E0566F" stroke="${LINE}" stroke-width="1.2"/><circle cx="0" cy="25" r="3.4" fill="#E0566F" stroke="${LINE}" stroke-width="1.2"/></g>`;
      if (e === 'hearts') s += [[1.12, -1.05, 1], [-1.15, -0.95, 0.75]].map(([a, b, z]) => `<g transform="translate(${f(cx + a * r)} ${f(cy + b * r)}) scale(${f(1.3 * z * k)})"><path d="${HEART}" fill="#E0566F" stroke="${LINE}" stroke-width="1"/></g>`).join('');
      if (e === 'sparkle') s += [[-1.2, -0.95, 1], [1.18, -1.1, 0.8]].map(([a, b, z]) => `<path transform="translate(${f(cx + a * r)} ${f(cy + b * r)}) scale(${f(z * k)})" d="M0 -9Q1.2 -1.2 9 0Q1.2 1.2 0 9Q-1.2 1.2 -9 0Q-1.2 -1.2 0 -9Z" fill="#FFC94A" stroke="${LINE}" stroke-width="1.3"/>`).join('');
      if (e === 'magic') s += [[-1.25, -0.7, 1, '#F48FD0'], [1.2, -0.95, 0.85, '#B08CF0'], [-1.05, 0.55, 0.65, '#FFD36B'], [1.15, 0.35, 0.7, '#F48FD0']].map(([a, b, z, c]) => `<path transform="translate(${f(cx + a * r)} ${f(cy + b * r)}) scale(${f(z * k)})" d="M0 -10Q1.4 -1.4 10 0Q1.4 1.4 0 10Q-1.4 1.4 -10 0Q-1.4 -1.4 0 -10Z" fill="${c}" stroke="${LINE}" stroke-width="1.2"/>`).join('') + `<g transform="translate(${f(cx)} ${f(cy - 1.32 * r)}) scale(${f(0.9 * k)})"><path d="${HEART}" fill="#F48FD0" stroke="${LINE}" stroke-width="1.1"/></g>`;
      if (e === 'poof') s += [[-1.25, 1.9, 13], [1.25, 1.75, 15], [-0.95, 3.0, 16], [1.05, 2.95, 14], [0, 3.55, 17]].map(([a, b, rr]) => `<g transform="translate(${f(cx + a * r)} ${f(cy + b * r)}) scale(${f(k)})" fill="#F4F1F8" stroke="${LINE}" stroke-width="1.6"><circle cx="0" cy="0" r="${rr}"/><circle cx="${rr * 0.8}" cy="${-rr * 0.4}" r="${rr * 0.7}"/><circle cx="${-rr * 0.8}" cy="${-rr * 0.3}" r="${rr * 0.65}"/></g>`).join('');
      if (e === 'notes') s += [[1.25, -0.9, 1, -12], [-1.3, -0.55, 0.8, 10]].map(([a, b, z, rot]) => `<g transform="translate(${f(cx + a * r)} ${f(cy + b * r)}) rotate(${rot}) scale(${f(z * k)})"><path d="M-2 6V-10L8 -13V3" fill="none" stroke="${LINE}" stroke-width="2.4" stroke-linejoin="round"/><ellipse cx="-5" cy="6" rx="4.2" ry="3.2" fill="#7A5BB5" stroke="${LINE}" stroke-width="1.6"/><ellipse cx="5" cy="3" rx="4.2" ry="3.2" fill="#7A5BB5" stroke="${LINE}" stroke-width="1.6"/></g>`).join('');
      if (e === 'cloud') s += `<g transform="translate(${f(cx - 0.75 * r)} ${f(cy - 1.55 * r)}) scale(${f(k)})"><g fill="#C9CDE0" stroke="${LINE}" stroke-width="1.4"><circle cx="0" cy="0" r="8"/><circle cx="11" cy="-5" r="10"/><circle cx="22" cy="1" r="7.5"/><rect x="-6" y="0" width="34" height="8" rx="4" stroke="none"/></g><path d="M3 13l-2 6M13 12l-2 6M23 13l-2 6" stroke="#5FA8D3" stroke-width="2" stroke-linecap="round"/></g>`;
    }
    return s;
  }

  const ITEMS = {
    cake: `<path d="M-14 8L0 -12L14 8Z" fill="#FFF1D6" stroke="${LINE}" stroke-width="2.2" stroke-linejoin="round"/><path d="M-9 1L9 1" stroke="#F28CA8" stroke-width="3"/><circle cx="0" cy="-10" r="3.2" fill="#E0364F" stroke="${LINE}" stroke-width="1.6"/>`,
    test: `<rect x="-12" y="-15" width="24" height="30" rx="2" fill="#FFFFFF" stroke="${LINE}" stroke-width="2.2"/><path d="M-8 -6H8M-8 0H6M-8 6H8" stroke="#B9D3EE" stroke-width="2"/><text x="3" y="-7" font-family="Nunito, sans-serif" font-weight="900" font-size="11" fill="#E0364F" text-anchor="middle">31</text><circle cx="3" cy="-11" r="8" fill="none" stroke="#E0364F" stroke-width="1.8"/>`,
    charm: `<rect x="-9" y="-10" width="18" height="24" rx="4" fill="#F28CA8" stroke="${LINE}" stroke-width="2.2"/><path d="M-9 -3H9" stroke="#FFD36B" stroke-width="2.4"/><path d="M0 -10Q-4 -18 0 -20Q4 -18 0 -10" fill="none" stroke="#FFD36B" stroke-width="2.4"/><path d="M-3 3H3M0 0V8" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`,
    coffee: `<path d="M-9 -10H9L7 14H-7Z" fill="#FFF6E8" stroke="${LINE}" stroke-width="2.2" stroke-linejoin="round"/><rect x="-11" y="-15" width="22" height="6" rx="2" fill="#8B5E3C" stroke="${LINE}" stroke-width="2.2"/><rect x="-8" y="-1" width="16" height="7" fill="#C9A27A"/>`,
    diary: `<rect x="-15" y="-12" width="30" height="24" rx="3" fill="#6B8FD0" stroke="${LINE}" stroke-width="2.2"/><path d="M0 -12V12" stroke="${LINE}" stroke-width="2"/><path d="M-11 -6H-4M-11 -1H-5M4 -6H11M5 -1H11" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`,
    note: `<path d="M-12 -10H12V12H-12Z" fill="#FFF8E0" stroke="${LINE}" stroke-width="2.2" stroke-linejoin="round"/><path d="M-12 -10L0 1L12 -10" fill="none" stroke="${LINE}" stroke-width="2"/><path d="M0 6c0-3-4-3-4 0c0 2 4 4 4 5c0-1 4-3 4-5c0-3-4-3-4 0Z" fill="#E0566F"/>`,
    bread: `<ellipse cx="0" cy="2" rx="15" ry="10" fill="#F2C14E" stroke="${LINE}" stroke-width="2.2"/><path d="M-9 -3L6 9M-2 -7L12 4M-12 4L-1 -7M-4 9L9 -5" stroke="#D99A2B" stroke-width="1.6" fill="none"/>`,
    can: `<rect x="-8" y="-12" width="16" height="22" rx="3" fill="#F4C542" stroke="${LINE}" stroke-width="2.2"/><rect x="-8" y="-4" width="16" height="7" fill="#E0566F"/><path d="M-4 -16q2 -3 0 -6M2 -16q2 -3 0 -6" stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round"/>`,
    phone: `<rect x="-7" y="-13" width="14" height="24" rx="3" fill="#2A2433" stroke="${LINE}" stroke-width="2"/><rect x="-5" y="-10" width="10" height="17" rx="1.5" fill="#BFE3F5"/>`,
    umbrella: `<path d="M0 -30V20q0 5 -5 5" stroke="${LINE}" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M-6 -24Q0 -32 6 -24L3 8H-3Z" fill="#E0566F" stroke="${LINE}" stroke-width="2"/>`,
    cards: `<g stroke="${LINE}" stroke-width="1.8"><rect x="-14" y="-12" width="13" height="18" rx="2" fill="#fff" transform="rotate(-18)"/><rect x="-6" y="-14" width="13" height="18" rx="2" fill="#fff"/><rect x="2" y="-12" width="13" height="18" rx="2" fill="#fff" transform="rotate(18)"/></g><path d="M0 -9l3 4 -3 4 -3 -4z" fill="#E0566F"/>`,
    patch: `<rect x="-13" y="-9" width="26" height="18" rx="3" fill="#9FD3F2" stroke="${LINE}" stroke-width="2.2"/><path d="M0 -5V5M-4.3 -2.5L4.3 2.5M-4.3 2.5L4.3 -2.5" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`,
    mug: `<path d="M-10 -10H8V8Q8 13 3 13H-5Q-10 13 -10 8Z" fill="#F4F1E8" stroke="${LINE}" stroke-width="2.2"/><path d="M8 -5Q15 -5 15 1Q15 7 8 7" fill="none" stroke="${LINE}" stroke-width="2.2"/><path d="M-6 -8H4" stroke="#8A5A3B" stroke-width="3"/><path d="M-4 -15q2 -3 0 -6M2 -15q2 -3 0 -6" stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round"/>`,
    cocoa: `<path d="M-9 -12H9L6 13H-6Z" fill="#E9D8BF" stroke="${LINE}" stroke-width="2.2" stroke-linejoin="round"/><path d="M-10 -15H10V-11H-10Z" fill="#8A5A3B" stroke="${LINE}" stroke-width="2"/><rect x="-7" y="-3" width="13" height="7" fill="#C9553F"/><path d="M-3 -19q2 -3 0 -6M3 -19q2 -3 0 -6" stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round"/>`,
    bowl: `<path d="M-16 -4H16Q15 12 0 13Q-15 12 -16 -4Z" fill="#F4F1E8" stroke="${LINE}" stroke-width="2.2"/><ellipse cx="0" cy="-4" rx="16" ry="4.5" fill="#F2B45E" stroke="${LINE}" stroke-width="2"/><circle cx="0" cy="-4.5" r="3.2" fill="#D9485F" stroke="${LINE}" stroke-width="1.4"/><path d="M-6 -12q2 -3 0 -6M5 -12q2 -3 0 -6" stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round"/>`,
    tissues: `<rect x="-14" y="-6" width="28" height="16" rx="2" fill="#9FD3F2" stroke="${LINE}" stroke-width="2.2"/><path d="M-6 -6Q-8 -16 0 -14Q6 -20 7 -6Z" fill="#fff" stroke="${LINE}" stroke-width="1.8" stroke-linejoin="round"/>`,
    note: `<rect x="-11" y="-11" width="22" height="22" rx="1.5" fill="#FFE27A" stroke="${LINE}" stroke-width="2"/><path d="M-6 -4H6M-6 1H5M-6 6H2" stroke="#8A7A5A" stroke-width="1.6" stroke-linecap="round"/>`,
    umbrellaopen: `<path d="M-4 -98V2" stroke="${LINE}" stroke-width="2.6" stroke-linecap="round"/><g transform="rotate(14 -4 -98)"><path d="M-74 -86Q-4 -150 66 -86Q52 -92 40 -86Q27 -94 14 -86Q1 -94 -12 -86Q-25 -94 -38 -86Q-51 -94 -62 -86Q-68 -90 -74 -86Z" fill="#26232C" stroke="${LINE}" stroke-width="2.6" stroke-linejoin="round"/><path d="M-4 -128V-136" stroke="${LINE}" stroke-width="3" stroke-linecap="round"/><path d="M-40 -112Q-30 -124 -14 -128" stroke="#fff" stroke-opacity=".25" stroke-width="4" fill="none" stroke-linecap="round"/></g>`,
    pen: `<g transform="rotate(-35)"><rect x="-3" y="-20" width="6" height="34" rx="2" fill="#3D6FD9" stroke="${LINE}" stroke-width="1.8"/><path d="M-3 14L0 21L3 14Z" fill="#F4F1E8" stroke="${LINE}" stroke-width="1.4"/><rect x="2" y="-18" width="2.4" height="12" rx="1" fill="#2A4FA8"/></g>`,
    basket: `<path d="M-30 -6H30L25 22H-25Z" fill="#E8D7B0" stroke="${LINE}" stroke-width="2.4" stroke-linejoin="round"/><path d="M-22 2H22M-21 10H21M-20 17H20" stroke="#C9A27A" stroke-width="1.8"/><path d="M-26 -6Q-20 -22 -8 -14Q0 -26 10 -14Q20 -24 28 -6Z" fill="#F7A1B0" stroke="${LINE}" stroke-width="2"/><path d="M-6 -16Q2 -30 14 -18" fill="#9FD3F2" stroke="${LINE}" stroke-width="2"/><path d="M14 -10L26 -20L30 -14Z" fill="#FFE27A" stroke="${LINE}" stroke-width="1.6"/>`,
    candy: `<path d="M-12 -4L-18 -9V9L-12 4Z" fill="#F7E27A" stroke="${LINE}" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 -4L18 -9V9L12 4Z" fill="#F7E27A" stroke="${LINE}" stroke-width="1.6" stroke-linejoin="round"/><ellipse cx="0" cy="0" rx="12" ry="8" fill="#F2D04E" stroke="${LINE}" stroke-width="2"/><path d="M-5 -3Q0 -6 5 -3" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>`,
    box: `<rect x="-26" y="-18" width="52" height="38" rx="2" fill="#C9A27A" stroke="${LINE}" stroke-width="2.4"/><path d="M-26 -18L-20 -28H20L26 -18" fill="#D9B38A" stroke="${LINE}" stroke-width="2" stroke-linejoin="round"/><rect x="-8" y="-12" width="16" height="6" fill="#E8D7B0" opacity=".8"/>`,
    jacket: `<rect x="-22" y="-10" width="44" height="22" rx="5" fill="#3E4A5E" stroke="${LINE}" stroke-width="2.2"/><path d="M0 -10V12" stroke="#BFC3C8" stroke-width="1.8"/><path d="M-22 -2H22" stroke="#2E3746" stroke-width="2"/>`,
    toast: `<path d="M-13 12V-4Q-14 -14 0 -14Q14 -14 13 -4V12Z" fill="#E8A85A" stroke="${LINE}" stroke-width="2.2"/><path d="M-9 9V-3Q-10 -10 0 -10Q10 -10 9 -3V9Z" fill="#F6D9A0"/><rect x="-5" y="-6" width="9" height="6" rx="1" fill="#FFF3B0" stroke="${LINE}" stroke-width="1.4"/><path d="M4 0Q6 6 4 9" stroke="#E8A21E" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
  };

  function hair(kit, cx, cy, r, X, Y, sw) {
    const c = kit.hairColor || '#3B2A22';
    if (kit.hair === 'long') return `<path d="M${X(-1.4)} ${Y(0.42)}L${X(-0.86)} ${Y(0.3)}Q${X(-0.82)} ${Y(-0.2)} ${X(-0.52)} ${Y(-0.3)}Q${X(-0.26)} ${Y(-0.1)} ${X(0)} ${Y(-0.36)}Q${X(0.26)} ${Y(-0.1)} ${X(0.52)} ${Y(-0.3)}Q${X(0.82)} ${Y(-0.2)} ${X(0.86)} ${Y(0.3)}L${X(1.4)} ${Y(0.42)}V${Y(-1.7)}H${X(-1.4)}Z" fill="${c}" ${sw}/>`;
    if (kit.hair === 'buzz') return `<path d="M${X(-1.4)} ${Y(-0.3)}Q${X(-0.5)} ${Y(-0.62)} ${X(0)} ${Y(-0.6)}Q${X(0.5)} ${Y(-0.62)} ${X(1.4)} ${Y(-0.3)}V${Y(-1.7)}H${X(-1.4)}Z" fill="${c}" ${sw}/>`;
    return `<path d="M${X(-1.4)} ${Y(-0.02)}Q${X(-0.62)} ${Y(-0.5)} ${X(-0.22)} ${Y(-0.18)}Q${X(0.18)} ${Y(-0.62)} ${X(0.52)} ${Y(-0.24)}Q${X(0.92)} ${Y(-0.5)} ${X(1.4)} ${Y(0.05)}V${Y(-1.7)}H${X(-1.4)}Z" fill="${c}" ${sw}/>`;
  }

  // A chibi cat for transformation stories: kit.hairColor is the fur colour; kit.clip keeps any accessory.
  function catSvg(kit, fc) {
    const R = 38, x = 100, cy = 186, fur = kit.hairColor || '#E9A15A';
    const sw = `stroke="${LINE}" stroke-width="${LW}" stroke-linejoin="round"`;
    const hp = headPath(x, cy, R);
    const id = 'r' + (uid++);
    let s = '';
    s += `<path d="M132 252Q176 238 168 198Q164 186 156 192Q162 226 128 236Z" fill="${fur}" ${sw}/>`;
    s += `<ellipse cx="100" cy="242" rx="36" ry="30" fill="${fur}" ${sw}/>`;
    s += `<ellipse cx="100" cy="250" rx="18" ry="17" fill="#FFF4E6" opacity=".85"/>`;
    for (const d of [-1, 1]) s += `<ellipse cx="${100 + d * 18}" cy="268" rx="13" ry="8" fill="${fur}" ${sw}/>`;
    for (const d of [-1, 1]) {
      s += `<path d="M${f(x + d * 0.92 * R)} ${f(cy - 0.32 * R)}L${f(x + d * 0.98 * R)} ${f(cy - 1.28 * R)}L${f(x + d * 0.22 * R)} ${f(cy - 0.9 * R)}Z" fill="${fur}" ${sw}/>`;
      s += `<path d="M${f(x + d * 0.8 * R)} ${f(cy - 0.5 * R)}L${f(x + d * 0.86 * R)} ${f(cy - 1.05 * R)}L${f(x + d * 0.42 * R)} ${f(cy - 0.84 * R)}Z" fill="#F7A1B0"/>`;
    }
    s += `<path d="${hp}" fill="${fur}"/><path d="${hp}" fill="url(#g${id})"/><path d="${hp}" fill="none" ${sw}/>`;
    s += `<ellipse cx="${x}" cy="${f(cy + 0.38 * R)}" rx="${f(0.48 * R)}" ry="${f(0.34 * R)}" fill="#FFF4E6"/>`;
    if (kit.clip) s += `<rect transform="rotate(-24 ${f(x + 0.62 * R)} ${f(cy - 0.62 * R)})" x="${f(x + 0.44 * R)}" y="${f(cy - 0.7 * R)}" width="${f(0.4 * R)}" height="${f(0.16 * R)}" rx="${f(0.08 * R)}" fill="${kit.clip}" stroke="${LINE}" stroke-width="${f(LW * 0.7)}"/>`;
    const look = (fc.look || 0) * R, eyY = cy + 0.02 * R, ex1 = f(x - 0.36 * R + look), ex2 = f(x + 0.36 * R + look);
    const bl = fc.blush || 0;
    if (bl) for (const bx of [x - 0.6 * R, x + 0.6 * R]) s += `<ellipse cx="${f(bx + look * 0.7)}" cy="${f(eyY + 0.3 * R)}" rx="${f(0.2 * R)}" ry="${f(0.11 * R)}" fill="${BLUSH}" opacity="${bl >= 2 ? 0.95 : bl < 1 ? 0.4 : 0.65}"/>`;
    s += eye(fc.eyes, ex1, eyY, R, -1) + eye(fc.eyes, ex2, eyY, R, 1);
    s += brow(fc.brows, ex1, eyY, R, -1, false) + brow(fc.brows, ex2, eyY, R, 1, false);
    s += `<path d="M${f(x - 4)} ${f(cy + 0.24 * R)}h8l-4 4z" fill="#E86A8A" stroke="${LINE}" stroke-width="1.4" stroke-linejoin="round"/>`;
    s += mouth(fc.mouth === 'smile' ? 'cat' : fc.mouth, f(x + look), f(cy + 0.42 * R), R * 0.85);
    s += `<path d="M${f(x - 0.5 * R)} ${f(cy + 0.3 * R)}l-22 -4M${f(x - 0.5 * R)} ${f(cy + 0.42 * R)}l-22 4M${f(x + 0.5 * R)} ${f(cy + 0.3 * R)}l22 -4M${f(x + 0.5 * R)} ${f(cy + 0.42 * R)}l22 4" stroke="${LINE}" stroke-width="1.6" stroke-linecap="round"/>`;
    if ((fc.fx || []).includes('tears')) s += [ex1, ex2].map((ex, i) => `<path d="M${f(ex + (i ? 3 : -3))} ${f(eyY + 7)}Q${f(ex + (i ? 6 : -6))} ${f(eyY + 16)} ${f(ex + (i ? 3 : -3))} ${f(eyY + 25)}" stroke="#8FD0F0" stroke-width="3.6" fill="none" stroke-linecap="round" opacity=".9"/>`).join('');
    s += fx((fc.fx || []).filter((e) => e !== 'gloom' && e !== 'tears'), x, cy, R);
    const defs = `<defs><radialGradient id="g${id}" cx=".42" cy=".38" r=".7"><stop offset=".55" stop-color="#E9A6A6" stop-opacity="0"/><stop offset="1" stop-color="#D98C8C" stop-opacity=".3"/></radialGradient></defs>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 280" width="400" height="560">${defs}${s}</svg>`;
  }

  function svg(kit, fc, layer) {
    if (kit.body === 'cat') return layer && layer !== 'body' ? EMPTY : catSvg(kit, fc);
    const B = BODIES[kit.body] || BODIES.tall, R = B.R, x = 100, gy = 274;
    const skin = kit.skin || SKIN;
    const sw = `stroke="${LINE}" stroke-width="${LW}" stroke-linejoin="round"`;
    const legTop = kit.sit ? gy - 0.5 * R : gy - B.lh * R, top = legTop - B.th * R;
    const cy = f(top - (0.84 + B.neck) * R);
    const X = (v) => f(x + v * R), Y = (v) => f(cy + v * R);
    const hp = headPath(x, cy, R);
    const id = 'r' + (uid++);
    const out = kit.outfit || '#2F5D50', sleeve = kit.jacket || out, hand = kit.mitts ? sleeve : (kit.skin || SKIN);
    const hw = (B.tw / 2) * R;
    let s = '';
    // back hair (behind the body)
    if (kit.hair === 'long') s += `<path d="M${X(-1.04)} ${Y(-0.2)}Q${X(-1.26)} ${Y(1.05)} ${X(-0.98)} ${Y(1.62)}Q${X(-0.66)} ${Y(1.74)} ${X(-0.5)} ${Y(1.4)}H${X(0.5)}Q${X(0.66)} ${Y(1.74)} ${X(0.98)} ${Y(1.62)}Q${X(1.26)} ${Y(1.05)} ${X(1.04)} ${Y(-0.2)}Z" fill="${kit.hairColor}" ${sw}/>`;
    const cutBack = s.length;
    // legs + shoes
    const legFill = kit.skirt ? skin : (kit.pants || '#3A3F46');
    if (kit.sit) {
      // cross-legged on the floor: two folded legs (shins) crossing in front, socks at the ends
      for (const d of [-1, 1]) {
        const y0 = gy - (d < 0 ? 0.3 : 0.2) * R;
        s += `<rect transform="rotate(${d * 6} ${x} ${f(y0)})" x="${f(x - 0.78 * R)}" y="${f(y0 - 0.14 * R)}" width="${f(1.56 * R)}" height="${f(0.28 * R)}" rx="${f(0.14 * R)}" fill="${kit.pants || legFill}" ${sw}/>`;
        s += `<ellipse cx="${f(x - d * 0.8 * R)}" cy="${f(y0 + d * 0.06 * R)}" rx="${f(0.13 * R)}" ry="${f(0.12 * R)}" fill="${kit.socks || '#F4F1E8'}" ${sw}/>`;
      }
    } else for (const d of [-1, 1]) {
      s += `<rect x="${f(x + d * 0.17 * R - (B.lg * R) / 2)}" y="${f(legTop - 4)}" width="${f(B.lg * R)}" height="${f(B.lh * R + 2)}" rx="${f((B.lg * R) / 3)}" fill="${legFill}" ${sw}/>`;
      s += `<ellipse cx="${f(x + d * 0.2 * R)}" cy="${f(gy - 1)}" rx="${f(0.2 * R)}" ry="${f(0.1 * R)}" fill="#2B2B2B" ${sw}/>`;
    }
    // arms
    const pose = fc.pose || 'down';
    const armLen = Math.min(B.th, 1.25) * R * 0.85;
    const arm = (d, ang) => {
      const px = x + d * (hw + 0.04 * R), py = top + 4;
      const rad = (ang * Math.PI) / 180, ex = px - armLen * Math.sin(rad), ey = py + armLen * Math.cos(rad);
      return `<rect transform="rotate(${ang} ${f(px)} ${f(py)})" x="${f(px - 0.09 * R)}" y="${f(py - 2)}" width="${f(0.18 * R)}" height="${f(armLen)}" rx="${f(0.09 * R)}" fill="${sleeve}" ${sw}/><circle cx="${f(ex)}" cy="${f(ey)}" r="${f(0.1 * R)}" fill="${hand}" ${sw}/>`;
    };
    const angles = { down: [12, -12], wave: [12, -135], up: [140, -140], hold: [-38, 38], cover: [12, -12] }[pose] || [12, -12];
    const front = pose === 'hold' ? [true, true] : pose === 'wave' ? [false, true] : pose === 'up' ? [true, true] : [false, false];
    // cover: both hands pressed to the cheeks (hiding a blush); arms reach from the shoulders to the cheeks
    const TARGET = {
      cover: [[-1, -0.62, 0.4], [1, 0.62, 0.4]], eyes: [[-1, -0.36, 0.08], [1, 0.36, 0.08]],
      chin: [[1, 0.14, 0.92]], reach: [[-1, -1.3, 0.35]], reachR: [[1, 1.3, 0.35]],
    }[pose];
    const coverArm = (d, tx = d * 0.62, ty = 0.4) => {
      const px = x + d * (hw + 0.04 * R), py = top + 4, ex = x + tx * R, ey = cy + ty * R;
      const len = Math.hypot(ex - px, ey - py), ang = (Math.atan2(-(ex - px), ey - py) * 180) / Math.PI;
      return `<rect transform="rotate(${f(ang)} ${f(px)} ${f(py)})" x="${f(px - 0.09 * R)}" y="${f(py - 2)}" width="${f(0.18 * R)}" height="${f(len)}" rx="${f(0.09 * R)}" fill="${sleeve}" ${sw}/><ellipse cx="${f(ex)}" cy="${f(ey)}" rx="${f(0.15 * R)}" ry="${f(0.17 * R)}" fill="${hand}" ${sw}/>`;
    };
    const armsBack = [-1, 1].map((d, i) => (TARGET && TARGET.some((tg) => tg[0] === d) ? '' : front[i] ? '' : arm(d, angles[i]))).join('');
    const armsFront = [-1, 1].map((d, i) => (front[i] ? arm(d, angles[i]) : '')).join('');
    s += armsBack;
    // neck
    s += `<rect x="${f(x - 0.13 * R)}" y="${f(top - (B.neck + 0.08) * R)}" width="${f(0.26 * R)}" height="${f((B.neck + 0.14) * R)}" fill="${skin}" ${sw}/>`;
    // torso
    if (kit.skirt) s += `<path d="M${f(x - hw * 0.9)} ${f(top)}H${f(x + hw * 0.9)}L${f(x + hw * 1.35)} ${f(legTop + 0.06 * R)}H${f(x - hw * 1.35)}Z" fill="${out}" ${sw}/>`;
    else s += `<rect x="${f(x - hw)}" y="${f(top)}" width="${f(hw * 2)}" height="${f(B.th * R + 2)}" rx="${f(0.22 * R)}" fill="${out}" ${sw}/>`;
    s += `<rect x="${f(x + hw * 0.2)}" y="${f(top + 3)}" width="${f(hw * 0.7)}" height="${f(B.th * R - 4)}" rx="${f(0.15 * R)}" fill="#000" opacity=".13"/>`;
    if (kit.tie) {
      s += `<path d="M${f(x - 0.17 * R)} ${f(top + 0.5)}H${f(x + 0.17 * R)}L${x} ${f(top + 0.42 * R)}Z" fill="#FFFFFF" stroke="${LINE}" stroke-width="${f(LW * 0.7)}" stroke-linejoin="round"/>`;
      if (kit.skirt) s += `<path d="M${f(x - 0.15 * R)} ${f(top + 0.08 * R)}L${x} ${f(top + 0.2 * R)}L${f(x + 0.15 * R)} ${f(top + 0.08 * R)}L${f(x + 0.15 * R)} ${f(top + 0.32 * R)}L${x} ${f(top + 0.2 * R)}L${f(x - 0.15 * R)} ${f(top + 0.32 * R)}Z" fill="${kit.tie}" stroke="${LINE}" stroke-width="${f(LW * 0.6)}"/>`;
      else s += `<path d="M${f(x - 0.08 * R)} ${f(top + 2)}H${f(x + 0.08 * R)}L${f(x + 0.06 * R)} ${f(top + 0.62 * R)}L${x} ${f(top + 0.72 * R)}L${f(x - 0.06 * R)} ${f(top + 0.62 * R)}Z" fill="${kit.tie}" stroke="${LINE}" stroke-width="${f(LW * 0.6)}"/>`;
    } else {
      s += `<path d="M${f(x - 0.2 * R)} ${f(top + 0.5)}Q${x} ${f(top + 0.22 * R)} ${f(x + 0.2 * R)} ${f(top + 0.5)}" fill="none" stroke="${LINE}" stroke-width="${f(LW * 0.7)}"/>`;
    }
    if (kit.plaid && !kit.skirt) s += `<g stroke="${kit.plaid}" stroke-width="2.2" opacity=".55">${[0.25, 0.5, 0.75].map((u) => `<path d="M${f(x - hw + u * 2 * hw)} ${f(top + 3)}V${f(legTop - 2)}"/><path d="M${f(x - hw + 2)} ${f(top + u * B.th * R)}H${f(x + hw - 2)}"/>`).join('')}</g>`;
    if (kit.jacket) for (const d of [-1, 1]) s += `<path d="M${f(x + d * 0.12 * R)} ${f(top - 1)}L${f(x + d * (hw + 0.1 * R))} ${f(top + 1)}L${f(x + d * (hw * 1.18 + 0.1 * R))} ${f(legTop + 0.12 * R)}L${f(x + d * 0.3 * R)} ${f(legTop + 0.12 * R)}Z" fill="${kit.jacket}" ${sw}/>`;
    if (kit.wet) { const d = kit.wet === 'right' ? 1 : -1; s += `<path d="M${f(x + d * 0.1 * R)} ${f(top + 1)}L${f(x + d * (hw + 0.06 * R))} ${f(top + 2)}L${f(x + d * (hw + 0.04 * R))} ${f(top + 0.75 * R)}Q${f(x + d * 0.5 * R)} ${f(top + 0.55 * R)} ${f(x + d * 0.1 * R)} ${f(top + 0.5 * R)}Z" fill="#0B1A33" opacity=".45"/><path d="M${f(x + d * (hw - 0.05 * R))} ${f(top + 0.8 * R)}q-2 6 0 9" stroke="#A9DBF5" stroke-width="2" fill="none" stroke-linecap="round"/>`; }
    // apron (kit.apron = colour): bib + skirt over the outfit, under the front arms
    if (kit.apron) s += `<path d="M${f(x - hw * 0.62)} ${f(top + 0.18 * R)}H${f(x + hw * 0.62)}V${f(top + 0.62 * R)}L${f(x + hw * 0.92)} ${f(top + 0.66 * R)}L${f(x + hw * 0.98)} ${f(legTop + (kit.sit ? 0.1 : 0.35) * R)}H${f(x - hw * 0.98)}L${f(x - hw * 0.92)} ${f(top + 0.66 * R)}L${f(x - hw * 0.62)} ${f(top + 0.62 * R)}Z" fill="${kit.apron}" ${sw}/><path d="M${f(x - hw * 0.62)} ${f(top + 0.2 * R)}L${f(x - 0.12 * R)} ${f(top - 1)}M${f(x + hw * 0.62)} ${f(top + 0.2 * R)}L${f(x + 0.12 * R)} ${f(top - 1)}" stroke="${kit.apron}" stroke-width="${f(R * 0.09)}" stroke-linecap="round"/><rect x="${f(x + hw * 0.12)}" y="${f(top + 0.78 * R)}" width="${f(hw * 0.5)}" height="${f(0.3 * R)}" rx="${f(0.05 * R)}" fill="none" stroke="${LINE}" stroke-width="${f(LW * 0.6)}" opacity=".6"/>`;
    s += armsFront;
    if (kit.blanket) s += `<path d="M${f(x - 0.2 * R)} ${f(top - 2)}Q${f(x - hw - 0.55 * R)} ${f(top - 0.05 * R)} ${f(x - hw - 0.5 * R)} ${f(top + 0.6 * R)}L${f(x - hw - 0.42 * R)} ${f(legTop + 0.05 * R)}Q${x} ${f(legTop + 0.2 * R)} ${f(x + hw + 0.42 * R)} ${f(legTop + 0.05 * R)}L${f(x + hw + 0.5 * R)} ${f(top + 0.6 * R)}Q${f(x + hw + 0.55 * R)} ${f(top - 0.05 * R)} ${f(x + 0.2 * R)} ${f(top - 2)}L${f(x + 0.12 * R)} ${f(legTop - 0.1 * R)}H${f(x - 0.12 * R)}Z" fill="${kit.blanket}" ${sw}/><path d="M${f(x - hw - 0.3 * R)} ${f(top + 0.9 * R)}h${f(0.3 * R)}M${f(x + hw)} ${f(top + 0.9 * R)}h${f(0.3 * R)}" stroke="#fff" stroke-opacity=".45" stroke-width="2"/>`;
    if (fc.item && ITEMS[fc.item]) {
      const hy = pose === 'hold' ? top + 4 + armLen * Math.cos((38 * Math.PI) / 180) : top + 0.9 * R;
      s += `<g transform="translate(${x} ${f(hy - 0.05 * R)}) scale(${f(R / 34)})">${ITEMS[fc.item]}</g>`;
    }
    const cutHead = s.length;
    // head
    s += `<path d="${hp}" fill="${skin}"/><path d="${hp}" fill="url(#g${id})"/>`;
    s += `<g clip-path="url(#c${id})">${hair(kit, x, cy, R, X, Y, sw)}`;
    s += `<path d="M${X(-0.62)} ${Y(-0.8)}Q${X(-0.1)} ${Y(-1.02)} ${X(0.42)} ${Y(-0.88)}" stroke="#fff" stroke-opacity="${kit.pretty ? '.5' : '.35'}" stroke-width="${f(R * 0.12)}" fill="none" stroke-linecap="round"/>`;
    if ((fc.fx || []).includes('gloom')) s += `<g stroke="#8C93B8" stroke-width="2.4" stroke-linecap="round" opacity=".85"><path d="M${X(-0.55)} ${Y(-0.55)}V${Y(-0.1)}M${X(-0.3)} ${Y(-0.62)}V${Y(-0.22)}M${X(-0.05)} ${Y(-0.65)}V${Y(-0.3)}"/></g>`;
    s += `</g><path d="${hp}" fill="none" ${sw}/>`;
    if (kit.hair === 'messy') s += `<path d="M${X(0.02)} ${Y(-0.97)}Q${X(-0.02)} ${Y(-1.32)} ${X(0.3)} ${Y(-1.3)}" stroke="${LINE}" stroke-width="${f(R * 0.13)}" fill="none" stroke-linecap="round"/><path d="M${X(0.02)} ${Y(-0.97)}Q${X(-0.02)} ${Y(-1.32)} ${X(0.3)} ${Y(-1.3)}" stroke="${kit.hairColor}" stroke-width="${f(R * 0.07)}" fill="none" stroke-linecap="round"/>`;
    if (kit.hat) s += `<path d="M${X(-1.06)} ${Y(-0.3)}Q${X(-1.1)} ${Y(-1.25)} ${X(0)} ${Y(-1.25)}Q${X(1.1)} ${Y(-1.25)} ${X(1.06)} ${Y(-0.3)}Z" fill="${kit.hat}" ${sw}/><rect x="${X(-1.12)}" y="${Y(-0.48)}" width="${f(2.24 * R)}" height="${f(0.3 * R)}" rx="${f(0.12 * R)}" fill="${kit.hat}" ${sw}/><path d="M${X(-0.7)} ${Y(-0.36)}V${Y(-0.46)}M${X(-0.35)} ${Y(-0.36)}V${Y(-0.46)}M${X(0)} ${Y(-0.36)}V${Y(-0.46)}M${X(0.35)} ${Y(-0.36)}V${Y(-0.46)}M${X(0.7)} ${Y(-0.36)}V${Y(-0.46)}" stroke="${LINE}" stroke-width="1.6" opacity=".5"/><circle cx="${X(0)}" cy="${Y(-1.32)}" r="${f(0.2 * R)}" fill="#FFF4E6" ${sw}/>`;
    if (kit.patch) s += `<rect x="${X(-0.42)}" y="${Y(-0.62)}" width="${f(0.84 * R)}" height="${f(0.36 * R)}" rx="${f(0.1 * R)}" fill="${kit.patch}" stroke="${LINE}" stroke-width="${f(LW * 0.7)}"/><rect x="${X(-0.3)}" y="${Y(-0.54)}" width="${f(0.6 * R)}" height="${f(0.2 * R)}" rx="${f(0.06 * R)}" fill="#9FD3F2" opacity=".7"/>`;
    if (kit.locks) for (const d of [-1, 1]) s += `<path d="M${X(d * 0.96)} ${Y(-0.25)}Q${X(d * 1.04)} ${Y(0.5)} ${X(d * 0.86)} ${Y(1.0)}Q${X(d * 0.74)} ${Y(1.14)} ${X(d * 0.66)} ${Y(0.96)}Q${X(d * 0.78)} ${Y(0.5)} ${X(d * 0.6)} ${Y(-0.12)}Z" fill="${kit.hairColor}" ${sw}/>`;
    if (kit.bow) s += `<g transform="translate(${X(0.62)} ${Y(-0.78)}) rotate(-18) scale(${f(R / 38)})"><path d="M0 0L-13 -8Q-16 0 -13 8Z M0 0L13 -8Q16 0 13 8Z" fill="${kit.bow}" stroke="${LINE}" stroke-width="2.2" stroke-linejoin="round"/><circle r="4" fill="${kit.bow}" stroke="${LINE}" stroke-width="2.2"/><path d="M-2 3L-6 13M2 3L6 13" stroke="${kit.bow}" stroke-width="3.4" stroke-linecap="round"/></g>`;
    if (kit.clip) s += `<rect transform="rotate(-24 ${X(0.62)} ${Y(-0.62)})" x="${X(0.44)}" y="${Y(-0.7)}" width="${f(0.4 * R)}" height="${f(0.16 * R)}" rx="${f(0.08 * R)}" fill="${kit.clip}" stroke="${LINE}" stroke-width="${f(LW * 0.7)}"/>`;
    // face
    const look = (fc.look || 0) * R;
    const eyY = cy + 0.06 * R, ex1 = f(x - 0.36 * R + look), ex2 = f(x + 0.36 * R + look);
    const bl = fc.blush || (kit.pretty ? 0.5 : 0);
    if (bl) for (const bx of [x - 0.62 * R, x + 0.62 * R]) s += `<ellipse cx="${f(bx + look * 0.7)}" cy="${f(eyY + 0.3 * R)}" rx="${f(0.22 * R)}" ry="${f(0.12 * R)}" fill="${BLUSH}" opacity="${bl >= 2 ? 0.95 : 0.65}"/>`;
    s += kit.pretty ? prettyEye(fc.eyes, ex1, eyY, R, -1, kit.eyeColor || '#6B4A8C') + prettyEye(fc.eyes, ex2, eyY, R, 1, kit.eyeColor || '#6B4A8C') : eye(fc.eyes, ex1, eyY, R, -1) + eye(fc.eyes, ex2, eyY, R, 1);
    s += brow(fc.brows, ex1, eyY, R, -1, kit.hair === 'buzz', kit.pretty) + brow(fc.brows, ex2, eyY, R, 1, kit.hair === 'buzz', kit.pretty);
    if (kit.glasses) s += `<g fill="#fff" fill-opacity=".18" stroke="${LINE}" stroke-width="${f(LW * 0.85)}"><circle cx="${ex1}" cy="${f(eyY)}" r="${f(0.25 * R)}"/><circle cx="${ex2}" cy="${f(eyY)}" r="${f(0.25 * R)}"/></g><path d="M${f(ex1 + 0.25 * R)} ${f(eyY)}H${f(ex2 - 0.25 * R)}" stroke="${LINE}" stroke-width="${f(LW * 0.85)}"/>`;
    s += mouth(fc.mouth, f(x + look), f(cy + 0.4 * R), R);
    if ((fc.fx || []).includes('tears')) s += [ex1, ex2].map((ex, i) => `<path d="M${f(ex + (i ? 3 : -3))} ${f(eyY + 7)}Q${f(ex + (i ? 6 : -6))} ${f(eyY + 16)} ${f(ex + (i ? 3 : -3))} ${f(eyY + 25)}" stroke="#8FD0F0" stroke-width="3.6" fill="none" stroke-linecap="round" opacity=".9"/>`).join('');
    if (TARGET) s += TARGET.map(([d, tx, ty]) => coverArm(d, tx, ty)).join('');
    s += fx((fc.fx || []).filter((e) => e !== 'gloom' && e !== 'tears'), x, cy, R);
    const defs = `<defs><clipPath id="c${id}"><path d="${hp}"/></clipPath><radialGradient id="g${id}" cx=".42" cy=".38" r=".7"><stop offset=".55" stop-color="#E9A6A6" stop-opacity="0"/><stop offset="1" stop-color="#D98C8C" stop-opacity=".38"/></radialGradient></defs>`;
    const part = layer === 'back' ? s.slice(0, cutBack) : layer === 'body' ? s.slice(cutBack, cutHead) : layer === 'head' ? s.slice(cutHead) : s;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 280" width="400" height="560">${defs}${part}</svg>`;
  }

  const EMPTY = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 280" width="400" height="560"></svg>';
  // where the head pivots (base of the head), in the 200 x 280 card space
  function neckY(kit) {
    if (kit.body === 'cat') return 220;
    const B = BODIES[kit.body] || BODIES.tall, R = B.R, gy = 274;
    const legTop = kit.sit ? gy - 0.5 * R : gy - B.lh * R, top = legTop - B.th * R;
    return top - B.neck * R * 0.5;
  }
  G.Rig = { svg, face, neckY, EXPRESSIONS, BODIES, LINE };
})(typeof window !== 'undefined' ? window : globalThis);
