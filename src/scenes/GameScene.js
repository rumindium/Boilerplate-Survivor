import {
  ARENA,
  ENEMY,
  ENEMY_TYPES,
  SPAWN_MIX,
  ELITE,
  BOSS,
  ENEMY_SHOT,
  DASH,
  PICKUPS,
  SAMPLE_WEAPON,
  XP,
  UPGRADES,
} from '../game/config.js';
import Player from '../entities/Player.js';
import Enemy from '../entities/Enemy.js';
import Boss from '../entities/Boss.js';
import Pickup from '../entities/Pickup.js';
import ArenaManager from '../systems/ArenaManager.js';
import WaveDirector from '../systems/WaveDirector.js';
import InputMap from '../systems/InputMap.js';
import Dash from '../systems/Dash.js';
import DamageLog from '../systems/DamageLog.js';
import Rng from '../systems/Rng.js';
import audio from '../systems/AudioBus.js';
import { applyCharacterStats } from '../game/characters.js';
import { applyAffix } from '../game/affixes.js';
import SampleBlaster from '../weapons/SampleBlaster.js';
import { applyPermanentBonuses, loadSave, recordRun } from '../game/save.js';
import Hud from '../ui/Hud.js';
import LevelUpPanel from '../ui/LevelUpPanel.js';
import GameOverPanel from '../ui/GameOverPanel.js';
import DebugOverlay from '../ui/DebugOverlay.js';
import Minimap from '../ui/Minimap.js';
import FloatingText from '../ui/FloatingText.js';
import ControlsHint from '../ui/ControlsHint.js';
import PausePanel from '../ui/PausePanel.js';
import Toast from '../ui/Toast.js';
import { PALETTE, CSS } from '../ui/theme.js';

/**
 * Weapon-less top-down survival skeleton.
 *
 * Included: arena presets, camera follow, WASD movement, ring spawner with
 * four enemy archetypes plus elites, a boss on a timer, enemy projectiles,
 * contact damage, XP pickups, level-up picks, procedural audio, run-end flow,
 * achievements and meta save.
 *
 * NOT included: player weapons. Nothing hurts an enemy on its own, so a run
 * simply ends when the survivor's HP hits zero. Wire your own weapon (see
 * README.md) and call `this.damageEnemy(enemy, amount)`; hit feedback, death,
 * XP drops, the kill counter and level-ups are already handled below.
 */
export default class GameScene extends Phaser.Scene {
  constructor() {
    super('Game');
  }

  create() {
    // scene.restart() keeps the physics world paused, so reset both clocks.
    this.physics.world.resume();
    this.time.paused = false;

    const save = loadSave();
    this.settings = save.settings;
    audio.setEnabled(this.settings.sfx);

    this.isOver = false;
    this.paused = false;
    this.pendingLevelUps = 0;
    this.elapsed = 0;
    this.kills = 0;
    this.level = 1;
    this.xp = 0;
    this.xpToNext = XP.base;
    this.bossKills = 0;
    this.bossSpawnCount = 0;
    this.boss = null;
    this.nextBossAt = BOSS.firstAtMs;

    this.rng = new Rng();
    this.damageLog = new DamageLog();
    this.director = new WaveDirector(() => this.rng.next());
    this.arena = new ArenaManager(this, save.runs);
    this.arena.build(ARENA.width, ARENA.height);

    this.enemies = this.physics.add.group();
    this.orbs = this.physics.add.group();
    this.enemyShots = this.physics.add.group({
      classType: Phaser.Physics.Arcade.Image,
      maxSize: 160,
    });
    this.pickups = this.physics.add.group();

    this.player = new Player(this, ARENA.width / 2, ARENA.height / 2);
    applyPermanentBonuses(this.player);
    this.character = applyCharacterStats(this.player, save.selectedCharacter);
    this.dash = new Dash(this, this.player);

    // Soft halo so the survivor stays readable on the dark floor.
    this.playerGlow = this.add
      .image(this.player.x, this.player.y, 'glow')
      .setDisplaySize(320, 320)
      .setTint(PALETTE.cyan)
      .setAlpha(0.16)
      .setDepth(2)
      .setBlendMode(Phaser.BlendModes.ADD);

    // Example weapon, off by default: flip SAMPLE_WEAPON.enabled in config.js.
    this.sampleWeapon = SAMPLE_WEAPON.enabled ? new SampleBlaster(this, this.player) : null;

    this.hud = new Hud(this);

    this.damageFlash = this.add
      .rectangle(640, 360, 1280, 720, 0xff2b4a, 0)
      .setDepth(150)
      .setScrollFactor(0);

    this.bindInput();
    this.bindCollisions();

    this.debug = new DebugOverlay(this);
    this.minimap = new Minimap(this);
    this.floating = new FloatingText(this);
    this.hint = new ControlsHint(this);
    this.pausePanel = null;
    this.toast = new Toast(this, { y: 190, color: CSS.magenta, glow: '#ff3ea5', hold: 1400 });

    const cam = this.cameras.main;
    cam.setBounds(0, 0, ARENA.width, ARENA.height);
    cam.startFollow(this.player, true, 0.12, 0.12);
    cam.fadeIn(320, 3, 4, 11);

    this.syncHud();
  }

