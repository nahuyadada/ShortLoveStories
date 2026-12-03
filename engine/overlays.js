// Close-up inserts drawn as SVG (used by tools/build-episode.mjs). Node ESM.
const PLUM = '#2A2433';

function bumpy(cx, cy, rx, ry, bumps = 7, amt = 0.1, n = 140) {
  let d = '';
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2, r = 1 + amt * Math.sin(a * bumps);
    d += `${i ? 'L' : 'M'}${(cx + Math.cos(a) * rx * r).toFixed(1)} ${(cy + Math.sin(a) * ry * r).toFixed(1)}`;
  }
  return d + 'Z';
}

export function sketchbook() {
  const pencil = 'stroke="#4A4652" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"';
  let hatch = '';
  for (let i = 0; i < 14; i++) hatch += `M${70 + i * 16} ${238 - (i % 3) * 4}l10 -14`;
  for (let i = 0; i < 10; i++) hatch += `M${560 + i * 15} ${226 - (i % 2) * 5}l10 -14`;
  let rings = '';
  for (let i = 0; i < 12; i++) rings += `<circle cx="${70 + i * 56}" cy="14" r="9" fill="none" stroke="${PLUM}" stroke-width="4"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 470">
  <rect x="6" y="14" width="748" height="450" rx="14" fill="#FBF7EE" stroke="${PLUM}" stroke-width="5"/>${rings}
  <g ${pencil}>
    <path d="M40 240Q160 150 300 225T560 210T730 225"/>
    <path d="${hatch}" stroke-width="2" opacity=".55"/>
    <path d="M30 375C200 310 330 430 470 345S650 290 740 310"/>
    <path d="M30 420C210 360 340 470 480 390S660 340 740 355"/>
    <path d="M90 398q20 -8 40 0M250 405q20 -8 40 0M600 345q20 -8 40 0" stroke-width="2.2" opacity=".6"/>
    <path d="M520 333Q578 268 640 322"/><path d="M533 318V350M556 300V338M600 300V336M624 312V344"/>
    <path d="M300 362Q306 300 296 246M330 362Q322 300 334 246"/>
    <path d="${bumpy(315, 190, 92, 62)}"/>
    <path d="M285 200q12 -10 24 0M330 175q12 -10 24 0M300 160q10 -8 20 0" stroke-width="2.2" opacity=".6"/>
  </g>
  <text x="56" y="446" font-family="Patrick Hand, cursive" font-size="32" fill="#4A4652">my hometown · M.</text>
</svg>`;
}

