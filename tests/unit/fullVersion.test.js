// The free version and the full version (lib/fullVersion.js): which games
// are free, every way into a game gated, the code activated (and what a
// failure says), the way back from the Stripe checkout (the code fetched
// and activated without typing), the monthly check that never locks a child
// out on a network error, and a backup without the code. All of it with the paywall
// on (it is off by default until the shop exists); at the end, the app
// without the paywall and the device override that can only turn it on.
import { describe, it, expect, vi, beforeAll, afterAll, beforeEach, afterEach } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { readFileSync, readdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  FREE_GAMES, isFree, isLocked, hasFullVersion, playableOnly, cleanFullVersion, needsRevalidate,
  activate, revalidate, deactivate, cleanCode, REVALIDATE_MS, RETRY_MS, DAY_MS, TEST_CODE, REASON_TEXT,
  paywallOn, setPaywallForTests, hasCode, PAYWALL_KEY,
  claim, completeCheckout, checkoutSessionFromUrl, withoutCheckoutParam, CHECKOUT_PARAM, CLAIM_TRIES,
  CHECKOUT_DONE_TEXT, CHECKOUT_FAIL_TEXT, checkoutFailText,
} from '../../src/lib/fullVersion.js'
import FullVersionPanel from '../../src/components/FullVersionPanel.jsx'
import CheckoutReturn from '../../src/components/CheckoutReturn.jsx'
import { FULL_VERSION_CONFIG } from '../../src/lib/fullVersionConfig.js'
import { reducer, migrateToV2, initialState, saveData, backupData, todayStr, AppContext } from '../../src/AppContext.jsx'
import { MODULES, WORLDS, recommend, playableModules } from '../../src/modules.js'
import { planJourney } from '../../src/lib/learning.js'
import { startStop } from '../../src/lib/journeyNav.js'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const read = p => readFileSync(join(ROOT, p), 'utf8')

const NOW = Date.UTC(2026, 11, 1, 10)
const FULL = { key: 'ABCD-1234', instanceId: 'inst-1', activatedAt: '2026-11-01T10:00:00.000Z', lastCheck: NOW, lastTry: NOW }
const kid = (id, more = {}) => ({ id, name: 'Mia', age: 6, avatar: '🦊', progress: {}, ...more })
const stateWith = (fullVersion = null, profiles = { p1: kid('p1') }) => {
  const m = migrateToV2({ version: 2, language: 'de', activeProfileId: Object.keys(profiles)[0], settings: {}, profiles, fullVersion })
  return { ...initialState, ...m, screen: 'home' }
}
const LOCKED_IDS = MODULES.map(m => m.id).filter(id => !FREE_GAMES.includes(id))

// a fetch that answers like the licence server
const answer = (status, body) => vi.fn(async () => ({ status, ok: status < 300, json: async () => body }))
const meta = { store_id: 11, product_id: 22, variant_id: 33 }
// what our licence server says of itself (training-optimizer functions/lib/tolubiLicense.js META)
const OURS = { store_id: 'brozilla', product_id: 'tolubi-vollversion' }

// the panel as the parent area renders it
const renderPanel = (fullVersion = null) => renderToStaticMarkup(
  createElement(AppContext.Provider, { value: { state: stateWith(fullVersion), dispatch: () => {} } }, createElement(FullVersionPanel, {})))

// what ships: since the launch (December 2026) the paywall is on and the live Payment Link is set.
// The describes that check the state before the launch switch the config off themselves and put it back.
const SHIPPED = { paywall: FULL_VERSION_CONFIG.paywall, checkoutUrl: FULL_VERSION_CONFIG.checkoutUrl }
// everything above the last describe: the paywall on
beforeAll(() => setPaywallForTests(true))
afterAll(() => setPaywallForTests(null))

describe('the free games', () => {
  it('are five, one per world, the ones the owner chose', () => {
    expect(FREE_GAMES).toEqual(['number-intro', 'letter-intro', 'shapes-land', 'emotions', 'coloring'])
    for (const id of FREE_GAMES) expect(MODULES.some(m => m.id === id), id).toBe(true)
    const worlds = FREE_GAMES.map(id => MODULES.find(m => m.id === id).world)
    expect(new Set(worlds).size).toBe(5)
    expect(new Set(worlds)).toEqual(new Set(WORLDS.map(w => w.id)))
  })
  it('the other 19 are locked without the full version, none with it', () => {
    expect(LOCKED_IDS).toHaveLength(19)
    for (const id of LOCKED_IDS) { expect(isLocked(id, null)).toBe(true); expect(isLocked(id, FULL)).toBe(false) }
    for (const id of FREE_GAMES) { expect(isFree(id)).toBe(true); expect(isLocked(id, null)).toBe(false) }
    expect(playableOnly(MODULES, null).map(m => m.id).sort()).toEqual([...FREE_GAMES].sort())
    expect(playableOnly(MODULES, FULL)).toHaveLength(24)
  })
  it('a revoked or broken entitlement unlocks nothing; an old one works offline for good', () => {
    expect(hasFullVersion({ revokedAt: '2026-12-01' })).toBe(false)
    expect(hasFullVersion({ key: '' })).toBe(false)
    expect(hasFullVersion(null)).toBe(false)
    // checked last three years ago: still the full version (no network needed)
    expect(hasFullVersion({ ...FULL, lastCheck: NOW - 3 * 365 * DAY_MS })).toBe(true)
  })
  it('cleans what a save says', () => {
    expect(cleanFullVersion({ key: '  K-1 ', instanceId: 7, lastCheck: 'x' })).toMatchObject({ key: 'K-1', instanceId: null, lastCheck: 0 })
    expect(cleanFullVersion({ key: 5 })).toBe(null)
    expect(cleanFullVersion('yes')).toBe(null)
    expect(cleanFullVersion({ revokedAt: 'then', key: 'K' })).toEqual({ revokedAt: 'then' })
  })
})

