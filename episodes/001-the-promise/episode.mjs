// Episode 001 · The Promise — structured spec (source of truth for voices + build).
// Beats are either spoken lines ({ say, text }) or silent holds ({ hold: seconds }).
// face: per-actor expression for the beat (names from engine/rig.js EXPRESSIONS).
// shot: camera preset of the scene's set. cut: true = hard cut instead of a glide.

export default {
  id: '001-the-promise',
  title: "What if the girl you promised to marry at age 7 transferred into your class… and acted like she'd never met you?",
  // Short on-screen hook (the full title is too long for the vertical frame).
  screenTitle: 'What if the girl you promised to marry pretended she never met you?',
  // Background music (Kevin MacLeod, CC BY 4.0; credit goes in each post's description).
  music: {
    part1: [
      { file: 'Easy_Lemon.mp3', from: 'promise', to: 'art', volume: 0.26, fadeIn: 0.6, fadeOut: 1.4 },
      { file: 'Heartwarming.mp3', from: 'notebook', to: 'notebook', volume: 0.32, fadeIn: 1.2, fadeOut: 1.5, lead: 0.8 },
    ],
    part2: [
      { file: 'Touching_Moments_Two_-_Higher.mp3', from: 'truth', to: 'night', volume: 0.3, fadeIn: 0.8, fadeOut: 1.4 },
      { file: 'Heartwarming.mp3', from: 'run', to: 'newdate', volume: 0.32, fadeIn: 1.0, fadeOut: 2.0, lead: 0.6 },
    ],
  },
  // Voices: VoxCPM2 clones of these Kokoro reference voices (tools/voices.py).
  voices: {
    narrator: { kokoro: 'am_liam' },
    leo: { kokoro: 'am_liam' },
    mira: { kokoro: 'af_heart' },
    theo: { kokoro: 'am_puck' },
    teacher: { kokoro: 'af_sarah' },
    kidleo: { kokoro: 'am_liam', pitch: 4.5 },
    kidmira: { kokoro: 'af_heart', pitch: 3.5 },
  },
  cast: {
    leo: { name: 'Leo', kit: { body: 'tall', hair: 'messy', hairColor: '#2C2230', outfit: '#2F5D50', tie: '#F2C14E' } },
    mira: { name: 'Mira', kit: { body: 'tall', hair: 'long', hairColor: '#9A5B3C', clip: '#E0566F', outfit: '#2F5D50', tie: '#E0566F', skirt: true } },
    theo: { name: 'Theo', kit: { body: 'tall', hair: 'buzz', hairColor: '#4A3426', glasses: true, outfit: '#2F5D50', tie: '#F2C14E', skin: '#F6D2B8' } },
    kidleo: { name: 'Leo', kit: { body: 'kid', hair: 'messy', hairColor: '#2C2230', outfit: '#F2C14E', pants: '#3A5A8C' } },
    kidmira: { name: 'Mira', kit: { body: 'kid', hair: 'long', hairColor: '#9A5B3C', clip: '#E0566F', outfit: '#F4A7B9', skirt: true } },
  },
  speakers: { narrator: 'Leo', leo: 'Leo', mira: 'Mira', theo: 'Theo', teacher: 'Teacher', kidleo: 'Leo (7)', kidmira: 'Mira (7)' },

  part1: [
    {
      id: 'promise', set: 'riverside', mood: 'sepia',
      actors: { kidleo: { x: -0.5, z: 0.6 }, kidmira: { x: 0.5, z: 0.65 } },
      beats: [
        { hold: 0.7, shot: 'wide', face: { kidleo: 'neutral', kidmira: 'happy' }, label: '10 years ago' },
        { say: 'narrator', text: 'When I was seven, a girl named Mira put a bottle-cap ring on my finger.', shot: 'two' },
        { say: 'kidmira', text: 'When I turn seventeen, meet me here. Then we get married. Promise?', shot: 'closeR', face: { kidmira: 'hopeful' } },
        { say: 'kidleo', text: 'Promise!', shot: 'closeL', cut: true, face: { kidleo: 'grin' } },
        { say: 'narrator', text: 'A week later, her family moved away. No phone number. No address. Just a bottle cap… and a date.', shot: 'wide', face: { kidleo: 'neutral', kidmira: 'happy' } },
        { hold: 1.5, shot: 'wide', counter: { label: 'DAYS UNTIL HER 17TH BIRTHDAY', from: 3650, to: 46, roll: 1.2 } },
      ],
    },
    {
      id: 'transfer', set: 'classroom', mood: 'day',
      counter: { label: 'DAYS UNTIL HER 17TH BIRTHDAY', value: 45 },
      actors: { leo: { x: -1.0, z: 0.6 }, mira: { x: 4.6, z: -3.2 } },
      beats: [
        { say: 'narrator', text: 'Ten years later, I still had the ring. I also had forty-five days left… and zero plans.', shot: 'close:leo', face: { leo: 'deadpan' } },
        { say: 'teacher', text: 'Everyone, please welcome our new transfer student.', shot: 'door', cut: true, move: { mira: { x: 1.1, z: 0.4, dur: 2.2 } } },
        { hold: 0.55, shot: 'closeL', cut: true, face: { leo: 'shocked' } },
        { say: 'narrator', text: 'It was her. Same eyes. Same little hair clip.', shot: 'closeR', face: { mira: 'neutral' } },
        { say: 'leo', text: "Mira! Hi! It's me!", shot: 'two', face: { leo: 'excited' }, pose: { leo: 'wave' } },
        { say: 'mira', text: 'Sorry… have we met?', shot: 'closeR', cut: true, face: { mira: 'cold' } },
        { hold: 0.6, shot: 'closeL', cut: true, face: { leo: 'crushed' }, pose: { leo: 'down' } },
        { say: 'narrator', text: 'She looked right through me.', shot: 'two', face: { mira: 'lookaway' } },
      ],
    },
    {
      id: 'operation', set: 'classroom', mood: 'day',
      counter: { label: 'DAYS UNTIL HER 17TH BIRTHDAY', value: 44 },
      actors: { leo: { x: -1.0, z: 0.6 }, theo: { x: -2.0, z: 0.9 }, mira: { x: 1.1, z: 0.4 } },
      beats: [
        { say: 'theo', text: 'Bro. Maybe she just forgot you. You were seven. You ate glue.', shot: 'two:leo,theo', face: { theo: 'smug', leo: 'crushed' } },
        { say: 'leo', text: 'I did not eat glue. …Much.', shot: 'close:leo', face: { leo: 'pouty' } },
        { say: 'narrator', text: 'So I made a plan. Operation: Remember Me.', shot: 'two:leo,theo', face: { leo: 'determined', theo: 'deadpan' }, title: 'OPERATION: REMEMBER ME' },
        { hold: 1.15, shot: 'board', cut: true, face: { leo: 'proud' }, move: { leo: { x: 1.55, z: -3.0, dur: 0.01 } }, board: 'tree', label: 'Attempt 1' },
        { say: 'theo', text: "In math class? She thinks you're a lunatic.", shot: 'two:leo,theo', cut: true, move: { leo: { x: -1.0, z: 0.6, dur: 0.01 } }, face: { theo: 'deadpan', leo: 'nervous' } },
        { say: 'mira', text: 'Is that… a bottle cap?', shot: 'two', cut: true, face: { mira: 'squint', leo: 'excited' }, label: 'Attempt 2' },
        { say: 'leo', text: 'Yes! Does it remind you of anything?', shot: 'close:leo', face: { leo: 'sparkly' } },
        { say: 'mira', text: '…Soda?', shot: 'closeR', cut: true, face: { mira: 'deadpan' } },
        { hold: 0.5, shot: 'closeL', cut: true, face: { leo: 'crushed' } },
        { say: 'teacher', text: 'Leo. Outside.', shot: 'two', cut: true, face: { leo: 'shocked', mira: 'neutral' }, label: 'Attempt 3', counter: { from: 44, to: 33, roll: 1.2 } },
        { say: 'narrator', text: 'Three plans. Three disasters.', shot: 'wide', face: { leo: 'crushed', theo: 'deadpan' } },
      ],
    },
    {
      id: 'art', set: 'classroom', mood: 'sunset',
      counter: { label: 'DAYS UNTIL HER 17TH BIRTHDAY', value: 33 },
      actors: { leo: { x: -0.5, z: 0.55 }, mira: { x: 0.6, z: 0.55 } },
      beats: [
        { say: 'teacher', text: 'Art project partners: Leo and Mira. Theme: your hometown.', shot: 'two', face: { leo: 'shocked', mira: 'nervous' } },
        { say: 'narrator', text: 'Finally. Two hours a week, sitting right next to her.', shot: 'two', face: { leo: 'happy', mira: 'neutral' } },
        { hold: 1.5, shot: 'two', overlay: 'sketchbook' },
        { say: 'leo', text: 'Wait. You said you never lived here. How do you know the river bends like that?', shot: 'closeL', cut: true, face: { leo: 'suspicious' } },
        { say: 'mira', text: 'I… saw it on a map.', shot: 'closeR', cut: true, face: { mira: 'nervous' } },
        { say: 'leo', text: 'There is a big tree right there. Kids used to make promises under it.', shot: 'two', face: { leo: 'neutral', mira: 'nervous' } },
        { hold: 0.55, shot: 'closeR', cut: true, face: { mira: 'shocked' } },
        { say: 'mira', text: 'I have to go.', shot: 'closeR', face: { mira: 'sad' } },
        { say: 'narrator', text: 'Every time I got close… she ran.', shot: 'two', move: { mira: { x: 3.6, z: -0.4, dur: 1.6 } }, face: { leo: 'crushed' }, counter: { from: 33, to: 12, roll: 1.6 } },
      ],
    },
    {
      id: 'notebook', set: 'busstop', mood: 'sunset',
      counter: { label: 'DAYS UNTIL HER 17TH BIRTHDAY', value: 12 },
      actors: { leo: { x: -1.6, z: 0.9 }, mira: { x: 0.2, z: 0.6 } },
      props: { bus: [{ t: 0, x: 2.4 }] },
      beats: [
        { say: 'leo', text: 'Mira, wait! You dropped…', shot: 'wide', face: { leo: 'excited', mira: 'sad' }, move: { mira: { x: 1.2, z: -0.35, dur: 1.2 }, leo: { x: -0.3, z: 0.8, dur: 1.4 } }, prop: 'notebookOnGround' },
        { hold: 0.8, shot: 'closeL', face: { leo: 'neutral' }, hide: ['mira'] },
        { hold: 1.6, shot: 'closeL', overlay: 'notebook' },
        { say: 'narrator', text: 'It was my drawing. The one I gave her ten years ago.', shot: 'closeL', overlay: 'notebook' },
        { hold: 0.5, shot: 'bus', cut: true, face: { mira: 'cry' }, onBus: 'mira' },
        { say: 'narrator', text: 'She remembered. All this time… she remembered.', shot: 'bus', busLeaves: true },
        { hold: 2.4, shot: 'closeL', face: { leo: 'stunned' }, endCard: { line: 'So why is she pretending?', next: 'PART 2 →' } },
      ],
    },
  ],
  part2: [
    {
      id: 'truth', set: 'riverside', mood: 'day',
      counter: { label: 'DAYS UNTIL HER 17TH BIRTHDAY', value: 11 },
      actors: { leo: { x: -0.6, z: 0.6 }, mira: { x: 4.2, z: 0.2 } },
      beats: [
        { hold: 1.2, shot: 'wide', face: { leo: 'sad', mira: 'sad' }, pose: { leo: 'hold' }, move: { mira: { x: 0.6, z: 0.6, dur: 1.4 } } },
        { say: 'leo', text: 'Why did you pretend?', shot: 'two', face: { leo: 'sad' } },
        { say: 'mira', text: "Because we're moving again. Overseas. The day after my birthday.", shot: 'closeR', cut: true, face: { mira: 'sad' } },
        { say: 'mira', text: "I didn't want to be the girl who leaves you twice.", shot: 'closeR', face: { mira: 'cry' } },
        { say: 'leo', text: "So you'd rather I think you forgot me?", shot: 'closeL', cut: true, face: { leo: 'crushed' }, pose: { leo: 'down' } },
        { say: 'mira', text: 'It was supposed to hurt less.', shot: 'closeR', cut: true, face: { mira: 'cry' } },
        { say: 'narrator', text: "It didn't.", shot: 'closeL', cut: true, face: { leo: 'sad' }, gap: 0.5 },
        { say: 'mira', text: "It was a kids' promise, Leo. Let it go.", shot: 'two', face: { mira: 'lookaway' } },
        { hold: 1.3, shot: 'wide', face: { leo: 'crushed' }, move: { mira: { x: 5.0, z: 0.4, dur: 1.3 } } },
      ],
    },
    {
      id: 'pep', set: 'classroom', mood: 'sunset',
      counter: { label: 'DAYS UNTIL HER 17TH BIRTHDAY', value: 1 },
      actors: { leo: { x: -0.6, z: 0.6 }, theo: { x: 0.6, z: 0.7 } },
      beats: [
        { say: 'theo', text: "So that's it? You're giving up?", shot: 'two:leo,theo', face: { theo: 'suspicious', leo: 'crushed' } },
        { say: 'leo', text: 'She said let it go.', shot: 'close:leo', cut: true, face: { leo: 'pouty' } },
        { say: 'theo', text: "Bro. You kept a bottle cap for ten years. You don't let things go.", shot: 'close:theo', cut: true, face: { theo: 'deadpan' } },
        { say: 'narrator', text: 'He was right. Annoyingly right.', shot: 'two:leo,theo', face: { leo: 'determined', theo: 'smug' } },
      ],
    },
    {
      id: 'day', set: 'riverside', mood: 'day',
      counter: { label: 'DAYS UNTIL HER 17TH BIRTHDAY', value: 1 },
      actors: { leo: { x: 0.5, z: -0.4 } },
      beats: [
        { say: 'narrator', text: 'Her birthday. I got to the tree at four.', shot: 'wide', face: { leo: 'hopeful' }, label: '4:00 PM', counter: { from: 1, to: 0, roll: 0.6 } },
      ],
    },
    {
      id: 'sunset', set: 'riverside', mood: 'sunset',
      counter: { label: 'DAYS UNTIL HER 17TH BIRTHDAY', value: 0 },
      actors: { leo: { x: 0.5, z: -0.4 } },
      beats: [
        { say: 'narrator', text: 'Then five. Then the sun went down.', shot: 'wide', face: { leo: 'neutral' }, label: '5:00 PM' },
      ],
    },
    {
      id: 'night', set: 'riverside', mood: 'night',
      counter: { label: 'DAYS UNTIL HER 17TH BIRTHDAY', value: 0 },
      actors: { leo: { x: 0.5, z: -0.4 } },
      beats: [
        { hold: 1.0, shot: 'wide', face: { leo: 'sad' }, label: '8:57 PM' },
        { say: 'narrator', text: "She wasn't coming.", shot: 'close:leo', face: { leo: 'crushed' }, gap: 0.4 },
      ],
    },
    {
      id: 'run', set: 'riverside', mood: 'night',
      counter: { label: 'DAYS UNTIL HER 17TH BIRTHDAY', value: 0 },
      actors: { leo: { x: -0.5, z: 0.5 }, mira: { x: 5.5, z: 0.6 } },
      beats: [
        { hold: 1.1, shot: 'wide', face: { leo: 'shocked', mira: 'nervous' }, move: { mira: { x: 0.6, z: 0.6, dur: 1.0 } } },
        { say: 'mira', text: 'I skipped… my own… farewell dinner.', shot: 'two', face: { mira: 'nervous' } },
        { say: 'leo', text: 'You came.', shot: 'closeL', cut: true, face: { leo: 'stunned' } },
        { say: 'mira', text: "I'm still leaving, Leo.", shot: 'closeR', cut: true, face: { mira: 'sad' } },
        { say: 'leo', text: 'Then we change the promise.', shot: 'two', face: { leo: 'happy' }, pose: { leo: 'hold' } },
        { say: 'leo', text: "When you come back, I'll be right here. Under this tree.", shot: 'closeL', cut: true, face: { leo: 'hopeful' } },
        { say: 'mira', text: "That's so stupid. …Promise?", shot: 'closeR', cut: true, face: { mira: 'tearyhappy' } },
        { say: 'leo', text: 'Promise.', shot: 'closeL', cut: true, face: { leo: 'grin' }, pose: { leo: 'down' } },
        { say: 'mira', text: "Don't be late this time.", shot: 'closeR', cut: true, face: { mira: 'tearyhappy' } },
        { say: 'leo', text: 'I waited ten years. I can wait one more.', shot: 'closeL', cut: true, face: { leo: 'happy' } },
        { hold: 1.6, shot: 'wide', face: { leo: 'smitten', mira: 'smitten' } },
      ],
    },
    {
      id: 'newdate', set: 'riverside', mood: 'night',
      actors: { leo: { x: -0.5, z: 0.5 }, mira: { x: 0.6, z: 0.6 } },
      beats: [
        { hold: 1.6, shot: 'wide', face: { leo: 'happy', mira: 'happy' }, counter: { label: 'DAYS UNTIL SHE COMES BACK', from: 0, to: 365, roll: 1.2 } },
        { say: 'narrator', text: "Some promises don't end. They just… get a new date.", shot: 'wide' },
        { hold: 3.0, shot: 'wide', endCard: { line: 'Follow for more "What if" stories', next: 'FOLLOW ♡' } },
      ],
    },
  ],
};
