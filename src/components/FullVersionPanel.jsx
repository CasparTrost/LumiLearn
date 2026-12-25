import { forwardRef, useState } from 'react'
import { useApp } from '../AppContext.jsx'
import { PxIcon } from './PixelUI.jsx'
import { WORLDS, MODULES } from '../modules.js'
import { FULL_VERSION_CONFIG } from '../lib/fullVersionConfig.js'
import { hasFullVersion, isFree, activate, deactivate, paywallOn, checkoutUrlWithConsent, REASON_TEXT, TEST_CODE } from '../lib/fullVersion.js'
import { openLegal } from './LegalView.jsx'
import PlayShop from './PlayShop.jsx'
import { isNativeApp } from '../lib/platform.js'
import { LOCAL_ONLY, useStoreCountry } from '../lib/storeRegion.js'
import { EN, tr } from '../lib/lang.js'

/**
 * "Vollversion" in the parent area (only there: behind the parent gate).
 * What it holds, the price, the buy button (once the shop is set up,
 * lib/fullVersionConfig.js) after the consent to the start before the end
 * of the withdrawal period, the code from the order mail, and the status.
 * Nothing at all while the paywall is off (lib/fullVersionConfig.js).
 *
 * The purchase step, from top to bottom: the consent box (never ticked
 * beforehand; without it the button does nothing), what is bought and what
 * it costs in all, the terms (public/agb.html, with the
 * Widerrufsbelehrung), the button, and where the binding order is placed
 * (on Stripe's page, not here).
 *
 * In the Android app (lib/platform.js) the shop is Google Play's instead
 * (components/PlayShop.jsx): no consent box, no Stripe, Play's price and
 * Play's purchase dialog, and "Kauf wiederherstellen". The code a Play
 * purchase was turned into is shown once unlocked, for further devices.
 * In the USA a purchase has no code: Google Play alone holds it, and nothing
 * is sent to us (lib/storeRegion.js). So nothing there speaks of a code.
 * The English app sells nothing here (lib/fullVersionConfig.js priceEn): no
 * consent box and no Stripe, only where the full version is sold (the
 * Android app) and the field for its code.
 */

// Ausdrückliche Zustimmung zum Beginn vor Ablauf der Widerrufsfrist und
// Bestätigung der Kenntnis vom Erlöschen des Widerrufsrechts bei digitalen
// Inhalten: § 356 Abs. 6 Nr. 2 Buchst. b und c BGB (Zählung seit 19.06.2026).
// Der Wortlaut ist Fassung 1 („wz1“ in lib/fullVersion.js, CONSENT_VERSION):
// wer ihn ändert, zählt dort weiter.
// i18n-ok: only the German app sells here, the English one never shows this
export const WAIVER_TEXT =
  'Ich stimme ausdrücklich zu, dass ihr vor Ablauf der Widerrufsfrist mit der Ausführung des Vertrags beginnt ' +
  '(sofortige Freischaltung). Mir ist bekannt, dass ich durch diese Zustimmung mit Beginn der Ausführung mein ' +
  'Widerrufsrecht verliere.'

const H2 = { fontFamily:'var(--font-heading)', fontSize:19, fontWeight:700, color:'var(--px-ink)', margin:'0 0 10px' }
const SMALL = { fontFamily:'var(--font-body)', fontSize:15, fontWeight:600, color:'var(--text-secondary)' }
const INPUT = {
  padding:'8px 10px', minHeight:44, borderRadius:8, border:'3px solid var(--px-ink)',
  background:'var(--px-parch-light)', color:'var(--px-ink)', fontFamily:'var(--font-heading)', fontSize:16,
}
const longDate = iso => {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString(tr('de-DE', 'en-US'), { day:'numeric', month:'long', year:'numeric' })
}

