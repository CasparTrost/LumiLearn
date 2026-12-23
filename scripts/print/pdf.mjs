/**
 * Writes the printable sheets into public/druck, German (A4) and English
 * (US Letter), and a small picture of each for the pages about them:
 *
 *   node scripts/print/pdf.mjs [de|en] [letters digits cards coloring check]
 *
 * Letters and digits are drawn from the very strokes of Buchstaben-Spuren
 * (src/games/traceStrokes.js), the faces are those of the Gefühlswelt, the
 * coloring pages those of the Mal-Atelier. Needs Playwright (npm ci) and, for
 * the coloring pages, Python with Pillow (PYTHON=py -3.11 …). Words:
 * scripts/print/words.mjs.
 */
import { chromium } from 'playwright'
import { build } from 'esbuild'
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'
import { GLYPHS, LETTERS, DIGITS, pathOf, arrowsAt, pointAt } from '../../src/games/traceStrokes.js'
import { bodyOf } from '../../src/games/spuren/alive.js'
import { PRINT, PDFS } from './words.mjs'
import { TEXT } from './pages.mjs'

const ROOT = fileURLToPath(new URL('../../', import.meta.url))
const PUBLIC = join(ROOT, 'public'), OUT = join(PUBLIC, 'druck'), PICS = join(OUT, 'bilder')
const work = mkdtempSync(join(ROOT, 'node_modules', '.print-'))
const python = (...args) => {
  const py = (process.env.PYTHON ?? 'python3').split(' ')
  execFileSync(py[0], [...py.slice(1), join(ROOT, 'scripts/print/scans.py'), ...args], { stdio: 'inherit' })
}
const url = f => {
  const p = join(PUBLIC, f)
  if (!existsSync(p)) throw new Error('missing picture: ' + f)
  return pathToFileURL(p).href
}
/** A picture of the app as a small JPEG on white: a PDF keeps a JPEG as it is, anything else at ten times the size. */
const jpegs = {}
const picture = name => {
  if (!jpegs[name]) {
    url(`sprites/emoji/${name}.webp`)
    const out = join(work, name.replace('/', '-') + '.jpg')
    python('--jpeg', out, join(PUBLIC, `sprites/emoji/${name}.webp`))
    jpegs[name] = pathToFileURL(out).href
  }
  return jpegs[name]
}
const INK = '#2a1b3d'

// In American schools the 1 is one straight line and the 7 has no cross stroke.
const US = { 1: [[{ x: 50, y: 10 }, { x: 50, y: 130 }]], 7: [GLYPHS[7][0]] }
const strokesOf = (g, lang) => (lang === 'en' && US[g]) || GLYPHS[g]

// ── a glyph, three ways ────────────────────────────────────────────────────
const P = (d, attrs) => `<path d="${d}" fill="none" stroke-linecap="round" stroke-linejoin="round" ${attrs}/>`

