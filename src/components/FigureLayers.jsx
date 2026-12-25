import { useEffect, useRef, useState } from 'react'
import { asset } from '../lib/assets.js'
import { maskStyle } from '../lib/wardrobe.js'
import { pictureUrls, isLoaded, loadPictures } from '../lib/figurePictures.js'

/**
 * The stack of pictures of a figure and what it wears (lib/wardrobe.js
 * figureLayers, lib/shapes.js shapeLayers), for LumiFigure and ShapeFigure.
 *
 * Always whole: while a picture of a new mood, figure or thing to wear is
 * still loading, the last whole drawing stays; on the very first one the
 * figure stands there undressed until its clothes are here (it used to be
 * drawn with holes, a hat and a scarf without a head). The same when one of
 * the pictures cannot be reached.
 */
export default function FigureLayers({ layers, scale = 1 }) {
  const urls = pictureUrls(layers)
  const sig = urls.join('|')
  const ready = isLoaded(urls)
  const [failed, setFailed] = useState(null)   // the set that could not be loaded
  const [, redraw] = useState(0)
  const whole = useRef(null)
  useEffect(() => {
    if (ready) { whole.current = { layers, scale }; return }
    let live = true
    loadPictures(urls).then(ok => {
      if (!live) return
      if (ok) redraw(n => n + 1)
      else setFailed(sig)
    })
    return () => { live = false }
  }, [sig, ready]) // eslint-disable-line react-hooks/exhaustive-deps

  const bare = () => ({ layers: [{ kind: 'pose', src: layers.find(l => l.kind === 'pose').src }], scale })
  const show = ready ? { layers, scale } : (failed !== sig && whole.current) || bare()
  return (
    <span style={{ position: 'absolute', inset: 0, ...(show.scale < 1 ? { transform: `scale(${show.scale})`, transformOrigin: '50% 100%' } : null) }}>
      {show.layers.map((l, i) => l.kind === 'pose'
        ? <img key={i} src={asset(l.src)} alt="" draggable={false} decoding="sync"
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', maxWidth: 'none', objectFit: 'contain', clipPath: l.clip ?? undefined, filter: l.filter, ...maskStyle(l.mask && asset(l.mask)) }} />
        : <img key={l.id} src={asset(l.src)} alt="" draggable={false} decoding="sync" data-wear={l.over || l.part ? undefined : l.id}
            style={{ position: 'absolute', left: l.left, top: l.top, width: l.size, height: l.h ?? l.size, maxWidth: 'none', transform: `rotate(${l.rot}deg)`, transformOrigin: l.origin, clipPath: l.clip ?? undefined, filter: l.filter }} />)}
    </span>
  )
}
