export const SAVE_KEY = 'arrow-escape:save';
export const SAVE_VERSION = 1;

export interface Settings {
  sound: boolean;
  music: boolean;
  reducedMotion: boolean;
}

export interface LevelResult {
  bestMoves: number;
  plays: number;
}

export interface SaveData {
  version: number;
  currentLevel: number;
  completed: Record<number, LevelResult>;
  settings: Settings;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export const defaultSave = (): SaveData => ({
  version: SAVE_VERSION,
  currentLevel: 1,
  completed: {},
  settings: { sound: true, music: false, reducedMotion: false },
});

const isInt = (v: unknown, min = 1): v is number => typeof v === 'number' && Number.isInteger(v) && v >= min && v < 1e6;

/** Accepts anything and returns a safe SaveData. Missing, outdated or corrupt data falls back to defaults. */
export function sanitize(raw: unknown): SaveData {
  const out = defaultSave();
  if (typeof raw !== 'object' || raw === null) return out;
  const r = raw as Record<string, unknown>;
  if (r.version !== SAVE_VERSION) return out; // outdated or unknown schema: start fresh rather than guess

  if (isInt(r.currentLevel)) out.currentLevel = r.currentLevel;

  if (typeof r.completed === 'object' && r.completed !== null) {
    for (const [k, v] of Object.entries(r.completed as Record<string, unknown>)) {
      const level = Number(k);
      const res = v as Partial<LevelResult> | null;
      if (isInt(level) && res && isInt(res.bestMoves, 0)) {
        out.completed[level] = { bestMoves: res.bestMoves, plays: isInt(res.plays, 1) ? res.plays : 1 };
      }
    }
  }
  if (typeof r.settings === 'object' && r.settings !== null) {
    const s = r.settings as Record<string, unknown>;
    for (const key of ['sound', 'music', 'reducedMotion'] as const)
      if (typeof s[key] === 'boolean') out.settings[key] = s[key] as boolean;
  }
  return out;
}

export function highestUnlocked(save: SaveData): number {
  const done = Object.keys(save.completed).map(Number);
  return (done.length ? Math.max(...done) : 0) + 1;
}

export class SaveSystem {
  data: SaveData;

  constructor(private storage: StorageLike | null) {
    this.data = this.load();
  }

  private load(): SaveData {
    try {
      const text = this.storage?.getItem(SAVE_KEY);
      return text ? sanitize(JSON.parse(text)) : defaultSave();
    } catch {
      return defaultSave(); // corrupted JSON or storage blocked
    }
  }

  private persist(): void {
    try {
      this.storage?.setItem(SAVE_KEY, JSON.stringify(this.data));
    } catch {
      /* storage full or unavailable: keep playing in memory */
    }
  }

  setCurrentLevel(level: number): void {
    this.data.currentLevel = Math.max(1, Math.min(level, highestUnlocked(this.data)));
    this.persist();
  }

  recordCompletion(level: number, moves: number): void {
    const prev = this.data.completed[level];
    this.data.completed[level] = {
      bestMoves: prev ? Math.min(prev.bestMoves, moves) : moves,
      plays: (prev?.plays ?? 0) + 1,
    };
    this.data.currentLevel = level + 1;
    this.persist();
  }

  updateSettings(patch: Partial<Settings>): void {
    this.data.settings = { ...this.data.settings, ...patch };
    this.persist();
  }

  reset(): void {
    this.data = defaultSave();
    this.persist();
  }
}
