const INTERACT_RADIUS = 60;

function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

class GameObject {
  constructor(x, y, w, h, label) {
    this.x = x; this.y = y; this.w = w; this.h = h;
    this.label = label;
    this.interactable = true;
    this.solid = false;
    this.destructible = false;
    this.destroyed = false;
    this.hasScrews = false;
  }

  get cx() { return this.x + this.w / 2; }
  get cy() { return this.y + this.h / 2; }

  canInteract(player) {
    if (!this.interactable) return false;
    const gap = 5;
    return player.x + player.w >= this.x - gap &&
           player.x             <= this.x + this.w + gap &&
           player.y + player.h >= this.y - gap &&
           player.y             <= this.y + this.h + gap;
  }

  onInteract(player, game) {}

  draw(ctx, player) {
    this._draw(ctx);
    if (this.hasScrews && !this.destroyed) this._drawScrews(ctx);
    if (this.canInteract(player)) {
      ctx.save();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.strokeRect(this.x - 1, this.y - 1, this.w + 2, this.h + 2);
      ctx.restore();
    }
  }

  _draw(ctx) {}

  _drawScrews(ctx) {
    ctx.save();
    const r = 2.5, inset = 3.5 + r;
    const corners = [
      [this.x + inset,          this.y + inset         ],
      [this.x + this.w - inset, this.y + inset         ],
      [this.x + inset,          this.y + this.h - inset],
      [this.x + this.w - inset, this.y + this.h - inset],
    ];
    ctx.strokeStyle = '#4a4a5a';
    ctx.lineWidth = 0.8;
    corners.forEach(([cx, cy]) => {
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - r + 0.5, cy); ctx.lineTo(cx + r - 0.5, cy); ctx.stroke();
    });
    ctx.restore();
  }
}

// ── Bed ──────────────────────────────────────────────────────────────────────
class Bed extends GameObject {
  constructor(x, y) {
    super(x, y, 48, 72, 'BED');
    this.interactable = false;
  }
  _draw(ctx) {
    ctx.fillStyle = '#2e1e10';
    ctx.fillRect(this.x, this.y, this.w, this.h);
    ctx.fillStyle = '#1e1830';
    ctx.fillRect(this.x + 3, this.y + 3, this.w - 6, this.h - 6);
    ctx.fillStyle = '#141228';
    ctx.fillRect(this.x + 6, this.y + 6, this.w - 12, 16);
    ctx.strokeStyle = '#2a2440';
    ctx.lineWidth = 1;
    ctx.strokeRect(this.x + 3, this.y + 3, this.w - 6, this.h - 6);
  }
}

// ── Dresser ───────────────────────────────────────────────────────────────────
class Dresser extends GameObject {
  constructor(x, y) {
    super(x, y, 44, 38, 'DRESSER');
    this.solid = true;
    this.hasScrews = true;
    this.flashlightTaken = false;
  }
  _draw(ctx) {
    ctx.fillStyle = this.flashlightTaken ? '#1a1a1a' : '#2e2818';
    ctx.fillRect(this.x, this.y, this.w, this.h);
    ctx.strokeStyle = this.flashlightTaken ? '#2a2a2a' : '#3e3822';
    ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      ctx.strokeRect(this.x + 2, this.y + 2 + i * 12, this.w - 4, 10);
      ctx.fillStyle = '#555';
      ctx.fillRect(this.cx - 4, this.y + 7 + i * 12, 8, 2);
    }
  }
  onInteract(player, game) {
    game.ui.openDresser(game);
  }
}

