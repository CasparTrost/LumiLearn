// Small hands on a phone, against a production build (npm run build; npx vite
// preview). What children do by accident, with real touches (CDP), not
// clicks: two fingers on the glass, a double tap, taps faster than an
// animation, a second finger while turning, going back in the middle of
// something. Everything here went wrong once on a real phone:
//   1  the whole app zoomed in and a child could not get back out
//   2  Lumi's figure: a second choice was shown but not saved; stars flew
//      from the wrong figure; quick taps on an arrow got lost
//   3  back right after choosing, a game started: thrown out of it seconds later
//   4  the wardrobe: a tap during a swap got lost, and leaving during it left
//      Lumi without the thing chosen
//   5  a figure drawn with holes while its clothes were still loading
//   6  a thumb resting on the glass: no button worked any more
//   7  the tap after a quick stroke did nothing
//   8  a double tap on "?" or on a tile: the window closed again at once, or a level started
//   9  out of a won game and into the next: the results of the first one came
//  10  a piece picked up right after the last one went out of sight, and a
//      second finger took it out of the first one's hand
//
//   URL=http://localhost:4173/LumiLearn/ node tests/e2e/hands.mjs
// CHROMIUM=/path/to/chrome uses a browser other than Playwright's own.
import { chromium } from 'playwright'
import { WARDROBE } from '../../src/lib/wardrobe.js'
import { SHAPE_IDS } from '../../src/lib/shapes.js'
import { MODULES } from '../../src/modules.js'

const URL = process.env.URL ?? 'http://localhost:4173/LumiLearn/'
const STARS = Math.max(...WARDROBE.map(t => t.stars))
const save = (more = {}) => ({ version: 2, language: 'de', activeProfileId: 'p1', settings: { parentPin: '1234', pinIsDefault: true },
  fullVersion: { key: 'K', instanceId: 'i', activatedAt: '2026-12-01T10:00:00Z', lastCheck: Date.now(), lastTry: Date.now() },
  profiles: { p1: { id: 'p1', name: 'Mia', age: 7, avatar: '🦊', progress: Object.fromEntries(MODULES.map(m => [m.id, { currentLevel: 1, levelStars: {}, plays: 1 }])),
    streak: { count: 0, lastDate: null }, dailyMission: { date: null, missions: [], completedIds: [] }, lastPlayed: null, starsEver: STARS,
    shapePicked: true, shapes: ['chick', 'dino'], shape: 'chick', shapeWait: true, helpSeen: Object.fromEntries(MODULES.map(m => [m.id, true])), ...more } } })
const mute = () => { const SS = window.speechSynthesis; if (SS) SS.speak = u => setTimeout(() => u.dispatchEvent(new Event('end')), 50) }

const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {})
const problems = []

async function phone(seed, [w, h] = [360, 740]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'de-DE', serviceWorkers: 'block' })
  await ctx.addInitScript(mute)
  if (seed) await ctx.addInitScript(s => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('lumilearn_save', s); sessionStorage.setItem('seeded', '1') } }, JSON.stringify(seed))
  const page = await ctx.newPage()
  page.errors = []
  page.on('pageerror', e => page.errors.push(String(e)))
  page.cdp = await ctx.newCDPSession(page)
  return page
}
const touch = (page, type, ...pts) => page.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], i) => ({ x, y, id: i + 1 })) })
const child = page => page.evaluate(() => { const s = JSON.parse(localStorage.getItem('lumilearn_save')); return s.profiles[s.activeProfileId] })
const front = page => page.getAttribute('[data-ring]', 'data-ring')
const ok = (cond, text) => { if (!cond) problems.push(text); return cond }
async function section(name, f) {
  console.log(name)
  let page
  try { page = await f() } catch (e) { problems.push(`${name}: ${String(e).split('\n')[0]}`) }
  if (page) { problems.push(...page.errors.map(e => `${name}: ${e}`)); await page.context().close() }
}

