// Privacy and the parents' side: the PIN only as a salted hash (and not in
// a backup), the gate's wait after wrong answers, deleting a child deletes
// its pictures, "Alle Daten löschen", the pages Impressum / Datenschutz /
// Lizenzen, and an app that asks no other server for anything (fonts with
// the app, the Content-Security-Policy).
import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { sha256Hex, sha256Plain, hashPin, verifyPin, hasOwnPin, withoutPin } from '../../src/lib/pin.js'
import { reducer, migrateToV2, initialState, saveData, backupData } from '../../src/AppContext.jsx'
import { parseLock, afterFail, waitLeft, MAX_FAILS, LOCK_MS } from '../../src/lib/gateLock.js'
import { albumDeleteProfile, albumPut, pagesPut, albumList, pagesList, deleteAlbumDb, DB_NAME } from '../../src/lib/album.js'
import { ownKeys, wipeDevice } from '../../src/lib/deviceData.js'
import { CSP, contentSecurityPolicy, licenseOrigin } from '../../build/csp.js'
import { page as licensePage, PACKAGES } from '../../scripts/write-licenses.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const read = p => readFileSync(join(ROOT, p), 'utf8')
const hex = b => [...b].map(x => x.toString(16).padStart(2, '0')).join('')

describe('PIN as a salted hash', () => {
  it('hashes like SHA-256, with and without crypto.subtle', async () => {
    const abc = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
    expect(await sha256Hex('abc')).toBe(abc)
    expect(hex(sha256Plain(new TextEncoder().encode('abc')))).toBe(abc)
    // longer than one block, and umlauts
    const long = 'Lumi lernt mit dir: ÄÖÜ äöü ß '.repeat(5)
    expect(hex(sha256Plain(new TextEncoder().encode(long)))).toBe(await sha256Hex(long))
    expect(hex(sha256Plain(new Uint8Array(0)))).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855')
  })
  it('keeps "<salt>:<hash>", never the PIN, a new salt each time', async () => {
    const a = await hashPin('4711'), b = await hashPin('4711')
    expect(a).toMatch(/^[0-9a-f]{32}:[0-9a-f]{64}$/)
    expect(a).not.toContain('4711')
    expect(a).not.toBe(b)
    expect(await verifyPin({ pinHash: a, pinIsDefault: false }, '4711')).toBe(true)
    expect(await verifyPin({ pinHash: b, pinIsDefault: false }, '4711')).toBe(true)
    expect(await verifyPin({ pinHash: a, pinIsDefault: false }, '4712')).toBe(false)
    expect(await verifyPin({}, '1234')).toBe(false)
  })
  it('an old save: checks its plain PIN until it is hashed, and drops the default 1234', async () => {
    const old = migrateToV2({ version: 2, settings: { parentPin: '2580', pinIsDefault: false }, profiles: {} })
    expect(old.settings.parentPin).toBe('2580')
    expect(hasOwnPin(old.settings)).toBe(true)
    expect(await verifyPin(old.settings, '2580')).toBe(true)
    const fresh = migrateToV2({ version: 2, settings: { parentPin: '1234', pinIsDefault: true }, profiles: {} })
    expect(fresh.settings.parentPin).toBeUndefined()
    expect(hasOwnPin(fresh.settings)).toBe(false)
  })
  it('MIGRATE_PIN replaces the plain PIN by its hash (only that PIN)', async () => {
    const state = { ...initialState, ...migrateToV2({ version: 2, settings: { parentPin: '2580', pinIsDefault: false }, profiles: {} }) }
    const hash = await hashPin('2580')
    const s = reducer(state, { type: 'MIGRATE_PIN', payload: { plain: '2580', hash } })
    expect(s.settings.parentPin).toBeUndefined()
    expect(s.settings.pinHash).toBe(hash)
    expect(s.settings.pinIsDefault).toBe(false)
    expect(await verifyPin(s.settings, '2580')).toBe(true)
    // changed in the meantime: left alone
    expect(reducer(state, { type: 'MIGRATE_PIN', payload: { plain: '0000', hash } })).toBe(state)
    // what goes into the browser has no plain PIN any more
    expect(JSON.stringify(saveData(s))).not.toContain('2580')
  })
  it('SET_PARENT_PIN takes a hash, never digits', async () => {
    const hash = await hashPin('1357')
    const s = reducer(initialState, { type: 'SET_PARENT_PIN', payload: hash })
    expect(s.settings).toMatchObject({ pinHash: hash, pinIsDefault: false })
    expect(reducer(initialState, { type: 'SET_PARENT_PIN', payload: '1357' })).toBe(initialState)
  })
  it('a backup has no PIN, and loading one keeps the PIN of this device', async () => {
    const mine = await hashPin('1111')
    const state = { ...initialState, settings: { ...initialState.settings, pinHash: mine, pinIsDefault: false, dailyLimitMin: 30 },
      profiles: { p1: { id: 'p1', name: 'Mia', age: 5 } }, activeProfileId: 'p1' }
    const file = backupData(state)
    expect(file.settings).toEqual({ voiceVolume: 1, dailyLimitMin: 30 })
    expect(JSON.stringify(file)).not.toMatch(/pin/i)
    // an older backup file with a PIN in it (plain, as they used to be)
    const old = { ...file, settings: { ...file.settings, parentPin: '9999', pinIsDefault: false, dailyLimitMin: 45 } }
    const loaded = reducer(state, { type: 'IMPORT_SAVE', payload: old })
    expect(loaded.settings.pinHash).toBe(mine)
    expect(loaded.settings.parentPin).toBeUndefined()
    expect(loaded.settings.dailyLimitMin).toBe(45)
    expect(await verifyPin(loaded.settings, '1111')).toBe(true)
    expect(await verifyPin(loaded.settings, '9999')).toBe(false)
    // a device without own PIN stays without one
    const none = reducer({ ...initialState, profiles: {} }, { type: 'IMPORT_SAVE', payload: old })
    expect(hasOwnPin(none.settings)).toBe(false)
    expect(withoutPin({ parentPin: '1', pinHash: 'a:b', pinIsDefault: false, x: 1 })).toEqual({ x: 1 })
  })
})

