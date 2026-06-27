class Infirmary {
  constructor(corridorEndX, corridorY, corridorH) {
    this.x  = corridorEndX;       // 1450
    this.y  = corridorY - 140;    // 290
    this.w  = 420;
    this.h  = 340;
    this.wt = 16;

    // Gap in left wall where corridor connects
    this.entryY = corridorY;
    this.entryH = corridorH;

    // Gap in right wall where admin connects
    this.exitY = corridorY;
    this.exitH = corridorH;

    // Ceiling lights — one regular, one emergency (red)
    this.lights = [
      { x: this.x + 130, w: 70, h: 10, on: true,  holdTimer: 0, red: false },
      { x: this.x + 290, w: 28, h: 10, on: true,  holdTimer: 0, red: true  },
    ];
  }

  get innerX() { return this.x + this.wt; }
  get innerY() { return this.y + this.wt; }
  get innerW() { return this.w - this.wt * 2; }
  get innerH() { return this.h - this.wt * 2; }

  update() {
    this.lights.forEach(light => {
      if (light.holdTimer > 0) { light.holdTimer--; return; }
      if (Math.random() < 1 / 240) {
        light.on = !light.on;
        light.holdTimer = 15 + Math.floor(Math.random() * 40);
      }
    });
  }

  collides(x, y, w, h) {
    if (x + w <= this.x) return false;
    if (x >= this.x + this.w) return false;
    // Left wall — gap at entryY..entryY+entryH
    if (x < this.x + this.wt) {
      const inEntry = y + h > this.entryY && y < this.entryY + this.entryH;
      if (!inEntry) return true;
    }
    // Only enforce inner walls when player is actually inside
    if (x + w <= this.x + this.wt) return false;
    if (y < this.y + this.wt)             return true;
    if (y + h > this.y + this.h - this.wt) return true;
    if (x + w > this.x + this.w - this.wt) {
      const inExit = y + h > this.exitY && y < this.exitY + this.exitH;
      if (!inExit) return true;
    }
    return false;
  }

  drawFloor(ctx) {
    const tileSize = 32;
    const fx = this.innerX, fy = this.innerY, fw = this.innerW, fh = this.innerH;

    // Tiles — slightly lighter than the main room for clinical feel
    for (let ty = fy; ty < fy + fh; ty += tileSize) {
      for (let tx = fx; tx < fx + fw; tx += tileSize) {
        const alt = (Math.floor((tx - fx) / tileSize) + Math.floor((ty - fy) / tileSize)) % 2 === 0;
        ctx.fillStyle = alt ? '#121416' : '#141618';
        ctx.fillRect(tx, ty, Math.min(tileSize, fx + fw - tx), Math.min(tileSize, fy + fh - ty));
      }
    }
    ctx.strokeStyle = '#1e2026';
    ctx.lineWidth = 0.5;
    for (let ty = fy; ty <= fy + fh; ty += tileSize) {
      ctx.beginPath(); ctx.moveTo(fx, ty); ctx.lineTo(fx + fw, ty); ctx.stroke();
    }
    for (let tx = fx; tx <= fx + fw; tx += tileSize) {
      ctx.beginPath(); ctx.moveTo(tx, fy); ctx.lineTo(tx, fy + fh); ctx.stroke();
    }

    // Ambient glow from ceiling lights
    this.lights.forEach(light => {
      if (!light.on) return;
      const lx = light.x + light.w / 2;
      const ly = fy + fh * 0.4;
      const r = 180;
      const color = light.red ? 'rgba(180,30,10,0.08)' : 'rgba(210,220,170,0.07)';
      const grad = ctx.createRadialGradient(lx, ly, 0, lx, ly, r);
      grad.addColorStop(0, color);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.save();
      ctx.scale(1, 0.7);
      ctx.beginPath();
      ctx.arc(lx, ly / 0.7, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Floor drain near entry
    const gx = fx + 18, gy = this.entryY + Math.round(this.entryH / 2) - 6;
    ctx.fillStyle = '#0c0c0e';
    ctx.fillRect(gx, gy, 24, 12);
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.lineWidth = 0.5;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(gx + 3, gy + 2 + i * 2.5); ctx.lineTo(gx + 21, gy + 2 + i * 2.5); ctx.stroke();
    }
  }

  drawMid(ctx) {
    const { x, y, w, h, wt, entryY, entryH } = this;
    const exitY = this.exitY, exitH = this.exitH;

    ctx.fillStyle = '#252829';

    // Left wall — upper section (above entry)
    ctx.fillRect(x, y, wt, entryY - y);
    // Left wall — lower section (below entry)
    const belowEntry = entryY + entryH;
    ctx.fillRect(x, belowEntry, wt, y + h - belowEntry);
    // Top wall
    ctx.fillRect(x, y, w, wt);
    // Bottom wall
    ctx.fillRect(x, y + h - wt, w, wt);
    // Right wall — upper section (above exit)
    ctx.fillRect(x + w - wt, y, wt, exitY - y);
    // Right wall — lower section (below exit)
    const belowExit = exitY + exitH;
    ctx.fillRect(x + w - wt, belowExit, wt, y + h - belowExit);

    // Inner highlights
    ctx.fillStyle = '#35393a';
    ctx.fillRect(x + wt, y + wt - 2, w - wt * 2, 2);                     // top
    ctx.fillRect(x + wt, y + h - wt, w - wt * 2, 2);                     // bottom
    ctx.fillRect(x + wt, y + wt, 2, entryY - y - wt);                    // left upper
    ctx.fillRect(x + wt, belowEntry, 2, y + h - wt - belowEntry);         // left lower
    ctx.fillRect(x + w - wt, y + wt, 2, exitY - y - wt);                 // right upper
    ctx.fillRect(x + w - wt, belowExit, 2, y + h - wt - belowExit);      // right lower

    // Medical cross on left wall above entry
    const markX = x + Math.round(wt / 2) - 3;
    const markY = y + Math.round((entryY - y) / 2) - 5;
    ctx.fillStyle = '#441818';
    ctx.fillRect(markX + 2, markY, 2, 10);
    ctx.fillRect(markX, markY + 3, 6, 3);

    // Threshold dashes at entry (left) and exit (right)
    ctx.strokeStyle = '#1e3030';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(x + wt, entryY);
    ctx.lineTo(x + wt + 12, entryY);
    ctx.moveTo(x + wt, belowEntry);
    ctx.lineTo(x + wt + 12, belowEntry);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + w - wt - 12, exitY);
    ctx.lineTo(x + w - wt, exitY);
    ctx.moveTo(x + w - wt - 12, belowExit);
    ctx.lineTo(x + w - wt, belowExit);
    ctx.stroke();
    ctx.setLineDash([]);

    // Wall panel scuffs
    ctx.strokeStyle = '#1e2122';
    ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      const wx = x + wt + 50 + i * 120;
      ctx.beginPath(); ctx.moveTo(wx, y + 2); ctx.lineTo(wx, y + wt - 2); ctx.stroke();
    }

    // Corner bolts
    ctx.fillStyle = '#333';
    [[x + wt + 4, y + wt + 4], [x + w - wt - 4, y + wt + 4],
     [x + wt + 4, y + h - wt - 4], [x + w - wt - 4, y + h - wt - 4]].forEach(([bx, by]) => {
      ctx.beginPath(); ctx.arc(bx, by, 2.5, 0, Math.PI * 2); ctx.fill();
    });
  }

  drawCeiling(ctx) {
    this.lights.forEach(light => {
      // Housing
      ctx.fillStyle = '#1a1a1a';
      ctx.fillRect(light.x - 4, this.y + this.wt + 2, light.w + 8, light.h + 4);

      if (light.on) {
        ctx.fillStyle = light.red ? '#cc3010' : '#c8d090';
        ctx.fillRect(light.x, this.y + this.wt + 4, light.w, light.h);
        ctx.fillStyle = light.red ? 'rgba(255,80,40,0.5)' : 'rgba(255,255,210,0.55)';
        ctx.fillRect(light.x + 3, this.y + this.wt + 5, light.w - 6, 3);
      } else {
        ctx.fillStyle = light.red ? '#281008' : '#282820';
        ctx.fillRect(light.x, this.y + this.wt + 4, light.w, light.h);
      }

      // Mounting brackets
      ctx.fillStyle = '#303030';
      ctx.fillRect(light.x + 8, this.y + this.wt + 2, 5, 4);
      ctx.fillRect(light.x + light.w - 13, this.y + this.wt + 2, 5, 4);
    });
  }
}