// A handwritten page: page({ title, lines, sign, color }) — a diary entry or a note
export function page({ title = '', lines = [], sign = '', color = '#3A3F8C', paper = '#FFFDF4' } = {}) {
  let rules = '';
  for (let y = 120; y < 470; y += 50) rules += `<path d="M30 ${y}H730" stroke="#B9D3EE" stroke-width="2"/>`;
  const txt = lines.map((l, i) => `<text x="70" y="${110 + i * 50}" font-family="Patrick Hand, cursive" font-size="40" fill="${color}">${l}</text>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 500">
  <rect x="10" y="10" width="740" height="480" rx="10" fill="${paper}" stroke="${PLUM}" stroke-width="5"/>${rules}
  <rect x="300" y="-2" width="160" height="36" fill="#F7E3A6" opacity=".85" transform="rotate(-3 380 16)"/>
  <text x="70" y="64" font-family="Patrick Hand, cursive" font-size="34" fill="#8A7F99">${title}</text>${txt}
  <text x="700" y="462" text-anchor="end" font-family="Patrick Hand, cursive" font-size="42" fill="#E0566F">${sign}</text>
</svg>`;
}

export function notebook() {
  let lines = '';
  for (let y = 86; y < 480; y += 34) lines += `<path d="M20 ${y}H740" stroke="#B9D3EE" stroke-width="2"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 500">
  <defs><filter id="crayon" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="1" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="5"/></filter></defs>
  <rect x="10" y="10" width="740" height="480" rx="10" fill="#FFFDF4" stroke="${PLUM}" stroke-width="5"/>
  ${lines}<path d="M92 12V488" stroke="#F09AAE" stroke-width="3"/>
  <rect x="300" y="-2" width="160" height="36" fill="#F7E3A6" opacity=".85" transform="rotate(-3 380 16)"/>
  <g filter="url(#crayon)" stroke-linecap="round" stroke-linejoin="round" fill="none">
    <circle cx="640" cy="95" r="34" stroke="#F4B400" stroke-width="10"/>
    <path d="M640 40v-18M690 95h18M676 59l13 -13M604 59l-13 -13M676 131l13 13" stroke="#F4B400" stroke-width="7"/>
    <path d="M150 395Q380 370 690 392" stroke="#4CA64C" stroke-width="12"/>
    <path d="M300 390Q306 300 292 238M336 390Q328 300 342 238" stroke="#8B5E3C" stroke-width="13"/>
    <path d="${bumpy(318, 180, 120, 76, 8, 0.12)}" stroke="#3E9B48" stroke-width="13"/>
    <path d="M230 180l150 -40M240 205l170 -30M250 230l140 -20M270 150l100 -24" stroke="#3E9B48" stroke-width="9" opacity=".8"/>
    <circle cx="455" cy="282" r="22" stroke="#2C2230" stroke-width="7"/>
    <path d="M440 266q15 -14 32 -2" stroke="#2C2230" stroke-width="10"/>
    <path d="M455 304V352M455 352l-14 34M455 352l14 34M455 318l-22 22M455 318l26 14" stroke="#2C2230" stroke-width="7"/>
    <circle cx="545" cy="284" r="22" stroke="#9A5B3C" stroke-width="7"/>
    <path d="M524 278q-6 30 4 40M566 278q6 30 -4 40M528 268q17 -16 34 0" stroke="#9A5B3C" stroke-width="9"/>
    <path d="M545 306l-22 72h44Z" stroke="#E86A8A" stroke-width="7"/>
    <path d="M534 378l-6 14M556 378l6 14M545 322l-25 14" stroke="#2C2230" stroke-width="6"/>
    <path d="M498 232c0 -8 -10 -8 -10 0c0 8 10 13 10 17c0 -4 10 -9 10 -17c0 -8 -10 -8 -10 0Z" stroke="#E0364F" stroke-width="7"/>
  </g>
  <text x="118" y="462" font-family="Patrick Hand, cursive" font-size="46" fill="#6B3FA0">Leo — don't forget.</text>
</svg>`;
}

// The fake-dating contract (fantasy stories). glow = true when the magic reacts to a lie.
export function contract({ glow = false, a = 'Him', b = 'Her', days = 30 } = {}) {
  const gold = '#F2B92B';
  let sparks = '';
  if (glow) {
    const spots = [[70, 70, 1], [690, 60, 0.8], [720, 400, 1.1], [50, 420, 0.7], [380, 30, 0.9], [610, 250, 0.6], [140, 250, 0.7]];
    for (const [x, y, k] of spots) sparks += `<path transform="translate(${x} ${y}) scale(${k})" d="M0 -16Q2 -2 16 0Q2 2 0 16Q-2 2 -16 0Q-2 -2 0 -16Z" fill="#FFE7A8" stroke="${PLUM}" stroke-width="1.5"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 470">
  <defs>
    <filter id="cglow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${glow ? 14 : 0.01}" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  </defs>
  ${glow ? `<rect x="24" y="24" width="712" height="422" rx="22" fill="none" stroke="${gold}" stroke-width="26" opacity=".75" filter="url(#cglow)"/>` : ''}
  <path d="M40 30H720Q736 30 732 48L724 420Q722 440 704 440H56Q38 440 36 420L28 48Q26 30 40 30Z" fill="#F7EBCF" stroke="${PLUM}" stroke-width="5"/>
  <path d="M56 54H704" stroke="#D9C49A" stroke-width="3"/><path d="M56 414H704" stroke="#D9C49A" stroke-width="3"/>
  <text x="380" y="106" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="900" font-size="44" fill="${PLUM}" letter-spacing="3">DATING CONTRACT</text>
  <text x="380" y="140" text-anchor="middle" font-family="Patrick Hand, cursive" font-size="28" fill="#6B5A4E">(fake. obviously.)</text>
  <g font-family="Patrick Hand, cursive" font-size="29" fill="${PLUM}">
    <text x="84" y="196">1. We date for ${days} days. Fake.</text>
    <text x="84" y="236">2. Hold hands in public only.</text>
    <text x="84" y="276">3. No real feelings. Ever.</text>
    <text x="84" y="316">4. Whoever lies… the contract will know.</text>
  </g>
  <path d="M90 382H330M430 382H670" stroke="${PLUM}" stroke-width="2.5"/>
  <text x="210" y="372" text-anchor="middle" font-family="Patrick Hand, cursive" font-size="36" fill="#2F4F8F">${a}</text>
  <text x="550" y="372" text-anchor="middle" font-family="Patrick Hand, cursive" font-size="36" fill="#B23A62">${b}</text>
  <circle cx="380" cy="372" r="34" fill="${glow ? gold : '#C9465F'}" stroke="${PLUM}" stroke-width="4"/>
  <path d="M380 362c0 -7 -10 -7 -10 0c0 7 10 12 10 15c0 -3 10 -8 10 -15c0 -7 -10 -7 -10 0Z" fill="#fff"/>
  ${sparks}
</svg>`;
}

// Kai's "crime chart" of Saya's timer (story 002).
export function chart() {
  const pts = [[90, 300], [190, 250], [290, 320], [390, 230], [490, 290], [590, 200], [690, 160]];
  const path = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('');
  let grid = ''; for (let y = 120; y <= 360; y += 40) grid += `<path d="M70 ${y}H720" stroke="#B9D3EE" stroke-width="2"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 470">
  <rect x="10" y="10" width="740" height="450" rx="10" fill="#FFFDF4" stroke="${PLUM}" stroke-width="5"/>
  <text x="380" y="78" text-anchor="middle" font-family="Patrick Hand, cursive" font-size="44" fill="${PLUM}">SAYA'S TIMER (do not show Jun)</text>
  ${grid}<path d="M70 110V370H720" stroke="${PLUM}" stroke-width="4" fill="none"/>
  <path d="${path}" stroke="#E0566F" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  ${pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="#E0566F" stroke="${PLUM}" stroke-width="3"/>`).join('')}
  <g font-family="Patrick Hand, cursive" font-size="26" fill="#4A4652">
    <text x="150" y="410">perfect speech: UP</text><text x="350" y="410">snort laugh: DOWN</text><text x="560" y="410">bad song: DOWN</text>
  </g>
</svg>`;
}

// The library book page with the real timer rule (story 002).
export function book() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 470">
  <path d="M380 40Q250 20 40 40V440Q250 420 380 440Q510 420 720 440V40Q510 20 380 40Z" fill="#F7EBCF" stroke="${PLUM}" stroke-width="5"/>
  <path d="M380 40V440" stroke="#D9C49A" stroke-width="4"/>
  <text x="210" y="100" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="900" font-size="30" fill="${PLUM}">TIMERS:</text>
  <text x="210" y="136" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="900" font-size="30" fill="${PLUM}">MYTHS &amp; FACTS</text>
  <g font-family="Patrick Hand, cursive" font-size="27" fill="#6B5A4E"><text x="80" y="200">Chapter 7.</text><text x="80" y="240">Why some timers</text><text x="80" y="280">go up.</text></g>
  <g font-family="Patrick Hand, cursive" font-size="31" fill="${PLUM}">
    <text x="420" y="130">A timer does not</text><text x="420" y="170">count to when you</text><text x="420" y="210">meet your soulmate.</text>
    <text x="420" y="280" fill="#B23A62">It counts to when</text><text x="420" y="320" fill="#B23A62">your soulmate</text><text x="420" y="360" fill="#B23A62">truly sees you.</text>
  </g>
  <path d="M410 300Q560 330 700 300" stroke="#F2B92B" stroke-width="16" opacity=".35" fill="none" stroke-linecap="round"/>
</svg>`;
}

