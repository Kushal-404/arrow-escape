import { describe, expect, it } from 'vitest';
import { GameSession } from './GameSession';
import { Board } from '../types/GameTypes';

const make = (): Board => ({
  width: 3,
  height: 1,
  arrows: [
    { id: 1, x: 0, y: 0, dir: 'right' },
    { id: 2, x: 2, y: 0, dir: 'right' },
  ],
});

describe('GameSession', () => {
  it('blocked moves do not consume undo states', () => {
    const s = new GameSession(make());
    expect(s.tryMove(1).status).toBe('blocked');
    expect(s.canUndo).toBe(false);
    expect(s.moves).toBe(0);
    expect(s.blockedAttempts).toBe(1);
  });

  it('plays, undoes and completes', () => {
    const s = new GameSession(make());
    expect(s.tryMove(2).status).toBe('cleared');
    expect(s.undo()).toBe(true);
    expect(s.board.arrows).toHaveLength(2);
    s.tryMove(2);
    s.tryMove(1);
    expect(s.complete).toBe(true);
    expect(s.moves).toBe(2);
  });

  it('undo on a fresh level is a no-op', () => {
    expect(new GameSession(make()).undo()).toBe(false);
  });

  it('restart restores the initial layout', () => {
    const s = new GameSession(make());
    s.tryMove(2);
    s.tryMove(1);
    s.restart();
    expect(s.board.arrows).toHaveLength(2);
    expect(s.moves).toBe(0);
    expect(s.canUndo).toBe(false);
  });

  it('does not alias the board it was given', () => {
    const b = make();
    const s = new GameSession(b);
    s.tryMove(2);
    expect(b.arrows).toHaveLength(2);
  });
});