  /* ------------------------------------------------------------------- setup */

  bindInput() {
    this.controls = new InputMap(this).attach();

    const keyboard = this.input.keyboard;
    if (!keyboard) return;

    keyboard.addCapture('SPACE,ESC');
    keyboard.on('keydown-ESC', () => this.togglePause());
    keyboard.on('keydown-ENTER', () => {
      if (this.pausePanel) this.pausePanel.resume();
    });
    keyboard.on('keydown-R', () => {
      if (this.pausePanel) this.pausePanel.restart();
    });
  }

  bindCollisions() {
    this.physics.add.overlap(this.player, this.enemies, this.onEnemyTouchesPlayer, undefined, this);
    this.physics.add.overlap(this.player, this.enemyShots, this.onShotHitsPlayer, undefined, this);
    this.physics.add.overlap(this.player, this.pickups, this.onPickupCollected, undefined, this);
    this.physics.add.overlap(this.player, this.orbs, this.onOrbCollected, undefined, this);
    this.physics.add.collider(this.enemies, this.enemies);
  }

  /* ------------------------------------------------------------------- frame */

  update(time, delta) {
    if (this.paused || this.isOver) return;

    this.elapsed += delta;

    this.movePlayer();
    // Dash shares the run clock with the HUD cooldown bar and i-frame timer.
    this.dash.update(this.elapsed);
    this.playerGlow.setPosition(this.player.x, this.player.y);
    this.updateEnemies();
    if (this.sampleWeapon) this.sampleWeapon.update(time);
    this.ageShots();
    this.updatePickups();
    this.magnetOrbs();
    this.spawnWave(delta);
    this.maybeSpawnBoss();
    this.syncHud();
    this.minimap.update({ player: this.player, enemies: this.enemies, boss: this.boss });
    this.debug.update({
      elapsed: this.elapsed,
      hp: this.player.hp,
      maxHp: this.player.maxHp,
      enemies: this.enemies.countActive(true),
      shots: this.enemyShots.countActive(true),
      orbs: this.orbs.countActive(true),
      level: this.level,
      xp: this.xp,
      xpToNext: this.xpToNext,
      dps: this.damageLog.dps(this.elapsed),
    });
  }

  movePlayer() {
    const player = this.player;
    const { x: vx, y: vy } = this.controls.axis();

    if (vx === 0 && vy === 0) {
      player.setVelocity(0, 0);
      return;
    }

    const direction = new Phaser.Math.Vector2(vx, vy).normalize();
    player.setVelocity(direction.x * player.speed, direction.y * player.speed);
    player.facing.copy(direction);
    player.setFlipX(direction.x < 0);
  }

