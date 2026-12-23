/**
 * Finds German texts in src/ that have no English side.
 *
 *   node scripts/i18n-scan.mjs            how many per file
 *   node scripts/i18n-scan.mjs src/x.jsx  the texts of these files, with their lines
 *
 * A text counts as done when it stands in tr('deutsch', 'english'), or in
 * the German branch of an `EN ? … : …`, or goes through one of the name
 * helpers of lib/en/names.js. The comment i18n-ok (with the reason) skips
 * its line and the statement or entry below it: German words that are ids
 * and never shown, or a table whose names are translated further down.
 * tests/unit/en/untranslated.test.js runs the same check over all of src/.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse } from '@babel/parser'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const HELPERS = new Set(['tr', 'named', 'enName', 'withArticle', 'colorName', 'feelingName', 'things', 'colorWord', 'feelingWord', 'word'])
const GERMAN = /[äöüÄÖÜß„]|\b(der|die|das|den|dem|ein|eine|einen|einem|einer|und|oder|nicht|ist|sind|mit|von|für|auf|im|zum|zur|noch|nur|kein|keine|wird|werden|alle|alles|dein|deine|dir|dich|du|ihr|euch|wie|wer|was|wo|bitte|schon|jetzt|heute|mal|weiter|fertig|los|neu|neue|neuer|neues|zurück|Runde|Spiel|Spiele|Kind|Kinder|Eltern|Stern|Sterne|Stufe|Bild|Farbe|Uhr|Minuten|Punkte|Tippe|Tipp|Zeit|Tag|Tage|Woche|Monat|Schließen|Abbrechen|Speichern|Musik|Stimme|hier|dann|auch|aber|wenn|damit|beim|vom|aus|nach|bis|Karte|Karten|Paar|Paare|Zahl|Zahlen|Buchstabe|Buchstaben|Wort|Wörter|Pinsel|Hilfe|Pause|Ton|Hinweis|Antwort|Aufgabe|Aufgaben|Name|Alter|Haus|Hut|Brille|Kleid|Schuhe|Hose|Kleiner|Kleine|Kleines|Bunter|Bunte|Buntes|Roter|Rote|Rotes|Blauer|Blaue|Blaues|Gelber|Gelbe|Gelbes|Weiter|gleich|links|rechts|oben|unten)\b/
// a capitalised word that is not German text: key names, fonts, CSS, HTTP
const NEUTRAL = /^(Arrow\w+|Enter|Escape|Tab|Home|End|Backspace|Delete|Shift|Control|Fredoka|Nunito|Accept|Tolubi|Tolubi[A-Z][a-z]+|Content-\w+|AbortError|NotAllowedError|InvalidStateError|QuotaExceededError|TOLUBI\S*|WebKit\w*|English|Deutsch|Error\b.*|Stripe|Safari|Chrome|Android|HTML\w*|Cache-\w+)$/
const SHOWN = new Set(['aria-label', 'title', 'alt', 'placeholder', 'label', 'text', 'hint', 'aria-description', 'caption', 'say'])

export function untranslated(file, code = readFileSync(file, 'utf8')) {
  const ast = parse(code, { sourceType: 'module', plugins: ['jsx'] })
  const okLines = new Set()
  for (const c of ast.comments) if (/i18n-ok/.test(c.value)) for (let l = c.loc.start.line; l <= c.loc.end.line + 1; l++) okLines.add(l)
  const out = []
  const hit = (node, text) => {
    const t = text.replace(/\s+/g, ' ').trim()
    if (!/[A-Za-zÄÖÜäöü]{2}/.test(t)) return
    if (!okLines.has(node.loc.start.line)) out.push({ line: node.loc.start.line, text: t })
  }
  const visit = (node, ctx) => {
    if (!node || typeof node.type !== 'string') return
    if (node.type === 'ImportDeclaration') return
    if (node.leadingComments?.some(c => /i18n-ok/.test(c.value))) return
    if (node.type === 'CallExpression' && node.callee.type === 'Identifier' && HELPERS.has(node.callee.name)) return
    // EN ? english : german, and !EN ? …
    if ((node.type === 'ConditionalExpression' || node.type === 'IfStatement') && node.test.type === 'Identifier' && node.test.name === 'EN') return
    if (node.type === 'VariableDeclarator' && /_DE$|^GERMAN/.test(node.id?.name ?? '')) return
    if (node.type === 'JSXText') { hit(node, node.value); return }
    if (node.type === 'JSXAttribute') {
      const name = node.name.name
      if (node.value?.type === 'StringLiteral') { if (SHOWN.has(name)) hit(node.value, node.value.value); return }
      visit(node.value, { ...ctx, shown: SHOWN.has(name) })
      return
    }
    // an id is compared with, not shown
    if (node.type === 'BinaryExpression' && /^[!=]==?$/.test(node.operator)) {
      for (const side of [node.left, node.right]) if (side.type !== 'StringLiteral') visit(side, ctx)
      return
    }
    if (node.type === 'StringLiteral') {
      const v = node.value
      const german = GERMAN.test(v) && !/^[a-z0-9]+([/-][a-z0-9-]+)+$/.test(v)
      const label = /^[A-ZÄÖÜ][a-zäöüß]{2}/.test(v) && !NEUTRAL.test(v)
      if (german || label) hit(node, v)
      return
    }
    if (node.type === 'TemplateLiteral') {
      const t = node.quasis.map(q => q.value.cooked).join(' … ')
      if (GERMAN.test(t)) hit(node, t)
      node.expressions.forEach(e => visit(e, ctx))
      return
    }
    for (const k of Object.keys(node)) {
      if (k === 'loc' || k === 'key' && node.type === 'ObjectProperty') continue
      const v = node[k]
      if (Array.isArray(v)) v.forEach(x => visit(x, ctx))
      else if (v && typeof v === 'object') visit(v, ctx)
    }
  }
  visit(ast.program, {})
  return out
}

export function sources(dir = join(ROOT, 'src')) {
  return readdirSync(dir).flatMap(f => {
    const p = join(dir, f)
    if (statSync(p).isDirectory()) return /[\\/]lib[\\/]en$/.test(p) ? [] : sources(p)
    return /\.jsx?$/.test(f) && !/lumiLines\.js$|i18n\.js$/.test(f) ? [p] : []
  })
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const args = process.argv.slice(2)
  let all = 0
  for (const f of args.length ? args : sources()) {
    const found = untranslated(f)
    all += found.length
    if (args.length) found.forEach(h => console.log(`${f}:${h.line}  ${h.text}`))
    else if (found.length) console.log(String(found.length).padStart(4), f.slice(ROOT.length).replaceAll('\\', '/'))
  }
  console.log(all, 'untranslated')
}
