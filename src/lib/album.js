// ── The Mal-Atelier's album, in IndexedDB ──────────────────────────────────
// Two stores, each with an index on the child (profile id):
//   pictures  the wall: painted pictures, full size, at most ALBUM_MAX a child
//   pages     own pages: a picture from the device, traced into lines, as a
//             PNG of black lines (some 50–200 KB), at most OWN_MAX a child
// Nothing of it goes to localStorage, nothing leaves the device. Deleting a
// child (or resetting it) deletes its pictures and pages too
// (albumDeleteProfile); "Alle Daten auf diesem Gerät löschen" deletes the
// whole database (deleteAlbumDb).
export const DB_NAME = 'lumilearn-album'
export const STORE = 'pictures', PAGES = 'pages'
export const ALBUM_MAX = 30
export const OWN_MAX = 12

const idbOf = idb => idb ?? globalThis.indexedDB

export function openDb(idb) {
  return new Promise((resolve, reject) => {
    const req = idbOf(idb).open(DB_NAME, 2)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' }).createIndex('profile', 'profile')
      if (!db.objectStoreNames.contains(PAGES)) db.createObjectStore(PAGES, { keyPath: 'id' }).createIndex('profile', 'profile')
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

export async function albumTx(mode, fn, store = STORE, idb) {
  const db = await openDb(idb)
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, mode)
    const out = fn(tx.objectStore(store))
    tx.oncomplete = () => { db.close(); resolve(out?.result ?? out) }
    tx.onerror = () => { db.close(); reject(tx.error) }
  })
}

export const albumList   = profile => albumTx('readonly', s => s.index('profile').getAll(profile))
  .then(list => list.sort((a, b) => b.id - a.id))
export const albumPut    = entry => albumTx('readwrite', s => s.put(entry))
export const albumDelete = ids => albumTx('readwrite', s => ids.forEach(id => s.delete(id)))
export const pagesList   = profile => albumTx('readonly', s => s.index('profile').getAll(profile), PAGES)
  .then(list => list.sort((a, b) => a.id - b.id))
export const pagesPut    = entry => albumTx('readwrite', s => s.put(entry), PAGES)
export const pagesDelete = ids => albumTx('readwrite', s => ids.forEach(id => s.delete(id)), PAGES)
export const ownId = id => `own-${id}`

/**
 * Deletes everything one child has in the album: the pictures on its wall
 * and its own pages (from photos or pictures of the device). Resolves to
 * the number of entries deleted (0 where there is no IndexedDB).
 */
export async function albumDeleteProfile(profile, idb) {
  if (!profile || !idbOf(idb)) return 0
  const db = await openDb(idb)
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE, PAGES], 'readwrite')
    let count = 0
    for (const name of [STORE, PAGES]) {
      const store = tx.objectStore(name)
      const req = store.index('profile').getAllKeys(profile)
      req.onsuccess = () => { for (const key of req.result) { store.delete(key); count++ } }
    }
    tx.oncomplete = () => { db.close(); resolve(count) }
    tx.onerror = () => { db.close(); reject(tx.error) }
    tx.onabort = () => { db.close(); reject(tx.error ?? new Error('aborted')) }
  })
}

/**
 * Deletes the whole album database (every child). Resolves true when it is
 * gone; false where there is no IndexedDB or it could not be deleted in
 * time (a connection still open elsewhere holds it: it goes as soon as
 * that one closes).
 */
export function deleteAlbumDb(idb, waitMs = 4000) {
  const db = idbOf(idb)
  if (!db) return Promise.resolve(false)
  return new Promise(resolve => {
    const timer = setTimeout(() => resolve(false), waitMs)
    const done = ok => { clearTimeout(timer); resolve(ok) }
    try {
      const req = db.deleteDatabase(DB_NAME)
      req.onsuccess = () => done(true)
      req.onerror = () => done(false)
    } catch { done(false) }
  })
}