  /** Every enemy owns its movement/attack logic in `think()`. */
  updateEnemies() {
    this.enemies.children.each((enemy) => {
      if (!enemy.active || !enemy.think) return;
      enemy.think(this, this.player, this.elapsed);
    });
  }

  /** Nearest live enemy, handy for aiming logic in a custom weapon. */
  nearestEnemy() {
    const player = this.player;
    let nearest = null;
    let bestDistance = Infinity;

    this.enemies.children.each((enemy) => {
      if (!enemy.active) return;
      const distance = Phaser.Math.Distance.Squared(player.x, player.y, enemy.x, enemy.y);
      if (distance < bestDistance) {
        bestDistance = distance;
        nearest = enemy;
      }
    });

    return nearest;
  }

  /* ----------------------------------------------------------------- spawning */

  spawnWave(delta) {
    const seconds = this.elapsed / 1000;
    const spawns = this.director.tick(delta, seconds, this.arena.spawn);

    for (let i = 0; i < spawns; i += 1) {
      if (this.enemies.countActive(true) >= ENEMY.maxAlive) break;
      this.spawnEnemy(seconds);
    }
  }

  pickType() {
    const entry = this.rng.weighted(SPAWN_MIX);
    return entry ? entry.type : SPAWN_MIX[0].type;
  }

  spawnEnemy(seconds, forcedType = null, at = null) {
    const player = this.player;
    let x = at ? at.x : player.x;
    let y = at ? at.y : player.y;

    if (!at) {
      const spawn = this.arena.spawn;

      // Try to land on the spawn ring without hugging an arena wall.
      for (let attempt = 0; attempt < 8; attempt += 1) {
        const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
        const radius = spawn.ringRadius + Phaser.Math.Between(0, spawn.ringJitter);
        x = Phaser.Math.Clamp(player.x + Math.cos(angle) * radius, 90, ARENA.width - 90);
        y = Phaser.Math.Clamp(player.y + Math.sin(angle) * radius, 90, ARENA.height - 90);

        if (Phaser.Math.Distance.Between(x, y, player.x, player.y) >= 340) break;
      }

      if (Phaser.Math.Distance.Between(x, y, player.x, player.y) < 260) return null;
    }

    const typeId = forcedType && ENEMY_TYPES[forcedType] ? forcedType : this.pickType();
    const type = ENEMY_TYPES[typeId];
    const elite = !forcedType && this.rng.chance(this.arena.eliteChance());

    const hp =
      (ENEMY.baseHp + seconds * ENEMY.hpGrowthPerSecond) *
      (type.hpMul ?? 1) *
      (elite ? ELITE.hpMul : 1);
    const speed =
      Math.min(ENEMY.maxSpeed, ENEMY.baseSpeed + seconds * ENEMY.speedGrowthPerSecond) *
      (type.speedMul ?? 1) *
      (elite ? ELITE.speedMul : 1);

    const enemy = new Enemy(this, x, y, { type: typeId, elite, hp, speed });

    if (elite) {
      const affix = applyAffix(enemy, this.rng);
      if (affix) enemy.showAffixLabel(affix.name);
    }

    this.enemies.add(enemy);

    return enemy;
  }

  maybeSpawnBoss() {
    if (this.boss || this.elapsed < this.nextBossAt) return;

    this.nextBossAt = this.elapsed + this.arena.bossIntervalMs(BOSS.everyMs);
    this.spawnBoss();
  }

  spawnBoss() {
    const player = this.player;
    const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
    const x = Phaser.Math.Clamp(player.x + Math.cos(angle) * 620, 120, ARENA.width - 120);
    const y = Phaser.Math.Clamp(player.y + Math.sin(angle) * 620, 120, ARENA.height - 120);

    this.boss = new Boss(this, x, y, this.bossSpawnCount);
    this.bossSpawnCount += 1;
    this.enemies.add(this.boss);

    audio.boss();
    this.toast.show('BOSS INCOMING');
    this.cameras.main.flash(240, 255, 62, 165);
    this.shake(320, 0.008);
  }

