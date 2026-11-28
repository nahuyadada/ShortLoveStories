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
