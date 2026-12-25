// The parent area's navigation (src/screens/ParentScreen.jsx): an overview
// (the child, the full version, a list with the state of every setting) and
// one short page per row. Every page is reachable from the overview, the
// full version is offered prominently only with the paywall on and not
// bought yet, and every control the long page had is still there, on the
// page it moved to. Rendered page by page on the server (no browser); the
// folds are native <details>, so what they hold is in the markup.
import { describe, it, expect, afterEach } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ParentArea, PAGES, shownPages } from '../../src/screens/ParentScreen.jsx'
import { AppContext, initialState, hasLevels } from '../../src/AppContext.jsx'
import { MODULES, WORLDS } from '../../src/modules.js'
import { setPaywallForTests } from '../../src/lib/fullVersion.js'

// two fictional children; Mia has played a little, one game is switched off
const kid = (id, name, age, extra = {}) => ({
  id, name, age, avatar: '🦊', progress: {}, streak: { count: 0, lastDate: null },
  dailyMission: { date: null, missions: [], completedIds: [] }, lastPlayed: null,
  shapePicked: true, shapes: ['chick'], shape: 'chick', ...extra,
})
const STATE = {
  ...initialState, screen: 'home', activeProfileId: 'p1',
  profiles: {
    p1: kid('p1', 'Mia', 6, {
      hiddenGames: ['weight'],
      progress: { clock: { currentLevel: 1, levelStars: { 1: 1 }, plays: 3, lastStars: 0 } },
    }),
    p2: kid('p2', 'Leo', 4),
  },
}
const render = (props = {}, state = STATE) => renderToStaticMarkup(createElement(AppContext.Provider,
  { value: { state, dispatch: () => {} } }, createElement(ParentArea, { onClose: () => {}, ...props })))
// the rows of the overview: the page each leads to, and its words
const rowsOf = html => [...html.matchAll(/<button class="pa-item" data-page="([a-z]+)">([\s\S]*?)<\/button>/g)].map(m => [m[1], text(m[2]).trim()])
const pageOf = html => html.match(/data-area="([a-z]+)"/)[1]
const text = html => html.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/\s+/g, ' ')

afterEach(() => setPaywallForTests(null))