  /* ------------------------------------------------------------------ damage */

  /**
   * Public hook for your own weapons: hurt an enemy by `amount`.
   * Death, XP drop, sparks and the kill counter are handled here, so a weapon
   * only has to decide *when*, *what* and *how much*.
   */
  damageEnemy(enemy, amount) {
    if (!enemy || !enemy.active || typeof enemy.applyDamage !== 'function') return;

    const died = enemy.applyDamage(amount);

    if (typeof enemy.flash === 'function') enemy.flash();

    this.spark(enemy.x, enemy.y, PALETTE.cyan, 4);
    audio.hit();
    this.damageLog.record(amount, this.elapsed);
    if (this.settings.particles) this.floating.spawn(enemy.x, enemy.y, amount);

    if (died) this.killEnemy(enemy);
  }

  killEnemy(enemy) {
    const { x, y } = enemy;
    const isBoss = !!enemy.isBoss;
    const wasElite = !!enemy.elite;
    const type = enemy.type;
    const xpValue = enemy.xpValue || 1;

    enemy.destroy();
    this.kills += 1;

    this.spark(x, y, isBoss ? PALETTE.amber : PALETTE.magenta, isBoss ? 40 : 10);
    this.dropXp(x, y, isBoss ? BOSS.xp : xpValue);
    audio.kill();
    this.shake(isBoss ? 300 : 70, isBoss ? 0.009 : 0.0022);

    if (isBoss) {
      this.boss = null;
      this.bossKills += 1;
      audio.bossDown();
      this.dropPickup(x, y, 'bomb');
      this.dropPickup(x - 42, y, 'heal');
      this.dropPickup(x + 42, y, 'heal');
      return;
    }

    if (type && type.blastRadius) this.explode(x, y, type);
    if (type && type.splitCount) this.split(x, y, type);
    if (wasElite) this.dropPickup(x, y);
  }

  explode(x, y, type) {
    this.spark(x, y, PALETTE.amber, 16);
    this.shake(120, 0.004);

    const distance = Phaser.Math.Distance.Between(x, y, this.player.x, this.player.y);
    if (distance <= type.blastRadius) this.hurtPlayer(type.blastDamage);
  }

  split(x, y, type) {
    for (let i = 0; i < type.splitCount; i += 1) {
      this.spawnEnemy(this.elapsed / 1000, type.splitType, {
        x: x + Phaser.Math.Between(-26, 26),
        y: y + Phaser.Math.Between(-26, 26),
      });
    }
  }

  dropXp(x, y, value = 1) {
    const count = Math.max(1, Math.round(value));

    for (let i = 0; i < count; i += 1) {
      const orb = this.orbs.create(
        x + Phaser.Math.Between(-12, 12),
        y + Phaser.Math.Between(-12, 12),
        'orb'
      );
      if (!orb) return;

      orb.setDepth(9);
      orb.setScale(1.6);
      orb.setData('value', 1);
      orb.setVelocity(Phaser.Math.Between(-90, 90), Phaser.Math.Between(-90, 90));
      orb.setDrag(240, 240);
    }
  }

  /* ------------------------------------------------------------------ pickups */

  dropPickup(x, y, forcedKind = null) {
    let kind = forcedKind;

    if (!kind) {
      const roll = this.rng.next();
      if (roll < PICKUPS.bombChance) kind = 'bomb';
      else if (roll < PICKUPS.bombChance + PICKUPS.healChance) kind = 'heal';
      else return;
    }

    const pickup = new Pickup(this, x, y, kind);
    this.pickups.add(pickup);
  }

  updatePickups() {
    const expired = [];

    this.pickups.children.each((pickup) => {
      if (!pickup.active) return;
      if (pickup.expired(this.elapsed)) {
        expired.push(pickup);
        return;
      }
      pickup.magnetize(this.player);
    });

    expired.forEach((pickup) => pickup.destroy());
  }

