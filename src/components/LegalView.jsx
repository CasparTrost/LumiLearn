import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useFocusTrap } from '../hooks/useFocusTrap.js'

/**
 * Impressum, Datenschutz and Lizenzen inside the app.
 *
 * The pages are plain files next to the app (public/*.html). Opened as a
 * page they left the app: their "Zurück zu Tolubi" starts the app afresh, on
 * the home screen, and a parent who came from the parent area had to pass
 * the gate again. An installed app (no address bar, on iPhone no back
 * button) has no other way back. So the links open the page here, over the
 * screen they were tapped on, and "Zurück" closes it: the parent area is
 * still open below, at the same place. Nothing is navigated, nothing
 * reloads, and no gate is skipped.
 *
 * The page's own <main> is fetched (same server; offline from the service
 * worker's copy, public/sw.js) and shown in a shadow root with the pages'
 * own stylesheet, so their styles and the app's stay apart. The links stay
 * real links: with a modifier key, or if the page cannot be fetched, the
 * browser opens the page as before. Links between the pages stay inside
 * the view; links to other sites open outside the app.
 */

const BASE = import.meta.env.BASE_URL
const PAGES = ['impressum.html', 'datenschutz.html', 'lizenzen.html']
const pageOf = href => {
  try {
    const u = new URL(href, window.location.href)
    if (u.origin !== window.location.origin) return null
    const file = u.pathname.split('/').pop()
    return PAGES.includes(file) ? file : null
  } catch { return null }
}

let show = null
let openViews = 0

// as :root and body in public/rechtliches.css
const HOST = {
  '--ink': '#2a1b3d', '--text': '#2A1B3D', '--muted': '#6A4B3A', '--bg': '#FFF5DF', '--paper': '#fffaf0',
  '--border': '#ecd2a0', '--wood': '#8A4F22', '--gold': '#ffc93c',
  display: 'block', background: '#FFF5DF', color: '#2A1B3D', fontFamily: "'Nunito', sans-serif",
  fontSize: 17, lineHeight: 1.55, overflowWrap: 'break-word', hyphens: 'auto', textAlign: 'left', userSelect: 'text', WebkitUserSelect: 'text',
}

/** onClick for a link to one of the pages: opens it in the app instead. */
export function openLegal(e) {
  if (!show || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  const file = pageOf(e.currentTarget.getAttribute('href'))
  if (!file) return
  e.preventDefault()
  show(file)
}

/** Once in the app (App.jsx): the view, while a page is open. */
export function LegalHost() {
  const [file, setFile] = useState(null)
  useEffect(() => {
    show = setFile
    return () => { if (show === setFile) show = null }
  }, [])
  return file ? <LegalView file={file} onGo={setFile} onClose={() => setFile(null)} /> : null
}

function LegalView({ file, onGo, onClose }) {
  const hostRef = useRef(null)
  const scrollRef = useRef(null)
  const [title, setTitle] = useState('')
  const trapRef = useFocusTrap(true, { onEscape: onClose })
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  // Android's back button (and a browser's) closes the view rather than
  // leaving the app: one history entry while it is open.
  // (Counted, and the entry dropped a moment later: React's StrictMode
  // mounts twice, and the second mount keeps the same entry.)
  useEffect(() => {
    openViews++
    if (!window.history.state?.legal) window.history.pushState({ ...(window.history.state ?? {}), legal: true }, '')
    const onPop = () => { if (!window.history.state?.legal) closeRef.current() }
    window.addEventListener('popstate', onPop)
    return () => {
      openViews--
      window.removeEventListener('popstate', onPop)
      setTimeout(() => { if (!openViews && window.history.state?.legal) window.history.back() }, 0)
    }
  }, [])

  useEffect(() => {
    let gone = false
    const href = `${BASE}${file}`
    fetch(href).then(r => { if (!r.ok) throw new Error(r.status); return r.text() }).then(html => {
      if (gone) return
      const doc = new DOMParser().parseFromString(html, 'text/html')
      const main = doc.querySelector('main')
      if (!main) throw new Error('no main')
      main.querySelectorAll('a.back').forEach(a => a.remove())
      main.querySelectorAll('a[href]').forEach(a => {
        if (!pageOf(a.getAttribute('href')) && /^https?:/i.test(a.getAttribute('href'))) {
          a.target = '_blank'; a.rel = 'noopener noreferrer'
        }
      })
      const host = hostRef.current
      const root = host.shadowRoot ?? host.attachShadow({ mode: 'open' })
      root.replaceChildren()
      const css = document.createElement('link')
      css.rel = 'stylesheet'; css.href = `${BASE}rechtliches.css`
      root.append(css, document.importNode(main, true))
      setTitle((doc.querySelector('h1')?.textContent ?? '').trim())
      scrollRef.current?.scrollTo(0, 0)
    }).catch(() => {
      // not reachable (offline, no copy yet): open the page itself
      if (!gone) window.location.assign(href)
    })
    return () => { gone = true }
  }, [file])

  // links inside the page
  useEffect(() => {
    const host = hostRef.current
    const onClick = e => {
      const a = e.composedPath().find(n => n.tagName === 'A')
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const next = pageOf(a.getAttribute('href'))
      if (next) { e.preventDefault(); onGo(next) }
    }
    host.addEventListener('click', onClick)
    return () => host.removeEventListener('click', onClick)
  }, [onGo])

  const back = (
    <button className="px-btn px-btn--gold px-btn--md" onClick={onClose} style={{ alignSelf: 'flex-start' }}>
      ← Zurück
    </button>
  )

  return createPortal(
    <div ref={trapRef} role="dialog" aria-modal="true" aria-label={title || 'Rechtliches'}
      style={{ position: 'fixed', inset: 0, zIndex: 4000, background: '#FFF5DF', display: 'flex', flexDirection: 'column' }}>
      <div ref={scrollRef} style={{ flex: 1, overflowY: 'auto', overscrollBehavior: 'contain', WebkitOverflowScrolling: 'touch' }}>
        <div style={{
          position: 'sticky', top: 0, zIndex: 1, background: 'rgba(255, 245, 223, 0.94)',
          padding: 'max(8px, env(safe-area-inset-top)) max(16px, env(safe-area-inset-right)) 8px max(16px, env(safe-area-inset-left))',
          borderBottom: '2px solid #ecd2a0',
        }}>
          {/* 728 = the page's 760 less its 16 px sides: "Zurück" lines up with the text */}
          <div style={{ maxWidth: 728, margin: '0 auto', display: 'flex' }}>{back}</div>
        </div>
        {/* the page's colours and type once more on the host: right after an
            update the service worker may still hand out the old stylesheet
            (without :host) once (public/sw.js, fromCacheThenRefresh) */}
        <div ref={hostRef} data-legal={file} style={HOST} />
        <div style={{ maxWidth: 760, margin: '0 auto', padding: '0 16px max(24px, env(safe-area-inset-bottom))', display: 'flex' }}>{back}</div>
      </div>
    </div>,
    document.body,
  )
}
