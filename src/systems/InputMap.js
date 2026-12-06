/**
 * Action → keys. Swap the bindings here to add a remap menu later; gameplay
 * only ever asks for `axis()` or `down('action')`.
 */
export const DEFAULT_BINDINGS = {
  up: ['W', 'UP'],
  down: ['S', 'DOWN'],
  left: ['A', 'LEFT'],
  right: ['D', 'RIGHT'],
};

const ARROW_CURSORS = {
  UP: 'up',
  DOWN: 'down',
  LEFT: 'left',
  RIGHT: 'right',
};

export default class InputMap {
  constructor(scene, bindings = DEFAULT_BINDINGS) {
    this.scene = scene;
    this.bindings = bindings;
    this.keys = {};
    this.cursors = null;
  }

  attach() {
    const keyboard = this.scene.input.keyboard;
    if (!keyboard) return this;

    this.keyboard = keyboard;
    this.cursors = keyboard.createCursorKeys();

    const letters = new Set();
    Object.values(this.bindings).forEach((list) => {
      list.forEach((key) => {
        if (!ARROW_CURSORS[key]) letters.add(key);
      });
    });

    this.keys = keyboard.addKeys(Object.fromEntries([...letters].map((key) => [key, key])));
    keyboard.addCapture([...letters, 'UP,DOWN,LEFT,RIGHT,SPACE'].join(','));

    return this;
  }

  down(action) {
    const list = this.bindings[action] || [];

    return list.some((key) => {
      const cursor = ARROW_CURSORS[key];
      if (cursor) return !!(this.cursors && this.cursors[cursor].isDown);

      const bound = this.keys[key];
      return !!(bound && bound.isDown);
    });
  }

  /** Normalised-free movement vector; GameScene normalises it. */
  axis() {
    return {
      x: (this.down('right') ? 1 : 0) - (this.down('left') ? 1 : 0),
      y: (this.down('down') ? 1 : 0) - (this.down('up') ? 1 : 0),
    };
  }
}
