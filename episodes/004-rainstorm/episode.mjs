// Story 004 · The Rainstorm (owner's own brief). A power cut, candles, a card game nobody is playing.
// No narrator: whispered dialogue, long silences, rain under everything, hard cuts to black.

const HER = { body: 'tall', sit: true, hair: 'long', hairColor: '#3B2A22', outfit: '#C9A27A', pants: '#5B5266', socks: '#E8DCCB' };
const HIM = { body: 'tall', sit: true, hair: 'messy', hairColor: '#4A3426', outfit: '#7A4A4A', plaid: '#2A2433', pants: '#3E4A5E', socks: '#A8A4A0' };
const BLANKET = '#E8C9A0';
const her = (x, z = 0.25) => ({ x, z }), him = her;
// the owner's brief: let the silences breathe. Every silent hold (not the cut to black) is stretched by k.
const slow = (k, scenes) => scenes.map((sc) => ({ ...sc, beats: sc.beats.map((b) => (b.hold && !b.black ? { ...b, hold: +(b.hold * k).toFixed(2) } : b)) }));
const WINDOW = (hold, extra = {}) => ({ hold, shot: 'window', cut: true, ...extra });
const CANDLES = (hold, extra = {}) => ({ hold, shot: 'candles', cut: true, ...extra });

