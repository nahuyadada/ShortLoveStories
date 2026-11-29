// Visual test: reference style (owner's TikTok reference) with jointed 2D characters in the 3D hallway.
// "You" narration in short present-tense sentences; vocal effects are narrated, never played;
// one-word pop captions; a new camera angle every 2-3 s; striped frame. Not a story.
const MIKA = { rig: 2, hair: 'long', hairColor: '#3B2A22', top: '#F2A7B5', bottom: '#4A5678', clip: '#F2C14E' };
const DAI = { rig: 2, hair: 'messy', hairColor: '#2C2230', top: '#5B7DB1', bottom: '#3E4A5E' };
const N = 'narrator';
export default {
  id: '_rig2-test',
  title: 'Thin Walls · style test',
  screenTitle: 'What If Your Crush Lived Next Door?',
  captions: 'pop',
  frame: 'stripes',
  voices: { narrator: { kokoro: 'am_liam' }, mika: { kokoro: 'af_nova' }, dai: { kokoro: 'am_fenrir' } },
  cast: { mika: { name: 'Mika', kit: MIKA }, dai: { name: 'Daichi', kit: DAI } },
  speakers: { narrator: 'Narrator', mika: 'Mika', dai: 'Daichi' },
  colors: { mika: '#E0566F', dai: '#5B7DB1' },
  story: [
    {
      id: 'hall', set: 'hallway', mood: 'lamp',
      actors: { dai: { x: -0.55, z: 0.1, facing: -1 }, mika: { x: -1.7, z: -2.7, facing: 0 } },
      beats: [
        { say: N, text: 'There is a box in your hands.', shot: 'ecu:dai', cut: true, pose: { dai: 'hold' }, item: { dai: 'box' }, face: { dai: 'deadpan' } },
        { say: N, text: 'It is not yours.', shot: 'high:dai', cut: true, dutch: -8, pop: { text: 'MIKA · 4B', x: 560, y: 380, color: '#FFFFFF' } },
        { say: N, text: 'It belongs to the girl next door.', shot: 'door4B', cut: true, face: { dai: 'nervous' } },
        { say: N, text: 'You have said exactly one word to her. Hi.', shot: 'close:dai', cut: true, pop: { text: '1 WORD', x: 640, y: 60 } },
        { say: N, text: 'You knock.', shot: 'low:dai', cut: true, act: { dai: 'knock' }, pose: { dai: 'stand' }, item: { dai: null } },
        { hold: 0.9, shot: 'door4B', cut: true, pop: { text: 'KNOCK KNOCK', x: 120, y: 90, color: '#FFFFFF' } },
        { say: N, text: 'Nothing.', shot: 'ecu:dai', cut: true, dutch: 6, face: { dai: 'sweat' }, pose: { dai: 'hold' }, item: { dai: 'box' } },
        { say: N, text: 'Then the door opens.', shot: 'door4B', cut: true, door: { id: '4B', dur: 0.6 }, move: { mika: { x: -1.6, z: -0.35, dur: 1.1, delay: 0.35 } }, face: { mika: 'squint' }, sfx: { name: 'steps', delay: 0.4, volume: 0.5 } },
        { say: 'mika', text: 'Hi?', shot: 'close:mika', cut: true, face: { mika: 'squint' }, facing: { mika: 1 } },
        { say: N, text: 'She looks like she just woke up. It is four PM.', shot: 'ecu:mika', cut: true, pop: { text: '4:00 PM', x: 660, y: 70 } },
        { say: 'dai', text: 'Your package came to my door.', shot: 'two', cut: true, facing: { mika: 1, dai: -1 }, face: { dai: 'nervous', mika: 'neutral' } },
        { say: N, text: 'She looks at the box. Then at you.', shot: 'close:mika', cut: true, face: { mika: 'ahh' } },
        { say: N, text: 'Then she sneezes. Right on the box.', shot: 'two', cut: true, act: { mika: { kind: 'sneeze', delay: 0.5 }, dai: { kind: 'flinch', delay: 1.1 } } },
        { say: N, text: 'You do not move. You are a professional.', shot: 'ecu:dai', cut: true, dutch: -6, face: { dai: 'deadpan', mika: 'sneeze' } },
        { say: 'mika', text: 'Oh no. Sorry. Allergies.', shot: 'close:mika', cut: true, act: { mika: 'facepalm' }, face: { mika: 'blush' } },
        { say: N, text: 'She takes the box. She laughs. Very quietly.', shot: 'two', cut: true, item: { dai: null, mika: 'box' }, pose: { dai: 'stand', mika: 'hold' }, face: { mika: 'laugh', dai: 'happy' } },
        { say: N, text: 'Then the door closes.', shot: 'door4B', cut: true, move: { mika: { x: -1.7, z: -3.0, dur: 0.9 } }, door: { id: '4B', open: 0, dur: 0.4, delay: 0.95 }, face: { dai: 'neutral' } },
        { say: N, text: 'You stand there. You do not know why.', shot: 'high:dai', cut: true, face: { dai: 'smitten', mika: 'smitten' }, facing: { mika: 0 } },
        { say: N, text: 'Then, through the wall, you hear her.', shot: 'close:dai', cut: true, dutch: 5, face: { dai: 'stunned' } },
        { say: 'mika', text: 'He was so cute.', shot: 'ecu:dai', cut: true, punch: true, face: { dai: 'shocked' }, inset: { shot: 'room4B', label: 'BEHIND THE DOOR', side: 'left' } },
        { say: N, text: 'The walls here are very thin.', shot: 'wide', cut: true, pop: { text: 'THIN WALLS', x: 330, y: 70, size: 64 }, face: { dai: 'blush' }, cliff: true },
      ],
    },
  ],
};
