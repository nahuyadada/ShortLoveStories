// Love Story Reels · "Open Until 10:15" — the locked recurring cast.
// Every episode imports this file. Never redefine, restyle or re-voice a character in an episode:
// tools/build-episode.mjs refuses an episode whose cast or voices differ from this file.
//
// Character ids match reels/story/characters/<id>.md (story-skills). Outfit variants are separate
// entries with `as: '<speaker id>'` (same person, same voice, same hair and colours).
//
// Voices: owner-approved Kokoro bases only (male am_adam, am_fenrir, am_liam; female af_bella,
// af_heart, af_nova, bf_emma; af_nicole only when a character needs it). VoxCPM2 clones each one from
// the locked ~9 s reference clip in reels/series/voices/<kokoro>.wav, with the locked seed below.

const PLUM = '#2A2433';

// ---- looks (hair colour is the identity; the builder checks variants keep it) ----
const REN = { body: 'tall', hair: 'messy', hairColor: '#1E1A22', outfit: '#3A3F46', apron: '#2F5D50', pants: '#2A2433' };
const HANA = { body: 'tall', hair: 'long', hairColor: '#5A3A2A', outfit: '#3FA39A', jacket: '#EFE3CC', mitts: true, pants: '#3FA39A', socks: '#F4F1E8' };
const MINA = { body: 'tall', hair: 'messy', hairColor: '#C8323F', outfit: '#2A2433', jacket: '#D9A03A', clip: '#F2C14E', pants: '#3A3F46' };
const KENJI = { body: 'tall', hair: 'messy', hairColor: '#B08860', glasses: true, outfit: '#9FB4C8', apron: '#C9A27A', pants: '#3E4A5E' };
const SATO = { body: 'tall', hair: 'buzz', hairColor: '#E8E4DC', glasses: true, outfit: '#F4F1E8', jacket: '#8A5A3B', pants: '#5B5266', socks: '#5B5266' };

export const cast = {
  ren: { name: 'Ren', kit: REN },
  rencoat: { name: 'Ren (coat)', as: 'ren', kit: { ...REN, apron: undefined, jacket: '#1F2229' } },
  rencoatwet: { name: 'Ren (coat, soaked shoulder)', as: 'ren', kit: { ...REN, apron: undefined, jacket: '#1F2229', wet: 'left' } },
  hana: { name: 'Hana', kit: HANA },
  hanasit: { name: 'Hana (sitting)', as: 'hana', kit: { ...HANA, sit: true } },
  hanarain: { name: 'Hana (raincoat)', as: 'hana', kit: { ...HANA, jacket: '#F2C14E' } },
  hanasitrain: { name: 'Hana (raincoat, sitting)', as: 'hana', kit: { ...HANA, jacket: '#F2C14E', sit: true } },
  mina: { name: 'Mina', kit: MINA },
  kenji: { name: 'Kenji', kit: KENJI },
  sato: { name: 'Mr. Sato', kit: SATO },
  satosit: { name: 'Mr. Sato (sitting)', as: 'sato', kit: { ...SATO, sit: true } },
  // walk-ons (no story-skills file; one scene only)
  customer: { name: 'Customer', kit: { body: 'tall', hair: 'long', hairColor: '#8A6A4A', outfit: '#B8876A', pants: '#3E4A5E', clip: '#9FD3F2' } },
};

// speaker id -> voice. narrator = Hana's inner voice (italic captions); renthought = Ren's inner voice (Dual-POV only).
export const voices = {
  narrator: { kokoro: 'af_heart', seed: 202 },
  hana: { kokoro: 'af_heart', seed: 202 },
  ren: { kokoro: 'am_fenrir', seed: 101 },
  renthought: { kokoro: 'am_fenrir', seed: 101 },
  mina: { kokoro: 'af_bella', seed: 303 },
  kenji: { kokoro: 'am_liam', seed: 404 },
  sato: { kokoro: 'am_adam', seed: 505, pitch: -1.5 },
  customer: { kokoro: 'af_nova', seed: 606 },
};

// caption pills
export const speakers = { narrator: 'Hana', hana: 'Hana', ren: 'Ren', renthought: 'Ren', mina: 'Mina', kenji: 'Kenji', sato: 'Mr. Sato', customer: 'Customer' };
export const colors = { hana: '#2E8C84', narrator: '#2E8C84', ren: '#2F5D50', renthought: '#2F5D50', mina: '#C8323F', kenji: '#8A6A3A', sato: '#8A5A3B', customer: '#5B6F8C', plum: PLUM };
// inner voices: italic captions, no pill
export const thoughts = ['narrator', 'renthought'];

export const channel = {
  name: 'Love Story Reels',
  series: 'Open Until 10:15',
  handle: '@LoveStoryReels', // watermark text; change here once the channel handle is final
};

export default { cast, voices, speakers, colors, thoughts, channel };
