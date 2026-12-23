// The Android app's purchase through Google Play (src/lib/playBilling.js,
// src/lib/fullVersion.js redeemPlay) and what keeps the two builds apart
// (src/lib/platform.js). The Play plugin is a stand-in; the licence server
// is a stubbed fetch answering like training-optimizer's tolubiLicenses …/play.
// All of it for a Google Play account in Germany; the USA is in usa.test.js.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { buy, restore, settle, setStoreForTests, PLAY_PURCHASED, PLAY_PENDING } from '../../src/lib/playBilling.js'
import { redeemPlay, revalidate, cleanFullVersion, activeConfig, instanceName, setPaywallForTests, PLAY_REASON_TEXT } from '../../src/lib/fullVersion.js'
import { setNativeForTests, isNativeApp } from '../../src/lib/platform.js'
import { setDeviceModelForTests, deviceModel } from '../../src/lib/deviceModel.js'
import { setCountryForTests } from '../../src/lib/storeRegion.js'
import { FULL_VERSION_CONFIG } from '../../src/lib/fullVersionConfig.js'
import { AppContext, initialState } from '../../src/AppContext.jsx'
import FullVersionPanel from '../../src/components/FullVersionPanel.jsx'
import { ParentArea } from '../../src/screens/ParentScreen.jsx'
import WelcomeScreen from '../../src/screens/WelcomeScreen.jsx'
import { cspFor, CSP } from '../../build/csp.js'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const read = p => readFileSync(join(ROOT, p), 'utf8')
const NOW = Date.UTC(2026, 11, 3, 10, 0, 0)
const TOKEN = 'ofakpcmlfnihoeaaffmhkbkj.AO-J1OzTest-Xw3bLq9vR_2kT8pN5mYcHf7sJdQ1uEgW'
const KEY = 'TOLUBI-ABCD-EFGH-JKLM-NPQR'
const OURS = { store_id: 'brozilla', product_id: 'tolubi-vollversion' }
const INST = 'a'.repeat(32)

const granted = (over = {}) => ({ activated: true, error: null, license_key: { status: 'active', activation_limit: 3, activation_usage: 1, key: KEY }, instance: { id: INST, name: 'Tolubi (Android)' }, meta: OURS, ...over })
const server = (status, body) => vi.fn(async () => ({ status, ok: status < 300, json: async () => body }))
const purchase = (over = {}) => ({ productIdentifier: 'tolubi_vollversion', purchaseToken: TOKEN, purchaseState: PLAY_PURCHASED, isAcknowledged: false, transactionId: TOKEN, ...over })

function fakeStore({ bought = purchase(), owned = [], fail } = {}) {
  return {
    configure: vi.fn(async () => {}),
    getStorefront: vi.fn(async () => ({ countryCode: 'DE' })),
    getProduct: vi.fn(async () => ({ product: { title: 'Vollversion', priceString: '9,99 €' } })),
    purchaseProduct: vi.fn(async () => { if (fail) throw fail; return bought }),
    getPurchases: vi.fn(async () => ({ purchases: owned })),
    acknowledgePurchase: vi.fn(async () => {}),
  }
}

beforeEach(() => { setNativeForTests(true); setCountryForTests('DE') })
afterEach(() => { setNativeForTests(null); setCountryForTests(null); setDeviceModelForTests(null); setStoreForTests(null); setPaywallForTests(null) })

