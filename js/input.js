class Input {
  constructor() {
    this._down = new Set();
    this._justPressed = new Set();
    this._pending = new Set();

    document.addEventListener('keydown', e => {
      if (!this._down.has(e.code)) this._pending.add(e.code);
      this._down.add(e.code);
      if (['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
    });
    document.addEventListener('keyup', e => this._down.delete(e.code));
  }

  update() {
    this._justPressed = new Set(this._pending);
    this._pending.clear();
  }

  isDown(code) { return this._down.has(code); }
  justPressed(code) { return this._justPressed.has(code); }
}