// 1. two fingers pulled apart, and a double tap: the app stays as large as it is
async function zoomTry(page, where) {
  const { width: w, height: h } = page.viewportSize()
  const two = d => [[w / 2 - d, h / 2], [w / 2 + d, h / 2 + 4]]
  await touch(page, 'touchStart', ...two(20))
  for (let d = 30; d < w / 2 - 10; d += 12) { await touch(page, 'touchMove', ...two(d)); await page.waitForTimeout(12) }
  await touch(page, 'touchEnd'); await page.waitForTimeout(150)
  for (let i = 0; i < 2; i++) { await touch(page, 'touchStart', [w / 2, 2]); await touch(page, 'touchEnd'); await page.waitForTimeout(60) }
  await page.waitForTimeout(350)
  const scale = await page.evaluate(() => visualViewport.scale)
  ok(Math.abs(scale - 1) < 0.01, `zoom: ${where} zooms to ${scale.toFixed(2)}`)
}
await section('zoom: the first screens', async () => {
  const page = await phone(null)
  await page.goto(URL); await page.waitForTimeout(1300); await zoomTry(page, 'the start screen')
  await page.getByRole('button', { name: /Los geht/ }).tap({ force: true }); await page.waitForTimeout(1200); await zoomTry(page, 'the ring')
  return page
})
await section('zoom: every other screen and every game', async () => {
  const page = await phone(save())
  const home = async () => { await page.goto(URL); await page.waitForTimeout(1200) }
  await home(); await zoomTry(page, 'the home screen')
  for (const [where, name] of [['the ring at home', /Tolubi verwandeln/], ['wardrobe', /Kleiderschrank/], ['album', /Mein Album/], ['parent gate', /Elternbereich/],
    ...MODULES.map(m => [m.id, new RegExp(`^${m.title}(, Level|\\. Spielen$)`)])]) {
    await home(); const tile = page.getByRole('button', { name }).last()
    // (into the middle: at the edge the bar on top covers it)
    await tile.evaluate(e => e.scrollIntoView({ block: 'center' })); await page.waitForTimeout(300); await tile.tap({ force: true })
    if (MODULES.some(m => m.id === where)) await page.waitForSelector('[data-module]', { timeout: 8000 }).catch(() => problems.push(`zoom: ${where} did not open`))
    await page.waitForTimeout(900)
    await zoomTry(page, where)
  }
  return page
})

