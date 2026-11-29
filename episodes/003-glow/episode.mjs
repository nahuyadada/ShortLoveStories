// Story 003 · Glow. Your cheeks light up whenever you lie about how you feel about him.
// glow values: 0 off, ~1 a small lie, 2-3 a big one, 5+ lights up the whole place.

const UNI = '#EADBC0', TIE = '#C0504D';
const HANA = { body: 'tall', hair: 'long', hairColor: '#4A3426', clip: '#F7A1B0', outfit: UNI, tie: TIE, skirt: true };

export default {
  id: '003-glow',
  title: 'What if your cheeks glowed every time you lied about liking him?',
  screenTitle: 'What if your cheeks glowed every time you lied about liking him?',
  voices: {
    narrator: { kokoro: 'af_heart' },
    hana: { kokoro: 'af_heart' },
    ren: { kokoro: 'am_liam' },
    mei: { kokoro: 'bf_emma' },
  },
  cast: {
    hana: { name: 'Hana', kit: HANA },
    hanapatch: { name: 'Hana (cold patch)', as: 'hana', kit: { ...HANA, patch: '#FFFFFF' } },
    hanajacket: { name: "Hana (in Ren's jacket)", as: 'hana', kit: { ...HANA, jacket: '#3A4A6B' } },
    ren: { name: 'Ren', kit: { body: 'tall', hair: 'messy', hairColor: '#2C2230', outfit: '#3A4A6B', tie: TIE } },
    mei: { name: 'Mei', kit: { body: 'tall', hair: 'long', hairColor: '#6B4FA0', clip: '#FFD36B', glasses: true, outfit: UNI, tie: TIE, skirt: true } },
  },
  speakers: { narrator: 'Hana', hana: 'Hana', ren: 'Ren', mei: 'Mei' },
  colors: { hana: '#E0566F', ren: '#3A4A6B', mei: '#7A5BB5' },
  phone: { to: 'Ren', drafts: ['thank you SO much for the umbrella!! it was really sweet of yo', 'thanks for the umbrella :)', 'hi'], sent: 'ok' },
  music: {
    part1: [
      { file: 'Somewhere_Sunny.mp3', from: 'lamp', to: 'roof', volume: 0.24, fadeIn: 0.6, fadeOut: 1.4 },
      { file: 'Comfortable_Mystery_4.mp3', from: 'ask', to: 'ask', volume: 0.3, fadeIn: 0.8, fadeOut: 1.5, lead: 0.5 },
    ],
    part2: [
      { file: 'Wholesome.mp3', from: 'store', to: 'plan', volume: 0.24, fadeIn: 0.6, fadeOut: 1.4 },
      { file: 'Touching_Moments_Two_-_Higher.mp3', from: 'truth', to: 'truth', volume: 0.3, fadeIn: 1.0, fadeOut: 1.5, lead: 0.6 },
    ],
    part3: [
      { file: 'Dreamer.mp3', from: 'practice', to: 'store2', volume: 0.26, fadeIn: 0.6, fadeOut: 1.4 },
      { file: 'Gymnopedie_No_1.mp3', from: 'courage', to: 'courage', volume: 0.34, fadeIn: 1.0, fadeOut: 1.5, lead: 0.6, mediaStart: 3 },
    ],
    part4: [
      { file: 'Sincerely.mp3', from: 'fiveforty', to: 'fiveforty', volume: 0.28, fadeIn: 0.8, fadeOut: 1.4 },
      { file: 'Heartwarming.mp3', from: 'after', to: 'after', volume: 0.32, fadeIn: 0.8, fadeOut: 2.0, lead: 0.8 },
    ],
  },

  // ───────────────────────── PART 1 · Glow ─────────────────────────
  part1: [
    {
      id: 'lamp', set: 'train', mood: 'night',
      actors: { hana: { x: -0.5, z: 0.5, glow: 1.4 }, mei: { x: 0.7, z: 0.5 } },
      beats: [
        { say: 'narrator', text: 'Your face is a lamp. Again.', shot: 'close:hana', face: { hana: 'nervous', mei: 'smug' }, label: '6:12 PM', act: { hana: 'shake' } },
        { say: 'narrator', text: 'Every time you lie about how you feel about him, your cheeks light up. The bigger the lie, the brighter.', shot: 'two', glow: { hana: { v: 0, dur: 1.2, delay: 2.5 } }, face: { hana: 'deadpan' } },
        { say: 'mei', text: 'So. Do you like Ren?', shot: 'close:mei', cut: true, face: { mei: 'smug' } },
        { say: 'hana', text: 'No.', shot: 'close:hana', cut: true, face: { hana: 'deadpan' }, glow: { hana: { v: 2.4, dur: 0.5, delay: 0.5 } }, act: { hana: { kind: 'hop', delay: 0.5 } } },
        { hold: 0.9, shot: 'close:hana', face: { hana: 'nervous' } },
        { say: 'mei', text: 'Sixty watts.', shot: 'close:mei', cut: true, face: { mei: 'deadpan' }, label: '60 W', act: { mei: 'nod' } },
        { say: 'narrator', text: 'Mei rates your lies in watts. She has never been wrong.', shot: 'two', face: { hana: 'pouty', mei: 'smug' }, glow: { hana: { v: 0, dur: 1.0 } } },
      ],
    },
    {
      id: 'room', set: 'bedroom', mood: 'lamp',
      actors: { hana: { x: 0, z: 0.5 } },
      beats: [
        { say: 'narrator', text: 'It started three weeks ago. Ren lent you his umbrella and said, keep it.', shot: 'wide', face: { hana: 'smitten' }, label: '3 WEEKS AGO', pose: { hana: 'hold' }, item: { hana: 'umbrella' } },
        { say: 'narrator', text: 'You practiced saying thank you in the mirror. Forty times.', shot: 'close:hana', cut: true, face: { hana: 'determined' }, pose: { hana: 'down' }, item: { hana: null } },
        { say: 'hana', text: "Thanks for the umbrella. It's whatever.", shot: 'close:hana', face: { hana: 'deadpan' }, glow: { hana: { v: 1.3, delay: 1.2 } }, act: { hana: { kind: 'shake', delay: 1.2 } } },
        { say: 'narrator', text: 'Glow. Even the mirror knew.', shot: 'close:hana', face: { hana: 'nervous' }, pose: { hana: 'cover' } },
        { say: 'narrator', text: 'You typed him a long text. Deleted it. Typed it again. Then you sent: ok.', shot: 'close:hana', overlay: 'phone', face: { hana: 'nervous' }, pose: { hana: 'hold' }, glow: { hana: 0 }, item: { hana: 'phone' } },
        { say: 'narrator', text: 'Then you lay in the dark and replayed it until two in the morning.', shot: 'wide', face: { hana: 'crushed' }, pose: { hana: 'down' }, item: { hana: null } },
      ],
    },
    {
      id: 'roof', set: 'rooftop', mood: 'day',
      actors: { hana: { x: -0.5, z: 0.5 }, hanapatch: { x: -0.5, z: 0.5, hidden: true }, ren: { x: 0.6, z: 0.5 } },
      beats: [
        { say: 'narrator', text: 'Ren. He fixes every problem with snacks.', shot: 'close:ren', cut: true, face: { ren: 'happy', hana: 'neutral' }, pose: { ren: 'hold' }, item: { ren: 'bread' } },
        { say: 'ren', text: "Hana. You want half? It's the good melon bread.", shot: 'two', face: { ren: 'happy' }, act: { ren: { kind: 'lunge', dx: -0.25 } } },
        { say: 'hana', text: "I'm not hungry.", shot: 'close:hana', cut: true, face: { hana: 'lookaway' }, glow: { hana: { v: 1.0, delay: 0.4 } } },
        { say: 'ren', text: "You're red. You're actually glowing. Are you sick?", shot: 'close:ren', cut: true, face: { ren: 'shocked' }, pose: { ren: 'down' }, item: { ren: null }, act: { ren: 'hop' } },
        { say: 'ren', text: 'Hold still.', shot: 'two', face: { ren: 'determined', hana: 'stunned' }, pose: { ren: 'hold' }, item: { ren: 'patch' }, move: { ren: { x: 0.2, z: 0.5, dur: 0.5 } } },
        { say: 'narrator', text: 'He stuck a cold patch on your forehead. To Ren, every problem is a fever.', shot: 'close:hanapatch', cut: true, hide: ['hana'], show: ['hanapatch'], face: { hanapatch: 'stunned' }, counter: { label: "REN'S CARE KIT", text: '1 COLD PATCH' }, act: { hanapatch: 'hop' }, item: { ren: null }, pose: { ren: 'down' }, move: { ren: { x: 0.6, z: 0.5, dur: 0.6 } } },
        { say: 'narrator', text: "It wasn't a fever. It was him.", shot: 'close:hanapatch', face: { hanapatch: 'smitten' } },
      ],
    },
    {
      id: 'ask', set: 'rooftop', mood: 'sunset',
      counter: { label: "REN'S CARE KIT", text: '1 COLD PATCH' },
      actors: { hanapatch: { x: -2.8, z: 0.7 }, ren: { x: 0.6, z: 0.5 } },
      beats: [
        { say: 'narrator', text: 'After school, he was waiting for you on the roof.', shot: 'wide', move: { hanapatch: { x: -0.5, z: 0.5, dur: 2.2 } }, face: { hanapatch: 'neutral', ren: 'nervous' }, label: 'AFTER SCHOOL' },
        { say: 'ren', text: 'Can I ask you something weird?', shot: 'close:ren', cut: true },
        { say: 'ren', text: 'Do you like anyone?', shot: 'close:ren', face: { ren: 'hopeful' } },
        { hold: 0.8, shot: 'close:hanapatch', cut: true, face: { hanapatch: 'stunned' } },
        { say: 'hana', text: 'No.', shot: 'close:hanapatch', face: { hanapatch: 'nervous' }, glow: { hanapatch: { v: 6, dur: 0.9, delay: 0.3 } }, act: { hanapatch: { kind: 'shake', delay: 0.4 } } },
        { hold: 1.3, shot: 'wide', cut: true, face: { ren: 'shocked' }, act: { ren: { kind: 'lunge', dx: 0.35 } } },
        { say: 'ren', text: 'Hana… your face.', shot: 'close:ren', cut: true, face: { ren: 'stunned' } },
        { hold: 2.6, shot: 'two', endCard: { line: 'Did he figure it out?', next: 'PART 2 →' } },
      ],
    },
  ],

  // ───────────────────────── PART 2 · Fever ─────────────────────────
  part2: [
    {
      id: 'store', set: 'konbini', mood: 'lamp',
      counter: { label: "REN'S CARE KIT", text: '1 COLD PATCH' },
      actors: { hana: { x: -0.5, z: 0.5 }, hanajacket: { x: -0.5, z: 0.5, hidden: true }, ren: { x: 0.6, z: 0.5 } },
      beats: [
        { say: 'ren', text: 'Your face lit up the whole roof. That is a fever.', shot: 'close:ren', face: { ren: 'determined', hana: 'nervous' }, label: 'THAT NIGHT' },
        { say: 'narrator', text: "He didn't figure it out. He took you to the convenience store.", shot: 'wide', face: { hana: 'deadpan' } },
        { say: 'narrator', text: 'Medicine. Throat drops. A cold patch. Another cold patch.', shot: 'close:ren', cut: true, pose: { ren: 'hold' }, counter: { text: '3 COLD PATCHES', delay: 2.6 }, item: { ren: 'patch' } },
        { say: 'ren', text: "Hold this. It's hot.", shot: 'two', face: { ren: 'happy', hana: 'stunned' }, pose: { hana: 'hold', ren: 'down' }, item: { hana: 'can', ren: null }, act: { ren: { kind: 'lunge', dx: -0.25 } } },
        { say: 'narrator', text: "A can of corn soup. He wrapped your hands around it so you wouldn't drop it.", shot: 'close:hana', cut: true, face: { hana: 'smitten' }, counter: { text: 'CORN SOUP', delay: 0.6 } },
        { say: 'narrator', text: 'You did not breathe for six seconds.', shot: 'close:hana', face: { hana: 'stunned' } },
        { say: 'ren', text: 'Better?', shot: 'close:ren', cut: true, face: { ren: 'hopeful' } },
        { say: 'hana', text: "I'm fine.", shot: 'close:hana', cut: true, face: { hana: 'happy' }, glow: { hana: { v: 1.6, delay: 0.3 } } },
        { say: 'ren', text: "You're glowing again. That's it. You're wearing my jacket.", shot: 'close:ren', cut: true, face: { ren: 'determined' }, counter: { text: 'HIS JACKET', delay: 1.8 } },
        { say: 'narrator', text: "You can't even say I'm fine. Fine is a lie.", shot: 'two', cut: true, face: { hanajacket: 'crushed' }, pose: { hanajacket: 'hold' }, hide: ['hana'], show: ['hanajacket'], item: { hanajacket: 'can' } },
      ],
    },
    {
      id: 'plan', set: 'train', mood: 'lamp',
      actors: { hanajacket: { x: -0.5, z: 0.5 }, mei: { x: 0.7, z: 0.5 } },
      beats: [
        { say: 'mei', text: 'A hundred watts. In a convenience store.', shot: 'close:mei', face: { mei: 'deadpan', hanajacket: 'pouty' }, label: '100 W' },
        { say: 'narrator', text: 'Mei had a plan. Mei always has a plan.', shot: 'two' },
        { say: 'mei', text: 'It only glows when you lie. So stop lying. Tell him.', shot: 'close:mei', cut: true, face: { mei: 'determined' } },
        { say: 'hana', text: "I can't just tell him.", shot: 'close:hanajacket', cut: true, face: { hanajacket: 'sad' } },
        { say: 'narrator', text: 'No glow. That one was true.', shot: 'close:hanajacket' },
        { say: 'mei', text: 'Then start small. Tell him one true thing.', shot: 'close:mei', cut: true, face: { mei: 'happy' } },
        { say: 'narrator', text: 'One true thing. You practiced it in the mirror all night.', shot: 'close:hanajacket', cut: true, face: { hanajacket: 'determined' } },
      ],
    },
    {
      id: 'truth', set: 'rooftop', mood: 'day',
      counter: { label: "REN'S CARE KIT", text: 'HIS JACKET' },
      actors: { hanajacket: { x: -0.5, z: 0.5 }, ren: { x: 0.6, z: 0.5 } },
      beats: [
        { say: 'narrator', text: 'The next day. One true thing.', shot: 'wide', face: { hanajacket: 'determined', ren: 'happy' }, label: 'NEXT DAY' },
        { say: 'hana', text: 'Ren. Your jacket smells like laundry and melon bread.', shot: 'close:hanajacket', cut: true, face: { hanajacket: 'nervous' } },
        { say: 'ren', text: 'Is that… good?', shot: 'close:ren', cut: true, face: { ren: 'stunned' } },
        { say: 'hana', text: "It's good.", shot: 'close:hanajacket', cut: true, face: { hanajacket: 'happy' } },
        { say: 'narrator', text: 'No glow. You almost cried. The truth was so much easier.', shot: 'two', face: { hanajacket: 'tearyhappy', ren: 'happy' } },
        { say: 'ren', text: 'Okay. My turn. I like someone.', shot: 'close:ren', cut: true, face: { ren: 'nervous' }, act: { ren: 'shake' } },
        { hold: 0.8, shot: 'close:hanajacket', cut: true, face: { hanajacket: 'stunned' } },
        { say: 'ren', text: 'Can you help me confess to her?', shot: 'close:ren', cut: true, face: { ren: 'hopeful' } },
        { say: 'hana', text: 'Sure! Happy to help!', shot: 'close:hanajacket', cut: true, face: { hanajacket: 'grin' }, glow: { hanajacket: { v: 6, dur: 0.8, delay: 0.5 } }, act: { hanajacket: { kind: 'hop', delay: 0.5 } } },
        { hold: 1.3, shot: 'wide', cut: true, face: { ren: 'shocked' } },
        { hold: 2.6, shot: 'close:hanajacket', face: { hanajacket: 'crushed' }, endCard: { line: 'Who does he like?', next: 'PART 3 →' } },
      ],
    },
  ],

  // ───────────────────────── PART 3 · Practice ─────────────────────────
  part3: [
    {
      id: 'practice', set: 'rooftop', mood: 'sunset',
      counter: { label: "REN'S CARE KIT", text: 'SOUP · DAY 12' },
      actors: { hana: { x: -0.5, z: 0.5 }, ren: { x: 0.6, z: 0.5 } },
      beats: [
        { say: 'narrator', text: "Rule one of helping your crush confess to someone else. Don't.", shot: 'close:hana', face: { hana: 'deadpan', ren: 'nervous' }, label: 'PRACTICE' },
        { say: 'narrator', text: 'You said yes anyway. So now you meet him on the roof every day after school.', shot: 'wide' },
        { say: 'ren', text: "Okay. Pretend you're her.", shot: 'close:ren', cut: true, face: { hana: 'humnervous' } },
        { say: 'ren', text: 'I like how you hum when you get nervous.', shot: 'close:ren', face: { ren: 'hopeful' } },
        { say: 'narrator', text: 'You stopped humming.', shot: 'close:hana', cut: true, face: { hana: 'stunned' } },
        { say: 'ren', text: 'I like that you hate the cold train seats. So you always stand.', shot: 'close:ren', cut: true, face: { ren: 'happy' } },
        { say: 'narrator', text: 'Lots of girls hate the cold seats. Probably.', shot: 'close:hana', cut: true, face: { hana: 'deadpan' } },
        { say: 'ren', text: 'How was that?', shot: 'close:ren', cut: true, face: { ren: 'hopeful' } },
        { say: 'hana', text: "She'll love it.", shot: 'close:hana', cut: true, face: { hana: 'happy' }, glow: { hana: { v: 1.8, delay: 0.3 } } },
        { say: 'narrator', text: "You put your hands over your cheeks so he couldn't see. Mei would say ninety watts. Through the fingers.", shot: 'close:hana', face: { hana: 'nervous' }, pose: { hana: 'cover' }, label: '90 W' },
        { say: 'narrator', text: "He didn't notice. He was busy humming.", shot: 'close:ren', cut: true, face: { ren: 'humming', ren: 'happy' } },
      ],
    },
    {
      id: 'store2', set: 'konbini', mood: 'lamp',
      actors: { hana: { x: -0.5, z: 0.5 }, mei: { x: 0.7, z: 0.5 } },
      beats: [
        { say: 'mei', text: 'He hums too, you know. When he gets nervous.', shot: 'close:mei', face: { mei: 'smug', hana: 'neutral' } },
        { say: 'hana', text: 'How do you know that?', shot: 'close:hana', cut: true, face: { hana: 'suspicious' } },
        { say: 'mei', text: "Everyone knows that. You're the only one who never looks.", shot: 'close:mei', cut: true, face: { mei: 'deadpan' } },
        { say: 'narrator', text: "You didn't get it yet. You were too busy covering your face.", shot: 'two', face: { hana: 'pouty' } },
        { say: 'hana', text: 'I look.', shot: 'close:hana', cut: true, face: { hana: 'pouty' } },
        { say: 'mei', text: 'You look at the floor.', shot: 'close:mei', cut: true, face: { mei: 'smug' } },
      ],
    },
    {
      id: 'courage', set: 'train', mood: 'sunset',
      actors: { hana: { x: -0.5, z: 0.5 }, ren: { x: 0.6, z: 0.5 } },
      beats: [
        { say: 'ren', text: "Tomorrow. The five forty-two train. I'm telling her.", shot: 'close:ren', face: { ren: 'determined', hana: 'neutral' }, label: '5:42' },
        { say: 'narrator', text: 'The five forty-two. Your train.', shot: 'close:hana', cut: true, face: { hana: 'stunned' } },
        { say: 'ren', text: 'Will you come with me? For courage.', shot: 'close:ren', cut: true, face: { ren: 'hopeful' } },
        { say: 'hana', text: "Of course. I'd love to.", shot: 'close:hana', cut: true, face: { hana: 'happy' }, glow: { hana: { v: 2.2, delay: 0.4 } } },
        { say: 'narrator', text: "You looked at the floor so he wouldn't see your face.", shot: 'close:hana', face: { hana: 'sad' }, pose: { hana: 'cover' } },
        { say: 'ren', text: "And Hana? Don't worry. It's not you.", shot: 'two', face: { ren: 'lookaway' }, glow: { hana: { v: 0, dur: 1.0 }, ren: { v: 1.6, delay: 1.4 } } },
        { hold: 1.4, shot: 'close:ren', cut: true },
        { say: 'narrator', text: 'You were looking at the floor. You never saw his face.', shot: 'close:ren' },
        { say: 'narrator', text: 'And he never saw yours.', shot: 'close:hana', cut: true, face: { hana: 'sad' } },
        { hold: 2.6, shot: 'two', endCard: { line: 'Wait… he GLOWS too?', next: 'PART 4 →' } },
      ],
    },
  ],

  // ───────────────────────── PART 4 · Truth ─────────────────────────
  part4: [
    {
      id: 'fiveforty', set: 'train', mood: 'sunset',
      counter: { label: "REN'S CARE KIT", text: 'SOUP · DAY 21' },
      actors: { hana: { x: -0.5, z: 0.5 }, ren: { x: 0.6, z: 0.5 } },
      beats: [
        { say: 'narrator', text: 'Five forty-two. The train was full. Ren was shaking.', shot: 'wide', face: { hana: 'nervous', ren: 'nervous' }, label: '5:42 PM', act: { ren: 'shake' } },
        { say: 'ren', text: "Okay. She's here.", shot: 'close:ren', cut: true },
        { say: 'narrator', text: 'You looked for her. Every girl in the carriage. Then you looked back at him.', shot: 'close:hana', cut: true, face: { hana: 'suspicious' } },
        { say: 'narrator', text: 'He was already looking at you.', shot: 'close:ren', cut: true, face: { ren: 'hopeful' } },
        { say: 'ren', text: "Hana. I like how you hum when you're nervous. You're humming right now.", shot: 'close:ren', face: { hana: 'humnervous' } },
        { say: 'narrator', text: 'You were.', shot: 'close:hana', cut: true, face: { hana: 'stunned' } },
        { say: 'ren', text: 'I like you.', shot: 'close:ren', cut: true, face: { ren: 'happy' } },
        { hold: 0.8, shot: 'close:hana', cut: true },
        { say: 'hana', text: "I don't like you either!", shot: 'close:hana', face: { hana: 'nervous' }, glow: { hana: { v: 7, dur: 0.6, delay: 0.4 } }, act: { hana: { kind: 'hop', delay: 0.4 } } },
        { hold: 1.2, shot: 'wide', cut: true, face: { ren: 'shocked' }, act: { ren: { kind: 'lunge', dx: 0.35 } } },
        { say: 'narrator', text: 'The whole train lit up. A man dropped his newspaper.', shot: 'wide' },
        { say: 'ren', text: 'So… the fever?', shot: 'close:ren', cut: true, face: { ren: 'stunned' }, glow: { hana: { v: 0, dur: 1.4 } } },
        { say: 'hana', text: 'There was never a fever.', shot: 'close:hana', cut: true, face: { hana: 'tearyhappy' } },
        { say: 'ren', text: "I've been bringing you soup for three weeks.", shot: 'close:ren', cut: true, face: { ren: 'deadpan' }, pose: { ren: 'hold' }, item: { ren: 'can' } },
        { say: 'hana', text: 'I know. I drank all of it.', shot: 'close:hana', cut: true, face: { hana: 'happy' }, pose: { ren: 'down' }, item: { ren: null } },
        { say: 'ren', text: "Remember when I said it's not you?", shot: 'close:ren', cut: true, face: { ren: 'nervous' } },
        { say: 'ren', text: "It's not you.", shot: 'close:ren', glow: { ren: { v: 2.6, delay: 0.3 } } },
        { say: 'narrator', text: "His whole face lit up. He'd been glowing for weeks. You never saw it. You were always covering yours.", shot: 'two', face: { hana: 'stunned', ren: 'smitten' } },
        { say: 'narrator', text: "This time, you didn't cover your face.", shot: 'two', face: { hana: 'smitten' }, glow: { ren: { v: 0, dur: 1.4 } } },
        { say: 'hana', text: 'Since when?', shot: 'close:hana', cut: true, face: { hana: 'hopeful' } },
        { say: 'ren', text: "Since the umbrella. I didn't have a spare one. I walked home in the rain.", shot: 'close:ren', cut: true, face: { ren: 'happy' }, pose: { ren: 'hold' }, item: { ren: 'umbrella' } },
        { say: 'hana', text: 'You said keep it.', shot: 'close:hana', cut: true, face: { hana: 'tearyhappy' }, pose: { ren: 'down' }, item: { ren: null } },
        { say: 'ren', text: 'I wanted an excuse to talk to you again.', shot: 'close:ren', cut: true, face: { ren: 'smitten' } },
      ],
    },
    {
      id: 'after', set: 'train', mood: 'lamp',
      counter: { label: "REN'S CARE KIT", text: 'CLOSED' },
      actors: { hana: { x: -0.3, z: 0.5 }, ren: { x: 0.6, z: 0.5 }, mei: { x: -1.5, z: 0.6 } },
      beats: [
        { say: 'narrator', text: 'The next day, Mei asked one question.', shot: 'wide', face: { hana: 'happy', ren: 'happy', mei: 'smug' }, label: 'NEXT DAY' },
        { say: 'mei', text: 'So. Do you two like each other?', shot: 'close:mei', cut: true },
        { say: 'hana', text: 'No.', shot: 'two:hana,ren', cut: true, face: { hana: 'deadpan', ren: 'deadpan' }, glow: { hana: { v: 3, delay: 0.3 } } },
        { say: 'ren', text: 'No.', shot: 'two:hana,ren', glow: { ren: { v: 3, delay: 0.3 } } },
        { hold: 1.0, shot: 'wide', cut: true, face: { hana: 'grin', ren: 'grin' } },
        { say: 'mei', text: 'Two hundred watts. Turn it down, you two.', shot: 'close:mei', cut: true, face: { mei: 'deadpan' }, label: '200 W' },
        { say: 'narrator', text: "Ren still brings you soup. You're not sick. He just likes watching you drink it.", shot: 'two:hana,ren', cut: true, face: { hana: 'happy', ren: 'happy' }, glow: { hana: { v: 0, dur: 1.2 }, ren: { v: 0, dur: 1.2 } }, counter: { text: 'SOUP · FOREVER', delay: 1.5 }, pose: { ren: 'hold' }, item: { ren: 'can' }, act: { ren: { kind: 'lunge', dx: -0.25 } } },
        { hold: 3.0, shot: 'two:hana,ren', face: { hana: 'smitten', ren: 'smitten' }, endCard: { line: 'Follow for more "What if" stories', next: 'FOLLOW ♡' } },
      ],
    },
  ],
};
