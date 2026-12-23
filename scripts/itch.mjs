// Build the game and upload it to itch.io with butler (https://itch.io/docs/butler/).
//
//   npm run itch            build, check and push to the target below
//   npm run itch -- --dry   build and checks only, no upload
//
// Target: "user/game:channel" in package.json under "itch.target", or the environment variable ITCH_TARGET.
// Sign in once with `butler login`, or set BUTLER_API_KEY (itch.io > Settings > API keys).
import { execSync, spawnSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const json = (f) => JSON.parse(readFileSync(f, 'utf8')), win = process.platform === 'win32'
const pkg = json('package.json'), target = process.env.ITCH_TARGET || pkg.itch?.target, dry = process.argv.includes('--dry')
const fail = (msg) => { console.error(`\nStopped. ${msg}`); process.exit(1) }

if (!dry && !/^[\w-]+\/[\w-]+:[\w-]+$/.test(target ?? '')) fail('No itch target. Set "itch": { "target": "user/game:html5" } in package.json.')

console.log('Building')
execSync('npm run build', { stdio: 'inherit' })

const files = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? files(p) : [p] })
const all = files('dist'), mb = all.reduce((n, p) => n + statSync(p).size, 0) / 1048576
console.log(`dist has ${all.length} files, ${mb.toFixed(1)} MB`)
if (!existsSync('dist/index.html')) fail('dist/index.html is missing after the build.')
if (all.length > 1000) fail('itch.io takes at most 1000 files for a browser game.')
if (mb > 500) fail('itch.io takes at most 500 MB for a browser game.')

// everything the sound and music maps point to has to be there, or the game would be silent
const { slots, tracks } = json('src/data/music.json'), sfx = json('src/data/sfx.json')
const need = [...Object.values(slots).map((s) => tracks[s.track]?.file), ...Object.values(sfx).map((s) => s?.file)].filter(Boolean)
const gone = [...new Set(need)].filter((f) => !existsSync(join('dist', f)))
if (gone.length) fail(`These files are missing: ${gone.join(', ')}. Songs have to be committed in public/music.`)

if (dry) { console.log('All checks passed. Nothing was uploaded. Look at it with npm run preview.'); process.exit(0) }

if (spawnSync('butler', ['version'], { shell: win }).status !== 0) fail('butler was not found. Install it from https://itchio.itch.io/butler and add it to your PATH.')
console.log(`Pushing dist to ${target} as version ${pkg.version}`)
if (spawnSync('butler', ['push', 'dist', target, '--userversion', pkg.version], { stdio: 'inherit', shell: win }).status !== 0) fail('butler could not push. If it says you are not signed in, run butler login.')
console.log(`Uploaded to https://${target.split('/')[0]}.itch.io/${target.split('/')[1].split(':')[0]}`)
