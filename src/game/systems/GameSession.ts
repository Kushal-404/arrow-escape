import { Board, MoveResult } from '../types/GameTypes';
import { applyMove, cloneBoard, isComplete } from './MovementSystem';

/**
 * Holds the live state of one level: current board, undo history, move count.
 * Only successful moves create undo states; blocked/invalid moves change nothing.
 */
export class GameSession {
  private readonly initial: Board;
  private current: Board;
  private history: Board[] = [];
  private blockedCount = 0;

  constructor(board: Board) {
    this.initial = cloneBoard(board);
    this.current = cloneBoard(board);
  }

  get board(): Board {
    return this.current;
  }
  get moves(): number {
    return this.history.length;
  }
  get blockedAttempts(): number {
    return this.blockedCount;
  }
  get canUndo(): boolean {
    return this.history.length > 0;
  }
  get complete(): boolean {
    return isComplete(this.current);
  }

  tryMove(arrowId: number): MoveResult {
    const { board, result } = applyMove(this.current, arrowId);
    if (result.status === 'cleared') {
      this.history.push(this.current); // boards are treated as immutable snapshots
      this.current = board;
    } else if (result.status === 'blocked') {
      this.blockedCount++;
    }
    return result;
  }

  undo(): boolean {
    const prev = this.history.pop();
    if (!prev) return false;
    this.current = prev;
    return true;
  }

  restart(): void {
    this.current = cloneBoard(this.initial);
    this.history = [];
    this.blockedCount = 0;
  }
}
