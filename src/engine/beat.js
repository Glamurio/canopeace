// Beat clock. Blippy Trance (Kevin MacLeod) analysed offline: 100 BPM on an exact grid,
// first beat at 0.035 s, 120 s = 200 beats, so the loop stays on-grid forever.
export const TRACK = { bpm: 100, offset: 0.035 }
const SPB = 60 / TRACK.bpm

let audioEl = null
export function attachMusic(el) { audioEl = el }

/** Current position in beats (float). Uses the music clock when it is playing, else a free-running clock at the same tempo. */
export function beatNow() {
  if (audioEl && !audioEl.paused) return (audioEl.currentTime - TRACK.offset) / SPB
  return (performance.now() / 1000) / SPB
}

/**
 * Two-frame groove: returns 0 (rest) or 1 (squash). No tweening: a hard swap.
 * 'beat'  - bop on every beat (down for the first half of the beat)
 * 'two'   - bop on every other beat (big, heavy trees)
 * 'off'   - bop on the off-beat (alternating neighbours look livelier)
 */
export function grooveFrame(beat, groove) {
  const b = Math.floor(beat), half = beat - b < 0.5
  if (groove === 'two') return b % 2 === 0 && half ? 1 : 0
  if (groove === 'off') return half ? 0 : 1
  return half ? 1 : 0
}
