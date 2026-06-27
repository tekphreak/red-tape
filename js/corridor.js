class Corridor {
  constructor(doorX, doorY, doorW, doorH) {
    this.x  = doorX + doorW;  // 750
    this.y  = doorY;           // 430
    this.w  = 700;
    this.h  = doorH;           // 60
    this.wt = 14;

    // Strip lights — second one is permanently dead
    this.lights = [
      { x: this.x + 100, w: 28, on: true,  holdTimer: 0 },
      { x: this.x + 300, w: 28, on: false, holdTimer: 9999 },
      { x: this.x + 500, w: 28, on: true,  holdTimer: 0 },
    ];
  }

  update() {
    this.lights.forEach(light => {
      if (light.holdTimer > 0) { light.holdTimer--; return; }
      if (Math.random() < 1 / 220) {
        light.on = !light.on;
        light.holdTimer = 10 + Math.floor(Math.random() * 50);
      }
    });
  }

  collides(x, y, w, h) {
    if (x + w <= this.x)           return false; // not yet in corridor
    if (x    >= this.x + this.w)   return false; // past corridor — infirmary handles it
    if (y < this.y)                 return true;  // top wall
    if (y + h > this.y + this.h)   return true;  // bottom wall
    return false;
  }

  drawFloor(ctx) {
    const tileSize = 32;
    const fx = this.x, fy = this.y, fw = this.w, fh = this.h;

    for (let ty = fy; ty < fy + fh; ty += tileSize) {
      for (let tx = fx; tx < fx + fw; tx += tileSize) {
        const alt = (Math.floor((tx - fx) / tileSize) + Math.floor((ty - fy) / tileSize)) % 2 === 0;
        ctx.fillStyle = alt ? '#0e0e10' : '#111318';
        ctx.fillRect(tx, ty, Math.min(tileSize, fx + fw - tx), Math.min(tileSize, fy + fh - ty));
      }
    }
    ctx.strokeStyle = '#191920';
    ctx.lineWidth = 0.5;
    for (let ty = fy; ty <= fy + fh; ty += tileSize) {
      ctx.beginPath(); ctx.moveTo(fx, ty); ctx.lineTo(fx + fw, ty); ctx.stroke();
    }
    for (let tx = fx; tx <= fx + fw; tx += tileSize) {
      ctx.beginPath(); ctx.moveTo(tx, fy); ctx.lineTo(tx, fy + fh); ctx.stroke();
    }

    // Floor drain grate
    const gx = fx + Math.round(fw / 2) - 16, gy = fy + Math.round(fh / 2) - 6;
    ctx.fillStyle = '#0a0a0c';
    ctx.fillRect(gx, gy, 32, 12);
    ctx.strokeStyle = '#202024';
    ctx.lineWidth = 0.5;
    ctx.strokeRect(gx + 0.5, gy + 0.5, 31, 11);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    for (let i = 0; i < 5; i++) {
      const ly = gy + 2 + i * 2;
      ctx.beginPath(); ctx.moveTo(gx + 3, ly); ctx.lineTo(gx + 29, ly); ctx.stroke();
    }

    // Ambient glow from lit fixtures
    this.lights.forEach(light => {
      if (!light.on) return;
      const lx = light.x + light.w / 2, ly = this.y + this.h / 2;
      const grad = ctx.createRadialGradient(lx, ly, 0, lx, ly, 70);
      grad.addColorStop(0, 'rgba(200,215,160,0.08)');
      grad.addColorStop(1, 'rgba(200,215,160,0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(lx, ly, 70, 0, Math.PI * 2); ctx.fill();
    });
  }

  drawMid(ctx) {
    const { x, y, w, h, wt } = this;

    ctx.fillStyle = '#252829';
    // Top wall
    ctx.fillRect(x, y - wt, w, wt);
    // Bottom wall
    ctx.fillRect(x, y + h, w, wt);
    // No right end wall — opens into infirmary

    // Inner edge highlights
    ctx.fillStyle = '#35393a';
    ctx.fillRect(x, y - 2, w, 2);
    ctx.fillRect(x, y + h, w, 2);

    // Pipe conduit along top wall inner face
    ctx.fillStyle = '#1c1c20';
    ctx.fillRect(x, y + 5, w, 3);
    ctx.fillStyle = '#2e2e36';
    for (let px = x + 60; px < x + w; px += 110) {
      ctx.fillRect(px - 1, y + 4, 5, 5);
    }

    // Wall scuffs
    ctx.strokeStyle = '#1e2122';
    ctx.lineWidth = 1;
    for (let i = 0; i < 5; i++) {
      const wx = x + 60 + i * 130;
      ctx.beginPath(); ctx.moveTo(wx, y - wt + 2); ctx.lineTo(wx, y - 2); ctx.stroke();
    }
  }

  drawCeiling(ctx) {
    const lh = 5;
    this.lights.forEach(light => {
      ctx.fillStyle = '#181818';
      ctx.fillRect(light.x - 2, this.y - 2, light.w + 4, lh + 3);
      if (light.on) {
        ctx.fillStyle = '#b0c068';
        ctx.fillRect(light.x, this.y, light.w, lh);
        ctx.fillStyle = 'rgba(230,245,180,0.5)';
        ctx.fillRect(light.x + 2, this.y + 1, light.w - 4, 2);
      } else {
        ctx.fillStyle = '#1e1e14';
        ctx.fillRect(light.x, this.y, light.w, lh);
      }
    });
  }
}
