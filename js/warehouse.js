class Warehouse {
  constructor(adminX, adminW, corridorY, corridorH) {
    this.x  = adminX + adminW;  // 2370
    this.y  = 130;
    this.w  = 1900;
    this.h  = 620;
    this.wt = 16;
    this.entryY = corridorY;   // 430
    this.entryH = corridorH;   // 60

    this.lights = [
      { x: this.x + 150,  w: 80, on: true, holdTimer: 0 },
      { x: this.x + 490,  w: 80, on: true, holdTimer: 0 },
      { x: this.x + 830,  w: 80, on: true, holdTimer: 0 },
      { x: this.x + 1170, w: 80, on: true, holdTimer: 0 },
      { x: this.x + 1600, w: 80, on: true, holdTimer: 0 },
    ];

    this.detectorAlarm = false;
    this.pallets = [];
    this.crates = this._generateCrates();
  }

  get innerX() { return this.x + this.wt; }
  get innerY() { return this.y + this.wt; }
  get innerW() { return this.w - this.wt * 2; }
  get innerH() { return this.h - this.wt * 2; }

  _generateCrates() {
    // Vertical-aisle layout: bays separated by walkable north-south aisles
    const bayW   = 64;   // pallet/bay width
    const aisleW = 52;   // walkable aisle (>3× player width of 16)
    const numBays = 16;
    const totalW = numBays * bayW + (numBays - 1) * aisleW;
    const marginX = Math.floor((this.innerW - totalW) / 2);

    const palletH    = 70;  // square pallet
    const palletGap  = 12;  // gap between pallets in a stack
    const northEnd   = this.entryY - 20;
    const southStart = this.entryY + this.entryH + 20;
    const innerBottom = this.y + this.h - this.wt;
    const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

    this.pallets = [];
    const crates = [];

    for (let bay = 0; bay < numBays; bay++) {
      const bayX = this.innerX + marginX + bay * (bayW + aisleW);
      const canBreak = (bay % 5 === 2);

      // North pallets: stack from top wall down toward corridor
      let py = this.innerY + 8;
      while (py + palletH <= northEnd) {
        this.pallets.push({ x: bayX, y: py, w: bayW, h: palletH });
        // 2-4 crates per pallet, centered and varied height
        let cy = py + 5;
        const count = ri(2, 4);
        for (let c = 0; c < count; c++) {
          const cw = ri(30, 56);
          const ch = ri(14, 26);
          if (cy + ch > py + palletH - 4) break;
          const cx = bayX + Math.floor((bayW - cw) / 2);
          crates.push(new Crate(cx, cy, cw, ch, Math.random() < (canBreak ? 0.55 : 0)));
          cy += ch + ri(2, 5);
        }
        py += palletH + palletGap;
      }

      // South pallets: stack from corridor down toward bottom wall
      py = southStart;
      while (py + palletH <= innerBottom - 8) {
        this.pallets.push({ x: bayX, y: py, w: bayW, h: palletH });
        let cy = py + 5;
        const count = ri(2, 4);
        for (let c = 0; c < count; c++) {
          const cw = ri(30, 56);
          const ch = ri(14, 26);
          if (cy + ch > py + palletH - 4) break;
          const cx = bayX + Math.floor((bayW - cw) / 2);
          crates.push(new Crate(cx, cy, cw, ch, Math.random() < (canBreak ? 0.55 : 0)));
          cy += ch + ri(2, 5);
        }
        py += palletH + palletGap;
      }
    }
    return crates;
  }

  update() {
    this.lights.forEach(light => {
      if (light.holdTimer > 0) { light.holdTimer--; return; }
      if (Math.random() < 1 / 200) {
        light.on = !light.on;
        light.holdTimer = 8 + Math.floor(Math.random() * 45);
      }
    });
  }

  collides(x, y, w, h) {
    if (x + w <= this.x) return false;
    if (x >= this.x + this.w) return false;
    if (x < this.x + this.wt) {
      const inEntry = y + h > this.entryY && y < this.entryY + this.entryH;
      if (!inEntry) return true;
    }
    if (y < this.y + this.wt) return true;
    if (y + h > this.y + this.h - this.wt) return true;
    if (x + w > this.x + this.w - this.wt) return true;
    return false;
  }

  drawFloor(ctx) {
    const tileSize = 40;
    const fx = this.innerX, fy = this.innerY, fw = this.innerW, fh = this.innerH;

    for (let ty = fy; ty < fy + fh; ty += tileSize) {
      for (let tx = fx; tx < fx + fw; tx += tileSize) {
        const alt = (Math.floor((tx - fx) / tileSize) + Math.floor((ty - fy) / tileSize)) % 2 === 0;
        ctx.fillStyle = alt ? '#0e0f10' : '#101214';
        ctx.fillRect(tx, ty, Math.min(tileSize, fx + fw - tx), Math.min(tileSize, fy + fh - ty));
      }
    }
    ctx.strokeStyle = '#181a1c';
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
      const ly = fy + fh * 0.45;
      const r = 220;
      const grad = ctx.createRadialGradient(lx, ly, 0, lx, ly, r);
      grad.addColorStop(0, 'rgba(200,210,160,0.06)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.save();
      ctx.scale(1, 0.6);
      ctx.beginPath();
      ctx.arc(lx, ly / 0.6, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Pallets — drawn on the floor before crates render as objects
    (this.pallets || []).forEach(p => {
      ctx.fillStyle = '#3a2a0e';
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.strokeStyle = '#1e1408';
      ctx.lineWidth = 1;
      ctx.strokeRect(p.x + 0.5, p.y + 0.5, p.w - 1, p.h - 1);
      // Horizontal slats
      ctx.strokeStyle = '#2e2008';
      ctx.lineWidth = 1;
      for (let i = 1; i < 4; i++) {
        const sy = p.y + Math.round(p.h * i / 4);
        ctx.beginPath(); ctx.moveTo(p.x + 2, sy); ctx.lineTo(p.x + p.w - 2, sy); ctx.stroke();
      }
      // Vertical supports
      ctx.strokeStyle = '#261a06';
      for (let i = 1; i < 3; i++) {
        const sx = p.x + Math.round(p.w * i / 3);
        ctx.beginPath(); ctx.moveTo(sx, p.y + 2); ctx.lineTo(sx, p.y + p.h - 2); ctx.stroke();
      }
      // Corner blocks
      ctx.fillStyle = '#2a1c08';
      [[p.x + 1, p.y + 1], [p.x + p.w - 5, p.y + 1],
       [p.x + 1, p.y + p.h - 5], [p.x + p.w - 5, p.y + p.h - 5]].forEach(([bx, by]) => {
        ctx.fillRect(bx, by, 4, 4);
      });
    });

    // Floor drain strip along entry walkway
    const drainX = fx;
    const drainY = this.entryY;
    const drainH = this.entryH;
    ctx.fillStyle = '#0a0b0c';
    ctx.fillRect(drainX, drainY, 30, drainH);
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 0.5;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(drainX + 3, drainY + 4 + i * 8);
      ctx.lineTo(drainX + 27, drainY + 4 + i * 8);
      ctx.stroke();
    }
  }

  drawMid(ctx) {
    const { x, y, w, h, wt, entryY, entryH } = this;
    const belowEntry = entryY + entryH;

    ctx.fillStyle = '#252829';

    // Left wall
    ctx.fillRect(x, y, wt, entryY - y);
    ctx.fillRect(x, belowEntry, wt, y + h - belowEntry);
    // Top, bottom, right walls (solid)
    ctx.fillRect(x, y, w, wt);
    ctx.fillRect(x, y + h - wt, w, wt);
    ctx.fillRect(x + w - wt, y, wt, h);

    // Inner edge highlights
    ctx.fillStyle = '#35393a';
    ctx.fillRect(x + wt, y + wt - 2, w - wt * 2, 2);                    // top
    ctx.fillRect(x + wt, y + h - wt, w - wt * 2, 2);                    // bottom
    ctx.fillRect(x + wt, y + wt, 2, entryY - y - wt);                   // left upper
    ctx.fillRect(x + wt, belowEntry, 2, y + h - wt - belowEntry);        // left lower
    ctx.fillRect(x + w - wt, y + wt, 2, h - wt * 2);                    // right

    // Aisle number markers — one per walkable aisle between bays
    const bayW = 64, aisleW = 52, numBays = 16;
    const totalW = numBays * bayW + (numBays - 1) * aisleW;
    const marginX = Math.floor((this.innerW - totalW) / 2);
    ctx.fillStyle = 'rgba(200,200,200,0.3)';
    ctx.font = '7px monospace';
    for (let a = 0; a < numBays - 1; a++) {
      const aisleX = this.innerX + marginX + (a + 1) * bayW + a * aisleW;
      const markerX = aisleX + Math.round(aisleW / 2);
      const label = String(a + 1).padStart(2, '0');
      const tw = ctx.measureText(label).width;
      ctx.fillText(label, markerX - Math.round(tw / 2), y + h - wt - 3);
    }

    // Entry threshold dashes
    ctx.strokeStyle = '#1e3030';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(x + wt, entryY); ctx.lineTo(x + wt + 12, entryY);
    ctx.moveTo(x + wt, belowEntry); ctx.lineTo(x + wt + 12, belowEntry);
    ctx.stroke();
    ctx.setLineDash([]);

    // Dual metal detector arches just inside the entry gap
    const alarm = this.detectorAlarm;
    [8, 20].forEach(offset => {
      const detX = x + wt + offset;
      const pW = 5, pH = 11;
      // Top pillar
      ctx.fillStyle = alarm ? '#3a1818' : '#252e28';
      ctx.fillRect(detX, entryY, pW, pH);
      // Bottom pillar
      ctx.fillRect(detX, belowEntry - pH, pW, pH);
      // Spine connecting pillars
      ctx.strokeStyle = alarm ? '#5a2020' : '#1c2820';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(detX + pW / 2, entryY + pH);
      ctx.lineTo(detX + pW / 2, belowEntry - pH);
      ctx.stroke();
      // LEDs
      ctx.fillStyle = alarm ? '#ff2200' : '#003800';
      ctx.beginPath(); ctx.arc(detX + pW / 2, entryY + 5, 2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(detX + pW / 2, belowEntry - 6, 2, 0, Math.PI * 2); ctx.fill();
      if (alarm) {
        ctx.fillStyle = 'rgba(255,30,0,0.12)';
        ctx.fillRect(detX - 3, entryY, pW + 6, entryH);
      }
    });

    // Wall scuff marks
    ctx.strokeStyle = '#1e2122';
    ctx.lineWidth = 1;
    for (let i = 0; i < 6; i++) {
      const wx = x + wt + 80 + i * 280;
      ctx.beginPath(); ctx.moveTo(wx, y + 2); ctx.lineTo(wx, y + wt - 2); ctx.stroke();
    }
  }

  drawCeiling(ctx) {
    this.lights.forEach(light => {
      // Hanging cord
      ctx.strokeStyle = '#303030';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(light.x + light.w / 2, this.y + this.wt);
      ctx.lineTo(light.x + light.w / 2, this.y + this.wt + 8);
      ctx.stroke();

      // Housing
      ctx.fillStyle = '#1a1a1a';
      ctx.fillRect(light.x - 6, this.y + this.wt + 6, light.w + 12, 14);

      if (light.on) {
        ctx.fillStyle = '#c0c870';
        ctx.fillRect(light.x, this.y + this.wt + 8, light.w, 10);
        ctx.fillStyle = 'rgba(240,255,190,0.5)';
        ctx.fillRect(light.x + 4, this.y + this.wt + 9, light.w - 8, 3);
      } else {
        ctx.fillStyle = '#202018';
        ctx.fillRect(light.x, this.y + this.wt + 8, light.w, 10);
      }

      // Mounting brackets
      ctx.fillStyle = '#383838';
      ctx.fillRect(light.x + 10, this.y + this.wt + 6, 6, 4);
      ctx.fillRect(light.x + light.w - 16, this.y + this.wt + 6, 6, 4);
    });
  }
}
