import { Arrow, Board } from '../types/GameTypes';
import { applyMove, findBlocker, removableArrows } from './MovementSystem';

export interface SolveResult {
  solvable: boolean;
  /** Arrow ids in a valid removal order (complete only when solvable). */
  order: number[];
  /** Number of "rounds" of simultaneously-available moves: a dependency-depth measure. */
  waves: number;
  /** Arrows left stuck when unsolvable. */
  stuck: number[];
}

/**
 * Removing an arrow can only ever clear space, never block anything, so the set of
 * removable arrows only grows. That makes a greedy peel complete: a board is solvable
 * if and only if repeatedly removing available arrows empties it. No backtracking
 * (and therefore no search limit) is needed; cost is O(n^2 * waves).
 */
export function solve(board: Board): SolveResult {
  let current = board;
  const order: number[] = [];
  let waves = 0;

  while (current.arrows.length > 0) {
    const wave = removableArrows(current);
    if (wave.length === 0) {
      return { solvable: false, order, waves, stuck: current.arrows.map((a) => a.id) };
    }
    waves++;
    for (const a of wave) {
      current = applyMove(current, a.id).board;
      order.push(a.id);
    }
  }
  return { solvable: true, order, waves, stuck: [] };
}

export function isSolvable(board: Board): boolean {
  return solve(board).solvable;
}

/**
 * Suggest one legal move. Prefers the arrow that is the nearest blocker for the most
 * other arrows, since removing it unlocks the most progress. Never plays the move.
 */
export function findHint(board: Board): Arrow | null {
  const options = removableArrows(board);
  if (options.length === 0) return null;

  const blocks = new Map<number, number>();
  for (const a of board.arrows) {
    const b = findBlocker(board, a);
    if (b) blocks.set(b.id, (blocks.get(b.id) ?? 0) + 1);
  }
  return options.reduce((best, a) =>
    (blocks.get(a.id) ?? 0) > (blocks.get(best.id) ?? 0) ? a : best,
  );
}