describe('every way into a game is gated', () => {
  it('START_GAME of a locked game opens no game but "Dieses Spiel schläft noch" on the home screen', () => {
    const s = stateWith(null)
    for (const id of LOCKED_IDS) {
      const r = reducer({ ...s, screen: 'results' }, { type: 'START_GAME', payload: { moduleId: id, level: 3 } })
      expect(r.screen, id).toBe('home')
      expect(r.lockedGame).toBe(id)
      expect(r.currentGame).toBe(null)
    }
    for (const id of FREE_GAMES) expect(reducer(s, { type: 'START_GAME', payload: { moduleId: id, level: 1 } }).screen).toBe('game')
    const full = stateWith(FULL)
    for (const id of LOCKED_IDS) expect(reducer(full, { type: 'START_GAME', payload: { moduleId: id, level: 1 } }).screen).toBe('game')
    // closed again
    const shown = reducer(s, { type: 'START_GAME', payload: { moduleId: 'maze', level: 1 } })
    expect(reducer(shown, { type: 'LOCKED_CLOSE' }).lockedGame).toBe(null)
  })
  it('a journey stop (Lumi\'s idea, the results, the movement break) goes through START_GAME', () => {
    const calls = []
    startStop(a => calls.push(a), { stops: [{ kind: 'new', moduleId: 'maze', level: 1 }] }, 0)
    expect(calls[0].type).toBe('START_GAME')
    expect(reducer(stateWith(null), calls[0]).lockedGame).toBe('maze')
  })
  it('nothing else in the app opens the game screen', () => {
    const walk = d => readdirSync(join(ROOT, d), { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(`${d}/${e.name}`) : /\.(js|jsx)$/.test(e.name) ? [`${d}/${e.name}`] : [])
    const opens = []
    for (const f of walk('src')) {
      const code = read(f)
      if (/screen:\s*'game'/.test(code) || /NAVIGATE',\s*payload:\s*'game'/.test(code)) opens.push(f)
    }
    expect(opens).toEqual(['src/AppContext.jsx'])
    // and there only in START_GAME, after the lock check
    const ctx = read('src/AppContext.jsx')
    expect(ctx.match(/screen: 'game'/g)).toHaveLength(1)
    expect(ctx).toMatch(/case 'START_GAME':\n\s+if \(isLocked\(action\.payload\?\.moduleId, state\.fullVersion\)\)/)
    // the places that start games
    const starters = walk('src').filter(f => /type:\s*'START_GAME'/.test(read(f))).sort()
    expect(starters).toEqual(['src/lib/journeyNav.js', 'src/screens/HomeScreen.jsx', 'src/screens/ResultsScreen.jsx'])
  })
})

describe('only playable games are suggested in the free version', () => {
  it('recommend (the home screen\'s picks)', () => {
    const profile = kid('p1')
    for (let i = 0; i < 3; i++) {
      const picks = recommend({ progress: {}, profile, count: 6, lastPlayed: { moduleId: 'maze' } })
      expect(picks.length).toBeGreaterThan(0)
      for (const { mod } of picks) expect(FREE_GAMES, mod.id).toContain(mod.id)
    }
    const all = recommend({ progress: {}, profile, count: 6, fullVersion: FULL }).map(p => p.mod.id)
    expect(all.some(id => !FREE_GAMES.includes(id))).toBe(true)
    expect(playableModules({ hiddenGames: ['emotions'] }, null).map(m => m.id)).not.toContain('emotions')
  })
  it('today\'s ideas (journey) and the missions, for every age', () => {
    for (const age of [4, 5, 6, 7]) {
      let s = stateWith(null, { p1: kid('p1', { age }) })
      s = reducer(s, { type: 'ENSURE_DAILY_MISSION' })
      const stops = s.profiles.p1.journey.stops
      expect(stops.filter(st => st.moduleId).length, `age ${age}`).toBeGreaterThan(0)
      for (const st of stops) if (st.moduleId) expect(FREE_GAMES, `age ${age}: ${st.moduleId}`).toContain(st.moduleId)
      expect(stops.some(st => st.kind === 'move')).toBe(true)
    }
  })
  it('a journey of today with a locked game in it (code removed) is planned again', () => {
    let s = stateWith(FULL)
    s = reducer(s, { type: 'ENSURE_DAILY_MISSION' })
    s.profiles.p1.journey = { date: todayStr(), stops: [{ kind: 'warmup', moduleId: 'maze', level: 1 }, { kind: 'move' }, { kind: 'new', moduleId: 'emotions', level: 1 }], done: [0], chest: null }
    s = reducer(s, { type: 'FULL_VERSION_REMOVE' })
    expect(s.fullVersion).toBe(null)
    for (const st of s.profiles.p1.journey.stops) if (st.moduleId) expect(FREE_GAMES).toContain(st.moduleId)
    // and when the save already had one (an old save, another tab): on the next look
    s.profiles.p1.journey = { date: todayStr(), stops: [{ kind: 'new', moduleId: 'clock', level: 1 }], done: [], chest: null }
    s = reducer(s, { type: 'ENSURE_DAILY_MISSION' })
    expect(s.profiles.p1.journey.stops.some(st => st.moduleId === 'clock')).toBe(false)
  })
  it('with the code entered, a journey not started yet gets the new games at once', () => {
    let s = reducer(stateWith(null, { p1: kid('p1', { age: 7 }) }), { type: 'ENSURE_DAILY_MISSION' })
    expect(s.profiles.p1.journey.stops.every(st => !st.moduleId || FREE_GAMES.includes(st.moduleId))).toBe(true)
    s = reducer(s, { type: 'FULL_VERSION_SET', payload: FULL })
    expect(s.profiles.p1.journey.stops.some(st => st.moduleId && !FREE_GAMES.includes(st.moduleId))).toBe(true)
  })
  it('planJourney itself only uses the games it is given', () => {
    const mods = playableOnly(MODULES, null)
    const stops = planJourney({ mods, progress: {}, age: 7, maxLevels: {}, today: '2026-12-01' })
    for (const st of stops) if (st.moduleId) expect(FREE_GAMES).toContain(st.moduleId)
  })
  it('the parents can\'t switch off every free game in the free version (nothing would be left to play)', () => {
    let s = stateWith(null)
    for (const id of FREE_GAMES) s = reducer(s, { type: 'SET_GAME_HIDDEN', payload: { id, hidden: true, profileId: 'p1' } })
    const left = FREE_GAMES.filter(id => !s.profiles.p1.hiddenGames.includes(id))
    expect(left).toHaveLength(1)
    expect(playableModules(s.profiles.p1, null)).toHaveLength(1)
    // with the full version they can
    let f = stateWith(FULL)
    for (const id of FREE_GAMES) f = reducer(f, { type: 'SET_GAME_HIDDEN', payload: { id, hidden: true, profileId: 'p1' } })
    expect(FREE_GAMES.every(id => f.profiles.p1.hiddenGames.includes(id))).toBe(true)
  })
  it('no "new game" mission once all free games were played', () => {
    const progress = Object.fromEntries(FREE_GAMES.map(id => [id, { currentLevel: 2, levelStars: { 1: 3 }, plays: 3 }]))
    for (let d = 0; d < 20; d++) {
      const s = reducer(stateWith(null, {}), { type: 'ADD_PROFILE', payload: { name: `K${d}`, age: 5 } })
      const id = s.activeProfileId
      const p = { ...s.profiles[id], progress: { ...s.profiles[id].progress, ...progress }, dailyMission: null }
      const s2 = reducer({ ...s, profiles: { [id]: p } }, { type: 'ENSURE_DAILY_MISSION' })
      expect(s2.profiles[id].dailyMission.missions.map(m => m.id)).not.toContain('newgame')
    }
  })
})

describe('activating a code', () => {
  const config = { ...FULL_VERSION_CONFIG, storeId: '11', productId: '22', licenseApi: 'https://licenses.example/v1/licenses' }
  it('the shop is Stripe and the licence server our own, behind the app\'s own server', () => {
    expect(FULL_VERSION_CONFIG.licenseApi).toBe('/api/licenses')
    expect(FULL_VERSION_CONFIG.storeId).toBe('brozilla')
    expect(FULL_VERSION_CONFIG.productId).toBe('tolubi-vollversion')
    expect(FULL_VERSION_CONFIG.price).toBe('9,99 €')
    // no word of the old shop where parents or the next developer read
    for (const f of ['src/lib/fullVersionConfig.js', 'src/components/FullVersionPanel.jsx', 'src/screens/ParentScreen.jsx', 'src/components/CheckoutReturn.jsx', 'build/csp.js']) {
      expect(read(f), f).not.toMatch(/lemon/i)
    }
    expect(read('src/lib/fullVersionConfig.js')).toMatch(/Stripe Payment Link/)
    expect(read('src/lib/fullVersionConfig.js')).toMatch(/\?kauf=\{CHECKOUT_SESSION_ID\}/)
  })
  it('with the shipped config the check goes to the app\'s own server, and our server\'s answer is taken', async () => {
    const fetchImpl = answer(200, { activated: true, error: null, license_key: { status: 'active' }, instance: { id: 'a'.repeat(32) }, meta: OURS })
    const r = await activate('TOLUBI-ABCD-EFGH-JKLM-NPQR', { fetchImpl, now: NOW, allowTest: false })
    expect(r.ok).toBe(true)
    expect(r.fullVersion).toMatchObject({ key: 'TOLUBI-ABCD-EFGH-JKLM-NPQR', instanceId: 'a'.repeat(32) })
    expect(fetchImpl.mock.calls[0][0]).toBe('/api/licenses/activate')
    // an answer that is not our licence server's for this product is refused
    const foreign = answer(200, { activated: true, instance: { id: 'i' }, meta })
    expect(await activate('ABCD', { fetchImpl: foreign, allowTest: false })).toEqual({ ok: false, reason: 'product' })
  })
  it('sends the request a browser can make without a preflight', async () => {
    const fetchImpl = answer(200, { activated: true, error: null, license_key: { status: 'active' }, instance: { id: 'inst-9' }, meta })
    const r = await activate('  ABCD-1234\n', { fetchImpl, now: NOW, config, allowTest: false })
    expect(r).toEqual({ ok: true, fullVersion: { key: 'ABCD-1234', instanceId: 'inst-9', activatedAt: new Date(NOW).toISOString(), lastCheck: NOW, lastTry: NOW } })
    const [url, init] = fetchImpl.mock.calls[0]
    expect(url).toBe('https://licenses.example/v1/licenses/activate')
    expect(init.method).toBe('POST')
    expect(init.headers).toEqual({ Accept: 'application/json' })
    expect(init.body).toBeInstanceOf(URLSearchParams)
    expect(Object.fromEntries(init.body)).toEqual({ license_key: 'ABCD-1234', instance_name: 'Tolubi (Web)' })
    expect(init.credentials).toBe('omit')
  })
  it('says why a code was not taken', async () => {
    const run = (status, body) => activate('ABCD', { fetchImpl: answer(status, body), now: NOW, config, allowTest: false })
    expect(await run(404, { activated: false, error: 'license_key not found.' })).toEqual({ ok: false, reason: 'invalid' })
    expect(await run(400, { activated: false, error: 'This license key has reached the activation limit.' })).toEqual({ ok: false, reason: 'limit' })
    expect(await run(500, null)).toEqual({ ok: false, reason: 'server' })
    expect(await run(429, { error: 'Too many' })).toEqual({ ok: false, reason: 'server' })
    const thrower = vi.fn(async () => { throw new TypeError('Failed to fetch') })
    expect(await activate('ABCD', { fetchImpl: thrower, config, allowTest: false })).toEqual({ ok: false, reason: 'network' })
    const never = vi.fn()
    expect(await activate('ABCD', { fetchImpl: never, online: false, config, allowTest: false })).toEqual({ ok: false, reason: 'offline' })
    expect(never).not.toHaveBeenCalled()
    expect(await activate('   ', { fetchImpl: never, config })).toEqual({ ok: false, reason: 'empty' })
    for (const k of ['empty', 'offline', 'network', 'server', 'invalid', 'limit', 'product']) expect(REASON_TEXT[k]).toBeTruthy()
  })
  it('refuses a key of another product and lets its activation go again', async () => {
    const calls = []
    const fetchImpl = vi.fn(async (url, init) => {
      calls.push([url, Object.fromEntries(init.body)])
      return url.endsWith('/activate')
        ? { status: 200, json: async () => ({ activated: true, instance: { id: 'inst-x' }, meta: { ...meta, product_id: 99 } }) }
        : { status: 200, json: async () => ({ deactivated: true }) }
    })
    expect(await activate('ABCD', { fetchImpl, config, allowTest: false })).toEqual({ ok: false, reason: 'product' })
    expect(calls[1]).toEqual(['https://licenses.example/v1/licenses/deactivate', { license_key: 'ABCD', instance_id: 'inst-x' }])
    // ids not configured yet: not checked
    const open = answer(200, { activated: true, instance: { id: 'i' }, meta: { store_id: 1, product_id: 2 } })
    expect((await activate('ABCD', { fetchImpl: open, config: { ...config, storeId: '', productId: '' }, allowTest: false })).ok).toBe(true)
  })
  it('the test code works only where allowed (dev builds), without the network', async () => {
    const never = vi.fn()
    expect(TEST_CODE).toBe('LUMI-TEST-VOLLVERSION') // vitest runs as a dev build
    const r = await activate('lumi-test-vollversion', { fetchImpl: never, online: false, now: NOW, allowTest: true })
    expect(r.ok).toBe(true)
    expect(r.fullVersion).toMatchObject({ key: TEST_CODE, test: true })
    expect(needsRevalidate(r.fullVersion, NOW + 400 * DAY_MS)).toBe(false)
    expect(never).not.toHaveBeenCalled()
    const off = await activate(TEST_CODE, { fetchImpl: answer(404, { activated: false, error: 'license_key not found.' }), allowTest: false, config })
    expect(off).toEqual({ ok: false, reason: 'invalid' })
    // the build drops it: the constant is behind import.meta.env.DEV
    expect(read('src/lib/fullVersion.js')).toMatch(/export const TEST_CODE = import\.meta\.env\?\.DEV \?/)
  })
  it('cleans a pasted code', () => {
    expect(cleanCode(' ab cd\n-12 ')).toBe('abcd-12')
  })
})

describe('back from the checkout (?kauf=cs_…)', () => {
  const SESSION = 'cs_test_a1B2c3D4e5F6g7H8'
  const KEY = 'TOLUBI-ABCD-EFGH-JKLM-NPQR'
  const noWait = { sleep: async () => {}, now: NOW }
  // the licence server, as a fetch: `claims` are its answers to /claim, in order
  const server = (claims, activation = [200, { activated: true, error: null, license_key: { status: 'active' }, instance: { id: 'b'.repeat(32) }, meta: OURS }]) => {
    const calls = []
    const fetchImpl = vi.fn(async (url, init) => {
      const route = url.split('/').pop()
      calls.push([route, Object.fromEntries(init.body)])
      const [status, body] = route === 'claim' ? claims[Math.min(calls.filter(c => c[0] === 'claim').length - 1, claims.length - 1)] : activation
      return { status, json: async () => { if (body === undefined) throw new Error('not json'); return body } }
    })
    return { fetchImpl, calls }
  }

  it('reads the session id from the address, and nothing else', () => {
    expect(CHECKOUT_PARAM).toBe('kauf')
    expect(checkoutSessionFromUrl(`?kauf=${SESSION}`)).toBe(SESSION)
    expect(checkoutSessionFromUrl(`?a=1&kauf=${SESSION}&b=2`)).toBe(SESSION)
    for (const s of ['', '?', '?kauf=', '?kauf=1', '?kauf=TOLUBI-ABCD-EFGH-JKLM-NPQR', '?kauf=cs_<script>', '?kauf=cs_a/../b', '?session_id=' + SESSION, null, undefined]) {
      expect(checkoutSessionFromUrl(s), String(s)).toBe(null)
    }
  })
  it('takes the parameter out of the address and leaves the rest', () => {
    expect(withoutCheckoutParam(`https://tolubi.com/?kauf=${SESSION}`)).toBe('/')
    expect(withoutCheckoutParam(`https://tolubi.com/LumiLearn/?x=1&kauf=${SESSION}#top`)).toBe('/LumiLearn/?x=1#top')
    expect(withoutCheckoutParam('https://tolubi.com/?x=1')).toBe('https://tolubi.com/?x=1')
    expect(withoutCheckoutParam('not an address')).toBe('not an address')
  })
  it('claim asks the licence server with the session id and returns the code', async () => {
    const { fetchImpl, calls } = server([[200, { license_key: KEY }]])
    expect(await claim(SESSION, { fetchImpl })).toEqual({ ok: true, key: KEY })
    expect(fetchImpl.mock.calls[0][0]).toBe('/api/licenses/claim')
    expect(fetchImpl.mock.calls[0][1].method).toBe('POST')
    expect(fetchImpl.mock.calls[0][1].credentials).toBe('omit')
    expect(calls).toEqual([['claim', { session_id: SESSION }]])
  })
  it('claim says why there is no code', async () => {
    const run = async (...a) => (await claim(SESSION, { fetchImpl: server([a]).fetchImpl })).reason
    expect(await run(404, { error: 'No license for this checkout session (yet).' })).toBe('pending')
    expect(await run(410, { error: 'The key was sent by e-mail and can no longer be claimed here.' })).toBe('gone')
    expect(await run(400, { error: 'The session id field is required.' })).toBe('invalid')
    expect(await run(429, { error: 'Too many requests.' })).toBe('server')
    expect(await run(500, { error: 'Server error.' })).toBe('server')
    expect(await run(200, { license_key: '' })).toBe('server')
    expect(await run(200, {})).toBe('server')
    // a server without the proxy (GitHub Pages, npm run dev) answers with a page, not with JSON
    expect(await run(404, undefined)).toBe('server')
    expect(await claim(SESSION, { fetchImpl: vi.fn(async () => { throw new TypeError('Failed to fetch') }) })).toEqual({ ok: false, reason: 'network' })
    const never = vi.fn()
    for (const bad of ['', 'cs_', 'pi_123456789', KEY, null, 42]) expect(await claim(bad, { fetchImpl: never })).toEqual({ ok: false, reason: 'invalid' })
    expect(never).not.toHaveBeenCalled()
  })
  it('the whole way: the code is fetched, activated on this device, and the games open', async () => {
    const { fetchImpl, calls } = server([[200, { license_key: KEY }]])
    const r = await completeCheckout(SESSION, { fetchImpl, ...noWait })
    expect(r).toEqual({ ok: true, fullVersion: { key: KEY, instanceId: 'b'.repeat(32), activatedAt: new Date(NOW).toISOString(), lastCheck: NOW, lastTry: NOW } })
    expect(calls).toEqual([['claim', { session_id: SESSION }], ['activate', { license_key: KEY, instance_name: 'Tolubi (Web)' }]])
    const s = reducer(stateWith(null), { type: 'FULL_VERSION_SET', payload: r.fullVersion })
    for (const id of LOCKED_IDS) expect(isLocked(id, s.fullVersion), id).toBe(false)
    expect(saveData(s).fullVersion.key).toBe(KEY)
  })
  it('waits for a payment that has not reached the licence server yet', async () => {
    const pending = [404, { error: 'No license for this checkout session (yet).' }]
    const sleeps = []
    const { fetchImpl, calls } = server([pending, pending, [200, { license_key: KEY }]])
    const r = await completeCheckout(SESSION, { fetchImpl, now: NOW, sleep: async ms => { sleeps.push(ms) } })
    expect(r.ok).toBe(true)
    expect(calls.map(c => c[0])).toEqual(['claim', 'claim', 'claim', 'activate'])
    expect(sleeps).toHaveLength(2)
    // …but not for ever: then the parents are told the code comes by mail
    const slow = server([pending])
    expect(await completeCheckout(SESSION, { fetchImpl: slow.fetchImpl, ...noWait })).toEqual({ ok: false, reason: 'pending' })
    expect(slow.calls.map(c => c[0])).toEqual(Array(CLAIM_TRIES).fill('claim'))
  })
  it('a failure unlocks nothing, locks nothing, and never activates', async () => {
    for (const [answerOf, reason] of [[[410, { error: 'gone' }], 'gone'], [[400, { error: 'x' }], 'invalid']]) {
      const { fetchImpl, calls } = server([answerOf])
      expect(await completeCheckout(SESSION, { fetchImpl, ...noWait })).toEqual({ ok: false, reason })
      expect(calls.map(c => c[0])).toEqual(['claim'])
    }
    const offline = vi.fn()
    expect(await completeCheckout(SESSION, { fetchImpl: offline, online: false, ...noWait })).toEqual({ ok: false, reason: 'offline' })
    expect(offline).not.toHaveBeenCalled()
    const down = vi.fn(async () => { throw new TypeError('Failed to fetch') })
    expect(await completeCheckout(SESSION, { fetchImpl: down, ...noWait })).toEqual({ ok: false, reason: 'network' })
    expect(down).toHaveBeenCalledTimes(1)
    // the code is there, but its three devices are used up
    const full = server([[200, { license_key: KEY }]], [400, { activated: false, error: 'This license key has reached the activation limit.' }])
    expect(await completeCheckout(SESSION, { fetchImpl: full.fetchImpl, ...noWait })).toEqual({ ok: false, reason: 'limit' })
    // a result that is not an entitlement changes nothing in the app
    const before = stateWith(FULL)
    expect(reducer(before, { type: 'FULL_VERSION_SET', payload: undefined }).fullVersion).toEqual(FULL)
  })
  it('the dev build\'s test code is never taken from a checkout', async () => {
    const { fetchImpl, calls } = server([[200, { license_key: TEST_CODE }]], [404, { activated: false, error: 'license_key not found.' }])
    expect(await completeCheckout(SESSION, { fetchImpl, ...noWait })).toEqual({ ok: false, reason: 'invalid' })
    expect(calls.map(c => c[0])).toEqual(['claim', 'activate'])
  })
  it('every failure tells the parents that the code also comes by e-mail, and where to type it', () => {
    for (const reason of ['pending', 'limit', 'offline', 'gone', 'invalid', 'network', 'server', 'product', 'whatever']) {
      const text = checkoutFailText(reason)
      expect(text, reason).toMatch(/per E-Mail/)
      expect(text, reason).toMatch(/Elternbereich/)
      expect(text, reason).toMatch(/Code eingeben/)
    }
    expect(Object.keys(CHECKOUT_FAIL_TEXT).sort()).toEqual(['limit', 'offline', 'other', 'pending'])
    expect(CHECKOUT_DONE_TEXT).toMatch(/per E-Mail/)
    // no price, no shop, nothing to buy in what is shown outside the parent area
    for (const text of [CHECKOUT_DONE_TEXT, ...Object.values(CHECKOUT_FAIL_TEXT)]) expect(text).not.toMatch(/€|kaufen|Preis|Stripe|https?:/i)
  })
  it('the app shows it once, outside the parent area, without price, shop or the code', () => {
    const src = read('src/components/CheckoutReturn.jsx')
    const code = src.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '')
    expect(code).not.toMatch(/€|kaufen|checkout[Uu]rl|FULL_VERSION_CONFIG|window\.open|href=|\.key\b|license_key/)
    // the address is cleaned before the licence server is asked
    expect(code.indexOf('replaceState')).toBeGreaterThan(-1)
    expect(code.indexOf('replaceState')).toBeLessThan(code.indexOf('completeCheckout(sessionId'))
    expect(code).toMatch(/window\.history\.replaceState\(window\.history\.state, '', clean\)/)
    // nothing is asked without the parameter, and only an activation changes the app
    expect(code).toMatch(/if \(!sessionId\) return/)
    expect(code.match(/dispatch\(/g)).toHaveLength(1)
    expect(code).toMatch(/if \(r\.ok\) dispatch\(\{ type: 'FULL_VERSION_SET', payload: r\.fullVersion \}\)/)
    // rendered without the parameter: nothing at all (node has no window: the address reads as none)
    const html = renderToStaticMarkup(createElement(AppContext.Provider, { value: { state: stateWith(null), dispatch: () => {} } }, createElement(CheckoutReturn, {})))
    expect(html).toBe('')
    expect(read('src/App.jsx')).toMatch(/<CheckoutReturn \/>/)
    const users = readdirSync(join(ROOT, 'src'), { recursive: true }).map(f => f.split(/[\\/]/).join('/')).filter(f => /\.(js|jsx)$/.test(f) && read(`src/${f}`).includes('CheckoutReturn')).map(f => f.replace(/\\/g, '/')).sort()
    expect(users).toEqual(['App.jsx', 'components/CheckoutReturn.jsx'])
  })
  it('a window left open during the purchase takes over the code the other window saved, and never loses one', () => {
    const ctx = read('src/AppContext.jsx')
    expect(ctx).toMatch(/window\.addEventListener\('storage', onStorage\)/)
    expect(ctx).toMatch(/if \(e\.key !== SAVE_KEY \|\| !e\.newValue \|\| hasCode\(fv\)\) return/)
    expect(ctx).toMatch(/if \(hasCode\(other\)\) dispatch\(\{ type: 'FULL_VERSION_SET', payload: other \}\)/)
  })
})

describe('the monthly check', () => {
  it('asks a month after the last answer, then at most once a day', () => {
    expect(needsRevalidate(FULL, NOW + REVALIDATE_MS - 1)).toBe(false)
    expect(needsRevalidate(FULL, NOW + REVALIDATE_MS)).toBe(true)
    const tried = { ...FULL, lastTry: NOW + REVALIDATE_MS }
    expect(needsRevalidate(tried, NOW + REVALIDATE_MS + RETRY_MS - 1)).toBe(false)
    expect(needsRevalidate(tried, NOW + REVALIDATE_MS + RETRY_MS)).toBe(true)
    expect(needsRevalidate(null, NOW)).toBe(false)
    expect(needsRevalidate({ revokedAt: 'x' }, NOW + REVALIDATE_MS * 3)).toBe(false)
  })
  const later = NOW + REVALIDATE_MS + 1
  it('a good answer moves the next check a month on', async () => {
    const fetchImpl = answer(200, { valid: true, license_key: { status: 'active' }, instance: { id: 'inst-1' }, meta })
    const r = await revalidate(FULL, { fetchImpl, now: later })
    expect(r.outcome).toBe('valid')
    expect(r.fullVersion).toMatchObject({ key: 'ABCD-1234', lastCheck: later, lastTry: later })
    expect(Object.fromEntries(fetchImpl.mock.calls[0][1].body)).toEqual({ license_key: 'ABCD-1234', instance_id: 'inst-1' })
    expect(fetchImpl.mock.calls[0][0]).toMatch(/\/validate$/)
  })
  it('no network, a server error, a rate limit or an unclear answer never lock a child out', async () => {
    const runs = [
      vi.fn(async () => { throw new TypeError('Failed to fetch') }),
      answer(500, null), answer(502, { error: 'Bad gateway' }), answer(429, { error: 'Too Many Attempts.' }),
      answer(200, 'not json'), answer(422, { valid: false, error: 'The license key field is required.' }),
    ]
    for (const fetchImpl of runs) {
      const r = await revalidate(FULL, { fetchImpl, now: later })
      expect(r.outcome).toBe('unknown')
      expect(hasFullVersion(r.fullVersion)).toBe(true)
      expect(r.fullVersion.lastTry).toBe(later)
      expect(r.fullVersion.lastCheck).toBe(NOW)
      const s = reducer(stateWith(FULL), { type: 'FULL_VERSION_CHECKED', payload: { key: FULL.key, ...r } })
      expect(isLocked('maze', s.fullVersion)).toBe(false)
    }
  })
  it('only an explicit "not valid" (refunded, disabled, unknown key) ends it', async () => {
    const explicit = [
      answer(404, { valid: false, error: 'license_key not found.', license_key: null }),
      answer(200, { valid: false, error: null, license_key: { status: 'disabled' } }),
      answer(400, { valid: false, error: 'This license key is disabled.' }),
      answer(200, { valid: false, error: null, license_key: { status: 'expired' } }),
    ]
    for (const fetchImpl of explicit) {
      const r = await revalidate(FULL, { fetchImpl, now: later })
      expect(r.outcome).toBe('revoked')
      const s = reducer(stateWith(FULL), { type: 'FULL_VERSION_CHECKED', payload: { key: FULL.key, ...r } })
      expect(hasFullVersion(s.fullVersion)).toBe(false)
      expect(s.fullVersion.revokedAt).toBeTruthy()
      expect(s.fullVersion.key).toBeUndefined()
      expect(isLocked('maze', s.fullVersion)).toBe(true)
    }
  })
  it('an answer for a code removed in the meantime changes nothing', () => {
    const s = stateWith(null)
    expect(reducer(s, { type: 'FULL_VERSION_CHECKED', payload: { key: FULL.key, outcome: 'valid', fullVersion: FULL } })).toBe(s)
    const other = stateWith({ ...FULL, key: 'NEW-KEY' })
    expect(reducer(other, { type: 'FULL_VERSION_CHECKED', payload: { key: FULL.key, outcome: 'revoked', fullVersion: { revokedAt: 'x' } } })).toBe(other)
  })
  it('the app checks when online, on start and when the connection comes back', () => {
    const ctx = read('src/AppContext.jsx')
    expect(ctx).toMatch(/needsRevalidate\(fv, Date\.now\(\)\) \|\| navigator\.onLine === false/)
    expect(ctx).toMatch(/addEventListener\('online', check\)/)
  })
  it('"Code auf diesem Gerät entfernen" lets this device\'s activation go (best effort)', async () => {
    const fetchImpl = answer(200, { deactivated: true })
    expect(await deactivate(FULL, { fetchImpl })).toBe(true)
    expect(Object.fromEntries(fetchImpl.mock.calls[0][1].body)).toEqual({ license_key: 'ABCD-1234', instance_id: 'inst-1' })
    expect(await deactivate(FULL, { fetchImpl: vi.fn(async () => { throw new Error('offline') }) })).toBe(false)
    expect(await deactivate({ ...FULL, test: true }, { fetchImpl })).toBe(false)
    const s = reducer(stateWith(FULL), { type: 'FULL_VERSION_REMOVE' })
    expect(s.fullVersion).toBe(null)
  })
})

describe('the entitlement in the save', () => {
  it('is kept per device in lumilearn_save, and survives a reload', () => {
    const s = reducer(stateWith(null), { type: 'FULL_VERSION_SET', payload: FULL })
    expect(saveData(s).fullVersion).toEqual(FULL)
    const again = migrateToV2(JSON.parse(JSON.stringify(saveData(s))))
    expect(again.fullVersion).toEqual(FULL)
    // not a child's: a new child has it too, and resetting everything keeps it
    const s2 = reducer(s, { type: 'ADD_PROFILE', payload: { name: 'Ben', age: 4 } })
    expect(reducer(s2, { type: 'START_GAME', payload: { moduleId: 'clock', level: 1 } }).screen).toBe('game')
    expect(reducer(s2, { type: 'RESET_ALL' }).fullVersion).toEqual(FULL)
    // only an unlocking entitlement can be set
    expect(reducer(stateWith(null), { type: 'FULL_VERSION_SET', payload: { revokedAt: 'x' } }).fullVersion).toBe(null)
  })
  it('a backup has no code, and loading one keeps this device\'s', () => {
    const s = stateWith(FULL)
    const file = backupData(s)
    expect(file.fullVersion).toBeUndefined()
    expect(JSON.stringify(file)).not.toContain(FULL.key)
    expect(JSON.stringify(file)).not.toContain(FULL.instanceId)
    // loaded on a device without the full version: still free
    expect(reducer(stateWith(null), { type: 'IMPORT_SAVE', payload: file }).fullVersion).toBe(null)
    // a file with a code written into it by hand unlocks nothing
    const forged = { ...file, fullVersion: FULL }
    expect(reducer(stateWith(null), { type: 'IMPORT_SAVE', payload: forged }).fullVersion).toBe(null)
    // on a device with the full version it stays
    expect(reducer(stateWith(FULL), { type: 'IMPORT_SAVE', payload: file }).fullVersion).toEqual(FULL)
  })
})

describe('no price and no buying on the child\'s side', () => {
  const childFiles = ['src/screens/HomeScreen.jsx', 'src/components/LockedGame.jsx', 'src/screens/ResultsScreen.jsx',
    'src/screens/MoveBreakScreen.jsx', 'src/screens/GameScreen.jsx', 'src/screens/AlbumScreen.jsx', 'src/screens/WardrobeScreen.jsx', 'src/screens/ShapesScreen.jsx']
  it('no price, no "kaufen", no checkout outside the parent area', () => {
    for (const f of childFiles) {
      const code = read(f).replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '')
      expect(code, f).not.toMatch(/€|kaufen|Kauf|checkout|Vollversion|FULL_VERSION_CONFIG|lemonsqueezy/i)
    }
  })
  it('the buy button is in the parent area only, behind the consent box', () => {
    const panel = read('src/components/FullVersionPanel.jsx')
    expect(panel).toMatch(/disabled=\{!agreed\}/)
    expect(panel).toMatch(/if \(!agreed \|\| !shopOpen\) return/)
    expect(panel).toMatch(/Vollversion bald erhältlich/)
    expect(panel).toMatch(/inkl\. MwSt\., kein Abo/)
    // who sells and who takes the payment, said truthfully next to the button
    expect(panel).toMatch(/Verkäufer ist der Anbieter von Tolubi \(siehe Impressum\)\. Bezahlt wird in einem neuen Fenster auf einer Seite des Zahlungsdienstes Stripe\./)
    // and where the binding order is placed (the whole step: tests/unit/agbWiderruf.test.js)
    expect(panel).toMatch(/Deine verbindliche Bestellung gibst du erst dort mit dem Bezahlen-Knopf ab\./)
    expect(panel).toMatch(/>\s*Jetzt kaufen\s*<\/button>/)
    // the German app sells here itself; the way to Google Play is the English app's (tests/unit/en/parentAreaEn.test.js)
    expect(renderPanel(null)).not.toMatch(/play\.google\.com|€9\.99/)
    expect(read('src/screens/ParentScreen.jsx')).toMatch(/<FullVersionPanel /)
    const users = readdirSync(join(ROOT, 'src'), { recursive: true }).map(f => f.split(/[\\/]/).join('/')).filter(f => /\.(js|jsx)$/.test(f) && read(`src/${f}`).includes('FullVersionPanel')).sort()
    expect(users).toEqual(['components/FullVersionPanel.jsx', 'screens/ParentScreen.jsx'])
  })
  it('the shop is open: the paywall is on and the checkout is a live Stripe Payment Link (not test mode)', () => {
    expect(SHIPPED.paywall).toBe(true)
    expect(SHIPPED.checkoutUrl).toMatch(/^https:\/\/buy\.stripe\.com\/(?!test_)[A-Za-z0-9]+$/)
  })
})

describe('without the paywall (the config before the launch)', () => {
  // the real switch: the config and the device, no test helper
  beforeEach(() => { setPaywallForTests(null); FULL_VERSION_CONFIG.paywall = false })
  afterEach(() => { FULL_VERSION_CONFIG.paywall = SHIPPED.paywall; setPaywallForTests(true) })

  it('switched off in the config, it is off', () => {
    expect(paywallOn()).toBe(false)
  })
  it('nothing is locked and every game is suggested, without any code', () => {
    for (const m of MODULES) expect(isLocked(m.id, null), m.id).toBe(false)
    expect(hasFullVersion(null)).toBe(true)
    expect(hasCode(null)).toBe(false)
    expect(playableOnly(MODULES, null)).toHaveLength(24)
    expect(playableModules(kid('p1'), null)).toHaveLength(24)
    const s = stateWith(null)
    for (const id of LOCKED_IDS) {
      const r = reducer(s, { type: 'START_GAME', payload: { moduleId: id, level: 1 } })
      expect(r.screen, id).toBe('game')
      expect(r.lockedGame).toBe(null)
    }
    const picks = recommend({ progress: {}, profile: kid('p1', { age: 7 }), count: 6 }).map(p => p.mod.id)
    expect(picks.some(id => !FREE_GAMES.includes(id))).toBe(true)
    // today's ideas from all games
    const seen = new Set()
    for (const age of [4, 5, 6, 7]) {
      const d = reducer(stateWith(null, { p1: kid('p1', { age }) }), { type: 'ENSURE_DAILY_MISSION' })
      for (const st of d.profiles.p1.journey.stops) if (st.moduleId) seen.add(st.moduleId)
    }
    expect([...seen].some(id => !FREE_GAMES.includes(id))).toBe(true)
    // and the parents may switch off every free game (one game stays, as before)
    let h = stateWith(null)
    for (const id of FREE_GAMES) h = reducer(h, { type: 'SET_GAME_HIDDEN', payload: { id, hidden: true, profileId: 'p1' } })
    expect(FREE_GAMES.every(id => h.profiles.p1.hiddenGames.includes(id))).toBe(true)
  })
  it('the parent area has no "Vollversion" section, and nothing about buying', () => {
    expect(renderPanel(null)).toBe('')
    expect(renderPanel(FULL)).toBe('')
    // with the paywall on it is there (the same component)
    setPaywallForTests(true)
    const on = renderPanel(null)
    expect(on).toMatch(/id="vollversion"/)
    expect(on).toMatch(/Vollversion/)
  })
  it('the License API is never asked', async () => {
    expect(needsRevalidate({ ...FULL, lastCheck: 0, lastTry: 0 }, NOW)).toBe(false)
    const fetchImpl = answer(200, { deactivated: true })
    expect(await deactivate(FULL, { fetchImpl })).toBe(false)
    expect(fetchImpl).not.toHaveBeenCalled()
  })
  it('the parent area\'s texts are the ones from before (the licence server and Stripe only with the paywall)', () => {
    const parent = read('src/screens/ParentScreen.jsx')
    expect(parent).toMatch(/: paywallOn\(\)\s+\? tr\('Tolubi speichert alles nur auf diesem Gerät: kein Konto, keine Werbung, kein Tracking\. Nur der Code der Vollversion wird[^']*Lizenzserver geprüft\. ' \+\s+\(native \? 'Gekauft und bezahlt wird über Google Play\.' : 'Gekauft wird beim Anbieter von Tolubi \(siehe Impressum\), bezahlt über Stripe\.'\),/)
    expect(parent).toContain(": tr('Tolubi speichert alles nur auf diesem Gerät und schickt nichts an andere Server: kein Konto, keine Werbung, kein Tracking.',")
    expect(parent).toContain("{paywallOn() ? ', nicht die Eltern-PIN und nicht den Code der Vollversion' : ' und nicht die Eltern-PIN'}")
  })
})

describe('the device override (tests only)', () => {
  const store = {}
  const fake = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v) }, removeItem: k => { delete store[k] } }
  let had
  beforeEach(() => {
    setPaywallForTests(null)
    FULL_VERSION_CONFIG.paywall = false
    had = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
    Object.defineProperty(globalThis, 'localStorage', { value: fake, configurable: true, writable: true })
    for (const k of Object.keys(store)) delete store[k]
  })
  afterEach(() => {
    if (had) Object.defineProperty(globalThis, 'localStorage', had); else delete globalThis.localStorage
    FULL_VERSION_CONFIG.paywall = SHIPPED.paywall
    setPaywallForTests(true)
  })

  it('lumilearn_paywall = "1" turns the paywall on for this device', () => {
    expect(PAYWALL_KEY).toBe('lumilearn_paywall')
    expect(paywallOn()).toBe(false)
    fake.setItem(PAYWALL_KEY, '1')
    expect(paywallOn()).toBe(true)
    expect(isLocked('maze', null)).toBe(true)
    expect(playableOnly(MODULES, null)).toHaveLength(5)
    expect(renderPanel(null)).toMatch(/id="vollversion"/)
    // anything else does nothing
    for (const v of ['0', 'true', 'on', '']) { fake.setItem(PAYWALL_KEY, v); expect(paywallOn(), v).toBe(false) }
  })
  it('it can only turn the paywall on, never off', () => {
    FULL_VERSION_CONFIG.paywall = true
    expect(paywallOn()).toBe(true)
    for (const v of ['0', 'false', 'off', '']) { fake.setItem(PAYWALL_KEY, v); expect(paywallOn(), v).toBe(true) }
    fake.removeItem(PAYWALL_KEY)
    expect(paywallOn()).toBe(true)
    expect(isLocked('maze', null)).toBe(true)
  })
  it('a browser that refuses storage: the config decides', () => {
    Object.defineProperty(globalThis, 'localStorage', { get() { throw new Error('blocked') }, configurable: true })
    expect(paywallOn()).toBe(false)
    FULL_VERSION_CONFIG.paywall = true
    expect(paywallOn()).toBe(true)
  })
})