// A phone chat with drafts that were typed and deleted (struck through) and the one message that got sent.
// opts: { to, drafts: [string], sent }
export function phone(opts = {}) {
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const wrap = (s, n = 32) => { const out = []; let cur = ''; for (const w of s.split(' ')) { if ((cur + ' ' + w).trim().length > n) { out.push(cur.trim()); cur = w; } else cur += ' ' + w; } if (cur.trim()) out.push(cur.trim()); return out; };
  let y = 128, body = '';
  for (const d of (opts.drafts || []).slice(0, 3)) {
    const ls = wrap(d), h = 22 + ls.length * 30;
    body += `<g opacity=".6"><rect x="250" y="${y}" width="440" height="${h}" rx="20" fill="#EDE7F3" stroke="${PLUM}" stroke-width="3" stroke-dasharray="10 8"/>`;
    ls.forEach((l, k) => { body += `<text x="270" y="${y + 36 + k * 30}" font-family="Nunito, sans-serif" font-weight="700" font-size="24" fill="${PLUM}">${esc(l)}</text><path d="M266 ${y + 28 + k * 30}H${276 + l.length * 12}" stroke="#E0566F" stroke-width="4" stroke-linecap="round"/>`; });
    body += `</g>`;
    y += h + 12;
  }
  body += `<rect x="560" y="${y + 2}" width="130" height="54" rx="24" fill="#4A90E2" stroke="${PLUM}" stroke-width="4"/><text x="625" y="${y + 39}" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="900" font-size="28" fill="#fff">${esc(opts.sent || 'ok')}</text><text x="545" y="${y + 37}" text-anchor="end" font-family="Nunito, sans-serif" font-weight="800" font-size="17" fill="#8A8496">Sent 1:58 AM</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 470"><g transform="translate(-86 0)">
  <rect x="216" y="6" width="500" height="460" rx="40" fill="#2A2433"/>
  <rect x="230" y="20" width="472" height="432" rx="30" fill="#FBF8FF"/>
  <path d="M230 50Q230 20 260 20H672Q702 20 702 50V104H230Z" fill="#F1ECF7"/>
  <circle cx="276" cy="62" r="22" fill="#3A4A6B" stroke="${PLUM}" stroke-width="3"/>
  <text x="312" y="72" font-family="Nunito, sans-serif" font-weight="900" font-size="28" fill="${PLUM}">${esc(opts.to || '')}</text>
  ${body}
</g></svg>`;
}

