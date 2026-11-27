import { bus, EVT, UI_EVT } from '../game/events';
import { save } from '../game/store';
import { highestUnlocked } from '../game/systems/SaveSystem';
import { TIER_LABELS, tierForLevel } from '../game/systems/Difficulty';

export class LevelSelectUI {
  private dlg: HTMLDialogElement;

  constructor(parent: HTMLElement) {
    this.dlg = document.createElement('dialog');
    this.dlg.className = 'modal';
    this.dlg.setAttribute('aria-labelledby', 'levels-title');
    parent.appendChild(this.dlg);
    this.dlg.addEventListener('click', (e) => {
      if (e.target === this.dlg) this.dlg.close();
    });
    bus.on(UI_EVT.openLevels, () => this.open());
  }

  open(): void {
    const unlocked = highestUnlocked(save.data);
    const count = Math.max(16, Math.ceil((unlocked + 4) / 4) * 4);
    let cells = '';
    for (let n = 1; n <= count; n++) {
      const done = save.data.completed[n];
      const locked = n > unlocked;
      const label = `Level ${n}, ${TIER_LABELS[tierForLevel(n)]}${done ? `, completed in ${done.bestMoves} moves` : locked ? ', locked' : ''}`;
      cells += `<button class="lvl${done ? ' done' : ''}" data-level="${n}" ${locked ? 'disabled' : ''} aria-label="${label}">
        <span>${n}</span>${done ? '<i aria-hidden="true">✓</i>' : locked ? '<i aria-hidden="true">🔒</i>' : ''}</button>`;
    }
    this.dlg.innerHTML = `
      <div class="card wide">
        <h2 id="levels-title">Levels</h2>
        <div class="level-grid">${cells}</div>
        <div class="card-actions"><button data-act="close">Close</button></div>
      </div>`;
    this.dlg.querySelector('[data-act="close"]')!.addEventListener('click', () => this.dlg.close());
    this.dlg.querySelectorAll<HTMLButtonElement>('[data-level]').forEach((b) =>
      b.addEventListener('click', () => {
        this.dlg.close();
        bus.emit(EVT.cmdStartLevel, Number(b.dataset.level));
      }),
    );
    this.dlg.showModal();
  }
}
