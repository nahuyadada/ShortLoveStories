// Visual test: jointed 2D characters (Rig2) in the 3D hallway set. Not a story.
const MIKA = { rig: 2, hair: 'long', hairColor: '#3B2A22', top: '#F2A7B5', bottom: '#4A5678', clip: '#F2C14E' };
const DAI = { rig: 2, hair: 'messy', hairColor: '#2C2230', top: '#5B7DB1', bottom: '#3E4A5E' };
export default {
  id: '_rig2-test',
  title: 'Thin Walls · movement test',
  screenTitle: 'Thin Walls',
  voices: { mika: { kokoro: 'af_nova' }, dai: { kokoro: 'am_fenrir' } },
  cast: { mika: { name: 'Mika', kit: MIKA }, dai: { name: 'Daichi', kit: DAI } },
  speakers: { mika: 'Mika', dai: 'Daichi' },
  colors: { mika: '#E0566F', dai: '#5B7DB1' },
  story: [
    {
      id: 'hall', set: 'hallway', mood: 'lamp',
      actors: { dai: { x: 4.6, z: 0.1, facing: -1 }, mika: { x: -1.7, z: -1.25, facing: 1, hidden: true } },
      beats: [
        { hold: 2.9, shot: 'wide', move: { dai: { x: -0.55, z: 0.1, dur: 2.7 } }, face: { dai: 'neutral' }, sfx: [{ name: 'steps', volume: 0.5 }, { name: 'steps', delay: 1.4, volume: 0.5 }] },
        { hold: 1.6, shot: 'door4B', cut: true, act: { dai: 'knock' }, facing: { dai: -1 }, face: { dai: 'nervous' } },
        { hold: 0.9, shot: 'door4B', door: { id: '4B' }, show: ['mika'], move: { mika: { x: -1.6, z: -0.15, dur: 0.7, delay: 0.2 } }, face: { mika: 'sleepy' } },
        { say: 'dai', text: 'Hey. Your package came to my door.', shot: 'two', cut: true, pose: { dai: 'hold' }, item: { dai: 'box' }, facing: { mika: 1, dai: -1 } },
        { say: 'mika', text: 'Ahh… ahh… CHOO!', shot: 'two', act: { mika: { kind: 'sneeze', delay: 0.5 }, dai: { kind: 'flinch', delay: 1.2 } }, face: { mika: 'ahh' }, faceDelay: 0 },
        { hold: 0.9, shot: 'close:dai', cut: true, face: { dai: 'shocked', mika: 'sneeze' }, pose: { dai: 'stand' }, item: { dai: null } },
        { say: 'mika', text: 'Oh. Hi. Sorry. Allergies.', shot: 'close:mika', cut: true, act: { mika: 'facepalm' }, facing: { mika: 0 }, face: { mika: 'blush' } },
        { hold: 1.0, shot: 'close:dai', cut: true, face: { dai: 'laugh' }, facing: { dai: 0 } },
        { hold: 1.7, shot: 'two', act: { dai: 'wave', mika: { kind: 'wave', delay: 0.5 } }, face: { dai: 'happy', mika: 'blush' }, facing: { mika: 1 } },
        { hold: 2.6, shot: 'wide', cut: true, move: { dai: { x: 1.7, z: 0.1, dur: 1.6 } }, face: { mika: 'smitten' }, sfx: { name: 'steps', volume: 0.5 } },
      ],
    },
  ],
};
