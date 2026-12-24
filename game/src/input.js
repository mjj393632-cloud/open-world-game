// Keyboard and mouse state. One-shot key presses are queued for the game loop;
// held keys are polled for movement. Mouse clicks carry canvas coordinates.
export class InputState {
  constructor(canvas, viewW, viewH) {
    this.held = new Set();
    this.pressed = new Set();
    this.mouseX = viewW / 2;
    this.mouseY = viewH / 2;
    this.clicks = [];
    this.wheelDelta = 0;
    this.anyInput = false;

    window.addEventListener('keydown', (e) => {
      const key = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'tab'].includes(key)) e.preventDefault();
      if (!e.repeat) this.pressed.add(key);
      this.held.add(key);
      this.anyInput = true;
    });
    window.addEventListener('keyup', (e) => this.held.delete(e.key.toLowerCase()));
    window.addEventListener('blur', () => this.held.clear());

    const toView = (e) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / rect.width) * viewW,
        y: ((e.clientY - rect.top) / rect.height) * viewH,
      };
    };
    canvas.addEventListener('mousemove', (e) => {
      const p = toView(e);
      this.mouseX = p.x;
      this.mouseY = p.y;
    });
    canvas.addEventListener('mousedown', (e) => {
      const p = toView(e);
      this.clicks.push({ x: p.x, y: p.y, button: e.button });
      this.anyInput = true;
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.wheelDelta += Math.sign(e.deltaY);
    }, { passive: false });
  }

  moveVector() {
    let x = 0, y = 0;
    if (this.held.has('a') || this.held.has('arrowleft')) x -= 1;
    if (this.held.has('d') || this.held.has('arrowright')) x += 1;
    if (this.held.has('w') || this.held.has('arrowup')) y -= 1;
    if (this.held.has('s') || this.held.has('arrowdown')) y += 1;
    const len = Math.hypot(x, y);
    return len > 0 ? { x: x / len, y: y / len } : { x: 0, y: 0 };
  }

  get sprinting() {
    return this.held.has('shift');
  }

  wasPressed(key) {
    return this.pressed.has(key);
  }

  takeClicks() {
    const clicks = this.clicks;
    this.clicks = [];
    return clicks;
  }

  endFrame() {
    this.pressed.clear();
    this.wheelDelta = 0;
  }
}
