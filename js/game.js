class Game {
  constructor() {
    this.canvas = document.getElementById('gameCanvas');
    this.ctx = this.canvas.getContext('2d');
    this.W = 800;
    this.H = 600;

    this.canvas.width = this.W;
    this.canvas.height = this.H;
    this.ctx.imageSmoothingEnabled = false;

    this.input = new Input();
    this.room = new Room();
    this.ui = new UI();
    this.audio = new GameAudio();
    this.speech = new GameSpeech();
    this.flashlight = new Flashlight(this.W, this.H);

    const { x: rx, y: ry, w: rw, wt } = this.room;

    this.player = new Player(rx + wt + 36, ry + wt + 40);
    this.player.facingAngle = Math.PI / 2;

    this.inventory = { quarters: 0, cameras: 0, medSupplies: [] };
    this.projectiles = [];
    this.mouseX = 0;
    this.mouseY = 0;
    this.isAiming = false;
    this._detectorBeepTimer = 0;

    // Furniture
    this.bed     = new Bed(rx + wt + 18, ry + wt + 18);
    this.dresser = new Dresser(rx + wt + 80, ry + wt + 18);
    // Terminal: wall-mounted on right wall above door, not blocking passage
    this.terminal = new Terminal(rx + rw - wt - 30, this.room.doorY - 160);
    this.door     = new Door(this.room.doorX, this.room.doorY, this.room.doorW, this.room.doorH);

    this.poster1 = new Poster(
      rx + 180, ry + wt + 1, 88, 13,
      'Think Safety',
      '"THINK SAFETY"  —  QZ-01 SAFETY NOTICE'
    );
    this.poster2 = new Poster(
      rx + 380, ry + this.room.h - wt - 14, 148, 13,
      '1. Think  2. Observe  3. Be Safe  4. Follow Thru',
      '1. THINK  2. OBSERVE  3. BE SAFE  4. FOLLOW THRU!'
    );

    // Telephone: left wall of QZ-01
    this.telephone = new Telephone(rx + wt + 1, ry + wt + 200);

    // Floor coins scattered around the main room
    this.coins = [
      new FloorCoin(rx + 220, ry + 290),
      new FloorCoin(rx + 350, ry + 380),
      new FloorCoin(rx + 130, ry + 340),
      new FloorCoin(rx + 500, ry + 310),
      new FloorCoin(rx + 410, ry + 180),
    ];

    this.cameras = [
      new SecurityCamera(rx + Math.round(rw / 2), ry + wt + 6),
    ];

    this.corridor = new Corridor(
      this.room.doorX, this.room.doorY, this.room.doorW, this.room.doorH
    );

    const corrEnd = this.corridor.x + this.corridor.w;
    this.infirmary = new Infirmary(corrEnd, this.corridor.y, this.corridor.h);
    this.admin     = new Admin(this.infirmary.x, this.infirmary.w, this.corridor.y, this.corridor.h);
    this.warehouse = new Warehouse(this.admin.x, this.admin.w, this.corridor.y, this.corridor.h);

    // Infirmary furniture
    const ix = this.infirmary.innerX;
    const iy = this.infirmary.innerY;
    this.medBed1          = new MedBed(ix + 10, iy + 10);
    this.ekgMon1          = new EKGMonitor(ix + 10 + 60 + 4, iy + 14);
    this.medBed2          = new MedBed(ix + 170, iy + 10);
    this.ekgMon2          = new EKGMonitor(ix + 170 + 60 + 4, iy + 14);
    this.medicineCabinet  = new MedicineCabinet(
      this.infirmary.x + this.infirmary.w - this.infirmary.wt - 20,
      iy + 60
    );

    // Infirmary camera
    this.cameras.push(new SecurityCamera(
      this.infirmary.x + Math.round(this.infirmary.w / 2),
      this.infirmary.y + this.infirmary.wt + 6
    ));

    // Admin camera
    this.cameras.push(new SecurityCamera(
      this.admin.x + Math.round(this.admin.w / 2),
      this.admin.y + this.admin.wt + 6
    ));

    // Warehouse cameras at 30% and 70%
    this.cameras.push(new SecurityCamera(
      this.warehouse.x + Math.round(this.warehouse.w * 0.3),
      this.warehouse.y + this.warehouse.wt + 6
    ));
    this.cameras.push(new SecurityCamera(
      this.warehouse.x + Math.round(this.warehouse.w * 0.7),
      this.warehouse.y + this.warehouse.wt + 6
    ));

    this.objects = [
      this.bed, this.dresser, this.terminal, this.door,
      this.poster1, this.poster2, this.telephone,
      ...this.coins,
      this.medBed1, this.ekgMon1,
      this.medBed2, this.ekgMon2,
      this.medicineCabinet,
      ...this.admin.props,
      ...this.warehouse.crates,
    ];

    this.paused   = false;
    this.wonGame  = false;

    this._firstWarehouseEntry = true;
    this._announcementDelay   = 0;
    this._pendingAnnouncement = null;
    this._doorBumpTimer       = 0;
    this._idleTimer           = 0;
    this._announcementCooldown = 0;

    this._idleAnnouncements = [
      'Attention, Citizen. Productivity metrics for your sector are below acceptable thresholds. Please resume assigned duties immediately.',
      'This is your scheduled wellness reminder. Please maintain hydration levels consistent with facility regulations.',
      'For your safety and the safety of your colleagues, report all suspicious activity to your nearest security terminal.',
      'Reminder: unauthorized access to restricted areas will result in immediate detainment and corrective action.',
      'The Corporation values your continued contribution. Your compliance is noted and appreciated, Citizen.',
      'Scheduled environmental maintenance will commence shortly. Minor atmospheric fluctuations are to be expected. This is normal.',
      'Please ensure all personal items are secured in your assigned locker. Loose items constitute a facility safety violation.',
      'Attention personnel: random compliance audits are in effect. Ensure all documentation is current and visible at all times.',
      'A positive attitude is a productive attitude. Thank you for your service to the Corporation, Citizen.',
      'Reminder: personal communication devices are to remain powered off during all work cycles. Violations will be logged.',
    ];

    // Keyboard: overlays first, then game keys
    document.addEventListener('keydown', e => {
      if (this.ui.settingsOpen) {
        this.ui.handleKey(e.key, this);
        e.preventDefault();
        return;
      }
      if (this.ui.pinPadOpen || this.ui.dresserOpen || this.ui.telephoneOpen) {
        this.ui.handleKey(e.key, this);
        e.preventDefault();
        return;
      }
      if (e.code === 'Escape') { this.isAiming = false; return; }
      if (e.code === 'Tab') {
        e.preventDefault();
        this.ui.inventoryOpen = true;
        this.paused = true;
      }
    });

    // TAB released — close inventory
    document.addEventListener('keyup', e => {
      if (e.code === 'Tab') {
        e.preventDefault();
        this.ui.inventoryOpen = false;
        if (!this.ui.pinPadOpen && !this.ui.dresserOpen && !this.ui.settingsOpen && !this.ui.telephoneOpen) {
          this.paused = false;
        }
      }
    });

    // Mouse tracking (screen space)
    this.canvas.addEventListener('mousemove', e => {
      const rect = this.canvas.getBoundingClientRect();
      this.mouseX = (e.clientX - rect.left) * (this.W / rect.width);
      this.mouseY = (e.clientY - rect.top)  * (this.H / rect.height);
    });

    // Mousedown: cog → settings → overlays → slingshot aim start
    this.canvas.addEventListener('mousedown', e => {
      const rect = this.canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (this.W / rect.width);
      const my = (e.clientY - rect.top)  * (this.H / rect.height);

      if (this.ui.isOnCog(mx, my)) {
        this.ui.settingsOpen ? this.ui.closeSettings(this) : this.ui.openSettings(this);
        return;
      }
      if (this.ui.settingsOpen) {
        this.ui.handleSettingsClick(mx, my, this);
        return;
      }
      if (this.ui.inventoryOpen) {
        this.ui.handleInventoryClick(mx, my, this);
        return;
      }
      if (this.ui.pinPadOpen || this.ui.dresserOpen || this.ui.telephoneOpen) {
        this.ui.handleClick(mx, my, this);
        return;
      }
      if (this.player.activeTool === 'slingshot' && !this.paused) {
        if (this.inventory.quarters <= 0) {
          this.showMessage('NO AMMO  —  FIND QUARTERS');
        } else {
          this.isAiming = true;
        }
      }
    });

    // Mouseup: fire if aiming
    this.canvas.addEventListener('mouseup', () => {
      if (this.isAiming) {
        this.isAiming = false;
        this._fireNow();
      }
    });

    this._loop();
  }

  showMessage(msg, speech) {
    this.ui.message = msg;
    this.ui.messageTimer = 210;
    this.speech.speak(speech !== undefined ? speech : msg);
  }

  _fireNow() {
    if (this.inventory.quarters <= 0) return;
    const camX = Math.round(this.player.cx - this.W / 2);
    const camY = Math.round(this.player.cy - this.H / 2);
    const worldX = this.mouseX + camX;
    const worldY = this.mouseY + camY;
    const dx = worldX - this.player.cx;
    const dy = worldY - this.player.cy;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < 1) return;
    const speed = 7;
    this.projectiles.push(new Projectile(
      this.player.cx, this.player.cy,
      (dx / dist) * speed, (dy / dist) * speed
    ));
    this.inventory.quarters--;
    this.audio.slingshotFire();
  }

  tryInteract() {
    for (const obj of this.objects) {
      if (obj.canInteract && obj.canInteract(this.player)) {
        obj.onInteract(this.player, this);
        return;
      }
    }
    // Check fallen cameras separately (not in objects array)
    for (const cam of this.cameras) {
      if (cam.canInteract && cam.canInteract(this.player)) {
        cam.onInteract(this.player, this);
        return;
      }
    }
  }

  win() {
    this.wonGame = true;
    this.paused  = true;
  }

  _update() {
    this.input.update();
    this.ui.update();

    const prevDoorSlide = this.room.doorSlide;
    this.room.update(this.player.cx, this.player.cy);
    this.corridor.update();
    this.infirmary.update();
    this.admin.update();
    this.warehouse.update();

    if (this.room.doorSlide > 0 && prevDoorSlide === 0) {
      this.audio.doorOpen();
    }

    // Cursor
    const overlayOpen = this.ui.pinPadOpen || this.ui.dresserOpen || this.ui.settingsOpen || this.ui.inventoryOpen || this.ui.telephoneOpen;
    const onCog = this.ui.isOnCog(this.mouseX, this.mouseY);
    this.canvas.style.cursor = (overlayOpen || onCog)
      ? 'pointer'
      : (this.player.activeTool === 'slingshot') ? 'crosshair' : 'default';

    if (this.paused) return;

    // Auto-collect floor items on overlap
    for (const obj of this.objects) {
      if (obj.canAutoCollect && obj.canAutoCollect(this.player)) {
        obj.onInteract(this.player, this);
      }
    }
    // Auto-collect fallen cameras on overlap
    for (const cam of this.cameras) {
      if (cam.canAutoCollect && cam.canAutoCollect(this.player)) {
        const onBed = this.objects.some(o =>
          o instanceof Bed &&
          cam.fallX >= o.x - 4 && cam.fallX <= o.x + o.w + 4 &&
          cam.fallY >= o.y - 4 && cam.fallY <= o.y + o.h + 4
        );
        cam.pickedUp = true;
        this.inventory.cameras++;
        this.audio.itemPickup();
        if (onBed) {
          this.showMessage('SECURITY CAMERA COLLECTED  —  CLIMBED ONTO BED', 'camera retrieved from bed');
        } else {
          this.showMessage('SECURITY CAMERA COLLECTED', 'camera collected');
        }
      }
    }

    // Warehouse entry announcement (first time only)
    if (this._firstWarehouseEntry
        && this.player.cx > this.warehouse.innerX + 50
        && this.player.cy >= this.warehouse.entryY
        && this.player.cy <= this.warehouse.entryY + this.warehouse.entryH) {
      this._firstWarehouseEntry = false;
      this._triggerAnnouncement(
        'Remember, the warehouse is a metal-free environment. Leave any metal objects in your assigned locker before entering, Citizen.'
      );
    }
    if (this._announcementDelay > 0) {
      this._announcementDelay--;
      if (this._announcementDelay === 0 && this._pendingAnnouncement) {
        this.speech.speak(this._pendingAnnouncement);
        this._pendingAnnouncement = null;
      }
    }

    this.player.update(this.input, this.room, this.objects, this.corridor, this.infirmary, this.admin, this.warehouse);

    // Speak when player presses into a locked door
    if (this._doorBumpTimer > 0) {
      this._doorBumpTimer--;
    } else if (!this.room.doorUnlocked) {
      const pr = this.player.x + this.player.w;
      const py = this.player.y;
      const atDoor = pr >= this.door.x - 4 && pr <= this.door.x + 14 &&
                     py + this.player.h > this.door.y && py < this.door.y + this.door.h &&
                     this.input.isDown('KeyD');
      if (atDoor) {
        this._doorBumpTimer = 150;
        this.speech.speak('door locked');
      }
    }

    this.cameras.forEach(c => c.update(this.player));

    const cameraMoving = this.cameras.some(c => {
      if (c.fallen) return false;
      let d = c.targetAngle - c.angle;
      while (d >  Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      return Math.abs(d) > 0.04;
    });
    this.audio.tickCameraPan(cameraMoving);

    if (this.input.justPressed('KeyE')) this.tryInteract();

    const moving = this.input.isDown('KeyW') || this.input.isDown('KeyS') ||
                   this.input.isDown('KeyA') || this.input.isDown('KeyD');
    this.audio.tickFootstep(moving, this.player.crouching);

    if (moving) {
      this._idleTimer = 0;
    } else {
      this._idleTimer++;
      if (this._idleTimer >= 3600 && this._announcementCooldown === 0 && this._announcementDelay === 0) {
        this._idleTimer = 0;
        this._announcementCooldown = 7200;
        const idx = Math.floor(Math.random() * this._idleAnnouncements.length);
        this._triggerAnnouncement(this._idleAnnouncements[idx]);
      }
    }
    if (this._announcementCooldown > 0) this._announcementCooldown--;

    // While aiming, lock player facing toward cursor
    if (this.isAiming) {
      const camX = Math.round(this.player.cx - this.W / 2);
      const camY = Math.round(this.player.cy - this.H / 2);
      const dx = (this.mouseX + camX) - this.player.cx;
      const dy = (this.mouseY + camY) - this.player.cy;
      if (dx * dx + dy * dy > 1) this.player.facingAngle = Math.atan2(dy, dx);
    }

    // Metal detector zone at warehouse entry
    const detX1 = this.warehouse.innerX;
    const detX2 = this.warehouse.innerX + 34;
    const inDetZone = this.player.cx >= detX1 && this.player.cx <= detX2
                   && this.player.cy >= this.warehouse.entryY
                   && this.player.cy <= this.warehouse.entryY + this.warehouse.entryH;
    const hasMetal = this.inventory.quarters > 0 || this.player.hasCrowbar || this.player.hasFlashlight;
    if (inDetZone && hasMetal) {
      this.warehouse.detectorAlarm = true;
      this._detectorBeepTimer++;
      if (this._detectorBeepTimer === 1 || this._detectorBeepTimer % 80 === 1) {
        this.audio.metalDetector();
        if (this._detectorBeepTimer === 1) {
          this.showMessage('⚠  METAL DETECTED', 'metal detected');
        }
      }
    } else {
      this.warehouse.detectorAlarm = false;
      this._detectorBeepTimer = 0;
    }

    // Projectile physics + camera hit detection
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.update();

      // Wall collision — land coin at previous position
      const inWall = this.room.collides(p.x - 2, p.y - 2, 4, 4) ||
                     this.corridor.collides(p.x - 2, p.y - 2, 4, 4) ||
                     this.infirmary.collides(p.x - 2, p.y - 2, 4, 4) ||
                     this.admin.collides(p.x - 2, p.y - 2, 4, 4) ||
                     this.warehouse.collides(p.x - 2, p.y - 2, 4, 4);
      if (inWall) {
        const landX = Math.round(p.x - p.dx);
        const landY = Math.round(p.y - p.dy);
        const coinX = landX - 4, coinY = landY - 4;
        const inSolid = this.objects.some(o => o.solid && rectsOverlap(coinX, coinY, 8, 8, o.x, o.y, o.w, o.h));
        if (!this._isInVent(landX, landY) && !inSolid) {
          this.objects.push(new FloorCoin(coinX, coinY));
        }
        this.projectiles.splice(i, 1);
        continue;
      }

      let hit = false;
      for (const cam of this.cameras) {
        if (cam.fallen) continue;
        const dx = p.x - cam.x, dy = p.y - cam.y;
        if (dx * dx + dy * dy < 16 * 16) {
          cam.fallen = true;
          cam.fallX  = cam.x;
          cam.fallY  = cam.y + 28;
          this.audio.cameraHit();
          hit = true;
          break;
        }
      }

      // Check destructible objects (EKG monitors, medicine cabinet)
      if (!hit) {
        for (const obj of this.objects) {
          if (!obj.destructible || obj.destroyed) continue;
          if (p.x >= obj.x - 4 && p.x <= obj.x + obj.w + 4 &&
              p.y >= obj.y - 4 && p.y <= obj.y + obj.h + 4) {
            obj.destroyed = true;
            obj.interactable = false;
            this.audio.cameraHit();
            if (obj instanceof MedicineCabinet) this._spillMedicineCabinet(obj);
            else this.showMessage('EKG MONITOR DESTROYED', 'EKG monitor destroyed');
            hit = true;
            break;
          }
        }
      }

      if (hit) {
        this.projectiles.splice(i, 1);
      } else if (!p.alive) {
        const coinX = Math.round(p.x - 4), coinY = Math.round(p.y - 4);
        const inSolid = this.objects.some(o => o.solid && rectsOverlap(coinX, coinY, 8, 8, o.x, o.y, o.w, o.h));
        if (!this._isInVent(p.x, p.y) && !inSolid) {
          this.objects.push(new FloorCoin(coinX, coinY));
        }
        this.projectiles.splice(i, 1);
      }
    }
  }

  _isInVent(x, y) {
    const rx = this.room.x + this.room.wt;
    const ry = this.room.y + this.room.wt;
    const rh = this.room.h - this.room.wt * 2;
    const vents = [
      { x: rx + 250, y: ry + rh - 44, w: 44, h: 18 },
      { x: rx + 450, y: ry + rh - 44, w: 44, h: 18 },
    ];
    return vents.some(v => x >= v.x && x <= v.x + v.w && y >= v.y && y <= v.y + v.h);
  }

  _triggerAnnouncement(text) {
    this.audio.announcementChime();
    this._pendingAnnouncement = text;
    this._announcementDelay = 90; // ~1.5s at 60fps, after chime finishes
  }

  _spillMedicineCabinet(cabinet) {
    const cx = cabinet.cx, cy = cabinet.cy;
    // Items scatter left and downward (cabinet is against right wall)
    const spill = [
      { type: 'gauze',   ox: -18, oy: 22 },
      { type: 'bandaid', ox: -30, oy: 30 },
      { type: 'bandaid', ox:  -8, oy: 36 },
      { type: 'pills',   ox: -22, oy: 46 },
    ];
    spill.forEach(({ type, ox, oy }) => {
      const jx = Math.round((Math.random() - 0.5) * 10);
      const jy = Math.round((Math.random() - 0.5) * 8);
      this.objects.push(new FloorMedical(cx + ox + jx, cy + oy + jy, type));
    });
    this.showMessage('CABINET DESTROYED  —  SUPPLIES SPILLED', 'medicine cabinet destroyed. supplies on floor');
  }

  _draw() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.W, this.H);
    ctx.fillStyle = '#060606';
    ctx.fillRect(0, 0, this.W, this.H);

    const camX = Math.round(this.player.cx - this.W / 2);
    const camY = Math.round(this.player.cy - this.H / 2);

    ctx.save();
    ctx.translate(-camX, -camY);

    // Floor → Mid → Objects/Entities → Ceiling
    this.room.drawFloor(ctx);
    this.corridor.drawFloor(ctx);
    this.infirmary.drawFloor(ctx);
    this.admin.drawFloor(ctx);
    this.warehouse.drawFloor(ctx);

    this.room.drawMid(ctx);
    this.corridor.drawMid(ctx);
    this.infirmary.drawMid(ctx);
    this.admin.drawMid(ctx);
    this.warehouse.drawMid(ctx);

    this.objects.forEach(o => o.draw && o.draw(ctx, this.player));
    this.cameras.forEach(c => c.draw(ctx, this.player));
    this.projectiles.forEach(p => p.draw(ctx));
    this.player.draw(ctx);

    // Slingshot reticle + trajectory line while aiming
    if (this.player.activeTool === 'slingshot' && !this.ui.pinPadOpen && !this.ui.dresserOpen && !this.ui.settingsOpen && !this.ui.inventoryOpen) {
      const rWX = this.mouseX + camX;
      const rWY = this.mouseY + camY;

      // Elastic band + trajectory while holding mousedown
      if (this.isAiming) {
        ctx.save();
        ctx.strokeStyle = 'rgba(160,100,30,0.85)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(this.player.cx, this.player.cy);
        ctx.lineTo(rWX, rWY);
        ctx.stroke();
        ctx.setLineDash([]);
        // Coin at target
        ctx.fillStyle = '#d4c070';
        ctx.beginPath(); ctx.arc(rWX, rWY, 4, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#a08030'; ctx.lineWidth = 0.5; ctx.stroke();
        ctx.restore();
      }

      // Crosshair
      ctx.save();
      ctx.strokeStyle = this.isAiming ? 'rgba(255,200,60,0.9)' : 'rgba(0,210,70,0.75)';
      ctx.lineWidth = 1;
      const r = 7, gap = 3, arm = 9;
      ctx.beginPath(); ctx.arc(rWX, rWY, r, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(rWX - (r + gap), rWY); ctx.lineTo(rWX - (r + gap + arm), rWY);
      ctx.moveTo(rWX + (r + gap), rWY); ctx.lineTo(rWX + (r + gap + arm), rWY);
      ctx.moveTo(rWX, rWY - (r + gap)); ctx.lineTo(rWX, rWY - (r + gap + arm));
      ctx.moveTo(rWX, rWY + (r + gap)); ctx.lineTo(rWX, rWY + (r + gap + arm));
      ctx.stroke();
      ctx.restore();
    }

    this.room.drawCeiling(ctx);
    this.corridor.drawCeiling(ctx);
    this.infirmary.drawCeiling(ctx);
    this.admin.drawCeiling(ctx);
    this.warehouse.drawCeiling(ctx);

    ctx.restore();

    this.flashlight.draw(ctx, {
      cx: this.W / 2,
      cy: this.H / 2,
      facingAngle: this.player.facingAngle,
      flashlightOn: this.player.flashlightOn,
    }, this.W, this.H);

    this.ui.draw(ctx, this.W, this.H, this);
  }

  _loop() {
    this._update();
    this._draw();
    requestAnimationFrame(() => this._loop());
  }
}

window.addEventListener('load', () => new Game());
