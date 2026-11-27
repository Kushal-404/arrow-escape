import Phaser from 'phaser';
import { Arrow, DIRECTION_VECTORS, Direction, GeneratedLevel } from '../types/GameTypes';
import { generateCampaignLevel } from '../systems/LevelGenerator';
import { GameSession } from '../systems/GameSession';
import { findHint } from '../systems/PuzzleSolver';
import { TIER_LABELS, tierForLevel } from '../systems/Difficulty';
import { bus, EVT, LevelInfo, StateInfo, UI_EVT } from '../events';
import { BOARD_MARGIN, COLORS, FONT, HUD_BOTTOM, HUD_TOP, prefersReducedMotion } from '../theme';

const UNIT = 100; // arrow views are authored at 100px and scaled to the cell size
const MAX_CELL = 96;
const ROTATION: Record<Direction, number> = { up: 0, right: Math.PI / 2, down: Math.PI, left: -Math.PI / 2 };

interface ArrowView {
  arrow: Arrow;
  container: Phaser.GameObjects.Container;
}

export class GameScene extends Phaser.Scene {
  private levelNumber = 1;
  private generated!: GeneratedLevel;
  private session!: GameSession;

  private views = new Map<number, ArrowView>();
  private boardGfx!: Phaser.GameObjects.Graphics;
  private overlayGfx!: Phaser.GameObjects.Graphics;
  private cursorGfx!: Phaser.GameObjects.Graphics;
  private hintGfx!: Phaser.GameObjects.Graphics;

  private cell = 64;
  private originX = 0;
  private originY = 0;

  private busy = false;
  private hintId: number | null = null;
  private cursorId: number | null = null;
  private keyboardMode = false;
  private hintTween?: Phaser.Tweens.Tween;

  constructor() {
    super('GameScene');
  }

  init(data: { level?: number }): void {
    this.levelNumber = Math.max(1, data.level ?? 1);
    this.views.clear();
    this.busy = false;
    this.hintId = null;
    this.cursorId = null;
    this.keyboardMode = false;
  }

