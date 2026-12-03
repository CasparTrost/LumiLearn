/**
 * Saving a file and printing, in the Android app.
 *
 * A WebView has neither: an <a download> does nothing, and window.print()
 * does nothing either. The Android app carries a small bridge of its own
 * for both (android/app/src/main/java/de/brozilla/tolubi/TolubiFilesPlugin.java):
 *
 *   save   Android's own "save as" screen (the Storage Access Framework):
 *          the parents pick the folder, nothing needs a storage permission,
 *          and nothing leaves the device.
 *   print  Android's print service with the page as it is laid out for
 *          print (the @media print rules of keepPicture.js still decide
 *          what is on the paper).
 *
 * On the web these are null and the callers keep their browser way.
 */
import { isNativeApp } from './platform.js'

// In a box ({ files }): a Capacitor plugin answers every property, "then"
// included, so a promise resolved with it bare would call files.then().
let boxPromise = null
async function plugin() {
  if (!isNativeApp()) return { files: null }
  if (!boxPromise) {
    boxPromise = import('@capacitor/core')
      .then(({ registerPlugin }) => ({ files: registerPlugin('TolubiFiles') }))
      .catch(() => ({ files: null }))
  }
  return boxPromise
}

function base64Of(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result).replace(/^data:[^,]*,/, ''))
    r.onerror = () => reject(r.error)
    r.readAsDataURL(blob)
  })
}

/**
 * Saves a blob through Android's "save as" screen.
 * → 'saved' | 'cancelled', or null where there is no bridge (the web).
 */
export async function saveNative(blob, name, mime = blob?.type || 'application/octet-stream') {
  const { files: p } = await plugin()
  if (!p) return null
  const data = await base64Of(blob)
  const r = await p.save({ data, name, mime })
  return r?.saved ? 'saved' : 'cancelled'
}

/**
 * Prints the page through Android's print service; resolves when the
 * print screen is closed. → true, or null where there is no bridge.
 */
export async function printNative(jobName = 'Tolubi') {
  const { files: p } = await plugin()
  if (!p) return null
  await p.print({ name: jobName })
  return true
}
