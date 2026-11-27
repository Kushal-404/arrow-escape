import { bus, EVT, UI_EVT } from '../game/events';
import { save } from '../game/store';

/** Title screen shown while MenuScene is active. */
export class MenuUI {
  private root: HTMLElement;

  constructor(parent: HTMLElement) {
    this.root = document.createElement('main');
    this.root.className = 'menu';
    this.root.innerHTML = `
      <div class="menu-inner">
        <h1 class="logo"><span>ARROW</span><span class="accent">ESCAPE</span></h1>
        <p class="tagline">Clear the way. Slide every arrow off the board.</p>
        <div class="menu-actions">
          <button class="primary" data-act="play"></button>
          <button data-act="levels">Levels</button>
          <button data-act="settings">Settings</button>
        </div>
        <p class="hint">Tap an arrow to send it off the board. Keyboard: arrows + Enter, H hint, U undo, R restart.</p>
      </div>`;
    parent.appendChild(this.root);

    this.root.addEventListener('click', (e) => {
      const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
      if (act === 'play') bus.emit(EVT.cmdStartLevel, save.data.currentLevel);
      else if (act === 'levels') bus.emit(UI_EVT.openLevels);
      else if (act === 'settings') bus.emit(UI_EVT.openSettings);
    });
    bus.on(EVT.sceneChanged, (name: string) => {
      this.root.hidden = name !== 'menu';
      if (name === 'menu') {
        this.refresh();
        (this.root.querySelector('[data-act="play"]') as HTMLElement).focus();
      }
    });
    bus.on(UI_EVT.settingsChanged, () => this.refresh());
  }

  private refresh(): void {
    const n = save.data.currentLevel;
    (this.root.querySelector('[data-act="play"]') as HTMLElement).textContent = n > 1 ? `Continue · Level ${n}` : 'Play';
  }
}