describe('parent gate: a wait after wrong answers', () => {
  it(`counts ${MAX_FAILS} wrong answers, then waits ${LOCK_MS / 1000} s`, () => {
    let lock = parseLock(null), now = 1_000_000
    for (let i = 1; i < MAX_FAILS; i++) {
      lock = afterFail(lock, now)
      expect(lock.fails).toBe(i)
      expect(waitLeft(lock, now)).toBe(0)
    }
    lock = afterFail(lock, now)
    expect(waitLeft(lock, now)).toBe(LOCK_MS)
    expect(waitLeft(lock, now + 59_000)).toBe(1_000)
    expect(waitLeft(lock, now + LOCK_MS)).toBe(0)
    // after the wait it counts from the start again
    now += LOCK_MS + 1
    lock = afterFail(lock, now)
    expect(lock.fails).toBe(1)
    expect(waitLeft(lock, now)).toBe(0)
  })
  it('a clock set back never makes the wait longer, odd stored values count nothing', () => {
    const lock = { fails: 0, until: 5_000_000 }
    expect(waitLeft(lock, 0)).toBe(LOCK_MS)
    expect(parseLock('nonsense')).toEqual({ fails: 0, until: 0 })
    expect(parseLock('{"fails":-3,"until":"x"}')).toEqual({ fails: 0, until: 0 })
  })
  it('asks the harder question always, and the PIN in the games where one is set', () => {
    const gate = read('src/components/ParentGate.jsx')
    expect(gate).toMatch(/r\(12, 19\), b = r\(3, 9\)/)
    expect(gate).not.toMatch(/r\(6, 9\)/)
    expect(gate).toMatch(/useState\(ownPin \? 'pin' : 'quiz'\)/)
    expect(gate).toMatch(/quizOnly && !ownPin\) onUnlock\(\)/)
    // the games pass no PIN of their own: the gate reads the app's settings
    for (const f of ['src/games/ColoringGame.jsx', 'src/games/coloring/OwnPictureDialog.jsx']) expect(read(f)).not.toMatch(/correctPin|parentPin/)
  })
})

// A small IndexedDB: enough for the album (two stores, an index on profile)
function fakeIDB() {
  const dbs = new Map()
  const later = fn => setTimeout(fn, 0)
  const db = st => ({
    objectStoreNames: { contains: n => st.has(n) },
    createObjectStore(n, { keyPath }) { st.set(n, { keyPath, data: new Map() }); return { createIndex() {} } },
    close() {},
    transaction() {
      const tx = { oncomplete: null, onerror: null, onabort: null, error: null }
      let pending = 0
      const settle = () => later(() => { if (pending === 0 && !tx.done) { tx.done = true; tx.oncomplete?.() } })
      const req = fn => {
        const r = { result: undefined, onsuccess: null }
        pending++
        later(() => { r.result = fn(); r.onsuccess?.(); pending--; settle() })
        return r
      }
      tx.objectStore = n => {
        const s = st.get(n)
        const mine = p => [...s.data.values()].filter(e => e.profile === p)
        return {
          put: e => req(() => { s.data.set(e[s.keyPath], e) }),
          delete: k => req(() => { s.data.delete(k) }),
          index: () => ({ getAll: p => req(() => mine(p)), getAllKeys: p => req(() => mine(p).map(e => e[s.keyPath])) }),
        }
      }
      settle()
      return tx
    },
  })
  return {
    dbs,
    open(name) {
      const r = { result: undefined }
      later(() => {
        const isNew = !dbs.has(name)
        if (isNew) dbs.set(name, new Map())
        r.result = db(dbs.get(name))
        if (isNew) r.onupgradeneeded?.()
        r.onsuccess?.()
      })
      return r
    },
    deleteDatabase(name) { const r = {}; later(() => { dbs.delete(name); r.onsuccess?.() }); return r },
  }
}

