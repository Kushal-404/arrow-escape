import { describe, expect, it } from 'vitest';
import { generateCampaignLevel, generateLevel } from './LevelGenerator';
import { TIER_ORDER, TIER_PARAMS, tierForLevel } from './Difficulty';
import { solve } from './PuzzleSolver';
import { validateBoard } from './MovementSystem';
import { GameSession } from './GameSession';

describe('LevelGenerator', () => {
  it('is deterministic: the same seed gives the same board', () => {
    const a = generateLevel(1234, TIER_PARAMS.normal);
    const b = generateLevel(1234, TIER_PARAMS.normal);
    expect(a.board).toEqual(b.board);
    expect(a.solution).toEqual(b.solution);
  });

  it('different seeds give different boards', () => {
    const a = generateLevel(1, TIER_PARAMS.easy);
    const b = generateLevel(2, TIER_PARAMS.easy);
    expect(a.board).not.toEqual(b.board);
  });

  it.each(TIER_ORDER)('%s: 40 seeds are valid, solvable and meet size targets', (tier) => {
    const p = TIER_PARAMS[tier];
    for (let seed = 1; seed <= 40; seed++) {
      const lvl = generateLevel(seed, p);
      expect(validateBoard(lvl.board)).toBeNull();
      expect(lvl.board.arrows).toHaveLength(p.arrowCount);
      expect(solve(lvl.board).solvable).toBe(true);
      expect(lvl.waves).toBeGreaterThanOrEqual(2);
    }
  });

  it('the stored solution actually completes the level via the game rules', () => {
    const lvl = generateLevel(77, TIER_PARAMS.advanced);
    const session = new GameSession(lvl.board);
    for (const id of lvl.solution) expect(session.tryMove(id).status).toBe('cleared');
    expect(session.complete).toBe(true);
  });

  it('campaign levels are reproducible and scale in difficulty', () => {
    expect(generateCampaignLevel(5).board).toEqual(generateCampaignLevel(5).board);
    expect(tierForLevel(1)).toBe('beginner');
    expect(tierForLevel(9)).toBe('easy');
    expect(tierForLevel(500)).toBe('master');
  });

  it('generates a master board quickly', () => {
    const t = performance.now();
    generateLevel(99, TIER_PARAMS.master);
    expect(performance.now() - t).toBeLessThan(500);
  });
});