export default {
  id: '004-rainstorm',
  title: 'The Rainstorm',
  screenTitle: 'The Rainstorm',
  hooks: {
    part1: "POV: the power goes out and you're stuck in the dark with the friend you've been trying not to kiss all night",
    part2: 'Neither of us is actually looking at our cards',
    part3: 'The rain got louder, and we stopped pretending',
    part4: 'Finale: the worst possible timing',
  },
  captions: 'minimal',
  // real rain: loud over the opening, then nearly silent once they talk (owner's note)
  ambience: { file: 'rain', volume: 0.9, duck: 0.06, credit: '"Rain Ambience" by alex36917 (freesound.org/s/524605) · Licensed under Creative Commons: By Attribution 4.0 · http://creativecommons.org/licenses/by/4.0/' },
  voices: { her: { kokoro: 'af_nova' }, him: { kokoro: 'am_adam' } },
  cast: {
    her: { name: 'Her', kit: HER },
    hersleeves: { name: 'Her (sleeves over hands)', as: 'her', kit: { ...HER, mitts: true } },
    herblanket: { name: 'Her (under the blanket)', as: 'her', kit: { ...HER, mitts: true, blanket: BLANKET } },
    him: { name: 'Him', kit: HIM },
    himblanket: { name: 'Him (under the blanket)', as: 'him', kit: { ...HIM, blanket: BLANKET } },
  },
  speakers: { her: 'Her', him: 'Him' },
  music: {
    part1: [{ file: 'Meditation_Impromptu_01.mp3', from: 'dark', to: 'candle', volume: 0.5, fadeIn: 1.5, fadeOut: 0.1, cutAtBlack: true }],
    part2: [{ file: 'Bittersweet.mp3', from: 'bluff', to: 'bluff', volume: 0.5, fadeIn: 1.5, fadeOut: 0.1, cutAtBlack: true }],
    part3: [{ file: 'Long_Note_Two.mp3', from: 'cold', to: 'cold', volume: 0.55, fadeIn: 1.5, fadeOut: 0.1, cutAtBlack: true }],
    part4: [
      { file: 'Gymnopedie_No_1.mp3', from: 'kiss', to: 'kiss', volume: 0.5, fadeIn: 1.5, fadeOut: 0.12, mediaStart: 3 },
      { file: 'Gymnopedie_No_1.mp3', from: 'back', to: 'back', volume: 0.5, fadeIn: 0.8, fadeOut: 1.0, mediaStart: 60, lead: 0.3 },
    ],
  },

  // ───────────────────────── PART 1 · Lights Out ─────────────────────────
  part1: slow(1.12, [
    {
      id: 'dark', set: 'livingroom', mood: 'lamp', props: { power: true },
      actors: { her: her(-0.45), him: him(0.45) },
      beats: [
        { hold: 3.4, shot: 'wide', face: { her: 'soft', him: 'happy' }, pose: { her: 'hold' }, item: { her: 'cards' }, sfx: { name: 'cards', delay: 0.6, volume: 0.6 } },
        { hold: 1.6, shot: 'wide', power: false, flash: 0, sfx: [{ name: 'thundercrack', volume: 0.55 }, { name: 'click', volume: 0.7 }], face: { her: 'stunned', him: 'stunned' } },
        { say: 'her', text: "Well. That's great timing.", shot: 'wide', face: { her: 'laugh' }, gap: 0.9 },
        { say: 'him', text: "You okay? Don't trip.", shot: 'two', face: { him: 'soft' }, gap: 0.6 },
        { say: 'her', text: 'I know my own living room. Hold on.', shot: 'two', face: { her: 'smug' }, pose: { her: 'down' }, item: { her: null }, sfx: { name: 'steps', delay: 1.4, volume: 0.6 }, gap: 1.2 },
      ],
    },
    {
      id: 'candle', set: 'livingroom', mood: 'lamp', props: { power: false },
      actors: { her: her(-0.45), him: him(0.45) },
      beats: [
        { hold: 2.6, shot: 'wide', overlay: 'matchLight', sfx: { name: 'match', delay: 0.3 }, candles: { n: 2, delay: 1.6 } },
        WINDOW(2.4),
        { hold: 2.6, shot: 'wide', cut: true, face: { her: 'soft', him: 'soft' } },
        { say: 'him', text: "Good thing you're weirdly prepared for the apocalypse.", shot: 'close:him', cut: true, face: { him: 'smug' }, gap: 0.8 },
        { say: 'her', text: 'I just like candles.', shot: 'close:her', cut: true, face: { her: 'soft' }, gap: 1.4 },
        { hold: 3.0, shot: 'close:her', pose: { her: 'hold' }, item: { her: 'cards' }, sfx: { name: 'cards', volume: 0.6 }, act: { her: { kind: 'nod', delay: 1.6 } } },
        { hold: 3.2, shot: 'close:him', cut: true, pose: { him: 'chin' }, face: { him: 'soft' } },
        { say: 'her', text: "You're supposed to look at your hand.", shot: 'close:her', cut: true, face: { her: 'smug' }, gap: 1.0 },
        { say: 'him', text: 'I know how to play.', shot: 'close:him', cut: true, face: { him: 'smug' }, gap: 1.4 },
        { hold: 2.6, shot: 'two', sfx: { name: 'card', delay: 0.8 }, act: { her: { kind: 'lunge', dx: 0.12, delay: 0.6 } }, face: { her: 'soft' } },
        { hold: 1.4, shot: 'two', face: { her: 'laugh' } },
        { say: 'her', text: "You literally haven't even picked them up. You're not even playing.", shot: 'close:her', cut: true, face: { her: 'laugh' }, gap: 1.4 },
        { hold: 2.4, shot: 'close:him', cut: true, face: { him: 'smug' } },
        { hold: 2.4, shot: 'close:him', pose: { him: 'down' }, move: { him: { x: 0.25, z: 0.5, dur: 1.8 } }, face: { him: 'soft' } },
        { say: 'him', text: "I'm definitely playing.", shot: 'close:him', gap: 1.6 },
        { hold: 3.2, shot: 'close:her', cut: true, face: { her: 'stunned' } },
        { hold: 2.4, shot: 'close:her', face: { her: 'soft' } },
        { hold: 1.8, shot: 'close:her', black: true, endCard: { line: '', next: 'PART 2 →' } },
      ],
    },
  ]),

  // ───────────────────────── PART 2 · The Bluff ─────────────────────────
  part2: slow(1.3, [
    {
      id: 'bluff', set: 'livingroom', mood: 'lamp', props: { power: false, candles: 2 },
      actors: { her: her(-0.45), him: him(0.4, 0.4) },
      beats: [
        WINDOW(2.6, { sfx: { name: 'thunder', delay: 0.4, volume: 0.3 }, flash: 0.3 }),
        { hold: 3.0, shot: 'wide', cut: true, face: { her: 'soft', him: 'smug' }, pose: { her: 'hold' }, item: { her: 'cards' } },
        { say: 'him', text: 'Okay. New rule. Whoever loses a round has to answer a question. Real answers only.', shot: 'close:him', cut: true, gap: 0.8 },
        { say: 'her', text: 'Fine. Go ahead.', shot: 'close:her', cut: true, face: { her: 'smug' }, gap: 1.6 },
        { say: 'him', text: 'Are you actually bad at this game, or are you letting me win?', shot: 'close:him', cut: true, face: { him: 'smug' }, gap: 0.8 },
        { say: 'her', text: "I'm distracted. Ask a real question.", shot: 'close:her', cut: true, face: { her: 'smug' }, gap: 1.6 },
        { hold: 2.6, shot: 'close:him', cut: true, face: { him: 'soft' }, move: { him: { x: 0.28, z: 0.45, dur: 1.6 } } },
        { say: 'him', text: 'Okay. Why did you actually invite me over tonight, when you knew a storm was coming?', shot: 'close:him', gap: 1.2 },
        { hold: 3.4, shot: 'close:her', cut: true, face: { her: 'lookaway' }, act: { her: { kind: 'nod', delay: 1.2 } } },
        { say: 'her', text: "Because I didn't want to be alone.", shot: 'close:her', face: { her: 'soft' }, gap: 2.0 },
        { hold: 1.6, shot: 'close:him', cut: true, face: { him: 'smug' } },
        { say: 'him', text: 'Mhm. Sure.', shot: 'close:him', sfx: { name: 'thunder', delay: 0.8, volume: 0.3 }, gap: 2.2 },
        CANDLES(2.6),
        { hold: 2.0, shot: 'two', cut: true, face: { her: 'nervous' }, item: { her: null }, pose: { her: 'down' } },
        { hold: 4.2, shot: 'two', overlay: 'handsTouch', sfx: { name: 'card', delay: 0.4, volume: 0.5 } },
        { hold: 2.6, shot: 'close:him', cut: true, face: { him: 'stunned' } },
        { hold: 2.8, shot: 'close:him', face: { him: 'soft' } },
        { hold: 1.8, shot: 'close:him', black: true, endCard: { line: '', next: 'PART 3 →' } },
      ],
    },
  ]),

  // ───────────────────────── PART 3 · The Cold ─────────────────────────
  part3: slow(1.62, [
    {
      id: 'cold', set: 'livingroom', mood: 'lamp', props: { power: false, candles: 2, blanket: true },
      actors: { hersleeves: her(-0.5), herblanket: { x: -0.5, z: 0.25, hidden: true }, him: him(0.5), himblanket: { x: 0.12, z: 0.3, hidden: true } },
      beats: [
        { hold: 2.0, shot: 'close:hersleeves', face: { hersleeves: 'nervous', him: 'soft' }, sfx: { name: 'wind', volume: 0.55 }, act: { hersleeves: 'shake' } },
        { say: 'her', text: "Okay. It's definitely getting cold without the heater.", shot: 'close:hersleeves', gap: 1.2, act: { hersleeves: { kind: 'shake', delay: 1.0 } } },
        { hold: 2.6, shot: 'wide', cut: true, pose: { him: 'reachR' }, blanket: { on: false, delay: 1.0 }, sfx: { name: 'rustle', delay: 0.8 } },
        { say: 'him', text: 'Here.', shot: 'two', hide: ['hersleeves'], show: ['herblanket'], pose: { him: 'down' }, move: { him: { x: 0.12, z: 0.3, dur: 1.4 } }, face: { herblanket: 'stunned' }, sfx: { name: 'rustle', volume: 0.6 }, gap: 1.0 },
        { say: 'her', text: 'Thanks.', shot: 'close:herblanket', cut: true, face: { herblanket: 'soft' }, gap: 1.6 },
        { hold: 3.2, shot: 'two', cut: true, hide: ['him'], show: ['himblanket'], face: { himblanket: 'soft', herblanket: 'soft' }, move: { herblanket: { x: -0.3, z: 0.28, dur: 2.0 } } },
        { say: 'him', text: 'Better?', shot: 'two', face: { himblanket: 'soft' }, gap: 1.0 },
        { say: 'her', text: 'Much.', shot: 'two', face: { herblanket: 'tender' }, gap: 2.0 },
        WINDOW(2.6),
        { hold: 3.6, shot: 'close:himblanket', cut: true, face: { himblanket: 'lookaway' } },
        { hold: 3.2, shot: 'close:herblanket', cut: true, face: { herblanket: 'lookaway' } },
        { hold: 3.0, shot: 'two', cut: true, face: { herblanket: 'soft', himblanket: 'soft' } },
        CANDLES(2.4),
        { hold: 3.0, shot: 'two', overlay: 'candleOut', sfx: { name: 'wind', volume: 0.6 }, candles: { n: 1, delay: 0.2 } },
        { hold: 2.6, shot: 'two', face: { herblanket: 'neutral', himblanket: 'neutral' } },
        { hold: 1.8, shot: 'close:herblanket', cut: true, face: { herblanket: 'soft' } },
        { say: 'her', text: "Are you going to keep pretending you're just here for the cards?", shot: 'close:herblanket', face: { herblanket: 'smug' }, gap: 0.4 },
        { hold: 1.8, shot: 'close:herblanket', black: true, endCard: { line: '', next: 'PART 4 →' } },
      ],
    },
  ]),

  // ───────────────────────── PART 4 · Power Back On ─────────────────────────
  part4: slow(1.75, [
    {
      id: 'kiss', set: 'livingroom', mood: 'lamp', props: { power: false, candles: 1, blanket: false },
      actors: { herblanket: her(-0.3, 0.28), himblanket: him(0.12, 0.3) },
      beats: [
        WINDOW(2.6, { face: { himblanket: 'smug', herblanket: 'smug' } }),
        { hold: 4.0, shot: 'close:himblanket', cut: true },
        { hold: 3.4, shot: 'close:himblanket', face: { himblanket: 'soft' } },
        { hold: 2.4, shot: 'two', cut: true, pose: { himblanket: 'reach' }, face: { herblanket: 'tender' } },
        { say: 'him', text: 'I never even liked this game.', shot: 'two', face: { himblanket: 'soft' }, gap: 1.0 },
        { say: 'her', text: 'I know.', shot: 'close:herblanket', cut: true, face: { herblanket: 'soft' }, gap: 1.8 },
        { hold: 2.8, shot: 'two', cut: true, pose: { himblanket: 'down' }, face: { herblanket: 'tender', himblanket: 'tender' }, move: { herblanket: { x: -0.14, z: 0.3, dur: 2.4 }, himblanket: { x: 0.0, z: 0.32, dur: 2.4 } } },
        { hold: 3.4, shot: 'two', face: { herblanket: 'tender', himblanket: 'tender' } },
        CANDLES(2.4),
      ],
    },
    {
      id: 'lights', set: 'livingroom', mood: 'lamp', props: { power: false, candles: 1, blanket: false },
      actors: { herblanket: her(-0.14, 0.3), himblanket: him(0.0, 0.32) },
      beats: [
        { hold: 1.6, shot: 'wide', cut: true, power: true, sfx: { name: 'poweron', volume: 0.8 }, face: { herblanket: 'shocked', himblanket: 'shocked' }, move: { herblanket: { x: -0.32, z: 0.28, dur: 0.4 }, himblanket: { x: 0.16, z: 0.3, dur: 0.4 } } },
        { hold: 2.4, shot: 'two', face: { herblanket: 'laugh', himblanket: 'laugh' }, act: { herblanket: { kind: 'nod', delay: 0.3 }, himblanket: { kind: 'nod', delay: 0.5 } } },
        { say: 'her', text: 'Really? Right now?', shot: 'close:herblanket', cut: true, pose: { herblanket: 'eyes' }, face: { herblanket: 'laugh' }, gap: 1.0 },
        { say: 'him', text: 'Hold on.', shot: 'close:himblanket', cut: true, face: { himblanket: 'soft' }, gap: 0.6 },
        { hold: 1.6, shot: 'two', pose: { himblanket: 'reachR', herblanket: 'down' }, face: { herblanket: 'soft' } },
      ],
    },
    {
      id: 'back', set: 'livingroom', mood: 'lamp', props: { power: true, candles: 1, blanket: false },
      actors: { herblanket: her(-0.32, 0.28), himblanket: him(0.16, 0.3) },
      beats: [
        { hold: 2.0, shot: 'two', power: false, sfx: { name: 'click', volume: 0.8 }, pose: { himblanket: 'down' }, face: { herblanket: 'soft', himblanket: 'soft' } },
        { hold: 3.6, shot: 'two', face: { herblanket: 'tender', himblanket: 'tender' }, move: { herblanket: { x: -0.14, z: 0.3, dur: 2.0 }, himblanket: { x: 0.0, z: 0.32, dur: 2.0 } } },
        { hold: 2.2, shot: 'two', black: true, endCard: { line: 'Follow for more stories', next: 'FOLLOW ♡' } },
      ],
    },
  ]),
};
