// What the service worker answers when an address is opened: the app's page
// is saved as index.html, a page of its own under its own name, and any
// other file (the printable sheets) must never be saved as the app's page.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import vm from 'node:vm'
import { PAGES, SHORT } from '../../scripts/print/pages.mjs'
import { PDFS } from '../../scripts/print/words.mjs'

const code = readFileSync(join(import.meta.dirname, '..', '..', 'public', 'sw.js'), 'utf8')

async function open(path) {
  const saved = [], on = {}
  const cache = { put: async key => saved.push(typeof key === 'string' ? key : key.url), match: async () => undefined, keys: async () => [] }
  const self = { registration: { scope: 'https://tolubi.com/' }, addEventListener: (n, f) => { on[n] = f }, clients: {}, skipWaiting() {} }
  const res = { ok: true, clone: () => res }
  vm.runInNewContext(code, { self, URL, Set, Promise, setTimeout: () => 0, navigator: {}, location: { origin: 'https://tolubi.com' }, caches: { open: async () => cache, keys: async () => [] }, fetch: async () => res, Request, Response })
  let answer
  on.fetch({ request: { method: 'GET', mode: 'navigate', url: 'https://tolubi.com' + path, headers: new Headers() }, respondWith: p => { answer = p }, waitUntil() {} })
  await answer
  return { answered: !!answer, saved }
}

describe('the service worker and opened addresses', () => {
  it('saves the app under index.html', async () => {
    for (const p of ['/', '/index.html', '/?lang=en', '/spiel']) expect(await open(p), p).toEqual({ answered: true, saved: ['/index.html'] })
  })
  it('saves a page of its own under its own name', async () => {
    expect(await open('/impressum.html')).toEqual({ answered: true, saved: ['/impressum.html'] })
  })
  it('leaves the printable sheets and their pages to the network', async () => {
    const files = [...Object.values(PAGES).flatMap(p => [p.de, p.en]), ...Object.values(PDFS.de).map(f => 'druck/' + f), 'sitemap.xml']
    for (const f of files) expect(await open('/' + f), f).toEqual({ answered: false, saved: [] })
  })
  it('leaves the short addresses that lead to them to the network too', async () => {
    for (const p of Object.keys(SHORT)) for (const f of [p, p + '/']) expect(await open('/' + f), f).toEqual({ answered: false, saved: [] })
  })
})
