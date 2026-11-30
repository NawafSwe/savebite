import type { StateStorage } from 'zustand/middleware';

export const STORE_KEY = 'savebite:v1';
/** Bump when the persisted data shape changes, and add a migrate step in store.ts. */
export const STORE_VERSION = 1;

export const storageStatus = { ok: true };
const memory = new Map<string, string>();

/** localStorage with an in-memory fallback (private mode, quota exceeded, sandboxed iframes). */
export const safeStorage: StateStorage = {
  getItem: (k) => {
    try {
      return window.localStorage.getItem(k);
    } catch {
      storageStatus.ok = false;
      return memory.get(k) ?? null;
    }
  },
  setItem: (k, v) => {
    try {
      window.localStorage.setItem(k, v);
    } catch {
      storageStatus.ok = false;
      memory.set(k, v);
    }
  },
  removeItem: (k) => {
    try {
      window.localStorage.removeItem(k);
    } catch {
      memory.delete(k);
    }
  },
};
