import BootScene from './scenes/BootScene.js';
import MenuScene from './scenes/MenuScene.js';
import GameScene from './scenes/GameScene.js';
import audio from './systems/AudioBus.js';

const DESIGN_WIDTH = 1280;
const DESIGN_HEIGHT = 720;

const bootScreen = document.getElementById('boot');

function dismissBootScreen() {
  if (!bootScreen) return;
  bootScreen.classList.add('is-hidden');
  window.setTimeout(() => bootScreen.remove(), 700);
}

if (typeof Phaser === 'undefined') {
  if (bootScreen) {
    bootScreen.innerHTML = '<p class="fallback">Phaser failed to load. Check vendor/phaser.min.js.</p>';
  }
} else {
  const config = {
    // Canvas first: the target machine has no GPU.
    type: Phaser.CANVAS,
    parent: 'game',
    width: DESIGN_WIDTH,
    height: DESIGN_HEIGHT,
    backgroundColor: '#05060f',
    roundPixels: true,
    banner: false,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    render: {
      antialias: true,
      pixelArt: false,
      powerPreference: 'low-power',
    },
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { x: 0, y: 0 },
        debug: false,
      },
    },
    scene: [BootScene, MenuScene, GameScene],
  };

  const game = new Phaser.Game(config);

  game.events.once(Phaser.Core.Events.READY, dismissBootScreen);

  // Browsers only start audio after a gesture, so unlock on the first one.
  const unlockAudio = () => {
    audio.unlock();
    window.removeEventListener('pointerdown', unlockAudio);
    window.removeEventListener('keydown', unlockAudio);
  };
  window.addEventListener('pointerdown', unlockAudio);
  window.addEventListener('keydown', unlockAudio);

  // Expose for quick debugging in the console.
  window.BS = { game, audio };
}