// ---- full-frame close-ups (story 004 The Rainstorm). viewBox matches the scene panel (1080 x 608).
const FULL = (body, bg = '#1B1512') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 608"><defs><radialGradient id="cg" cx=".5" cy=".55" r=".6"><stop offset="0" stop-color="#FFB25C" stop-opacity=".55"/><stop offset="1" stop-color="#FFB25C" stop-opacity="0"/></radialGradient></defs><rect width="1080" height="608" fill="${bg}"/>${body}</svg>`;
const candle = (x, y, h, lit = true) => `<rect x="${x - 48}" y="${y - h}" width="96" height="${h}" rx="10" fill="#F4ECDD" stroke="${PLUM}" stroke-width="5"/><path d="M${x - 48} ${y - h + 14}q48 18 96 0" stroke="#E2D6C2" stroke-width="5" fill="none"/><path d="M${x} ${y - h}v-22" stroke="${PLUM}" stroke-width="4"/>` +
  (lit ? `<circle cx="${x}" cy="${y - h - 60}" r="150" fill="url(#cg)"/><path d="M${x} ${y - h - 102}Q${x + 22} ${y - h - 50} ${x} ${y - h - 22}Q${x - 22} ${y - h - 50} ${x} ${y - h - 102}Z" fill="#FFC266" stroke="#FF9A3C" stroke-width="3"/><path d="M${x} ${y - h - 70}Q${x + 8} ${y - h - 42} ${x} ${y - h - 30}Q${x - 8} ${y - h - 42} ${x} ${y - h - 70}Z" fill="#FFF4C2"/>`
       : `<path d="M${x} ${y - h - 24}q-18 -30 4 -60t-6 -70" stroke="#8C8496" stroke-width="5" fill="none" opacity=".6" stroke-linecap="round"/>`);

