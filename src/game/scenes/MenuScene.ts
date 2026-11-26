import Phaser from 'phaser';
import { bus, EVT } from '../events';

/**
 * The menu itself is HTML (see ui/MenuUI). This scene just idles behind it and starts levels
 * on request, so Phaser stays responsible only for the game canvas.
 */
export class MenuScene extends Phaser.Scene {
  constructor() {
    super('MenuScene');
  }

  create(): void {
    bus.emit(EVT.sceneChanged, 'menu');
    const onStart = (level: number) => this.scene.start('GameScene', { level });
    bus.on(EVT.cmdStartLevel, onStart);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => bus.off(EVT.cmdStartLevel, onStart));
  }
}
