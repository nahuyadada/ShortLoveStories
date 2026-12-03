// Love Story Reels · "Room 402 & 403" — the locked Season 1 cast (2 on-screen leads only).
// Every episode imports this file. Never redefine, restyle or re-voice a character in an episode:
// tools/build-episode.mjs refuses an episode whose cast or voices differ from this file.
//
// Character ids match reels/story/characters/<id>.md (story-skills). Outfit variants are separate entries
// with `as: '<speaker id>'` (same person, same voice, same hair). Everyone else in Season 1 is off-screen
// (texts, phone calls, mentions).
//
// Voices: owner-approved Kokoro bases only. VoxCPM2 clones each from the locked ~9 s reference clip in
// reels/series/voices/<kokoro>.wav, with the locked seed below.

// ---- looks ----
const ETHAN = { body: 'tall', hair: 'messy', hairColor: '#3A2E2A', outfit: '#E8E4DC', jacket: '#3E4A5E', pants: '#3A3F46', socks: '#E8E4DC' };
const MAYA = { body: 'tall', hair: 'long', hairColor: '#6B3F2A', clip: '#F2C14E', outfit: '#F2B8A0', pants: '#5B6F8C', socks: '#F4F1E8' };
const HOODIE = { ...MAYA, outfit: '#9FB4C8', mitts: true, pants: '#2A2433' }; // oversized hoodie, sleeves over her hands

export const cast = {
  ethan: { name: 'Ethan', kit: ETHAN },                                             // navy zip-up jacket over a white tee
  ethantee: { name: 'Ethan (no jacket)', as: 'ethan', kit: { ...ETHAN, jacket: undefined } },
  ethansit: { name: 'Ethan (sitting)', as: 'ethan', kit: { ...ETHAN, sit: true } },
  ethansittee: { name: 'Ethan (sitting, no jacket)', as: 'ethan', kit: { ...ETHAN, jacket: undefined, sit: true } },
  maya: { name: 'Maya', kit: MAYA },                                                 // class: peach sweater, yellow hair clip
  mayahoodie: { name: 'Maya (hoodie)', as: 'maya', kit: HOODIE },                    // midnight: oversized hoodie
  mayasit: { name: 'Maya (hoodie, sitting)', as: 'maya', kit: { ...HOODIE, sit: true } },
  mayasitjacket: { name: "Maya (sitting, Ethan's jacket on her lap)", as: 'maya', kit: { ...HOODIE, sit: true, blanket: '#3E4A5E' } },
};

// speaker id -> voice. narrator = Ethan's thoughts (italic captions, his POV).
export const voices = {
  narrator: { kokoro: 'am_liam', seed: 111 },
  ethan: { kokoro: 'am_liam', seed: 111 },
  maya: { kokoro: 'af_heart', seed: 222 },
};

export const speakers = { narrator: 'Ethan', ethan: 'Ethan', maya: 'Maya' };
export const colors = { narrator: '#3E4A5E', ethan: '#3E4A5E', maya: '#D9677F' };
export const thoughts = ['narrator'];

export const channel = {
  name: 'Love Story Reels',
  series: 'Room 402 & 403',
  handle: '@LoveStoryReels', // watermark text; change here once the channel handle is final
};

export default { cast, voices, speakers, colors, thoughts, channel };
