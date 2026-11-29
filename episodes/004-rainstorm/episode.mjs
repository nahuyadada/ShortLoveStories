// Story 004 · The Rainstorm (owner's own brief). A power cut, candles, a card game nobody is playing.
// Two parts (owner's note: fewer silences, show the feelings). Her thoughts are the narrator (italic captions).

const HER = { body: 'tall', sit: true, hair: 'long', hairColor: '#3B2A22', outfit: '#C9A27A', pants: '#5B5266', socks: '#E8DCCB' };
const HIM = { body: 'tall', sit: true, hair: 'messy', hairColor: '#4A3426', outfit: '#7A4A4A', plaid: '#2A2433', pants: '#3E4A5E', socks: '#A8A4A0' };
const BLANKET = '#E8C9A0';
const her = (x, z = 0.25) => ({ x, z }), him = her;
const WINDOW = (hold, extra = {}) => ({ hold, shot: 'window', cut: true, ...extra });
const CANDLES = (hold, extra = {}) => ({ hold, shot: 'candles', cut: true, ...extra });

export default {
  id: '004-rainstorm',
  title: 'The Rainstorm',
  screenTitle: 'The Rainstorm',
  hooks: {
    part1: "POV: the power goes out and you're stuck in the dark with the friend you've been trying not to kiss all night",
    part2: 'The rain got louder, and we stopped pretending',
    get story() { return this.part1; },
  },
  captions: 'minimal',
  // real rain: loud over the opening, then nearly silent once they talk (owner's note)
  ambience: { file: 'rain', volume: 0.9, duck: 0.06, credit: '"Rain Ambience" by alex36917 (freesound.org/s/524605) · Licensed under Creative Commons: By Attribution 4.0 · http://creativecommons.org/licenses/by/4.0/' },
  voices: { narrator: { kokoro: 'af_nova' }, her: { kokoro: 'af_nova' }, him: { kokoro: 'am_adam' } },  // narrator = her thoughts
  cast: {
    her: { name: 'Her', kit: HER },
    hersleeves: { name: 'Her (sleeves over hands)', as: 'her', kit: { ...HER, mitts: true } },
    herblanket: { name: 'Her (under the blanket)', as: 'her', kit: { ...HER, mitts: true, blanket: BLANKET } },
    him: { name: 'Him', kit: HIM },
    himblanket: { name: 'Him (under the blanket)', as: 'him', kit: { ...HIM, blanket: BLANKET } },
  },
  speakers: { narrator: 'Her', her: 'Her', him: 'Him' },
  // long-form version (one continuous video; tools/cut_parts.py cuts it into Shorts)
  get story() { const plain = (sc) => ({ ...sc, beats: sc.beats.map(({ black, endCard, ...b }) => (black ? { ...b, hold: 1.0 } : b)) }); return [...this.part1.map(plain), ...this.part2]; },
  music: {
    part1: [{ file: 'Meditation_Impromptu_01.mp3', from: 'dark', to: 'candle', volume: 0.5, fadeIn: 1.5, fadeOut: 0.1, cutAtBlack: true }],
    get story() { return [{ ...this.part1[0], cutAtBlack: false, to: 'candle' }, ...this.part2.map((m) => ({ ...m, cutAtBlack: false }))]; },
    part2: [
      { file: 'Long_Note_Two.mp3', from: 'cold', to: 'cold', volume: 0.55, fadeIn: 1.5, fadeOut: 1.2 },
      { file: 'Gymnopedie_No_1.mp3', from: 'kiss', to: 'kiss', volume: 0.5, fadeIn: 1.2, fadeOut: 0.12, mediaStart: 3, lead: 0.6 },
      { file: 'Gymnopedie_No_1.mp3', from: 'back', to: 'back', volume: 0.5, fadeIn: 0.8, fadeOut: 0.1, mediaStart: 60, lead: 0.3, cutAtBlack: true },
    ],
  },


  // ───────────────────────── PART 1 · Lights Out ─────────────────────────
  part1: [
    {
      id: 'dark', set: 'livingroom', mood: 'lamp', props: { power: true },
      actors: { her: her(-0.45), him: him(0.45) },
      beats: [
        { hold: 2.2, shot: 'wide', face: { her: 'soft', him: 'happy' }, pose: { her: 'hold' }, item: { her: 'cards' }, sfx: { name: 'cards', delay: 0.4, volume: 0.6 }, label: 'GAME NIGHT' },
        { hold: 1.2, shot: 'wide', power: false, flash: 0, sfx: [{ name: 'thundercrack', volume: 0.55 }, { name: 'click', volume: 0.7 }], face: { her: 'shocked', him: 'shocked' }, act: { her: 'hop', him: 'hop' }, label: 'POWER OUT' },
        { say: 'her', text: "Well. That's great timing.", shot: 'two', face: { her: 'laugh' } },
        { say: 'narrator', text: 'Of course. The one night he comes over.', shot: 'close:her', face: { her: 'nervous' } },
        { say: 'him', text: "You okay? Don't trip.", shot: 'close:him', cut: true, face: { him: 'soft' } },
        { say: 'narrator', text: "Good thing it's dark. He can't see me blushing.", shot: 'close:her', cut: true, face: { her: 'smitten' } },
        { say: 'her', text: 'I know my own living room. Hold on.', shot: 'close:her', cut: true, face: { her: 'smug' }, pose: { her: 'down' }, item: { her: null }, sfx: { name: 'steps', delay: 1.2, volume: 0.6 } },
      ],
    },
    {
      id: 'candle', set: 'livingroom', mood: 'lamp', props: { power: false },
      actors: { her: her(-0.45), him: him(0.45) },
      beats: [
        { hold: 1.8, shot: 'wide', overlay: 'matchLight', sfx: { name: 'match', delay: 0.2 }, candles: { n: 2, delay: 1.0 }, label: 'SHE LIGHTS THE CANDLES' },
        { say: 'narrator', text: "Candlelight. On him. That's not fair.", shot: 'close:him', cut: true, face: { him: 'soft', her: 'smitten' } },
        { say: 'him', text: "Good thing you're weirdly prepared for the apocalypse.", shot: 'close:him', face: { him: 'smug' } },
        { say: 'her', text: 'I just like candles.', shot: 'close:her', cut: true, face: { her: 'soft' } },
        { hold: 1.4, shot: 'close:her', pose: { her: 'hold' }, item: { her: 'cards' }, sfx: { name: 'cards', volume: 0.6 }, label: 'SHE DEALS' },
        { say: 'narrator', text: "He isn't looking at his cards. He's looking at me.", shot: 'close:him', cut: true, pose: { him: 'chin' }, face: { him: 'soft' }, label: 'HIS CARDS: UNTOUCHED' },
        { say: 'her', text: "You're supposed to look at your hand.", shot: 'close:her', cut: true, face: { her: 'smug' } },
        { say: 'him', text: 'I know how to play.', shot: 'close:him', cut: true, face: { him: 'smug' } },
        { say: 'her', text: "You literally haven't even picked them up. You're not even playing.", shot: 'two', face: { her: 'laugh' }, sfx: { name: 'card', volume: 0.6 }, act: { her: { kind: 'lunge', dx: 0.12 } } },
        { hold: 1.0, shot: 'close:him', cut: true, pose: { him: 'down' }, move: { him: { x: 0.22, z: 0.5, dur: 1.2 } }, face: { him: 'soft' }, label: 'HE LEANS IN' },
        { say: 'him', text: "I'm definitely playing.", shot: 'close:him' },
        { say: 'narrator', text: 'My heart did something stupid.', shot: 'close:her', cut: true, face: { her: 'smitten' } },
        { say: 'him', text: 'Okay. New rule. Whoever loses a round has to answer a question. Real answers only.', shot: 'two', face: { him: 'smug', her: 'soft' } },
        { say: 'her', text: 'Fine. Go ahead.', shot: 'close:her', cut: true, face: { her: 'smug' } },
        { say: 'narrator', text: "I'd been losing on purpose. He knew it.", shot: 'close:her', face: { her: 'smug' } },
        { say: 'him', text: 'Why did you actually invite me over tonight, when you knew a storm was coming?', shot: 'close:him', cut: true, face: { him: 'soft' } },
        { say: 'narrator', text: "Because I like you. Obviously. I couldn't say that.", shot: 'close:her', cut: true, face: { her: 'nervous' }, pose: { her: 'cover' }, item: { her: null } },
        { say: 'her', text: "Because I didn't want to be alone.", shot: 'close:her', face: { her: 'lookaway' }, pose: { her: 'down' } },
        { say: 'him', text: 'Mhm. Sure.', shot: 'close:him', cut: true, face: { him: 'smug' }, sfx: { name: 'thunder', delay: 0.5, volume: 0.3 } },
        { hold: 2.4, shot: 'two', overlay: 'handsTouch', sfx: { name: 'card', delay: 0.3, volume: 0.5 }, label: 'BOTH REACH FOR THE DECK' },
        { say: 'narrator', cliff: true, text: "Don't pull away. Please don't pull away.", shot: 'close:her', cut: true, face: { her: 'smitten' } },
        { hold: 1.4, shot: 'close:him', cut: true, face: { him: 'stunned' } },
        { hold: 1.8, shot: 'close:him', black: true, endCard: { line: 'Who breaks first?', next: 'PART 2 →' } },
      ],
    },
  ],

  // ───────────────────────── PART 2 · Power Back On ─────────────────────────
  part2: [
    {
      id: 'cold', set: 'livingroom', mood: 'lamp', props: { power: false, candles: 2, blanket: true },
      actors: { hersleeves: her(-0.5), herblanket: { x: -0.5, z: 0.25, hidden: true }, him: him(0.5), himblanket: { x: 0.26, z: 0.3, hidden: true } },
      beats: [
        { say: 'narrator', text: 'The rain got louder. The room got colder. He got closer.', shot: 'wide', face: { hersleeves: 'nervous', him: 'soft' }, label: 'LATER' },
        { say: 'her', text: "Okay. It's definitely getting cold without the heater.", shot: 'close:hersleeves', cut: true, face: { hersleeves: 'nervous', him: 'soft' }, sfx: { name: 'wind', volume: 0.5 }, act: { hersleeves: 'shake' }, label: 'NO HEATER' },
        { hold: 1.6, shot: 'wide', cut: true, pose: { him: 'reachR' }, blanket: { on: false, delay: 0.8 }, sfx: { name: 'rustle', delay: 0.6 }, label: 'HE GRABS THE BLANKET' },
        { say: 'him', text: 'Here.', shot: 'two', hide: ['hersleeves'], show: ['herblanket'], pose: { him: 'down' }, move: { him: { x: 0.26, z: 0.3, dur: 1.2 } }, face: { herblanket: 'stunned' }, sfx: { name: 'rustle', volume: 0.6 } },
        { say: 'her', text: 'Thanks.', shot: 'close:herblanket', cut: true, face: { herblanket: 'soft' } },
        { say: 'him', text: "You're still shivering.", shot: 'close:him', cut: true, face: { him: 'soft' } },
        { say: 'her', text: "I'm not. I'm fine.", shot: 'close:herblanket', cut: true, face: { herblanket: 'nervous' }, act: { herblanket: 'shake' } },
        { say: 'narrator', text: 'He gave me the blanket. Then he sat down right next to me.', shot: 'two', cut: true, hide: ['him'], show: ['himblanket'], face: { himblanket: 'soft', herblanket: 'smitten' }, move: { herblanket: { x: -0.36, z: 0.28, dur: 1.8 } } },
        { say: 'him', text: 'Better?', shot: 'two', face: { himblanket: 'soft' } },
        { say: 'her', text: 'Much.', shot: 'two', face: { herblanket: 'tender' } },
        { say: 'narrator', text: "We weren't playing anymore. Neither of us said it.", shot: 'two', face: { herblanket: 'soft', himblanket: 'soft' } },
        { say: 'narrator', text: "His shoulder is warm. I'm not moving. Ever.", shot: 'close:herblanket', cut: true, face: { herblanket: 'tender' } },
        { hold: 2.4, shot: 'two', overlay: 'candleOut', sfx: { name: 'wind', volume: 0.55 }, candles: { n: 1, delay: 0.2 }, label: 'A CANDLE GOES OUT' },
        { say: 'narrator', text: 'One candle left. Just enough to see him.', shot: 'close:himblanket', cut: true, face: { himblanket: 'soft' } },
        { say: 'her', text: "Are you going to keep pretending you're just here for the cards?", shot: 'close:herblanket', cut: true, face: { herblanket: 'smug' } },
      ],
    },
    {
      id: 'kiss', set: 'livingroom', mood: 'lamp', props: { power: false, candles: 1, blanket: false },
      actors: { herblanket: her(-0.36, 0.28), himblanket: him(0.26, 0.3) },
      beats: [
        { hold: 2.2, shot: 'close:himblanket', face: { himblanket: 'smitten', herblanket: 'soft' }, label: 'HE STOPS PRETENDING' },
        { hold: 1.4, shot: 'two', cut: true, pose: { himblanket: 'reach' }, face: { herblanket: 'tender' } },
        { say: 'him', text: 'I never even liked this game.', shot: 'two', face: { himblanket: 'soft' } },
        { say: 'her', text: 'I know.', shot: 'close:herblanket', cut: true, face: { herblanket: 'tearyhappy' } },
        { say: 'him', text: 'You knew?', shot: 'close:himblanket', cut: true, face: { himblanket: 'stunned' } },
        { say: 'her', text: 'You never once looked at your cards.', shot: 'close:herblanket', cut: true, face: { herblanket: 'smug' } },
        { hold: 3.0, shot: 'two', cut: true, pose: { himblanket: 'down' }, face: { herblanket: 'tender', himblanket: 'tender' }, move: { herblanket: { x: -0.2, z: 0.3, dur: 1.6 }, himblanket: { x: 0.08, z: 0.32, dur: 1.6 } } },
        { hold: 2.2, shot: 'two', face: { herblanket: 'smitten', himblanket: 'smitten' } },
      ],
    },
    {
      id: 'lights', set: 'livingroom', mood: 'lamp', props: { power: false, candles: 1, blanket: false },
      actors: { herblanket: her(-0.2, 0.3), himblanket: him(0.08, 0.32) },
      beats: [
        { hold: 1.8, shot: 'wide', cut: true, power: true, sfx: { name: 'poweron', volume: 0.8 }, face: { herblanket: 'shocked', himblanket: 'shocked' }, move: { herblanket: { x: -0.4, z: 0.28, dur: 0.4 }, himblanket: { x: 0.3, z: 0.3, dur: 0.4 } }, act: { herblanket: 'hop', himblanket: 'hop' }, label: 'POWER BACK ON' },
        { hold: 1.6, shot: 'two', face: { herblanket: 'laugh', himblanket: 'laugh' } },
        { say: 'narrator', text: 'Of course. Of course the power came back now.', shot: 'close:herblanket', cut: true, face: { herblanket: 'pouty' } },
        { say: 'her', text: 'Really? Right now?', shot: 'close:herblanket', cut: true, pose: { herblanket: 'eyes' }, face: { herblanket: 'laugh' } },
        { say: 'him', text: 'Hold on.', shot: 'close:himblanket', cut: true, face: { himblanket: 'smug' } },
        { hold: 1.2, shot: 'two', pose: { himblanket: 'reachR', herblanket: 'down' }, face: { herblanket: 'soft' }, label: 'HE TURNS IT BACK OFF' },
      ],
    },
    {
      id: 'back', set: 'livingroom', mood: 'lamp', props: { power: true, candles: 1, blanket: false },
      actors: { herblanket: her(-0.4, 0.28), himblanket: him(0.3, 0.3) },
      beats: [
        { hold: 1.2, shot: 'two', power: false, sfx: { name: 'click', volume: 0.8 }, pose: { himblanket: 'down' }, face: { herblanket: 'soft', himblanket: 'soft' } },
        { say: 'him', text: 'Where were we?', shot: 'close:himblanket', cut: true, face: { himblanket: 'smug' } },
        { say: 'her', text: 'Right about here.', shot: 'close:herblanket', cut: true, face: { herblanket: 'tender' } },
        { say: 'narrator', text: 'Best power cut of my life.', shot: 'two', face: { herblanket: 'smitten', himblanket: 'smitten' }, move: { herblanket: { x: -0.2, z: 0.3, dur: 1.6 }, himblanket: { x: 0.08, z: 0.32, dur: 1.6 } } },
        { hold: 2.4, shot: 'two', face: { herblanket: 'tender', himblanket: 'tender' } },
        { hold: 2.2, shot: 'two', black: true, endCard: { line: 'Follow for more stories', next: 'FOLLOW ♡' } },
      ],
    },
  ],
};
