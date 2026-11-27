import { describe, expect, it } from 'vitest';
import { highestUnlocked, SAVE_KEY, SaveSystem, sanitize, StorageLike } from './SaveSystem';

const memory = (initial?: string): StorageLike & { map: Map<string, string> } => {
  const map = new Map<string, string>();
  if (initial !== undefined) map.set(SAVE_KEY, initial);
  return { map, getItem: (k) => map.get(k) ?? null, setItem: (k, v) => void map.set(k, v) };
};

describe('SaveSystem', () => {
  it('starts with defaults when nothing is stored', () => {
    const s = new SaveSystem(memory());
    expect(s.data.currentLevel).toBe(1);
    expect(highestUnlocked(s.data)).toBe(1);
  });

  it('persists progress and settings across instances', () => {
    const store = memory();
    const a = new SaveSystem(store);
    a.recordCompletion(1, 9);
    a.recordCompletion(1, 7);
    a.updateSettings({ sound: false });
    const b = new SaveSystem(store);
    expect(b.data.completed[1]).toEqual({ bestMoves: 7, plays: 2 });
    expect(b.data.currentLevel).toBe(2);
    expect(b.data.settings.sound).toBe(false);
    expect(highestUnlocked(b.data)).toBe(2);
  });

  it.each(['{not json', 'null', '42', '"str"', '[]', '{"version":999}'])('survives corrupt data: %s', (bad) => {
    const s = new SaveSystem(memory(bad));
    expect(s.data.currentLevel).toBe(1);
    expect(s.data.completed).toEqual({});
  });

  it('drops invalid fields but keeps valid ones', () => {
    const d = sanitize({
      version: 1,
      currentLevel: -5,
      completed: { '1': { bestMoves: 5, plays: 1 }, x: { bestMoves: 1 }, '2': { bestMoves: 'many' } },
      settings: { sound: 'yes', music: true },
    });
    expect(d.currentLevel).toBe(1);
    expect(Object.keys(d.completed)).toEqual(['1']);
    expect(d.settings).toEqual({ sound: true, music: true, reducedMotion: false });
  });

  it('cannot jump past the highest unlocked level', () => {
    const s = new SaveSystem(memory());
    s.setCurrentLevel(50);
    expect(s.data.currentLevel).toBe(1);
  });

  it('works when storage throws or is missing', () => {
    const broken: StorageLike = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('full'); } };
    const s = new SaveSystem(broken);
    expect(() => s.recordCompletion(1, 3)).not.toThrow();
    expect(() => new SaveSystem(null).updateSettings({ music: true })).not.toThrow();
  });
});
