class Room {
  constructor() {
    this.x = 50;
    this.y = 40;
    this.w = 700;
    this.h = 520;
    this.wt = 16; // wall thickness
    this.doorUnlocked = false;

    // Door on right wall, bottom third
    this.doorX = this.x + this.w - this.wt;
    this.doorY = this.y + this.h - 130;
    this.doorW = this.wt;
    this.doorH = 60;

    // Slide animation — door retracts upward into wall above the gap
    this.doorSlide = 0; // 0 = closed, doorH = fully open
    this.doorSensorRange = 220; // proximity radius for auto-open when unlocked

    const rx = this.x, ry = this.y, rw = this.w, wt = this.wt;

    // Ceiling-mounted fluorescent light fixtures
    this.lights = [
      { x: rx + 200, y: ry + wt + 4, w: 80, h: 10, on: true, holdTimer: 0 },
      { x: rx + 450, y: ry + wt + 4, w: 80, h: 10, on: true, holdTimer: 0 },
    ];

    // Ceiling vents
    this.ceilVents = [
      { x: rx + 330, y: ry + wt + 2, w: 44, h: 14 },
    ];

    // PA speakers
    this.speakers = [
      { x: rx + 590, y: ry + wt + 2, w: 18, h: 12 },
    ];

    // Motion detector (near terminal/door area)
    this.motionDetectors = [
      { x: rx + rw - 120, y: ry + wt + 8, range: 130, lit: false, px: rx + rw / 2, py: ry + this.h / 2 },
    ];
  }

  get doorFullyOpen() { return this.doorSlide >= this.doorH; }

  // Inner room bounds
  get innerX() { return this.x + this.wt; }
  get innerY() { return this.y + this.wt; }
  get innerW() { return this.w - this.wt * 2; }
  get innerH() { return this.h - this.wt * 2; }

  update(playerCX, playerCY) {
    if (this.doorUnlocked && playerCX !== undefined) {
      const doorMidY = this.doorY + this.doorH / 2;
      const dist = Math.sqrt(
        (playerCX - this.doorX) ** 2 + (playerCY - doorMidY) ** 2
      );
      const near = dist < this.doorSensorRange;
      const inDoorway = Math.abs(playerCX - this.doorX) < 24 &&
                        playerCY > this.doorY - 12 && playerCY < this.doorY + this.doorH + 12;
      if (near) {
        this.doorSlide = Math.min(this.doorH, this.doorSlide + 1);
      } else if (!inDoorway) {
        this.doorSlide = Math.max(0, this.doorSlide - 1);
      }
    }

    // Ceiling light flicker
    this.lights.forEach(light => {
      if (light.holdTimer > 0) {
        light.holdTimer--;
      } else if (Math.random() < 1 / 180) {
        light.on = !light.on;
        light.holdTimer = 20 + Math.floor(Math.random() * 60);
      }
    });

    // Motion detectors
    if (playerCX !== undefined) {
      this.motionDetectors.forEach(md => {
        const dx = playerCX - md.x, dy = playerCY - md.y;
        md.lit = Math.sqrt(dx * dx + dy * dy) < md.range;
        md.px = playerCX;
        md.py = playerCY;
      });
    }
  }

  collides(x, y, w, h) {
    if (x >= this.x + this.w) return false;
    if (x < this.x + this.wt) return true;
    if (y < this.y + this.wt) return true;
    if (y + h > this.y + this.h - this.wt) return true;
    if (x + w > this.x + this.w - this.wt && x < this.x + this.w) {
      const inDoorGap = y + h > this.doorY && y < this.doorY + this.doorH;
      if (!inDoorGap || !this.doorFullyOpen) return true;
    }
    return false;
  }

  // ── Public draw methods (called separately by game loop) ──────────────────

  drawFloor(ctx) {
    this._drawFloor(ctx);
    this._drawAmbientGlow(ctx);
    this._drawMotionSpots(ctx);
    this._drawFloorVents(ctx);
  }

  drawMid(ctx) {
    this._drawDoor(ctx);
    this._drawWalls(ctx);
    this._drawDetails(ctx);
  }

  drawCeiling(ctx) {
    this._drawCeilingLights(ctx);
    this._drawCeilingVents(ctx);
    this._drawCeilingSpeakers(ctx);
    this._drawMotionDetectors(ctx);
  }

  // ── Private floor methods ─────────────────────────────────────────────────