/** The start dots, moved apart where two strokes begin at the same point. */
function dots(strokes) {
  const seen = []
  return strokes.map((s, i) => {
    let at = 0
    while (at < 26 && seen.some(q => Math.hypot(q.x - pointAt(s, at).x, q.y - pointAt(s, at).y) < 15)) at += 2
    const p = pointAt(s, at)
    seen.push(p)
    return `<g><circle cx="${p.x}" cy="${p.y}" r="6.6" fill="${INK}"/><text x="${p.x}" y="${p.y + 3.3}" text-anchor="middle" font-size="9.5" font-weight="700" fill="#fff">${i + 1}</text></g>`
  }).join('')
}
/** Big: a light road with a dashed line, arrows and numbered start dots. */
function road(g, lang) {
  const strokes = strokesOf(g, lang)
  const arrows = strokes.flatMap(s => arrowsAt(s, 'all').map(at => {
    const p = pointAt(s, at)
    return `<path d="M-3.4 -3.6 L2.6 0 L-3.4 3.6" transform="translate(${p.x} ${p.y}) rotate(${(p.angle * 180) / Math.PI})" fill="none" stroke="${INK}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`
  }))
  return `<svg viewBox="-8 -2 116 146" class="gross">
    ${strokes.map(s => P(pathOf(s), 'stroke="#b9a58c" stroke-width="19"')).join('')}
    ${strokes.map(s => P(pathOf(s), 'stroke="#fff6e2" stroke-width="16.6"')).join('')}
    ${strokes.map(s => P(pathOf(s), 'stroke="#a08c74" stroke-width="1" stroke-dasharray="4 4" style="stroke-linecap:butt"')).join('')}
    ${arrows.join('')}${dots(strokes)}</svg>`
}
/** To color in: hollow, with a face and legs, as the finished letters walk in the app. */
function hollow(g, lang) {
  const strokes = strokesOf(g, lang), { face, legs } = bodyOf(g)
  const f = lang === 'en' && US[g] && g === '1' ? { x: 50, y: 40 } : face
  const hip = lang === 'en' && g === '1' ? [{ x: 43, y: 130 }, { x: 57, y: 130 }] : legs
  return `<svg viewBox="-12 -8 124 160" class="hohl">
    ${hip.map(l => `<path d="M${l.x} ${l.y + 2} V${l.y + 13}" stroke="${INK}" stroke-width="3"/><ellipse cx="${l.x + 2}" cy="${l.y + 14}" rx="5.4" ry="3" fill="#fff" stroke="${INK}" stroke-width="2"/>`).join('')}
    ${strokes.map(s => P(pathOf(s), `stroke="${INK}" stroke-width="25"`)).join('')}
    ${strokes.map(s => P(pathOf(s), 'stroke="#fff" stroke-width="20.4"')).join('')}
    ${[-7, 7].map(dx => `<circle cx="${f.x + dx}" cy="${f.y - 1}" r="5.9" fill="#fff" stroke="${INK}" stroke-width="1.8"/><circle cx="${f.x + dx + 0.9}" cy="${f.y}" r="2.8" fill="${INK}"/>`).join('')}</svg>`
}
/** A writing line with small glyphs: dashed, then fainter, then only dots to start from. */
function row(g, lang, kind) {
  const strokes = strokesOf(g, lang), n = 8, w = 106
  const cells = Array.from({ length: n }, (_, i) => {
    if (kind === 'allein' && i > 0) return ''
    const pale = kind === 'blass' ? '#cbbfae' : '#8f7f6b'
    const body = strokes.map(s => P(pathOf(s), `stroke="${pale}" stroke-width="4" stroke-dasharray="7 6.5" style="stroke-linecap:butt"`)).join('')
    const start = strokes.map(s => `<circle cx="${s[0].x}" cy="${s[0].y}" r="4.6" fill="${INK}"/>`).join('')
    return `<g transform="translate(${i * w + 6} 0)">${body}${start}</g>`
  }).join('')
  const width = n * w + 6
  return `<svg viewBox="0 2 ${width} 136" class="zeile">
    <path d="M0 10 H${width} M0 130 H${width}" stroke="#8fb6d6" stroke-width="1.6"/><path d="M0 70 H${width}" stroke="#bcd5e8" stroke-width="1.4" stroke-dasharray="7 7"/>${cells}</svg>`
}

