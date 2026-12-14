// What a child can reach on its own (the audit of the games, December 2026):
// a new child or another child's turn only behind the parents' gate (with
// the day's time used up, a new child played on with a fresh day); the
// locked game's dialog doesn't send the child to its parents; the album's
// stickers say their words.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import LockedGame from '../../src/components/LockedGame.jsx'
import { stickerVoice } from '../../src/screens/AlbumScreen.jsx'
import { STICKER_PAGES } from '../../src/lib/stickers.js'
import { MODULE_BY_ID } from '../../src/modules.js'

const ROOT = join(import.meta.dirname, '..', '..')
const read = p => readFileSync(join(ROOT, p), 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '')

describe('a new child, another child: the parents decide', () => {
  it('the switcher asks the gate before a switch or a new child', () => {
    const src = read('src/components/ProfileSwitcher.jsx')
    expect(src).toMatch(/<GateDialog /)
    // the two steps happen only once the gate is through
    const unlocked = src.slice(src.indexOf('const unlocked'), src.indexOf('return createPortal'))
    expect(unlocked).toMatch(/NAVIGATE', payload: 'profile', create: true/)
    expect(unlocked).toMatch(/SET_ACTIVE_PROFILE/)
    expect(src.split("NAVIGATE', payload: 'profile', create: true").length).toBe(2)
    expect(src.split('SET_ACTIVE_PROFILE').length).toBe(2)
  })
  it('"Neues Kind" on the start screen asks the gate once a child exists', () => {
    const src = read('src/screens/ProfileScreen.jsx')
    expect(src).toMatch(/<GateDialog /)
    expect(src).toMatch(/onClick=\{addChild\}/)
    expect(src).toMatch(/if \(profiles\.length > 0\) setGated\('add'\)/)
    expect(src).not.toMatch(/onClick=\{\(\) => setMode\('create'\)\}/)
  })
})

describe('a locked game, for the child', () => {
  it('says the game sleeps, offers a game of the same world, never Mama or Papa', () => {
    const alt = MODULE_BY_ID['number-intro']
    const html = renderToStaticMarkup(createElement(LockedGame, { moduleId: 'numbers', alt, onPlayAlt: () => {}, onClose: () => {}, onParents: () => {} }))
    expect(html).toMatch(/Dieses Spiel schläft noch/)
    expect(html).toMatch(new RegExp(alt.title))
    expect(html).not.toMatch(/Mama|Papa/)
  })
})

describe('the album', () => {
  it('a sticker says its word where the word is recorded', () => {
    const items = STICKER_PAGES.flatMap(p => p.items)
    const voiced = items.filter(([, name]) => stickerVoice(name))
    expect(voiced.length).toBeGreaterThanOrEqual(60)
    expect(stickerVoice('ein Einhorn').src).toBe('audio/lumi/wort/einhorn.mp3')
    expect(stickerVoice('ein Löwe').src).toMatch(/\/loewe\.mp3$/)
  })
})
