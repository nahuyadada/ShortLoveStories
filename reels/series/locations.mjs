// Love Story Reels · shared recurring locations and lighting presets.
// Location ids match reels/story/worldbuilding/locations/<id>.md (kebab-case there, same words here).
// An episode scene says `location: 'cafe-interior'` (and optionally `lighting: 'late_afternoon'`);
// the builder resolves it to an engine set (engine/stage.js) and a mood.

export const lighting = {
  warm_10pm: 'cafe',        // the cafe after dark: warm pendants, night window
  rainy_night: 'rainnight', // outdoors in the rain: cool blue, rain streaks
  late_afternoon: 'sunset', // golden hour
  flashback: 'sepia',       // memories (Dual-POV flashbacks)
};

export const locations = {
  'cafe-interior': {
    set: 'tomoshibi', lighting: 'warm_10pm',
    // set shots: wide, counter, booth, sign, clock, register, door, table (+ any actor shot: close:<id>, two:<a>,<b>, two)
    marks: { // standard blocking (x, z; y = raised: behind the counter on the duckboard, sitting on the booth bench or a chair)
      behindCounter: { x: 2.2, z: -2.35, y: 0.22 }, behindCounter2: { x: 3.3, z: -2.35, y: 0.22 }, register: { x: 1.35, z: -2.35, y: 0.22 },
      atCounter: { x: 2.0, z: -0.75 }, atCounter2: { x: 2.9, z: -0.75 },
      booth: { x: -4.45, z: -2.15, y: 0.42 }, boothAisle: { x: -3.3, z: -1.2 },
      satoChair: { x: -2.3, z: -2.1, y: 0.32 }, satoChair2: { x: -0.8, z: -2.1, y: 0.32 }, window: { x: -1.0, z: -1.3 },
      door: { x: -4.4, z: 0.6 }, floor: { x: 0, z: -0.6 }, floorL: { x: -0.6, z: -0.4 }, floorR: { x: 0.6, z: -0.4 },
    },
  },
  'rainy-street': {
    set: 'street', lighting: 'rainy_night',
    marks: { steps: { x: 1.55, z: -1.9 }, sign: { x: -1.1, z: -1.6 }, vending: { x: 3.6, z: -1.4 }, walkL: { x: -0.4, z: 0.2 }, walkR: { x: 0.4, z: 0.2 } },
  },
  'train-station': {
    set: 'platform', lighting: 'rainy_night',
    marks: { bench: { x: 2.2, z: -0.45 }, board: { x: -1.8, z: -0.4 }, edgeL: { x: -0.5, z: -0.9 }, edgeR: { x: 0.4, z: -0.9 } },
  },
  'hana-apartment': {
    set: 'bedroom', lighting: 'warm_10pm',
    marks: { floor: { x: 0, z: 0.2 } },
  },
};

export default { lighting, locations };
