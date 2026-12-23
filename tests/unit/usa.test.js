// The USA (Android app): nothing is sent to us, Google Play's word on the
// device is the licence (src/lib/storeRegion.js, playBilling.js), the age
// signal is asked for before a purchase (src/lib/ageSignals.js), and the days
// played in a row are not shown (src/lib/dayStreak.js).
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { buy, restore, settle, setStoreForTests, MISSING_MS, PLAY_PURCHASED, PLAY_PENDING } from '../../src/lib/playBilling.js'
import { activate, claim, deactivate, redeemPlay, revalidate, needsRevalidate, cleanFullVersion, hasCode, hasFullVersion, isLocked,
  localFullVersion, setPaywallForTests, LOCAL_KEY, PLAY_REASON_TEXT, DAY_MS } from '../../src/lib/fullVersion.js'
import { setNativeForTests } from '../../src/lib/platform.js'
import { setDeviceModelForTests } from '../../src/lib/deviceModel.js'
import { setCountryForTests, refreshCountry, serverAllowed, inUsa, LOCAL_ONLY } from '../../src/lib/storeRegion.js'
import { checkAge, lastAge, verdict, setAgePluginForTests, STATUS, CHANGE } from '../../src/lib/ageSignals.js'
import { dayStreakShown } from '../../src/lib/dayStreak.js'
import { AppContext, initialState } from '../../src/AppContext.jsx'
import FullVersionPanel from '../../src/components/FullVersionPanel.jsx'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const read = p => readFileSync(join(ROOT, p), 'utf8')
const NOW = Date.UTC(2027, 0, 5, 10, 0, 0)
const TOKEN = 'ofakpcmlfnihoeaaffmhkbkj.AO-J1OzTest-Xw3bLq9vR_2kT8pN5mYcHf7sJdQ1uEgW'
const KEY = 'TOLUBI-ABCD-EFGH-JKLM-NPQR'
const INST = 'a'.repeat(32)
const purchase = (over = {}) => ({ productIdentifier: 'tolubi_vollversion', purchaseToken: TOKEN, purchaseState: PLAY_PURCHASED, isAcknowledged: false, ...over })
const granted = { activated: true, error: null, license_key: { status: 'active', key: KEY }, instance: { id: INST }, meta: { store_id: 'brozilla', product_id: 'tolubi-vollversion' } }
const server = (status = 200, body = granted) => vi.fn(async () => ({ status, ok: status < 300, json: async () => body }))

function play({ country = 'US', bought = purchase(), owned = [], fail, ackFails = false } = {}) {
  const store = {
    getStorefront: vi.fn(async () => ({ countryCode: country })),
    purchaseProduct: vi.fn(async () => { if (fail) throw fail; return bought }),
    getPurchases: vi.fn(async () => ({ purchases: owned })),
    acknowledgePurchase: vi.fn(async () => { if (ackFails) throw new Error('network') }),
  }
  setStoreForTests(store)
  return store
}
const adult = { status: STATUS.SHARED, lower: 18, source: 1 }
const ages = (duty, signal) => {
  const p = { duty: vi.fn(async () => duty), signal: vi.fn(async () => signal) }
  setAgePluginForTests(p)
  return p
}

let netSpy
beforeEach(() => {
  setNativeForTests(true); setPaywallForTests(true); setCountryForTests(''); setDeviceModelForTests('samsung SM-A546B')
  // whatever is not a stand-in would be a real request: there must be none
  netSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => { throw new Error('a request left the app') })
})
afterEach(() => {
  netSpy.mockRestore()
  setNativeForTests(null); setPaywallForTests(null); setCountryForTests(null); setStoreForTests(null); setAgePluginForTests(null); setDeviceModelForTests(null)
})

describe('the country of the Google Play account', () => {
  it('is asked of Play, and an empty or failed answer keeps what was known', async () => {
    expect(await refreshCountry({ getStorefront: async () => ({ countryCode: 'us' }) })).toBe('US')
    expect(await refreshCountry({ getStorefront: async () => ({ countryCode: '' }) })).toBe('US')
    expect(await refreshCountry({ getStorefront: async () => { throw new Error('no Play') } })).toBe('US')
    expect(await refreshCountry({})).toBe('US')
    expect(await refreshCountry({ getStorefront: async () => ({ countryCode: 'DE' }) })).toBe('DE')
  })
  it('a purchase goes to the licence server only where the country is known and not the USA', () => {
    for (const c of LOCAL_ONLY) { setCountryForTests(c); expect(serverAllowed(), c).toBe(false); expect(inUsa(), c).toBe(true) }
    setCountryForTests(''); expect(serverAllowed()).toBe(false); expect(inUsa()).toBe(false)
    for (const c of ['DE', 'AT', 'CH', 'CA', 'AU']) { setCountryForTests(c); expect(serverAllowed(), c).toBe(true) }
  })
  it('the web app is not touched by any of it', () => {
    setNativeForTests(false); setCountryForTests('US')
    expect(serverAllowed()).toBe(true); expect(inUsa()).toBe(false)
  })
})

