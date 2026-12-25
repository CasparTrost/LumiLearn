// A dressed figure is drawn whole: its pictures are loaded first
// (lib/figurePictures.js, components/FigureLayers.jsx).
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

let asked, broken
class FakeImage {
  set src(url) { this.url = url; asked.push(url); setTimeout(() => (broken.has(url) ? this.onerror?.() : this.onload?.()), 1) }
  get src() { return this.url }
}
const load = async () => { vi.resetModules(); return import('../../src/lib/figurePictures.js') }

describe('the pictures of a figure', () => {
  beforeEach(() => { asked = []; broken = new Set(); vi.stubGlobal('Image', FakeImage) })
  afterEach(() => vi.unstubAllGlobals())

  it('the pictures of a stack, the mask of a painted skirt too', async () => {
    const { pictureUrls } = await load()
    const urls = pictureUrls([{ kind: 'pose', src: 'a.webp', mask: 'm.webp' }, { id: 'x', src: 'b.webp' }])
    expect(urls.map(u => u.split('/').pop())).toEqual(['a.webp', 'm.webp', 'b.webp'])
  })
  it('counts as loaded only once all are here, and asks for each once', async () => {
    const { isLoaded, loadPictures } = await load()
    expect(isLoaded(['/a', '/b'])).toBe(false)
    const both = Promise.all([loadPictures(['/a', '/b']), loadPictures(['/a'])])
    expect(isLoaded(['/a'])).toBe(false)
    expect(await both).toEqual([true, true])
    expect(isLoaded(['/a', '/b'])).toBe(true)
    expect(asked).toEqual(['/a', '/b'])
  })
  it('one that cannot be reached is said, and asked for again the next time', async () => {
    const { isLoaded, loadPictures } = await load()
    broken.add('/b')
    expect(await loadPictures(['/a', '/b'])).toBe(false)
    expect(isLoaded(['/a', '/b'])).toBe(false)
    broken.clear()
    expect(await loadPictures(['/a', '/b'])).toBe(true)
  })
  it('a figure ahead of time: every picture of every pose has an address', async () => {
    for (const id of ['chick', 'dino']) {
      const { preloadFigure } = await load()
      asked = []
      preloadFigure(id, { head: 'muetze' }, ['idle', 'happy'])
      expect(asked.length, id).toBeGreaterThanOrEqual(3)
      for (const u of asked) expect(u, id).toMatch(/\.webp$/)
      expect(asked.some(u => u.includes('undefined'))).toBe(false)
    }
  })
  it('without a browser there is nothing to wait for', async () => {
    vi.unstubAllGlobals()
    const { isLoaded, loadPictures } = await load()
    expect(isLoaded(['/a'])).toBe(true)
    expect(await loadPictures(['/a'])).toBe(true)
  })
})
