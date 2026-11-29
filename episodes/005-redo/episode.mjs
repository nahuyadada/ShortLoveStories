// Story 005 · Redo. You can rewind time by one minute. You've asked her out 47 times.
// She remembers every single redo. Long-form spec: one continuous `story`, cut into parts by tools/cut_parts.py.

const AKI = { body: 'tall', hair: 'messy', hairColor: '#3A2A22', outfit: '#5B7DB1', pants: '#3E4A5E' };
const RINA = { body: 'tall', hair: 'long', hairColor: '#7A3E3A', clip: '#F2C14E', outfit: '#E8B4B8', skirt: true };
const C = 'REWINDS';
const AT = { aki: { x: -0.45, z: 0.3 }, rina: { x: 0.45, z: 0.3 } };

export default {
  id: '005-redo',
  title: 'What if you could rewind time by one minute… and she remembered every redo?',
  screenTitle: 'What if you could rewind time… and she remembered every redo?',
  hooks: { story: 'This is your 47th time asking her out. She has no idea. (She does.)' },
  voices: { narrator: { kokoro: 'am_fenrir' }, aki: { kokoro: 'am_fenrir' }, rina: { kokoro: 'af_bella' } },
  cast: {
    aki: { name: 'Aki', kit: AKI },
    rina: { name: 'Rina', kit: RINA },
  },
  speakers: { narrator: 'Aki', aki: 'Aki', rina: 'Rina' },
  colors: { aki: '#5B7DB1', rina: '#E0566F' },
  // the cafe's song restarts on every rewind (`song: true`); `song: false` stops it
  song: { file: 'Fluffing_a_Duck.mp3', volume: 0.22 },
  music: {
    story: [
      { file: 'Bathed_in_the_Light.mp3', from: 'remembers', to: 'remembers', volume: 0.32, fadeIn: 1.5, fadeOut: 1.2, mediaStart: 4 },
      { file: 'Wholesome.mp3', from: 'park', to: 'park', volume: 0.3, fadeIn: 1.2, fadeOut: 2.0 },
    ],
  },

  story: [
    // ── cold open: attempt 47
    {
      id: 'cold', set: 'cafe', mood: 'day', props: { cup: 'up' },
      counter: { label: C, text: '46' },
      actors: { ...AT },
      beats: [
        { say: 'narrator', text: 'This is your forty-seventh time asking her out.', shot: 'close:aki', song: true, face: { aki: 'nervous', rina: 'happy' }, label: 'ATTEMPT 47', punch: true },
        { say: 'narrator', text: "She doesn't know. Nobody remembers a rewind. Only you.", shot: 'two', face: { rina: 'happy' } },
        { say: 'narrator', text: 'You can rewind time by exactly one minute. Great power. You use it to fix sentences.', shot: 'clock', cut: true, rewind: true },
        { say: 'narrator', text: "Let's go back. Attempt one.", shot: 'wide', cut: true, counter: { text: '0' }, label: 'ATTEMPT 1', song: true },
      ],
    },
    // ── the montage of failures
    {
      id: 'tries', set: 'cafe', mood: 'day', props: { cup: 'up' },
      counter: { label: C, text: '0' },
      actors: { ...AT },
      beats: [
        { say: 'aki', text: 'Rina. I like-like you. No. Like, as a, um, like—', shot: 'close:aki', face: { aki: 'nervous', rina: 'stunned' }, act: { aki: 'shake' } },
        { hold: 1.0, shot: 'wide', cut: true, rewind: true, counter: { text: '1', delay: 0.6 }, song: true, face: { aki: 'crushed', rina: 'happy' } },
        { say: 'aki', text: 'You have really nice… teeth.', shot: 'close:aki', cut: true, face: { aki: 'grin' }, label: 'ATTEMPT 2' },
        { hold: 0.8, shot: 'close:rina', cut: true, face: { rina: 'stunned' }, punch: true },
        { hold: 1.0, shot: 'wide', cut: true, rewind: true, counter: { text: '2', delay: 0.6 }, song: true, face: { rina: 'happy', aki: 'crushed' } },
        { say: 'narrator', text: 'Attempt three. You leaned in to be cool.', shot: 'two', label: 'ATTEMPT 3', face: { aki: 'smug' } },
        { hold: 1.2, shot: 'cup', cut: true, act: { aki: { kind: 'lunge', dx: 0.35 } }, cup: 'spill', shake: true },
        { hold: 0.9, shot: 'close:rina', cut: true, face: { rina: 'shocked' } },
        { hold: 1.0, shot: 'wide', cut: true, rewind: true, cup: { s: 'up', delay: 0.5 }, counter: { text: '3', delay: 0.6 }, song: true, face: { rina: 'happy', aki: 'crushed' } },
        { say: 'narrator', text: 'Attempts four through eleven: the latte. Every time. The latte.', shot: 'cup', cut: true, cup: 'spill', counter: { text: '11', delay: 1.6 }, label: 'ATTEMPTS 4–11' },
        { hold: 0.9, shot: 'wide', cut: true, rewind: true, cup: { s: 'up', delay: 0.5 }, song: true, face: { aki: 'crushed' } },
        { say: 'aki', text: 'Rina, would you like to go to the—', shot: 'close:aki', cut: true, face: { aki: 'hopeful' }, label: 'ATTEMPT 12' },
        { hold: 1.0, shot: 'close:aki', face: { aki: 'sneeze' }, act: { aki: 'hop' }, punch: true },
        { say: 'narrator', text: 'Attempt twelve. You sneezed on her cake. Remember twelve.', shot: 'close:rina', cut: true, face: { rina: 'deadpan' } },
        { hold: 1.0, shot: 'wide', cut: true, rewind: true, counter: { text: '12', delay: 0.6 }, song: true, face: { rina: 'happy', aki: 'crushed' } },
        { say: 'narrator', text: 'Every rewind, the cafe plays this song from the top. You hate this song now.', shot: 'speaker', cut: true, label: 'THE SONG. AGAIN.' },
        { say: 'narrator', text: 'Attempt thirty. You leaned in. No spill. Lucky.', shot: 'two', cut: true, counter: { text: '29' }, label: 'ATTEMPT 30', face: { aki: 'smug', rina: 'neutral' } },
        { hold: 1.4, shot: 'cup', cut: true, cup: 'moved', act: { aki: { kind: 'lunge', dx: 0.35, delay: 0.5 } } },
        { say: 'aki', text: 'Why did the coffee file a police report? It got—', shot: 'close:aki', cut: true, face: { aki: 'grin' }, label: 'ATTEMPT 38', counter: { text: '37' } },
        { hold: 0.6, shot: 'close:rina', cut: true, face: { rina: 'laugh' }, act: { rina: 'nod' } },
        { say: 'aki', text: '—mugged.', shot: 'close:aki', cut: true, face: { aki: 'stunned' } },
        { say: 'narrator', text: "She laughed before the punchline. Weird. You didn't think about it.", shot: 'two', face: { rina: 'happy', aki: 'suspicious' } },
        { say: 'aki', text: 'So… do you maybe want to—', shot: 'close:aki', cut: true, face: { aki: 'nervous' }, label: 'ATTEMPT 46', counter: { text: '45' } },
        { hold: 1.0, shot: 'wide', cut: true, rewind: true, counter: { text: '46', delay: 0.6 }, song: true },
        { say: 'narrator', text: "Forty-six. You're running out of ways to be embarrassing.", shot: 'close:aki', cut: true, face: { aki: 'crushed' } },
        { say: 'narrator', text: 'She was humming along to the song. To a part that had not played yet.', shot: 'close:rina', cut: true, face: { rina: 'humming' } },
      ],
    },
    // ── attempt 47: perfect… and the twist
    {
      id: 'perfect', set: 'cafe', mood: 'sunset', props: { cup: { s: 'moved' } },
      counter: { label: C, text: '46' },
      actors: { ...AT },
      beats: [
        { say: 'narrator', text: 'Attempt forty-seven. No latte. No sneeze. No teeth.', shot: 'wide', song: true, label: 'ATTEMPT 47', face: { aki: 'determined', rina: 'neutral' } },
        { say: 'aki', text: "Rina. Every Tuesday I come here for the coffee. I don't even like coffee.", shot: 'close:aki', cut: true, face: { aki: 'soft' } },
        { say: 'aki', text: "I come because you're here. Would you go out with me?", shot: 'close:aki', face: { aki: 'hopeful' }, punch: true },
        { say: 'narrator', text: "Perfect. Smooth. Forty-seven tries. And she'll never know.", shot: 'two', cut: true, face: { aki: 'proud', rina: 'smug' } },
        { say: 'rina', cliff: true, text: 'That was way better than attempt twelve.', shot: 'close:rina', cut: true, face: { rina: 'smug' }, punch: true, song: false },
        { hold: 1.4, shot: 'close:aki', cut: true, face: { aki: 'shocked' }, shake: true, label: 'WAIT. WHAT?' },
      ],
    },
    // ── she remembers
    {
      id: 'remembers', set: 'cafe', mood: 'sunset', props: { cup: { s: 'moved' } },
      counter: { label: C, text: '46' },
      actors: { ...AT },
      beats: [
        { say: 'rina', text: 'Also, the teeth one was my favorite.', shot: 'close:rina', face: { rina: 'laugh', aki: 'stunned' } },
        { say: 'aki', text: 'You… remember?', shot: 'close:aki', cut: true, face: { aki: 'stunned' } },
        { say: 'rina', text: 'All of them. Every single rewind.', shot: 'close:rina', cut: true, face: { rina: 'smug' }, counter: { label: 'SHE REMEMBERS', text: '46 / 46' } },
        { say: 'narrator', text: 'Forty-six disasters. She saw every one.', shot: 'close:aki', cut: true, pose: { aki: 'cover' }, face: { aki: 'crushed' } },
        { say: 'aki', text: 'Then the latte, on attempt thirty—', shot: 'close:aki', pose: { aki: 'down' }, face: { aki: 'suspicious' } },
        { say: 'rina', text: 'I moved it. You leaned in the exact same way nine times.', shot: 'cup', cut: true, label: 'ATTEMPT 30, AGAIN' },
        { say: 'rina', text: "And I laughed early because I'd heard that joke eight times.", shot: 'close:rina', cut: true, face: { rina: 'laugh' } },
        { say: 'aki', text: "It's a good joke.", shot: 'close:aki', cut: true, face: { aki: 'pouty' } },
        { say: 'rina', text: 'It was good the first four times.', shot: 'close:rina', cut: true, face: { rina: 'smug' } },
        { say: 'aki', text: "Why didn't you say anything?", shot: 'two', cut: true, face: { aki: 'sad', rina: 'soft' } },
        { say: 'rina', text: 'Because every time, you came back and tried again.', shot: 'close:rina', cut: true, face: { rina: 'soft' } },
        { say: 'rina', text: "Nobody's ever tried forty-seven times for me.", shot: 'close:rina', face: { rina: 'tearyhappy' } },
        { say: 'aki', text: 'So… is that a yes?', shot: 'close:aki', cut: true, face: { aki: 'hopeful' } },
        { say: 'rina', cliff: true, text: 'Ask me again. Properly. No rewinds.', shot: 'close:rina', cut: true, face: { rina: 'determined' }, punch: true },
        { hold: 1.2, shot: 'close:aki', cut: true, face: { aki: 'shocked' }, label: 'NO REWINDS' },
      ],
    },
    // ── the walk home: attempt 48, no rewinds
    {
      id: 'park', set: 'park', mood: 'sunset',
      counter: { label: C, text: 'LOCKED' },
      actors: { aki: { x: -2.4, z: 0.6 }, rina: { x: -1.6, z: 0.6 } },
      beats: [
        { say: 'narrator', text: 'The walk home. No rewinds allowed. Your hands were shaking.', shot: 'wide', move: { aki: { x: -0.45, z: 0.6, dur: 2.4 }, rina: { x: 0.45, z: 0.6, dur: 2.4 } }, face: { aki: 'nervous', rina: 'soft' }, label: 'ATTEMPT 48' },
        { say: 'aki', text: 'Rina. I… you… the latte… I mean—', shot: 'close:aki', cut: true, face: { aki: 'nervous' }, act: { aki: 'shake' } },
        { say: 'aki', text: "I like you. A lot. That's it. That's the whole thing.", shot: 'close:aki', face: { aki: 'determined' }, punch: true },
        { say: 'narrator', text: 'It was the worst one yet. You did not rewind.', shot: 'two', cut: true, face: { aki: 'crushed', rina: 'soft' } },
        { say: 'rina', text: 'Yes.', shot: 'close:rina', cut: true, face: { rina: 'smitten' }, punch: true },
        { say: 'aki', text: 'Yes?', shot: 'close:aki', cut: true, face: { aki: 'stunned' }, act: { aki: 'hop' } },
        { say: 'rina', text: 'Yes. Forty-eight was perfect.', shot: 'two', face: { rina: 'happy', aki: 'smitten' }, counter: { label: 'YES', text: '×1' } },
        { say: 'rina', text: 'Are you going to rewind just to hear me say it again?', shot: 'close:rina', cut: true, face: { rina: 'smug' } },
        { hold: 1.0, shot: 'wide', cut: true, rewind: true, face: { aki: 'grin' } },
        { say: 'rina', text: 'Yes.', shot: 'close:rina', cut: true, face: { rina: 'laugh' }, counter: { text: '×2' } },
        { hold: 1.0, shot: 'wide', cut: true, rewind: true },
        { say: 'rina', text: "Yes! Okay. That's enough.", shot: 'close:rina', cut: true, face: { rina: 'laugh' }, counter: { text: '×3' } },
        { say: 'narrator', text: 'It was not enough. This is your forty-ninth time hearing her say yes.', shot: 'two', cut: true, face: { aki: 'smitten', rina: 'smitten' }, counter: { text: '×49' } },
        { hold: 3.0, shot: 'two', endCard: { line: 'Follow for more "What if" stories', next: 'FOLLOW ♡' } },
      ],
    },
  ],
};
