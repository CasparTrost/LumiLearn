// The sale of the full version, as far as the law reaches into the app:
// the AGB with the Widerrufsbelehrung (public/agb.html), the electronic
// withdrawal function of § 356a BGB (public/widerruf.html: a plain form the
// browser sends, no script), where both are linked (the welcome screen,
// without the parent gate, and the parent area), the purchase step in the
// parent area (consent box, what is bought, the terms, "Jetzt kaufen"), and
// the reference of the consent that goes to the checkout.
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { readFileSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  checkoutUrlWithConsent, consentReference, randomChars, CONSENT_VERSION, CONSENT_PARAM, CONSENT_REF_RE, setPaywallForTests,
} from '../../src/lib/fullVersion.js'
import { FULL_VERSION_CONFIG } from '../../src/lib/fullVersionConfig.js'
import FullVersionPanel, { WAIVER_TEXT } from '../../src/components/FullVersionPanel.jsx'
import WelcomeScreen from '../../src/screens/WelcomeScreen.jsx'
import { PAGES as IN_APP, OWN_PAGES, legalFile, ownPageHref } from '../../src/components/LegalView.jsx'
import { AppContext, initialState } from '../../src/AppContext.jsx'
import { CSP } from '../../build/csp.js'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const read = p => readFileSync(join(ROOT, p), 'utf8')
// what a person reads: no comments, no tags, entities resolved, one space
const visible = html => html.replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ')
const attrs = tag => Object.fromEntries([...tag.matchAll(/([a-z-]+)(?:="([^"]*)")?/g)].slice(1).map(m => [m[1], m[2] ?? true]))
const metaCsp = html => html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/)[1]

describe('the pages AGB and Vertrag widerrufen', () => {
  const agb = read('public/agb.html')
  const widerruf = read('public/widerruf.html')

  it('are files with Unix line ends, like the other pages', () => {
    for (const f of ['agb.html', 'widerruf.html']) {
      expect(existsSync(join(ROOT, 'public', f)), f).toBe(true)
      expect(read(`public/${f}`), f).not.toContain('\r')
    }
  })

  it('the AGB carry the Widerrufsbelehrung, the online withdrawal and the Muster-Widerrufsformular', () => {
    const text = visible(agb)
    for (const phrase of [
      'Widerrufsbelehrung',
      'vierzehn Tage ab dem Tag des Vertragsabschlusses',
      'https://tolubi.com/widerruf.html',
      'Muster-Widerrufsformular',
      '§ 356 Absatz 6 Nummer 2',
    ]) expect(text, phrase).toContain(phrase)
    expect(agb).toContain('<h2>Widerrufsbelehrung</h2>')
    expect(agb).toContain('<h2>Muster-Widerrufsformular</h2>')
    // the platform for online dispute resolution is closed: no word of it
    expect(agb).not.toMatch(/odr/i)
    expect(agb).not.toMatch(/ec\.europa\.eu/i)
    // a link to the withdrawal page and to the Impressum
    expect(agb).toContain('<a href="widerruf.html">Vertrag widerrufen</a>')
    expect(agb).toContain('href="impressum.html"')
    // a page to read: no form, and its policy allows none
    expect(agb).not.toMatch(/<form|<input|<button/)
    expect(metaCsp(agb)).toMatch(/form-action 'none'/)
    expect(metaCsp(agb)).toMatch(/script-src 'none'/)
  })

  it('the AGB name the price the parent area names', () => {
    expect(visible(agb)).toContain(`einmalig ${FULL_VERSION_CONFIG.price}`)
    expect(visible(agb)).toContain('bis zu 3 Geräte')
  })

  it('the withdrawal page is one plain form, sent by the browser to /api/widerruf', () => {
    const body = widerruf.replace(/<!--[\s\S]*?-->/g, '')
    const forms = [...body.matchAll(/<form\b[^>]*>[\s\S]*?<\/form>/g)].map(m => m[0])
    expect(forms).toHaveLength(1)
    const form = attrs(forms[0].match(/<form\b[^>]*>/)[0])
    expect(form.method).toBe('post')
    expect(form.action).toBe('/api/widerruf')
    // sent as an ordinary form: nothing that would need a script
    expect(form.enctype).toBeUndefined()
    expect(form.onsubmit).toBeUndefined()

    // nothing asked but the name, which contract, and where the receipt goes
    const inputs = [...forms[0].matchAll(/<input\b[^>]*>/g)].map(m => attrs(m[0]))
    const shown = inputs.filter(i => i.type !== 'hidden')
    expect(shown.map(i => i.name)).toEqual(['name', 'contract', 'email'])
    expect(shown.map(i => i.type)).toEqual(['text', 'text', 'email'])
    expect(inputs.filter(i => i.type === 'hidden').map(i => [i.name, i.value])).toEqual([['app', 'tolubi']])
    expect(forms[0]).not.toMatch(/<(select|textarea)\b/)
    // every field has its label
    for (const i of shown) expect(forms[0], i.name).toContain(`<label for="${i.id}">`)
    // no reason asked, nothing ticked, nothing but these fields required
    expect(forms[0]).not.toMatch(/type="(checkbox|radio)"/)

    // one button, and it says exactly this (§ 356a BGB)
    const buttons = [...forms[0].matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)]
    expect(buttons).toHaveLength(1)
    expect(attrs(`<button${buttons[0][1]}>`).type).toBe('submit')
    expect(buttons[0][2]).toBe('Widerruf bestätigen')
    expect(body.match(/<button\b/g)).toHaveLength(1)
  })

  it('the withdrawal page has no script, and its policy lets the form go to the own server only', () => {
    expect(widerruf).not.toMatch(/<script/i)
    expect(widerruf).not.toMatch(/\son[a-z]+="/i)
    expect(widerruf).not.toMatch(/javascript:/i)
    const csp = metaCsp(widerruf)
    expect(csp).toMatch(/script-src 'none'/)
    expect(csp).toMatch(/form-action 'self'(;|$)/)
    expect(csp).toMatch(/default-src 'self'/)
    expect(csp).not.toMatch(/https?:|\*/)
    // the app itself still sends no form anywhere
    expect(CSP).toMatch(/form-action 'none'/)
    // the way back, the terms, and the other ways to withdraw
    expect(widerruf).toContain('href="agb.html"')
    expect(widerruf).toContain('mailto:info@brozillattv.de')
  })

  it('the build leaves both pages as they are (only index.html gets the app\'s policy)', () => {
    const plugin = read('build/csp.js')
    expect(plugin).toMatch(/transformIndexHtml/)
    expect(plugin).not.toMatch(/generateBundle|writeBundle|closeBundle|readdirSync|\.html'/)
    // Vite copies public/ as it is and takes one page as its entry
    expect(read('vite.config.js')).not.toMatch(/rollupOptions|input:/)
  })

  it('the stylesheet has the form, and the button looks like the links back', () => {
    const css = read('public/rechtliches.css')
    expect(css).toMatch(/\.formular label \{\s*display: block;/)
    const input = css.match(/\.formular input:not\(\[type="hidden"\]\) \{([^}]+)\}/)[1]
    expect(input).toMatch(/width: 100%/)
    expect(input).toMatch(/min-height: 44px/)
    expect(input).toMatch(/border: 3px solid var\(--ink\)/)
    expect(input).toMatch(/background: var\(--paper\)/)
    expect(css).toMatch(/button\.back \{[^}]*appearance: none;[^}]*cursor: pointer;/)
    expect(css).toMatch(/\.back \{[^}]*min-height: 44px;[^}]*background: var\(--gold\); border: 3px solid var\(--ink\)/)
    expect(css).not.toMatch(/https?:|@import/)
  })
})