// 2. choosing Lumi's figure
await section('figure: a new child', async () => {
  const page = await phone(null)
  await page.goto(URL); await page.waitForTimeout(1300)
  await page.getByRole('button', { name: /Los geht/ }).tap({ force: true }); await page.waitForTimeout(1200)
  await page.locator('[data-turn="right"]').tap(); await page.waitForTimeout(900)
  const first = await front(page)
  await page.locator('[data-confirm]').tap({ force: true }); await page.waitForTimeout(500)
  ok(await page.getAttribute('[data-ring]', 'data-chosen') === first, 'figure (new child): nothing shows that it is chosen')
  ok(!(await page.locator('[data-confirm], [data-turn]').count()), 'figure (new child): the tick and the arrows are still there after choosing')
  // (the button to go on, or it goes on by itself)
  const goOn = () => page.locator('[data-next]').tap({ timeout: 1600, force: true }).catch(() => {}).then(() => page.waitForSelector('[data-child-lumi]', { timeout: 8000 }))
  await goOn(); await page.waitForTimeout(700)
  ok(await page.getAttribute('[data-child-lumi]', 'data-child-lumi') === first, 'figure (new child): another one on the next page')
  // back to the ring, another one
  await page.getByRole('button', { name: 'Anderer Tolubi' }).tap(); await page.waitForTimeout(1200)
  for (let i = 0; i < 2; i++) { await page.locator('[data-turn="right"]').tap({ force: true }); await page.waitForTimeout(60) }
  await page.waitForTimeout(900)
  const second = await front(page)
  await page.locator('[data-confirm]').tap({ force: true })
  await goOn(); await page.waitForTimeout(6500)
  ok(await page.getAttribute('[data-child-lumi]', 'data-child-lumi') === second, 'figure (new child): the second choice did not count')
  await page.getByRole('button', { name: '6', exact: true }).tap(); await page.getByRole('button', { name: /Los geht/ }).tap({ force: true }); await page.waitForTimeout(1200)
  ok((await child(page)).shape === second, `figure (new child): saved ${(await child(page)).shape}, chosen ${second}`)
  return page
})
await section('figure: the free first choice', async () => {
  const page = await phone(save({ shapePicked: false, shapes: [], shape: null }))
  await page.goto(URL); await page.waitForTimeout(3000)
  await page.locator('[data-turn="right"]').tap(); await page.waitForTimeout(900)
  const id = await front(page)
  const box = await page.locator('[data-front]').boundingBox()
  await page.locator('[data-confirm]').tap({ force: true })
  await page.waitForSelector('[data-burst="stars"]', { state: 'attached', timeout: 2000 })
  const x = await page.locator('[data-burst="stars"]').first().evaluate(e => parseFloat(e.style.left))
  ok(Math.abs(x - (box.x + box.width / 2)) < 30, `figure (first choice): the stars fly from x ${Math.round(x)}, the figure is at ${Math.round(box.x + box.width / 2)}`)
  // the choice stands: a tap at the side turns nothing any more
  const ring = await page.locator('[data-ring]').boundingBox()
  await page.touchscreen.tap(ring.x + 40, ring.y + ring.height / 2); await page.waitForTimeout(700)
  if (await page.locator('[data-ring]').count()) ok(await front(page) === id, 'figure (first choice): the ring still turns after choosing')
  await page.waitForTimeout(8000)
  ok(!(await page.locator('[data-shapes-screen]').count()), 'figure (first choice): it does not go home by itself')
  ok((await child(page)).shape === id, `figure (first choice): saved ${(await child(page)).shape}, chosen ${id}`)
  return page
})
await section('figure: turning with quick taps and two fingers', async () => {
  const page = await phone(save({ shapes: SHAPE_IDS }))
  await page.goto(URL); await page.waitForTimeout(1300)
  await page.getByRole('button', { name: /Tolubi verwandeln/ }).tap(); await page.waitForTimeout(1300)
  const at = async () => SHAPE_IDS.indexOf(await front(page)), N = SHAPE_IDS.length
  for (const [n, gap] of [[3, 90], [2, 30], [4, 140]]) {
    const was = await at()
    for (let i = 0; i < n; i++) { await page.locator('[data-turn="right"]').tap({ force: true }); await page.waitForTimeout(gap) }
    await page.waitForTimeout(1200)
    const by = (await at() - was + N) % N
    ok(by === n % N, `figure: ${n} quick taps on the arrow turned it by ${by}`)
  }
  // a second finger resting on the ring: only the first one turns it
  const b = await page.locator('[data-ring]').boundingBox(), x = b.x + b.width / 2, y = b.y + b.height * 0.45
  const id = await front(page), path = []
  await touch(page, 'touchStart', [x, y]); await touch(page, 'touchStart', [x, y], [x + 110, y + 60])
  for (let i = 1; i <= 10; i++) {
    await touch(page, 'touchMove', [x - i * 8, y], [x + 110 - (i % 2) * 30, y + 60]); await page.waitForTimeout(20)
    path.push(await page.locator(`[data-shape="${id}"]`).evaluate(e => e.getBoundingClientRect().x))
  }
  ok(path.every((p, i) => !i || p <= path[i - 1] + 1), `figure: with two fingers the ring jumps to and fro (${path.map(Math.round).join(' ')})`)
  // taken away in the middle (a call): it comes to rest with one in front
  await touch(page, 'touchCancel'); await page.waitForTimeout(1200)
  const mid = await page.locator('[data-front]').evaluate(e => { const r = e.getBoundingClientRect(); return r.x + r.width / 2 })
  ok(Math.abs(mid - x) < 4, `figure: after an interrupted touch the ring rests between two (${Math.round(mid - x)} px off)`)
  return page
})

