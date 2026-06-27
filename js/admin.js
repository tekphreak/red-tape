class Admin {
  constructor(infX, infW, corridorY, corridorH) {
    this.x  = infX + infW;  // 1870
    this.y  = 290;
    this.w  = 500;
    this.h  = 340;
    this.wt = 16;
    this.entryY = corridorY;
    this.entryH = corridorH;
    this.exitY  = corridorY;
    this.exitH  = corridorH;
    this.lights = [
      { x: this.x + 90,  w: 70, on: true, holdTimer: 0 },
      { x: this.x + 280, w: 70, on: true, holdTimer: 0 },
      { x: this.x + 400, w: 50, on: true, holdTimer: 0 },
    ];
    this.props = this._buildProps();
  }

  get innerX() { return this.x + this.wt; }
  get innerY() { return this.y + this.wt; }
  get innerW() { return this.w - this.wt * 2; }
  get innerH() { return this.h - this.wt * 2; }

  _buildProps() {
    const ix = this.innerX, iy = this.innerY;
    return [
      new Desk(ix + 16, iy + 14),
      new Desk(ix + 120, iy + 14),
      new Desk(ix + 270, iy + 14),
      new FilingCabinet(ix + 14, iy + 70),
      new FilingCabinet(ix + 40, iy + 70),
      new FilingCabinet(ix + this.innerW - 36, iy + 14),
      new Crowbar(ix + this.innerW - 50, iy + this.innerH - 40),
    ];
  }

  update() {
    this.lights.forEach(light => {
      if (light.holdTimer > 0) { light.holdTimer--; return; }
      if (Math.random() < 1 / 280) {
        light.on = !light.on;
        light.holdTimer = 12 + Math.floor(Math.random() * 55);
      }
    });
  }

  collides(x, y, w, h) {
    if (x + w <= this.x) return false;
    if (x >= this.x + this.w) return false;
    if (y + h <= this.y || y >= this.y + this.h) return false;
    if (x < this.x + this.wt) {
      const inEntry = y + h > this.entryY && y < this.entryY + this.entryH;
      if (!inEntry) return true;
    }
    if (x + w > this.x + this.w - this.wt) {
      const inExit = y + h > this.exitY && y < this.exitY + this.exitH;
      if (!inExit) return true;
    }
    if (y < this.y + this.wt) return true;
    if (y + h > this.y + this.h - this.wt) return true;
    return false;
  }

  drawFloor(ctx) {
    const tileSize = 32;
    const fx = this.innerX, fy = this.innerY, fw = this.innerW, fh = this.innerH;

    for (let ty = fy; ty < fy + fh; ty += tileSize) {
      for (let tx = fx; tx < fx + fw; tx += tileSize) {
        const alt = (Math.floor((tx - fx) / tileSize) + Math.floor((ty - fy) / tileSize)) % 2 === 0;
        ctx.fillStyle = alt ? '#131416' : '#151618';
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

    this.lights.forEach(light => {
      if (!light.on) return;
      const lx = light.x + light.w / 2;
      const ly = fy + fh * 0.4;
      const r = 180;
      const grad = ctx.createRadialGradient(lx, ly, 0, lx, ly, r);
      grad.addColorStop(0, 'rgba(210,220,170,0.07)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.save();
      ctx.scale(1, 0.7);
      ctx.beginPath();
      ctx.arc(lx, ly / 0.7, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  drawMid(ctx) {
    const { x, y, w, h, wt, entryY, entryH, exitY, exitH } = this;
    const belowEntry = entryY + entryH;
    const belowExit  = exitY  + exitH;

    ctx.fillStyle = '#252829';

    // Left wall
    ctx.fillRect(x, y, wt, entryY - y);
    ctx.fillRect(x, belowEntry, wt, y + h - belowEntry);
    // Right wall
    ctx.fillRect(x + w - wt, y, wt, exitY - y);
    ctx.fillRect(x + w - wt, belowExit, wt, y + h - belowExit);
    // Top and bottom walls
    ctx.fillRect(x, y, w, wt);
    ctx.fillRect(x, y + h - wt, w, wt);

    // Inner edge highlights
    ctx.fillStyle = '#35393a';
    ctx.fillRect(x + wt, y + wt - 2, w - wt * 2, 2);                    // top
    ctx.fillRect(x + wt, y + h - wt, w - wt * 2, 2);                    // bottom
    ctx.fillRect(x + wt, y + wt, 2, entryY - y - wt);                   // left upper
    ctx.fillRect(x + wt, belowEntry, 2, y + h - wt - belowEntry);        // left lower
    ctx.fillRect(x + w - wt, y + wt, 2, exitY - y - wt);                // right upper
    ctx.fillRect(x + w - wt, belowExit, 2, y + h - wt - belowExit);     // right lower

    // Notice board on top wall
    const boardX = x + Math.round(w / 2) - 40;
    const boardY = y + wt + 2;
    ctx.fillStyle = '#1a1c18';
    ctx.fillRect(boardX, boardY, 80, 12);
    ctx.strokeStyle = '#2a3020';
    ctx.lineWidth = 0.5;
    ctx.strokeRect(boardX + 0.5, boardY + 0.5, 79, 11);
    ctx.strokeStyle = '#3a3c30';
    ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(boardX + 6 + i * 26, boardY + 3);
      ctx.lineTo(boardX + 22 + i * 26, boardY + 3);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(boardX + 6 + i * 26, boardY + 7);
      ctx.lineTo(boardX + 18 + i * 26, boardY + 7);
      ctx.stroke();
    }

    // Threshold dashes at entry and exit
    ctx.strokeStyle = '#1e3030';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(x + wt, entryY); ctx.lineTo(x + wt + 12, entryY);
    ctx.moveTo(x + wt, belowEntry); ctx.lineTo(x + wt + 12, belowEntry);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + w - wt - 12, exitY); ctx.lineTo(x + w - wt, exitY);
    ctx.moveTo(x + w - wt - 12, belowExit); ctx.lineTo(x + w - wt, belowExit);
    ctx.stroke();
    ctx.setLineDash([]);

    // Wall scuff marks
    ctx.strokeStyle = '#1e2122';
    ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      const wx = x + wt + 50 + i * 140;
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
      ctx.fillStyle = '#1a1a1a';
      ctx.fillRect(light.x - 4, this.y + this.wt + 2, light.w + 8, 14);

      if (light.on) {
        ctx.fillStyle = '#c8d090';
        ctx.fillRect(light.x, this.y + this.wt + 4, light.w, 10);
        ctx.fillStyle = 'rgba(255,255,210,0.55)';
        ctx.fillRect(light.x + 3, this.y + this.wt + 5, light.w - 6, 3);
      } else {
        ctx.fillStyle = '#282820';
        ctx.fillRect(light.x, this.y + this.wt + 4, light.w, 10);
      }

      ctx.fillStyle = '#303030';
      ctx.fillRect(light.x + 8, this.y + this.wt + 2, 5, 4);
      ctx.fillRect(light.x + light.w - 13, this.y + this.wt + 2, 5, 4);
    });
  }
}