  _drawFloor(ctx) {
    const tileSize = 32;
    const fx = this.innerX, fy = this.innerY;
    const fw = this.innerW, fh = this.innerH;

    for (let ty = fy; ty < fy + fh; ty += tileSize) {
      for (let tx = fx; tx < fx + fw; tx += tileSize) {
        const alt = (Math.floor((tx - fx) / tileSize) + Math.floor((ty - fy) / tileSize)) % 2 === 0;
        ctx.fillStyle = alt ? '#101012' : '#121418';
        ctx.fillRect(tx, ty, Math.min(tileSize, fx + fw - tx), Math.min(tileSize, fy + fh - ty));
      }
    }
    ctx.strokeStyle = '#1c1c22';
    ctx.lineWidth = 0.5;
    for (let ty = fy; ty <= fy + fh; ty += tileSize) {
      ctx.beginPath(); ctx.moveTo(fx, ty); ctx.lineTo(fx + fw, ty); ctx.stroke();
    }
    for (let tx = fx; tx <= fx + fw; tx += tileSize) {
      ctx.beginPath(); ctx.moveTo(tx, fy); ctx.lineTo(tx, fy + fh); ctx.stroke();
    }
  }

  _drawAmbientGlow(ctx) {
    this.lights.forEach(light => {
      if (!light.on) return;
      const lx = light.x + light.w / 2;
      const ly = this.innerY + this.innerH * 0.4;
      const grad = ctx.createRadialGradient(lx, ly, 0, lx, ly, 200);
      grad.addColorStop(0, 'rgba(210,220,170,0.07)');
      grad.addColorStop(1, 'rgba(210,220,170,0)');
      ctx.fillStyle = grad;
      ctx.save();
      ctx.scale(1, 0.75);
      ctx.beginPath();
      ctx.arc(lx, ly / 0.75, 200, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  _drawMotionSpots(ctx) {
    this.motionDetectors.forEach(md => {
      if (!md.lit) return;
      const grad = ctx.createRadialGradient(md.px, md.py, 0, md.px, md.py, 110);
      grad.addColorStop(0, 'rgba(200,210,180,0.13)');
      grad.addColorStop(1, 'rgba(200,210,180,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(md.px, md.py, 110, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  _drawFloorVents(ctx) {
    const vents = [
      { x: this.innerX + 250, y: this.innerY + this.innerH - 44, w: 44, h: 18 },
      { x: this.innerX + 450, y: this.innerY + this.innerH - 44, w: 44, h: 18 },
    ];
    vents.forEach(v => {
      ctx.fillStyle = '#0c0c0e';
      ctx.fillRect(v.x, v.y, v.w, v.h);
      ctx.strokeStyle = '#202024';
      ctx.lineWidth = 1;
      ctx.strokeRect(v.x + 0.5, v.y + 0.5, v.w - 1, v.h - 1);
      // Horizontal grate bars
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 0.5;
      for (let i = 0; i < 4; i++) {
        const ly = v.y + 3 + i * 4;
        ctx.beginPath(); ctx.moveTo(v.x + 3, ly); ctx.lineTo(v.x + v.w - 3, ly); ctx.stroke();
      }
    });
  }

  // ── Private wall/door methods (unchanged from original) ───────────────────

  _drawDoor(ctx) {
    if (this.doorFullyOpen) return;

    const { doorX, doorW, doorH, doorY, doorSlide } = this;
    const drawY = doorY - doorSlide; // slides upward

    // Door panel
    ctx.fillStyle = '#1e1e1e';
    ctx.fillRect(doorX, drawY, doorW, doorH);

    // Horizontal panel lines
    ctx.fillStyle = '#2a2a2a';
    for (let i = 1; i < 4; i++) {
      ctx.fillRect(doorX + 2, drawY + i * (doorH / 4), doorW - 4, 1);
    }

    if (!this.doorUnlocked) {
      ctx.fillStyle = '#cc2200';
      ctx.beginPath();
      ctx.arc(doorX + doorW / 2, drawY + 8, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Green proximity sensor indicator when unlocked
      ctx.fillStyle = 'rgba(0,200,60,0.8)';
      ctx.beginPath();
      ctx.arc(doorX + doorW / 2, drawY + 8, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawWalls(ctx) {
    const { x, y, w, h, wt, doorX, doorY, doorH } = this;

    ctx.fillStyle = '#252829';
    ctx.fillRect(x, y, w, wt);                         // top
    ctx.fillRect(x, y + h - wt, w, wt);                // bottom
    ctx.fillRect(x, y, wt, h);                         // left
    ctx.fillRect(x + w - wt, y, wt, doorY - y);        // right above door
    ctx.fillRect(x + w - wt, doorY + doorH, wt, y + h - (doorY + doorH)); // right below door

    // Inner edge highlights
    ctx.fillStyle = '#35393a';
    ctx.fillRect(x + wt, y + wt - 2, w - wt * 2, 2);
    ctx.fillRect(x + wt, y + h - wt, w - wt * 2, 2);
    ctx.fillRect(x + wt - 2, y + wt, 2, h - wt * 2);
    ctx.fillRect(x + w - wt, y + wt, 2, doorY - y - wt);
    ctx.fillRect(x + w - wt, doorY + doorH, 2, y + h - (doorY + doorH) - wt);

    // Wall panel scuffs
    ctx.strokeStyle = '#1e2122';
    ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      const wx = x + wt + 100 + i * 180;
      ctx.beginPath(); ctx.moveTo(wx, y + 2); ctx.lineTo(wx, y + wt - 2); ctx.stroke();
    }
  }

  _drawDetails(ctx) {
    const { x, y, w, h, wt } = this;
    // Corner bolts
    ctx.fillStyle = '#333';
    [[x + wt + 4, y + wt + 4], [x + w - wt - 4, y + wt + 4],
     [x + wt + 4, y + h - wt - 4], [x + w - wt - 4, y + h - wt - 4]].forEach(([bx, by]) => {
      ctx.beginPath(); ctx.arc(bx, by, 2.5, 0, Math.PI * 2); ctx.fill();
    });

    // Warning stripe near door
    ctx.strokeStyle = '#2a2000';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(x + w - wt - 30, this.doorY);
    ctx.lineTo(x + w - wt - 30, this.doorY + this.doorH);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // ── Private ceiling methods ───────────────────────────────────────────────

  _drawCeilingLights(ctx) {
    this.lights.forEach(light => {
      // Mounting housing
      ctx.fillStyle = '#1a1a1a';
      ctx.fillRect(light.x - 4, light.y - 4, light.w + 8, light.h + 6);

      // Tube
      if (light.on) {
        ctx.fillStyle = '#c8d090';
        ctx.fillRect(light.x, light.y, light.w, light.h);
        // Highlight streak
        ctx.fillStyle = 'rgba(255,255,210,0.55)';
        ctx.fillRect(light.x + 3, light.y + 1, light.w - 6, 3);
      } else {
        ctx.fillStyle = '#282820';
        ctx.fillRect(light.x, light.y, light.w, light.h);
      }

      // Mounting brackets
      ctx.fillStyle = '#303030';
      ctx.fillRect(light.x + 10, light.y - 4, 5, 4);
      ctx.fillRect(light.x + light.w - 15, light.y - 4, 5, 4);
    });
  }

  _drawCeilingVents(ctx) {
    this.ceilVents.forEach(v => {
      // Housing
      ctx.fillStyle = '#181818';
      ctx.fillRect(v.x, v.y, v.w, v.h);
      ctx.strokeStyle = '#2a2a2a';
      ctx.lineWidth = 1;
      ctx.strokeRect(v.x + 0.5, v.y + 0.5, v.w - 1, v.h - 1);
      // Vertical grate bars
      ctx.strokeStyle = 'rgba(0,0,0,0.7)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= 5; i++) {
        const bx = v.x + 3 + i * (v.w - 6) / 5;
        ctx.beginPath(); ctx.moveTo(bx, v.y + 2); ctx.lineTo(bx, v.y + v.h - 2); ctx.stroke();
      }
      // Mounting screws
      ctx.fillStyle = '#333';
      ctx.beginPath(); ctx.arc(v.x + 4, v.y + 4, 1.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(v.x + v.w - 4, v.y + 4, 1.5, 0, Math.PI * 2); ctx.fill();
    });
  }

  _drawCeilingSpeakers(ctx) {
    this.speakers.forEach(sp => {
      ctx.fillStyle = '#161614';
      ctx.fillRect(sp.x, sp.y, sp.w, sp.h);
      ctx.strokeStyle = '#2c2c28';
      ctx.lineWidth = 1;
      ctx.strokeRect(sp.x + 0.5, sp.y + 0.5, sp.w - 1, sp.h - 1);
      // Grille lines
      ctx.strokeStyle = '#0a0a08';
      for (let i = 0; i < 4; i++) {
        const ly = sp.y + 2 + i * 2.5;
        ctx.beginPath(); ctx.moveTo(sp.x + 2, ly); ctx.lineTo(sp.x + sp.w - 2, ly); ctx.stroke();
      }
      // Label dot
      ctx.fillStyle = '#303028';
      ctx.beginPath(); ctx.arc(sp.x + sp.w - 4, sp.y + 4, 1.5, 0, Math.PI * 2); ctx.fill();
    });
  }

  _drawMotionDetectors(ctx) {
    this.motionDetectors.forEach(md => {
      // Housing
      ctx.fillStyle = '#141414';
      ctx.fillRect(md.x - 7, md.y - 2, 14, 12);
      ctx.strokeStyle = '#252525';
      ctx.lineWidth = 0.5;
      ctx.strokeRect(md.x - 6.5, md.y - 1.5, 13, 11);
      // Sensor dome
      ctx.fillStyle = md.lit ? '#0f280f' : '#0a100a';
      ctx.beginPath();
      ctx.arc(md.x, md.y + 6, 4, 0, Math.PI * 2);
      ctx.fill();
      // Active indicator
      if (md.lit) {
        ctx.fillStyle = 'rgba(0,200,60,0.5)';
        ctx.beginPath();
        ctx.arc(md.x, md.y + 6, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }
}
