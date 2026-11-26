import { describe, expect, it } from 'vitest';
import { applyMove, evaluateMove, findBlocker, isComplete, pathCells, validateBoard } from './MovementSystem';
import { Board, Direction } from '../types/GameTypes';

const board = (arrows: [number, number, number, Direction][], w = 4, h = 4): Board => ({
  width: w,
  height: h,
  arrows: arrows.map(([id, x, y, dir]) => ({ id, x, y, dir })),
});

describe('MovementSystem', () => {
  it.each<[Direction, number]>([
    ['up', 1],
    ['down', 2],
    ['left', 1],
    ['right', 2],
  ])('a lone arrow pointing %s exits the board', (dir) => {
    const b = board([[1, 1, 1, dir]]);
    const { board: next, result } = applyMove(b, 1);
    expect(result.status).toBe('cleared');
    expect(isComplete(next)).toBe(true);
  });

  it.each<[Direction, [number, number]]>([
    ['up', [1, 0]],
    ['down', [1, 3]],
    ['left', [0, 1]],
    ['right', [3, 1]],
  ])('%s: nearest blocker is reported', (dir, [bx, by]) => {
    const b = board([
      [1, 1, 1, dir],
      [2, bx, by, 'up'],
    ]);
    expect(findBlocker(b, b.arrows[0])?.id).toBe(2);
    const { board: next, result } = applyMove(b, 1);
    expect(result.status).toBe('blocked');
    expect(next).toBe(b); // untouched, same reference
  });

  it('reports the nearest of several blockers', () => {
    const b = board([
      [1, 0, 0, 'right'],
      [2, 3, 0, 'up'],
      [3, 1, 0, 'up'],
    ]);
    expect(findBlocker(b, b.arrows[0])?.id).toBe(3);
  });

  it('removing a blocker frees the path', () => {
    const b = board([
      [1, 0, 0, 'right'],
      [2, 2, 0, 'up'],
    ]);
    expect(evaluateMove(b, 1).status).toBe('blocked');
    const { board: after } = applyMove(b, 2);
    expect(evaluateMove(after, 1).status).toBe('cleared');
  });

  it('arrows on the edge pointing outward have an empty path', () => {
    const b = board([[1, 0, 0, 'up']]);
    expect(pathCells(b, b.arrows[0])).toEqual([]);
  });

  it('sideways neighbours do not block', () => {
    const b = board([
      [1, 1, 1, 'up'],
      [2, 0, 1, 'up'],
      [3, 2, 1, 'up'],
    ]);
    expect(evaluateMove(b, 1).status).toBe('cleared');
  });

  it('unknown ids are invalid and change nothing', () => {
    const b = board([[1, 0, 0, 'up']]);
    const { board: next, result } = applyMove(b, 99);
    expect(result.status).toBe('invalid');
    expect(next).toBe(b);
  });

  it('applyMove does not mutate the input board', () => {
    const b = board([[1, 0, 0, 'up']]);
    applyMove(b, 1);
    expect(b.arrows).toHaveLength(1);
  });

  it('validateBoard detects overlaps and out-of-bounds arrows', () => {
    expect(validateBoard(board([[1, 0, 0, 'up'], [2, 1, 1, 'up']]))).toBeNull();
    expect(validateBoard(board([[1, 0, 0, 'up'], [2, 0, 0, 'down']]))).toMatch(/overlapping/);
    expect(validateBoard(board([[1, 9, 0, 'up']]))).toMatch(/out of bounds/);
  });
});