describe('two builds, one source', () => {
  it('the web build is the web app unless built with --mode android', () => {
    setNativeForTests(null)
    expect(isNativeApp()).toBe(false)
    expect(read('.env.android')).toMatch(/^VITE_NATIVE=android$/m)
    expect(read('src/lib/platform.js')).toMatch(/import\.meta\.env\.VITE_NATIVE === 'android'/)
    const vite = read('vite.config.js')
    expect(vite).toMatch(/base: mode === 'android' \? '\/' : '\/LumiLearn\/'/)
    expect(vite).toMatch(/outDir: 'dist-android'/)
  })
  it('the Android app asks the licence server at its full address, the web app through its own server', () => {
    expect(activeConfig().licenseApi).toBe('https://tolubi.com/api/licenses')
    expect(instanceName()).toBe('Tolubi (Android)')
    setNativeForTests(false)
    expect(activeConfig().licenseApi).toBe('/api/licenses')
    expect(instanceName()).toBe('Tolubi (Web)')
  })
  it('the policy names the licence server only in the Android build', () => {
    expect(CSP).toMatch(/connect-src 'self' data: blob:;/)
    expect(cspFor({ native: true })).toMatch(/connect-src 'self' data: blob: https:\/\/tolubi\.com;/)
  })
  it('the Android shell loads nothing from a server and never acknowledges in the app', () => {
    const cap = JSON.parse(read('capacitor.config.json'))
    expect(cap.appId).toBe('de.brozilla.tolubi')
    expect(cap.appName).toBe('Tolubi')
    expect(cap.webDir).toBe('dist-android')
    expect(cap.server?.url).toBeUndefined()   // bundled, not a remote site
    expect(cap.plugins.NativePurchases.autoFinishTransactions).toBe(false)
    expect(cap.plugins.CapacitorHttp.enabled).toBe(true)
  })
  it('no service worker in the Android app', () => {
    expect(read('src/main.jsx')).toMatch(/import\.meta\.env\.PROD && !isNativeApp\(\) && 'serviceWorker' in navigator/)
  })
})

describe('the parent area of the Android app', () => {
  const render = fv => renderToStaticMarkup(createElement(AppContext.Provider,
    { value: { state: { ...initialState, screen: 'parent', fullVersion: fv }, dispatch: () => {} } }, createElement(FullVersionPanel, {})))
  beforeEach(() => setPaywallForTests(true))

  it('sells through Google Play: no Stripe, no consent box, buy and restore', () => {
    const html = render(null)
    expect(html).toContain('Mit Google Play kaufen')
    expect(html).toContain('Kauf wiederherstellen')
    expect(html).toContain('es gelten die Bedingungen von Google Play')
    expect(html).not.toMatch(/Stripe|Jetzt kaufen|type="checkbox"|buy\.stripe\.com/)
    // the code field stays, for a code from a purchase elsewhere
    expect(html).toContain('id="fv-code"')
  })
  it('the web app still sells through Stripe', () => {
    setNativeForTests(false)
    const html = render(null)
    expect(html).toContain('Jetzt kaufen')
    expect(html).not.toMatch(/Google Play/)
  })
  it('once bought through Play, the code for further devices is shown', () => {
    const html = render({ key: KEY, instanceId: INST, activatedAt: new Date(NOW).toISOString(), lastCheck: NOW, lastTry: NOW, playToken: TOKEN })
    expect(html).toContain('data-play-code')
    expect(html).toContain(KEY)
    expect(html).toContain('Kauf wiederherstellen')
  })
})

describe('"Vertrag widerrufen" in the Android app', () => {
  // the form is sent to the server the page came from: inside the app that is the phone itself
  const screen = (el, over = {}) => renderToStaticMarkup(createElement(AppContext.Provider,
    { value: { state: { ...initialState, screen: 'parent', ...over }, dispatch: () => {} } }, el))
  beforeEach(() => setPaywallForTests(true))
  const legal = () => screen(createElement(ParentArea, { onClose: () => {}, initialPage: 'legal' }))
  const full = () => screen(createElement(ParentArea, { onClose: () => {}, initialPage: 'full' }))
  it('opens the page on tolubi.com from the parent area, and is not on the welcome screen', () => {
    for (const html of [legal(), full()]) expect(html).toMatch(/<a [^>]*href="https:\/\/tolubi\.com\/widerruf\.html"[^>]*target="_blank"/)
    expect(screen(createElement(WelcomeScreen, {}), { screen: 'welcome' })).not.toMatch(/data-withdraw|widerruf\.html/)
  })
  it('is not offered in the USA, where nothing was sold on the website', () => {
    setCountryForTests('US')
    expect(legal() + full()).not.toMatch(/widerruf\.html/)
  })
  it('stays the page next to the app on the web', () => {
    setNativeForTests(false)
    expect(legal()).toMatch(/href="[^":]*widerruf\.html"/)
    expect(screen(createElement(WelcomeScreen, {}), { screen: 'welcome' })).toMatch(/data-withdraw/)
  })
})