// 3. chosen, back at once, a game started: the child stays in its game
await section('figure: back at once and into a game', async () => {
  const page = await phone(save({ shapePicked: false, shapes: [], shape: null }))
  await page.goto(URL); await page.waitForTimeout(3000)
  await page.locator('[data-confirm]').tap({ force: true }); await page.waitForTimeout(200)
  await page.getByRole('button', { name: 'Zur Startseite' }).tap(); await page.waitForTimeout(900)
  await page.getByRole('button', { name: /^Memo-Welt(, Level|\. Spielen$)/ }).last().tap(); await page.waitForTimeout(800)
  ok(await page.locator('[data-module]').count(), 'figure: the game did not open')
  await page.waitForTimeout(8500)
  ok(await page.locator('[data-module]').count(), 'figure: thrown out of the game seconds later')
  return page
})

// 4. the wardrobe: shoes and a bottom without feet change places
await section('wardrobe: taps and leaving during a swap', async () => {
  const tail = WARDROBE.find(t => t.slot === 'outfit' && t.feet === false), shoes = WARDROBE.filter(t => t.slot === 'shoes')
  const page = await phone(save({ outfit: { outfit: tail.id } }))
  const thing = id => page.locator(`[data-shelf] [data-thing="${id}"]`)
  const wears = async slot => (await child(page)).outfit?.[slot] ?? null
  const open = async tab => { await page.getByRole('button', { name: /Kleiderschrank/ }).first().tap(); await page.waitForTimeout(1300); await page.locator(`[data-tab="${tab}"]`).tap(); await page.waitForTimeout(700) }
  await page.goto(URL); await page.waitForTimeout(1300)
  await open('shoes')
  await thing(shoes[0].id).tap(); await page.waitForTimeout(120); await thing(shoes[1].id).tap(); await page.waitForTimeout(1200)
  ok(await wears('shoes') === shoes[1].id && !(await wears('outfit')), `wardrobe: the second shoes tapped during the swap are not worn (${await wears('shoes')})`)
  await page.locator('[data-tab="outfit"]').tap(); await page.waitForTimeout(700)
  await thing(tail.id).scrollIntoViewIfNeeded(); await thing(tail.id).tap(); await page.waitForTimeout(120)
  await page.getByRole('button', { name: 'Zur Startseite' }).tap(); await page.waitForTimeout(1200)
  ok(await wears('outfit') === tail.id && !(await wears('shoes')), `wardrobe: left during the swap, Lumi wears ${await wears('outfit')}`)
  return page
})

// 5. on a slow line: never a hat and a scarf without a head between them
await section('figure: whole while its clothes load', async () => {
  const of = slot => WARDROBE.find(t => t.slot === slot).id
  const page = await phone(save({ shape: 'chick', outfit: { head: of('head'), neck: of('neck'), back: of('back'), outfit: of('outfit'), shoes: of('shoes') } }))
  // every picture of a dressed figure is here before it is drawn: watched in every frame
  await page.addInitScript(() => {
    window.holes = new Set()
    const look = () => {
      for (const stack of document.querySelectorAll('[data-shape] span:has(> img + img)')) for (const i of stack.children) if (!i.complete || !i.naturalWidth) window.holes.add(i.src.split('/').pop())
      requestAnimationFrame(look)
    }
    requestAnimationFrame(look)
  })
  await page.goto(URL); await page.waitForTimeout(1500)
  // (not page.route: it switches the browser's picture cache off)
  await page.cdp.send('Network.enable')
  await page.cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 200, downloadThroughput: 200_000, uploadThroughput: 90_000 })
  await page.getByRole('button', { name: /Tolubi verwandeln/ }).tap(); await page.waitForTimeout(700)
  await page.locator('[data-turn="right"]').tap(); await page.waitForTimeout(700)
  if (await page.locator('[data-confirm]').count()) await page.locator('[data-confirm]').tap({ force: true })
  await page.waitForTimeout(3500)
  ok((await child(page)).shape === 'dino', `figure: changed to ${(await child(page)).shape}, not dino`)
  ok(await page.locator('[data-shape="dino"] [data-wear]').count() >= 4, 'figure: it never put its clothes on')
  const holes = await page.evaluate(() => [...window.holes])
  ok(!holes.length, `figure: drawn with pictures still loading: ${holes.slice(0, 5).join(', ')}`)
  return page
})

