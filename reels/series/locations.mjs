// Love Story Reels · "Room 402 & 403" — shared recurring locations and lighting presets.
// Location ids match reels/story/worldbuilding/locations/<id>.md. An episode scene says
// `location: 'laundry-room'` (optionally `lighting: 'morning'`); the builder resolves the engine set + mood.
// Marks are standard blocking (x, z; y raises someone onto a bench or bed) so every episode stages alike.

export const lighting = {
  dorm_night: 'dormnight',   // dorm rooms after dark: warm desk lamps, rain on the window
  fluorescent: 'fluoro',     // hallway / basement at night: cool white tubes
  morning: 'morning',        // early light in the dorm
  lecture_day: 'day',        // lecture hall
  rainy_night: 'rainnight',  // outdoors in the rain
  flashback: 'sepia',
};

export const locations = {
  'lecture-hall': {
    set: 'classroom', lighting: 'lecture_day',
    marks: { seatL: { x: -0.6, z: 0.5 }, seatR: { x: 0.35, z: 0.5 }, aisle: { x: 2.6, z: 0.2 }, door: { x: 4.6, z: -1.2 } },
  },
  'hallway-floor4': {
    set: 'dormhall', lighting: 'fluorescent',
    // shots: wide, both (402 + 403), d402, d403, gift (the floor at 402), end (rainy window)
    marks: { d402: { x: -1.5, z: -1.25 }, d403: { x: 1.5, z: -1.25 }, mid: { x: 0, z: -1.0 }, in402: { x: -1.5, z: -2.6 }, in403: { x: 1.5, z: -2.6 }, stairs: { x: 6.6, z: -0.6 }, left: { x: -3.2, z: -0.9 } },
  },
  'room-402': {
    set: 'rooms', lighting: 'dorm_night',
    // the 402 | 403 cutaway. shots: wide (both rooms), left (402), right (403), deskL, deskR, mug, wall, ceiling
    marks: { e402: { x: -2.6, z: -1.2 }, eWall: { x: -0.55, z: -1.0 }, eDesk: { x: -1.75, z: -1.5 }, eBed: { x: -4.65, z: -1.2, y: 0.32 }, m403: { x: 2.6, z: -1.2 }, mWall: { x: 0.55, z: -1.0 }, mDesk: { x: 1.75, z: -1.5 } },
  },
  'room-403': {
    set: 'rooms', lighting: 'dorm_night',
    marks: { m403: { x: 2.6, z: -1.2 }, mWall: { x: 0.55, z: -1.0 }, mDesk: { x: 1.75, z: -1.5 }, mBed: { x: 4.65, z: -1.2, y: 0.32 }, e402: { x: -2.6, z: -1.2 }, eWall: { x: -0.55, z: -1.0 } },
  },
  'room-211': { // Ethan's old room (Ep 1 only): same building, the left half of the cutaway with its own number
    set: 'rooms', lighting: 'dorm_night',
    marks: { e211: { x: -2.6, z: -1.2 }, eDesk: { x: -1.75, z: -1.5 } },
  },
  'laundry-room': {
    set: 'laundry', lighting: 'fluorescent',
    // shots: wide, bench, machines, dryer, window
    marks: { benchL: { x: -1.5, z: -0.82, y: 0.3 }, benchR: { x: -0.35, z: -0.82, y: 0.3 }, washer: { x: -2.9, z: -1.35 }, mid: { x: 0.4, z: -0.6 }, door: { x: 5.4, z: 0.2 } },
  },
  'campus-library': { set: 'study', lighting: 'lecture_day', marks: { a: { x: -0.5, z: 0.2 }, b: { x: 0.5, z: 0.2 } } },
  'dorm-rooftop': { set: 'rooftop', lighting: 'rainy_night', marks: { a: { x: -0.5, z: 0.2 }, b: { x: 0.5, z: 0.2 } } },
  'rainy-quad': { set: 'riverside', lighting: 'rainy_night', marks: { a: { x: -0.5, z: 0.2 }, b: { x: 0.5, z: 0.2 } } },
};

export default { lighting, locations };
