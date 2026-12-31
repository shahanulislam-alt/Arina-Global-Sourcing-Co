/**
 * Unfinished work, kept in this browser so leaving a page or refreshing never loses it.
 * Finished records are saved by their own modules. Drafts belong to the signed-in user and
 * are not synced: the key does not start with arina_.
 */
interface Draft<T> { value: T; base?: string }
const PREFIX = 'gf_draft:';
let owner = '';
export const setDraftOwner = (email?: string) => { owner = (email ?? '').trim().toLowerCase(); };
const fullKey = (key: string) => `${PREFIX}${owner}:${key}`;

export function readDraft<T>(key: string): Draft<T> | null {
  try {
    const raw = localStorage.getItem(fullKey(key));
    return raw ? JSON.parse(raw) as Draft<T> : null;
  } catch { return null; }
}
export function writeDraft<T>(key: string, value: T, base?: string): boolean {
  try {
    localStorage.setItem(fullKey(key), JSON.stringify({ value, base }));
    return true;
  } catch {
    clearDraft(key); // Storage is full. An out-of-date draft would be worse than none.
    return false;
  }
}
export function clearDraft(key: string) {
  try { localStorage.removeItem(fullKey(key)); } catch { /* storage unavailable */ }
}

// CAD drafts hold garment pictures, which are too large for localStorage.
const db = () => new Promise<IDBDatabase>((resolve, reject) => {
  const open = indexedDB.open('gf_drafts', 1);
  open.onupgradeneeded = () => open.result.createObjectStore('drafts');
  open.onsuccess = () => resolve(open.result);
  open.onerror = () => reject(open.error);
});
async function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
  try {
    const d = await db();
    try {
      return await new Promise<T>((resolve, reject) => {
        const request = action(d.transaction('drafts', mode).objectStore('drafts'));
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    } finally { d.close(); }
  } catch { return undefined; }
}
export const readLargeDraft = <T,>(key: string) => run<Draft<T>>('readonly', (s) => s.get(fullKey(key)));
export const writeLargeDraft = <T,>(key: string, value: T, base?: string) => run('readwrite', (s) => s.put({ value, base }, fullKey(key)));
export const clearLargeDraft = (key: string) => run('readwrite', (s) => s.delete(fullKey(key)));
