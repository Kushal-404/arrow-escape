import { bus, UI_EVT } from '../game/events';
import { save } from '../game/store';
import { Settings } from '../game/systems/SaveSystem';

const ROWS: { key: keyof Settings; label: string; hint: string }[] = [
  { key: 'sound', label: 'Sound effects', hint: 'Clears, blocks and hints' },
  { key: 'music', label: 'Music', hint: 'Soft ambient background' },
  { key: 'reducedMotion', label: 'Reduce motion', hint: 'Fewer animations' },
];

export class SettingsUI {
  private dlg: HTMLDialogElement;

  constructor(parent: HTMLElement) {
    this.dlg = document.createElement('dialog');
    this.dlg.className = 'modal';
    this.dlg.setAttribute('aria-labelledby', 'settings-title');
    parent.appendChild(this.dlg);
    this.dlg.addEventListener('click', (e) => {
      if (e.target === this.dlg) this.dlg.close(); // click on backdrop
    });
    bus.on(UI_EVT.openSettings, () => this.open());
  }

  private render(): void {
    const s = save.data.settings;
    this.dlg.innerHTML = `
      <div class="card">
        <h2 id="settings-title">Settings</h2>
        <div class="rows">
          ${ROWS.map((r) => `
            <label class="row">
              <span><strong>${r.label}</strong><small>${r.hint}</small></span>
              <input type="checkbox" role="switch" data-key="${r.key}" ${s[r.key] ? 'checked' : ''} />
            </label>`).join('')}
        </div>
        <div class="card-actions">
          <button data-act="reset" class="danger">Reset progress</button>
          <button data-act="close" class="primary">Done</button>
        </div>
      </div>`;
    this.dlg.querySelectorAll<HTMLInputElement>('input[data-key]').forEach((el) =>
      el.addEventListener('change', () => {
        save.updateSettings({ [el.dataset.key as keyof Settings]: el.checked });
        bus.emit(UI_EVT.settingsChanged);
      }),
    );
    this.dlg.querySelector('[data-act="close"]')!.addEventListener('click', () => this.dlg.close());
    const reset = this.dlg.querySelector<HTMLButtonElement>('[data-act="reset"]')!;
    reset.addEventListener('click', () => {
      if (reset.dataset.armed !== '1') {
        reset.dataset.armed = '1';
        reset.textContent = 'Tap again to confirm';
        return;
      }
      save.reset();
      bus.emit(UI_EVT.settingsChanged);
      this.dlg.close();
    });
  }

  open(): void {
    this.render();
    if (!this.dlg.open) this.dlg.showModal();
  }
}
