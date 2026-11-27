import { save } from '../game/store';
import { bus, CompleteInfo, EVT, LevelInfo, StateInfo, UI_EVT } from '../game/events';

/** HTML heads-up display, completion overlay and screen-reader announcements for the game scene. */
export class GameUI {
  private root: HTMLElement;
  private level!: HTMLElement;
  private stats!: HTMLElement;
  private undoBtn!: HTMLButtonElement;
  private overlay!: HTMLElement;
  private overlayStats!: HTMLElement;
  private overlayTitle!: HTMLElement;
  private live!: HTMLElement;
  private current = 1;

  constructor(parent: HTMLElement) {
    this.root = document.createElement('div');
    this.root.className = 'hud';
    this.root.hidden = true;
    this.root.innerHTML = `
      <header class="hud-top">
        <button data-act="menu" aria-label="Back to menu">←</button>
        <div class="hud-title">
          <div class="hud-level"></div>
          <div class="hud-stats" aria-hidden="true"></div>
        </div>
        <button data-act="settings" aria-label="Settings and pause (Esc)">⚙</button>
      </header>
      <footer class="hud-bottom">
        <button data-act="undo" aria-label="Undo last move (U)">↶ <span>Undo</span></button>
        <button data-act="hint" aria-label="Show a hint (H)">💡 <span>Hint</span></button>
        <button data-act="restart" aria-label="Restart level (R)">⟲ <span>Restart</span></button>
      </footer>
      <div class="overlay" hidden role="dialog" aria-modal="true" aria-labelledby="done-title">
        <div class="card">
          <div class="done-mark" aria-hidden="true">✓</div>
          <h2 id="done-title">Level complete</h2>
          <p class="done-stats"></p>
          <div class="card-actions">
            <button data-act="next" class="primary">Next level</button>
            <button data-act="replay">Replay</button>
          </div>
        </div>
      </div>
      <div class="sr-only" aria-live="polite" role="status"></div>`;
    parent.appendChild(this.root);

    this.level = this.q('.hud-level');
    this.stats = this.q('.hud-stats');
    this.undoBtn = this.q('[data-act="undo"]') as HTMLButtonElement;
    this.overlay = this.q('.overlay');
    this.overlayStats = this.q('.done-stats');
    this.overlayTitle = this.q('#done-title');
    this.live = this.q('[role="status"]');

    this.root.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
      if (!btn) return;
      (btn as HTMLButtonElement).blur(); // keep keyboard shortcuts owned by the game canvas
      this.handle(btn.dataset.act!);
    });

    bus.on(EVT.sceneChanged, (name: string) => {
      this.root.hidden = name !== 'game';
      if (name !== 'game') this.overlay.hidden = true;
    });
    bus.on(EVT.levelLoaded, (i: LevelInfo) => {
      this.current = i.level;
      this.level.textContent = `Level ${i.level} · ${i.tierLabel}`;
      this.overlay.hidden = true;
    });
    bus.on(EVT.state, (s: StateInfo) => {
      this.stats.textContent = `${s.total - s.remaining}/${s.total} cleared · ${s.moves} moves`;
      this.undoBtn.disabled = !s.canUndo;
    });
    bus.on(EVT.restart, () => (this.overlay.hidden = true));
    bus.on(EVT.complete, (c: CompleteInfo) => {
      this.overlayTitle.textContent = `Level ${c.level} complete`;
      const best = save.data.completed[c.level]?.bestMoves;
      this.overlayStats.textContent = `${c.moves} moves · ${c.blocked} blocked attempt${c.blocked === 1 ? '' : 's'}` + (best !== undefined ? ` · best ${best}` : '');
      this.overlay.hidden = false;
      (this.q('[data-act="next"]') as HTMLButtonElement).focus();
    });
    bus.on(EVT.announce, (msg: string) => {
      this.live.textContent = '';
      requestAnimationFrame(() => (this.live.textContent = msg));
    });
  }

  private handle(act: string): void {
    const map: Record<string, string> = {
      undo: EVT.cmdUndo, hint: EVT.cmdHint, restart: EVT.cmdRestart, menu: EVT.cmdMenu, next: EVT.cmdNext, settings: UI_EVT.openSettings,
    };
    if (act === 'replay') {
      this.overlay.hidden = true;
      bus.emit(EVT.cmdRestart);
    } else if (map[act]) bus.emit(map[act]);
  }

  private q(sel: string): HTMLElement {
    return this.root.querySelector(sel) as HTMLElement;
  }

  get currentLevel(): number {
    return this.current;
  }
}
