import sfxDefault from '../data/sfx.json'
import musicMap from '../data/music.json'
import { attachMusic } from './beat.js'

try {                                                        // saves from the older names of the game move over once, the newest name first
  for (const old of ['canopals.', 'insanigrove.']) for (const k of Object.keys(localStorage)) if (k.startsWith(old)) {
    const n = 'canopeace.' + k.slice(old.length)
    if (localStorage.getItem(n) === null) localStorage.setItem(n, localStorage.getItem(k))
    localStorage.removeItem(k)
  }
} catch { /* storage unavailable */ }
const store = {
  get(k, d) { try { const v = localStorage.getItem('canopeace.' + k); return v === null ? d : JSON.parse(v) } catch { return d } },
  set(k, v) { try { localStorage.setItem('canopeace.' + k, JSON.stringify(v)) } catch { /* storage unavailable */ } },
}
export const settings = {
  music: store.get('music', 0.5),
  sound: store.get('sound', 0.6),
  save() { store.set('music', this.music); store.set('sound', this.sound) },
}
export { store }

/** Credits for every song that is used somewhere: one block per composer */
export function musicCredits() {
  const by = {}, site = { 'Kevin MacLeod': 'incompetech.com', 'Alexander Nakarada': 'creatorchords.com' }
  for (const s of Object.values(musicMap.slots)) { const t = musicMap.tracks[s.track]; if (t) (by[t.artist] ??= new Set()).add(`"${t.title}"`) }
  return Object.entries(by).map(([a, l]) => `${[...l].join(', ')} ${a}${site[a] ? ` (${site[a]})` : ''}\nLicensed under Creative Commons: By Attribution 4.0 License\nhttp://creativecommons.org/licenses/by/4.0/`).join('\n\n')
}

// ---------------- music: one slot plays at a time, slots fade into each other, a song picks up where it left off ----------------
const decks = new Map()                                      // song file -> { el, gain, goal, rate, vol }
let wanted = null, held = false
function deck(slot) {
  const s = musicMap.slots[slot], t = s && musicMap.tracks[s.track]; if (!t) return null
  let d = decks.get(s.track)
  if (!d) { const el = new Audio(t.file); el.loop = true; el.preload = 'auto'; d = { el, gain: 0, goal: 0, rate: 1, t }; decks.set(s.track, d) }
  d.vol = s.vol ?? 1
  return d
}
const setVol = (d) => { d.el.volume = Math.min(1, Math.max(0, d.gain * d.vol * settings.music)) }
function go(d) { if (settings.music > 0 && !held) d.el.play().catch(() => {}) }   // refused until the first click; retried below
/** fade over to a slot. restart = from the song's start point, else it carries on where it was */
export function playMusic(slot, { fade = 1.5, restart = false } = {}) {
  wanted = slot
  const d = deck(slot)
  for (const o of decks.values()) if (o !== d) { o.goal = 0; o.rate = 1 / Math.max(0.05, fade) }
  if (!d) return
  if (restart) { try { d.el.currentTime = d.t.start ?? 0 } catch { /* not loaded yet */ } }
  else if (!d.begun && d.t.start) d.el.currentTime = d.t.start
  d.begun = true; d.goal = 1; d.rate = 1 / Math.max(0.05, fade); attachMusic(d.el, d.t); setVol(d); go(d)
}
export function stopMusic(fade = 1) { wanted = null; for (const o of decks.values()) { o.goal = 0; o.rate = 1 / Math.max(0.05, fade) } }
/** load a song ahead of time so it starts on cue */
export function primeMusic(slot) { deck(slot) }
setInterval(() => {
  for (const d of decks.values()) {
    if (d.gain === d.goal) continue
    const s = d.rate * 0.05; d.gain = d.goal > d.gain ? Math.min(d.goal, d.gain + s) : Math.max(d.goal, d.gain - s)
    setVol(d); if (d.gain === 0) d.el.pause()
  }
}, 50)
const current = () => (wanted ? deck(wanted) : null)
addEventListener('pointerdown', () => { const d = current(); if (d?.el.paused) go(d) }, true)
export function pauseMusic() { held = true; for (const d of decks.values()) d.el.pause() }
export function resumeMusic() { held = false; const d = current(); if (d) go(d) }
export function setMusicVolume(v) {
  settings.music = v; settings.save()
  for (const d of decks.values()) setVol(d)
  const d = current(); if (d) { if (v > 0 && d.el.paused) go(d); if (v === 0) d.el.pause() }
}
export function setSoundVolume(v) { settings.sound = v; settings.save() }

let sfx = sfxDefault
/** the sound editor swaps the map live */
export function setSfxMap(m) { sfx = m; for (const k in pool) delete pool[k] }
const pool = {}, lastAt = {}
// in development the sound editor lists every sound the game plays, live, so any sound can be found by ear
const log = import.meta.env.DEV && 'BroadcastChannel' in window ? new BroadcastChannel('canopeace.sfx') : null
/** gap = shortest time in ms between two of the same sound (for swarms) */
export function play(event, vol = 1, gap = 0) {
  const s = sfx[event]; if (!s?.file || settings.sound <= 0) return
  if (gap) { const n = performance.now(); if (n - (lastAt[event] ?? -1e9) < gap) return; lastAt[event] = n }
  log?.postMessage({ event, source: s.source, t: Date.now() })
  const a = (pool[event] ??= new Audio(s.file + (s.rev ? '?v=' + s.rev : ''))).cloneNode()
  a.volume = Math.min(1, vol * (s.vol ?? 1) * settings.sound); a.playbackRate = event.startsWith('plague.') ? 1 : 0.94 + Math.random() * 0.12
  a.play().catch(() => {})
}