describe('redeeming a Play purchase at the licence server', () => {
  it('posts the token, our product and this device to …/play, and keeps the key and the token', async () => {
    const fetchImpl = server(200, granted())
    const r = await redeemPlay(TOKEN, { fetchImpl, now: NOW })
    expect(r).toEqual({ ok: true, fullVersion: { key: KEY, instanceId: INST, activatedAt: new Date(NOW).toISOString(), lastCheck: NOW, lastTry: NOW, playToken: TOKEN } })
    const [url, init] = fetchImpl.mock.calls[0]
    expect(url).toBe('https://tolubi.com/api/licenses/play')
    expect(Object.fromEntries(init.body)).toEqual({ purchase_token: TOKEN, product_id: 'tolubi_vollversion', instance_name: 'Tolubi (Android)' })
    expect(FULL_VERSION_CONFIG.playProductId).toBe('tolubi_vollversion')
  })
  it('names this device\'s place when it has one', async () => {
    const fetchImpl = server(200, granted())
    await redeemPlay(TOKEN, { fetchImpl, now: NOW, instanceId: INST })
    expect(Object.fromEntries(fetchImpl.mock.calls[0][1].body).instance_id).toBe(INST)
  })
  it('sends the phone\'s model, so a reinstall finds its place again; never on the web', async () => {
    setDeviceModelForTests('samsung SM-A546B')
    const fetchImpl = server(200, granted())
    await redeemPlay(TOKEN, { fetchImpl, now: NOW })
    expect(Object.fromEntries(fetchImpl.mock.calls[0][1].body).device_model).toBe('samsung SM-A546B')
    setNativeForTests(false)
    expect(await deviceModel()).toBe('')
  })
  it('the model is maker and model, and no identifier of the device is read', () => {
    const java = read('android/app/src/main/java/de/brozilla/tolubi/TolubiDevicePlugin.java')
    expect(java).toMatch(/Build\.MANUFACTURER \+ " " \+ Build\.MODEL/)
    expect(java).not.toMatch(/ANDROID_ID|Settings\.Secure|getSerial|Build\.SERIAL|FINGERPRINT|AdvertisingId/)
    expect(read('android/app/src/main/java/de/brozilla/tolubi/MainActivity.java')).toMatch(/registerPlugin\(TolubiDevicePlugin\.class\)/)
  })
  it('reads every answer the server gives', async () => {
    const r = async (status, body) => (await redeemPlay(TOKEN, { fetchImpl: server(status, body), now: NOW })).reason
    expect(await r(202, { activated: false, error: 'The purchase is pending.' })).toBe('pending')
    expect(await r(404, { activated: false, error: 'Purchase not found.' })).toBe('notfound')
    expect(await r(400, { activated: false, error: 'This license key has reached the activation limit.' })).toBe('limit')
    expect(await r(400, { activated: false, error: 'This license key is disabled.', license_key: { status: 'disabled' } })).toBe('revoked')
    expect(await r(503, { error: 'Play purchases cannot be verified right now.' })).toBe('server')
    expect(await r(200, granted({ meta: { store_id: 'x', product_id: 'y' } }))).toBe('product')
    expect(await r(200, granted({ license_key: { status: 'active' } }))).toBe('server')   // no key: nothing to keep
    expect((await redeemPlay(TOKEN, { fetchImpl: vi.fn(async () => { throw new Error('offline') }), now: NOW })).reason).toBe('network')
    expect((await redeemPlay('short', { fetchImpl: server(200, granted()) })).reason).toBe('invalid')
  })
  it('every reason has words for the parents', () => {
    for (const k of ['pending', 'none', 'offline', 'network', 'server', 'store', 'notfound', 'revoked', 'limit', 'product', 'invalid']) {
      expect(PLAY_REASON_TEXT[k], k).toMatch(/\S/)
    }
    expect(PLAY_REASON_TEXT.cancelled).toBe('')   // the parent closed Play's dialog: nothing to say
  })
  it('the token is kept with the full version, and only a token that can be one', () => {
    const fv = { key: KEY, instanceId: INST, activatedAt: 'x', lastCheck: 1, lastTry: 1 }
    expect(cleanFullVersion({ ...fv, playToken: TOKEN }).playToken).toBe(TOKEN)
    expect(cleanFullVersion({ ...fv, playToken: '<script>' }).playToken).toBeUndefined()
  })
})

