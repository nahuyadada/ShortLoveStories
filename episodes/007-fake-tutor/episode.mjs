// Story 007 · The Fake Tutor. Original story in the owner's new long format (Nov 30 reference videos):
// narration-led, dense deadpan "you" lines, "Day N. Title." chapters, a rules list that changes, a days counter,
// character lines in speech bubbles, narrator in subtitles, parts of 4-5 minutes. No magic (owner's pick).
// Running gags: 3,000 yen an hour (you price everything in tutoring hours), "Explain it like I'm five",
// Saito the butler knows everything and says nothing (his one line is the last joke), the rules on the whiteboard,
// your test score (31), "It's easy" (the rule nobody may say).

const N = 'narrator';
const n = (text, o = {}) => ({ say: N, text, ...o });
const say = (who, text, o = {}) => ({ say: who, text, ...o });
const day = (label, text, o = {}) => ({ say: N, text, title: label, ...o });

const HINA = { body: 'tall', hair: 'long', hairColor: '#F29BB8', pretty: true, eyeColor: '#F4F4F8', bow: '#FFFFFF', outfit: '#FFFFFF', tie: '#7FB2E5', skirt: true };
const SORA = { body: 'tall', hair: 'messy', hairColor: '#2C2230', outfit: '#3E4A5E', tie: '#F2C14E' };
const MOM = { body: 'tall', hair: 'long', hairColor: '#4A2E2A', clip: '#F4E9D2', outfit: '#7A2E3A', skirt: true };
const SAITO = { body: 'tall', hair: 'buzz', hairColor: '#B8B8C0', outfit: '#1E1F24', tie: '#FFFFFF' };
const AOKI = { body: 'tall', hair: 'messy', hairColor: '#2E4A8C', glasses: true, outfit: '#2F5D50', tie: '#FFFFFF' };

