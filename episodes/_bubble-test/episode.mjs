// Visual test: speech bubbles for character lines + narrator subtitles (captions: 'both'). Reuses 006 voices.
import base from '../006-one-wish/episode.mjs';
export default { ...base, id: '_bubble-test', captions: 'both', music: {}, story: base.story.filter((s) => s.id === 'door' || s.id === 'class1') };
