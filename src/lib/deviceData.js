// "Alle Daten auf diesem Gerät löschen" (parent area): everything LumiLearn
// keeps in this browser about the family — the children with their
// progress, the settings and the PIN, the error log, the Mal-Atelier's
// pictures and own pages (IndexedDB) and the little remembered things
// (music on/off, the gate's wait). Every key LumiLearn writes starts with
// "lumi" (lumilearn_save, lumi_music_enabled …); keys of anything else on
// the same site are left alone. The offline copy of the app (Cache Storage)
// stays: it holds only the program, pictures and sounds, nothing of the
// family, and without it the app would need the internet to start again.
import { deleteAlbumDb } from './album.js'

export const OWN_KEY = /^lumi/

/** The keys of `storage` that are LumiLearn's. */
export function ownKeys(storage) {
  const keys = []
  try { for (let i = 0; i < storage.length; i++) { const k = storage.key(i); if (k && OWN_KEY.test(k)) keys.push(k) } } catch { /* blocked */ }
  return keys
}

/**
 * Deletes it all. Resolves to { keys: the localStorage keys removed,
 * albumGone: whether the picture database is gone }. The page should load
 * anew afterwards (the app in memory still holds the old state).
 */
export async function wipeDevice({ local = globalThis.localStorage, session = globalThis.sessionStorage, idb } = {}) {
  const albumGone = await deleteAlbumDb(idb)
  const keys = local ? ownKeys(local) : []
  for (const k of keys) { try { local.removeItem(k) } catch { /* blocked */ } }
  if (session) for (const k of ownKeys(session)) { try { session.removeItem(k) } catch { /* blocked */ } }
  return { keys, albumGone }
}
