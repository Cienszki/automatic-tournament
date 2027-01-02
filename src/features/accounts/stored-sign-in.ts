// Whether this browser keeps someone's sign-in, asked without loading Firebase (WP-11). Most visitors
// are guests: for them the page needs neither Firebase's code nor its requests. Firebase Auth keeps a
// signed-in person in IndexedDB, or in localStorage where IndexedDB is closed to it, under a key that
// starts with the same words in both.

const KEY = 'firebase:authUser:';
const DATABASE = 'firebaseLocalStorageDb';
const STORE = 'firebaseLocalStorage';
/** A browser that does not answer (a broken profile) is asked no longer than this. */
const PATIENCE_MS = 1500;

/** Opening a database that does not exist would make it: that upgrade is undone, and means "nobody". */
function inDatabase(): Promise<boolean> {
  return new Promise((resolve, reject) => {
    const open = window.indexedDB.open(DATABASE);
    let absent = false;
    open.onupgradeneeded = () => { absent = true; open.transaction?.abort(); };
    open.onerror = () => { if (absent) resolve(false); else reject(open.error); };
    open.onsuccess = () => {
      const db = open.result;
      const done = (answer: boolean) => { db.close(); resolve(answer); };
      if (!db.objectStoreNames.contains(STORE)) { done(false); return; }
      const keys = db.transaction(STORE).objectStore(STORE).getAllKeys();
      keys.onsuccess = () => done(keys.result.some((k) => String(k).startsWith(KEY)));
      keys.onerror = () => { db.close(); reject(keys.error); };
    };
  });
}

/** True when someone is signed in here, and when the browser does not let us look: then Firebase decides. */
export async function hasStoredSignIn(): Promise<boolean> {
  try {
    if (Object.keys(window.localStorage).some((k) => k.startsWith(KEY))) return true;
    const late = new Promise<boolean>((resolve) => setTimeout(() => resolve(true), PATIENCE_MS));
    return await Promise.race([inDatabase(), late]);
  } catch {
    return true;
  }
}
