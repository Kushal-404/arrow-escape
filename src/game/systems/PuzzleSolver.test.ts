import { describe, expect, it } from 'vitest';
import { findHint, isSolvable, solve } from './PuzzleSolver';
import { isRemovable } from './MovementSystem';
import { Board } from '../types/GameTypes';

const chain: Board = {
  width: 4,
  height: 1,
  arrows: [
    { id: 1, x: 0, y: 0, dir: 'right' },
    { id: 2, x: 1, y: 0, dir: 'right' },
    { id: 3, x: 2, y: 0, dir: 'right' },
  ],
};

// Two arrows pointing at each other can never leave.
const deadlock: Board = {
  width: 3,
  height: 1,
  arrows: [
    { id: 1, x: 0, y: 0, dir: 'right' },
    { id: 2, x: 2, y: 0, dir: 'left' }, // blocked by 1
  ],
};

describe('PuzzleSolver', () => {
  it('solves a dependency chain in the right order', () => {
    const r = solve(chain);
    expect(r.solvable).toBe(true);
    expect(r.order).toEqual([3, 2, 1]);
    expect(r.waves).toBe(3);
  });

  it('detects a deadlock and reports stuck arrows', () => {
    const r = solve(deadlock);
    expect(r.solvable).toBe(false);
    expect(r.stuck.sort()).toEqual([1, 2]);
    expect(isSolvable(deadlock)).toBe(false);
  });

  it('an empty board is trivially solved', () => {
    expect(solve({ width: 2, height: 2, arrows: [] }).solvable).toBe(true);
  });

  it('hints are always legal moves', () => {
    const hint = findHint(chain);
    expect(hint).not.toBeNull();
    expect(isRemovable(chain, hint!)).toBe(true);
  });

  it('no hint exists when deadlocked', () => {
    expect(findHint(deadlock)).toBeNull();
  });

  it('hint prefers the arrow that unblocks the most others', () => {
    const b: Board = {
      width: 3,
      height: 3,
      arrows: [
        { id: 1, x: 0, y: 0, dir: 'down' }, // blocked by 3
        { id: 2, x: 2, y: 0, dir: 'left' },
        { id: 3, x: 0, y: 2, dir: 'down' }, // clear
        { id: 4, x: 1, y: 1, dir: 'up' }, // clear
      ],
    };
    const hint = findHint(b)!;
    expect(hint.id).toBe(3); // the only arrow that unblocks another (id 1)
  });
});