// ECU: a match lighting the candles
export function matchLight() {
  return FULL(`<rect y="470" width="1080" height="138" fill="#3A2A20"/>${candle(380, 540, 230)}${candle(700, 540, 180, false)}
  <g transform="translate(600 250) rotate(-28)"><rect x="0" y="-9" width="230" height="18" rx="4" fill="#E9C38A" stroke="${PLUM}" stroke-width="4"/><ellipse cx="-4" cy="0" rx="18" ry="14" fill="#B8453A" stroke="${PLUM}" stroke-width="4"/></g>
  <circle cx="592" cy="244" r="120" fill="url(#cg)"/><path d="M590 160Q630 230 594 262Q556 232 590 160Z" fill="#FFC266" stroke="#FF9A3C" stroke-width="3"/><path d="M590 200Q604 236 592 252Q580 236 590 200Z" fill="#FFF4C2"/>`);
}
// ECU: his hand lands on hers on top of the deck
export function handsTouch() {
  const card = (x, y, r) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-80" y="-112" width="160" height="224" rx="14" fill="#FBF7EE" stroke="${PLUM}" stroke-width="5"/><path d="M-50 -76l14 18 -14 18 -14 -18z" fill="#E0566F"/></g>`;
  return FULL(`<rect width="1080" height="608" fill="#5A3E2E"/><ellipse cx="540" cy="330" rx="520" ry="300" fill="url(#cg)"/>
  ${card(440, 360, -14)}${card(560, 330, 4)}${card(660, 380, 22)}
  <path d="M120 360Q300 330 470 350Q520 356 540 380Q520 410 460 412Q300 420 120 440Z" fill="#F3D2BE" stroke="${PLUM}" stroke-width="6"/>
  <path d="M120 350Q60 350 0 360V460Q70 450 120 448Z" fill="#C9A27A" stroke="${PLUM}" stroke-width="6"/>
  <path d="M960 300Q780 290 620 320Q560 332 548 362Q560 392 620 396Q790 404 960 390Z" fill="#EFC6AE" stroke="${PLUM}" stroke-width="6"/>
  <path d="M960 292Q1020 292 1080 300V400Q1020 396 960 396Z" fill="#7A4A4A" stroke="${PLUM}" stroke-width="6"/><path d="M990 300V396M1040 304V398M960 330H1080M960 366H1080" stroke="${PLUM}" stroke-width="3" opacity=".45"/>
  <path d="M600 340q20 -6 40 0M610 372q22 -6 44 0" stroke="${PLUM}" stroke-width="4" fill="none" opacity=".5" stroke-linecap="round"/>`);
}
// ECU: two candles, a draft blows one out
export function candleOut() {
  return FULL(`<rect y="470" width="1080" height="138" fill="#3A2A20"/>${candle(400, 540, 230, false)}${candle(680, 540, 190)}`, '#120E0C');
}

// ---- Love Story Reels close-ups (shown in the dimmed overlay box) ----
// a yellow sticky note in a plastic sleeve; hidden: true blurs the handwriting (the secret stays secret)
export function stickyNote({ lines = [], hidden = false, sleeve = true } = {}) {
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const text = hidden
    ? [0, 1, 2, 3].map((k) => `<path d="M250 ${150 + k * 52}H${560 - (k % 2) * 90}" stroke="#7A6A4A" stroke-width="14" stroke-linecap="round" opacity=".35" filter="url(#blur)"/>`).join('')
    : lines.map((l, k) => `<text x="380" y="${160 + k * 52}" text-anchor="middle" font-family="'Patrick Hand', 'Comic Sans MS', cursive" font-size="40" fill="#4A3E2A">${esc(l).replace(/_([^_]+)_/g, '<tspan text-decoration="underline">$1</tspan>')}</text>`).join(''); // _word_ = underlined
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 470"><defs><filter id="blur"><feGaussianBlur stdDeviation="5"/></filter></defs>
  <g transform="rotate(-3 380 235)">${sleeve ? `<rect x="180" y="40" width="400" height="400" rx="14" fill="#EAF2FA" fill-opacity=".5" stroke="${PLUM}" stroke-width="4"/>` : ''}
  <rect x="200" y="70" width="360" height="340" rx="6" fill="#FFE27A" stroke="${PLUM}" stroke-width="5"/>
  <rect x="200" y="70" width="360" height="40" fill="#F5D35C"/>${text}
  ${sleeve ? `<path d="M210 60L560 60" stroke="#fff" stroke-width="6" opacity=".6" stroke-linecap="round"/>` : ''}</g></svg>`;
}

// a phone lock screen with one voicemail notification
export function voicemail({ from = 'Grandma', count = 1, time = '10:31', label = null } = {}) {
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="40 0 680 470">
  <rect x="200" y="6" width="360" height="460" rx="40" fill="${PLUM}"/>
  <rect x="214" y="20" width="332" height="432" rx="30" fill="#2C3552"/>
  <text x="380" y="120" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="800" font-size="72" fill="#fff">${esc(time)}</text>
  <rect x="236" y="190" width="288" height="96" rx="22" fill="#F4F1F8" opacity=".95"/>
  <circle cx="276" cy="238" r="22" fill="#3FA39A"/><path d="M266 238a10 10 0 1 0 0.1 0M286 238a10 10 0 1 0 0.1 0M266 248H286" stroke="#fff" stroke-width="4" fill="none"/>
  <text x="312" y="228" font-family="Nunito, sans-serif" font-weight="900" font-size="24" fill="${PLUM}">${esc(from)}</text>
  <text x="312" y="260" font-family="Nunito, sans-serif" font-weight="700" font-size="21" fill="#6A6478">${esc(label || `Voicemail (${count})`)}</text>
</svg>`;
}

