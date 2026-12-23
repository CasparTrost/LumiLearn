import { useEffect, useRef, useState } from 'react'
import { useApp } from '../AppContext.jsx'
import { PxIcon } from './PixelUI.jsx'
import { useFocusTrap } from '../hooks/useFocusTrap.js'
import { tr } from '../lib/lang.js'
import { checkoutSessionFromUrl, withoutCheckoutParam, completeCheckout, hasCode, CHECKOUT_DONE_TEXT, checkoutFailText } from '../lib/fullVersion.js'

/**
 * Back from the checkout (lib/fullVersion.js completeCheckout). Stripe
 * sends the parents to the app with ?kauf=cs_…; this fetches the code of
 * that purchase, activates it on this device and tells them how it went.
 *
 * It is the one thing about the full version outside the parent area, and
 * it has to be: whoever has just paid lands on the start screen, not behind
 * the gate. So it shows nothing the gate protects — no price, no buy
 * button, no link to a shop, and never the code itself (that is in the
 * mail, and typed only in the parent area). It appears only for an address
 * with a checkout session id in it, once: the parameter is taken out of the
 * address before anything else, so a reload or the back button does not
 * bring it up again, and the session id does not stay in the address bar.
 *
 * It can only add: a successful activation opens the games; a failure
 * leaves the device exactly as it was and says that the code also comes by
 * e-mail. With no ?kauf in the address it renders nothing and asks nobody.
 */
export default function CheckoutReturn() {
  const { state, dispatch } = useApp()
  // read once, with the first render: the address is cleaned right after
  const [sessionId] = useState(() => {
    try { return checkoutSessionFromUrl(window.location.search) } catch { return null }
  })
  const [note, setNote] = useState(sessionId ? { busy: true } : null)   // { busy } | { ok, text }
  const had = useRef(hasCode(state.fullVersion))
  // once per page load: React's StrictMode runs an effect twice in a dev
  // build, and two activations would use up two of the code's three devices
  const started = useRef(false)
  const close = () => setNote(null)
  const ref = useFocusTrap(!!note, { onEscape: close })

  useEffect(() => {
    try {
      const clean = withoutCheckoutParam(window.location.href)
      if (clean !== window.location.href) window.history.replaceState(window.history.state, '', clean)
    } catch { /* an address that can't be rewritten stays */ }
    if (!sessionId) return
    // this device already has a code (the page opened twice): nothing to do
    if (had.current) { setNote(null); return }
    if (started.current) return
    started.current = true
    completeCheckout(sessionId, { online: navigator.onLine !== false })
      .catch(() => ({ ok: false, reason: 'network' }))
      .then(r => {
        if (r.ok) dispatch({ type: 'FULL_VERSION_SET', payload: r.fullVersion })
        setNote(r.ok ? { ok: true, text: CHECKOUT_DONE_TEXT } : { ok: false, text: checkoutFailText(r.reason) })
      })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  if (!note) return null
  const title = note.busy ? tr('Einen Moment …', 'One moment…') : note.ok ? tr('Freigeschaltet', 'Unlocked') : tr('Noch nicht freigeschaltet', 'Not unlocked yet')
  return (
    <div className="px-backdrop" style={{ zIndex: 3000 }} onClick={note.busy ? undefined : close}>
      <div ref={ref} className="px-panel" role="alertdialog" aria-modal="true" aria-label={title} aria-busy={!!note.busy}
        data-checkout-return={note.busy ? 'busy' : note.ok ? 'ok' : 'failed'} onClick={e => e.stopPropagation()}
        style={{ maxWidth: 420, width: '100%', padding: '22px 18px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
        {note.ok && (
          <span aria-hidden="true" style={{ display: 'flex', width: 44, height: 44, borderRadius: '50%', background: 'var(--px-green)', border: '3px solid var(--px-ink)', alignItems: 'center', justifyContent: 'center' }}>
            <PxIcon name="check" size={20} color="var(--px-ink)" />
          </span>
        )}
        <div style={{ fontFamily: 'var(--font-heading)', fontSize: 24, fontWeight: 700, color: 'var(--px-ink)' }}>{title}</div>
        <div role="status" style={{ fontFamily: 'var(--font-body)', fontSize: 17, fontWeight: 600, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
          {note.busy ? tr('Für die Eltern: Der Einkauf wird geprüft. Das dauert nur ein paar Sekunden.',
            'For parents: We are checking the purchase. This only takes a few seconds.') : note.text}
        </div>
        <button className="px-btn px-btn--green px-btn--md" onClick={close}>{note.busy ? tr('Schließen', 'Close') : tr('Alles klar', 'Got it')}</button>
      </div>
    </div>
  )
}
