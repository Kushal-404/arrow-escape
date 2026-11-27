import Phaser from 'phaser';
import './styles/main.css';
import { BootScene } from './game/scenes/BootScene';
import { MenuScene } from './game/scenes/MenuScene';
import { GameScene } from './game/scenes/GameScene';
import { COLORS } from './game/theme';
import { GameUI } from './ui/GameUI';
import { MenuUI } from './ui/MenuUI';
import { SettingsUI } from './ui/SettingsUI';
import { LevelSelectUI } from './ui/LevelSelectUI';
import { registerProgress } from './game/systems/Progress';
import { AudioSystem } from './game/systems/AudioSystem';
import { bus, UI_EVT } from './game/events';

const app = document.getElementById('app')!;
app.innerHTML = `<div id="game" aria-label="Arrow Escape game board"></div><div id="ui"></div>`;

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: COLORS.background,
  scale: { mode: Phaser.Scale.RESIZE, width: '100%', height: '100%' },
  scene: [BootScene, MenuScene, GameScene],
  input: { activePointers: 1 },
  render: { antialias: true, roundPixels: false },
});

const ui = document.getElementById('ui')!;
registerProgress(); // must run before UI listeners that read saved results
const audio = new AudioSystem();
bus.on(UI_EVT.settingsChanged, () => audio.syncMusic());
new MenuUI(ui);
new GameUI(ui);
new SettingsUI(ui);
new LevelSelectUI(ui);

// Handy for debugging in the console during development.
if (import.meta.env.DEV) (window as unknown as { game: Phaser.Game }).game = game;