// ── the sheets ─────────────────────────────────────────────────────────────
const CSS = `
@import url('${url('fonts/fonts.css')}');
* { box-sizing: border-box; margin: 0; }
html, body { background: #fff; color: ${INK}; font-family: 'Nunito', sans-serif; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.blatt { width: var(--w); height: var(--h); padding: 11mm 13mm 8mm; display: flex; flex-direction: column; page-break-after: always; overflow: hidden; position: relative; }
.blatt:last-child { page-break-after: auto; }
.kopf { display: flex; align-items: center; gap: 4mm; }
.kopf img { height: 15mm; } .kopf h1 { font: 600 23pt 'Fredoka'; flex: 1; }
.kopf .name { font: 600 11pt 'Fredoka'; display: flex; align-items: flex-end; gap: 2mm; width: 72mm; }
.kopf h1 { white-space: nowrap; } .kopf .name i { flex: 1; border-bottom: 1.4px solid ${INK}; height: 7mm; }
.fuss { margin-top: auto; padding-top: 2.5mm; display: flex; justify-content: space-between; font-size: 8.5pt; color: #6a4b3a; border-top: 1px solid #ecd2a0; }
.fuss b { font: 600 9.5pt 'Fredoka'; color: ${INK}; }
.tipp { font-size: 11.5pt; margin: 2mm 0 1mm; }
.oben { display: flex; gap: 8mm; margin-top: 3mm; height: 122mm; }
.links { flex: none; width: 96mm; border: 2.4px solid ${INK}; border-radius: 6mm; padding: 2mm; display: flex; }
.gross { width: 100%; height: 100%; font-family: 'Fredoka'; }
.rechts { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: space-between; }
.wort { text-align: center; } .wort > img { height: 41mm; max-width: 60mm; object-fit: contain; } .wort p { font: 600 16pt 'Fredoka'; }
.aepfel { display: flex; flex-wrap: wrap; justify-content: center; gap: 1.5mm; width: 62mm; min-height: 41mm; align-content: center; } .aepfel img { height: 12.5mm; }
.aepfel img.teller { height: 34mm; }
.hohl { height: 58mm; } .rechts small { font-size: 11pt; }
.zeilen { display: flex; flex-direction: column; gap: 5.5mm; margin-top: 3mm; } .zeile { width: 100%; display: block; }
.karten { display: grid; grid-template-columns: repeat(3, 1fr); grid-template-rows: repeat(3, 1fr); flex: 1; margin-top: 3mm; border-top: 1.4px dashed #9a8a78; border-left: 1.4px dashed #9a8a78; }
.karte { border-right: 1.4px dashed #9a8a78; border-bottom: 1.4px dashed #9a8a78; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2mm; }
.karte svg { width: 43mm; height: auto; overflow: visible; } .karte p { font: 600 17pt 'Fredoka'; } .karte p.klein { font-size: 11.5pt; color: #6a4b3a; }
.mini h1 { font-size: 17pt; } .mini img { height: 11mm; }
.ideen { display: grid; gap: 5mm; margin-top: 7mm; } .ideen h2 { font: 600 15pt 'Fredoka'; } .ideen p { font-size: 13pt; line-height: 1.45; }
.merk { margin-top: 8mm; padding: 5mm 6mm; border: 2.4px solid ${INK}; border-radius: 5mm; background: #fff6e2; font-size: 12.5pt; line-height: 1.45; }
.liste { width: 100%; border-collapse: collapse; margin-top: 3mm; } .liste td { font-size: 11pt; padding: .72mm 0; border-bottom: 1px solid #ecd2a0; }
.liste th { font: 600 13pt 'Fredoka'; text-align: left; padding: 2.5mm 0 .4mm; } .liste th.k { font-size: 9.5pt; text-align: center; width: 19mm; } .liste td.k { text-align: center; }
.liste td.k i { display: inline-block; width: 4.1mm; height: 4.1mm; border: 1.6px solid ${INK}; border-radius: 1mm; vertical-align: middle; }
.bild { flex: 1; display: flex; align-items: center; justify-content: center; min-height: 0; } .bild img { height: 100%; max-width: 100%; object-fit: contain; }
`
const SIZE = { A4: ['210mm', '297mm'], Letter: ['215.9mm', '279.4mm'] }
const page = (lang, sheets) => `<!DOCTYPE html><html lang="${lang}"><head><meta charset="utf-8"><title>Tolubi</title><style>${CSS}
:root { --w: ${SIZE[PRINT[lang].format][0]}; --h: ${SIZE[PRINT[lang].format][1]}; }
${lang === 'en' ? '.oben { height: 112mm; } .zeilen { gap: 3.4mm; } .liste td { padding: .4mm 0; } .liste th { padding-top: 1.7mm; } .hohl { height: 52mm; }' : ''}</style></head><body>${sheets.join('')}</body></html>`
const foot = t => `<div class="fuss"><span>${t.foot}</span><b>${t.site}</b></div>`
const head = (t, title, { name = true, mood = 'wave', mini = false } = {}) => `<div class="kopf${mini ? ' mini' : ''}"><img src="${picture(`custom/lumi-${mood}`)}"><h1>${title}</h1>${name ? `<div class="name">${t.name}<i></i></div>` : ''}</div>`

