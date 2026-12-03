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
 * No other host: the fonts come with the app (public/fonts), and the full
 * version's licence check (lib/fullVersion.js) goes to the app's own
 * server too ('/api/licenses', lib/fullVersionConfig.js; the server passes
 * it on to the licence server). So the policy names no host at all. The
 * shop is not in it either: the Stripe checkout opens as a page of its own
 * (a link, window.open), the app loads no Stripe script and sends Stripe
 * no request. Should licenseApi ever be an https:// address again, its
 * origin, and only that, is added to connect-src (licenseOrigin below).
 * frame-ancestors only works as a header (not possible on GitHub Pages).
 *
 * The Android app (npm run build:android, lib/platform.js) is served from
 * inside the app (https://localhost, Capacitor), where there is no proxy:
 * its licence checks go to the licence server's full address
 * (nativeLicenseApi), and that one origin is added to connect-src. Its
 * requests travel through Capacitor's native HTTP, but the policy names
 * the origin all the same, so it says what the app talks to.
 */
import { FULL_VERSION_CONFIG } from '../src/lib/fullVersionConfig.js'

/** The origin the licence checks go to, when it is not the app's own. */
export function licenseOrigin(api = FULL_VERSION_CONFIG.licenseApi) {
  try { return /^https:\/\//.test(api) ? new URL(api).origin : null } catch { return null }
}

/** The policy; `native`: the Android app's (its licence server's origin added). */
export function cspFor({ native = false } = {}) {
  const extra = [licenseOrigin(), native ? licenseOrigin(FULL_VERSION_CONFIG.nativeLicenseApi) : null]
    .filter((o, i, all) => o && all.indexOf(o) === i)
  return [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self' blob:",
  "font-src 'self'",
  `connect-src 'self' data: blob:${extra.map(o => ' ' + o).join('')}`,
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
  ].join('; ')
}

export const CSP = cspFor()

/** Vite plugin: the policy as the first thing after <meta charset>. */
export function contentSecurityPolicy({ native = false } = {}) {
  const policy = cspFor({ native })
  return {
    name: 'content-security-policy',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler: html => html.replace(/<meta charset="UTF-8" \/>/i,
        m => `${m}\n    <meta http-equiv="Content-Security-Policy" content="${policy}" />`),
    },
  }
}
