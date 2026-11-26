import { Arrow, Board, DIRECTIONS, GeneratedLevel, GenerationParams } from '../types/GameTypes';
import { findBlocker, pathCells, validateBoard } from './MovementSystem';
import { Rng } from './Rng';
import { solve } from './PuzzleSolver';
import { seedForLevel, tierForLevel, TIER_PARAMS } from './Difficulty';

const MAX_ATTEMPTS = 60;
/** Chance that a new arrow is dropped into the exit path of an existing one. */
const BLOCK_BIAS = 0.75;

/**
 * Reverse construction: arrows are placed one at a time, and each new arrow must have a
 * clear exit relative to the arrows already on the board. Playing the placement order
 * backwards is therefore a valid solution. To make boards interesting, new arrows are
 * preferentially placed inside the exit paths of earlier ones, creating blocking chains.
 */
function buildOnce(rng: Rng, p: GenerationParams): Board | null {
  const board: Board = { width: p.width, height: p.height, arrows: [] };
  const occupied = new Set<string>();

  for (let id = 0; id < p.arrowCount; id++) {
    const empty: { x: number; y: number }[] = [];
    for (let y = 0; y < p.height; y++)
      for (let x = 0; x < p.width; x++) if (!occupied.has(`${x},${y}`)) empty.push({ x, y });
    if (empty.length === 0) return null;

    const inPaths = new Set<string>();
    for (const a of board.arrows) for (const c of pathCells(board, a)) inPaths.add(`${c.x},${c.y}`);
    const blocking = empty.filter((c) => inPaths.has(`${c.x},${c.y}`));

    const pool = blocking.length > 0 && rng.next() < BLOCK_BIAS ? blocking : empty;
    let placed: Arrow | null = null;

    for (const cell of rng.shuffle(pool)) {
      for (const dir of rng.shuffle(DIRECTIONS)) {
        const candidate: Arrow = { id, x: cell.x, y: cell.y, dir };
        if (findBlocker(board, candidate) === undefined) {
          placed = candidate;
          break;
        }
      }
      if (placed) break;
    }
    if (!placed) return null;
    board.arrows.push(placed);
    occupied.add(`${placed.x},${placed.y}`);
  }
  return board;
}

export function generateLevel(seed: number, params: GenerationParams): GeneratedLevel {
  const rng = new Rng(seed);
  const maxArrows = params.width * params.height;
  const target: GenerationParams = { ...params, arrowCount: Math.min(params.arrowCount, maxArrows) };

  let best: GeneratedLevel | null = null;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const board = buildOnce(rng, target);
    if (!board || validateBoard(board)) continue;

    // The solver is the authoritative check, not the construction order.
    const result = solve(board);
    if (!result.solvable) continue;

    const level: GeneratedLevel = {
      seed,
      params: target,
      board,
      solution: result.order,
      waves: result.waves,
      attempts: attempt,
    };
    if (!best || level.waves > best.waves) best = level;
    if (level.waves >= target.minWaves) return level;
  }

  if (best) return { ...best, attempts: MAX_ATTEMPTS };
  return fallbackLevel(seed, target);
}

/** Guaranteed-valid last resort: a single row of arrows all pointing right-to-left chains. */
function fallbackLevel(seed: number, p: GenerationParams): GeneratedLevel {
  const arrows: Arrow[] = [];
  for (let x = 0; x < Math.min(p.width, 3); x++) arrows.push({ id: x, x, y: 0, dir: 'right' });
  const board: Board = { width: p.width, height: p.height, arrows };
  const result = solve(board);
  return { seed, params: p, board, solution: result.order, waves: result.waves, attempts: MAX_ATTEMPTS };
}

export function generateCampaignLevel(level: number): GeneratedLevel {
  return generateLevel(seedForLevel(level), TIER_PARAMS[tierForLevel(level)]);
}
