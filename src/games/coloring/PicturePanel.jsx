import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { PxIcon } from '../../components/PixelUI.jsx'
import { Art } from '../../components/play/index.js'
import { pxButton, INK } from '../px.js'
import { tr } from '../../lib/lang.js'
import KeepButtons from './KeepButtons.jsx'

const btn = color => ({
  ...pxButton(color), color: INK, textShadow: 'none', minHeight: 48, padding: '4px 14px', fontSize: 16,
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6,
})
const heading = { fontFamily: 'var(--font-heading)', fontWeight: 700, fontSize: 18, color: INK, display: 'flex', alignItems: 'center', gap: 6 }

/**
 * The Mal-Atelier's pictures, in one place: the empty sheet and the pages to
 * colour (as themselves, not as words: the children choosing can't read),
 * and below them the wall with the child's finished pictures in frames. A
 * framed picture opens big and can be painted on.
 *
 * They used to be a row of emoji above the easel that ran off the right
 * edge without a sign that there was more, plus an album behind 💾.
 *
 * After the pages: the child's own pictures, and a tile to bring in a new
 * one with a grown-up (`onAdd`: the camera with a lock, as the parent area).
 * A picture from the wall can be saved and printed again (`linesOf(imgId)`:
 * its page without paint, to print only the lines).
 */
