// Ember Harvest — keyboard and mouse input.
// Arrow keys / WASD move, Space or click dashes, P or Esc pauses, R restarts,
// M mutes. Mouse movement also steers the skiff toward the pointer.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.mouseX = 0;
    this.mouseY = 0;
    this.mouseSeen = false;
    this.mouseMovedAt = -Infinity;
    this.mouseDown = false;
    this.dashQueued = false;
    this.pressed = new Set();
    this.canvas = canvas;

    window.addEventListener('keydown', (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
        event.preventDefault();
      }
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      if (!event.repeat) this.pressed.add(key);
      this.keys.add(key);
      if (key === ' ' || key === 'Spacebar') this.dashQueued = true;
    });
    window.addEventListener('keyup', (event) => {
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      this.keys.delete(key);
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouseDown = false;
    });
    canvas.addEventListener('mousemove', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouseX = (event.clientX - rect.left) * (canvas.width / rect.width);
      this.mouseY = (event.clientY - rect.top) * (canvas.height / rect.height);
      this.mouseSeen = true;
      this.mouseMovedAt = performance.now();
    });
    canvas.addEventListener('mousedown', (event) => {
      if (event.button === 0) {
        this.mouseDown = true;
        this.dashQueued = true;
      }
    });
    window.addEventListener('mouseup', () => {
      this.mouseDown = false;
    });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  // True while the key is held down.
  held(...names) {
    return names.some((name) => this.keys.has(name));
  }

  // True once for the frame the key went down; call once per frame per key.
  wasPressed(name) {
    if (this.pressed.has(name)) {
      this.pressed.delete(name);
      return true;
    }
    return false;
  }

  // The movement direction from keys, as a unit vector (or 0,0 when idle).
  moveDirection() {
    let x = 0;
    let y = 0;
    if (this.held('ArrowLeft', 'a')) x -= 1;
    if (this.held('ArrowRight', 'd')) x += 1;
    if (this.held('ArrowUp', 'w')) y -= 1;
    if (this.held('ArrowDown', 's')) y += 1;
    if (x === 0 && y === 0) return { x: 0, y: 0 };
    const len = Math.hypot(x, y);
    return { x: x / len, y: y / len };
  }

  // Whether the mouse recently steered (no keys held): the skiff chases the pointer.
  mouseSteering() {
    return this.mouseSeen && performance.now() - this.mouseMovedAt < 2000;
  }

  // Consume a queued dash request (Space or click), if any.
  takeDash() {
    const queued = this.dashQueued;
    this.dashQueued = false;
    return queued;
  }

  // Drop per-frame press state at the end of each frame.
  endFrame() {
    this.pressed.clear();
  }
}
