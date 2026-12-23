import { useEffect, useState } from 'react'
import { useApp } from '../AppContext.jsx'
import { buy, restore, playProduct } from '../lib/playBilling.js'
import { PLAY_REASON_TEXT } from '../lib/fullVersion.js'
import { LOCAL_ONLY, useStoreCountry } from '../lib/storeRegion.js'
import { lastAge } from '../lib/ageSignals.js'
import { openLegal } from './LegalView.jsx'
import { tr, page } from '../lib/lang.js'

/**
 * The shop of the Android app, in the parent area's "Vollversion" section
 * (behind the parent gate, like everything about buying): Google Play's
 * purchase and "Kauf wiederherstellen". Shown only in the Android build
 * (lib/platform.js), in place of the web shop's consent box and Stripe
 * button: an app from Google Play sells digital content through Play
 * Billing, and offers no other way to pay (Play's payments policy).
 *
 * Google Play is the seller of a purchase made here, with its own terms,
 * its own purchase dialog and its own rules on withdrawal and refunds
 * (public/agb.html section 1 says so); this section says that much and
 * leaves the binding step to Play's dialog. In the USA it says that nothing
 * goes to us, and says beforehand when this account may not buy
 * (lib/ageSignals.js); the button asks Play again. The price is Play's own,
 * as Play shows it for the buyer's country.
 */
const SMALL = { fontFamily:'var(--font-body)', fontSize:15, fontWeight:600, color:'var(--text-secondary)' }

export default function PlayShop({ onToast, onPrice }) {
  const { dispatch } = useApp()
  const [busy, setBusy] = useState('')            // '' | 'buy' | 'restore'
  const usa = LOCAL_ONLY.has(useStoreCountry())
  // (no clear answer yet is no reason to warn: the button asks again)
  const [note, setNote] = useState(() => {
    const a = usa ? lastAge() : null
    return a && !a.ok && a.reason !== 'age-unknown' ? PLAY_REASON_TEXT[a.reason] ?? '' : ''
  })

  // Play's price for this country, for the price box above
  useEffect(() => {
    let live = true
    playProduct().then(p => { if (live && p?.priceString) onPrice?.(p.priceString) }).catch(() => {})
    return () => { live = false }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const run = async (kind) => {
    if (busy) return
    setNote(''); setBusy(kind)
    const online = navigator.onLine !== false
    const r = await (kind === 'buy' ? buy({ online }) : restore({ online })).catch(() => ({ ok: false, reason: 'store' }))
    setBusy('')
    if (r.ok) {
      dispatch({ type: 'FULL_VERSION_SET', payload: r.fullVersion })
      onToast?.(kind === 'buy' ? tr('Vollversion freigeschaltet', 'Full version unlocked') : tr('Kauf wiederhergestellt', 'Purchase restored'))
      return
    }
    setNote(PLAY_REASON_TEXT[r.reason] ?? PLAY_REASON_TEXT.invalid)
  }

  return (
    <div data-play-shop style={{ display:'flex', flexDirection:'column', gap:10, marginBottom:14 }}>
      <div id="fv-play-what" data-buy-summary style={{ ...SMALL, color:'var(--px-ink)' }}>
        {tr('Tolubi-Vollversion: alle Spiele, einmalig, kein Abo, keine weiteren Kosten',
          'Tolubi full version: all games, one-time purchase, no subscription, no further costs')}
      </div>
      <div id="fv-play-terms" style={{ ...SMALL, color:'var(--px-ink)' }}>
        {tr('Gekauft und bezahlt wird über Google Play; es gelten die Bedingungen von Google Play. Was die Vollversion umfasst, steht in unseren',
          'You buy and pay through Google Play, and Google Play’s terms apply. What the full version includes is described in our')}{' '}
        <a href={`${import.meta.env.BASE_URL}${page('agb.html')}`} onClick={openLegal} style={{ color:'var(--px-ink)', fontWeight:700 }}>{tr('AGB und Kundeninformationen', 'terms and customer information')}</a>.
      </div>
      <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
        <button className="px-btn px-btn--gold px-btn--md" onClick={() => run('buy')} disabled={!!busy}
          aria-describedby="fv-play-what fv-play-terms fv-play-note">
          {busy === 'buy' ? tr('Einen Moment …', 'One moment…') : tr('Mit Google Play kaufen', 'Buy with Google Play')}
        </button>
        <button className="px-btn px-btn--parch px-btn--sm" onClick={() => run('restore')} disabled={!!busy}>
          {busy === 'restore' ? tr('Wird gesucht …', 'Searching…') : tr('Kauf wiederherstellen', 'Restore purchase')}
        </button>
      </div>
      {note && <div role="alert" style={{ ...SMALL, color:'#a02c1f' }}>⚠️ {note}</div>}
      <div id="fv-play-note" style={SMALL}>
        {tr('Deine verbindliche Bestellung gibst du erst im Kaufdialog von Google Play ab. ' +
          'Schon gekauft, auch auf einem anderen Gerät mit demselben Google-Konto? Dann „Kauf wiederherstellen“ wählen.',
          'You place your binding order only in Google Play’s purchase dialog. ' +
          'Already bought, maybe on another device with the same Google account? Then choose “Restore purchase”.')}
        {usa && tr(' Der Kauf wird nur mit Google Play auf diesem Gerät geprüft. An uns geht nichts.',
          ' The purchase is checked with Google Play on this device only. Nothing is sent to us.')}
      </div>
    </div>
  )
}