describe('in the USA nothing reaches the licence server', () => {
  const fv = { key: KEY, instanceId: INST, activatedAt: 'x', lastCheck: 0, lastTry: 0 }
  beforeEach(() => setCountryForTests('US'))
  it('no call of the client sends anything', async () => {
    const fetchImpl = server()
    await activate(KEY, { fetchImpl, now: NOW, allowTest: false })
    await claim('cs_test_1234567890', { fetchImpl })
    await redeemPlay(TOKEN, { fetchImpl, now: NOW })
    await revalidate(fv, { fetchImpl, now: NOW })
    await revalidate({ ...fv, playToken: TOKEN }, { fetchImpl, now: NOW })
    await deactivate(fv, { fetchImpl })
    expect(fetchImpl).not.toHaveBeenCalled()
    expect(needsRevalidate(fv, NOW)).toBe(false)
  })
  it('a full version from elsewhere stays, unchecked, on a trip to the USA', async () => {
    const r = await revalidate(fv, { fetchImpl: server(404, { valid: false }), now: NOW })
    expect(r.outcome).toBe('unknown')
    expect(hasCode(r.fullVersion)).toBe(true)
  })
  it('buy, restore and settle neither', async () => {
    const fetchImpl = server()
    ages({ mandatory: false })
    play({ owned: [purchase()] })
    expect((await buy({ fetchImpl, now: NOW })).ok).toBe(true)
    expect((await restore({ fetchImpl, now: NOW })).ok).toBe(true)
    expect((await settle(null, { fetchImpl, now: NOW })).ok).toBe(true)
    expect(fetchImpl).not.toHaveBeenCalled()
    expect(netSpy).not.toHaveBeenCalled()
  })
  it('as long as the country is unknown no purchase is sent either; a typed code still works', async () => {
    setCountryForTests('')
    const fetchImpl = server()
    ages({ mandatory: false })
    play({ country: '', owned: [purchase()] })
    expect((await buy({ fetchImpl, now: NOW })).fullVersion.local).toBe(true)
    expect((await redeemPlay(TOKEN, { fetchImpl })).ok).toBe(false)
    expect(fetchImpl).not.toHaveBeenCalled()
    expect((await activate(KEY, { fetchImpl, now: NOW, allowTest: false })).ok).toBe(true)
  })
})