// ---- Room 402 & 403 close-ups (760 x 470 art in the dimmed overlay box) ----
const SKIN = '#FFE3D3', SKIN2 = '#F6CDB8';
// a text thread on a phone: messages [{ from: 'them' | 'me', text }]
export function chat({ from = 'Dana (RA)', messages = [], time = '11:04 PM' } = {}) {
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const wrap = (s, n = 26) => { const out = []; let cur = ''; for (const w of s.split(' ')) { if ((cur + ' ' + w).trim().length > n) { out.push(cur.trim()); cur = w; } else cur += ' ' + w; } if (cur.trim()) out.push(cur.trim()); return out; };
  let y = 120, body = '';
  for (const m of messages) {
    const ls = wrap(m.text), h = 22 + ls.length * 30, w = Math.max(...ls.map((l) => l.length)) * 13 + 36, me = m.from === 'me';
    const x = me ? 528 - w : 232;
    body += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="18" fill="${me ? '#4A90E2' : '#EDE7F3'}" stroke="${PLUM}" stroke-width="3"/>`;
    ls.forEach((l, k) => { body += `<text x="${x + 18}" y="${y + 34 + k * 30}" font-family="Nunito, sans-serif" font-weight="800" font-size="23" fill="${me ? '#fff' : PLUM}">${esc(l)}</text>`; });
    y += h + 12;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="160 0 440 470">
  <rect x="200" y="6" width="360" height="460" rx="40" fill="${PLUM}"/>
  <rect x="214" y="20" width="332" height="432" rx="30" fill="#FBF8FF"/>
  <path d="M214 50Q214 20 244 20H516Q546 20 546 50V96H214Z" fill="#F1ECF7"/>
  <circle cx="254" cy="58" r="18" fill="#5B7DB1" stroke="${PLUM}" stroke-width="3"/>
  <text x="282" y="66" font-family="Nunito, sans-serif" font-weight="900" font-size="23" fill="${PLUM}">${esc(from)}</text>
  <text x="530" y="66" text-anchor="end" font-family="Nunito, sans-serif" font-weight="700" font-size="16" fill="#8A8496">${esc(time)}</text>
  ${body}
</svg>`;
}
// his hand and wrist: plasters on the knuckles, a red kitchen burn above the wrist
export function plasters() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 470">
  <rect x="80" y="30" width="600" height="410" rx="30" fill="#3E4A5E"/>
  <path d="M120 470V300Q120 250 170 240L470 200Q560 190 600 230L700 330V470Z" fill="${SKIN}" stroke="${PLUM}" stroke-width="6"/>
  <path d="M470 200L560 120Q600 95 625 120Q645 140 620 170L560 240" fill="${SKIN}" stroke="${PLUM}" stroke-width="6" stroke-linejoin="round"/>
  <path d="M120 300L120 220L60 210V470H120" fill="#2E3746" stroke="${PLUM}" stroke-width="6"/>
  <rect x="255" y="232" width="110" height="36" rx="12" transform="rotate(-8 310 250)" fill="#F2C9A0" stroke="${PLUM}" stroke-width="4"/><g fill="#C99A72"><circle cx="290" cy="248" r="3"/><circle cx="310" cy="246" r="3"/><circle cx="330" cy="243" r="3"/></g>
  <rect x="395" y="208" width="100" height="34" rx="12" transform="rotate(-10 445 225)" fill="#F2C9A0" stroke="${PLUM}" stroke-width="4"/>
  <ellipse cx="200" cy="330" rx="46" ry="22" fill="#E06A5A" opacity=".8"/><ellipse cx="200" cy="330" rx="30" ry="12" fill="#F29A8A"/>
</svg>`;
}
// her hand pressing a plaster and a lemon candy into his palm
export function palm() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 470">
  <rect x="60" y="20" width="640" height="430" rx="30" fill="#2E3440"/>
  <path d="M110 470V330Q120 270 200 260L460 250Q520 250 540 290L560 360Q560 420 500 430L300 440Z" fill="${SKIN}" stroke="${PLUM}" stroke-width="6" stroke-linejoin="round"/>
  <rect x="300" y="290" width="120" height="40" rx="14" transform="rotate(-6 360 310)" fill="#F2C9A0" stroke="${PLUM}" stroke-width="4"/>
  <ellipse cx="430" cy="350" rx="34" ry="24" fill="#F2D04E" stroke="${PLUM}" stroke-width="5"/><path d="M396 338L372 326V374L396 362Z M464 338L488 326V374L464 362Z" fill="#F7E27A" stroke="${PLUM}" stroke-width="4" stroke-linejoin="round"/>
  <path d="M700 120Q640 140 600 200L520 300Q500 330 530 345L600 300Q640 270 700 260Z" fill="${SKIN2}" stroke="${PLUM}" stroke-width="6" stroke-linejoin="round"/>
  <path d="M700 110V270" stroke="#9FB4C8" stroke-width="40"/>
</svg>`;
}
// two fingertips touching on a blue pen on the floor
export function fingertips() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 470">
  <rect x="60" y="20" width="640" height="430" rx="30" fill="#B8AFA2"/>
  <g transform="rotate(-8 380 300)"><rect x="200" y="290" width="360" height="22" rx="8" fill="#3D6FD9" stroke="${PLUM}" stroke-width="5"/><path d="M560 290L600 301L560 312Z" fill="#F4F1E8" stroke="${PLUM}" stroke-width="4"/></g>
  <path d="M40 140Q200 180 330 270Q360 292 340 306Q310 320 280 300L40 230Z" fill="${SKIN}" stroke="${PLUM}" stroke-width="6" stroke-linejoin="round"/>
  <path d="M720 120Q560 170 440 262Q412 284 434 300Q462 314 490 292L720 220Z" fill="${SKIN2}" stroke="${PLUM}" stroke-width="6" stroke-linejoin="round"/>
  <path d="M40 140V230" stroke="#3E4A5E" stroke-width="40"/><path d="M720 120V220" stroke="#9FB4C8" stroke-width="40"/>
  <g fill="#F7A1B0"><path d="M380 230l8 -14a8 8 0 0 1 14 8l-22 22l-22 -22a8 8 0 0 1 14 -8z"/></g>
