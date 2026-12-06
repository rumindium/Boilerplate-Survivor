# Boilerplate Survivor

A small, offline-first skeleton for top-down survival games (the Vampire
Survivors / Survivor.io shape) built with Phaser 3 in plain ES modules.

No build step, no backend, no external art or audio: every sprite is drawn on a
canvas at boot, every sound is synthesised with the Web Audio API, and Phaser is
vendored, so the game runs from any static host or straight off the filesystem.

**This build ships without player weapons.** Movement, spawning, enemy chasing,
enemy attacks, bosses, XP pickups, level-ups, HUD, run summary, achievements and
localStorage meta-progression are wired. The missing piece is whatever you want
to shoot with — that part is the fun part, so it is left to you.

All visuals are deliberately placeholder-level: tinted canvas sprites, flat
panels, no art pass. Replace them where you like.

## Run it

```bash
npm install     # vendors Phaser into vendor/phaser.min.js
npm run dev     # http://127.0.0.1:7777
```

`npm run dev` is a zero-dependency static server (`scripts/serve.mjs`). Set
`PORT` to change the port. Any other static server works too.

## Layout

| Path | What lives there |
| --- | --- |
| `src/main.js` | Phaser config (Canvas renderer, FIT scaling), scene list, audio unlock |
| `src/scenes/BootScene.js` | Generates every texture at runtime |
| `src/scenes/MenuScene.js` | Title screen, save stats, sub-panels, how-to |
| `src/scenes/GameScene.js` | The run loop: spawner, movement, damage hook, XP, run end |
| `src/entities/Player.js` | Survivor stats, contact damage, invulnerability |
| `src/entities/Pickup.js` | Ground pickups: heal and bomb, with magnet + expiry |
| `src/entities/Enemy.js` | One archetype instance + per-behaviour `think()` |
| `src/entities/Boss.js` | Boss patterns: telegraph → charge, radial volley |
| `src/weapons/` | Example weapon, disabled by default (`SAMPLE_WEAPON`) |
| `src/systems/ArenaManager.js` | Arena presets, floor build, per-arena tuning |
| `src/systems/WaveDirector.js` | Calm/burst spawn pacing per arena |
| `src/systems/InputMap.js` | Action → key bindings, one place to remap |
| `src/systems/Rng.js` | Seedable RNG for reproducible runs |
| `src/systems/Dash.js` | SPACE dash with cooldown + i-frames |
| `src/systems/DamageLog.js` | Rolling damage/DPS window for balancing |
| `src/systems/AudioBus.js` | Procedural Web Audio SFX, no files |
| `src/game/config.js` | Every balance knob: player, enemies, bosses, arenas, upgrades |
| `src/game/characters.js` | Survivor roster and stat multipliers |
| `src/game/achievements.js` | Milestone checks and the end-of-run evaluator |
| `src/game/runHistory.js` | Capped recent-run log stored in the save |
| `src/game/affixes.js` | Elite affixes: swift, armored, regen, frail |
| `src/game/bosses.js` | Boss variants: RAM, TURRET, BROOD |
| `src/game/save.js` | localStorage schema v2: stats, cores, characters, settings |
| `src/ui/` | HUD, minimap, pause, codex, level-up cards, run summary, panels, toast, theme |

## Add a weapon

`GameScene` exposes two helpers. `this.nearestEnemy()` returns the closest live
enemy (or `null`), and `this.damageEnemy(enemy, amount)` applies damage and
handles hit flash, death, enemy-specific death effects, XP drops and the kill
counter. Bosses use the same path.

The cheapest possible weapon is a timer:

```js
// in GameScene#create()
this.time.addEvent({
  delay: 320,
  loop: true,
  callback: () => {
    const target = this.nearestEnemy();
    if (!target) return;
    const range = 470;
    const distance = Phaser.Math.Distance.Between(
      this.player.x, this.player.y, target.x, target.y
    );
    if (distance <= range) this.damageEnemy(target, 11);
  },
});
```

For projectiles, add a texture in `BootScene`, create a physics group next to
`this.enemies`, and on overlap call `this.damageEnemy(enemy, damage)`. Weapon
stats belong on a small class with an `update(time, target)` method driven from
`GameScene#update`, exactly like any other entity.

### Reference implementation (off by default)

`src/weapons/` is exactly that pattern, written out: `SampleBlaster` aims at
`nearestEnemy()`, fires pooled `Projectile`s, and routes every hit through
`damageEnemy` so XP, kills and level-ups work untouched. It ships disabled:

```js
// src/game/config.js
export const SAMPLE_WEAPON = { enabled: true, /* damage, fireDelayMs, ... */ };
```

Set `enabled: true` and reload to watch the loop work with a real weapon. Copy
the folder for your own weapon, or delete it — nothing else imports it when
`enabled` is false.

## Systems

- **Enemy archetypes** — `ENEMY_TYPES` in `config.js` (`grunt`, `ranged`,
  `exploder`, `splitter`) plus the weighted `SPAWN_MIX` table. Each entry feeds
  `Enemy.think()`, which switches on `behavior`; add a case there for a new one.
  `ELITE` scales a random slice of spawns up in HP, size and contact damage.
  Ranged enemies fire `ENEMY_SHOT` projectiles; exploders blast on death;
  splitters spawn children.