describe('where the two pages are linked', () => {
  const HERE = { href: 'https://tolubi.com/', origin: 'https://tolubi.com' }

  it('the AGB open inside the app, the withdrawal page as a page of its own', () => {
    expect(IN_APP).toContain('agb.html')
    expect(IN_APP).not.toContain('widerruf.html')
    expect(OWN_PAGES).toEqual(['widerruf.html', 'en/withdrawal.html'])
    expect(legalFile('agb.html', IN_APP, HERE)).toBe('agb.html')
    expect(legalFile('/agb.html', IN_APP, HERE)).toBe('agb.html')
    // not taken into the view: the click stays the browser's
    expect(legalFile('widerruf.html', IN_APP, HERE)).toBe(null)
    expect(legalFile('/widerruf.html', IN_APP, HERE)).toBe(null)
    expect(legalFile('widerruf.html', OWN_PAGES, HERE)).toBe('widerruf.html')
    // the same for the English pages
    expect(legalFile('en/terms.html', IN_APP, HERE)).toBe('en/terms.html')
    expect(legalFile('en/withdrawal.html', IN_APP, HERE)).toBe(null)
    expect(legalFile('en/withdrawal.html', OWN_PAGES, HERE)).toBe('en/withdrawal.html')
    expect(legalFile('https://elsewhere.example/agb.html', IN_APP, HERE)).toBe(null)
    expect(legalFile('https://elsewhere.example/widerruf.html', OWN_PAGES, HERE)).toBe(null)
    expect(legalFile('mailto:info@brozillattv.de', IN_APP, HERE)).toBe(null)
    // every page shown in the app exists
    for (const f of [...IN_APP, ...OWN_PAGES]) expect(existsSync(join(ROOT, 'public', f)), f).toBe(true)
  })

  it('inside the view a link to the withdrawal page is left to the browser', () => {
    const view = read('src/components/LegalView.jsx')
    // the view takes over only clicks on its own pages …
    expect(view).toMatch(/const next = pageOf\(a\.getAttribute\('href'\)\)\n\s*if \(next\) \{ e\.preventDefault\(\); onGo\(next\) \}/)
    expect(view.match(/preventDefault\(\)/g)).toHaveLength(2)
    // … and gives the link its full address, without a new window
    expect(view).toMatch(/if \(own\) \{\s+a\.setAttribute\('href', ownPageHref\(own\)\)/)
    expect(ownPageHref('widerruf.html')).toBe(`${import.meta.env.BASE_URL}widerruf.html`)
    // a form shown inside the app could not be sent (the app's policy)
    expect(view).not.toMatch(/<form|form-action/)
  })

  it('the welcome screen has "AGB" and, set apart, "Vertrag widerrufen", without the parent gate', () => {
    const html = renderToStaticMarkup(createElement(AppContext.Provider,
      { value: { state: { ...initialState, screen: 'welcome' }, dispatch: () => {} } }, createElement(WelcomeScreen, {})))
    const nav = html.match(/<nav aria-label="Rechtliches"[\s\S]*?<\/nav>/)[0]
    const links = [...nav.matchAll(/<a\b([^>]*)>([^<]*)<\/a>/g)].map(m => ({ ...attrs(`<a${m[1]}>`), text: m[2] }))
    expect(links.map(l => l.text)).toEqual(['Impressum', 'Datenschutz', 'AGB', 'Vertrag widerrufen'])
    expect(links.map(l => l.href.split('/').pop())).toEqual(['impressum.html', 'datenschutz.html', 'agb.html', 'widerruf.html'])
    const w = links[3]
    // set apart: a link of its own, outside the row of the others, with a border
    expect(nav).toMatch(/<\/span><a [^>]*data-withdraw/)
    expect(w.style).toMatch(/border:2px solid/)
    expect(links[2].style).not.toMatch(/border/)
    // an ordinary link in the same window: no new tab, nothing a child is drawn to
    expect(w.target).toBeUndefined()
    expect(nav).not.toMatch(/<img|<svg|€|kaufen|Kauf|Vollversion|Preis/i)
    // the screen itself: no gate before it, and no word of buying
    const src = read('src/screens/WelcomeScreen.jsx')
    expect(src).not.toMatch(/ParentGate\b(?!\.jsx)|NAVIGATE', payload: 'parent/)
    expect(src.replace(/\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '')).not.toMatch(/€|kaufen|Kauf|checkout|Vollversion/i)
    expect(src).toMatch(/<a href=\{LEGAL_HREF\('widerruf\.html'\)\} data-withdraw style/)
  })

  it('the parent area lists both', () => {
    const parent = read('src/screens/ParentScreen.jsx')
    expect(parent).toContain("['agb.html', tr('AGB und Kundeninformationen', 'Terms and customer information')],")
    expect(parent).toContain("['widerruf.html', tr('Vertrag widerrufen', 'Withdraw from contract')],")
    // said only where there is something to buy
    expect(parent).toMatch(/\) : paywallOn\(\) && \(\s*<div[^>]*>\s*\{tr\('Für den Kauf gelten die AGB und Kundeninformationen mit der Widerrufsbelehrung\. Unter „Vertrag widerrufen“ lässt sich ein Kauf online widerrufen; das Formular dort schickt Name, Angaben zum Vertrag und E-Mail-Adresse an unseren Server\.',/)
  })

  it('the service worker saves both, and never answers for /api/', () => {
    const sw = read('public/sw.js')
    const pages = [...sw.match(/const PAGES = \[([^\]]+)\]/)[1].matchAll(/'([^']+)'/g)].map(m => m[1])
    expect(pages).toEqual(expect.arrayContaining(['agb.html', 'widerruf.html']))
    // only GET is answered: the form's POST goes straight to the server
    expect(sw).toMatch(/if \(req\.method !== 'GET' \|\| req\.headers\.has\('range'\)\) return/)
    // and what the server answers or redirects to is never saved as the app's page
    expect(sw).toMatch(/const API = SCOPE \+ 'api\/'/)
    const handler = sw.slice(sw.indexOf("addEventListener('fetch'"))
    expect(handler.indexOf('if (url.pathname.startsWith(API)) return')).toBeGreaterThan(0)
    expect(handler.indexOf('if (url.pathname.startsWith(API)) return')).toBeLessThan(handler.indexOf('event.respondWith'))
  })

  it('the draft of the Datenschutzerklärung says what the form sends, and stays a draft', () => {
    const draft = read('legal-drafts/datenschutz-vollversion.html')
    expect(draft).toMatch(/^<!--\n {2}ENTWURF, NICHT LIVE/)
    expect(draft).toContain('<h3>Vertrag widerrufen</h3>')
    expect(draft).toMatch(/Namen, deine Angaben zum Vertrag und deine E-Mail-Adresse an unseren Server/)
    expect(draft).toMatch(/Art\. 6 Abs\. 1 lit\. c und lit\. b DSGVO/)
    expect(existsSync(join(ROOT, 'public', 'datenschutz-vollversion.html'))).toBe(false)
  })
})

describe('the purchase step in the parent area', () => {
  const render = () => renderToStaticMarkup(createElement(AppContext.Provider,
    { value: { state: { ...initialState, screen: 'parent', fullVersion: null }, dispatch: () => {} } }, createElement(FullVersionPanel, {})))
  beforeAll(() => setPaywallForTests(true))
  const shippedUrl = FULL_VERSION_CONFIG.checkoutUrl
  afterAll(() => { setPaywallForTests(null); FULL_VERSION_CONFIG.checkoutUrl = shippedUrl })

  it('the consent says what the law asks for, word for word', () => {
    expect(WAIVER_TEXT).toBe('Ich stimme ausdrücklich zu, dass ihr vor Ablauf der Widerrufsfrist mit der Ausführung des Vertrags beginnt (sofortige Freischaltung). Mir ist bekannt, dass ich durch diese Zustimmung mit Beginn der Ausführung mein Widerrufsrecht verliere.')
    // this wording is version 1 of the reference sent to the checkout
    expect(CONSENT_VERSION).toBe('wz1')
    const panel = read('src/components/FullVersionPanel.jsx')
    expect(panel).not.toMatch(/WAIVER_TEXT_DRAFT|Entwurf|ENTWURF|import\.meta\.env\.DEV/)
    expect(panel).toMatch(/§ 356 Abs\. 6 Nr\. 2 Buchst\. b und c BGB/)
  })

  it('without a shop there is nothing to buy', () => {
    const shipped = FULL_VERSION_CONFIG.checkoutUrl
    FULL_VERSION_CONFIG.checkoutUrl = ''
    let html
    try { html = render() } finally { FULL_VERSION_CONFIG.checkoutUrl = shipped }
    expect(html).toContain('Vollversion bald erhältlich')
    expect(html).not.toMatch(/Jetzt kaufen|type="checkbox"|agb\.html/)
  })

  it('with a shop: the box not ticked, the button locked, and above it what is bought and the terms', () => {
    FULL_VERSION_CONFIG.checkoutUrl = 'https://buy.stripe.com/test_abc'
    const shipped = FULL_VERSION_CONFIG.checkoutUrl
    let html
    try { html = render() } finally { FULL_VERSION_CONFIG.checkoutUrl = shipped }
    const step = html.slice(html.indexOf('type="checkbox"') - 40, html.indexOf('id="fv-code"'))
    // the box: there, and not ticked beforehand
    const box = step.match(/<input\b[^>]*type="checkbox"[^>]*>/)[0]
    expect(box).not.toMatch(/\bchecked\b/)
    expect(step).toContain(WAIVER_TEXT)
    expect(step).not.toMatch(/Entwurf/)
    // the button: "Jetzt kaufen", locked until the box is ticked
    const button = step.match(/<button\b([^>]*)>([^<]*)<\/button>/)
    expect(button[2]).toBe('Jetzt kaufen')
    expect(button[1]).toMatch(/\bdisabled=""/)
    expect(button[1]).toContain('aria-describedby="fv-buy-what fv-buy-terms fv-buy-note"')
    expect(step.match(/<button\b/g)).toHaveLength(1)
    // right above it, as text: what, the price in all, and the terms with their link
    const text = visible(step)
    const what = `Tolubi-Vollversion: alle Spiele, einmalig ${FULL_VERSION_CONFIG.price} inkl. MwSt., kein Abo, keine weiteren Kosten`
    expect(text).toContain(what)
    expect(text).toContain('Es gelten die AGB und Kundeninformationen mit der Widerrufsbelehrung.')
    expect(step).toMatch(/<a href="[^"]*agb\.html"[^>]*>AGB und Kundeninformationen<\/a>/)
    const order = [WAIVER_TEXT, what, 'Es gelten die', 'Jetzt kaufen', 'Deine verbindliche Bestellung gibst du erst dort mit dem Bezahlen-Knopf ab.'].map(s => text.indexOf(s))
    expect(order.every(i => i >= 0)).toBe(true)
    expect([...order].sort((a, b) => a - b)).toEqual(order)
    expect(text).toContain('Bezahlt wird in einem neuen Fenster auf einer Seite des Zahlungsdienstes Stripe.')
    // the link in the page is the plain Payment Link nowhere: it is opened by the button only
    expect(html).not.toContain('buy.stripe.com')
  })

  it('the button opens the checkout only with the box ticked, with the reference of the consent', () => {
    const panel = read('src/components/FullVersionPanel.jsx')
    expect(panel).toMatch(/const \[agreed, setAgreed\] = useState\(false\)/)
    expect(panel).toMatch(/checked=\{agreed\} onChange=\{e => setAgreed\(e\.target\.checked\)\}/)
    expect(panel).toMatch(/onClick=\{buy\} disabled=\{!agreed\}/)
    expect(panel).toMatch(/if \(!agreed \|\| !shopOpen\) return\n[^\n]*\n\s*const url = checkoutUrlWithConsent\(FULL_VERSION_CONFIG\.checkoutUrl\)\n\s*if \(url\) window\.open\(url, '_blank', 'noopener,noreferrer'\)/)
    // the Payment Link is opened nowhere else, and never without the reference
    expect(panel.match(/window\.open\(/g)).toHaveLength(1)
    expect(panel.match(/FULL_VERSION_CONFIG\.checkoutUrl/g)).toHaveLength(2)
  })
})

describe('the reference of the consent (Stripe client_reference_id)', () => {
  const NOW = Date.UTC(2026, 11, 2, 10, 30, 15, 999)
  const SECONDS = Math.floor(NOW / 1000)
  const fixed = () => 'abc123def456'

  it('is wz1_<unix seconds>_<12 characters a-z0-9>', () => {
    expect(consentReference(NOW, fixed)).toBe(`wz1_${SECONDS}_abc123def456`)
    expect(consentReference(NOW, fixed)).toMatch(CONSENT_REF_RE)
    // seconds, not milliseconds; rounded down
    expect(consentReference(1999, fixed)).toBe('wz1_1_abc123def456')
    // what Stripe takes: letters, digits, dash, underscore, 200 at most
    const real = consentReference()
    expect(real).toMatch(CONSENT_REF_RE)
    expect(real).toMatch(/^[A-Za-z0-9_-]{1,200}$/)
    expect(Math.abs(Number(real.split('_')[1]) - Date.now() / 1000)).toBeLessThan(5)
    // a random part that is not one is refused, not sent
    for (const bad of ['', 'abc', 'ABC123DEF456', 'abc123def45é', 'abc123def4567', 'abc 23def456']) {
      expect(() => consentReference(NOW, () => bad), bad).toThrow()
    }
  })

  it('the random part comes from the browser\'s random numbers and differs every time', () => {
    const many = new Set(Array.from({ length: 200 }, () => randomChars(12)))
    expect(many.size).toBe(200)
    for (const s of many) expect(s).toMatch(/^[a-z0-9]{12}$/)
    expect(randomChars(5)).toHaveLength(5)
    expect(read('src/lib/fullVersion.js')).not.toMatch(/Math\.random/)
  })

  it('is added to the Payment Link, and what the link carries stays', () => {
    expect(CONSENT_PARAM).toBe('client_reference_id')
    expect(checkoutUrlWithConsent('https://buy.stripe.com/abc123', NOW, fixed))
      .toBe(`https://buy.stripe.com/abc123?client_reference_id=wz1_${SECONDS}_abc123def456`)
    // other parameters and a hash stay
    const u = new URL(checkoutUrlWithConsent('https://buy.stripe.com/abc123?locale=de&prefilled_promo_code=X%20Y#top', NOW, fixed))
    expect(u.origin + u.pathname).toBe('https://buy.stripe.com/abc123')
    expect([...u.searchParams.keys()]).toEqual(['locale', 'prefilled_promo_code', 'client_reference_id'])
    expect(u.searchParams.get('locale')).toBe('de')
    expect(u.searchParams.get('prefilled_promo_code')).toBe('X Y')
    expect(u.searchParams.get('client_reference_id')).toBe(`wz1_${SECONDS}_abc123def456`)
    expect(u.hash).toBe('#top')
    // one reference only: one already in the link is replaced
    const again = new URL(checkoutUrlWithConsent('https://buy.stripe.com/abc123?client_reference_id=old&x=1', NOW, fixed))
    expect(again.searchParams.getAll('client_reference_id')).toEqual([`wz1_${SECONDS}_abc123def456`])
    expect(again.searchParams.get('x')).toBe('1')
    // every call its own
    const a = checkoutUrlWithConsent('https://buy.stripe.com/abc123')
    const b = checkoutUrlWithConsent('https://buy.stripe.com/abc123')
    expect(a).not.toBe(b)
    expect(new URL(a).searchParams.get('client_reference_id')).toMatch(CONSENT_REF_RE)
  })

  it('no shop, no address', () => {
    for (const none of ['', null, undefined, 'buy.stripe.com/abc', 'http://buy.stripe.com/abc', 'javascript:alert(1)', '/kaufen']) {
      expect(checkoutUrlWithConsent(none, NOW, fixed), String(none)).toBe('')
    }
    // the shipped link (live since the launch) gets the consent reference
    expect(checkoutUrlWithConsent(FULL_VERSION_CONFIG.checkoutUrl, NOW, fixed)).toMatch(/^https:\/\/buy\.stripe\.com\/[A-Za-z0-9]+\?client_reference_id=wz1_/)
  })
})