export default {
  id: '007-fake-tutor',
  title: 'What if you got hired to tutor your rich crush… and you are failing too?',
  screenTitle: 'What if you had to secretly tutor your rich crush… but you fail math too?',
  hooks: { story: 'There are two tutors at her door. One is a genius. The other one is you.' },
  captions: 'both',               // narrator in subtitles, characters in speech bubbles (owner)
  gaps: { pre: 0.02, post: 0.1, narrator: 0.12 },   // the reference pace: no air between lines
  partLength: [180, 320],         // new long format: parts of about 3-5 minutes (owner's refs run 4-5)
  nextCard: false,
  post: {
    hooks: { 1: 'I got hired to tutor the richest girl in school… I got 31 on my last math test 📚💗', 2: 'Her mom found out I failed math. Now I have 17 days to prove it worked 📚💗' },
    tags: ['#whatif', '#crush', '#lovestory', '#romance', '#richgirl', '#slowburn'],
  },
  voices: {
    narrator: { kokoro: 'am_liam' },
    sora: { kokoro: 'am_liam' },
    hina: { kokoro: 'af_nova' },
    mom: { kokoro: 'bf_emma' },
    saito: { kokoro: 'am_adam' },
    aoki: { kokoro: 'am_fenrir' },
  },
  cast: {
    sora: { name: 'Sora', kit: SORA },
    hina: { name: 'Hina', kit: HINA },
    mom: { name: 'Mrs. Takamori', kit: MOM },
    saito: { name: 'Saito', kit: SAITO },
    aoki: { name: 'Sora Aoki', kit: AOKI },
  },
  speakers: { narrator: 'Sora', sora: 'Sora', hina: 'Hina', mom: 'Mrs. Takamori', saito: 'Saito', aoki: 'Aoki' },
  colors: { sora: '#3E4A5E', hina: '#E0669A', mom: '#7A2E3A', saito: '#1E1F24', aoki: '#2F5D50' },
  pages: {
    slip: { title: 'school trip · Okinawa', lines: ['Aoyama Mei, grade 4', 'Fee: 30,000 yen', 'Due: in 30 days', 'Sign here: ____________'], color: '#3A3F8C' },
    rules: { title: 'RULES (do not erase) · Hina', lines: ['1. Nobody finds out.', '2. You do not teach me. We learn together.', '3. Nobody says "it\'s easy".'], color: '#C0507A' },
    mock: { title: 'mock exam results', lines: ['Takamori Hina ......... 58  (last: 22)', 'Aoyama Sora ........... 54  (last: 31)', '', 'Both of you: see me. — Mr. Kondo'], color: '#B8432F' },
    finals: { title: 'FINAL EXAM · MATH', lines: ['Takamori Hina ......... 81', 'Aoyama Sora ........... 77', '', '(Aoyama: please stop crying in the hallway)'], color: '#B8432F' },
    rules2: { title: 'RULES (do not erase) · Hina', lines: ['1. Nobody finds out.  ← everybody knows', '2. We learn together.', '3. Nobody says "it\'s easy".', '4. No dating the tutor.'], color: '#C0507A' },
  },
  music: {
    story: [
      { file: 'Comfortable_Mystery_4.mp3', from: 'door1', to: 'door1', volume: 0.24, fadeIn: 0.3, fadeOut: 1.0 },
      { file: 'Wallpaper.mp3', from: 'agency', to: 'mock', volume: 0.2, fadeIn: 1.0, fadeOut: 1.4 },
      { file: 'Comfortable_Mystery_4.mp3', from: 'door2', to: 'door2', volume: 0.26, fadeIn: 0.6, fadeOut: 1.2 },
      { file: 'Bittersweet.mp3', from: 'fired', to: 'konbini2', volume: 0.24, fadeIn: 1.0, fadeOut: 1.4 },
      { file: 'Heartwarming.mp3', from: 'finals', to: 'end', volume: 0.28, fadeIn: 1.0, fadeOut: 2.0 },
    ],
  },

  story: [
    // ── COLD OPEN · Day 13: two tutors at her door
    {
      id: 'door1', set: 'study', mood: 'sunset', counter: { label: 'DAYS UNTIL FINALS', text: '17' },
      actors: { aoki: { x: 1.4, z: 0.4 }, sora: { x: -0.2, z: 0.5 }, hina: { x: -1.3, z: 0.6 }, mom: { x: 3.6, z: -0.6 } },
      beats: [
        n('There are two tutors at her door. One is a genius. The other one is you.', { shot: 'two:sora,aoki', face: { sora: 'nervous', aoki: 'neutral', hina: 'stunned' }, label: 'DAY 13' }),
        n('The genius has glasses, a briefcase, and the highest math score in the country.', { shot: 'close:aoki', cut: true, pose: { aoki: 'hold' }, item: { aoki: 'diary' }, pop: { text: '#1 IN JAPAN', x: 640, y: 70 } }),
        n('You have a backpack, a broken umbrella, and a thirty one.', { shot: 'close:sora', cut: true, pose: { sora: 'hold' }, item: { sora: 'test' }, face: { sora: 'deadpan' }, pop: { text: '31 / 100', x: 700, y: 70, color: '#FF8A8A' } }),
        say('aoki', 'Good evening. I am Sora Aoki, from Bright Minds. I think there was a mix up.', { shot: 'two:sora,aoki', cut: true, face: { aoki: 'smug' } }),
        n('Behind you, high heels. Click. Click. Click.', { shot: 'wide', cut: true, move: { mom: { x: 2.4, z: 0.2, dur: 1.6 } }, face: { mom: 'cold' }, sfx: { name: 'steps', volume: 0.7 } }),
        n('Her mother looks at the genius. Then at you. Then at your umbrella.', { shot: 'close:mom', cut: true, face: { mom: 'suspicious' } }),
        n('Hina has stopped breathing. You can tell, because so have you.', { shot: 'two:sora,hina', cut: true, face: { hina: 'nervous', sora: 'nervous' }, punch: true }),
        n('Thirteen days ago, you did not even know her name.', { shot: 'ecu:sora', cut: true, face: { sora: 'stunned' } }),
      ],
    },
    // ── Day 1 · The Wrong Sora
    {
      id: 'agency', set: 'konbini', mood: 'day', counter: { label: 'DAYS UNTIL FINALS', text: '30' },
      actors: { sora: { x: -0.4, z: 0.5 } },
      beats: [
        day('DAY 1 · THE WRONG SORA', 'Day one. The wrong Sora.', { shot: 'wide', face: { sora: 'neutral' } }),
        n('On your fridge there is a piece of paper. Your little sister\'s school trip. Okinawa.', { shot: 'close:sora', cut: true, overlay: 'slip', face: { sora: 'sad' } }),
        n('Thirty thousand yen. Due in thirty days. Mom works nights. The paper just sits there.', { shot: 'close:sora', overlay: 'slip' }),
        n('So you go to Bright Minds, the tutoring agency, to apply for their worst job. Handing out flyers.', { shot: 'wide', cut: true, move: { sora: { x: 0.6, z: 0.4, dur: 1.4 } }, face: { sora: 'determined' }, sfx: { name: 'steps', volume: 0.5 } }),
        n('The lady at the desk does not look up. She asks for your name.', { shot: 'close:sora', cut: true }),
        n('Sora A, you say. She hears Sora Aoki. The number one student in the country.', { shot: 'ecu:sora', cut: true, face: { sora: 'nervous' }, pop: { text: 'SORA A…', x: 660, y: 70 } }),
        n('She hands you an address, a schedule, and a pay rate. Three thousand yen an hour.', { shot: 'close:sora', cut: true, pose: { sora: 'hold' }, item: { sora: 'note' }, face: { sora: 'sparkly' }, label: '¥3,000 / HOUR', sfx: { name: 'rustle', volume: 0.6 } }),
        n('Ten hours is the trip. You do the math. It is the only math you have ever done fast.', { shot: 'close:sora', cut: true, face: { sora: 'determined' } }),
        n('You will just go once. Explain the mix up. Probably.', { shot: 'wide', cut: true, item: { sora: null }, face: { sora: 'deadpan' } }),
      ],
    },
    {
      id: 'mansion', set: 'study', mood: 'day', counter: { label: 'DAYS UNTIL FINALS', text: '30' },
      actors: { saito: { x: -2.6, z: 0.4 }, sora: { x: -1.6, z: 0.6 }, hina: { x: 0.9, z: 0.5 } },
      beats: [
        n('The house has a gate. The gate has a man. The man is Saito, the butler.', { shot: 'two:saito,sora', cut: true, face: { saito: 'neutral', sora: 'nervous' }, act: { saito: 'nod' } }),
        n('Saito bows. He does not speak. You will learn that Saito never speaks.', { shot: 'close:saito', cut: true, face: { saito: 'deadpan' }, label: 'SAITO · BUTLER' }),
        n('The study has a chandelier. You have never been in a room with a chandelier.', { shot: 'window', cut: true }),
        n('At the desk sits Hina Takamori. Pink hair. White uniform. The best school in the city.', { shot: 'close:hina', cut: true, face: { hina: 'cold' } }),
        n('She does not look up from her phone.', { shot: 'close:hina', face: { hina: 'lookaway' }, pose: { hina: 'hold' }, item: { hina: 'phone' } }),
        say('hina', 'You are the genius? You look like you lost a fight with an umbrella.', { shot: 'two:sora,hina', cut: true, face: { hina: 'smug', sora: 'deadpan' } }),
        n('You did. It was raining. The umbrella won.', { shot: 'close:sora', cut: true }),
        n('She slides a paper across the desk. Question one. Solve this.', { shot: 'desk', cut: true, pose: { hina: 'reach' }, item: { hina: null }, sfx: { name: 'rustle', volume: 0.6 } }),
        n('You look at question one. Question one looks back.', { shot: 'ecu:sora', cut: true, face: { sora: 'stunned' }, dutch: -6 }),
        n('Then your bag tips over. Your last math test slides out onto her very expensive rug.', { shot: 'close:sora', cut: true, act: { sora: 'hop' }, pose: { sora: 'down' }, face: { sora: 'shocked' }, sfx: { name: 'thud', volume: 0.6 }, shake: true }),
        n('Big red circle. Thirty one.', { shot: 'close:sora', pose: { sora: 'hold' }, item: { sora: 'test' }, pop: { text: '31', x: 760, y: 60, color: '#FF6B6B', size: 70 } }),
        n('Hina looks at the thirty one. Then at you. For a long time.', { shot: 'close:hina', cut: true, face: { hina: 'suspicious' } }),
        n('You stand up. You say sorry. You say there was a mix up. You head for the door.', { shot: 'wide', cut: true, move: { sora: { x: -2.2, z: 0.6, dur: 1.4 } }, item: { sora: null }, face: { sora: 'sad' }, sfx: { name: 'steps', volume: 0.5 } }),
        say('hina', 'Wait. Sit down.', { shot: 'close:hina', cut: true, face: { hina: 'determined' }, act: { hina: 'hop' } }),
      ],
    },
    // ── Day 2 · The Rules
    {
      id: 'deal', set: 'study', mood: 'day', counter: { label: 'DAYS UNTIL FINALS', text: '29' },
      actors: { sora: { x: -0.6, z: 0.5 }, hina: { x: 0.6, z: 0.5 } },
      beats: [
        n('Here is her problem. In thirty days, there are final exams.', { shot: 'two', cut: true, face: { hina: 'sad', sora: 'neutral' } }),
        n('If she fails math again, her mother sends her to a boarding school. In Switzerland. With goats.', { shot: 'close:hina', cut: true, face: { hina: 'crushed' }, pop: { text: 'SWITZERLAND 🐐', x: 600, y: 70 } }),
        n('She has had four tutors. All geniuses. All said the same thing.', { shot: 'close:hina', cut: true, face: { hina: 'pouty' } }),
        say('hina', 'It is easy. Every single one. It is easy, Miss Takamori.', { shot: 'close:hina', face: { hina: 'cold' } }),
        n('It was not easy. She scared all four away. One of them cried in the garden.', { shot: 'close:sora', cut: true, face: { sora: 'deadpan' } }),
        say('hina', 'You are bad at this too. That is perfect. Nobody will tell me it is easy.', { shot: 'two', cut: true, face: { hina: 'grin' } }),
        n('She offers you a deal. You come every day after school. Her mother pays you.', { shot: 'close:sora', cut: true, face: { sora: 'nervous' } }),
        n('And the two of you learn the math. Together. From zero.', { shot: 'two', face: { sora: 'hopeful' } }),
        day('DAY 2 · THE RULES', 'Day two. The rules. She writes them on the whiteboard in pink marker.', { shot: 'board', cut: true, sfx: { name: 'rustle', volume: 0.5 } }),
        n('One. Nobody finds out. Two. You do not teach me. We learn together.', { shot: 'board', overlay: 'rules' }),
        n('Three. Nobody says it is easy. Ever.', { shot: 'board', overlay: 'rules' }),
        n('You nod. You do not tell her the money is for a school trip. That is not her problem.', { shot: 'close:sora', cut: true, face: { sora: 'determined' }, act: { sora: 'nod' } }),
        n('Outside the door, Saito is holding a tray of tea. He has been there the whole time.', { shot: 'wide', cut: true, label: 'SAITO KNOWS' }),
      ],
    },
    // ── Day 3 · Explain it like I'm five
    {
      id: 'cake', set: 'study', mood: 'sunset', counter: { label: 'DAYS UNTIL FINALS', text: '28' },
      actors: { sora: { x: -0.6, z: 0.5 }, hina: { x: 0.6, z: 0.5 }, saito: { x: 3.4, z: -0.4 } },
      beats: [
        day('DAY 3 · LIKE I\'M FIVE', 'Day three. Fractions.', { shot: 'two', face: { sora: 'nervous', hina: 'nervous' } }),
        n('You both read the textbook. You both understand nothing. At the same speed.', { shot: 'desk', cut: true, face: { sora: 'stunned', hina: 'stunned' } }),
        say('hina', 'Explain it like I am five.', { shot: 'close:hina', cut: true, face: { hina: 'pouty' } }),
        n('You cannot explain it like she is five. You barely understand it like you are sixteen.', { shot: 'close:sora', cut: true, face: { sora: 'deadpan' } }),
        n('Then Saito walks in with cake. He sets it down. He bows. He leaves.', { shot: 'wide', cut: true, move: { saito: { x: 1.8, z: 0.3, dur: 1.2 } }, sfx: { name: 'steps', volume: 0.5 } }),
        n('One whole cake. You look at it. You look at the fractions. You pick up the knife.', { shot: 'close:sora', cut: true, pose: { sora: 'hold' }, item: { sora: 'cake' }, face: { sora: 'sparkly' }, move: { saito: { x: 3.6, z: -0.5, dur: 1.2 } } }),
        n('Eight slices. She eats three. What is left?', { shot: 'two', cut: true, pose: { hina: 'hold' }, item: { hina: 'cake' }, face: { hina: 'happy' } }),
        say('hina', 'Five eighths. Oh. Oh! It is just cake!', { shot: 'close:hina', cut: true, face: { hina: 'excited' }, act: { hina: 'hop' }, pop: { text: '5/8 !', x: 700, y: 60 } }),
        n('She laughs. A real one. With crumbs. You did not know rich people got crumbs.', { shot: 'close:hina', face: { hina: 'laugh' } }),
        n('By seven, you have explained fractions, decimals, and percent. Using one cake.', { shot: 'wide', cut: true, item: { sora: null, hina: null }, face: { sora: 'proud', hina: 'proud' } }),
        n('Ten minutes later, there is a second cake on the desk. Nobody saw Saito come in.', { shot: 'desk', cut: true, label: 'SAITO KNOWS' }),
      ],
    },
    // ── Day 6 · Your tiny room
    {
      id: 'room', set: 'bedroom', mood: 'night', counter: { label: 'DAYS UNTIL FINALS', text: '25' },
      actors: { sora: { x: -0.6, z: 0.5 }, hina: { x: 0.7, z: 0.5 } },
      beats: [
        day('DAY 6 · YOUR ROOM', 'Day six. Her mother has guests, so the study is closed.', { shot: 'wide', face: { sora: 'nervous', hina: 'neutral' } }),
        n('So Hina Takamori, heir to a hotel company, is sitting on your floor. Eating instant noodles.', { shot: 'close:hina', cut: true, pose: { hina: 'hold' }, item: { hina: 'can' }, face: { hina: 'sparkly' } }),
        say('hina', 'Why are these so good? Our chef went to Paris.', { shot: 'close:hina', face: { hina: 'excited' } }),
        n('Three minutes. Boiling water. That is the whole secret. You do not tell her.', { shot: 'close:sora', cut: true, face: { sora: 'smug' } }),
        n('Then she sees the paper on your fridge. The school trip. Thirty thousand yen.', { shot: 'close:hina', cut: true, overlay: 'slip', face: { hina: 'stunned' }, item: { hina: null } }),
        n('She looks at it. Then at you. She does the math faster than she ever has.', { shot: 'ecu:hina', cut: true }),
        say('hina', 'So that is ten hours of me.', { shot: 'close:hina', face: { hina: 'soft' } }),
        n('You say it is not like that. She says, okay. She does not say anything else.', { shot: 'two', cut: true, face: { sora: 'nervous', hina: 'tender' } }),
        n('But when she leaves, she says the noodles were the best dinner she had all year.', { shot: 'close:sora', cut: true, face: { sora: 'smitten' } }),
        n('A black car is waiting outside your building. Saito is in it. Of course he is.', { shot: 'wide', cut: true, move: { hina: { x: 3.4, z: 0.4, dur: 1.6 } }, sfx: { name: 'steps', volume: 0.5 } }),
      ],
    },
    // ── Day 9 · The Mock Test
    {
      id: 'mock', set: 'konbini', mood: 'night', counter: { label: 'DAYS UNTIL FINALS', text: '22' },
      actors: { sora: { x: -0.6, z: 0.5 }, hina: { x: 0.6, z: 0.5 } },
      beats: [
        day('DAY 9 · THE MOCK TEST', 'Day nine. The mock test results.', { shot: 'two', overlay: 'mock', face: { sora: 'stunned', hina: 'stunned' } }),
        n('Hina, fifty eight. Last time, twenty two. You, fifty four. Last time, thirty one.', { shot: 'two', overlay: 'mock' }),
        n('Neither of you is a genius. But together you are two hundred percent less stupid.', { shot: 'close:sora', cut: true, face: { sora: 'proud' } }),
        n('So you celebrate the only way you can afford. Convenience store ice cream. Eighty yen.', { shot: 'wide', cut: true, pose: { sora: 'hold', hina: 'hold' }, item: { sora: 'can', hina: 'can' }, label: '¥80' }),
        n('She has never had eighty yen ice cream. She gives it a nine out of ten.', { shot: 'close:hina', cut: true, face: { hina: 'happy' } }),
        say('hina', 'The other point is for you. You chose a good one.', { shot: 'close:hina', face: { hina: 'smitten' } }),
        n('Your heart does something stupid. It does not show its work.', { shot: 'ecu:sora', cut: true, face: { sora: 'smitten' }, punch: true }),
        n('Walking her to the car, you almost hold her hand. Almost. Saito turns on the headlights.', { shot: 'wide', cut: true, move: { hina: { x: 1.6, z: 0.4, dur: 1.4 }, sora: { x: 0.6, z: 0.5, dur: 1.4 } }, face: { sora: 'nervous' }, sfx: { name: 'steps', volume: 0.5 } }),
      ],
    },
    // ── back to Day 13 · Part 1 cliffhanger
    {
      id: 'door2', set: 'study', mood: 'sunset', counter: { label: 'DAYS UNTIL FINALS', text: '17' },
      actors: { aoki: { x: 1.4, z: 0.4 }, sora: { x: -0.2, z: 0.5 }, hina: { x: -1.3, z: 0.6 }, mom: { x: 2.4, z: 0.2 } },
      beats: [
        day('DAY 13 · THE REAL SORA', 'Day thirteen. Back to the door. Back to the two Soras.', { shot: 'two:sora,aoki', face: { sora: 'nervous', aoki: 'smug', mom: 'cold', hina: 'nervous' } }),
        say('aoki', 'The agency sent me two weeks ago. Someone took my job.', { shot: 'close:aoki', cut: true }),
        n('He looks at you. He looks at your shoes. He knows.', { shot: 'close:aoki', face: { aoki: 'suspicious' } }),
        say('mom', 'Mister Aoyama. What was your score on your last math test?', { shot: 'close:mom', cut: true, face: { mom: 'cold' } }),
        n('Rule one. Nobody finds out. You look at Hina. Hina looks at the floor.', { shot: 'two:sora,hina', cut: true, face: { hina: 'sad' } }),
        n('You could lie. You are very bad at math. You are worse at lying.', { shot: 'ecu:sora', cut: true, face: { sora: 'nervous' }, dutch: 6 }),
        say('sora', 'Thirty one.', { shot: 'close:sora', cut: true, face: { sora: 'determined' }, punch: true, cliff: true }),
      ],
    },
    // ── PART 2 · fired
    {
      id: 'fired', set: 'study', mood: 'sunset', counter: { label: 'DAYS UNTIL FINALS', text: '17' },
      actors: { aoki: { x: 1.4, z: 0.4 }, sora: { x: -0.2, z: 0.5 }, hina: { x: -1.3, z: 0.6 }, mom: { x: 2.4, z: 0.2 }, saito: { x: -3.4, z: -0.4 } },
      beats: [
        n('Thirty one. The room goes so quiet you can hear the chandelier.', { shot: 'wide', cut: true, face: { mom: 'cold', aoki: 'smug', hina: 'nervous', sora: 'sad' } }),
        say('hina', 'Mother, I chose him. He did not lie to me. We learn together.', { shot: 'close:hina', cut: true, face: { hina: 'determined' }, act: { hina: { kind: 'lunge', dx: 0.3 } } }),
        say('mom', 'You lied to me, Hina. For thirteen days.', { shot: 'close:mom', cut: true, face: { mom: 'sad' } }),
        n('Her mother pays you for thirteen days. Every hour. Exactly. Then she asks you to leave.', { shot: 'close:sora', cut: true, pose: { sora: 'hold' }, item: { sora: 'note' }, face: { sora: 'crushed' } }),
        n('Saito walks you to the gate. He does not speak. He hands you an umbrella. A good one.', { shot: 'two:saito,sora', cut: true, move: { saito: { x: -1.2, z: 0.4, dur: 1.2 } }, face: { saito: 'sad' }, sfx: { name: 'steps', volume: 0.5 } }),
        n('From the window, Hina watches you go. You do not look back. You look back.', { shot: 'close:hina', cut: true, face: { hina: 'cry' } }),
      ],
    },
    {
      id: 'alone', set: 'bedroom', mood: 'night', counter: { label: 'DAYS UNTIL FINALS', text: '16' },
      actors: { sora: { x: 0, z: 0.5 } },
      beats: [
        day('DAY 14 · ALONE', 'Day fourteen. You count the money. It is enough for the trip. Exactly enough.', { shot: 'close:sora', pose: { sora: 'hold' }, item: { sora: 'note' }, face: { sora: 'sad' } }),
        n('You sign the paper on the fridge. Your sister screams so loud the neighbor knocks.', { shot: 'wide', cut: true, overlay: 'slip', sfx: { name: 'wall_knock', volume: 0.6 } }),
        n('You should be happy. You open your math book instead. Alone. It is very quiet.', { shot: 'close:sora', cut: true, item: { sora: 'diary' }, face: { sora: 'deadpan' } }),
        n('At ten, your phone buzzes. A photo. A cake, cut into twelve pieces.', { shot: 'close:sora', cut: true, item: { sora: 'phone' }, face: { sora: 'shocked' }, sfx: { name: 'phone_buzz', volume: 0.8 }, pop: { text: 'HINA: 📷', x: 700, y: 70 } }),
        n('Under it, one line. Explain it like I am five.', { shot: 'ecu:sora', cut: true, face: { sora: 'tearyhappy' } }),
        n('Her mother hired the real Sora. Sora Aoki explains things like she is forty.', { shot: 'close:sora', cut: true, face: { sora: 'smug' } }),
        n('Second message. He said it was easy. Rule three. I made him cry in the garden.', { shot: 'close:sora', face: { sora: 'laugh' }, pop: { text: 'RULE 3 💀', x: 680, y: 70 } }),
      ],
    },
    {
      id: 'konbini2', set: 'konbini', mood: 'night', counter: { label: 'DAYS UNTIL FINALS', text: '10' },
      actors: { sora: { x: -0.6, z: 0.5 }, hina: { x: 0.6, z: 0.5 } },
      beats: [
        day('DAY 20 · THE NIGHT SHIFT', 'Day twenty. Nine at night. The convenience store eat in counter.', { shot: 'wide', face: { sora: 'neutral', hina: 'happy' } }),
        n('Every night this week, Hina has snuck out to study. With you. Rule two.', { shot: 'two', cut: true, pose: { hina: 'hold' }, item: { hina: 'diary' } }),
        n('Every night, a black car is parked outside with its lights off. Saito says nothing.', { shot: 'wide', cut: true, label: 'SAITO KNOWS' }),
        n('You do equations with rice balls. Two rice balls plus X equals five. X is three rice balls.', { shot: 'close:sora', cut: true, pose: { sora: 'hold' }, item: { sora: 'bread' }, face: { sora: 'determined' } }),
        n('She gets it before you do. She explains it back to you. Like you are five.', { shot: 'close:hina', cut: true, face: { hina: 'smug' } }),
        say('hina', 'It is not easy. But it is not impossible.', { shot: 'close:hina', face: { hina: 'soft' } }),
        n('At eleven, she falls asleep on her textbook. There is a formula printed on her cheek.', { shot: 'close:hina', cut: true, face: { hina: 'tender' }, pose: { hina: 'down' }, item: { hina: null } }),
        n('You do not wake her. You finish her practice page in pencil. Then you erase it. Rule two.', { shot: 'close:sora', cut: true, item: { sora: null }, face: { sora: 'tender' } }),
      ],
    },
    // ── Day 27 · her mother at the window
    {
      id: 'window', set: 'konbini', mood: 'night', counter: { label: 'DAYS UNTIL FINALS', text: '3' },
      actors: { sora: { x: -0.6, z: 0.5 }, hina: { x: 0.6, z: 0.5 }, mom: { x: 3.8, z: -0.8 } },
      beats: [
        day('DAY 27 · THE WINDOW', 'Day twenty seven. Three days left. Same counter. Same rice balls.', { shot: 'two', face: { sora: 'determined', hina: 'determined' }, pose: { sora: 'hold', hina: 'hold' }, item: { sora: 'bread', hina: 'diary' } }),
        n('Tonight the black car is parked outside again. But the back door is open.', { shot: 'wide', cut: true }),
        n('Someone is standing at the window. Red coat. Very good shoes.', { shot: 'wide', cut: true, move: { mom: { x: 2.8, z: -0.4, dur: 1.4 } }, face: { mom: 'cold' }, sfx: { name: 'steps', volume: 0.5 } }),
        n('Her mother. Saito drove her here. Saito says nothing. Saito is a traitor.', { shot: 'close:mom', cut: true, face: { mom: 'suspicious' }, label: 'SAITO KNOWS' }),
        n('Hina does not see her. She is explaining percent to you with a bag of chips.', { shot: 'close:hina', cut: true, face: { hina: 'excited' }, act: { hina: 'hop' } }),
        n('Her mother watches her daughter laugh at a math problem. She has never seen that.', { shot: 'close:mom', cut: true, face: { mom: 'soft' } }),
        n('She watches for eleven minutes. Then she gets back in the car. She does not come in.', { shot: 'wide', cut: true, move: { mom: { x: 4.4, z: -1.0, dur: 1.4 } }, sfx: { name: 'steps', volume: 0.5 } }),
        n('You saw her. You do not tell Hina. Rule one is already dead. Let her have three more days.', { shot: 'ecu:sora', cut: true, face: { sora: 'tender' } }),
      ],
    },
    // ── Day 30 · Finals
    {
      id: 'finals', set: 'classroom', mood: 'day', counter: { label: 'DAYS UNTIL FINALS', text: '0' },
      actors: { sora: { x: -0.6, z: 0.5 }, hina: { x: 0.6, z: 0.5 }, aoki: { x: -1.9, z: 0.8 } },
      beats: [
        day('DAY 30 · FINALS', 'Day thirty. Results day.', { shot: 'wide', face: { sora: 'nervous', hina: 'nervous', aoki: 'neutral' } }),
        n('Hina is at her school. You are at yours. You both open the results at the same time. On video call.', { shot: 'two', cut: true, pose: { sora: 'hold' }, item: { sora: 'phone' } }),
        n('Hina Takamori. Eighty one.', { shot: 'close:hina', cut: true, overlay: 'finals', face: { hina: 'shocked' } }),
        n('Sora Aoyama. Seventy seven. The highest number you have ever seen with your name next to it.', { shot: 'close:sora', overlay: 'finals', face: { sora: 'tearyhappy' } }),
        n('She screams. You scream. Your teacher asks you to please stop crying in the hallway.', { shot: 'two', cut: true, face: { sora: 'cry', hina: 'tearyhappy' }, act: { hina: 'hop', sora: 'hop' }, shake: true }),
        n('Even Sora Aoki looks at the number. He pushes up his glasses.', { shot: 'close:aoki', cut: true, face: { aoki: 'stunned' } }),
        say('aoki', 'I did not teach her that. She explains everything in cake.', { shot: 'close:aoki', face: { aoki: 'deadpan' } }),
      ],
    },
    {
      id: 'end', set: 'study', mood: 'sunset', counter: { label: 'DAYS UNTIL FINALS', text: '0' },
      actors: { sora: { x: -0.6, z: 0.5 }, hina: { x: 0.6, z: 0.5 }, mom: { x: 2.4, z: 0.2 }, saito: { x: -2.8, z: 0.2 } },
      beats: [
        n('That evening, Saito drives to your building. He does not speak. He opens the car door.', { shot: 'wide', cut: true, face: { saito: 'neutral', sora: 'nervous' } }),
        n('In the study, her mother is holding both results. Hers. And yours.', { shot: 'close:mom', cut: true, pose: { mom: 'hold' }, item: { mom: 'test' }, face: { mom: 'neutral' } }),
        say('mom', 'A tutor who failed math. And taught my daughter anyway.', { shot: 'close:mom', face: { mom: 'soft' } }),
        say('hina', 'He did not teach me, Mother. We learned it. Rule two.', { shot: 'close:hina', cut: true, face: { hina: 'proud' } }),
        n('Her mother looks at the whiteboard. At the rules in pink marker. At the little cake drawings.', { shot: 'board', cut: true, overlay: 'rules2' }),
        say('mom', 'Then keep learning together. Here. Three thousand yen an hour. For both of you.', { shot: 'close:mom', cut: true, face: { mom: 'happy' }, item: { mom: null } }),
        n('She leaves. Hina picks up the pink marker. She looks at rule four. No dating the tutor.', { shot: 'board', cut: true, move: { mom: { x: 4.2, z: -0.6, dur: 1.2 } }, sfx: { name: 'steps', volume: 0.5 } }),
        n('She crosses it out. One line. Very neat.', { shot: 'close:hina', cut: true, face: { hina: 'smitten' }, sfx: { name: 'rustle', volume: 0.6 }, pop: { text: '4. ~~No dating the tutor~~', x: 520, y: 70 } }),
        say('sora', 'Explain it like I am five.', { shot: 'close:sora', cut: true, face: { sora: 'hopeful' } }),
        say('hina', 'I like you. That is the whole thing.', { shot: 'close:hina', cut: true, face: { hina: 'smitten' }, punch: true }),
        n('Even you get that one.', { shot: 'two', cut: true, face: { sora: 'smitten', hina: 'smitten' } }),
        n('At the door, Saito clears his throat. For the first time in thirty days, he speaks.', { shot: 'wide', cut: true, move: { saito: { x: -1.6, z: 0.4, dur: 1.0 } }, face: { saito: 'neutral' } }),
        say('saito', 'Finally.', { shot: 'close:saito', cut: true, face: { saito: 'smug' }, act: { saito: 'nod' } }),
        n('Two tutors came to her door. One was a genius. The other one stayed. Would you have told her mom the truth?', { shot: 'two', cut: true, face: { sora: 'happy', hina: 'happy' } }),
        { hold: 2.4, shot: 'two', endCard: { line: 'Follow for more "What if" stories', next: 'FOLLOW ♡' } },
      ],
    },
  ],
};
