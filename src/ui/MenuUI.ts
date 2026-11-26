import { bus, EVT } from '../game/events';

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
          <button class="primary" data-act="play">Play</button>
        </div>
      </div>`;
    parent.appendChild(this.root);

    this.root.addEventListener('click', (e) => {
      const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
      if (act === 'play') bus.emit(EVT.cmdStartLevel, 1);
    });
    bus.on(EVT.sceneChanged, (name: string) => {
      this.root.hidden = name !== 'menu';
      if (name === 'menu') (this.root.querySelector('[data-act="play"]') as HTMLElement).focus();
    });
  }
}