  onPickupCollected(player, pickup) {
    if (!pickup.active || this.isOver || this.paused) return;

    const { x, y, kind } = pickup;
    pickup.destroy();
    audio.pickup();
    this.spark(x, y, kind === 'heal' ? PALETTE.lime : PALETTE.amber, 10);

    if (kind === 'heal') this.healPlayer(PICKUPS.healAmount);
    else this.detonateBomb(x, y);
  }

  healPlayer(amount) {
    this.player.hp = Math.min(this.player.maxHp, this.player.hp + amount);
    if (this.settings.particles) this.floating.spawn(this.player.x, this.player.y - 16, `+${amount}`, '#a8ff3e');
    this.syncHud();
  }

  detonateBomb(x, y) {
    this.spark(x, y, PALETTE.amber, 22);
    this.shake(160, 0.006);
    audio.bossDown();

    const victims = [];
    this.enemies.children.each((enemy) => {
      if (!enemy.active) return;
      if (Phaser.Math.Distance.Between(x, y, enemy.x, enemy.y) <= PICKUPS.bombRadius) victims.push(enemy);
    });

    victims.forEach((enemy) => this.damageEnemy(enemy, PICKUPS.bombDamage));
  }

  /* -------------------------------------------------------------------- pause */

  togglePause() {
    if (this.isOver || this.levelPanel) return;
    if (this.pausePanel) this.pausePanel.resume();
    else this.openPause();
  }

  openPause() {
    if (this.pausePanel) return;

    this.paused = true;
    this.player.setVelocity(0, 0);
    this.physics.world.pause();

    this.pausePanel = new PausePanel(
      this,
      { time: this.elapsed, kills: this.kills, level: this.level },
      {
        onResume: () => this.closePause(),
        onRestart: () => this.scene.restart(),
        onMenu: () => this.scene.start('Menu'),
      }
    );
  }

  closePause() {
    if (!this.pausePanel) return;

    const panel = this.pausePanel;
    this.pausePanel = null;
    panel.finish();

    this.paused = false;
    this.physics.world.resume();
    this.syncHud();
  }

  /* --------------------------------------------------------- enemy projectiles */

  spawnEnemyShot(x, y, angle, speed, damage) {
    const shot = this.enemyShots.get(x, y, ENEMY_SHOT.texture);
    if (!shot) return;

    shot.enableBody(true, x, y, true, true);
    shot.setDepth(15);
    shot.setScale(ENEMY_SHOT.scale);
    shot.setBlendMode(Phaser.BlendModes.ADD);
    shot.setData('damage', damage);
    shot.setData('bornAt', this.elapsed);
    shot.body.setCircle(5, 0, 0);
    shot.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
  }

  ageShots() {
    this.enemyShots.children.each((shot) => {
      if (!shot.active) return;
      if (this.elapsed - shot.getData('bornAt') > ENEMY_SHOT.lifeMs) shot.disableBody(true, true);
    });
  }

  onShotHitsPlayer(player, shot) {
    if (!shot.active || this.isOver || this.paused) return;

    const damage = shot.getData('damage') || 0;
    shot.disableBody(true, true);
    this.hurtPlayer(damage);
  }

  onEnemyTouchesPlayer(player, enemy) {
    if (this.isOver || this.paused || !enemy.active) return;
    this.hurtPlayer(enemy.contactDamage ?? ENEMY.contactDamage);
  }

  hurtPlayer(amount) {
    if (this.isOver) return;
    if (!this.player.takeDamage(amount, this.elapsed)) return;

    audio.hurt();
    this.shake(140, 0.006);
    this.flashDamage();
    this.syncHud();

    if (this.player.hp <= 0) this.endRun();
  }

  flashDamage() {
    this.damageFlash.setAlpha(0.26);
    this.tweens.add({ targets: this.damageFlash, alpha: 0, duration: 260, ease: 'Sine.easeOut' });
  }

  shake(duration, intensity) {
    if (!this.settings.shake) return;
    this.cameras.main.shake(duration, intensity);
  }

