// Beat clock. Blippy Trance (Kevin MacLeod) analysed offline: 100 BPM on an exact grid,
// first beat at 0.035 s, 120 s = 200 beats, so the loop stays on-grid forever.
export const TRACK = { bpm: 100, offset: 0.035 }
const SPB = 60 / TRACK.bpm

let audioEl = null
export function attachMusic(el) { audioEl = el }

/** Current position in beats (float). Music clock when playing, else a free-running clock at the same tempo. */
export function beatNow() {
  if (audioEl && !audioEl.paused) return (audioEl.currentTime - TRACK.offset) / SPB
  return (performance.now() / 1000) / SPB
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
