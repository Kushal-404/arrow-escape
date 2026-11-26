import Phaser from 'phaser';
import { COLORS, FONT } from '../theme';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  create(): void {
    const { width, height } = this.scale;
    this.add
      .text(width / 2, height / 2, 'Loading…', { fontFamily: FONT, fontSize: '20px', color: '#8A93AD' })
      .setOrigin(0.5);

    this.generateArrowTexture();
    // Procedural textures are instant; a one-frame hop keeps the loading state honest if assets are added later.
    this.time.delayedCall(60, () => this.scene.start('MenuScene'));
  }

  /** A single upward arrow glyph, white so it can be tinted and rotated per direction. */
  private generateArrowTexture(): void {
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(0xffffff, 1);
    g.fillTriangle(50, 14, 82, 52, 18, 52); // head
    g.fillRoundedRect(38, 48, 24, 38, 6); // stem
    g.generateTexture('arrow', 100, 100);
    g.destroy();
  }

  static readonly bg = COLORS.background;
}
