/**
 * The Content-Security-Policy of the built app. GitHub Pages sets no
 * headers of its own, so it goes into index.html as a meta tag (the
 * contentSecurityPolicy plugin in vite.config.js; only in the build: the
 * dev server's live reload runs inline scripts).
 *
 * Only the app's own server ('self'), and only what the app really uses:
 *   img-src data: blob:      painted pictures, own pages and print previews
 *                            (object URLs), emoji and small images as data
 *   media-src blob:          (sounds come from the server; blob for safety)
 *   connect-src data: blob:  migrateOldGallery fetches old data: thumbnails
 *   worker-src blob:         the Mal-Atelier traces an own picture in an
 *                            inline worker (lineArt.worker.js?worker&inline
 *                            starts it from a blob: URL); 'self' for sw.js
 *   style-src 'unsafe-inline' React and Framer Motion set style attributes,
 *                            the print page adds a <style> (keepPicture.js)
 * No other host: the fonts come with the app (public/fonts). The one
 * exception is the full version's licence check (lib/fullVersion.js): the
 * License API's origin from lib/fullVersionConfig.js, in connect-src only,
 * and none when it is routed through the app's own server ('/api/…').
 * It stays allowed while the paywall is off (FULL_VERSION_CONFIG.paywall):
 * the app asks it only with the paywall on, and the smoke test turns the
 * paywall on for its device to try the licence check on the real build.
 * frame-ancestors only works as a header (not possible on GitHub Pages).
 */
import { FULL_VERSION_CONFIG } from '../src/lib/fullVersionConfig.js'

/** The origin the licence checks go to, when it is not the app's own. */
export function licenseOrigin(api = FULL_VERSION_CONFIG.licenseApi) {
  try { return /^https:\/\//.test(api) ? new URL(api).origin : null } catch { return null }
}

export const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self' blob:",
  "font-src 'self'",
  `connect-src 'self' data: blob:${licenseOrigin() ? ' ' + licenseOrigin() : ''}`,
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join('; ')

/** Vite plugin: the policy as the first thing after <meta charset>. */
export function contentSecurityPolicy() {
  return {
    name: 'content-security-policy',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler: html => html.replace(/<meta charset="UTF-8" \/>/i,
        m => `${m}\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`),
    },
  }
}
