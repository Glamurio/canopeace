# Releasing on itch.io

Works like DeadNet. There are two ways, use whichever you like.

## One-time setup

1. On itch.io, create the game page and set **Kind of project** to HTML. This guide assumes `glamurio.itch.io/canopeace`. If the address is different, change `itch.target` in `package.json`.
2. Get an API key at itch.io > Settings > API keys.

**For releases through GitHub**

3. Create a repository on GitHub and push this folder to it.
   ```
   git remote add origin https://github.com/Glamurio/canopeace.git
   git push -u origin main
   ```
   In a public repository anyone can download the art, songs and sounds. Private is the safer choice until you have read those licences.
4. In the repository, open Settings > Secrets and variables > Actions.
   - Secrets: `BUTLER_API_KEY`, your API key.
   - Variables: `ITCH_GAME`, the page as user/game, for example `glamurio/canopeace`.

**For releases from your PC**

3. Install [butler](https://itchio.itch.io/butler), add it to your PATH and run `butler login` once.

## Every release

Commit your work first.

| Way | Command |
|---|---|
| GitHub | `npm version patch && git push --follow-tags` |
| Your PC | `npm version patch`, then `npm run itch` |
| Only check, no upload | `npm run itch -- --dry` |

`npm version patch` raises the version number and makes the tag that starts the GitHub release. You can also start it by hand in the Actions tab. The checks stop a release when a song or sound is missing, or when there are too many files for itch.io.

## Settings on the itch.io page

- After the first upload, tick **This file will be played in the browser** at the `html5` upload.
- **Viewport:** 1280 x 720. Tick **Fullscreen button**.
- **Mobile friendly:** the layout fits phones, but it has not been played on a real one yet. Leave it off until then.
- **Visibility:** Draft or Restricted while you test.

## Good to know

- Only the game goes online. The asset lab and the sound editor stay on your PC.
- Saves live in the browser, separately for each site. A save from your PC does not show up on itch.io.
- New songs land in `public/music` by themselves. Commit them, or the release stops.
- In files loaded by the game, write `art/...` and never `/art/...`. itch.io runs the game from a subfolder.
