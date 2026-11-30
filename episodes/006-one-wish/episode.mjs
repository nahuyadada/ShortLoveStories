// Story 006 · One Wish. Original story (owner's idea: "a love wish that works too well, with a good ending").
// Magic rule: write a name on the shrine charm and that person will only see you.
// To undo it, return the charm to the shrine: they forget everything.
// Running gags: her coffee order for you (oat milk, two sugars), she never blinks, the diary line.
// Style: "you" narration in short deadpan lines, vocal effects narrated, fast angle changes, old Soft Chibi look.

const UNI = '#F6EDE2', TIE = '#E0566F';
const LILY = { body: 'tall', hair: 'long', hairColor: '#8A63C9', pretty: true, eyeColor: '#6B4A8C', bow: '#F28CA8', outfit: UNI, tie: TIE, skirt: true };
const KAI = { body: 'tall', hair: 'messy', hairColor: '#5A3A2A', outfit: '#2F3E5C', tie: TIE };
const JUN = { body: 'tall', hair: 'buzz', hairColor: '#2C2230', glasses: true, outfit: '#2F3E5C', tie: TIE };
const N = 'narrator';

export default {
  id: '006-one-wish',
  title: 'What if your wish made her love you… too much?',
  screenTitle: 'What if your wish made her love you… too much?',
  voices: {
    narrator: { kokoro: 'am_liam' },
    kai: { kokoro: 'am_liam' },
    lily: { kokoro: 'af_bella' },
    jun: { kokoro: 'am_fenrir' },
  },
  cast: {
    kai: { name: 'Kai', kit: KAI },
    lily: { name: 'Lily', kit: LILY },
    jun: { name: 'Jun', kit: JUN },
  },
  speakers: { narrator: 'Kai', kai: 'Kai', lily: 'Lily', jun: 'Jun' },
  colors: { kai: '#2F3E5C', lily: '#8A63C9', jun: '#5B6F8C' },
  pages: {
    charm: { title: 'the back of the charm', lines: ['One wish.', 'Write a name.', 'They will only see you.'], color: '#B8432F' },
    diary: { title: 'page 1 · last year', lines: ['Dear diary.', 'Today she said hi to me.', 'I said hi back.', 'Totally normal.'], sign: '— Kai' },
    small: { title: 'the back of the charm (small print)', lines: ['One wish. Write a name.', 'They will only see you.', 'To undo: return me to the shrine.', 'They will forget everything.'], color: '#B8432F' },
    note: { title: 'two weeks ago', lines: ['Kai,', 'Oat milk, two sugars. I notice things.', "I've wanted to say more than hi", 'for a really long time.'], sign: '— Lily', color: '#6B4A8C', paper: '#FFF4F8' },
  },
  music: {
    story: [
      { file: 'Carefree.mp3', from: 'door', to: 'class1', volume: 0.22, fadeIn: 0.5, fadeOut: 1.2 },
      { file: 'Comfortable_Mystery_4.mp3', from: 'cafe', to: 'cafe', volume: 0.28, fadeIn: 0.8, fadeOut: 1.0, lead: 0.4 },
      { file: 'Bittersweet.mp3', from: 'room', to: 'shrine2', volume: 0.26, fadeIn: 1.0, fadeOut: 1.4 },
      { file: 'Heartwarming.mp3', from: 'class2', to: 'hall2', volume: 0.3, fadeIn: 1.0, fadeOut: 2.0 },
    ],
  },

  story: [
    // ── cold open: she is at your door at six in the morning
    {
      id: 'door', set: 'hallway', mood: 'lamp',
      actors: { kai: { x: 1.7, z: -2.7 }, lily: { x: 0.35, z: 0.2 } },
      beats: [
        { say: N, text: 'Your crush is standing outside your door. It is six in the morning.', shot: 'door4C', door: { id: '4C', dur: 0.5 }, move: { kai: { x: 1.45, z: -0.2, dur: 1.1, delay: 0.3 } }, face: { kai: 'shocked', lily: 'stare' }, pose: { lily: 'hold' }, item: { lily: 'coffee' }, label: '6:02 AM', sfx: { name: 'steps', delay: 0.3, volume: 0.5 } },
        { say: 'lily', text: 'Good morning, Kai.', shot: 'close:lily', cut: true, face: { lily: 'stare' } },
        { say: N, text: 'She is holding a coffee. Your coffee.', shot: 'two', cut: true, act: { lily: { kind: 'lunge', dx: 0.25 } } },
        { say: N, text: 'Oat milk. Two sugars. You have never told anyone your coffee order.', shot: 'ecu:lily', cut: true, pop: { text: 'OAT MILK · 2 SUGARS', x: 560, y: 70 } },
        { say: N, text: 'Lily has never said more than four words to you.', shot: 'close:kai', cut: true, face: { kai: 'nervous' } },
        { say: N, text: 'Yesterday, she did not know your name.', shot: 'close:kai', cut: true, punch: true, face: { kai: 'stunned' } },
        { say: N, text: 'Also, she has not blinked. In a while.', shot: 'ecu:lily', cut: true, dutch: -7, label: 'BLINKS: 0' },
      ],
    },
    // ── how it started: the shrine charm
    {
      id: 'shrine1', set: 'shrine', mood: 'night',
      actors: { kai: { x: -0.2, z: 3.5 } },
      beats: [
        { say: N, text: 'It started last night. At the old shrine on the hill.', shot: 'torii', cut: true, move: { kai: { x: 0, z: -4.6, dur: 3.2 } }, face: { kai: 'neutral' }, label: 'LAST NIGHT', sfx: { name: 'steps', volume: 0.6 } },
        { say: N, text: 'You only went for the vending machine. It was out of everything.', shot: 'wide', cut: true, face: { kai: 'deadpan' } },
        { say: N, text: 'There was a charm on the offering box. Pink. Warm. Like someone just held it.', shot: 'close:kai', cut: true, pose: { kai: 'hold' }, item: { kai: 'charm' }, face: { kai: 'sparkly' }, sfx: { name: 'rustle', volume: 0.6 } },
        { say: N, text: 'The back said this.', shot: 'close:kai', overlay: 'charm', face: { kai: 'suspicious' } },
        { hold: 1.4, shot: 'close:kai', overlay: 'charm' },
      ],
    },
    {
      id: 'wish', set: 'shrine', mood: 'magic',
      actors: { kai: { x: 0, z: -4.6 } },
      beats: [
        { say: N, text: 'You thought it was a joke. You wrote her name anyway. Neatly.', shot: 'low:kai', cut: true, pose: { kai: 'hold' }, item: { kai: 'charm' }, face: { kai: 'determined' } },
        { say: N, text: 'The charm got hot. Then it glowed.', shot: 'close:kai', cut: true, face: { kai: 'spellbound' }, shake: true, act: { kai: 'shake' }, sfx: { name: 'poweron', volume: 0.5 } },
        { say: N, text: 'Then nothing happened. You felt stupid. You went home.', shot: 'wide', cut: true, face: { kai: 'deadpan' }, move: { kai: { x: 0, z: 4.0, dur: 2.2 } }, sfx: { name: 'steps', volume: 0.5 } },
      ],
    },
    // ── lunch: she sits next to you; Jun notices
    {
      id: 'class1', set: 'classroom', mood: 'day',
      actors: { kai: { x: -0.4, z: 0.55 }, lily: { x: 0.6, z: 0.5 }, jun: { x: -1.5, z: 0.75 } },
      beats: [
        { say: N, text: 'Now it is lunch. She is sitting next to you. Again.', shot: 'two:kai,lily', cut: true, face: { kai: 'nervous', lily: 'stare', jun: 'suspicious' }, label: '12:30 PM' },
        { say: N, text: 'Your friend Jun asks why Lily is staring at you.', shot: 'close:jun', cut: true, face: { jun: 'suspicious' } },
        { say: N, text: 'You say you do not know.', shot: 'close:kai', cut: true, face: { kai: 'nervous' }, act: { kai: 'shake' } },
        { say: N, text: 'You do know.', shot: 'ecu:kai', cut: true, face: { kai: 'deadpan' } },
        { say: N, text: 'She leans over. She says you have rice on your face.', shot: 'two:kai,lily', cut: true, pose: { lily: 'reach' }, act: { lily: { kind: 'lunge', dx: -0.25, delay: 0.6 } }, face: { kai: 'shocked' }, label: 'RICE', sfx: { name: 'rustle', delay: 0.7, volume: 0.6 } },
        { say: N, text: 'She wipes it off. With her sleeve. Very gently.', shot: 'close:kai', cut: true, face: { kai: 'smitten' } },
        { say: N, text: 'There was no rice.', shot: 'ecu:kai', cut: true, face: { kai: 'stunned' }, pose: { lily: 'down' } },
        { say: N, text: 'Jun has been counting. Zero blinks since second period.', shot: 'close:jun', cut: true, face: { jun: 'deadpan' }, pop: { text: 'STILL 0 BLINKS', x: 600, y: 70 } },
        { say: N, text: 'It was sweet. For about one day.', shot: 'wide', cut: true, face: { kai: 'nervous', lily: 'stare' } },
      ],
    },
    // ── day two: she knows too much (part 1 cliffhanger)
    {
      id: 'cafe', set: 'cafe', mood: 'sunset',
      actors: { kai: { x: -0.5, z: 0.5 }, lily: { x: 0.6, z: 0.5 } },
      beats: [
        { say: N, text: 'Day two. She ordered for you before you sat down.', shot: 'two', cut: true, pose: { lily: 'hold' }, item: { lily: 'coffee' }, face: { lily: 'stare', kai: 'nervous' }, label: 'DAY 2' },
        { say: N, text: 'Oat milk. Two sugars. Like always. She says like always.', shot: 'close:lily', cut: true, act: { lily: { kind: 'lunge', dx: -0.2 } } },
        { say: N, text: 'You tell a bad joke about penguins. She laughs for nine seconds.', shot: 'close:lily', cut: true, face: { lily: 'laugh' }, pose: { lily: 'down' }, item: { lily: null } },
        { say: N, text: 'Then she stops. All at once. And keeps smiling.', shot: 'ecu:lily', cut: true, dutch: 6, face: { lily: 'stare' } },
        { say: N, text: 'She does not look at her phone. Or the menu. Or the window. Only at you.', shot: 'low:lily', cut: true, face: { kai: 'nervous' } },
        { say: N, text: 'Then she says a sentence. Word for word.', shot: 'close:lily', cut: true, face: { lily: 'stare' } },
        { say: N, text: 'Dear diary. Today she said hi to me. I said hi back. Totally normal.', shot: 'ecu:kai', cut: true, overlay: 'diary', face: { kai: 'shocked' }, shake: true },
        { say: N, text: 'That is page one of your diary. From last year. It lives under your bed.', shot: 'close:kai', cut: true, face: { kai: 'stunned' }, pop: { text: 'PAGE 1', x: 700, y: 70 } },
        { say: N, text: 'You ask her how she knows that.', shot: 'close:kai', cut: true, face: { kai: 'nervous' } },
        { say: 'lily', text: 'I only see you, Kai.', shot: 'ecu:lily', cut: true, punch: true, dutch: -8, face: { lily: 'stare' }, cliff: true },
      ],
    },
    // ── part 2: the small print
    {
      id: 'room', set: 'bedroom', mood: 'night',
      actors: { kai: { x: 0, z: 0.5 } },
      beats: [
        { say: N, text: 'That night, you read the back of the charm again. Slowly. Twice.', shot: 'close:kai', cut: true, pose: { kai: 'hold' }, item: { kai: 'charm' }, face: { kai: 'nervous' }, label: '11:48 PM' },
        { say: N, text: 'There was small print.', shot: 'close:kai', overlay: 'small', face: { kai: 'stunned' } },
        { hold: 1.4, shot: 'close:kai', overlay: 'small' },
        { say: N, text: 'If you undo it, she forgets everything. The coffee. The lunches. You.', shot: 'ecu:kai', cut: true, face: { kai: 'sad' } },
        { say: N, text: 'Your phone buzzes. Forty seven messages. All from Lily. All say goodnight.', shot: 'close:kai', cut: true, item: { kai: 'phone' }, face: { kai: 'shocked' }, sfx: { name: 'phone_buzz', volume: 0.8 }, pop: { text: 'LILY: goodnight 🌙 ×47', x: 520, y: 70 } },
        { say: N, text: 'You think about the real Lily.', shot: 'wide', cut: true, item: { kai: 'charm' }, face: { kai: 'sad' } },
        { say: N, text: 'The one who laughs with her whole face. The one who blinks like a normal person.', shot: 'close:kai', cut: true, face: { kai: 'tender' } },
        { say: N, text: 'That girl at your door was not her. It was the wish.', shot: 'ecu:kai', cut: true, face: { kai: 'determined' } },
      ],
    },
    // ── giving her back
    {
      id: 'shrine2', set: 'shrine', mood: 'night',
      actors: { kai: { x: -0.2, z: 1.5 }, lily: { x: 1.6, z: 5.0 } },
      beats: [
        { say: N, text: 'So you go back up the hill. At midnight. In slippers.', shot: 'torii', cut: true, move: { kai: { x: -0.3, z: -4.4, dur: 2.6 } }, pose: { kai: 'hold' }, item: { kai: 'charm' }, label: '12:00 AM', sfx: { name: 'steps', volume: 0.6 } },
        { say: N, text: 'She followed you. Of course she did.', shot: 'wide', cut: true, move: { lily: { x: 0.6, z: -3.8, dur: 2.4 } }, face: { lily: 'stare' }, sfx: { name: 'steps', volume: 0.5 } },
        { say: N, text: 'She asks where you are going. She is still smiling.', shot: 'close:lily', cut: true, face: { lily: 'stare' } },
        { say: 'kai', text: 'I am sorry, Lily. You should get to choose.', shot: 'close:kai', cut: true, face: { kai: 'sad' } },
        { say: N, text: 'You put the charm back in the offering box.', shot: 'low:kai', cut: true, pose: { kai: 'reach' }, item: { kai: null }, face: { kai: 'determined' }, sfx: { name: 'box', volume: 0.6 } },
        { hold: 1.0, shot: 'close:lily', cut: true, face: { lily: 'poofed' }, shake: true, sfx: { name: 'pop', volume: 0.7 }, label: 'POOF' },
        { say: N, text: 'She blinks. Twice.', shot: 'ecu:lily', cut: true, face: { lily: 'neutral' } },
        { say: 'lily', text: 'Why am I at a shrine?', shot: 'close:lily', face: { lily: 'suspicious' } },
        { say: N, text: 'She looks at you like a stranger. Then she walks home.', shot: 'wide', cut: true, move: { lily: { x: 1.8, z: 5.5, dur: 2.6, delay: 0.6 } }, face: { lily: 'neutral', kai: 'sad' }, pose: { kai: 'down' }, sfx: { name: 'steps', delay: 0.6, volume: 0.5 } },
        { say: N, text: 'It hurts. It is still the right thing.', shot: 'close:kai', cut: true, face: { kai: 'cry' } },
      ],
    },
    // ── the next day: the note
    {
      id: 'class2', set: 'classroom', mood: 'day',
      actors: { kai: { x: -0.4, z: 0.55 }, jun: { x: -1.5, z: 0.75 }, lily: { x: 3.2, z: 0.3 } },
      beats: [
        { say: N, text: 'The next day, she walks right past you.', shot: 'wide', cut: true, move: { lily: { x: -3.0, z: 0.3, dur: 2.4 } }, face: { kai: 'sad', lily: 'neutral', jun: 'neutral' }, pose: { kai: 'hold' }, item: { kai: 'coffee' }, sfx: { name: 'steps', volume: 0.5 } },
        { say: N, text: 'You bought your own coffee. Oat milk. Two sugars. It tastes worse.', shot: 'close:kai', cut: true, face: { kai: 'deadpan' } },
        { say: N, text: 'Jun reports that she blinked at him. Normal Lily is back.', shot: 'close:jun', cut: true, face: { jun: 'happy' }, act: { jun: 'nod' } },
        { say: N, text: 'Then she stops. And turns around.', shot: 'two:kai,lily', cut: true, move: { lily: { x: 0.6, z: 0.5, dur: 1.4 } }, face: { lily: 'nervous' }, sfx: { name: 'steps', volume: 0.5 } },
        { say: N, text: 'She says this is weird. She found something in her bag. She thinks it is for you.', shot: 'close:lily', cut: true, pose: { lily: 'hold' }, item: { lily: 'note' }, face: { lily: 'nervous' }, sfx: { name: 'rustle', delay: 0.4, volume: 0.6 } },
        { say: N, text: 'A note. In her handwriting. From two weeks ago. Before the wish.', shot: 'close:kai', cut: true, overlay: 'note', face: { kai: 'stunned' }, item: { lily: null } },
        { hold: 1.6, shot: 'close:kai', overlay: 'note' },
        { say: N, text: 'She knew your coffee order. She always did.', shot: 'ecu:kai', cut: true, punch: true, face: { kai: 'tearyhappy' } },
        { say: N, text: 'The wish did not make her like you. She already did. It just made her scary about it.', shot: 'close:kai', cut: true, face: { kai: 'happy' } },
        { say: 'lily', text: 'So. Do you want to get coffee sometime?', shot: 'close:lily', cut: true, face: { lily: 'hopeful' } },
        { say: N, text: 'You ask her. Oat milk. Two sugars?', shot: 'close:kai', cut: true, face: { kai: 'hopeful' } },
        { say: 'lily', text: 'I know.', shot: 'close:lily', face: { lily: 'happy' } },
        { say: N, text: 'She laughs. And blinks. Like a normal person.', shot: 'two:kai,lily', cut: true, face: { lily: 'laugh', kai: 'smitten', jun: 'proud' } },
      ],
    },
    // ── loop back to the first line
    {
      id: 'hall2', set: 'hallway', mood: 'lamp',
      actors: { kai: { x: 1.7, z: -2.7 }, lily: { x: 0.35, z: 0.2 } },
      beats: [
        { say: N, text: 'The next morning, your crush is outside your door again.', shot: 'door4C', cut: true, door: { id: '4C', dur: 0.5 }, move: { kai: { x: 1.45, z: -0.2, dur: 1.1, delay: 0.3 } }, face: { kai: 'happy', lily: 'happy' }, pose: { lily: 'hold' }, item: { lily: 'coffee' }, sfx: { name: 'steps', delay: 0.3, volume: 0.5 } },
        { say: N, text: 'At a normal time. Blinking normally.', shot: 'two', cut: true, label: '8:15 AM' },
        { say: 'lily', text: 'Good morning, Kai.', shot: 'close:lily', cut: true, face: { lily: 'smitten' } },
        { hold: 2.6, shot: 'two', face: { kai: 'smitten', lily: 'smitten' }, endCard: { line: 'Follow for more "What if" stories', next: 'FOLLOW ♡' } },
      ],
    },
  ],
};
