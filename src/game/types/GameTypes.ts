export type Direction = 'up' | 'down' | 'left' | 'right';

export const DIRECTIONS: readonly Direction[] = ['up', 'down', 'left', 'right'];

export const DIRECTION_VECTORS: Record<Direction, { dx: number; dy: number }> = {
  up: { dx: 0, dy: -1 },
  down: { dx: 0, dy: 1 },
  left: { dx: -1, dy: 0 },
  right: { dx: 1, dy: 0 },
};

export interface Arrow {
  id: number;
  x: number;
  y: number;
  dir: Direction;
}

export interface Board {
  width: number;
  height: number;
  arrows: Arrow[];
}

export type MoveResult =
  | { status: 'cleared'; arrow: Arrow }
  | { status: 'blocked'; arrow: Arrow; blocker: Arrow }
  | { status: 'invalid' };

export type Tier = 'beginner' | 'easy' | 'normal' | 'advanced' | 'expert' | 'master';

export interface GenerationParams {
  width: number;
  height: number;
  arrowCount: number;
  /** Minimum number of solver "waves" (dependency depth) required. */
  minWaves: number;
}

export interface GeneratedLevel {
  seed: number;
  params: GenerationParams;
  board: Board;
  /** A verified full solution: arrow ids in removal order. */
  solution: number[];
  waves: number;
  attempts: number;
}
