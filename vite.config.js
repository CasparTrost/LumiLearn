import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { existsSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import emojiArt from './build/babel-plugin-emoji-art.js'
import { contentSecurityPolicy } from './build/csp.js'

// Every picture in public/sprites and public/images, for the service worker
// to save in the background (offline play, see public/sw.js). Recordings and
// music stay out: speech works without them, and they are the heavy part.
function mediaManifest() {
  const list = dir => readdirSync(dir).flatMap(f => {
    const p = join(dir, f)
    return statSync(p).isDirectory() ? list(p) : /\.(webp|png|gif|jpg|svg)$/.test(f) ? [p] : []
  })
  let outDir = 'dist'
  return {
    name: 'media-manifest',
    apply: 'build',
    configResolved(c) { outDir = resolve(c.root, c.build.outDir) },
    closeBundle() {
      const files = ['public/sprites', 'public/images'].flatMap(d => list(d)).map(p => relative('public', p).split('\\').join('/'))
      writeFileSync(join(outDir, 'media-manifest.json'), JSON.stringify(files))
    },
  }
}

// Pages of tolubi.com that are not part of the app: sheets to print, pages for
// parents, what search engines ask for. Nothing in the Android app leads
// there, and the sheets alone are 7 MB: they stay out of its bundle. The legal
// pages stay in (LegalView shows them).
const SITE_ONLY = [
  'druck', 'druckvorlagen', 'printables', 'en/printables', 'eltern.css', 'robots.txt', 'sitemap.xml',
  'ausmalbilder.html', 'buchstaben-nachspuren.html', 'druckvorlagen.html', 'gefuehlskarten.html', 'lern-app-fuer-kinder.html', 'vorschule-checkliste.html',
  'en/index.html', 'en/coloring-pages.html', 'en/feelings-cards.html', 'en/learning-app-for-kids.html', 'en/letter-tracing-worksheets.html', 'en/preschool-checklist.html', 'en/printables.html',
]
function appOnly() {
  let outDir = 'dist-android'
  return {
    name: 'app-only',
    apply: 'build',
    configResolved(c) { outDir = resolve(c.root, c.build.outDir) },
    closeBundle() {
      // (the proofs for search engines have names of their own: google….html, <key>.txt)
      const proofs = readdirSync(outDir).filter(f => /^google[0-9a-f]+\.html$|^[0-9a-f]{32}\.txt$/.test(f))
      for (const f of [...SITE_ONLY, ...proofs]) if (existsSync(join(outDir, f))) rmSync(join(outDir, f), { recursive: true })
    },
  }
}

// `vite build --mode android` (npm run build:android) is the Android app's
// web part, wrapped by Capacitor (capacitor.config.json, android/): served
// from the app's root, into dist-android/, with .env.android saying which
// build it is (src/lib/platform.js). Everything else is the same app.
export default defineConfig(({ mode }) => ({
  base: mode === 'android' ? '/' : '/LumiLearn/',
  // emojiArt: emoji in the UI become pictures (see the plugin);
  // contentSecurityPolicy: only the app's own server (build/csp.js)
  plugins: [react({ babel: { plugins: [emojiArt] } }), mediaManifest(), contentSecurityPolicy({ native: mode === 'android' }), ...(mode === 'android' ? [appOnly()] : [])],
  // the list of program files the service worker saves for offline play
  build: { manifest: 'asset-manifest.json', ...(mode === 'android' ? { outDir: 'dist-android' } : {}) },
  server: {
    port: 3000,
    open: true,
  },
}))