describe('the parent area: an overview and its pages', () => {
  const ids = PAGES.map(p => p.id)

  it('opens on the overview, with a row for every page and the state of the settings in it', () => {
    setPaywallForTests(true)
    const html = render()
    expect(pageOf(html)).toBe('home')
    expect(html).not.toContain('Zurück zur Übersicht')
    const reachable = [...html.matchAll(/data-page="([a-z]+)"/g)].map(m => m[1])
    expect(reachable.sort()).toEqual([...ids].sort())
    const rows = Object.fromEntries(rowsOf(html))
    expect(rows.report).toMatch(/Lernstand 1 von 24 gespielt/)
    expect(rows.games).toMatch(/Spiele auswählen 1 ausgeblendet/)
    expect(rows.time).toMatch(/ohne Grenze/)
    expect(rows.pin).toMatch(/nicht festgelegt/)
    expect(rows.language).toMatch(/Sprache Deutsch/)
    expect(text(html)).toMatch(/Mia, 6 Jahre/)
    for (const n of ['Zuletzt: ', 'letzte 7 Tage', 'keine Serie', 'Fällt gerade schwer: ', 'Kuckucksuhr']) expect(text(html)).toContain(n)
    // nothing is deleted from the overview
    expect(html).not.toContain('px-btn--red')
  })

  it('every page has its title, the way back and the way out', () => {
    setPaywallForTests(true)
    for (const p of shownPages()) {
      const html = render({ initialPage: p.id })
      expect(pageOf(html), p.id).toBe(p.id)
      expect(text(html.match(/<h2[\s\S]*?<\/h2>/)[0]).trim()).toBe(p.title('Mia'))
      expect(html).toContain('aria-label="Zurück zur Übersicht"')
      expect(html).toContain('aria-label="Elternbereich schließen"')
    }
  })

  it('the full version is offered on the overview before the settings, with its price, until it is bought', () => {
    setPaywallForTests(true)
    const html = render()
    const card = html.match(/<section class="pa-buy"[\s\S]*?<\/section>/)[0]
    for (const n of ['Alle 24 Spiele freischalten', '5 Spiele frei', 'anderen 19', '9,99 € einmalig', 'inkl. MwSt., kein Abo', 'Vollversion ansehen']) expect(text(card)).toContain(n)
    expect(html.indexOf('data-buy-card')).toBeLessThan(html.indexOf('class="pa-group"'))
    for (const p of ['report', 'games']) expect(text(render({ initialPage: p }))).toContain('19 weitere Spiele mit der Vollversion')
    // bought: no more offers, a plain row says it is active
    const full = { ...STATE, fullVersion: { key: 'K', instanceId: 'i', activatedAt: '2026-12-01T00:00:00Z', lastCheck: Date.now() } }
    expect(render({}, full)).not.toContain('data-buy-card')
    expect(Object.fromEntries(rowsOf(render({}, full))).full).toMatch(/Vollversion aktiv/)
    for (const p of ['report', 'games']) expect(text(render({ initialPage: p }, full))).not.toContain('weitere Spiele mit')
  })

  it('without the paywall there is nothing about buying, on any page', () => {
    setPaywallForTests(false)
    expect(shownPages().map(p => p.id)).toEqual(ids.filter(id => id !== 'full'))
    for (const id of [null, ...shownPages().map(p => p.id)]) {
      const html = render({ initialPage: id })
      expect(text(html), id).not.toMatch(/Vollversion|Stripe|Lizenzserver|€|kaufen|Freischalten|Code der/i)
      expect(html).not.toContain('id="vollversion"')
    }
    // asked for, the page that is not there is the overview
    expect(pageOf(render({ initialPage: 'full' }))).toBe('home')
    expect(pageOf(render({ focus: 'fullversion' }))).toBe('home')
    expect(text(render({ initialPage: 'legal' }))).toContain('schickt nichts an andere Server')
  })

  it('a locked game sends the parents straight to "Vollversion": the price and the purchase before the list of games', () => {
    setPaywallForTests(true)
    const html = render({ focus: 'fullversion' })
    expect(pageOf(html)).toBe('full')
    expect(html).toContain('id="vollversion"')
    expect(html.indexOf('9,99 € einmalig')).toBeLessThan(html.indexOf('Jetzt kaufen'))
    expect(html.indexOf('Jetzt kaufen')).toBeLessThan(html.indexOf('schon frei'))
    // which games are bought is shown there (AGB, section 2)
    for (const m of MODULES) expect(html).toContain(m.title)
  })

  it('the child is chosen at the top of the overview', () => {
    const html = render()
    const group = html.match(/<div role="group" aria-label="Kind wählen"[\s\S]*?<\/div>/)[0]
    expect(text(group)).toMatch(/Mia .*Leo/)
    expect(group.match(/aria-pressed="true"/g)).toHaveLength(1)
    // one child alone: no picker; none: the overview still opens
    expect(render({}, { ...STATE, profiles: { p1: STATE.profiles.p1 } })).not.toContain('aria-label="Kind wählen"')
    expect(text(render({}, { ...STATE, activeProfileId: null, profiles: {} }))).toContain('Noch kein Kind')
  })

  it('every control is there, on its page', () => {
    setPaywallForTests(true)
    const page = Object.fromEntries(shownPages().map(p => [p.id, render({ initialPage: p.id })]))
    const has = (id, needles) => { for (const n of needles) expect(page[id], `${id}: ${n}`).toContain(n) }
    has('report', ['Sterne', 'gemeistert', 'Angefangen', 'Noch nicht gespielt', ...WORLDS.map(w => `data-report-world="${w.id}"`)])
    for (const m of MODULES) has('report', [m.title])
    has('profile', ['value="Mia"', 'aria-label="Alter"', 'Speichern', 'Mia zurücksetzen', 'Mia löschen'])
    has('games', ['23 von 24 Spielen an', ...WORLDS.map(w => `data-world="${w.id}"`)])
    for (const m of MODULES) {
      expect(page.games).toMatch(new RegExp(`role="switch" aria-checked="${m.id === 'weight' ? 'false' : 'true'}"[^>]*aria-label="${m.title} anzeigen"`))
      has('games', [`aria-label="${m.title} zurücksetzen"`])
      if (hasLevels(m.id)) has('games', [`aria-label="${m.title}: Start-Level"`])
    }
    has('time', ['Für heute ist Schluss', 'ohne Grenze', ...[15, 20, 30, 45, 60, 90].map(m => `${m} Min.`)])
    expect(page.time.match(/role="radio"/g)).toHaveLength(7)
    has('sound', ['aria-label="Musik"', 'aria-label="Lautstärke der Musik"', 'aria-label="Lautstärke von Tolubis Stimme"'])
    has('language', ['role="radio" aria-checked="true" lang="de"', 'role="radio" aria-checked="false" lang="en"', '>Deutsch<', '>English<'])
    has('pin', ['Eltern-PIN festlegen', 'Neue PIN (4 Ziffern)', 'PIN speichern'])
    has('full', ['id="vollversion"', 'Code eingeben', 'inkl. MwSt., kein Abo'])
    expect(page.full).toMatch(/<a href="[^"]*\/widerruf\.html"[^>]*>Vertrag widerrufen<\/a>/)
    has('why', ['Was du tun kannst', 'Die richtige Schwierigkeit', 'Mueller &amp; Dweck'])
    has('data', ['Sicherung herunterladen', 'Sicherung laden', 'type="file"', 'Fehler-Log', 'Keine Fehler aufgezeichnet.',
      'Alle Daten auf diesem Gerät löschen', '>Alle Daten löschen<'])
    // deleting everything is the last part of its page, set apart in red
    expect(page.data.lastIndexOf('pa-card--danger')).toBeGreaterThan(page.data.indexOf('Fehler-Log'))
    has('legal', ['Für den Kauf gelten die AGB'])
    const nav = page.legal.match(/<nav aria-label="Rechtliches"[\s\S]*?<\/nav>/)[0]
    expect([...nav.matchAll(/href="[^"]*?\/([a-z]+\.html)"[^>]*>([^<]+)</g)].map(m => [m[1], m[2]])).toEqual([
      ['impressum.html', 'Impressum'], ['datenschutz.html', 'Datenschutzerklärung'], ['agb.html', 'AGB und Kundeninformationen'],
      ['widerruf.html', 'Vertrag widerrufen'], ['lizenzen.html', 'Lizenzen (Schriften und Programmteile)'],
    ])
  })

  it('rows, folds and switches are big enough for a finger', async () => {
    setPaywallForTests(true)
    // a <summary> per world and per game
    expect(render({ initialPage: 'games' }).match(/<summary class="pa-fold-summary"/g)).toHaveLength(WORLDS.length + MODULES.length)
    const { readFileSync } = await import('node:fs')
    const css = readFileSync(new URL('../../src/styles/parent.css', import.meta.url), 'utf8')
    expect(css).toMatch(/\.pa-item, \.pa-list \.pa-fold-summary \{[^}]*min-height: 56px/)
    expect(css).toMatch(/\.pa-game-more > \.pa-fold-summary \{[^}]*min-height: 56px/)
    expect(css).toMatch(/\.pa-toggle \{[^}]*min-height: 56px/)
    expect(css).toMatch(/\.pa-head-btn \{[^}]*height: 48px/)
  })
})