describe('a purchase held by Google Play alone', () => {
  beforeEach(() => { setCountryForTests('US'); ages({ mandatory: false }) })
  it('unlocks every game, holds no token and no id, and survives being saved', async () => {
    const store = play()
    const { fullVersion } = await buy({ now: NOW })
    expect(fullVersion).toEqual({ key: LOCAL_KEY, local: true, instanceId: null, activatedAt: new Date(NOW).toISOString(), lastCheck: NOW, lastTry: 0 })
    expect(JSON.stringify(fullVersion)).not.toContain(TOKEN)
    expect(cleanFullVersion(JSON.parse(JSON.stringify(fullVersion)))).toEqual(fullVersion)
    expect(hasFullVersion(fullVersion)).toBe(true)
    expect(isLocked('memory', fullVersion)).toBe(false)
    expect(store.acknowledgePurchase).toHaveBeenCalledWith({ purchaseToken: TOKEN })
    expect(store.purchaseProduct.mock.calls[0][0].autoAcknowledgePurchases).toBe(false)
  })
  it('a pending payment unlocks nothing and is not acknowledged', async () => {
    const store = play({ bought: purchase({ purchaseState: PLAY_PENDING }) })
    expect(await buy({ now: NOW })).toEqual({ ok: false, reason: 'pending' })
    expect(store.acknowledgePurchase).not.toHaveBeenCalled()
  })
  it('an acknowledgement that failed is made up for at the next start', async () => {
    play({ ackFails: true })
    const { ok, fullVersion } = await buy({ now: NOW })
    expect(ok).toBe(true)
    const store = play({ owned: [purchase()] })
    expect((await settle(fullVersion, { now: NOW })).reason).toBe('done')
    expect(store.acknowledgePurchase).toHaveBeenCalledTimes(1)
    const later = play({ owned: [purchase({ isAcknowledged: true })] })
    await settle(fullVersion, { now: NOW })
    expect(later.acknowledgePurchase).not.toHaveBeenCalled()
  })
  it('ends when Play has not named it for three days, not before', async () => {
    const fv = localFullVersion(NOW)
    play({ owned: [] })
    const first = await settle(fv, { now: NOW })
    expect(first.fullVersion).toEqual({ ...fv, missingSince: NOW })
    const waiting = cleanFullVersion(first.fullVersion)
    expect(waiting.missingSince).toBe(NOW)
    expect(await settle(waiting, { now: NOW + MISSING_MS - 1 })).toEqual({ ok: false, reason: 'none' })
    expect((await settle(waiting, { now: NOW + MISSING_MS })).fullVersion).toEqual({ revokedAt: new Date(NOW + MISSING_MS).toISOString() })
  })
  it('Play naming it again in the meantime clears that', async () => {
    play({ owned: [purchase({ isAcknowledged: true })] })
    const r = await settle({ ...localFullVersion(NOW), missingSince: NOW }, { now: NOW + DAY_MS })
    expect(r.ok).toBe(true)
    expect(r.fullVersion.missingSince).toBeUndefined()
    expect(hasCode(r.fullVersion)).toBe(true)
  })
  it('offline or with Play out of reach nothing is counted', async () => {
    const store = play({ owned: [] })
    expect((await settle(localFullVersion(NOW), { now: NOW, online: false })).ok).toBe(false)
    store.getPurchases.mockImplementation(async () => { throw new Error('billing unavailable') })
    expect((await settle(localFullVersion(NOW), { now: NOW })).ok).toBe(false)
  })
  it('gets its code once Play names another country, tried once a day, and stays if that fails', async () => {
    play({ country: 'DE', owned: [purchase({ isAcknowledged: true })] })
    const good = await settle(localFullVersion(NOW), { fetchImpl: server(), now: NOW })
    expect(good.fullVersion).toMatchObject({ key: KEY, instanceId: INST, playToken: TOKEN })
    expect(good.fullVersion.local).toBeUndefined()
    const down = server(503, {})
    const kept = await settle(localFullVersion(NOW), { fetchImpl: down, now: NOW })
    expect(kept.fullVersion).toMatchObject({ key: LOCAL_KEY, local: true, lastTry: NOW })
    await settle(kept.fullVersion, { fetchImpl: down, now: NOW + 1000 })
    expect(down).toHaveBeenCalledTimes(1)
  })
  it('the parents see no code, no code field and no word of a license server', () => {
    const render = fv => renderToStaticMarkup(createElement(AppContext.Provider,
      { value: { state: { ...initialState, screen: 'parent', fullVersion: fv }, dispatch: () => {} } }, createElement(FullVersionPanel, {})))
    const shop = render(null)
    expect(shop).toContain('Mit Google Play kaufen')
    expect(shop).toContain('An uns geht nichts')
    expect(shop).not.toMatch(/id="fv-code"|Code eingeben/)
    const full = render(localFullVersion(NOW))
    expect(full).toContain('data-play-local')
    expect(full).not.toMatch(/data-play-code|GOOGLE-PLAY|Code auf diesem Gerät entfernen/)
    setCountryForTests('DE')
    expect(render(null)).toContain('id="fv-code"')
    expect(render(null)).not.toContain('An uns geht nichts')
  })
})