const Panel = forwardRef(function Panel({ onToast, onConfirm }, ref) {
  const { state, dispatch } = useApp()
  const fv = state.fullVersion
  const full = hasFullVersion(fv)
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [agreed, setAgreed] = useState(false)
  const shopOpen = !!FULL_VERSION_CONFIG.checkoutUrl
  const native = isNativeApp()
  // the USA: no codes, nothing is sent to us
  const noCodes = LOCAL_ONLY.has(useStoreCountry()) && native
  // the Android app: Play's price for this country, once Play has said it
  const [playPrice, setPlayPrice] = useState('')

  const unlock = async () => {
    if (busy) return
    setError(''); setBusy(true)
    const r = await activate(code, { online: navigator.onLine !== false }).catch(() => ({ ok: false, reason: 'network' }))
    setBusy(false)
    if (!r.ok) { setError(REASON_TEXT[r.reason] ?? REASON_TEXT.invalid); return }
    dispatch({ type: 'FULL_VERSION_SET', payload: r.fullVersion })
    setCode('')
    onToast?.(tr('Vollversion freigeschaltet', 'Full version unlocked'))
  }

  const remove = () => onConfirm?.({
    title: tr('Code auf diesem Gerät entfernen?', 'Remove code from this device?'),
    text: tr('Danach sind auf diesem Gerät wieder nur die fünf freien Spiele offen. Spielstände, Sterne und Tolubis Sachen bleiben. ',
      'After that, only the five free games are open on this device. Progress, stars, and Tolubi’s things stay. ') + (fv?.playToken
      ? tr('Mit „Kauf wiederherstellen“ (gleiches Google-Konto) oder mit dem Code lässt sich die Vollversion hier oder auf einem anderen Gerät wieder freischalten.',
        'With “Restore purchase” (same Google account) or with the code, you can unlock the full version again, here or on another device.')
      : tr('Mit dem Code aus der Kauf-E-Mail lässt sich die Vollversion hier oder auf einem anderen Gerät wieder freischalten.',
        'With the code from your purchase you can unlock the full version again, here or on another device.')),
    yesLabel: tr('Entfernen', 'Remove'),
    onYes: async () => {
      // frees this device's activation (best effort: offline it goes here all the same)
      await deactivate(fv).catch(() => false)
      dispatch({ type: 'FULL_VERSION_REMOVE' })
      onToast?.(tr('Code entfernt', 'Code removed'))
    },
  })

  const buy = () => {
    if (!agreed || !shopOpen) return
    // with the reference of the consent just given (lib/fullVersion.js)
    const url = checkoutUrlWithConsent(FULL_VERSION_CONFIG.checkoutUrl)
    if (url) window.open(url, '_blank', 'noopener,noreferrer')
  }

  return (
    <div ref={ref} id="vollversion" data-full-version={full ? 'on' : 'off'} className="px-panel" style={{ padding:'16px 14px', marginBottom:14, scrollMarginTop:16 }}>
      <div style={H2}>⭐ {full ? tr('Vollversion', 'Full version') : tr(`Alle ${MODULES.length} Spiele freischalten`, `Unlock all ${MODULES.length} games`)}</div>

      {full ? (
        <>
          <div role="status" style={{ display:'flex', alignItems:'center', gap:10, padding:'10px 12px', borderRadius:10, border:'3px solid var(--px-ink)', background:'#dff3cf', marginBottom:10 }}>
            <span style={{ display:'flex', width:30, height:30, borderRadius:'50%', background:'var(--px-green)', border:'2px solid var(--px-ink)', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
              <PxIcon name="check" size={14} color="var(--px-ink)" />
            </span>
            <span style={{ fontFamily:'var(--font-heading)', fontSize:17, fontWeight:700, color:'var(--px-ink)' }}>
              {tr('Vollversion aktiv seit', 'Full version active since')} {longDate(fv.activatedAt)}{fv.test ? tr(' (Test-Code)', ' (test code)') : ''}
            </span>
          </div>
          {fv.local ? (
            <div data-play-local style={{ ...SMALL, marginBottom:10 }}>
              {tr(`Alle ${MODULES.length} Spiele sind für alle Kinder auf diesem Gerät offen, auch ohne Internet. ` +
                'Gekauft über Google Play: auf einem weiteren Gerät mit demselben Google-Konto „Kauf wiederherstellen“ wählen. ' +
                'Der Kauf wird nur mit Google Play auf diesem Gerät geprüft, an uns geht nichts.',
                `All ${MODULES.length} games are open for every child on this device, even without the internet. ` +
                'Bought through Google Play: on another device with the same Google account, choose “Restore purchase”. ' +
                'The purchase is checked with Google Play on this device only. Nothing is sent to us.')}
            </div>
          ) : fv.playToken ? (
            <div style={{ ...SMALL, marginBottom:10 }}>
              {tr(`Alle ${MODULES.length} Spiele sind für alle Kinder auf diesem Gerät offen, auch ohne Internet. ` +
                'Gekauft über Google Play: auf einem weiteren Gerät mit demselben Google-Konto „Kauf wiederherstellen“ wählen, ' +
                'auf jedem anderen Gerät diesen Code im Elternbereich eingeben (bis zu 3 Geräte):',
                `All ${MODULES.length} games are open for every child on this device, even without the internet. ` +
                'Bought through Google Play: on another device with the same Google account, choose “Restore purchase”. ' +
                'On any other device, enter this code in the parent area (up to 3 devices):')}
              <div data-play-code style={{ fontFamily:'var(--font-heading)', fontSize:17, fontWeight:700, color:'var(--px-ink)', letterSpacing:0.5, margin:'6px 0 0', userSelect:'all' }}>{fv.key}</div>
            </div>
          ) : (
            <div style={{ ...SMALL, marginBottom:10 }}>
              {tr(`Alle ${MODULES.length} Spiele sind für alle Kinder auf diesem Gerät offen, auch ohne Internet. ` +
                'Auf einem neuen Gerät hier den Code aus der Kauf-E-Mail eingeben. Eine Sicherung enthält den Code nicht.',
                `All ${MODULES.length} games are open for every child on this device, even without the internet. ` +
                'On a new device, enter the code from your purchase here. A backup does not contain the code.')}
            </div>
          )}
          {/* a local purchase has no code to take away: it is Google Play's */}
          {!fv.local && <button className="px-btn px-btn--parch px-btn--sm" onClick={remove}>{tr('Code auf diesem Gerät entfernen', 'Remove code from this device')}</button>}
        </>
      ) : (
        <>
          {fv?.revokedAt && (
            <div role="status" style={{ ...SMALL, color:'var(--px-ink)', padding:'8px 10px', borderRadius:8, border:'2px solid var(--px-ink)', background:'#ffe3c2', marginBottom:10 }}>
              {noCodes
                ? tr('Google Play nennt für dieses Gerät keinen Kauf der Vollversion mehr (zum Beispiel nach einer Erstattung oder mit einem anderen Google-Konto). Die fünf freien Spiele bleiben offen.',
                  'Google Play no longer lists a purchase of the full version for this device (for example after a refund, or with a different Google account). The five free games stay open.')
                : tr('Der Code der Vollversion gilt nicht mehr (zum Beispiel nach einer Erstattung). Die fünf freien Spiele bleiben offen.',
                  'The code for the full version is no longer valid (for example after a refund). The five free games stay open.')}
            </div>
          )}
          <div style={{ ...SMALL, marginBottom:10 }}>
            {tr(`Fünf Spiele sind frei, eins aus jeder Welt. Die Vollversion öffnet alle ${MODULES.length} Spiele für alle Kinder auf diesem Gerät. ` +
              'Spielstände, Sterne und Tolubis Sachen bleiben dabei, wie sie sind.',
              `Five games are free, one from each world. The full version opens all ${MODULES.length} games for every child on the device. ` +
              'Progress, stars, and Tolubi’s things stay as they are.')}
          </div>

          {/* the price, plainly */}
          <div style={{ display:'flex', alignItems:'baseline', flexWrap:'wrap', gap:'4px 12px', padding:'10px 12px', borderRadius:10, border:'3px solid var(--px-ink)', background:'var(--px-parch-light)', marginBottom:12 }}>
            <span style={{ fontFamily:'var(--font-heading)', fontSize:26, fontWeight:700, color:'var(--px-ink)' }}>{tr(`${(native && playPrice) || FULL_VERSION_CONFIG.price} einmalig`, (native && playPrice) || FULL_VERSION_CONFIG.priceEn)}</span>
            <span style={{ ...SMALL, color:'var(--px-ink)' }}>{tr('inkl. MwSt., kein Abo', 'one-time purchase, no subscription')}</span>
          </div>

          {native ? (
            <PlayShop onToast={onToast} onPrice={setPlayPrice} />
          ) : EN ? (
            // not sold on the web in English: the Android app, whose code opens the games here too
            <div data-play-shop style={{ display:'flex', flexDirection:'column', gap:10, marginBottom:14 }}>
              <div style={{ ...SMALL, color:'var(--px-ink)' }}>
                The full version is a one-time purchase in the Tolubi app for Android. After the purchase, the app shows you a code
                in its parent area. Enter it below to open all games on this device too.
              </div>
              <div data-play-usa style={{ ...SMALL, color:'var(--px-ink)' }}>
                In the United States, there is no code: the full version then works in the Android app only.
              </div>
              <a className="px-btn px-btn--gold px-btn--md" href={FULL_VERSION_CONFIG.playStoreUrlEn} target="_blank" rel="noopener noreferrer"
                style={{ alignSelf:'flex-start', textDecoration:'none' }}>
                Get it on Google Play
              </a>
              <div style={SMALL}>Google Play may show the price in your own currency.</div>
            </div>
          ) : shopOpen ? (
            <div style={{ display:'flex', flexDirection:'column', gap:10, marginBottom:14 }}>
              <label style={{ display:'flex', gap:10, alignItems:'flex-start', cursor:'pointer' }}>
                <input type="checkbox" checked={agreed} onChange={e => setAgreed(e.target.checked)}
                  style={{ width:24, height:24, marginTop:2, flexShrink:0, accentColor:'var(--px-wood)' }} />
                <span style={{ ...SMALL, color:'var(--px-ink)' }}>{WAIVER_TEXT}</span>
              </label>
              {/* what is bought and what it costs in all, right above the button */}
              <div id="fv-buy-what" data-buy-summary style={{ ...SMALL, color:'var(--px-ink)' }}>
                Tolubi-Vollversion: alle Spiele, einmalig {FULL_VERSION_CONFIG.price} inkl. MwSt., kein Abo, keine weiteren Kosten
              </div>
              <div id="fv-buy-terms" style={{ ...SMALL, color:'var(--px-ink)' }}>
                Es gelten die{' '}
                <a href={`${import.meta.env.BASE_URL}agb.html`} onClick={openLegal} style={{ color:'var(--px-ink)', fontWeight:700 }}>AGB und Kundeninformationen</a>
                {' '}mit der Widerrufsbelehrung.
              </div>
              <button className="px-btn px-btn--gold px-btn--md" onClick={buy} disabled={!agreed}
                aria-describedby="fv-buy-what fv-buy-terms fv-buy-note" style={{ alignSelf:'flex-start' }}>
                Jetzt kaufen
              </button>
              <div id="fv-buy-note" style={SMALL}>
                Verkäufer ist der Anbieter von Tolubi (siehe Impressum). Bezahlt wird in einem neuen Fenster auf einer Seite des Zahlungsdienstes Stripe.
                Deine verbindliche Bestellung gibst du erst dort mit dem Bezahlen-Knopf ab.
                Den Code bekommst du danach von uns per E-Mail; kommst du nach dem Bezahlen zu Tolubi zurück, wird dieses Gerät gleich freigeschaltet.
              </div>
            </div>
          ) : (
            <div data-soon style={{ fontFamily:'var(--font-heading)', fontSize:17, fontWeight:700, color:'var(--px-ink)', padding:'8px 12px', borderRadius:8, border:'2px dashed var(--px-ink)', marginBottom:14, alignSelf:'flex-start', display:'inline-block' }}>
              Vollversion bald erhältlich
            </div>
          )}

          {/* what it holds: every game, by world; the free ones marked */}
          <div style={{ display:'flex', flexDirection:'column', gap:8, marginBottom:12 }}>
            <div style={{ ...SMALL, display:'flex', flexWrap:'wrap', gap:'2px 14px' }}>
              <span><PxIcon name="check" size={11} color="var(--px-ink)" /> {tr('schon frei', 'free')}</span>
              <span><PxIcon name="lock" size={11} color="var(--px-ink)" /> {tr('mit der Vollversion', 'with the full version')}</span>
            </div>
            {WORLDS.map(w => (
              <div key={w.id}>
                <div style={{ fontFamily:'var(--font-heading)', fontSize:15, fontWeight:700, color:'var(--px-ink)', marginBottom:4 }}>{w.emoji} {w.label}</div>
                <div style={{ display:'flex', flexWrap:'wrap', gap:5 }}>
                  {MODULES.filter(m => m.world === w.id).sort((a, b) => isFree(b.id) - isFree(a.id)).map(m => (
                    <span key={m.id} style={{
                      display:'inline-flex', alignItems:'center', gap:4, padding:'2px 8px', borderRadius:999, fontSize:14, fontWeight:700,
                      fontFamily:'var(--font-body)', color:'var(--px-ink)', border:'2px solid var(--px-ink)',
                      background: isFree(m.id) ? '#dff3cf' : 'var(--px-parch-light)',
                    }}>
                      <PxIcon name={isFree(m.id) ? 'check' : 'lock'} size={11} color="var(--px-ink)" /> {m.title}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* the code from the order mail (none in the USA) */}
          {!noCodes && <form onSubmit={e => { e.preventDefault(); unlock() }} style={{ display:'flex', flexDirection:'column', gap:6 }}>
            <label htmlFor="fv-code" style={{ fontFamily:'var(--font-heading)', fontSize:16, fontWeight:700, color:'var(--px-ink)' }}>{tr('Code eingeben', 'Enter code')}</label>
            <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
              <input id="fv-code" type="text" value={code} onChange={e => { setCode(e.target.value); setError('') }}
                autoComplete="off" autoCorrect="off" autoCapitalize="characters" spellCheck={false}
                placeholder={native ? 'TOLUBI-…' : tr('Code aus der Kauf-E-Mail', 'Code from your purchase')} aria-invalid={!!error} aria-describedby={error ? 'fv-error' : undefined}
                style={{ ...INPUT, flex:'1 1 220px', minWidth:0, fontSize:16, letterSpacing:0.5 }} />
              <button type="submit" className="px-btn px-btn--green px-btn--sm" disabled={busy || !code.trim()} style={{ flex:'0 0 auto' }}>
                {busy ? tr('Wird geprüft …', 'Checking…') : tr('Freischalten', 'Unlock')}
              </button>
            </div>
            {error && <div id="fv-error" role="alert" style={{ ...SMALL, color:'#a02c1f' }}>⚠️ {error}</div>}
            <div style={SMALL}>
              {tr('Zum Freischalten braucht das Gerät einmal Internet; danach geht alles auch offline.',
                'To unlock the games, this device needs the internet once. After that, everything works offline too.')}
              {TEST_CODE ? tr(` Entwicklung: Test-Code ${TEST_CODE}.`, ` Development: test code ${TEST_CODE}.`) : ''}
            </div>
          </form>}
        </>
      )}
    </div>
  )
})

// no paywall: no section, nothing about buying
const FullVersionPanel = forwardRef(function FullVersionPanel(props, ref) {
  return paywallOn() ? <Panel {...props} ref={ref} /> : null
})

export default FullVersionPanel
