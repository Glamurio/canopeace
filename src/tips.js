// Tips: one short sentence with a picture, shown once ever, the first time something matters.
const TIPS = {
  seed: ['/art/icons/tree-house_8229606.png', 'Buy a Mystery Seed. It could become any tree.'],
  water: ['/art/tools/watering-can.png', 'Hold the watering can on your sprout. It only grows once it had a drink.'],
  sap: ['/art/ui/sap.png', 'Trees drop sap. Move over it to pick it up.'],
  thirsty: ['/art/icons/water.png', 'A water drop means thirsty. Give that plant some water.'],
  cold: ['/art/icons/tempcold.png', 'This plant is too cold. It loses health until the air warms up.'],
  hot: ['/art/icons/temphot.png', 'This plant is too hot. Lots of water keeps it cool.'],
  weed: ['/art/weeds/dandelion.png', 'Weeds stop young plants from growing. Pull them out with the glove.'],
  mistletoe: ['/art/weeds/mistletoe.png', 'Mistletoe steals from its tree. Pull it off with the glove.'],
  dead: ['/art/tools/axe.png', 'This plant died. Fell it with the axe to make room.'],
  wood: ['/art/icons/wood.png', 'You keep wood forever. Spend it on new biomes in the main menu.'],
  mulch: ['/art/tools/mulch.png', 'The mulch tool is full. Use it on a tree to keep its soil wet.'],
  friend: ['/art/friends/wormy.png', 'Your first fully grown tree! Now a friend can move in. Pick one on the right.'],
}
const SECONDS = 9
export function createTips({ box, store, play, paused }) {
  let seen = new Set(store.get('tips', [])), queue = [], open = null, left = 0, gap = 0
  const hide = () => { open = null; box.hidden = true; gap = 1.5 }
  box.onclick = hide
  return {
    show(id) { if (seen.has(id) || queue.includes(id)) return; queue.push(id) },
    hide() { queue = []; hide() },
    reset() { seen = new Set(); store.set('tips', []) },
    tick(dt) {
      if (paused()) return
      if (open) { if ((left -= dt) <= 0) hide(); return }
      if ((gap -= dt) > 0 || !queue.length) return
      open = queue.shift(); seen.add(open); store.set('tips', [...seen]); left = SECONDS
      const [img, text] = TIPS[open]
      box.innerHTML = `<img src="${img}" alt=""><span>${text}</span>`; box.hidden = false; play('tip.show')
    },
  }
}
