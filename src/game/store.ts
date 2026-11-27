import { SaveSystem } from './systems/SaveSystem';

function safeStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null; // blocked (private mode / disabled cookies)
  }
}

/** App-wide persistent state backed by localStorage. */
export const save = new SaveSystem(safeStorage());
