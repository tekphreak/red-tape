class Projectile {
  constructor(x, y, dx, dy) {
    this.x = x;
    this.y = y;
    this.dx = dx;
    this.dy = dy;
    this.life = 90;
  }

  get alive() { return this.life > 0; }

  update() {
    this.x += this.dx;
    this.y += this.dy;
    this.life--;
  }

  draw(ctx) {
    ctx.save();
    ctx.fillStyle = '#d4c070';
    ctx.beginPath();
    ctx.arc(this.x, this.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#a08030';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#7a5a10';
    ctx.beginPath();
    ctx.arc(this.x, this.y, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
