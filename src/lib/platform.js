/**
 * Which Tolubi this is: the web app (tolubi.com, the PWA) or the Android app
 * from Google Play (npm run build:android, wrapped by Capacitor).
 *
 * Decided when the app is BUILT, not at run time: `vite build --mode android`
 * reads .env.android (VITE_NATIVE=android), and Vite writes the value into
 * the bundle. So the web build carries no trace of the Android app's store
 * (lib/playBilling.js loads the Play plugin only behind this switch), and
 * the Android build never shows the web shop (Stripe), which Google Play's
 * payments policy does not allow inside an app from Play.
 *
 * What differs in the Android app:
 *   - the full version is bought through Google Play Billing (lib/playBilling.js),
 *     never through the Stripe Payment Link;
 *   - the licence server is asked at its full address (there is no
 *     same-origin proxy inside the app; lib/fullVersion.js activeConfig);
 *   - no service worker (main.jsx): every file is inside the app already;
 *   - saving a picture or a backup and printing go through the app's own
 *     bridge (lib/nativeFiles.js): a WebView has no downloads and no print.
 */
export const NATIVE_PLATFORM = import.meta.env.VITE_NATIVE === 'android' ? 'android' : ''

let forced = null
/** Whether this is the Android app. */
export const isNativeApp = () => (forced !== null ? forced : NATIVE_PLATFORM === 'android')
/** Unit tests only: true/false pretends, null gives it back to the build. */
export function setNativeForTests(on) { forced = on == null ? null : !!on }
