#!/usr/bin/env node
/**
 * The Android app's release bundle (AAB) for Google Play, signed with the
 * upload key, and checked before anyone uploads it.
 *
 *   TOLUBI_UPLOAD_PROPERTIES=/path/outside/the/repo/tolubi-upload.properties \
 *     npm run android:bundle
 *
 * (npm run android:bundle = npm run build:android, then this script.)
 * The properties file and the key live OUTSIDE the repository (store/RELEASE.md).
 * Needs JDK 21 (java, keytool, jarsigner on PATH) and the Android SDK
 * (ANDROID_HOME, or %LOCALAPPDATA%\Android\Sdk on Windows).
 *
 * It refuses to call a bundle good unless: the bundle is signed, by the key
 * the properties name; the package is de.brozilla.tolubi (read from the
 * built manifest); and the built app holds the web part with the Android
 * build's switch in it (VITE_NATIVE=android: no Stripe shop in the app).
 */
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const ANDROID = join(ROOT, 'android')
const PACKAGE = 'de.brozilla.tolubi'
const fail = msg => { console.error(`\n✗ ${msg}`); process.exit(1) }

const props = process.env.TOLUBI_UPLOAD_PROPERTIES
if (!props || !existsSync(props)) fail('TOLUBI_UPLOAD_PROPERTIES must name the upload key\'s properties file (store/RELEASE.md).')
if (resolve(props).startsWith(ROOT)) fail('The upload key\'s properties file is inside the repository. Move it out (store/RELEASE.md).')
const kv = Object.fromEntries(readFileSync(props, 'utf8').split(/\r?\n/).filter(l => /^\s*[\w.]+\s*=/.test(l))
  .map(l => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim()] }))
const store = resolve(dirname(props), kv.storeFile ?? '')
if (!existsSync(store)) fail(`The keystore ${store} does not exist.`)

if (!process.env.ANDROID_HOME && process.env.LOCALAPPDATA) process.env.ANDROID_HOME = join(process.env.LOCALAPPDATA, 'Android', 'Sdk')

// 1. the web part inside the app is the Android build
const web = join(ANDROID, 'app', 'src', 'main', 'assets', 'public')
const js = existsSync(join(web, 'assets')) ? readdirSync(join(web, 'assets')).filter(f => f.endsWith('.js')) : []
if (!js.length) fail('android/app/src/main/assets/public has no built app: run npm run build:android first.')
const bundle = js.map(f => readFileSync(join(web, 'assets', f), 'utf8')).join('\n')
if (!/tolubi_vollversion/.test(bundle)) fail('The app inside the bundle has no Play product: was it built with --mode android?')
if (readFileSync(join(web, 'index.html'), 'utf8').includes('/LumiLearn/')) fail('The app inside the bundle is the web build (base /LumiLearn/), not the Android one.')

// 2. the signed bundle
const gradlew = join(ANDROID, process.platform === 'win32' ? 'gradlew.bat' : 'gradlew')
// a .bat needs a shell on Windows; one command string (nothing in it comes from outside)
const run = spawnSync(`"${gradlew}" --no-daemon bundleRelease`, { cwd: ANDROID, stdio: 'inherit', shell: true })
if (run.status !== 0) fail('Gradle failed.')
const aab = join(ANDROID, 'app', 'build', 'outputs', 'bundle', 'release', 'app-release.aab')
if (!existsSync(aab)) fail('No app-release.aab was written.')

// 3. signed, by the upload key
const verify = spawnSync('jarsigner', ['-verify', aab], { encoding: 'utf8' })
if (!/jar verified/.test(verify.stdout)) fail(`The bundle is not signed:\n${verify.stdout}${verify.stderr}`)
const sha = s => (s.match(/SHA256:\s*([0-9A-F:]{95})/) ?? [])[1]
const signedBy = sha(execFileSync('keytool', ['-printcert', '-jarfile', aab], { encoding: 'utf8' }))
const keyIs = sha(execFileSync('keytool', ['-list', '-v', '-keystore', store, '-alias', kv.keyAlias, '-storepass', kv.storePassword], { encoding: 'utf8' }))
if (!signedBy || signedBy !== keyIs) fail(`Signed by ${signedBy ?? 'nothing'}, the upload key is ${keyIs}.`)

// 4. the package, from the manifest the bundle was built with
const merged = join(ANDROID, 'app', 'build', 'intermediates', 'merged_manifest', 'release', 'processReleaseMainManifest', 'AndroidManifest.xml')
const manifest = existsSync(merged) ? readFileSync(merged, 'utf8') : ''
if (!manifest.includes(`package="${PACKAGE}"`)) fail(`The built manifest does not say package="${PACKAGE}".`)
const perms = [...manifest.matchAll(/uses-permission\s+android:name="([^"]+)"/g)].map(m => m[1])

const mb = (statSync(aab).size / 1024 / 1024).toFixed(1)
console.log(`\n✓ ${aab}\n  ${mb} MB, package ${PACKAGE}, signed by the upload key (SHA-256 ${signedBy})`)
console.log(`  permissions: ${perms.join(', ')}`)
console.log('  Upload it in Play Console (store/RELEASE.md).')
