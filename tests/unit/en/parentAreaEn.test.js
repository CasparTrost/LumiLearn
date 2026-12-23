// The parent area of the English app: nothing is sold on the web there (no
// Stripe, no consent box), the full version is bought in the Android app and
// its code opens the games here as well. Every page is in English.
import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
vi.hoisted(() => { globalThis.__TOLUBI_LANG__ = 'en' })
import { ParentArea, shownPages } from '../../../src/screens/ParentScreen.jsx'
import FullVersionPanel from '../../../src/components/FullVersionPanel.jsx'
import { PARENT_INFO } from '../../../src/components/ParentInfo.jsx'
import { dayStreakShown } from '../../../src/lib/dayStreak.js'
import { AppContext, initialState } from '../../../src/AppContext.jsx'
import { MODULES } from '../../../src/modules.js'
import { FULL_VERSION_CONFIG } from '../../../src/lib/fullVersionConfig.js'
import { FREE_GAMES, REASON_TEXT, CHECKOUT_DONE_TEXT, CHECKOUT_FAIL_TEXT, setPaywallForTests } from '../../../src/lib/fullVersion.js'

const kid = { id: 'p1', name: 'Mia', age: 6, avatar: '🦊', progress: {}, streak: { count: 0, lastDate: null },
  dailyMission: { date: null, missions: [], completedIds: [] }, lastPlayed: null, shapePicked: true, shapes: ['chick'], shape: 'chick' }
const STATE = { ...initialState, screen: 'home', activeProfileId: 'p1', profiles: { p1: kid } }
const FULL = { key: 'K', instanceId: 'i', activatedAt: '2026-12-01T10:00:00Z', lastCheck: Date.now(), lastTry: Date.now() }
const render = (el, state = STATE) => renderToStaticMarkup(createElement(AppContext.Provider, { value: { state, dispatch: () => {} } }, el))
const text = html => html.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ')
const GERMAN = /[äöüÄÖÜß„]|\b(und|der|die|das|nicht|Kind|Spiele?|Sterne|Vollversion|Eltern|Zurück|einmalig)\b/

beforeAll(() => setPaywallForTests(true))
afterAll(() => setPaywallForTests(null))

describe('the full version in the English app', () => {
  it('is not sold on the web: no consent box, no order button, no Stripe', () => {
    const html = render(createElement(FullVersionPanel, {}))
    expect(FULL_VERSION_CONFIG.checkoutUrl).not.toBe('')
    expect(html).not.toMatch(/type="checkbox"|stripe|Jetzt kaufen|fv-buy-|data-buy-summary|MwSt|buy now/i)
  })
  it('names the price and leads to the Android app; the field for a code stays', () => {
    const html = render(createElement(FullVersionPanel, {}))
    expect(text(html)).toContain('€9.99 one-time purchase, no subscription')
    const link = html.match(/<a\b[^>]*>\s*Get it on Google Play\s*<\/a>/)[0]
    expect(link).toContain('href="https://play.google.com/store/apps/details?id=de.brozilla.tolubi&amp;hl=en"')
    expect(link).toContain('target="_blank"')
    expect(link).toContain('rel="noopener noreferrer"')
    expect(html).toContain('id="fv-code"')
    expect(html).toContain('>Unlock</button>')
  })
  it('says before the purchase that it opens nothing in the browser for buyers in the USA', () => {
    expect(text(render(createElement(FullVersionPanel, {})))).toContain('In the United States, there is no code: the full version then works in the Android app only.')
  })
  it('does not show the days played in a row (lib/dayStreak.js)', () => {
    const today = new Date(); const d = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
    const s = { ...STATE, profiles: { p1: { ...kid, streak: { count: 5, lastDate: d } } } }
    expect(text(render(createElement(ParentArea, { onClose: () => {} }), s))).not.toMatch(/in a row|streak/)
    expect(dayStreakShown()).toBe(false)
  })
  it('bought: says since when, and how to take the code off this device', () => {
    const html = text(render(createElement(FullVersionPanel, {}), { ...STATE, fullVersion: FULL }))
    expect(html).toContain('Full version active since December 1, 2026')
    // the button the message about too many devices names
    expect(html).toContain('Remove code from this device')
    expect(REASON_TEXT.limit).toContain('“Remove code from this device”')
  })
})

describe('the parent area in English', () => {
  it('has no German text on any page, bought or not', () => {
    for (const fullVersion of [null, FULL, { revokedAt: 'x' }]) for (const id of [null, ...shownPages().map(p => p.id)]) {
      const html = render(createElement(ParentArea, { onClose: () => {}, initialPage: id }), { ...STATE, fullVersion })
      const labels = [...html.matchAll(/(?:aria-label|title|placeholder)="([^"]*)"/g)].map(m => m[1]).join(' ')
      expect(`${text(html)} ${labels}`, String(id)).not.toMatch(GERMAN)
    }
    for (const t of [CHECKOUT_DONE_TEXT, ...Object.values(CHECKOUT_FAIL_TEXT), ...Object.values(REASON_TEXT)]) expect(t).not.toMatch(GERMAN)
  })
  it('"For parents" on the welcome screen says what is true', () => {
    expect(PARENT_INFO).toHaveLength(5)
    expect(PARENT_INFO[0]).toContain(`${MODULES.length} games`)
    expect(FREE_GAMES).toHaveLength(5)
    expect(PARENT_INFO[3]).toMatch(/^Five games are free\./)
  })
})