function glyphSheet(g, lang) {
  const t = PRINT[lang], digit = DIGITS.includes(g)
  const pic = digit
    ? `<div class="aepfel">${+g === 0 ? `<img class="teller" src="${picture('1f37d')}">` : `<img src="${picture('1f34e')}">`.repeat(+g)}</div><p>${t.count(+g)}</p>`
    : `<img src="${picture(t.words[g][1])}"><p>${t.is(g, t.words[g][0])}</p>`
  return `<section class="blatt">${head(t, digit ? t.digit(g) : t.letter(g))}
    <p class="tipp">${t.trace}</p>
    <div class="oben"><div class="links">${road(g, lang)}</div><div class="rechts"><div class="wort">${pic}</div>${hollow(g, lang)}<small>${t.paint}</small></div></div>
    <p class="tipp" style="margin-top:4mm">${t.rows}</p>
    <div class="zeilen">${['stark', 'blass', 'allein'].map(k => row(g, lang, k)).join('')}</div>${foot(t)}</section>`
}
function cardSheets(lang, art) {
  const t = PRINT[lang], names = Object.keys(t.feelings)
  // each feeling twice, on two animals that stand far apart in the cast
  const cards = [0, 1].flatMap(v => names.slice(0, 10).map((f, i) => ({ svg: art.friend((i + v * 3 + (v ? 1 : 0)) % 10, f, v), word: t.feelings[f] })))
  cards.push({ svg: art.friend(6, names[10], 0), word: t.feelings[names[10]] })
  for (const a of [0, 1, 2, 5, 8, 9]) cards.push({ svg: art.blank(a), own: true })
  const sheets = []
  for (let i = 0; i < cards.length; i += 9) sheets.push(`<section class="blatt">${head(t, t.cards, { name: false, mini: true })}<p class="tipp" style="margin:1mm 0 0">${t.cut}</p>
    <div class="karten">${cards.slice(i, i + 9).map(c => `<div class="karte">${c.svg}${c.own ? `<p class="klein">${t.own}</p>` : `<p>${c.word}</p>`}</div>`).join('')}</div>${foot(t)}</section>`)
  sheets.push(`<section class="blatt">${head(t, t.ideasTitle, { name: false, mood: 'think' })}<div class="ideen">${t.ideas.map(([a, b]) => `<div><h2>${a}</h2><p>${b}</p></div>`).join('')}</div><p class="merk">${t.ideasNote}</p>${foot(t)}</section>`)
  return sheets
}
function checkSheet(lang) {
  const t = PRINT[lang]
  return `<section class="blatt">${head(t, t.checkTitle, { mini: true })}<p class="tipp" style="line-height:1.4">${t.checkLead}</p>
    <table class="liste">${t.check.map(([area, items]) => `<tr><th>${area}</th>${t.checkCols.map(c => `<th class="k">${c}</th>`).join('')}</tr>${items.map(i => `<tr><td>${i}</td><td class="k"><i></i></td><td class="k"><i></i></td></tr>`).join('')}`).join('')}</table>
    <p style="font-size:10.5pt;line-height:1.4;margin:3mm 0 2mm">${t.checkNote}</p>${foot(t)}</section>`
}
const coloringSheets = lang => Object.entries(PRINT[lang].coloring).map(([file, title]) => `<section class="blatt">${head(PRINT[lang], title, { mini: true })}
  <div class="bild"><img src="${url(`images/coloring/${file}.png`)}"></div>${foot(PRINT[lang])}</section>`)

