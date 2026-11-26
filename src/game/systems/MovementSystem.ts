import { Arrow, Board, DIRECTION_VECTORS, MoveResult } from '../types/GameTypes';

export function cloneBoard(board: Board): Board {
  return { ...board, arrows: board.arrows.map((a) => ({ ...a })) };
}

export function arrowAt(board: Board, x: number, y: number): Arrow | undefined {
  return board.arrows.find((a) => a.x === x && a.y === y);
}

export function inBounds(board: Board, x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < board.width && y < board.height;
}

/** Cells an arrow would cross on its way to the board edge (excluding its own cell). */
export function pathCells(board: Board, arrow: Arrow): { x: number; y: number }[] {
  const { dx, dy } = DIRECTION_VECTORS[arrow.dir];
  const cells: { x: number; y: number }[] = [];
  let x = arrow.x + dx;
  let y = arrow.y + dy;
  while (inBounds(board, x, y)) {
    cells.push({ x, y });
    x += dx;
    y += dy;
  }
  return cells;
}

/** The nearest arrow in the way, or undefined when the path is clear. */
export function findBlocker(board: Board, arrow: Arrow): Arrow | undefined {
  for (const c of pathCells(board, arrow)) {
    const hit = arrowAt(board, c.x, c.y);
    if (hit) return hit;
  }
  return undefined;
}

export function isRemovable(board: Board, arrow: Arrow): boolean {
  return findBlocker(board, arrow) === undefined;
}

export function removableArrows(board: Board): Arrow[] {
  return board.arrows.filter((a) => isRemovable(board, a));
}

/** Pure: returns the result without mutating the board. */
export function evaluateMove(board: Board, arrowId: number): MoveResult {
  const arrow = board.arrows.find((a) => a.id === arrowId);
  if (!arrow) return { status: 'invalid' };
  const blocker = findBlocker(board, arrow);
  return blocker ? { status: 'blocked', arrow, blocker } : { status: 'cleared', arrow };
}

/** Applies a move. Blocked/invalid moves leave the board untouched. */
export function applyMove(board: Board, arrowId: number): { board: Board; result: MoveResult } {
  const result = evaluateMove(board, arrowId);
  if (result.status !== 'cleared') return { board, result };
  return {
    board: { ...board, arrows: board.arrows.filter((a) => a.id !== arrowId) },
    result,
  };
}

export function isComplete(board: Board): boolean {
  return board.arrows.length === 0;
}

/** Structural validity: in bounds, one arrow per cell, unique ids. */
export function validateBoard(board: Board): string | null {
  const cells = new Set<string>();
  const ids = new Set<number>();
  for (const a of board.arrows) {
    if (!inBounds(board, a.x, a.y)) return `arrow ${a.id} out of bounds`;
    const key = `${a.x},${a.y}`;
    if (cells.has(key)) return `overlapping arrows at ${key}`;
    if (ids.has(a.id)) return `duplicate id ${a.id}`;
    cells.add(key);
    ids.add(a.id);
  }
  return null;
}