</svg>`;
}
// the ceramic mug on her desk: count blue pens (the payoff: five)
export function penMug({ count = 5 } = {}) {
  let pens = '';
  for (let i = 0; i < count; i++) { const a = (i - (count - 1) / 2) * 9; pens += `<g transform="rotate(${a} 380 330)"><rect x="372" y="${90 + (i % 2) * 14}" width="16" height="240" rx="6" fill="#3D6FD9" stroke="${PLUM}" stroke-width="4"/><rect x="382" y="${96 + (i % 2) * 14}" width="5" height="70" rx="2" fill="#2A4FA8"/></g>`; }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 470">
  <rect x="60" y="20" width="640" height="430" rx="30" fill="#F2D9DD"/>
  <rect x="60" y="380" width="640" height="70" fill="#A88464"/>
  ${pens}
  <path d="M290 230H470L456 400Q454 420 434 420H326Q306 420 304 400Z" fill="#F4F1E8" stroke="${PLUM}" stroke-width="6" stroke-linejoin="round"/>
  <path d="M470 260Q530 260 528 310Q526 360 462 362" fill="none" stroke="${PLUM}" stroke-width="12"/><path d="M470 260Q530 260 528 310Q526 360 462 362" fill="none" stroke="#F4F1E8" stroke-width="5"/>
  <path d="M320 300h120M330 330h100" stroke="#F7A1B0" stroke-width="10" stroke-linecap="round"/>
</svg>`;
}