// ── writing them ───────────────────────────────────────────────────────────
const bundle = join(work, 'faces.mjs')
await build({ entryPoints: [join(ROOT, 'scripts/print/faces-entry.jsx')], bundle: true, format: 'esm', platform: 'node', outfile: bundle, jsx: 'automatic', loader: { '.css': 'empty' }, external: ['react', 'react-dom'], define: { 'import.meta.env': '{}' }, logLevel: 'error' })
const art = await import(pathToFileURL(bundle).href)
const args = process.argv.slice(2)
const langs = ['de', 'en'].filter(l => !args.some(a => ['de', 'en'].includes(a)) || args.includes(l))
const kinds = ['letters', 'digits', 'cards', 'coloring', 'check'].filter(k => !args.some(a => PDFS.de[a]) || args.includes(k))
mkdirSync(PICS, { recursive: true })
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {})
for (const lang of langs) {
  const format = PRINT[lang].format
  const px = format === 'A4' ? { width: 794, height: 1123 } : { width: 816, height: 1056 }
  const make = {
    letters: () => LETTERS.map(g => glyphSheet(g, lang)), digits: () => DIGITS.map(g => glyphSheet(g, lang)),
    cards: () => cardSheets(lang, art), coloring: () => coloringSheets(lang), check: () => [checkSheet(lang)],
  }
  for (const kind of kinds) {
    const sheets = make[kind](), file = join(work, `${kind}-${lang}.html`), out = join(OUT, PDFS[lang][kind])
    writeFileSync(file, page(lang, sheets))
    const scan = kind === 'coloring'
    const p = await browser.newPage({ viewport: px, deviceScaleFactor: scan ? 300 / 96 : 1.25 })
    await p.goto(pathToFileURL(file).href)
    await p.evaluate(() => document.fonts.ready)
    // nothing may run out of its sheet
    const over = await p.evaluate(() => [...document.querySelectorAll('.blatt')].flatMap((b, i) => (b.scrollHeight > b.clientHeight + 1 || b.scrollWidth > b.clientWidth + 1 ? [`${i + 1}: ${b.scrollHeight}/${b.clientHeight}`] : [])))
    if (over.length) console.log('  too full:', kind, lang, over.join(', '))
    const blaetter = await p.$$('.blatt')
    if (scan) {
      // pure black on white: 300 dpi, one bit per dot, a tenth of the size
      const files = []
      for (const [i, b] of blaetter.entries()) { const f = join(work, `${lang}-${i}.png`); await b.screenshot({ path: f }); files.push(f) }
      python(out, ...files)
    } else await p.pdf({ path: out, format, printBackground: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } })
    for (const [n, i] of { letters: [0, 1, 12], digits: [3], cards: [0, 1], coloring: [0, 1, 8], check: [0] }[kind].entries()) {
      const f = join(work, 'klein.png')
      await blaetter[i].screenshot({ path: f })
      python('--picture', join(PICS, `${kind}-${n + 1}-${lang}.webp`), f)
    }
    await p.close()
    console.log(PDFS[lang][kind], sheets.length, 'sheets,', Math.round(readFileSync(out).length / 1024), 'KB')
  }
}
// what a shared link shows: three sheets on the meadow, 1200 × 630
if (kinds.length === 5) for (const lang of langs) {
  const pic = (k, n) => pathToFileURL(join(PICS, `${k}-${n}-${lang}.webp`)).href
  const sets = { overview: [['letters', 1], ['cards', 1], ['coloring', 1]], letters: [['letters', 1], ['digits', 1], ['letters', 2]], cards: [['cards', 2], ['cards', 1]], coloring: [['coloring', 3], ['coloring', 1], ['coloring', 2]], check: [['check', 1]] }
  for (const [kind, set] of Object.entries(sets)) {
    const file = join(work, `teilen-${kind}-${lang}.html`), { h1 } = TEXT[lang][kind]
    writeFileSync(file, `<!DOCTYPE html><meta charset="utf-8"><style>@import url('${url('fonts/fonts.css')}'); * { box-sizing: border-box; margin: 0; }
      body { width: 1200px; height: 630px; overflow: hidden; background: #bfe6ff url('${url('images/welcome/wiese-quer.webp')}') center 70% / cover; position: relative; }
      h1 { position: absolute; left: 50px; top: 60px; width: 520px; font: 700 62px/1.12 'Fredoka'; color: ${INK}; background: #fffaf0; border: 5px solid ${INK}; border-radius: 26px; padding: 24px 30px; }
      p { position: absolute; left: 50px; bottom: 50px; font: 600 34px 'Fredoka'; color: ${INK}; background: #ffc93c; border: 5px solid ${INK}; border-radius: 18px; padding: 8px 22px; }
      i { position: absolute; background: #fff; border: 4px solid ${INK}; border-radius: 8px; overflow: hidden; } i img { width: 100%; display: block; }</style>
      ${set.map(([k, n], j) => `<i style="width:${set.length > 2 ? 300 : 350}px;left:${set.length === 1 ? 740 : 610 + j * (set.length > 2 ? 140 : 210)}px;top:${[70, 110, 60][j]}px;transform:rotate(${[-5, 3, 7][j]}deg)"><img src="${pic(k, n)}"></i>`).join('')}
      <h1>${h1}</h1><p>${lang === 'de' ? 'Kostenloses PDF' : 'Free PDF'} · tolubi.com</p>`)
    const p = await browser.newPage({ viewport: { width: 1200, height: 630 } })
    await p.goto(pathToFileURL(file).href)
    await p.evaluate(() => document.fonts.ready)
    await p.screenshot({ path: join(PICS, `teilen-${kind}-${lang}.jpg`), type: 'jpeg', quality: 82 })
    await p.close()
  }
}
await browser.close()
rmSync(work, { recursive: true, force: true })
