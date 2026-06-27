class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.w = 16;
    this.h = 20;
    this.facingAngle = Math.PI / 2; // facing down
    this.hasFlashlight = false;
    this.flashlightOn = false;
    this.hasSlingshot = false;
    this.hasCrowbar = false;
    this.activeTool = null; // 'slingshot' | 'crowbar' | 'screwdriver' | null
    this.crouching = false;
    this.jumping = false;
    this.jumpTimer = 0;
  }

  get cx() { return this.x + this.w / 2; }
  get cy() { return this.y + this.h / 2; }

  update(input, room, solidObjects, ...zones) {
    let dx = 0, dy = 0;
    const speed = this.crouching ? 1.5 : 3;
    this.crouching = input.isDown('ControlLeft') || input.isDown('ControlRight');

    if (input.isDown('KeyW')) dy -= speed;
    if (input.isDown('KeyS')) dy += speed;
    if (input.isDown('KeyA')) dx -= speed;
    if (input.isDown('KeyD')) dx += speed;

    if (dx !== 0 || dy !== 0) {
      this.facingAngle = Math.atan2(dy, dx);
    }

    if (input.justPressed('Space') && !this.jumping) {
      this.jumping = true;
      this.jumpTimer = 0;
    }
    if (this.jumping) {
      this.jumpTimer++;
      if (this.jumpTimer >= 24) this.jumping = false;
    }

    if (input.justPressed('KeyF') && this.hasFlashlight) {
      this.flashlightOn = !this.flashlightOn;
    }

    const blocked = (x, y) => {
      if (room.collides(x, y, this.w, this.h)) return true;
      for (const zone of zones) {
        if (zone && zone.collides(x, y, this.w, this.h)) return true;
      }
      for (const obj of solidObjects) {
        if (obj.solid && rectsOverlap(x, y, this.w, this.h, obj.x, obj.y, obj.w, obj.h)) return true;
      }
      return false;
    };

    const nx = this.x + dx;
    const ny = this.y + dy;
    if (!blocked(nx, this.y)) this.x = nx;
    if (!blocked(this.x, ny)) this.y = ny;
  }

  draw(ctx) {
    const jumpOffset = this.jumping
      ? -Math.sin((this.jumpTimer / 24) * Math.PI) * 14
      : 0;

    // Shadow when jumping
    if (this.jumping) {
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.beginPath();
      ctx.ellipse(this.cx, this.y + this.h - 2, 8, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const drawY = this.y + jumpOffset;
    const bodyH = this.crouching ? Math.round(this.h * 0.65) : this.h;
    const bodyYOff = this.crouching ? this.h - bodyH : 0;

    // Body
    ctx.fillStyle = '#7ab8b0';
    ctx.fillRect(this.x, drawY + bodyYOff, this.w, bodyH);

    // Direction indicator — darker stripe on the facing edge
    ctx.fillStyle = '#3d7870';
    const a = this.facingAngle;
    const absA = Math.abs(a);
    const isRight = absA < Math.PI / 4;
    const isLeft = absA > (3 * Math.PI) / 4;
    const isUp = !isRight && !isLeft && a < 0;
    const isDown = !isRight && !isLeft && a >= 0;

    if (isRight) ctx.fillRect(this.x + this.w - 5, drawY + bodyYOff + 3, 5, bodyH - 6);
    else if (isLeft) ctx.fillRect(this.x, drawY + bodyYOff + 3, 5, bodyH - 6);
    else if (isUp)   ctx.fillRect(this.x + 3, drawY + bodyYOff, this.w - 6, 5);
    else if (isDown) ctx.fillRect(this.x + 3, drawY + bodyYOff + bodyH - 5, this.w - 6, 5);

    // Flashlight dot when on
    if (this.flashlightOn) {
      ctx.fillStyle = '#ffffaa';
      ctx.beginPath();
      ctx.arc(
        this.cx + Math.cos(this.facingAngle) * 10,
        (drawY + bodyYOff + bodyH / 2) + Math.sin(this.facingAngle) * 10,
        2, 0, Math.PI * 2
      );
      ctx.fill();
    }
  }
}
