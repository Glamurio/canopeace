import sfxDefault from '../data/sfx.json'
import { attachMusic } from './beat.js'

const store = {
  get(k, d) { try { const v = localStorage.getItem('insanigrove.' + k); return v === null ? d : JSON.parse(v) } catch { return d } },
  set(k, v) { try { localStorage.setItem('insanigrove.' + k, JSON.stringify(v)) } catch { /* storage unavailable */ } },
}
export const settings = {
  music: store.get('music', 0.5),
  sound: store.get('sound', 0.6),
  save() { store.set('music', this.music); store.set('sound', this.sound) },
}
export { store }

export const MUSIC = {
  src: '/music/blippy-trance.mp3',
  credit: 'Music "Blippy Trance" by Kevin MacLeod (incompetech.com), licensed under Creative Commons By Attribution 4.0 (creativecommons.org/licenses/by/4.0)',
}

let music = null
export function startMusic() {
  if (!music) {
    music = new Audio(MUSIC.src); music.loop = true; attachMusic(music)
  }
  music.volume = settings.music
  if (settings.music > 0) music.play().catch(() => {})
  return music
}
let held = false   // paused by the options menu
export function pauseMusic() { held = true; music?.pause() }
export function resumeMusic() { held = false; if (music && settings.music > 0) music.play().catch(() => {}) }
export function setMusicVolume(v) {
  settings.music = v; settings.save()
  if (music) { music.volume = v; if (v > 0 && music.paused && !held) music.play().catch(() => {}); if (v === 0) music.pause() }
}
export function setSoundVolume(v) { settings.sound = v; settings.save() }

let sfx = sfxDefault
/** the sound editor swaps the map live */
export function setSfxMap(m) { sfx = m; for (const k in pool) delete pool[k] }
const pool = {}
export function play(event, vol = 1) {
  const s = sfx[event]; if (!s || settings.sound <= 0) return
  const a = (pool[event] ??= new Audio('/' + s.file + (s.rev ? '?v=' + s.rev : ''))).cloneNode()
  a.volume = Math.min(1, vol * (s.vol ?? 1) * settings.sound); a.playbackRate = 0.94 + Math.random() * 0.12
  a.play().catch(() => {})
}