  create(): void {
    this.generated = generateCampaignLevel(this.levelNumber);
    this.session = new GameSession(this.generated.board);

    this.boardGfx = this.add.graphics().setDepth(0);
    this.overlayGfx = this.add.graphics().setDepth(20);
    this.hintGfx = this.add.graphics().setDepth(5);
    this.cursorGfx = this.add.graphics().setDepth(6);

    for (const arrow of this.session.board.arrows) this.createView(arrow);
    this.cursorId = this.session.board.arrows[0]?.id ?? null;

    this.layout();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.layout, this);
    this.input.on(Phaser.Input.Events.POINTER_DOWN, () => this.setKeyboardMode(false));
    this.input.keyboard?.on('keydown', this.onKey, this);
    this.bindCommands();

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.cleanup, this);
    bus.emit(EVT.sceneChanged, 'game');
    const info: LevelInfo = {
      level: this.levelNumber,
      tierLabel: TIER_LABELS[tierForLevel(this.levelNumber)],
      seed: this.generated.seed,
      total: this.generated.board.arrows.length,
    };
    bus.emit(EVT.levelLoaded, info);
    this.emitState();
    bus.emit(EVT.announce, `Level ${this.levelNumber}. ${info.total} arrows.`);
  }

  // ---------------------------------------------------------------- commands

  private commands: [string, (...args: never[]) => void][] = [];

  private bindCommands(): void {
    this.commands = [
      [EVT.cmdUndo, () => this.undo()],
      [EVT.cmdRestart, () => this.restart()],
      [EVT.cmdHint, () => this.showHint()],
      [EVT.cmdNext, () => this.scene.restart({ level: this.levelNumber + 1 })],
      [EVT.cmdStartLevel, ((level: number) => this.scene.restart({ level })) as (...a: never[]) => void],
      [EVT.cmdMenu, () => this.scene.start('MenuScene')],
    ];
    for (const [evt, fn] of this.commands) bus.on(evt, fn);
  }

  private cleanup(): void {
    for (const [evt, fn] of this.commands) bus.off(evt, fn);
    this.scale.off(Phaser.Scale.Events.RESIZE, this.layout, this);
    this.input.keyboard?.off('keydown', this.onKey, this);
    this.hintTween?.stop();
  }

  // ----------------------------------------------------------------- layout

  private layout(): void {
    const { width, height } = this.scale;
    const { width: cols, height: rows } = this.session.board;
    const availW = width - BOARD_MARGIN * 2;
    const availH = height - HUD_TOP - HUD_BOTTOM - BOARD_MARGIN * 2;
    this.cell = Math.max(24, Math.floor(Math.min(availW / cols, availH / rows, MAX_CELL)));
    this.originX = Math.round((width - this.cell * cols) / 2);
    this.originY = Math.round(HUD_TOP + BOARD_MARGIN + (availH - this.cell * rows) / 2);

    this.drawBoard();
    for (const v of this.views.values()) {
      if (this.tweens.isTweening(v.container)) continue;
      v.container.setPosition(this.cx(v.arrow.x), this.cy(v.arrow.y)).setScale(this.cell / UNIT);
    }
    this.drawHint();
    this.drawCursor();
  }

  private cx(x: number): number {
    return this.originX + x * this.cell + this.cell / 2;
  }
  private cy(y: number): number {
    return this.originY + y * this.cell + this.cell / 2;
  }

  private drawBoard(): void {
    const { width: cols, height: rows } = this.session.board;
    const w = cols * this.cell;
    const h = rows * this.cell;
    const g = this.boardGfx.clear();
    const pad = Math.max(8, this.cell * 0.14);
    g.fillStyle(COLORS.board, 1);
    g.fillRoundedRect(this.originX - pad, this.originY - pad, w + pad * 2, h + pad * 2, 18);
    g.lineStyle(1, COLORS.tileEdge, 0.35);
    for (let x = 0; x <= cols; x++) g.lineBetween(this.originX + x * this.cell, this.originY, this.originX + x * this.cell, this.originY + h);
    for (let y = 0; y <= rows; y++) g.lineBetween(this.originX, this.originY + y * this.cell, this.originX + w, this.originY + y * this.cell);
  }

  // ------------------------------------------------------------ arrow views

  private createView(arrow: Arrow, fadeIn = false): ArrowView {
    const tile = this.add.graphics();
    tile.fillStyle(COLORS.tile, 1).fillRoundedRect(-43, -43, 86, 86, 18);
    tile.lineStyle(2, COLORS.tileEdge, 1).strokeRoundedRect(-43, -43, 86, 86, 18);
    const glyph = this.add.image(0, 0, 'arrow').setTint(COLORS.text).setRotation(ROTATION[arrow.dir]);

    const container = this.add.container(this.cx(arrow.x), this.cy(arrow.y), [tile, glyph]);
    container.setSize(UNIT, UNIT).setDepth(2).setScale(this.cell / UNIT);
    container.setInteractive({ useHandCursor: true });
    container.on(Phaser.Input.Events.POINTER_DOWN, () => this.activate(arrow.id));

    if (fadeIn) {
      const target = container.scale;
      container.setAlpha(0).setScale(target * 0.6);
      this.tweens.add({ targets: container, alpha: 1, scale: target, duration: prefersReducedMotion() ? 1 : 180, ease: 'Back.easeOut' });
    }
    const view = { arrow, container };
    this.views.set(arrow.id, view);
    return view;
  }

  // --------------------------------------------------------------- gameplay

  private activate(id: number): void {
    if (this.busy || this.session.complete) return;
    this.clearHint();
    const result = this.session.tryMove(id);
    const view = this.views.get(id);
    if (!view) return;

    if (result.status === 'cleared') this.animateExit(view);
    else if (result.status === 'blocked') this.animateBlocked(view, result.blocker);
  }

  private animateExit(view: ArrowView): void {
    const { arrow, container } = view;
    this.busy = true;
    this.views.delete(arrow.id);
    const { dx, dy } = DIRECTION_VECTORS[arrow.dir];
    const steps = this.exitSteps(arrow);
    const dist = steps * this.cell;
    const reduced = prefersReducedMotion();
    container.setDepth(10);

    bus.emit(EVT.cleared, arrow);
    bus.emit(EVT.announce, `Arrow at row ${arrow.y + 1}, column ${arrow.x + 1} cleared. ${this.session.board.arrows.length} left.`);
    this.emitState();

    this.tweens.add({
      targets: container,
      x: container.x + dx * dist,
      y: container.y + dy * dist,
      alpha: reduced ? 0 : { from: 1, to: 0, delay: 80 },
      duration: reduced ? 90 : Math.min(520, 160 + 45 * steps),
      ease: 'Cubic.easeIn',
      onComplete: () => {
        container.destroy();
        this.busy = false;
        this.clampCursor();
        if (this.session.complete) this.onComplete();
      },
    });
  }

  /** Cells from the arrow's origin to just beyond the board edge. */
  private exitSteps(arrow: Arrow): number {
    const { width, height } = this.session.board;
    switch (arrow.dir) {
      case 'up': return arrow.y + 1;
      case 'down': return height - arrow.y;
      case 'left': return arrow.x + 1;
      case 'right': return width - arrow.x;
    }
  }

  private animateBlocked(view: ArrowView, blocker: Arrow): void {
    this.busy = true;
    const reduced = prefersReducedMotion();
    const { container } = view;
    const blockerView = this.views.get(blocker.id);

    bus.emit(EVT.blocked, { arrow: view.arrow, blocker });
    bus.emit(EVT.announce, `Blocked by the arrow at row ${blocker.y + 1}, column ${blocker.x + 1}.`);

    // Non-colour cues: shake, a path line and a "×" marker on the blocker, plus colour accent.
    const g = this.overlayGfx.clear();
    g.lineStyle(Math.max(3, this.cell * 0.07), COLORS.accent, 0.9);
    g.lineBetween(this.cx(view.arrow.x), this.cy(view.arrow.y), this.cx(blocker.x), this.cy(blocker.y));
    g.lineStyle(4, COLORS.accent, 1).strokeRoundedRect(
      this.cx(blocker.x) - this.cell * 0.43, this.cy(blocker.y) - this.cell * 0.43, this.cell * 0.86, this.cell * 0.86, 12);
    const mark = this.add.text(this.cx(blocker.x), this.cy(blocker.y), '×', {
      fontFamily: FONT, fontSize: `${Math.round(this.cell * 0.6)}px`, color: '#F4B860', fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(21);

    const fade = () => {
      this.tweens.add({ targets: [g, mark], alpha: 0, duration: 260, delay: reduced ? 380 : 120, onComplete: () => { g.clear().setAlpha(1); mark.destroy(); this.busy = false; } });
    };

    if (reduced) {
      fade();
      return;
    }
    const ox = container.x;
    const amp = this.cell * 0.09;
    this.tweens.add({ targets: container, x: ox + amp, duration: 45, yoyo: true, repeat: 3, ease: 'Sine.easeInOut', onComplete: () => container.setX(ox) });
    if (blockerView) {
      const s = blockerView.container.scale;
      this.tweens.add({ targets: blockerView.container, scale: s * 1.1, duration: 90, yoyo: true, repeat: 1 });
    }
    fade();
  }

  private onComplete(): void {
    this.boardGfx.setAlpha(1);
    const glow = this.add.graphics().setDepth(1);
    const { width: cols, height: rows } = this.session.board;
    glow.lineStyle(4, COLORS.success, 1).strokeRoundedRect(this.originX - 12, this.originY - 12, cols * this.cell + 24, rows * this.cell + 24, 20);
    this.tweens.add({ targets: glow, alpha: { from: 0, to: 1 }, duration: prefersReducedMotion() ? 1 : 260, yoyo: true, hold: 200 });
    this.time.delayedCall(prefersReducedMotion() ? 0 : 520, () => {
      bus.emit(EVT.complete, { level: this.levelNumber, moves: this.session.moves, blocked: this.session.blockedAttempts });
      bus.emit(EVT.announce, `Level ${this.levelNumber} complete in ${this.session.moves} moves.`);
    });
  }

  private undo(): void {
    if (this.busy) return;
    this.clearHint();
    if (!this.session.undo()) return;
    for (const arrow of this.session.board.arrows) if (!this.views.has(arrow.id)) {
      this.createView(arrow, true);
      this.cursorId = arrow.id;
    }
    this.emitState();
    bus.emit(EVT.undo);
    bus.emit(EVT.announce, 'Move undone.');
    this.drawCursor();
  }

  private restart(): void {
    if (this.busy && !this.session.complete) return;
    this.clearHint();
    for (const v of this.views.values()) v.container.destroy();
    this.views.clear();
    this.tweens.killAll();
    this.busy = false;
    this.overlayGfx.clear();
    this.session.restart();
    for (const arrow of this.session.board.arrows) this.createView(arrow, true);
    this.cursorId = this.session.board.arrows[0]?.id ?? null;
    this.emitState();
    bus.emit(EVT.restart);
    bus.emit(EVT.announce, 'Level restarted.');
    this.layout();
  }

  private emitState(): void {
    const s: StateInfo = {
      moves: this.session.moves,
      remaining: this.session.board.arrows.length,
      total: this.generated.board.arrows.length,
      canUndo: this.session.canUndo,
    };
    bus.emit(EVT.state, s);
  }

  // ------------------------------------------------------------------- hints

  private showHint(): void {
    if (this.busy || this.session.complete) return;
    const hint = findHint(this.session.board);
    if (!hint) return;
    this.hintId = hint.id;
    this.drawHint();
    bus.emit(EVT.hint, hint);
    bus.emit(EVT.announce, `Hint: arrow at row ${hint.y + 1}, column ${hint.x + 1} can leave.`);
  }

  private clearHint(): void {
    this.hintId = null;
    this.hintTween?.stop();
    this.hintGfx.clear().setAlpha(1);
  }

  private drawHint(): void {
    this.hintTween?.stop();
    this.hintGfx.clear().setAlpha(1);
    const view = this.hintId === null ? undefined : this.views.get(this.hintId);
    if (!view) return;
    const size = this.cell * 0.98;
    this.hintGfx.lineStyle(Math.max(3, this.cell * 0.06), COLORS.success, 1)
      .strokeRoundedRect(this.cx(view.arrow.x) - size / 2, this.cy(view.arrow.y) - size / 2, size, size, 14);
    if (!prefersReducedMotion())
      this.hintTween = this.tweens.add({ targets: this.hintGfx, alpha: { from: 1, to: 0.3 }, duration: 520, yoyo: true, repeat: -1 });
  }

  // ---------------------------------------------------------------- keyboard

  private setKeyboardMode(on: boolean): void {
    if (this.keyboardMode === on) return;
    this.keyboardMode = on;
    this.drawCursor();
  }

  private clampCursor(): void {
    if (this.cursorId !== null && this.views.has(this.cursorId)) return this.drawCursor();
    const first = this.session.board.arrows[0];
    this.cursorId = first ? first.id : null;
    this.drawCursor();
  }

  private drawCursor(): void {
    this.cursorGfx.clear();
    const view = this.cursorId === null ? undefined : this.views.get(this.cursorId);
    if (!this.keyboardMode || !view) return;
    const size = this.cell * 1.02;
    this.cursorGfx.lineStyle(Math.max(3, this.cell * 0.06), COLORS.accent, 1)
      .strokeRoundedRect(this.cx(view.arrow.x) - size / 2, this.cy(view.arrow.y) - size / 2, size, size, 16);
  }

  private moveCursor(dir: Direction): void {
    const current = this.cursorId === null ? undefined : this.views.get(this.cursorId)?.arrow;
    if (!current) return this.clampCursor();
    const { dx, dy } = DIRECTION_VECTORS[dir];
    let best: { id: number; score: number } | null = null;
    for (const { arrow } of this.views.values()) {
      const ax = arrow.x - current.x;
      const ay = arrow.y - current.y;
      const along = ax * dx + ay * dy;
      if (along <= 0) continue;
      const across = Math.abs(ax * dy) + Math.abs(ay * dx);
      const score = along + across * 2;
      if (!best || score < best.score) best = { id: arrow.id, score };
    }
    if (best) this.cursorId = best.id;
    this.drawCursor();
  }

  private onKey(e: KeyboardEvent): void {
    if (document.querySelector('dialog[open]') || document.querySelector('.overlay:not([hidden])')) return;
    const keyDir: Record<string, Direction> = {
      ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
      w: 'up', s: 'down', a: 'left', d: 'right',
    };
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (keyDir[k]) {
      e.preventDefault();
      this.setKeyboardMode(true);
      this.moveCursor(keyDir[k]);
    } else if (k === 'Enter' || k === ' ') {
      if (!this.keyboardMode || this.cursorId === null) return;
      e.preventDefault();
      this.activate(this.cursorId);
    } else if (k === 'h') this.showHint();
    else if (k === 'u' || ((e.ctrlKey || e.metaKey) && k === 'z')) { e.preventDefault(); this.undo(); }
    else if (k === 'r') this.restart();
    else if (k === 'Escape') bus.emit(UI_EVT.openSettings);
  }
}
