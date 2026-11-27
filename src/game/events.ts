import Phaser from 'phaser';

/** Decoupled message bus between Phaser scenes, HTML UI, audio and persistence. */
export const bus = new Phaser.Events.EventEmitter();

export interface LevelInfo {
  level: number;
  tierLabel: string;
  seed: number;
  total: number;
}
export interface StateInfo {
  moves: number;
  remaining: number;
  total: number;
  canUndo: boolean;
}
export interface CompleteInfo {
  level: number;
  moves: number;
  blocked: number;
}

export const EVT = {
  levelLoaded: 'level:loaded',
  state: 'game:state',
  cleared: 'game:cleared',
  blocked: 'game:blocked',
  hint: 'game:hint',
  complete: 'game:complete',
  undo: 'game:undo',
  restart: 'game:restart',
  // commands (UI -> scene)
  cmdUndo: 'cmd:undo',
  cmdRestart: 'cmd:restart',
  cmdHint: 'cmd:hint',
  cmdNext: 'cmd:next',
  cmdStartLevel: 'cmd:start-level',
  cmdMenu: 'cmd:menu',
  // scene lifecycle
  sceneChanged: 'scene:changed',
  announce: 'a11y:announce',
} as const;

export const UI_EVT = {
  openSettings: 'ui:open-settings',
  settingsChanged: 'ui:settings-changed',
  openLevels: 'ui:open-levels',
} as const;
