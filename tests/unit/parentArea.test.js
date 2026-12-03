// The parent area's navigation (src/screens/ParentScreen.jsx): one tab per
// part instead of one long page. Every part is reachable from the tab row,
// exactly one tab is chosen and names its panel, "Vollversion" is a tab only
// with the paywall on, and every control the long page had is still there,
// in the tab it moved to. Rendered tab by tab on the server (no browser);
// the folds are native <details>, so what they hold is in the markup.
import { describe, it, expect, afterEach } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ParentArea, AREAS, shownAreas } from '../../src/screens/ParentScreen.jsx'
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
const tabsOf = html => [...html.matchAll(/<button[^>]*role="tab"[^>]*>/g)].map(m => ({
  id: m[0].match(/id="pa-tab-([a-z]+)"/)[1],
  label: m[0].match(/aria-label="([^"]+)"/)[1].replace(/&amp;/g, "&"),
  selected: /aria-selected="true"/.test(m[0]),
  tabindex: m[0].match(/tabindex="(-?\d)"/)?.[1],
}))
const text = html => html.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/\s+/g, ' ')

afterEach(() => setPaywallForTests(null))

describe('the parent area in tabs', () => {
  it('has a tab for every part, in a tablist, with the paywall on', () => {
    setPaywallForTests(true)
    const html = render()
    expect(html).toMatch(/role="tablist"[^>]*aria-label="Bereiche"/)
    expect(tabsOf(html).map(t => t.label)).toEqual(['Kinder', 'Spiele', 'Einstellungen', 'Vollversion', 'Daten & Recht'])
    expect(shownAreas().map(a => a.id)).toEqual(AREAS.map(a => a.id))
  })

  it('without the paywall there is no "Vollversion" tab and nothing about buying, in any tab', () => {
    setPaywallForTests(false)
    expect(shownAreas().map(a => a.id)).toEqual(['kids', 'games', 'settings', 'data'])
    for (const a of shownAreas()) {
      const html = render({ initialTab: a.id })
      expect(tabsOf(html).map(t => t.id)).toEqual(['kids', 'games', 'settings', 'data'])
      expect(text(html), a.id).not.toMatch(/Vollversion|Stripe|Lizenzserver|€|kaufen|Freischalten|Code der/i)
      expect(html).not.toContain('id="vollversion"')
    }
    // asked for, the tab that is not there falls back to the first
    expect(tabsOf(render({ initialTab: 'full' })).find(t => t.selected).id).toBe('kids')
    expect(tabsOf(render({ focus: 'fullversion' })).find(t => t.selected).id).toBe('kids')
    expect(text(render({ initialTab: 'data' }))).toContain('schickt nichts an andere Server')
  })

  it('every tab can be chosen: exactly one is selected, focusable, and names its panel', () => {
    setPaywallForTests(true)
    for (const a of shownAreas()) {
      const html = render({ initialTab: a.id })
      const tabs = tabsOf(html)
      expect(tabs.filter(t => t.selected).map(t => t.id), a.id).toEqual([a.id])
      // roving focus: only the chosen tab is in the Tab order, the arrow keys reach the others
      expect(tabs.map(t => t.tabindex)).toEqual(tabs.map(t => (t.selected ? '0' : '-1')))
      expect(html).toContain(`aria-controls="pa-panel-${a.id}"`)
      expect(html).toMatch(new RegExp(`role="tabpanel" id="pa-panel-${a.id}" aria-labelledby="pa-tab-${a.id}"`))
      expect(html).toContain('aria-label="Elternbereich schließen"')
    }
  })

  it('opens on "Kinder", and on "Vollversion" when a locked game sent the parents', () => {
    setPaywallForTests(true)
    expect(tabsOf(render()).find(t => t.selected).id).toBe('kids')
    const html = render({ focus: 'fullversion' })
    expect(tabsOf(html).find(t => t.selected).id).toBe('full')
    expect(html).toContain('id="vollversion"')
  })

  it('the child the tabs "Kinder" and "Spiele" are about is chosen at the top of both', () => {
    setPaywallForTests(true)
    for (const tab of ['kids', 'games']) {
      const html = render({ initialTab: tab })
      const from = html.indexOf('<div role="group" aria-label="Kind wählen"')
      expect(from, tab).toBeGreaterThan(html.indexOf('role="tabpanel"'))
      const group = html.slice(from, html.indexOf('px-panel', from))
      expect(text(group)).toMatch(/Mia heute 0 Min\. .*Leo heute 0 Min\./)
      expect(group.match(/aria-pressed="true"/g)).toHaveLength(1)
    }
    // one child alone: no picker
    const one = { ...STATE, profiles: { p1: STATE.profiles.p1 } }
    expect(render({ initialTab: 'kids' }, one)).not.toContain('aria-label="Kind wählen"')
  })

  it('every control of the former long page is still there, in its tab', () => {
    setPaywallForTests(true)
    const tab = Object.fromEntries(shownAreas().map(a => [a.id, render({ initialTab: a.id })]))
    const has = (id, needles) => { for (const n of needles) expect(tab[id], `${id}: ${n}`).toContain(n) }
    // Kinder: the numbers, what is hard, the learning report, edit, reset and delete the child
    has('kids', ['Mia, 6 Jahre', 'Zuletzt: ', 'letzte 7 Tage', 'Sterne', 'gemeistert', 'gerade keine Serie',
      'Fällt gerade schwer: ', 'Kuckucksuhr', '1 Spiel ist ausgeblendet', 'Lernbericht: Mia', 'So lernt dein Kind mit Tolubi',
      'Mia verwalten', 'Name und Alter ändern', 'Mia zurücksetzen', 'Mia löschen'])
    // Spiele: every game, by world, with its switch, its start level and its reset
    has('games', ['Spiele von Mia', '23 von 24 Spielen an', ...WORLDS.map(w => `data-world="${w.id}"`)])
    for (const m of MODULES) {
      has('games', [`role="switch" aria-checked="${m.id === 'weight' ? 'false' : 'true'}" aria-label="${m.title} anzeigen"`, `aria-label="${m.title} zurücksetzen"`])
      if (hasLevels(m.id)) has('games', [`aria-label="${m.title}: Start-Level"`])
    }
    // Einstellungen: sound, time, the PIN
    has('settings', ['aria-label="Musik"', 'aria-label="Lautstärke der Musik"', 'aria-label="Lautstärke von Tolubis Stimme"',
      'Spielzeit am Tag', 'Für heute ist Schluss', 'ohne Grenze', ...[15, 20, 30, 45, 60, 90].map(m => `${m} Min.`), 'PIN festlegen'])
    expect(tab.settings.match(/role="radio"/g)).toHaveLength(7)
    // Vollversion: the panel as it is, and the withdrawal
    has('full', ['id="vollversion"', 'Code eingeben', 'inkl. MwSt., kein Abo'])
    expect(tab.full).toMatch(/<a href="[^"]*\/widerruf\.html"[^>]*>Vertrag widerrufen<\/a>/)
    // Daten & Recht: backup, the legal pages, the error log, everything deleted
    has('data', ['Sicherung herunterladen', 'Sicherung laden', 'type="file"', 'Fehler-Log', 'Keine Fehler aufgezeichnet.',
      'Alle Daten auf diesem Gerät löschen', '>Alle Daten löschen<', 'Für den Kauf gelten die AGB'])
    const nav = tab.data.match(/<nav aria-label="Rechtliches"[\s\S]*?<\/nav>/)[0]
    expect([...nav.matchAll(/href="[^"]*?\/([a-z]+\.html)"[^>]*>([^<]+)</g)].map(m => [m[1], m[2]])).toEqual([
      ['impressum.html', 'Impressum'], ['datenschutz.html', 'Datenschutzerklärung'], ['agb.html', 'AGB und Kundeninformationen'],
      ['widerruf.html', 'Vertrag widerrufen'], ['lizenzen.html', 'Lizenzen (Schriften und Programmteile)'],
    ])
    // deleting everything is the last part of its tab, set apart in red
    expect(tab.data.lastIndexOf('pa-card--danger')).toBeGreaterThan(tab.data.indexOf('aria-label="Rechtliches"'))
  })

  it('the folds are real buttons for the keyboard and big enough for a finger', async () => {
    setPaywallForTests(true)
    const html = render({ initialTab: 'games' })
    // a <summary> per world and per game
    expect(html.match(/<summary class="pa-fold-summary"/g)).toHaveLength(WORLDS.length + MODULES.length)
    const { readFileSync } = await import('node:fs')
    const css = readFileSync(new URL('../../src/styles/parent.css', import.meta.url), 'utf8')
    expect(css).toMatch(/\.pa-fold-summary \{[^}]*min-height: 52px/)
    expect(css).toMatch(/\.pa-game-more > \.pa-fold-summary \{[^}]*min-height: 48px/)
    expect(css).toMatch(/\.pa-switch \{[^}]*min-height: 48px/)
    expect(css).toMatch(/\.pa-tab \{[^}]*min-height: 62px/)
  })
})
