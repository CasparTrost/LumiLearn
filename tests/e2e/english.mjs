// The English app in a real browser (npm run build; npx vite preview): a new
// child on a phone set to English, the parent area and the legal pages, and
// every game opened at phone, small phone and tablet size. Fails on German
// words anywhere on the screen (also in aria-labels), on files that don't
// load (a recording that is missing), page errors, sideways scrolling and
// buttons off the screen; then switches to German and back.
//
//   URL=http://localhost:4173/LumiLearn/ node tests/e2e/english.mjs [folder for screenshots]
// ONLY=parents leaves out the games. CHROMIUM=/path/to/chrome uses a browser other than Playwright's own.
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
globalThis.__TOLUBI_LANG__ = 'en'
const { MODULES } = await import('../../src/modules.js')

const URL = process.env.URL ?? 'http://localhost:4173/LumiLearn/'
const OUT = process.argv[2]
if (OUT) mkdirSync(OUT, { recursive: true })
const SIZES = { phone: [390, 780], small: [320, 568], tablet: [1024, 768] }
const GERMAN = /[äöüÄÖÜß„]|\b(und|oder|der|die|das|dem|den|nicht|ist|sind|ein|eine|einen|mit|für|auf|zum|zur|noch|dein|deine|du|wie|wer|bitte|jetzt|heute|weiter|fertig|los|zurück|Runde|Spiele?|Kind|Kinder|Eltern|Sterne?|Bild|Farbe|Uhr|Minuten|Punkte|Tippe|Musik|Stimme|Zahl|Zahlen|Buchstaben?|Wort|Hilfe|Pause|Anlaut|Reim|Vollversion|gestolpert)\b/
// written the same in both languages, or a name: "Deutsch" on the language button,
// the postal address and the names of German laws and offices in the legal pages
const FINE = /\bDeutsch\b|Albert-Einstein-Straße|Devrientstraße|\(Gesellschaft bürgerlichen Rechts,|Sächsische\S*|Datenschutz- und Transparenzbeauftragte\S*|\bdie\b(?= (?!Ki|Sp))/g
const problems = new Set()
const seen = new Set()
const mute = () => { const SS = window.speechSynthesis; if (SS) SS.speak = u => setTimeout(() => u.dispatchEvent(new Event('end')), 50) }
const kid = { id: 'p1', name: 'Mia', age: 7, avatar: '🦊', progress: {}, streak: { count: 0, lastDate: null }, dailyMission: { date: null, missions: [], completedIds: [] },
  lastPlayed: null, shapePicked: true, shapes: ['chick'], shape: 'chick', helpSeen: Object.fromEntries(MODULES.map(m => [m.id, true])) }
const FULL = { key: 'K', instanceId: 'i', activatedAt: '2026-12-01T10:00:00Z', lastCheck: Date.now(), lastTry: Date.now() }
const save = { version: 2, language: 'en', activeProfileId: 'p1', settings: { parentPin: '1234', pinIsDefault: true }, fullVersion: FULL, profiles: { p1: kid } }

const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {})
async function open([w, h], { seed, chosen = 'en', where } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: w < 1000, locale: 'en-US' })
  await ctx.addInitScript(mute)
  await ctx.addInitScript(([s, lang]) => {
    if (sessionStorage.getItem('seeded')) return
    sessionStorage.setItem('seeded', '1')
    if (s) { localStorage.setItem('lumilearn_save', s); localStorage.setItem('lumi_lang', lang) }
  }, [seed && JSON.stringify(seed), chosen])
  const page = await ctx.newPage()
  page.on('pageerror', e => problems.add(`${where()}: ${e}`))
  page.on('console', m => { if (m.type() === 'error') problems.add(`${where()}: ${m.text()} ${m.location().url}`) })
  page.on('response', r => { if (r.status() >= 400) problems.add(`${where()}: ${r.status()} ${r.url()}`); if (!/ switch$/.test(where()) && /audio\/lumi\/(?!en\/)/.test(r.url())) problems.add(`${where()}: German recording ${r.url()}`) })
  return page
}
const measure = page => page.evaluate(() => {
  const W = innerWidth, H = innerHeight, scrolls = document.documentElement.scrollHeight > H + 1
  const roots = [document.body, ...[...document.querySelectorAll('*')].map(e => e.shadowRoot).filter(Boolean)]
  const texts = roots.flatMap(root => [...root.querySelectorAll('*')].flatMap(e => [
    ...['aria-label', 'title', 'alt', 'placeholder'].map(a => e.getAttribute?.(a)).filter(Boolean),
    ...(/^(STYLE|SCRIPT|NOSCRIPT)$/.test(e.tagName) ? [] : [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent.trim()).filter(Boolean)),
  ]))
  const off = [...document.querySelectorAll('button')].filter(b => {
    const q = b.getBoundingClientRect(), cs = getComputedStyle(b)
    const scroller = b.closest('[style*="overflow-x: auto"], [style*="overflow-x:auto"], [style*="overflow: auto"]')
    return q.width && cs.visibility !== 'hidden' && +cs.opacity > 0 && !scroller && (q.right > W + 1 || q.left < -1 || (!scrolls && q.bottom > H + 1))
  }).map(b => (b.getAttribute('aria-label') || b.textContent).trim().slice(0, 30))
  // text wider than its own button or chip
  const cut = [...document.querySelectorAll('button, h1, h2, h3')].filter(b => b.scrollWidth > b.clientWidth + 3 && b.clientWidth > 0 && getComputedStyle(b).overflow !== 'visible').map(b => b.textContent.trim().slice(0, 40))
  return { texts, off, cut, sideways: document.documentElement.scrollWidth > W + 1, broken: [...document.images].filter(i => i.complete && !i.naturalWidth).map(i => i.src.split('/').pop()) }
})
async function look(page, where, shot = true) {
  const r = await measure(page)
  // something sliding in is off the screen for a moment
  if (r.off.length) { await page.waitForTimeout(1500); const again = await measure(page); r.off = r.off.filter(x => again.off.includes(x)) }
  for (const t of r.texts) { seen.add(t); if (GERMAN.test(t.replace(FINE, ''))) problems.add(`${where}: German "${t.slice(0, 90)}"`) }
  for (const k of ['off', 'cut', 'broken']) if (r[k].length) problems.add(`${where}: ${k} ${r[k].join(', ')}`)
  if (r.sideways) problems.add(`${where}: scrolls sideways`)
  if (shot && OUT) await page.screenshot({ path: `${OUT}/${where.replace(/[^\w-]+/g, '_')}.png` })
}

