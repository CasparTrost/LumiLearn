import { asset } from './assets.js'
import { figureLayers } from './wardrobe.js'
import { shapeLayers, CHICK, SHAPE_POSE_IDS } from './shapes.js'

/**
 * The pictures a dressed Lumi is made of, loaded before they are shown.
 *
 * A dressed figure is a stack of pictures (the body, painted clothes, a
 * mask that hides the body under a painted skirt). Drawn while some of them
 * were still on their way, the stack had holes: right after the child had
 * chosen another figure there was a hat, a scarf and a pair of wings, and
 * no head between them. components/FigureLayers.jsx keeps the last whole
 * picture until every piece of the next one is here.
 *
 * The loaded pictures are kept (`have` holds on to them), so the browser
 * does not throw them out and the next change of mood is immediate.
 */
const canLoad = typeof Image !== 'undefined'
const have = new Map()     // address → the picture
const asked = new Map()    // address → a promise: did it load?

export const pictureUrls = layers => layers.flatMap(l => (l.mask ? [asset(l.src), asset(l.mask)] : [asset(l.src)]))
/** Are all these pictures here? (Without a browser there is nothing to wait for.) */
export const isLoaded = urls => !canLoad || urls.every(u => have.has(u))

function load(url) {
  if (!canLoad || have.has(url)) return Promise.resolve(true)
  if (!asked.has(url)) {
    asked.set(url, new Promise(done => {
      const im = new Image()
      im.onload = () => {
        const here = () => { have.set(url, im); done(true) }
        // (unpacked as well, so it is painted at once)
        if (im.decode) im.decode().then(here, here)
        else here()
      }
      // not reached: asked again the next time it is needed
      im.onerror = () => { asked.delete(url); done(false) }
      im.src = url
    }))
  }
  return asked.get(url)
}
/** Loads them; true once all are here, false if one could not be reached. */
export const loadPictures = urls => Promise.all(urls.map(load)).then(all => all.every(Boolean))

/** A figure in what it will wear, loaded ahead (the ring, before it is chosen). */
export function preloadFigure(id, outfit, poses = SHAPE_POSE_IDS) {
  if (!canLoad) return
  for (const pose of poses) {
    const { layers } = !id || id === CHICK ? figureLayers(pose, outfit) : shapeLayers(id, pose, outfit)
    // (the chick's own picture has no address in its layers: LumiFigure names it)
    loadPictures(pictureUrls(layers.map(l => (l.src ? l : { ...l, src: `sprites/emoji/custom/lumi-${pose}.webp` }))))
  }
}
