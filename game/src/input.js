// Gobble Run — input: keyboard (WASD / arrows + Space dash, Enter to start)
// and mouse (menu buttons). One object, read fresh every frame.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.mouse = { x: 0, y: 0, clicked: false };
    this.pressed = new Set(); // edge-triggered keys, consumed each frame
    this.onFirstGesture = null;
    this._gestured = false;

    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
      this._gesture();
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());
    canvas.addEventListener('pointermove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
      this.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
    });
    canvas.addEventListener('pointerdown', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
      this.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
      this.mouse.clicked = true;
      this._gesture();
    });
  }

  _gesture() {
    if (!this._gestured) { this._gestured = true; if (this.onFirstGesture) this.onFirstGesture(); }
  }

  // Movement vector from WASD / arrows, normalised.
  moveVector() {
    let x = 0, y = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) y -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) y += 1;
    if (x !== 0 && y !== 0) { const s = Math.SQRT1_2; x *= s; y *= s; }
    return { x, y };
  }

  dashPressed() { return this.pressed.has('Space') || this.pressed.has('ShiftLeft') || this.pressed.has('ShiftRight'); }
  confirmPressed() { return this.pressed.has('Enter') || this.pressed.has('Space'); }
  consumeClick() { const c = this.mouse.clicked; this.mouse.clicked = false; return c; }
  endFrame() { this.pressed.clear(); this.mouse.clicked = false; }
}
