// Beat clock. Every song's tempo and first beat were measured offline (src/data/music.json, editable in the sound editor).
// The bop follows whichever song is playing.
let track = { bpm: 100, offset: 0 }, audioEl = null
export function attachMusic(el, t) { audioEl = el; if (t) track = t }

/** Current position in beats (float). Music clock when playing, else a free-running clock at the same tempo. */
export function beatNow() {
  if (audioEl && !audioEl.paused) return (audioEl.currentTime - track.offset) * track.bpm / 60
  return (performance.now() / 1000) * track.bpm / 60
}

/**
 * Two strictly complementary phases (hard swap, no tween):
 * phase 0 is squashed during the first half of every beat, phase 1 during the second half.
 * So whenever a phase-0 tree is down, every phase-1 tree is up, and vice versa.
 */
export function grooveFrame(beat, phase) {
  const firstHalf = beat - Math.floor(beat) < 0.5
  return (firstHalf ? 1 : 0) ^ (phase & 1)
}
