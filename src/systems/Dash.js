import { DASH } from '../game/config.js';

/**
 * SPACE dashes in the facing direction: a short speed burst plus a few frames
 * of invulnerability. Cooldown state lives here so the HUD can read it.
 */
export default class Dash {
  constructor(scene, player) {
    this.scene = scene;
    this.player = player;
    this.key = scene.input.keyboard ? scene.input.keyboard.addKey('SPACE') : null;

    this.readyAt = 0;
    this.until = 0;
    this.direction = new Phaser.Math.Vector2(1, 0);
  }

  update(time) {
    if (this.key && Phaser.Input.Keyboard.JustDown(this.key)) this.tryStart(time);
    if (time < this.until) this.applyVelocity();
  }

  tryStart(time) {
    const scene = this.scene;
    const player = this.player;

    if (scene.isOver || scene.paused || player.dead) return false;
    if (time < this.readyAt) return false;

    this.direction.copy(player.facing);
    if (this.direction.lengthSq() === 0) this.direction.set(1, 0);
    this.direction.normalize();

    this.until = time + DASH.durationMs;
    this.readyAt = time + DASH.cooldownMs;
    player.invulnUntil = Math.max(player.invulnUntil, scene.elapsed + DASH.invulnMs);

    return true;
  }

  applyVelocity() {
    const player = this.player;
    player.setVelocity(
      this.direction.x * player.speed * DASH.speedMul,
      this.direction.y * player.speed * DASH.speedMul
    );
  }

  isDashing(time) {
    return time < this.until;
  }

  isReady(time) {
    return time >= this.readyAt;
  }

  /** 0 = just used, 1 = ready again. */
  progress(time) {
    if (time >= this.readyAt) return 1;
    return Phaser.Math.Clamp(1 - (this.readyAt - time) / DASH.cooldownMs, 0, 1);
  }
}
