// Which language Tolubi starts in, and which one the device keeps: a link to
// an English page must not turn a German family's app English for good.
import { describe, it, expect } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { pickLanguage, keptLanguage } from '../../src/lib/lang.js'
import { AppContext, initialState } from '../../src/AppContext.jsx'
import Gate from '../../src/components/ParentGate.jsx'

describe('the language of the app', () => {
  it('a new device: the link decides, else the device, and that is kept', () => {
    for (const f of [pickLanguage, keptLanguage]) {
      expect(f({ search: '?lang=en', device: 'de-DE' })).toBe('en')
      expect(f({ search: '?lang=de', device: 'en-US' })).toBe('de')
      expect(f({ device: 'de-AT' })).toBe('de')
      expect(f({ device: 'fr-FR' })).toBe('en')
    }
  })
  it('a device in use: a link decides for this visit only', () => {
    for (const from of [{ chosen: 'de' }, { usedBefore: true }]) {
      expect(pickLanguage({ ...from, search: '?lang=en', device: 'de-DE' })).toBe('en')
      expect(keptLanguage({ ...from, search: '?lang=en', device: 'de-DE' })).toBe('de')
    }
    expect(keptLanguage({ chosen: 'en', search: '?lang=de', device: 'de-DE' })).toBe('en')
  })
  it('can be changed on the gate of the parent area, not on the gate of a game', () => {
    const gate = props => renderToStaticMarkup(createElement(AppContext.Provider, { value: { state: initialState, dispatch: () => {} } },
      createElement(Gate, { onUnlock: () => {}, onCancel: () => {}, ...props })))
    expect(gate()).toMatch(/<button[^>]*lang="en" data-language[^>]*>.*English<\/button>/)
    expect(gate({ quizOnly: true })).not.toContain('data-language')
  })
})
