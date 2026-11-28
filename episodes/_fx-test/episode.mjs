// Visual test for the fantasy toolkit (no voices). Not a real episode.
export default {
  id: '_fx-test',
  screenTitle: 'What if the contract knew when you lied?',
  voices: {},
  contract: { a: 'Ren', b: 'Aya', days: 30 },
  cast: {
    ren: { name: 'Ren', kit: { body: 'tall', hair: 'messy', hairColor: '#3B2A55', outfit: '#3D4F8C', tie: '#F2B92B' } },
    aya: { name: 'Aya', kit: { body: 'tall', hair: 'long', hairColor: '#2C2230', clip: '#B08CF0', outfit: '#3D4F8C', tie: '#B08CF0', skirt: true } },
    rencat: { name: 'Ren (cat)', kit: { body: 'cat', hairColor: '#3B2A55' } },
  },
  speakers: {},
  part1: [
    {
      id: 'magic', set: 'riverside', mood: 'magic',
      actors: { ren: { x: -0.6, z: 0.6 }, aya: { x: 0.6, z: 0.6 }, rencat: { x: -0.6, z: 0.6, hidden: true } },
      beats: [
        { hold: 2.0, shot: 'two', face: { ren: 'enchanted', aya: 'spellbound' }, string: { a: 'ren', b: 'aya' } },
        { hold: 2.0, shot: 'two', face: { ren: 'sneeze', aya: 'shocked' }, string: { a: 'ren', b: 'aya', fray: 0.7 } },
        { hold: 2.0, shot: 'two', hide: ['ren'], show: ['rencat'], face: { rencat: 'poofed', aya: 'shocked' }, string: false },
        { hold: 2.0, shot: 'close:rencat', face: { rencat: 'pouty' } },
      ],
    },
    {
      id: 'deal', set: 'classroom', mood: 'magic',
      actors: { ren: { x: -0.6, z: 0.6 }, aya: { x: 0.6, z: 0.6 } },
      beats: [
        { hold: 2.0, shot: 'two', overlay: 'contract' },
        { hold: 2.0, shot: 'two', overlay: 'contractGlow' },
        { hold: 1.5, shot: 'closeR', face: { aya: 'enchanted' } },
      ],
    },
  ],
};
