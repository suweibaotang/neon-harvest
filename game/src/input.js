// Neon Harvest — keyboard and mouse input. The drone follows the mouse when
// the mouse moves, and WASD / arrow keys steer it too; Space or a click
// dashes. Keys are edge-triggered through `pressed` so menus can act once.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pressed = new Set();
    // `active` latches once the mouse has ever moved: the drone keeps
    // gliding toward the pointer until the player steers with keys.
    this.mouse = { x: 640, y: 480, down: false, moved: false, active: false };
    this.canvas = canvas;

    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.pressed.clear();
    });

    canvas.addEventListener('pointermove', (e) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = ((e.clientX - rect.left) / rect.width) * canvas.width;
      this.mouse.y = ((e.clientY - rect.top) / rect.height) * canvas.height;
      this.mouse.moved = true;
      this.mouse.active = true;
    });
    canvas.addEventListener('pointerdown', (e) => {
      this.mouse.down = true;
      this.mouse.active = true;
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = ((e.clientX - rect.left) / rect.width) * canvas.width;
      this.mouse.y = ((e.clientY - rect.top) / rect.height) * canvas.height;
      this.pressed.add('PointerDown');
    });
    window.addEventListener('pointerup', () => {
      this.mouse.down = false;
    });
  }

  axis() {
    let x = 0;
    let y = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) y -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) y += 1;
    return { x, y };
  }

  wasPressed(code) {
    return this.pressed.has(code);
  }

  consume(code) {
    this.pressed.delete(code);
  }

  // Called at the end of each frame so presses fire exactly once.
  endFrame() {
    this.pressed.clear();
    this.mouse.moved = false;
  }
}
