import { GenerationParams, Tier } from '../types/GameTypes';

export const TIER_ORDER: readonly Tier[] = ['beginner', 'easy', 'normal', 'advanced', 'expert', 'master'];

export const TIER_PARAMS: Record<Tier, GenerationParams> = {
  beginner: { width: 4, height: 4, arrowCount: 6, minWaves: 2 },
  easy: { width: 5, height: 5, arrowCount: 11, minWaves: 3 },
  normal: { width: 6, height: 6, arrowCount: 18, minWaves: 4 },
  advanced: { width: 7, height: 7, arrowCount: 26, minWaves: 5 },
  expert: { width: 8, height: 8, arrowCount: 36, minWaves: 6 },
  master: { width: 9, height: 9, arrowCount: 48, minWaves: 7 },
};

export const TIER_LABELS: Record<Tier, string> = {
  beginner: 'Beginner',
  easy: 'Easy',
  normal: 'Normal',
  advanced: 'Advanced',
  expert: 'Expert',
  master: 'Master',
};

/** Levels per tier before moving up. Master continues indefinitely. */
export const LEVELS_PER_TIER = 8;

export function tierForLevel(level: number): Tier {
  const index = Math.min(TIER_ORDER.length - 1, Math.floor((Math.max(1, level) - 1) / LEVELS_PER_TIER));
  return TIER_ORDER[index];
}

/** Deterministic seed for campaign level N, so a level is always the same puzzle. */
export function seedForLevel(level: number): number {
  return (Math.imul(level, 2654435761) ^ 0x9e3779b9) >>> 0;
}