const GAMES = process.env.ONLY !== 'parents'
// 1. a new child on a phone set to English
for (const size of GAMES ? ['phone', 'small'] : []) {
  let at = `${size} start`
  const page = await open(SIZES[size], { where: () => at })
  await page.goto(URL); await page.waitForTimeout(1600); await look(page, at)
  if ((await page.evaluate(() => document.documentElement.lang)) !== 'en') problems.add('a device set to English does not start in English')
  await page.getByRole('button', { name: /Let.s go|Start|Play/i }).first().click(); await page.waitForTimeout(1200); await look(page, at = `${size} figure`)
  await page.locator('[data-confirm]').click({ force: true }); await page.waitForTimeout(2200); await look(page, at = `${size} age`)
  await page.getByRole('button', { name: '6', exact: true }).click()
  await page.getByRole('button', { name: /Let.s go/i }).click(); await page.waitForTimeout(2200); await look(page, at = `${size} home`)
  await page.context().close()
}
// 2. every game
for (const [size, dim] of GAMES ? Object.entries(SIZES) : []) {
  let at = `${size} home`
  const page = await open(dim, { seed: save, where: () => at })
  await page.goto(URL); await page.waitForTimeout(1500); await look(page, at)
  for (const m of MODULES) {
    at = `${size} ${m.id}`
    try {
      await page.locator(`button[aria-label^="${m.title}"]`).last().click({ timeout: 6000 })
      await page.waitForTimeout(2600); await look(page, at)
      await page.waitForTimeout(3000); await look(page, at, false)
      await page.getByRole('button', { name: /Leave (the )?game/i }).click({ timeout: 6000 }); await page.waitForTimeout(500)
      if (m === MODULES[0]) await look(page, `${size} leave`)
      await page.getByRole('button', { name: /Stop\s*$/ }).last().click({ timeout: 6000 }); await page.waitForTimeout(900)
    } catch (e) { problems.add(`${at}: ${String(e).split('\n')[0]}`); if (OUT) await page.screenshot({ path: `${OUT}/FAIL_${size}_${m.id}.png` }); await page.goto(URL); await page.waitForTimeout(1500) }
  }
  await page.context().close()
}
// 3. the parent area with every page behind it, with and without the full
// version; a locked game; the legal pages; German and back, progress kept
for (const [size, dim] of Object.entries(SIZES)) for (const [kind, seed] of [['free', { ...save, fullVersion: null }], ['full', save]]) {
  let at = `${size} parents ${kind}`
  const base = at
  const page = await open(dim, { seed, where: () => at })
  const gate = async () => {
    await page.getByRole('button', { name: 'Parent area', exact: true }).click(); await page.waitForTimeout(800)
    await look(page, at = `${base} gate`)
    const [, a, b] = (await page.getByText(/What is \d/).textContent()).match(/(\d+) × (\d+)/)
    for (const d of String(a * b)) await page.keyboard.press(d)
    await page.getByRole('button', { name: 'OK', exact: true }).click(); await page.waitForTimeout(500)
    await look(page, at = `${base} pin`)
    await page.getByRole('button', { name: /^(Later|Not now|Maybe later)/ }).click(); await page.waitForTimeout(900)
  }
  try {
    await page.goto(URL); await page.waitForTimeout(1500); await look(page, at = `${base} home`)
    if (kind === 'free') {
      await page.locator('[data-lock-badge]').first().click(); await page.waitForTimeout(900); await look(page, at = `${base} locked`)
      await page.getByRole('button', { name: 'Back', exact: true }).click(); await page.waitForTimeout(600)
    }
    await gate(); await look(page, at = `${base} overview`)
    const rows = await page.locator('[data-area="home"] [data-page]').evaluateAll(b => b.map(x => x.dataset.page))
    if (rows.length < 9) problems.add(`${base}: only ${rows.length} pages in the parent area`)
    for (const id of rows) {
      await page.locator(`[data-page="${id}"]`).first().click(); await page.waitForTimeout(500); await look(page, at = `${base} ${id}`)
      if (id === 'legal') for (const link of ['Legal notice', 'Privacy', 'Terms']) {
        await page.getByRole('navigation', { name: /Legal/ }).getByText(new RegExp(`^${link}`)).first().click(); await page.waitForTimeout(900)
        const file = await page.evaluate(() => document.querySelector('[data-legal]')?.dataset.legal ?? '')
        if (!file.startsWith('en/')) problems.add(`${base}: "${link}" shows ${file || 'nothing'}`)
        await look(page, at = `${base} legal ${link}`)
        await page.getByRole('button', { name: /^(← Back( to Tolubi)?|Close|Cancel)$/ }).first().click(); await page.waitForTimeout(700)
      }
      await page.getByRole('button', { name: /Back to (the )?overview/i }).click(); await page.waitForTimeout(300)
    }
    if (kind === 'full') {
      const before = await page.evaluate(() => JSON.parse(localStorage.getItem('lumilearn_save')).profiles.p1.name)
      const select = page.locator('select[aria-label="Language"]')
      for (const id of rows) { if (await select.count()) break; await page.locator(`[data-page="${id}"]`).first().click(); await page.waitForTimeout(300); if (!(await select.count())) { await page.getByRole('button', { name: /Back to (the )?overview/i }).click(); await page.waitForTimeout(200) } }
      at = `${base} switch`
      await select.selectOption('de'); await page.waitForTimeout(2500)
      if (!(await page.getByRole('button', { name: 'Elternbereich', exact: true }).count())) problems.add(`${base}: does not switch to German`)
      await page.evaluate(() => localStorage.setItem('lumi_lang', 'en')); await page.reload(); await page.waitForTimeout(2000)
      const after = await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('lumilearn_save')); return s.fullVersion && s.profiles.p1.name })
      if (after !== before) problems.add(`${base}: the save changed with the language`)
      await look(page, at = `${base} back in English`, false)
    }
    // a page of its own (it needs no parent gate): the form, and the way back
    await page.goto(`${URL}en/withdrawal.html`); await page.waitForTimeout(500); await look(page, at = `${base} withdrawal`)
    await page.getByText('← Back to Tolubi').first().click(); await page.waitForTimeout(1500)
    if (!(await page.getByRole('button', { name: 'Parent area', exact: true }).count())) problems.add(`${at}: "Back to Tolubi" does not lead back`)
  } catch (e) { problems.add(`${at}: ${String(e).split('\n').slice(0, 3).join(' ')}`); if (OUT) await page.screenshot({ path: `${OUT}/FAIL_${at.replace(/[^\w-]+/g, '_')}.png` }) }
  await page.context().close()
}
console.log([...problems].join('\n') || 'no problems'); console.log(seen.size, 'different texts seen')
await browser.close()
process.exit(problems.size ? 1 : 0)