- **Bosses** — one boss every `BOSS.everyMs` (first at `firstAtMs`). It
  telegraphs, charges, and fires radial volleys. Patterns live in
  `Boss.think()`; the HUD draws its health bar from `hp` / `maxHp`.
- **Arenas** — `ARENAS` rotates one preset per run (by run count) and changes
  spawn pressure, elite chance, boss interval, floor tint and a flat dimmer
  overlay that stands in for fog-of-war.
- **Audio** — `AudioBus` builds every sound from oscillators and noise bursts.
  Browsers require a gesture, so `main.js` unlocks it on the first input. The
  bus is muted by the `sfx` setting.
- **Characters** — `CHARACTERS` multiply HP, speed and pickup radius after
  permanent upgrades. Locked survivors cost cores and are bought in the
  CHARACTERS panel.
- **Achievements** — `ACHIEVEMENTS` are evaluated once per run in
  `save.recordRun()`; rewards are paid in cores and shown in the run summary.
- **Settings** — `sfx`, `shake` and `particles` toggles persist in the save and
  are read by `GameScene` (`this.shake()`, `this.spark()`).
- **Pacing** — `WaveDirector` alternates a calm gap with a burst; burst size
  and interval come from the arena's `spawn` block, so arenas stay distinct.
- **Input** — `InputMap` maps actions (`up`, `down`, `left`, `right`) to key
  lists. `GameScene` only calls `this.controls.axis()`, so a remap menu only
  has to edit `DEFAULT_BINDINGS`.
- **RNG** — `Rng` is a seedable mulberry32. `GameScene` owns one instance and
  routes spawn type, elite rolls and wave timing through it; pass a fixed seed
  to reproduce a run.
- **History** — `runHistory.js` keeps the last 10 runs in the save; `H` in the
  menu opens the RUN HISTORY panel.
- **Elite affixes** — `affixes.js` rolls one modifier onto a share of elites
  (`ELITE.affixChance`): SWIFT (+35% speed), ARMORED (45% damage cut), REGEN
  (heals over time), FRAIL (60% HP but worth more XP). Each `apply(enemy)` can
  touch any Enemy field; add an icon pass if you want it visible.
- **Save backup** — SETTINGS has EXPORT SAVE (downloads JSON from
  `exportSave()`) and IMPORT SAVE (file picker → `importSave()`), both handled
  by `systems/SaveTransfer.js`. Imported saves are normalised, so older files
  load too.
- **Debug** — `F1` (or backtick) toggles `DebugOverlay`: fps, entity counts,
  level and XP. It costs nothing while hidden.

- **Dash** — SPACE bursts in the facing direction for `DASH.durationMs`, grants
  `DASH.invulnMs` of invulnerability and then sits on cooldown. The HUD draws
  the cooldown bar; remove the system to go back to pure walking.
- **Pickups** — elites drop heal/bomb pickups by chance (`PICKUPS`). Heals top
  up HP, bombs damage everything inside `bombRadius` through `damageEnemy`.
  Both magnetise toward the player and expire after `lifeMs`.
- **Pause** — ESC opens `PausePanel` (resume / restart / menu) and pauses the
  physics world; ENTER resumes, R restarts. Level-up cards take priority.
- **Boss variants** — `game/bosses.js` holds RAM (telegraph + charge), TURRET
  (keeps distance, aimed bursts) and BROOD (summons grunts). Variants rotate by
  spawn index; `Boss` owns the shared telegraph/volley helpers.
- **Codex** — `C` in the menu opens a reference generated from the same config
  tables (enemies, affixes, arenas, survivors, level-up pool).
- **Feedback** — `FloatingText` pools damage numbers, `ControlsHint` fades out
  after the first seconds of a run, and `DamageLog` feeds a DPS line to the F1
  debug overlay.

## Tuning

Everything lives in `src/game/config.js`:

- `ARENA`, `PLAYER` — world size and survivor baseline
- `ENEMY` — base HP/speed, growth per second, contact damage, max alive
- `ENEMY_TYPES`, `SPAWN_MIX`, `ELITE` — archetypes and how often they appear
- `BOSS`, `ENEMY_SHOT` — boss and projectile numbers
- `ARENAS` — per-arena spawn overrides and modifiers
- `XP` — curve and magnet radius
- `UPGRADES` — the level-up pool; each entry mutates the player

Upgrades are intentionally weapon-agnostic. Stat upgrades for your own weapon
belong in the same array, applied to whatever object holds your weapon state.

## Progress

`src/game/save.js` persists best time, total kills, runs, cores, permanent
upgrades, owned/selected characters, achievements, cleared arenas and settings
under `boilerplate-survivor.save.v1` (schema v2; older saves are upgraded field
by field). Cores are awarded at the end of a run and spent in the UPGRADES and
CHARACTERS panels. `RESET PROGRESS` (mouse, or `R` in the menu) wipes it after a
confirmation.

### Backup

`save.js` also exports `hasSavedProgress()`, `exportSave()` and
`importSave(json)`. The payload is validated and normalised on the way in, so
you can wire an export/import button (clipboard, file download, cloud sync)
without touching the schema logic.

## Licence

No licence file is included — pick one that fits how you want others to reuse
this.