describe('the age of the account, before a purchase in the USA', () => {
  const must = { mandatory: true }
  it('reads every answer Google documents', () => {
    const v = (d, s) => { const r = verdict(d, s); return r.ok ? 'ok' : r.reason }
    // no such law for this account
    expect(v({ mandatory: false }, null)).toBe('ok')
    // Google's examples 1 to 4 and 6
    expect(v(must, { status: STATUS.SHARED, lower: 18, source: 4 })).toBe('ok')
    expect(v(must, { status: STATUS.SHARED, lower: 18, source: 3 })).toBe('ok')
    expect(v(must, { status: STATUS.SHARED, lower: 18, source: 1 })).toBe('ok')
    expect(v(must, { status: STATUS.SHARED, lower: 13, upper: 15, source: 2 })).toBe('ok')
    expect(v(must, { status: STATUS.SHARED, lower: 13, upper: 15, source: 2, change: CHANGE.APPROVED })).toBe('ok')
    // a child's account a parent manages: Google Play asks the parent for the purchase
    expect(v(must, { status: STATUS.SHARED, lower: 0, upper: 12, source: 2 })).toBe('ok')
    expect(v(must, { status: STATUS.SHARED, lower: 0, upper: 12, source: 2, change: CHANGE.PENDING })).toBe('age-parent')
    expect(v(must, { status: STATUS.SHARED, lower: 0, upper: 12, source: 2, change: CHANGE.DECLINED })).toBe('age-parent')
    // under 18 and nobody manages the account
    for (const source of [0, 1, 3, 4, undefined]) expect(v(must, { status: STATUS.SHARED, lower: 16, upper: 17, source })).toBe('age-minor')
    expect(v(must, { status: STATUS.VERIFICATION_REQUIRED })).toBe('age-verify')
  })
  it('anything unclear is no purchase', () => {
    for (const s of [null, undefined, {}, { error: -3 }, { status: 0 }, { status: STATUS.NOT_SHARED }, { status: STATUS.SHARED }, { status: STATUS.SHARED, lower: '18' }, { status: 99, lower: 18 }]) {
      expect(verdict(must, s), JSON.stringify(s)).toEqual({ ok: false, reason: 'age-unknown' })
    }
    for (const d of [null, undefined, {}, { error: -9 }, { mandatory: 'yes' }]) expect(verdict(d, adult).ok, JSON.stringify(d)).toBe(false)
  })
  it('asks for the signal only where a law applies', async () => {
    const no = ages({ mandatory: false }, adult)
    expect(await checkAge()).toEqual({ ok: true })
    expect(no.signal).not.toHaveBeenCalled()
    const yes = ages(must, adult)
    expect(await checkAge()).toEqual({ ok: true })
    expect(yes.signal).toHaveBeenCalledTimes(1)
    expect(lastAge()).toEqual({ ok: true })
  })
  it('a passing error is asked again, a lasting one ends in no purchase', async () => {
    const sleep = vi.fn(async () => {})
    const p = ages(must, adult)
    p.duty.mockImplementationOnce(async () => ({ error: -8 })).mockImplementationOnce(async () => { throw new Error('bridge') })
    expect(await checkAge({ sleep })).toEqual({ ok: true })
    expect(sleep.mock.calls.map(c => c[0])).toEqual([500, 1000])
    ages({ error: -1 }, adult)
    expect(await checkAge({ sleep })).toEqual({ ok: false, reason: 'age-unknown' })
    ages(must, { error: -100 })
    expect(await checkAge({ sleep })).toEqual({ ok: false, reason: 'age-unknown' })
  })
  it('without a yes Play\'s purchase dialog never opens', async () => {
    for (const [signal, reason] of [[{ status: STATUS.VERIFICATION_REQUIRED }, 'age-verify'], [{ status: STATUS.SHARED, lower: 13, upper: 15, source: 1 }, 'age-minor'],
      [{ status: STATUS.SHARED, lower: 0, upper: 12, source: 2, change: CHANGE.DECLINED }, 'age-parent'], [{ status: STATUS.NOT_SHARED }, 'age-unknown']]) {
      ages(must, signal)
      const store = play()
      expect(await buy({ now: NOW })).toEqual({ ok: false, reason })
      expect(store.purchaseProduct).not.toHaveBeenCalled()
      expect(PLAY_REASON_TEXT[reason]).toMatch(/Google/)
    }
    ages(must, adult)
    expect((await buy({ now: NOW })).ok).toBe(true)
  })
  it('restoring what is already paid asks no age', async () => {
    const p = ages(must, { status: STATUS.VERIFICATION_REQUIRED })
    play({ owned: [purchase()] })
    expect((await restore({ now: NOW })).ok).toBe(true)
    expect(p.duty).not.toHaveBeenCalled()
  })
  it('outside the USA Google is not asked at all', async () => {
    const p = ages(must, adult)
    play({ country: 'DE' })
    expect((await buy({ fetchImpl: server(), now: NOW })).fullVersion.key).toBe(KEY)
    expect(p.duty).not.toHaveBeenCalled()
    expect(p.signal).not.toHaveBeenCalled()
  })
  it('the answer is neither saved nor sent', () => {
    const src = read('src/lib/ageSignals.js')
    expect(src).not.toMatch(/localStorage|sessionStorage|indexedDB|fetch\(|dispatch|document\.cookie/)
    const java = read('android/app/src/main/java/de/brozilla/tolubi/TolubiAgePlugin.java')
    expect(java).not.toMatch(/installId\(|ApprovalDate\(|SharedPreferences|Log\.|HttpURLConnection/)
    expect(read('android/app/src/main/java/de/brozilla/tolubi/MainActivity.java')).toMatch(/registerPlugin\(TolubiAgePlugin\.class\)/)
    // the values the app compares with are Google's own (Java constants on one side, numbers on the other)
    expect(STATUS).toEqual({ SHARED: 1, NOT_SHARED: 2, VERIFICATION_REQUIRED: 3 })
  })
})

describe('the days played in a row', () => {
  it('are not shown in the USA, and are elsewhere', () => {
    for (const [c, shown] of [['US', false], ['PR', false], ['DE', true], ['CH', true], ['', true]]) { setCountryForTests(c); expect(dayStreakShown(), c).toBe(shown) }
  })
  it('every place that shows them asks', () => {
    for (const f of ['HomeScreen', 'ResultsScreen', 'ParentScreen']) expect(read(`src/screens/${f}.jsx`), f).toMatch(/useDayStreak\(\)/)
  })
})