  spark(x, y, color, count) {
    if (!this.settings.particles) return;

    const emitter = this.add.particles(x, y, 'pixel', {
      speed: { min: 40, max: 220 },
      angle: { min: 0, max: 360 },
      lifespan: { min: 160, max: 400 },
      scale: { start: 2, end: 0 },
      tint: color,
      blendMode: Phaser.BlendModes.ADD,
      emitting: false,
    });

    emitter.setDepth(14);
    emitter.explode(count);
    this.time.delayedCall(460, () => emitter.destroy());
  }

  /* -------------------------------------------------------------- xp / levels */

  magnetOrbs() {
    const player = this.player;

    this.orbs.children.each((orb) => {
      if (!orb.active) return;

      const distance = Phaser.Math.Distance.Between(orb.x, orb.y, player.x, player.y);

      if (distance < player.magnetRadius) {
        const speed = Phaser.Math.Clamp(900 - distance * 2.4, 220, 780);
        this.physics.moveTo(orb, player.x, player.y, speed);
      } else if (orb.body.velocity.lengthSq() > 3600) {
        orb.setVelocity(orb.body.velocity.x * 0.94, orb.body.velocity.y * 0.94);
      }
    });
  }

  onOrbCollected(player, orb) {
    if (!orb.active) return;

    this.xp += orb.getData('value') || 1;
    orb.destroy();
    audio.pickup();
    this.checkLevelUps();
  }

  checkLevelUps() {
    while (this.xp >= this.xpToNext) {
      this.xp -= this.xpToNext;
      this.level += 1;
      this.xpToNext = Math.round(XP.base + this.level * XP.growth);
      this.pendingLevelUps += 1;
    }

    if (this.pendingLevelUps > 0 && !this.paused && !this.isOver) this.openLevelUp();
  }

  openLevelUp() {
    if (this.levelPanel) return;

    this.pendingLevelUps -= 1;
    this.paused = true;
    this.player.setVelocity(0, 0);
    this.physics.world.pause();
    audio.levelUp();

    const choices = Phaser.Utils.Array.Shuffle([...UPGRADES]).slice(0, 3);

    this.levelPanel = new LevelUpPanel(this, choices, (upgrade) => {
      upgrade.apply(this.player);

      this.levelPanel = null;
      this.paused = false;
      this.physics.world.resume();

      if (this.pendingLevelUps > 0) this.openLevelUp();
    });
  }

  /* ------------------------------------------------------------- run end flow */

  endRun() {
    if (this.isOver) return;

    this.isOver = true;
    this.paused = true;
    this.player.setVelocity(0, 0);
    this.physics.world.pause();
    this.cameras.main.shake(240, 0.008);

    const summary = recordRun({
      timeMs: this.elapsed,
      kills: this.kills,
      level: this.level,
      bossKills: this.bossKills,
      arenaId: this.arena.arena.id,
    });

    this.gameOverPanel = new GameOverPanel(
      this,
      {
        time: this.elapsed,
        kills: this.kills,
        level: this.level,
        bossKills: this.bossKills,
        arenaName: this.arena.arena.name,
        coresEarned: summary.coresEarned,
        bonusCores: summary.bonusCores,
        unlocked: summary.unlocked,
        isNewBest: summary.isNewBest,
        bestTimeMs: summary.bestTimeMs,
      },
      {
        onRestart: () => this.scene.restart(),
        onMenu: () => this.scene.start('Menu'),
      }
    );
  }

  syncHud() {
    this.hud.update({
      hp: this.player.hp,
      maxHp: this.player.maxHp,
      xp: this.xp,
      xpToNext: this.xpToNext,
      level: this.level,
      time: this.elapsed,
      kills: this.kills,
      arenaName: this.arena.arena.name,
      dash: this.dash
        ? { progress: this.dash.progress(this.elapsed), ready: this.dash.isReady(this.elapsed) }
        : null,
      boss: this.boss ? { hp: this.boss.hp, maxHp: this.boss.maxHp, name: this.boss.name } : null,
    });
  }
}