// ── Terminal ──────────────────────────────────────────────────────────────────
class Terminal extends GameObject {
  constructor(x, y, pin = '1234') {
    super(x, y, 30, 44, 'TERMINAL');
    this.solid = true;
    this.hasScrews = true;
    this.pin = pin;
  }
  _draw(ctx) {
    ctx.fillStyle = '#111e11';
    ctx.fillRect(this.x, this.y, this.w, this.h);
    ctx.fillStyle = '#0a140a';
    ctx.fillRect(this.x + 3, this.y + 3, this.w - 6, 24);
    ctx.fillStyle = 'rgba(0,200,50,0.12)';
    ctx.fillRect(this.x + 3, this.y + 3, this.w - 6, 24);
    ctx.fillStyle = '#00cc40';
    ctx.font = '6px monospace';
    ctx.fillText('PIN', this.x + 8, this.y + 13);
    ctx.fillText('REQD', this.x + 5, this.y + 22);
    ctx.fillStyle = '#1a2a1a';
    ctx.fillRect(this.x + 3, this.y + 30, this.w - 6, 10);
    ctx.fillStyle = '#2a4a2a';
    for (let i = 0; i < 3; i++) {
      ctx.fillRect(this.x + 5 + i * 7, this.y + 32, 5, 6);
    }
    ctx.fillStyle = '#cc3300';
    ctx.beginPath();
    ctx.arc(this.x + this.w - 6, this.y + 6, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  onInteract(player, game) {
    game.ui.openPinPad(game, this.pin);
  }
}

// ── Door ──────────────────────────────────────────────────────────────────────
class Door extends GameObject {
  constructor(x, y, w, h) {
    super(x, y, w, h, 'DOOR');
  }
  canInteract(player) {
    if (!this.interactable) return false;
    const gap = 22;
    return player.x + player.w >= this.x - gap &&
           player.x             <= this.x + this.w + gap &&
           player.y + player.h >= this.y - gap &&
           player.y             <= this.y + this.h + gap;
  }
  _draw(ctx) {}
  onInteract(player, game) {
    if (!game.room.doorUnlocked) {
      game.showMessage('ACCESS DENIED  —  ENTER PIN AT TERMINAL');
    }
  }
}

// ── Poster ────────────────────────────────────────────────────────────────────
class Poster extends GameObject {
  constructor(x, y, w, h, title, content) {
    super(x, y, w, h, 'READ');
    this.title = title;
    this.content = content;
  }
  _draw(ctx) {
    ctx.fillStyle = '#131308';
    ctx.fillRect(this.x, this.y, this.w, this.h);
    ctx.strokeStyle = '#2c2c14';
    ctx.lineWidth = 1;
    ctx.strokeRect(this.x + 0.5, this.y + 0.5, this.w - 1, this.h - 1);
    ctx.fillStyle = '#48461e';
    const rows = Math.floor((this.h - 4) / 4);
    for (let i = 0; i < rows; i++) {
      const lineW = (i === 0 ? 0.65 : 0.45) * (this.w - 6);
      ctx.fillRect(this.x + 3, this.y + 3 + i * 4, lineW, 2);
    }
    ctx.fillStyle = '#2a2810';
    ctx.fillRect(this.x, this.y, 4, 4);
    ctx.fillRect(this.x + this.w - 4, this.y, 4, 4);
    ctx.fillRect(this.x, this.y + this.h - 4, 4, 4);
    ctx.fillRect(this.x + this.w - 4, this.y + this.h - 4, 4, 4);
  }
  onInteract(player, game) {
    game.showMessage(this.content);
  }
}

// ── FloorCoin ─────────────────────────────────────────────────────────────────
class FloorCoin extends GameObject {
  constructor(x, y) {
    super(x, y, 8, 8, 'QUARTER');
    this.solid = false;
    this.collected = false;
  }
  canInteract(player) { return false; }
  canAutoCollect(player) {
    if (this.collected) return false;
    return rectsOverlap(player.x, player.y, player.w, player.h, this.x, this.y, this.w, this.h);
  }
  draw(ctx, player) {
    if (this.collected) return;
    super.draw(ctx, player);
  }
  _draw(ctx) {
    ctx.fillStyle = '#c8b450';
    ctx.beginPath();
    ctx.arc(this.cx, this.cy, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#907030';
    ctx.lineWidth = 0.5;
    ctx.stroke();
    ctx.fillStyle = '#e8d070';
    ctx.beginPath();
    ctx.arc(this.cx - 1, this.cy - 1, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  onInteract(player, game) {
    this.collected = true;
    game.inventory.quarters++;
    game.audio.itemPickup();
    game.showMessage('QUARTER  —  ' + game.inventory.quarters + ' ROUND' + (game.inventory.quarters !== 1 ? 'S' : '') + ' TOTAL', 'found a quarter');
  }
}

// ── Medical Bed ───────────────────────────────────────────────────────────────
class MedBed extends GameObject {
  constructor(x, y) {
    super(x, y, 60, 44, 'MED-BED');
    this.solid = true;
    this.interactable = false;
  }
  _draw(ctx) {
    // Frame
    ctx.fillStyle = '#202824';
    ctx.fillRect(this.x, this.y, this.w, this.h);
    // Mattress
    ctx.fillStyle = '#a8b0a4';
    ctx.fillRect(this.x + 3, this.y + 4, this.w - 6, this.h - 8);
    // Pillow
    ctx.fillStyle = '#c8d0c4';
    ctx.fillRect(this.x + 4, this.y + 5, this.w - 8, 12);
    ctx.strokeStyle = '#a0a898';
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(this.x + 4, this.y + 11);
    ctx.lineTo(this.x + this.w - 4, this.y + 11);
    ctx.stroke();
    // Side rails
    ctx.strokeStyle = '#181e1c';
    ctx.lineWidth = 1;
    ctx.strokeRect(this.x + 2, this.y + 2, this.w - 4, this.h - 4);
    // Wheels
    ctx.fillStyle = '#151a18';
    ctx.fillRect(this.x + 4, this.y + this.h - 5, 8, 4);
    ctx.fillRect(this.x + this.w - 12, this.y + this.h - 5, 8, 4);
  }
}

// ── EKG Monitor ───────────────────────────────────────────────────────────────
class EKGMonitor extends GameObject {
  constructor(x, y) {
    super(x, y, 18, 30, 'EKG');
    this.solid = true;
    this.interactable = false;
    this.destructible = true;
    this._tick = 0;
  }
  _draw(ctx) {
    this._tick++;
    // Housing
    ctx.fillStyle = this.destroyed ? '#080808' : '#0c1410';
    ctx.fillRect(this.x, this.y, this.w, this.h);
    ctx.strokeStyle = this.destroyed ? '#1a1a1a' : '#1e2c1e';
    ctx.lineWidth = 1;
    ctx.strokeRect(this.x + 0.5, this.y + 0.5, this.w - 1, this.h - 1);

    if (this.destroyed) {
      // Smashed dark screen
      ctx.fillStyle = '#0a0a0a';
      ctx.fillRect(this.x + 2, this.y + 2, this.w - 4, 18);
      // Crack lines
      ctx.strokeStyle = '#333';
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(this.x + 4, this.y + 2);
      ctx.lineTo(this.x + 10, this.y + 10);
      ctx.lineTo(this.x + 7,  this.y + 18);
      ctx.moveTo(this.x + 10, this.y + 10);
      ctx.lineTo(this.x + 16, this.y + 14);
      ctx.stroke();
      // Dead LED
      ctx.fillStyle = '#220000';
      ctx.beginPath();
      ctx.arc(this.x + this.w - 4, this.y + 23, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1a1a14';
      ctx.font = '4px monospace';
      ctx.fillText('EKG', this.x + 3, this.y + 28);
      return;
    }

    // Screen
    ctx.fillStyle = '#040d05';
    ctx.fillRect(this.x + 2, this.y + 2, this.w - 4, 18);
    // EKG line — animated
    const sx = this.x + 2, sy = this.y + 11;
    const phase = (this._tick * 0.8) % 14;
    ctx.save();
    ctx.beginPath();
    ctx.rect(this.x + 2, this.y + 2, this.w - 4, 18);
    ctx.clip();
    ctx.strokeStyle = '#00ff44';
    ctx.lineWidth = 0.5;
    for (let rep = -1; rep <= 2; rep++) {
      const ox = sx + rep * 14 - phase;
      ctx.beginPath();
      ctx.moveTo(ox,     sy + 2);
      ctx.lineTo(ox + 3, sy + 2);
      ctx.lineTo(ox + 4, sy - 4);
      ctx.lineTo(ox + 5, sy + 6);
      ctx.lineTo(ox + 6, sy - 1);
      ctx.lineTo(ox + 8, sy + 2);
      ctx.lineTo(ox + 14, sy + 2);
      ctx.stroke();
    }
    ctx.restore();
    // Status LED
    ctx.fillStyle = '#00cc44';
    ctx.beginPath();
    ctx.arc(this.x + this.w - 4, this.y + 23, 2, 0, Math.PI * 2);
    ctx.fill();
    // Label
    ctx.fillStyle = '#004418';
    ctx.font = '4px monospace';
    ctx.fillText('EKG', this.x + 3, this.y + 28);
  }
}

// ── Medicine Cabinet ──────────────────────────────────────────────────────────
class MedicineCabinet extends GameObject {
  constructor(x, y) {
    super(x, y, 20, 52, 'CABINET');
    this.solid = true;
    this.interactable = true;
    this.destructible = true;
    this.hasScrews = true;
  }
  _draw(ctx) {
    if (this.destroyed) {
      // Smashed frame — bent/open door
      ctx.fillStyle = '#111614';
      ctx.fillRect(this.x, this.y, this.w, this.h);
      ctx.strokeStyle = '#1e2420';
      ctx.lineWidth = 1;
      ctx.strokeRect(this.x + 0.5, this.y + 0.5, this.w - 1, this.h - 1);
      // Open/hanging door (rotated out)
      ctx.strokeStyle = '#2a3028';
      ctx.lineWidth = 1;
      ctx.strokeRect(this.x + 1, this.y + 2, this.w - 4, this.h / 2 - 2);
      // Empty interior dark
      ctx.fillStyle = '#080a08';
      ctx.fillRect(this.x + 2, this.y + 3, this.w - 5, this.h / 2 - 4);
      // Bent cross remnant
      ctx.strokeStyle = '#441010';
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(this.cx - 1, this.y + 6); ctx.lineTo(this.cx, this.y + 13);
      ctx.moveTo(this.cx - 3, this.y + 9); ctx.lineTo(this.cx + 2, this.y + 10);
      ctx.stroke();
      // Debris scratch marks
      ctx.strokeStyle = '#1a1a18';
      ctx.beginPath();
      ctx.moveTo(this.x + 3, this.y + this.h - 14); ctx.lineTo(this.x + 14, this.y + this.h - 8);
      ctx.moveTo(this.x + 5, this.y + this.h - 10); ctx.lineTo(this.x + 16, this.y + this.h - 16);
      ctx.stroke();
      return;
    }

    ctx.fillStyle = '#1a1e1c';
    ctx.fillRect(this.x, this.y, this.w, this.h);
    ctx.strokeStyle = '#2c3430';
    ctx.lineWidth = 1;
    ctx.strokeRect(this.x + 0.5, this.y + 0.5, this.w - 1, this.h - 1);
    // Door seam
    ctx.strokeStyle = '#121614';
    ctx.beginPath();
    ctx.moveTo(this.x + 2, this.y + this.h / 2);
    ctx.lineTo(this.x + this.w - 2, this.y + this.h / 2);
    ctx.stroke();
    // Medical cross
    ctx.fillStyle = '#992020';
    ctx.fillRect(this.cx - 1, this.y + 8, 2, 8);
    ctx.fillRect(this.cx - 3, this.y + 11, 6, 2);
    // Handle
    ctx.fillStyle = '#3a4038';
    ctx.fillRect(this.cx - 2, this.y + this.h / 2 - 3, 4, 6);
    // Lock dot
    ctx.fillStyle = '#505850';
    ctx.beginPath();
    ctx.arc(this.cx, this.y + this.h / 2 + 7, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  onInteract(player, game) {
    if (!this.destroyed) {
      game.showMessage('MEDICINE CABINET — LOCKED / NO ACCESS');
    }
  }
}

// ── Desk ─────────────────────────────────────────────────────────────────────
class Desk extends GameObject {
  constructor(x, y) {
    super(x, y, 62, 36, 'DESK');
    this.solid = true;
    this.interactable = false;
  }
  _draw(ctx) {
    ctx.fillStyle = '#2a1e10';
    ctx.fillRect(this.x, this.y, this.w, this.h);
    ctx.strokeStyle = '#3a2a18';
    ctx.lineWidth = 0.5;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(this.x + 4 + i * 18, this.y + 2);
      ctx.lineTo(this.x + 4 + i * 18, this.y + this.h - 2);
      ctx.stroke();
    }
    // Papers
    ctx.fillStyle = '#d8d4c0';
    ctx.fillRect(this.x + 6, this.y + 4, 22, 16);
    ctx.strokeStyle = '#b0ac9c';
    ctx.lineWidth = 0.5;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(this.x + 8, this.y + 7 + i * 4);
      ctx.lineTo(this.x + 26, this.y + 7 + i * 4);
      ctx.stroke();
    }
    // Monitor base
    ctx.fillStyle = '#1a1e1c';
    ctx.fillRect(this.x + 36, this.y + 6, 18, 16);
    ctx.fillStyle = '#0a1810';
    ctx.fillRect(this.x + 38, this.y + 8, 14, 10);
    ctx.fillStyle = 'rgba(0,180,60,0.2)';
    ctx.fillRect(this.x + 38, this.y + 8, 14, 10);
  }
}

// ── FilingCabinet ─────────────────────────────────────────────────────────────
class FilingCabinet extends GameObject {
  constructor(x, y) {
    super(x, y, 22, 44, 'CABINET');
    this.solid = true;
    this.interactable = true;
  }
  _draw(ctx) {
    ctx.fillStyle = '#2e3430';
    ctx.fillRect(this.x, this.y, this.w, this.h);
    ctx.strokeStyle = '#1e2420';
    ctx.lineWidth = 1;
    ctx.strokeRect(this.x + 0.5, this.y + 0.5, this.w - 1, this.h - 1);
    for (let i = 0; i < 3; i++) {
      const dy = this.y + 4 + i * 13;
      ctx.fillStyle = '#232824';
      ctx.fillRect(this.x + 2, dy, this.w - 4, 11);
      ctx.fillStyle = '#4a504c';
      ctx.fillRect(this.cx - 5, dy + 4, 10, 3);
      // Lock dot
      ctx.fillStyle = '#3a3030';
      ctx.beginPath(); ctx.arc(this.cx, dy + 2.5, 1.5, 0, Math.PI * 2); ctx.fill();
    }
  }
  onInteract(player, game) {
    game.showMessage('FILING CABINET — LOCKED');
  }
}

// ── Crowbar ───────────────────────────────────────────────────────────────────
class Crowbar extends GameObject {
  constructor(x, y) {
    super(x, y, 38, 8, 'CROWBAR');
    this.solid = false;
    this.taken = false;
  }
  canInteract(player) {
    if (this.taken) return false;
    return super.canInteract(player);
  }
  draw(ctx, player) {
    if (this.taken) return;
    super.draw(ctx, player);
  }
  _draw(ctx) {
    ctx.strokeStyle = '#4a4a58';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(this.x + 4, this.cy);
    ctx.lineTo(this.x + this.w - 6, this.cy);
    ctx.stroke();
    // Bent hook at right
    ctx.beginPath();
    ctx.moveTo(this.x + this.w - 6, this.cy);
    ctx.lineTo(this.x + this.w, this.cy - 4);
    ctx.stroke();
    // Flat pry end at left
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(this.x, this.cy + 2);
    ctx.lineTo(this.x + 6, this.cy);
    ctx.stroke();
    ctx.lineCap = 'butt';
  }
  onInteract(player, game) {
    this.taken = true;
    player.hasCrowbar = true;
    player.activeTool = 'crowbar';
    game.audio.itemPickup();
    game.showMessage('FOUND: CROWBAR', 'found a crowbar');
  }
}

// ── Crate ─────────────────────────────────────────────────────────────────────
class Crate extends GameObject {
  constructor(x, y, w, h, canBreak = false) {
    super(x, y, w, h, 'CRATE');
    this.solid = true;
    this.canBreak = canBreak;
    this.broken = false;
    this.number = String(100000 + Math.floor(Math.random() * 900000));
  }
  canInteract(player) {
    if (this.broken || !this.canBreak) return false;
    return super.canInteract(player);
  }
  onInteract(player, game) {
    if (!player.hasCrowbar) {
      game.showMessage('CRATE SEALED — NEED CROWBAR', 'need a crowbar');
      return;
    }
    this.broken = true;
    this.solid = false;
    game.audio.crateBreak();
    this._spawnContents(game);
    game.showMessage('CRATE OPENED', 'crate opened');
  }
  _spawnContents(game) {
    const roll = Math.random();
    if (roll < 0.35) {
      return;
    } else if (roll < 0.62) {
      const count = 1 + Math.floor(Math.random() * 3);
      for (let i = 0; i < count; i++) {
        const ox = Math.round((Math.random() - 0.5) * 16);
        game.objects.push(new FloorCoin(Math.round(this.cx + ox - 4), Math.round(this.cy + 18 - 4)));
      }
    } else if (roll < 0.82) {
      const types = ['gauze', 'bandaid', 'pills'];
      const type = types[Math.floor(Math.random() * types.length)];
      game.objects.push(new FloorMedical(Math.round(this.cx - 7), Math.round(this.cy + 18 - 3), type));
    } else {
      for (let i = 0; i < 5; i++) {
        const ox = (i - 2) * 12;
        game.objects.push(new FloorCoin(Math.round(this.cx + ox - 4), Math.round(this.cy + 18 - 4)));
      }
    }
  }
  _draw(ctx) {
    if (this.broken) {
      ctx.fillStyle = '#100a04';
      ctx.fillRect(this.x, this.y, this.w, this.h);
      ctx.strokeStyle = '#1a1008';
      ctx.lineWidth = 1;
      ctx.strokeRect(this.x + 0.5, this.y + 0.5, this.w - 1, this.h - 1);
      ctx.strokeStyle = '#3a2010';
      ctx.lineWidth = 0.5;
      [[0.15, 0.1, 0.55, 0.7], [0.4, 0.2, 0.85, 0.8], [0.65, 0.1, 0.3, 0.9]].forEach(([x1r, y1r, x2r, y2r]) => {
        ctx.beginPath();
        ctx.moveTo(this.x + x1r * this.w, this.y + y1r * this.h);
        ctx.lineTo(this.x + x2r * this.w, this.y + y2r * this.h);
        ctx.stroke();
      });
    } else {
      ctx.fillStyle = this.canBreak ? '#4a3018' : '#352208';
      ctx.fillRect(this.x, this.y, this.w, this.h);
      ctx.strokeStyle = '#1a1008';
      ctx.lineWidth = 1;
      ctx.strokeRect(this.x + 0.5, this.y + 0.5, this.w - 1, this.h - 1);
      // Horizontal grain lines
      ctx.strokeStyle = '#5a4020';
      ctx.lineWidth = 0.5;
      const grainCount = this.h > 34 ? 3 : 2;
      for (let i = 1; i <= grainCount; i++) {
        const gy = this.y + Math.round((this.h * i) / (grainCount + 1));
        ctx.beginPath();
        ctx.moveTo(this.x + 3, gy);
        ctx.lineTo(this.x + this.w - 3, gy);
        ctx.stroke();
      }
      // Corner metal brackets
      ctx.strokeStyle = '#181008';
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'square';
      const bSize = 5;
      [[this.x + 2, this.y + 2, 1, 1], [this.x + this.w - 2, this.y + 2, -1, 1],
       [this.x + 2, this.y + this.h - 2, 1, -1], [this.x + this.w - 2, this.y + this.h - 2, -1, -1]].forEach(([bx, by, sx, sy]) => {
        ctx.beginPath();
        ctx.moveTo(bx, by + sy * bSize);
        ctx.lineTo(bx, by);
        ctx.lineTo(bx + sx * bSize, by);
        ctx.stroke();
      });
      ctx.lineCap = 'butt';
      // 6-digit number
      const fontSize = Math.max(6, Math.min(8, Math.floor(this.w / 7)));
      ctx.fillStyle = '#000000';
      ctx.font = fontSize + 'px monospace';
      const tw = ctx.measureText(this.number).width;
      ctx.fillText(this.number, this.cx - tw / 2, this.cy + fontSize / 2 - 1);
    }
  }
}

// ── Floor Medical Supplies ────────────────────────────────────────────────────
class FloorMedical extends GameObject {
  constructor(x, y, type) {
    const sizes = { gauze: [14, 10], bandaid: [12, 6], pills: [20, 14] };
    const [w, h] = sizes[type] || [10, 10];
    super(x, y, w, h, type.toUpperCase());
    this.type = type; // 'gauze' | 'bandaid' | 'pills'
    this.solid = false;
    this.collected = false;
  }

  canInteract(player) {
    if (this.collected) return false;
    return super.canInteract(player);
  }

  draw(ctx, player) {
    if (this.collected) return;
    super.draw(ctx, player);
  }

  _draw(ctx) {
    if (this.type === 'gauze') {
      // Rolled gauze — cream ellipse with roll spiral
      ctx.fillStyle = '#ddd8c8';
      ctx.beginPath();
      ctx.ellipse(this.cx, this.cy, 7, 5, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#bab4a0';
      ctx.lineWidth = 0.5;
      ctx.stroke();
      ctx.strokeStyle = '#c8c2ae';
      ctx.beginPath();
      ctx.ellipse(this.cx, this.cy, 4, 3, 0.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(this.cx, this.cy, 1.5, 1.2, 0.2, 0, Math.PI * 2);
      ctx.stroke();
      // Tail strip
      ctx.strokeStyle = '#c8c2ae';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(this.cx + 5, this.cy - 2);
      ctx.lineTo(this.cx + 11, this.cy - 5);
      ctx.stroke();

    } else if (this.type === 'bandaid') {
      // Tan strip with gauze pad
      ctx.fillStyle = '#c09850';
      ctx.fillRect(this.x, this.y, this.w, this.h);
      // Center pad
      ctx.fillStyle = '#e8d8a0';
      ctx.fillRect(this.x + 3, this.y + 1, this.w - 6, this.h - 2);
      // Pad texture lines
      ctx.strokeStyle = '#d0c080';
      ctx.lineWidth = 0.4;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(this.x + 4, this.y + 2 + i * 1.2);
        ctx.lineTo(this.x + this.w - 4, this.y + 2 + i * 1.2);
        ctx.stroke();
      }
      // End tabs (darker)
      ctx.fillStyle = '#a07838';
      ctx.fillRect(this.x, this.y, 3, this.h);
      ctx.fillRect(this.x + this.w - 3, this.y, 3, this.h);

    } else if (this.type === 'pills') {
      // Scattered acetaminophen tablets — white/cream ovals
      const offsets = [[-7,-4],[0,-5],[7,-3],[-4,2],[4,3],[-8,4],[2,5],[-2,-1]];
      offsets.forEach(([ox, oy]) => {
        ctx.fillStyle = '#e8e4d8';
        ctx.beginPath();
        ctx.ellipse(this.cx + ox, this.cy + oy, 2.8, 1.6, ox * 0.12, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#c8c4b4';
        ctx.lineWidth = 0.3;
        ctx.stroke();
        // Tablet score line
        ctx.beginPath();
        ctx.moveTo(this.cx + ox - 1.5, this.cy + oy);
        ctx.lineTo(this.cx + ox + 1.5, this.cy + oy);
        ctx.stroke();
      });
    }
  }

  onInteract(player, game) {
    this.collected = true;
    if (!game.inventory.medSupplies) game.inventory.medSupplies = [];
    game.inventory.medSupplies.push(this.type);
    game.audio.itemPickup();
    if (this.type === 'gauze') {
      game.showMessage('MEDICAL GAUZE', 'found medical gauze');
    } else if (this.type === 'bandaid') {
      game.showMessage('ADHESIVE BANDAGE', 'found a bandage');
    } else if (this.type === 'pills') {
      game.showMessage('ACETAMINOPHEN  —  20 TABLETS', 'found acetaminophen, twenty tablets');
    }
  }
}

// ── Telephone ─────────────────────────────────────────────────────────────────
class Telephone extends GameObject {
  constructor(x, y) {
    super(x, y, 28, 40, 'TELEPHONE');
    this.solid = true;
    this.hasScrews = true;
  }
  _draw(ctx) {
    // Body
    ctx.fillStyle = '#181e18';
    ctx.fillRect(this.x, this.y, this.w, this.h);
    ctx.strokeStyle = '#263026';
    ctx.lineWidth = 1;
    ctx.strokeRect(this.x + 0.5, this.y + 0.5, this.w - 1, this.h - 1);

    // Handset icon
    ctx.strokeStyle = '#2e3c2e';
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(this.x + 7, this.y + 7, 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(this.x + 7, this.y + 10);
    ctx.lineTo(this.x + 12, this.y + 17);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(this.x + 13, this.y + 18, 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineCap = 'butt';

    // Keypad dots (3×4 grid on right side)
    ctx.fillStyle = '#2a3828';
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 3; col++) {
        if (row === 3 && col !== 1) continue; // only center in bottom row
        ctx.fillRect(this.x + 17 + col * 4, this.y + 7 + row * 5, 2, 2);
      }
    }

    // Status LED
    ctx.fillStyle = '#004400';
    ctx.beginPath();
    ctx.arc(this.x + this.w - 5, this.y + 5, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  onInteract(player, game) {
    game.ui.openTelephone(game);
  }
}

// ── Security Camera ───────────────────────────────────────────────────────────
class SecurityCamera {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.angle = Math.PI / 2;
    this.targetAngle = Math.PI / 2;
    this.fallen   = false;
    this.fallX    = 0;
    this.fallY    = 0;
    this.pickedUp = false;
  }

  canInteract(player) { return false; }
  canAutoCollect(player) {
    if (!this.fallen || this.pickedUp) return false;
    const dx = Math.abs(player.cx - this.fallX);
    const dy = Math.abs(player.cy - this.fallY);
    return dx < 40 && dy < 40;
  }

  onInteract(player, game) {
    this.pickedUp = true;
    game.inventory.cameras++;
    game.audio.itemPickup();
    game.showMessage('SECURITY CAMERA COLLECTED', 'camera collected');
  }

  update(player) {
    if (this.fallen) return;
    this.targetAngle = Math.atan2(player.cy - this.y, player.cx - this.x);
    let diff = this.targetAngle - this.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.angle += diff * 0.025;
  }

  draw(ctx, player) {
    if (this.pickedUp) return;

    if (this.fallen) {
      this._drawFallen(ctx);
      return;
    }

    ctx.save();
    ctx.translate(this.x, this.y);

    const coneLen = 150;
    const halfAngle = 0.38;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, coneLen, this.angle - halfAngle, this.angle + halfAngle);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,30,20,0.07)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,40,20,0.18)';
    ctx.lineWidth = 0.5;
    ctx.stroke();

    ctx.rotate(this.angle);
    ctx.fillStyle = '#2a1a1a';
    ctx.fillRect(-6, -5, 12, 9);
    ctx.fillStyle = '#4a1a1a';
    ctx.fillRect(4, -3, 7, 5);
    ctx.fillStyle = '#ff2200';
    ctx.beginPath();
    ctx.arc(10, -0.5, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,60,0,0.5)';
    ctx.beginPath();
    ctx.arc(10, -0.5, 1.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawFallen(ctx) {
    ctx.save();
    ctx.translate(this.fallX, this.fallY);
    ctx.rotate(0.4);
    // Flat camera body
    ctx.fillStyle = '#2a1a1a';
    ctx.fillRect(-8, -4, 16, 8);
    ctx.fillStyle = '#4a1a1a';
    ctx.fillRect(6, -2, 6, 4);
    // Broken lens
    ctx.fillStyle = '#661100';
    ctx.beginPath();
    ctx.arc(10, 0, 2.5, 0, Math.PI * 2);
    ctx.fill();
    // Cracked screen hint
    ctx.strokeStyle = '#ff4400';
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(10, -1); ctx.lineTo(12, 1);
    ctx.moveTo(10, 1);  ctx.lineTo(8, -1);
    ctx.stroke();
    ctx.restore();
  }
}
