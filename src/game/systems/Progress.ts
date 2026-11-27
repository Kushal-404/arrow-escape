import { bus, CompleteInfo, EVT, LevelInfo } from '../events';
import { save } from '../store';

/** Persists progression as the game emits events. Register before UI listeners that read the save. */
export function registerProgress(): void {
  bus.on(EVT.levelLoaded, (i: LevelInfo) => save.setCurrentLevel(i.level));
  bus.on(EVT.complete, (c: CompleteInfo) => save.recordCompletion(c.level, c.moves));
}
