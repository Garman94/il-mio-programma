// Il mio programma — salvataggio dei dati.
// Archivio principale: IndexedDB. Copia di sicurezza: localStorage.
// All'avvio si usa la copia più recente delle due.

const DB_NAME = 'il-mio-programma';
const STORE = 'stato';
const KEY = 'principale';
export const LS_KEY = 'il-mio-programma:stato';
export const LS_RECOVERY = 'il-mio-programma:recupero';

let dbPromise = null;

function openDb() {
  if (!('indexedDB' in self)) return Promise.reject(new Error('IndexedDB non disponibile'));
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => {
        const db = req.result;
        db.onversionchange = () => db.close();
        db.onclose = () => { dbPromise = null; };
        resolve(db);
      };
      req.onerror = () => reject(req.error);
      req.onblocked = () => reject(new Error('Database bloccato'));
    }).catch((e) => { dbPromise = null; throw e; });
  }
  return dbPromise;
}

function idbGet() {
  return openDb().then((db) => new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly');
    const r = tx.objectStore(STORE).get(KEY);
    r.onsuccess = () => resolve(r.result ?? null);
    r.onerror = () => reject(r.error);
    tx.onabort = () => reject(tx.error);
  }));
}

function idbPut(value) {
  return openDb().then((db) => new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(value, KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  }));
}

// Safari a volte chiude la connessione quando l'app resta in background: si riapre e si riprova una volta.
async function withRetry(fn) {
  try {
    return await fn();
  } catch (e) {
    dbPromise = null;
    return await fn();
  }
}

function newer(a, b) {
  if (!a) return b;
  if (!b) return a;
  return String(b.updatedAt || '') > String(a.updatedAt || '') ? b : a;
}

/** Restituisce lo stato salvato più recente (grezzo, da normalizzare) oppure null. */
export async function loadState() {
  let fromIdb = null, fromLs = null;
  try { fromIdb = await withRetry(idbGet); } catch (e) { console.warn('IndexedDB:', e); }
  try {
    const t = localStorage.getItem(LS_KEY);
    if (t) fromLs = JSON.parse(t);
  } catch (e) { console.warn('localStorage:', e); }
  return newer(fromIdb, fromLs);
}

let chain = Promise.resolve();

/** Salva subito su localStorage e poi (in coda) su IndexedDB. Risolve con { ok }. */
export function saveState(state) {
  state.updatedAt = new Date().toISOString();
  const json = JSON.stringify(state);
  let lsOk = true;
  try { localStorage.setItem(LS_KEY, json); } catch (e) { lsOk = false; console.warn(e); }
  const snapshot = JSON.parse(json);
  chain = chain
    .then(() => withRetry(() => idbPut(snapshot)))
    .then(() => ({ ok: true }), (e) => { console.error('Salvataggio IndexedDB non riuscito', e); return { ok: lsOk, error: e }; });
  return chain;
}

/** Chiede al browser di non cancellare mai i dati (archivio "persistente"). */
export async function requestPersistence() {
  try {
    if (!navigator.storage || !navigator.storage.persist) return false;
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch (e) {
    return false;
  }
}

export async function isPersisted() {
  try { return navigator.storage && navigator.storage.persisted ? await navigator.storage.persisted() : false; } catch (e) { return false; }
}