// 6.–8. taps
const points = (page, type, list) => page.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: list.map(([id, x, y]) => ({ id, x, y })) })
const middle = async loc => { const b = await loc.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2] }
const openGame = async (page, id) => {
  const m = MODULES.find(x => x.id === id)
  const tile = page.getByRole('button', { name: new RegExp(`^${m.title}(, Level|\\. Spielen$)`) }).last()
  await tile.evaluate(e => e.scrollIntoView({ block: 'center' })); await page.waitForTimeout(300)
  await tile.tap({ force: true }); await page.waitForSelector(`[data-module="${id}"]`, { timeout: 8000 }); await page.waitForTimeout(1500)
}
const asks = page => page.getByRole('button', { name: 'Weiterspielen' })
await section('taps: a resting thumb, a quick stroke, a double tap', async () => {
  const page = await phone(save()), thumb = [1, 5, 600]
  const beside = async loc => {
    const at = [2, ...await middle(loc)]
    await points(page, 'touchStart', [thumb]); await page.waitForTimeout(150)
    await points(page, 'touchStart', [thumb, at]); await page.waitForTimeout(60)
    await points(page, 'touchEnd', [at]); await page.waitForTimeout(120); await points(page, 'touchEnd', [thumb])
  }
  await page.goto(URL); await page.waitForTimeout(1300)
  await beside(page.getByRole('button', { name: /Mein Album/ })); await page.waitForTimeout(900)
  ok(await page.getByRole('button', { name: 'Zur Startseite' }).count(), 'taps: with a resting thumb the album does not open')
  await page.goto(URL); await page.waitForTimeout(1300)
  await openGame(page, 'numbers')
  const back = page.getByRole('button', { name: 'Spiel verlassen' })
  await beside(back); await page.waitForTimeout(500)
  ok(await asks(page).count() === 1, 'taps: with a resting thumb the back arrow does nothing')
  // the finger slides a little on the button of a window
  if (await asks(page).count()) {
    const [x, y] = await middle(asks(page))
    await touch(page, 'touchStart', [x, y])
    for (let i = 1; i <= 5; i++) { await touch(page, 'touchMove', [x + i * 4, y]); await page.waitForTimeout(12) }
    await touch(page, 'touchEnd'); await page.waitForTimeout(700)
    if (!ok(!(await asks(page).count()), 'taps: a finger that slides 20 px on a button presses nothing')) { await asks(page).tap({ force: true }); await page.waitForTimeout(600) }
  }
  for (const [x0, y0, x1, y1] of [[60, 640, 300, 500], [300, 560, 70, 620]]) {
    await touch(page, 'touchStart', [x0, y0])
    for (let i = 1; i <= 8; i++) await touch(page, 'touchMove', [x0 + (x1 - x0) * i / 8, y0 + (y1 - y0) * i / 8])
    await touch(page, 'touchEnd'); await page.waitForTimeout(300)
    await back.tap({ force: true }); await page.waitForTimeout(500)
    if (ok(await asks(page).count() === 1, 'taps: the tap after a quick stroke is lost')) { await asks(page).tap({ force: true }); await page.waitForTimeout(600) }
  }
  // back, and at once "Aufhören": meant, not a double tap
  {
    const from = await middle(back), quick = async at => { await touch(page, 'touchStart', at); await page.waitForTimeout(30); await touch(page, 'touchEnd') }
    await quick(from); await page.waitForTimeout(700)
    const to = await middle(page.getByRole('button', { name: 'Aufhören' }))
    await asks(page).tap({ force: true }); await page.waitForTimeout(700)
    await quick(from); await page.waitForTimeout(200); await quick(to); await page.waitForTimeout(1300)
    ok(!(await page.locator('[data-module]').count()), 'taps: "Aufhören" right after the back arrow does nothing')
    await page.goto(URL); await page.waitForTimeout(1300); await openGame(page, 'numbers')
  }
  const [hx, hy] = await middle(page.getByRole('button', { name: 'Spielanleitung anzeigen' }).first())
  for (let i = 0; i < 2; i++) { await touch(page, 'touchStart', [hx, hy]); await page.waitForTimeout(40); await touch(page, 'touchEnd'); await page.waitForTimeout(110) }
  await page.waitForTimeout(700)
  ok(await page.locator('[data-window], .px-backdrop').count(), 'taps: a double tap on "?" closes the help again')
  return page
})