describe('deleting a child deletes its pictures', () => {
  it('albumDeleteProfile empties the wall and the own pages of that child only', async () => {
    const idb = fakeIDB()
    globalThis.indexedDB = idb
    try {
      await albumPut({ id: 1, profile: 'p1', picture: 'wall-1' })
      await albumPut({ id: 2, profile: 'p1', picture: 'wall-2' })
      await albumPut({ id: 3, profile: 'p2', picture: 'wall-3' })
      await pagesPut({ id: 10, profile: 'p1', blob: 'photo-lines' })
      await pagesPut({ id: 11, profile: 'p2', blob: 'other-child' })
      expect((await albumList('p1')).length).toBe(2)
      expect(await albumDeleteProfile('p1')).toBe(3)
      expect(await albumList('p1')).toEqual([])
      expect(await pagesList('p1')).toEqual([])
      expect((await albumList('p2')).map(e => e.id)).toEqual([3])
      expect((await pagesList('p2')).map(e => e.id)).toEqual([11])
      expect(await albumDeleteProfile(null)).toBe(0)
    } finally { delete globalThis.indexedDB }
  })
  it('deleteAlbumDb deletes the whole database', async () => {
    const idb = fakeIDB()
    idb.dbs.set(DB_NAME, new Map())
    expect(await deleteAlbumDb(idb)).toBe(true)
    expect(idb.dbs.has(DB_NAME)).toBe(false)
    expect(await deleteAlbumDb(null)).toBe(false)
  })
  it('the parent area deletes the pictures with the child, and says so', () => {
    const ps = read('src/screens/ParentScreen.jsx')
    expect(ps).toMatch(/deletePictures\(p\.id\)\s*\n\s*dispatch\(\{ type: 'DELETE_PROFILE'/)
    expect(ps).toMatch(/onYes: \(\) => \{ deletePictures\(view\.id\); dispatch\(\{ type: 'RESET_PROFILE'/)
    expect(ps).toMatch(/alle Bilder von \$\{p\.name\} im Mal-Atelier/)
    expect(ps).toMatch(/Alle Daten auf diesem Gerät löschen/)
  })
})

describe('Alle Daten auf diesem Gerät löschen', () => {
  const storage = init => {
    const m = new Map(Object.entries(init))
    return { get length() { return m.size }, key: i => [...m.keys()][i] ?? null, removeItem: k => m.delete(k), has: k => m.has(k), keys: () => [...m.keys()] }
  }
  it("removes every key of LumiLearn's, the album, and nothing of others", async () => {
    const local = storage({ lumilearn_save: '{}', lumilearn_errors: '[]', lumi_music_enabled: 'true', lumi_gate_lock: '{}', lumilearn_detektiv_recent: '[]', other_app: 'x' })
    const session = storage({ lumi_chunk_reload: '1', seeded: '1' })
    const idb = fakeIDB(); idb.dbs.set(DB_NAME, new Map())
    expect(ownKeys(local).length).toBe(5)
    const res = await wipeDevice({ local, session, idb })
    expect(res.albumGone).toBe(true)
    expect(local.keys()).toEqual(['other_app'])
    expect(session.keys()).toEqual(['seeded'])
    expect(idb.dbs.size).toBe(0)
  })
})

describe('pages Impressum, Datenschutz, Lizenzen, AGB, Vertrag widerrufen', () => {
  // (what the last two say and do: tests/unit/agbWiderruf.test.js)
  const PAGES = ['impressum.html', 'datenschutz.html', 'lizenzen.html', 'agb.html', 'widerruf.html']
  it('exist as pages of their own, in the app\'s fonts, with a way back', () => {
    for (const f of PAGES) {
      expect(existsSync(join(ROOT, 'public', f)), f).toBe(true)
      const html = read(`public/${f}`)
      expect(html.startsWith('<!DOCTYPE html>'), f).toBe(true)
      expect(html).toContain('<html lang="de">')
      expect(html).toContain('href="fonts/fonts.css"')
      expect(html).toContain('href="rechtliches.css"')
      expect(html).toContain('href="./"')
      expect(html).toContain('http-equiv="Content-Security-Policy"')
      // nothing from other servers, no inline styles or scripts (their CSP forbids them)
      expect(html).not.toMatch(/<(link|script|img)[^>]+(src|href)="https?:/)
      expect(html).not.toMatch(/ style="|<script/)
    }
  })
  it('are linked from the welcome screen and the parent area', () => {
    const welcome = read('src/screens/WelcomeScreen.jsx')
    expect(welcome).toMatch(/impressum\.html/)
    expect(welcome).toMatch(/datenschutz\.html/)
    expect(welcome).toMatch(/agb\.html/)
    expect(welcome).toMatch(/widerruf\.html/)
    const parent = read('src/screens/ParentScreen.jsx')
    for (const f of PAGES) expect(parent).toContain(`'${f}'`)
    expect(parent).toMatch(/Rechtliches/)
  })
  it('the licence page is up to date with node_modules (scripts/write-licenses.mjs)', () => {
    const html = read('public/lizenzen.html')
    expect(html).toBe(licensePage())
    for (const p of PACKAGES) expect(html).toContain(`<h3>${p.name} ${JSON.parse(read(`node_modules/${p.name}/package.json`)).version}</h3>`)
    expect(html).toMatch(/SIL Open Font License/)
  })
})

describe('no other server', () => {
  const fontFiles = readdirSync(join(ROOT, 'public', 'fonts')).filter(f => f.endsWith('.woff2')).sort()
  it('the fonts come with the app', () => {
    expect(fontFiles).toEqual(['fredoka-latin-ext.woff2', 'fredoka-latin.woff2', 'nunito-latin-ext.woff2', 'nunito-latin.woff2'])
    const css = read('public/fonts/fonts.css')
    for (const f of fontFiles) expect(css).toContain(`url(${f})`)
    expect(existsSync(join(ROOT, 'public/fonts/OFL-Fredoka.txt'))).toBe(true)
    expect(existsSync(join(ROOT, 'public/fonts/OFL-Nunito.txt'))).toBe(true)
    const index = read('index.html')
    expect(index).toContain('href="/fonts/fonts.css"')
    // its own address is for search engines and shared links, nothing is loaded from it
    expect(index.replaceAll('https://tolubi.com/', '')).not.toMatch(/googleapis|gstatic|https?:\/\//)
  })
  it('the service worker saves the fonts and the pages, and knows no other server', () => {
    const sw = read('public/sw.js')
    expect(sw).not.toMatch(/googleapis|gstatic|https?:\/\//)
    expect(sw).toMatch(/const SHELL = 'lumi-shell-v2'/)
    const fonts = [...sw.match(/const FONTS = \[([^\]]+)\]/)[1].matchAll(/'([^']+)'/g)].map(m => m[1])
    expect(fonts.sort()).toEqual(['fonts.css', ...fontFiles].sort())
    const pages = [...sw.match(/const PAGES = \[([^\]]+)\]/)[1].matchAll(/'([^']+)'/g)].map(m => m[1])
    for (const f of pages) expect(existsSync(join(ROOT, 'public', f)), f).toBe(true)
    expect(pages).toEqual(expect.arrayContaining(['impressum.html', 'datenschutz.html', 'lizenzen.html', 'agb.html', 'widerruf.html', 'rechtliches.css']))
  })
  it('the built page carries a Content-Security-Policy of its own server only', () => {
    expect(CSP).toMatch(/default-src 'self'/)
    expect(CSP).toMatch(/script-src 'self'(;|$)/)
    // no other host at all: the full version's licence check goes through
    // the app's own server, and the Stripe checkout is a page of its own
    expect(licenseOrigin()).toBe(null)
    expect(CSP).not.toMatch(/https?:|\*|unsafe-eval/)
    expect(CSP).toMatch(/connect-src 'self' data: blob:;/)
    expect(CSP).not.toMatch(/stripe|lemon/i)
    expect(licenseOrigin('/api/licenses')).toBe(null)
    // an https licence server would be the one host added, in connect-src only
    expect(licenseOrigin('https://licenses.example/v1/licenses')).toBe('https://licenses.example')
    expect(licenseOrigin('http://example.org/x')).toBe(null)
    const html = contentSecurityPolicy().transformIndexHtml.handler('<head>\n    <meta charset="UTF-8" />\n    <title>x</title>')
    expect(html).toMatch(/<meta charset="UTF-8" \/>\n {4}<meta http-equiv="Content-Security-Policy" content="default-src 'self';/)
  })
  it('no share sheet on the child\'s buttons, no innerHTML', () => {
    const walk = d => readdirSync(join(ROOT, d), { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(`${d}/${e.name}`) : /\.(js|jsx)$/.test(e.name) ? [`${d}/${e.name}`] : [])
    for (const f of walk('src')) {
      const code = read(f).replace(/\/\/.*$/gm, '')
      expect(code, f).not.toMatch(/navigator\.share\(|\.innerHTML\s*[+]?=|googleapis/)
    }
  })
})