describe('the monthly check of a Play purchase asks Google again (through …/play)', () => {
  const fv = { key: KEY, instanceId: INST, activatedAt: new Date(0).toISOString(), lastCheck: 0, lastTry: 0, playToken: TOKEN }
  it('valid keeps it, with this device\'s place', async () => {
    const fetchImpl = server(200, granted())
    const r = await revalidate(fv, { fetchImpl, now: NOW })
    expect(r.outcome).toBe('valid')
    expect(r.fullVersion).toMatchObject({ key: KEY, lastCheck: NOW, lastTry: NOW, playToken: TOKEN })
    expect(fetchImpl.mock.calls[0][0]).toBe('https://tolubi.com/api/licenses/play')
    expect(Object.fromEntries(fetchImpl.mock.calls[0][1].body).instance_id).toBe(INST)
  })
  it('a refund at Google ends it', async () => {
    const r = await revalidate(fv, { fetchImpl: server(400, { activated: false, error: 'This license key is disabled.', license_key: { status: 'disabled' } }), now: NOW })
    expect(r).toEqual({ outcome: 'revoked', fullVersion: { revokedAt: new Date(NOW).toISOString() } })
  })
  it('nothing else does: Google down, the server down, a full licence, an unknown token', async () => {
    for (const [s, b] of [[503, {}], [502, {}], [400, { activated: false, error: 'activation limit' }], [404, { activated: false, error: 'Purchase not found.' }]]) {
      const r = await revalidate(fv, { fetchImpl: server(s, b), now: NOW })
      expect(r.outcome, String(s)).toBe('unknown')
      expect(r.fullVersion.key).toBe(KEY)
    }
  })
})

