const DB_NAME = 'NoctabooksOfflineDB';
const DB_VERSION = 1;
const STORE_KV = 'kv_store';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_KV)) {
        db.createObjectStore(STORE_KV);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveOfflineState<T>(key: string, value: T): Promise<void> {
  try {
    localStorage.setItem(`noctabooks_${key}`, JSON.stringify(value));
  } catch {
    // LocalStorage quota exceeded; rely on IndexedDB
  }
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_KV, 'readwrite');
      tx.objectStore(STORE_KV).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Fallback already written to localStorage
  }
}

export async function loadOfflineState<T>(key: string, fallback: T): Promise<T> {
  try {
    const db = await openDB();
    const idbVal = await new Promise<T | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_KV, 'readonly');
      const req = tx.objectStore(STORE_KV).get(key);
      req.onsuccess = () => resolve(req.result as T | undefined);
      req.onerror = () => reject(req.error);
    });
    if (idbVal !== undefined) {
      return idbVal;
    }
  } catch {
    // Fallback to localStorage
  }

  try {
    const raw = localStorage.getItem(`noctabooks_${key}`);
    if (raw) {
      return JSON.parse(raw) as T;
    }
  } catch {
    // Ignore parse error
  }
  return fallback;
}

export function getSuspendedRecordLocal(email: string): { reason: string; law: string } | null {
  try {
    const raw = localStorage.getItem('noctabooks_suspended_emails');
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, { reason: string; law: string }>;
    return map[email.trim().toLowerCase()] ?? null;
  } catch {
    return null;
  }
}

export function markSuspendedLocal(email: string, reason: string, law: string): void {
  try {
    const raw = localStorage.getItem('noctabooks_suspended_emails');
    const map = raw ? (JSON.parse(raw) as Record<string, { reason: string; law: string }>) : {};
    map[email.trim().toLowerCase()] = { reason, law };
    localStorage.setItem('noctabooks_suspended_emails', JSON.stringify(map));
  } catch {
    // Ignore storage error
  }
}