// 9. a result that comes after leaving
await section('games: a late result does not throw the child out of the next game', async () => {
  const page = await phone(save())
  await page.goto(URL); await page.waitForTimeout(1300)
  await openGame(page, 'maze')
  // the game's own onComplete, as it is held by a scene that still runs
  await page.evaluate(() => {
    const el = document.querySelector('[data-module]'), key = Object.keys(el).find(k => k.startsWith('__reactFiber'))
    const stack = [el[key]]
    while (stack.length) { const f = stack.pop(); if (typeof f.memoizedProps?.onComplete === 'function' && f.memoizedProps.moduleId) { window.late = f.memoizedProps.onComplete; break } if (f.sibling) stack.push(f.sibling); if (f.child) stack.push(f.child) }
  })
  ok(await page.evaluate(() => typeof window.late === 'function'), 'games: no onComplete found')
  await page.getByRole('button', { name: 'Spiel verlassen' }).tap({ force: true }); await page.waitForTimeout(500)
  await page.getByRole('button', { name: 'Aufhören' }).tap({ force: true }); await page.waitForTimeout(900)
  await openGame(page, 'sort')
  await page.evaluate(() => window.late?.({ score: 3, total: 3 })); await page.waitForTimeout(800)
  ok(await page.locator('[data-module="sort"]').count(), 'games: thrown out of the next game by the result of the last one')
  ok((await child(page)).progress.maze.plays === 1, 'games: a game that was left counts as played')
  return page
})

// 10. pieces under small hands (Formen-Werkstatt; the same parts carry the pieces elsewhere)
await section('games: picking up quickly, and with two fingers', async () => {
  const page = await phone(save(), [360, 640])
  await page.goto(URL); await page.waitForTimeout(1300)
  await openGame(page, 'shape-build'); await page.waitForTimeout(1500)
  const pieces = page.locator('[data-module="shape-build"] .pl-drag')
  const [ax, ay] = await middle(pieces.nth(0)), [bx, by] = await middle(pieces.nth(1))
  const carried = () => page.evaluate(() => { const g = document.querySelector('.pl-ghost'); if (!g) return null; const r = g.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2] })
  const near = (g, x, y) => !!g && Math.hypot(g[0] - x, g[1] - y) < 30
  const go = async (x0, y0, x1, y1) => { for (let i = 1; i <= 8; i++) { await touch(page, 'touchMove', [x0 + (x1 - x0) * i / 8, y0 + (y1 - y0) * i / 8]); await page.waitForTimeout(16) } }
  // let go in the empty corner, taken again while it still flies home
  await touch(page, 'touchStart', [ax, ay]); await go(ax, ay, 40, 200); await touch(page, 'touchEnd'); await page.waitForTimeout(150)
  await touch(page, 'touchStart', [ax, ay]); await go(ax, ay, 40, 300); await page.waitForTimeout(500)
  ok(near(await carried(), 40, 300), `games: the piece picked up again is out of sight (${await carried()})`)
  // a second finger on the other piece
  await points(page, 'touchStart', [[1, 40, 300], [2, bx, by]]); await points(page, 'touchMove', [[1, 40, 300], [2, bx + 14, by]]); await page.waitForTimeout(100)
  ok(near(await carried(), 40, 300), `games: a second finger takes the piece out of the first one's hand (${await carried()})`)
  await points(page, 'touchEnd', [[2, bx + 14, by]]); await page.waitForTimeout(100)
  await points(page, 'touchMove', [[1, 60, 240]]); await page.waitForTimeout(100)
  ok(near(await carried(), 60, 240), `games: the piece is gone when the second finger lifts (${await carried()})`)
  await points(page, 'touchEnd', [[1, 60, 240]]); await page.waitForTimeout(800)
  ok(!(await carried()), 'games: a piece is left hanging in the air')
  return page
})

await browser.close()
if (problems.length) { console.error(`\n${problems.length} problem(s):\n- ${problems.join('\n- ')}`); process.exit(1) }
console.log('\nsmall hands: all well')