describe('buying, restoring, settling with Play', () => {
  it('buy: Play\'s dialog for our one product, never acknowledged in the app, then the licence', async () => {
    const store = fakeStore()
    setStoreForTests(store)
    const r = await buy({ fetchImpl: server(200, granted()), now: NOW })
    expect(r.ok).toBe(true)
    expect(r.fullVersion.playToken).toBe(TOKEN)
    expect(store.purchaseProduct).toHaveBeenCalledWith({ productIdentifier: 'tolubi_vollversion', productType: 'inapp', quantity: 1, autoAcknowledgePurchases: false, isConsumable: false })
    expect(store.acknowledgePurchase).not.toHaveBeenCalled()
  })
  it('a plugin that answers every property, "then" included (Capacitor\'s proxy), is never taken for a promise', async () => {
    const store = fakeStore()
    store.then = vi.fn(() => { throw new Error('"NativePurchases.then()" is not implemented') })
    setStoreForTests(store)
    expect((await buy({ fetchImpl: server(200, granted()), now: NOW })).ok).toBe(true)
    expect((await restore({ fetchImpl: server(200, granted()), now: NOW })).reason).toBe('none')
    expect(store.then).not.toHaveBeenCalled()
    expect(read('src/lib/nativeFiles.js')).toMatch(/\(\{ files: registerPlugin\('TolubiFiles'\) \}\)/)
  })
  it('buy: a pending payment unlocks nothing yet and is not sent', async () => {
    setStoreForTests(fakeStore({ bought: purchase({ purchaseState: PLAY_PENDING }) }))
    const fetchImpl = server(200, granted())
    expect(await buy({ fetchImpl, now: NOW })).toEqual({ ok: false, reason: 'pending' })
    expect(fetchImpl).not.toHaveBeenCalled()
  })
  it('buy: a closed dialog says nothing, an owned product is restored', async () => {
    setStoreForTests(fakeStore({ fail: Object.assign(new Error('User canceled'), { code: 'USER_CANCELED' }) }))
    expect((await buy({ fetchImpl: server(200, granted()) })).reason).toBe('cancelled')
    setStoreForTests(fakeStore({ fail: Object.assign(new Error('Item already owned'), { code: 'ITEM_ALREADY_OWNED' }), owned: [purchase()] }))
    expect((await buy({ fetchImpl: server(200, granted()), now: NOW })).ok).toBe(true)
  })
  it('buy and restore: offline or without Play, nothing is tried', async () => {
    setStoreForTests(fakeStore())
    expect((await buy({ online: false })).reason).toBe('offline')
    setStoreForTests(null)
    setNativeForTests(false)   // the web: no plugin at all
    expect((await buy({})).reason).toBe('store')
    expect((await restore({})).reason).toBe('store')
  })
  it('restore: our purchase among the Google account\'s, a completed one first', async () => {
    const other = purchase({ productIdentifier: 'something_else', purchaseToken: 'x'.repeat(30) })
    const pending = purchase({ purchaseToken: 'p'.repeat(30), purchaseState: PLAY_PENDING })
    setStoreForTests(fakeStore({ owned: [other, pending, purchase()] }))
    const fetchImpl = server(200, granted())
    const r = await restore({ fetchImpl, now: NOW })
    expect(r.ok).toBe(true)
    expect(Object.fromEntries(fetchImpl.mock.calls[0][1].body).purchase_token).toBe(TOKEN)
    setStoreForTests(fakeStore({ owned: [other] }))
    expect((await restore({ fetchImpl })).reason).toBe('none')
  })
  it('settle: a purchase paid while the app was closed unlocks at the next start', async () => {
    setStoreForTests(fakeStore({ owned: [purchase()] }))
    const r = await settle(null, { fetchImpl: server(200, granted()), now: NOW })
    expect(r.ok).toBe(true)
  })
  it('settle: an unlocked purchase Play still waits on is sent again with this device\'s place (the server acknowledges)', async () => {
    setStoreForTests(fakeStore({ owned: [purchase({ isAcknowledged: false })] }))
    const fetchImpl = server(200, granted())
    const fv = { key: KEY, instanceId: INST, playToken: TOKEN, activatedAt: 'x', lastCheck: NOW, lastTry: NOW }
    expect((await settle(fv, { fetchImpl, now: NOW })).ok).toBe(true)
    expect(Object.fromEntries(fetchImpl.mock.calls[0][1].body).instance_id).toBe(INST)
  })
  it('settle: nothing to do asks nobody', async () => {
    const fetchImpl = server(200, granted())
    const fv = { key: KEY, instanceId: INST, playToken: TOKEN, activatedAt: 'x', lastCheck: NOW, lastTry: NOW }
    setStoreForTests(fakeStore({ owned: [purchase({ isAcknowledged: true })] }))
    expect((await settle(fv, { fetchImpl })).reason).toBe('done')
    setStoreForTests(fakeStore({ owned: [] }))
    expect((await settle(null, { fetchImpl })).reason).toBe('none')
    setStoreForTests(fakeStore({ owned: [purchase({ purchaseState: PLAY_PENDING })] }))
    expect((await settle(null, { fetchImpl })).reason).toBe('none')
    // unlocked with a typed code: a Play purchase is left alone
    setStoreForTests(fakeStore({ owned: [purchase({ isAcknowledged: false })] }))
    expect((await settle({ key: KEY, instanceId: INST, activatedAt: 'x', lastCheck: 1, lastTry: 1 }, { fetchImpl })).reason).toBe('done')
    expect(fetchImpl).not.toHaveBeenCalled()
  })
})

describe('the Android project', () => {
  it('declares only the internet permission and keeps the children\'s data out of cloud backups', () => {
    const m = read('android/app/src/main/AndroidManifest.xml')
    expect([...m.matchAll(/<uses-permission android:name="([^"]+)"/g)].map(x => x[1])).toEqual(['android.permission.INTERNET'])
    expect(m).toMatch(/android:allowBackup="false"/)
    // and the web view sends Google no usage statistics
    expect(m).toMatch(/android\.webkit\.WebView\.MetricsOptOut" android:value="true"/)
  })
  it('signs with an upload key from outside the repository, never one inside it', () => {
    const g = read('android/app/build.gradle')
    expect(g).toMatch(/TOLUBI_UPLOAD_PROPERTIES/)
    expect(g).toMatch(/applicationId "de\.brozilla\.tolubi"/)
    expect(g).not.toMatch(/storePassword\s+['"]/)
    expect(read('.gitignore')).toMatch(/dist-android\//)
  })
})
