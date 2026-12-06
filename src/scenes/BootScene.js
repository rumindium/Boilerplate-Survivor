/**
 * No external art or audio is loaded: every visual is generated at runtime so
 * the build stays fully offline and dependency-free.
 */
const px = (ctx, color, x, y, w, h) => {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
};

export default class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create() {
    this.createGlowTexture();
    this.createPixelTexture();
    this.createFloorTexture();
    this.createPlayerTexture();
    this.createEnemyTextures();
    this.createShotTexture();
    this.createPlasmaTexture();
    this.createPickupTextures();
    this.createOrbTexture();
    this.scene.start('Menu');
  }

  makeCanvasTexture(key, width, height, draw) {
    if (this.textures.exists(key)) return;
    const texture = this.textures.createCanvas(key, width, height);
    draw(texture.getContext(), width, height);
    texture.refresh();
  }

  createGlowTexture() {
    this.makeCanvasTexture('glow', 256, 256, (ctx) => {
      const radius = 128;
      const gradient = ctx.createRadialGradient(radius, radius, 0, radius, radius, radius);
      gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
      gradient.addColorStop(0.3, 'rgba(255, 255, 255, 0.42)');
      gradient.addColorStop(0.65, 'rgba(255, 255, 255, 0.12)');
      gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 256, 256);
    });
  }

  createPixelTexture() {
    this.makeCanvasTexture('pixel', 2, 2, (ctx) => {
      px(ctx, '#ffffff', 0, 0, 2, 2);
    });
  }

  createFloorTexture() {
    this.makeCanvasTexture('floor', 128, 128, (ctx) => {
      px(ctx, '#0a1024', 0, 0, 128, 128);

      // Seamless tile edges.
      px(ctx, 'rgba(56, 248, 255, 0.16)', 0, 0, 128, 2);
      px(ctx, 'rgba(56, 248, 255, 0.16)', 0, 0, 2, 128);
      px(ctx, 'rgba(123, 92, 255, 0.11)', 64, 0, 1, 128);
      px(ctx, 'rgba(123, 92, 255, 0.11)', 0, 64, 128, 1);

      // Ground specks, deterministic so the tile stays seamless.
      ctx.fillStyle = 'rgba(120, 200, 255, 0.16)';
      for (let i = 0; i < 24; i += 1) {
        const x = ((i * 37) % 118) + 5;
        const y = ((i * 53) % 118) + 5;
        ctx.fillRect(x, y, 2, 2);
      }

      px(ctx, 'rgba(255, 62, 165, 0.1)', 0, 0, 6, 6);
    });
  }

  createPlayerTexture() {
    this.makeCanvasTexture('player', 16, 16, (ctx) => {
      px(ctx, '#0a0d1f', 5, 12, 2, 3);
      px(ctx, '#0a0d1f', 9, 12, 2, 3);
      px(ctx, '#38f8ff', 5, 15, 2, 1);
      px(ctx, '#38f8ff', 9, 15, 2, 1);

      px(ctx, '#1b2a52', 4, 6, 8, 7);
      px(ctx, '#2b4a8f', 5, 7, 6, 4);
      px(ctx, '#eafcff', 7, 7, 2, 2);

      px(ctx, '#7b5cff', 5, 2, 6, 4);
      px(ctx, '#38f8ff', 6, 4, 4, 2);

      px(ctx, '#ff3ea5', 3, 8, 1, 4);
      px(ctx, '#ff3ea5', 12, 8, 1, 4);
    });
  }

  /**
   * One silhouette, several palettes. The Canvas renderer ignores regular
   * tints, so archetypes get their own baked textures instead.
   */
  createEnemyTextures() {
    const base = { dark: '#2a0716', eye: '#14010a', gleam: '#ffd23e' };

    this.makeEnemyTexture('enemy', { ...base, body: '#ff3ea5', light: '#ff7ac4', accent: '#ff3ea5' });
    this.makeEnemyTexture('enemy_ranged', { ...base, body: '#7b5cff', light: '#a892ff', accent: '#c9d8f2' });
    this.makeEnemyTexture('enemy_exploder', { ...base, body: '#ffd23e', light: '#ffe89a', accent: '#ff9a3e' });
    this.makeEnemyTexture('enemy_splitter', { ...base, body: '#a8ff3e', light: '#d6ffa0', accent: '#8ef7d1' });
    this.makeEnemyTexture('enemy_elite', { dark: '#243044', eye: '#05060f', gleam: '#38f8ff', body: '#eafcff', light: '#ffffff', accent: '#38f8ff' });
    this.makeEnemyTexture('enemy_boss', { dark: '#2a0416', eye: '#05060f', gleam: '#ffd23e', body: '#ff3ea5', light: '#ffb3d8', accent: '#ffd23e' });
  }

  makeEnemyTexture(key, palette) {
    this.makeCanvasTexture(key, 20, 20, (ctx) => {
      px(ctx, palette.dark, 6, 9, 8, 9);
      px(ctx, palette.body, 5, 6, 10, 9);
      px(ctx, palette.light, 7, 7, 6, 3);

      px(ctx, palette.eye, 7, 10, 2, 2);
      px(ctx, palette.eye, 11, 10, 2, 2);
      px(ctx, palette.gleam, 8, 11, 1, 1);
      px(ctx, palette.gleam, 12, 11, 1, 1);

      px(ctx, palette.accent, 9, 2, 2, 5);
      px(ctx, palette.accent, 3, 7, 3, 2);
      px(ctx, palette.accent, 14, 7, 3, 2);
      px(ctx, palette.accent, 2, 12, 3, 2);
      px(ctx, palette.accent, 15, 12, 3, 2);
      px(ctx, palette.accent, 6, 17, 2, 3);
      px(ctx, palette.accent, 12, 17, 2, 3);
    });
  }

  createShotTexture() {
    this.makeCanvasTexture('shot', 10, 10, (ctx) => {
      px(ctx, '#7b0a3a', 2, 1, 6, 8);
      px(ctx, '#ff3ea5', 1, 2, 8, 6);
      px(ctx, '#ffd0e8', 4, 4, 2, 2);
    });
  }

  /** Used by the disabled sample weapon (src/weapons). */
  createPlasmaTexture() {
    this.makeCanvasTexture('plasma', 20, 8, (ctx) => {
      px(ctx, '#1b3a6b', 0, 2, 20, 4);
      px(ctx, '#38f8ff', 2, 3, 16, 2);
      px(ctx, '#eafcff', 10, 3, 8, 2);
    });
  }

  /** Heal cross and bomb diamond, drawn small so they read at a glance. */
  createPickupTextures() {
    this.makeCanvasTexture('pickup_heal', 12, 12, (ctx) => {
      px(ctx, '#0d2a18', 4, 1, 4, 10);
      px(ctx, '#0d2a18', 1, 4, 10, 4);
      px(ctx, '#a8ff3e', 5, 2, 2, 8);
      px(ctx, '#a8ff3e', 2, 5, 8, 2);
      px(ctx, '#eaffc4', 5, 5, 2, 2);
    });

    this.makeCanvasTexture('pickup_bomb', 12, 12, (ctx) => {
      ctx.fillStyle = '#2a1e07';
      ctx.beginPath();
      ctx.moveTo(6, 0);
      ctx.lineTo(12, 6);
      ctx.lineTo(6, 12);
      ctx.lineTo(0, 6);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ffd23e';
      ctx.beginPath();
      ctx.moveTo(6, 2);
      ctx.lineTo(10, 6);
      ctx.lineTo(6, 10);
      ctx.lineTo(2, 6);
      ctx.closePath();
      ctx.fill();

      px(ctx, '#fff6cf', 5, 5, 2, 2);
    });
  }

  createOrbTexture() {
    this.makeCanvasTexture('orb', 10, 10, (ctx) => {
      ctx.fillStyle = '#a8ff3e';
      ctx.beginPath();
      ctx.moveTo(5, 0);
      ctx.lineTo(10, 5);
      ctx.lineTo(5, 10);
      ctx.lineTo(0, 5);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#eaffc4';
      ctx.beginPath();
      ctx.moveTo(5, 2);
      ctx.lineTo(8, 5);
      ctx.lineTo(5, 8);
      ctx.lineTo(2, 5);
      ctx.closePath();
      ctx.fill();
    });
  }
}
