/**
 * The language of the app: 'de' or 'en', fixed for the whole run.
 *
 * It is read once, when the app starts, before anything else loads. The
 * word lists, the levels and Lumi's lines are plain modules, so each of
 * them can simply take its German or its English side when it is loaded:
 *
 *   tr('Weiter', 'Next')            // two texts that belong together
 *   const WORDS = EN ? WORDS_EN : WORDS_DE
 *
 * Changing the language saves the choice and starts the app anew
 * (switchLanguage); the child's progress is kept, it does not depend on
 * the language.
 *
 * Which language a device starts with:
 *   1. ?lang=en or ?lang=de in the address (links from our own pages),
 *   2. what was chosen before (key below),
 *   3. German where the app was already in use before English existed,
 *   4. the language of the device: German for German, else English.
 *
 * A link with ?lang= decides for that visit only once a device has its
 * language (keptLanguage): a family that opened one English page used to
 * find Tolubi in English from then on. For good it is changed in the parent
 * area, on its gate, or on the start screen (switchLanguage).
 */
export const LANG_KEY = 'lumi_lang'
export const LANGUAGES = ['de', 'en']
const OLD_SAVE = 'lumilearn_save'

export function pickLanguage({ search = '', chosen = null, usedBefore = false, device = 'de' } = {}) {
  const asked = /[?&]lang=(de|en)\b/.exec(search)?.[1]
  if (asked) return asked
  if (LANGUAGES.includes(chosen)) return chosen
  if (usedBefore) return 'de'
  return /^de\b/i.test(device) ? 'de' : 'en'
}

/** What the device remembers for its next start: a link never replaces the language it already has. */
export function keptLanguage({ search = '', chosen = null, usedBefore = false, device = 'de' } = {}) {
  const has = LANGUAGES.includes(chosen) || usedBefore
  return pickLanguage({ search: has ? '' : search, chosen, usedBefore, device })
}

function start() {
  // the unit tests run in Node: German, unless a test asks for English first
  // (tests/unit/en/setup.js)
  if (globalThis.__TOLUBI_LANG__) return globalThis.__TOLUBI_LANG__
  if (typeof window === 'undefined' || typeof document === 'undefined') return 'de'
  let chosen = null, usedBefore = false
  try { chosen = localStorage.getItem(LANG_KEY); usedBefore = !!localStorage.getItem(OLD_SAVE) } catch { /* storage blocked */ }
  const search = window.location?.search ?? ''
  const from = { search, chosen, usedBefore, device: navigator.languages?.[0] ?? navigator.language ?? 'de' }
  const lang = pickLanguage(from), kept = keptLanguage(from)
  if (kept !== chosen) { try { localStorage.setItem(LANG_KEY, kept) } catch { /* storage blocked */ } }
  document.documentElement.lang = lang
  // i18n-ok: index.html is written in German, these are its English texts
  if (lang === 'en') {
    document.title = 'Tolubi: learning app for kids up to age 8'
    document.querySelector?.('meta[name="description"]')?.setAttribute('content',
      'The learning app for kids up to age 8: 24 activities with numbers, letters, shapes, feelings, and art. No ads, no account, no subscription. Five of them are free.')
    const manifest = document.querySelector?.('link[rel="manifest"]')
    if (manifest) manifest.href = manifest.href.replace(/manifest\.webmanifest$/, 'manifest-en.webmanifest')
  }
  return lang
}

export const LANG = start()
export const EN = LANG === 'en'

/** The text of the app's language: tr('Weiter', 'Next') */
export const tr = (de, en) => (EN ? en : de)

/** The file of a page that exists in both languages: 'agb.html' → 'en/terms.html' */
const PAGES_EN = {
  'impressum.html': 'en/legal-notice.html', 'datenschutz.html': 'en/privacy.html', 'agb.html': 'en/terms.html',
  'widerruf.html': 'en/withdrawal.html', 'lizenzen.html': 'lizenzen.html',
}
export const page = file => (EN ? PAGES_EN[file] ?? file : file)

/** Chooses the language and starts the app anew in it. */
export function switchLanguage(lang) {
  if (!LANGUAGES.includes(lang) || lang === LANG) return
  try { localStorage.setItem(LANG_KEY, lang) } catch { return }
  const url = new URL(window.location.href)
  url.searchParams.delete('lang')
  // without a ?lang= from the address, which would win again
  window.history.replaceState(null, '', url.href)
  window.location.reload()
}
