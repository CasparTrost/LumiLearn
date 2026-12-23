/**
 * Every single English word Tolubi says, collected from the word lists of
 * the games. lib/en/lines.js makes the lines from it, and
 * scripts/voice/lines-en.mjs the list to be recorded.
 */
import { MAMPF, ANGELN, SPUREN } from './letters.js'
import { SYLLABLE_WORDS } from './syllables.js'
import { GROUPS, SCENES, VERSES } from './rhymes.js'
import { SPELLING, SPELLING_KEYS } from './spelling.js'
import { BANK_EN, EXTRA_EN } from './listening.js'
import { ALL_NAMES, ALL_COLORS, ALL_FEELINGS } from './names.js'

const KEEP = new Set(['UFO', 'TV', 'T-Rex', 'T-shirt', 'Santa Claus', 'Easter bunny', 'Ferris wheel'])
const KEPT = Object.fromEntries([...KEEP].map(w => [w.toLowerCase(), w]))
const low = w => KEPT[w.toLowerCase()] ?? w.toLowerCase()

const WORDS = [...new Set([
  ...Object.values(MAMPF).flat().map(w => w[0]),
  ...ANGELN.map(w => w[1]),
  ...Object.values(SPUREN).map(w => w[0]),
  ...SYLLABLE_WORDS.map(w => w.name),
  ...GROUPS.flatMap(g => g.words.map(w => w[0])),
  ...Object.keys(SPELLING), ...Object.values(SPELLING_KEYS).map(w => w[0]),
  ...BANK_EN.map(w => w[0]), ...EXTRA_EN.map(w => w[0]),
  ...ALL_NAMES,
].map(low))].sort()

export const WORD_LISTS = {
  WORDS,
  COLORS: ALL_COLORS,
  FEELINGS: ALL_FEELINGS,
  RHYME_SCENES: SCENES.map(([a, b, text]) => [a, b, text]),
  RHYME_VERSES: VERSES.map(([base, text, answer]) => [base, text, answer]),
  // things that start with a sound one can hold: "Mmm. Mouse!"
  HELD_PAIRS: [...new Set([...MAMPF.F, ...MAMPF.M, ...MAMPF.S].map(w => w[0].toLowerCase()).concat(ANGELN.filter(w => 'FMS'.includes(w[0])).map(w => w[1].toLowerCase())))]
    .filter(w => !/^(sn|st|sp|str|fl|fr)/.test(w)),
}