export default function PicturePanel({ images, current, sheetRatio, album, urls, linesOf, onPick, onAdd, onRemove, onContinue, onEmpty, onClose }) {
  const [viewing, setViewing] = useState(null)
  const canContinue = viewing?.paint && images.some(i => i.id === viewing.imgId)
  // Sideways the pages stand in a block beside the wall (in one long list
  // the wall was below the edge, out of sight), sized below
  const [vp, setVp] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }))
  useEffect(() => {
    const on = () => setVp({ w: window.innerWidth, h: window.innerHeight })
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  const wide = vp.w > vp.h
  const order = [
    ...images.map((_, i) => i).filter(i => !images[i].own).slice(0, 1),
    ...(onAdd ? ['add'] : []),
    ...images.map((_, i) => i).filter(i => images[i].own).reverse(),
    ...images.map((_, i) => i).filter(i => !images[i].own).slice(1),
  ]
  // Sideways: the biggest pages with which all of them are in sight, with
  // the wall at least WALL_MIN wide beside them (on a tablet held sideways
  // three rows of big pages left 14 of 25 below the edge and half the panel
  // an empty wall). Pages never thinner than THUMB_MIN; if they do not all
  // fit even so, as many rows as fit and the block scrolls.
  const WALL_MIN = 200, THUMB_MIN = 50
  const gridH = Math.min(vp.h, 900) - 2 * Math.min(16, vp.h * 0.03) - 20 - 56 - 2 * 8
  const panelW = Math.min(vp.w - 24, 820) - 20
  const gridW = panelW - 10 - WALL_MIN
  const rowH = r => Math.floor(Math.min(160, (gridH - 6 - (r - 1) * 8) / r))
  const blockW = (c, w) => c * w + (c - 1) * 8 + 12
  let rows = 3
  for (let r = 3; r <= 12; r++) {
    if (Math.floor(rowH(r) * sheetRatio) < THUMB_MIN) break
    rows = r
    if (blockW(Math.ceil(order.length / r), Math.floor(rowH(r) * sheetRatio)) <= gridW) break
  }
  const thumbH = rowH(rows)
  const thumbW = Math.floor(thumbH * sheetRatio)
  const cols = Math.max(3, Math.min(Math.ceil(order.length / rows), Math.floor((gridW - 12 + 8) / (thumbW + 8))))

  return createPortal(
    <div className="px-backdrop" onClick={onClose} style={{ zIndex: 2500, padding: 'min(16px, 3vh) 12px' }}>
      <div className="px-panel" role="dialog" aria-label={tr('Bilder', 'Pictures')} onClick={e => e.stopPropagation()} style={{
        width: '100%', maxWidth: 820, maxHeight: '100%', display: 'flex', flexDirection: 'column', gap: 8, padding: 10, overflow: 'hidden',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {viewing
            ? <button onClick={() => setViewing(null)} aria-label={tr('Zurück zu den Bildern', 'Back to the pictures')} style={btn('parch')}><PxIcon name="back" size={18} /></button>
            : <span style={{ ...heading, flex: 1 }}><Art art="🖼️" size={28} /> {tr('Bilder', 'Pictures')}</span>}
          {viewing && <span style={{ flex: 1 }} />}
          <button onClick={onClose} aria-label={tr('Schließen', 'Close')} style={{ ...btn('parch'), minWidth: 48, padding: 0 }}>❌</button>
        </div>

        {viewing ? (
          <>
            <div style={{ flex: 1, minHeight: 0, display: 'flex', justifyContent: 'center' }}>
              <img src={urls.get(viewing.id)} alt={tr('Dein Bild', 'Your picture')} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', background: '#fff', border: `3px solid ${INK}`, borderRadius: 8 }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
              <KeepButtons picture={viewing.picture} linesSrc={linesOf?.(viewing.imgId) ?? null} size={48} labels={vp.w >= 480} />
              {canContinue && <button onClick={() => onContinue(viewing)} style={btn('green')}>{tr('🖌️ Weitermalen', '🖌️ Keep painting')}</button>}
            </div>
          </>
        ) : (
          <div style={{ overflowY: wide ? 'hidden' : 'auto', minHeight: 0, flex: wide ? 1 : undefined, display: 'flex', flexDirection: wide ? 'row' : 'column', gap: 10, padding: 2 }}>
            {/* a new picture (sideways the pages scroll: with own pictures
                and the camera tile there are more than three rows) */}
            <div style={{
              display: 'grid', gap: 8, flexShrink: 0, alignContent: 'start',
              ...(wide ? { overflow: 'auto', maxHeight: '100%', padding: 6, gridAutoRows: thumbH } : null),
              gridTemplateColumns: wide ? `repeat(${cols}, ${thumbW}px)` : 'repeat(auto-fill, minmax(clamp(58px, 10.5vw, 96px), 1fr))',
            }}>
              {/* the empty sheet, the way to an own picture, the child's own
                  pictures, then Lumi's pages: on a phone held sideways the
                  camera and the own pictures were below the edge, unseen */}
              {order.map(i => (i === 'add' ? (
                <button key="add" onClick={onAdd} aria-label={tr('Eigenes Bild, mit einem Erwachsenen', 'Your own picture, with a grown-up')} style={{
                  padding: 0, cursor: 'pointer', aspectRatio: `${sheetRatio}`, borderRadius: 8, position: 'relative',
                  border: `3px dashed ${INK}`, background: 'var(--px-parch-light)',
                  display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2,
                }}>
                  <Art art="📷" size={38} />
                  <Art art="➕" size={22} />
                  <span style={{ position: 'absolute', right: 3, top: 3 }}><Art art="🔒" size={20} /></span>
                </button>
              ) : (
                <div key={images[i].id} style={{ position: 'relative', aspectRatio: `${sheetRatio}` }}>
                  <button onClick={() => onPick(i)} aria-label={images[i].label} aria-pressed={i === current} style={{
                    padding: 0, cursor: 'pointer', overflow: 'hidden', width: '100%', height: '100%', background: '#fff', borderRadius: 8,
                    border: `3px solid ${INK}`, outline: i === current ? '4px solid var(--px-gold)' : 'none', outlineOffset: 1,
                    boxShadow: '0 3px 0 rgba(42,27,61,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    {images[i].src
                      ? <img src={images[i].src} alt="" style={{ width: '100%', height: '100%', objectFit: images[i].own ? 'contain' : 'cover', display: 'block' }} />
                      : <Art art={images[i].emoji} size={40} />}
                  </button>
                  {/* an own picture can go again (asked first) */}
                  {images[i].own && onRemove && (
                    <button onClick={() => onRemove(images[i].id)} aria-label={tr('Eigenes Bild löschen', 'Delete your own picture')} style={{
                      position: 'absolute', right: -4, top: -4, width: 30, height: 30, padding: 0, cursor: 'pointer', borderRadius: '50%',
                      border: `2px solid ${INK}`, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 13, lineHeight: 1, boxShadow: '0 2px 0 rgba(42,27,61,0.35)',
                    }}>❌</button>
                  )}
                </div>
              )))}
            </div>

            {/* the wall */}
            <div style={{
              flex: wide ? 1 : undefined, minWidth: 0, overflowY: wide ? 'auto' : undefined,
              borderRadius: 10, border: `3px solid ${INK}`, padding: '8px 10px 12px',
              background: 'repeating-linear-gradient(90deg, #fbefd6 0 22px, #f4e2c0 22px 44px)',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <span style={{ ...heading, flex: 1 }}>{tr('Deine Wand', 'Your wall')}</span>
                {album.length > 0 && <button onClick={onEmpty} aria-label={tr('Wand leeren', 'Clear the wall')} style={{ ...btn('red'), minWidth: 48, padding: 0 }}>🗑️</button>}
              </div>
              {album.length === 0 ? (
                <div style={{ fontFamily: 'var(--font-body)', fontSize: 15, color: INK, padding: '6px 4px' }}>
                  {tr('Noch leer. Mal ein Bild und tippe auf ✅ Fertig, dann hängt es hier.', 'Still empty. Paint a picture and tap ✅ Done, and it will hang here.')}
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(clamp(64px, 12vw, 110px), 1fr))', gap: 16, padding: 6 }}>
                  {album.map((e, i) => (
                    <button key={e.id} onClick={() => setViewing(e)} aria-label={tr('Bild ansehen', 'Look at the picture')} style={{
                      padding: 0, cursor: 'pointer', background: '#fff', aspectRatio: `${sheetRatio}`, transform: `rotate(${[-2, 1.5, 2, -1.5][i % 4]}deg)`,
                      border: '6px solid #b8773f', borderColor: '#c98a4e #9c602c #8a5426 #b8773f', borderRadius: 4,
                      boxShadow: `0 0 0 2px ${INK}, 0 4px 0 2px rgba(42,27,61,0.28)`,
                    }}>
                      <img src={urls.get(e.id)} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }} />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}
