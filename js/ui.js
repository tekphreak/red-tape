class UI {
  constructor() {
    this.pinPadOpen = false;
    this.pinInput = '';
    this.pinFlash = null;
    this.pinFlashTimer = 0;
    this._correctPin = '1234';
    this.message = '';
    this.messageTimer = 0;

    this.dresserOpen = false;
    // Each slot: { open, item, taken }
    // item: 'slingshot' | 'quarters' | 'flashlight'
    this.dresserSlots = [
      { open: false, item: 'slingshot', taken: false },
      { open: false, item: 'quarters',  taken: false },
      { open: false, item: 'flashlight', taken: false },
    ];

    this.inventoryOpen = false;
    this._invToolRows = [];

    this.telephoneOpen = false;
    this.telephoneInput = '';
    this._telephoneState = 'idle'; // 'idle' | 'result'
    this._telephoneMsg = '';
    this._telephoneTimer = 0;

    this.settingsOpen = false;
    this.settings = { sfxEnabled: true, speechEnabled: true, hintsEnabled: true };
  }

  update() {
    if (this.pinFlashTimer > 0) {
      this.pinFlashTimer--;
      if (this.pinFlashTimer === 0) this.pinFlash = null;
    }
    if (this.messageTimer > 0) this.messageTimer--;
    if (this._telephoneTimer > 0) {
      this._telephoneTimer--;
      if (this._telephoneTimer === 0 && this._telephoneState === 'result') {
        this._telephoneState = 'idle';
        this.telephoneInput = '';
        this._telephoneMsg = '';
      }
    }
  }

  openTelephone(game) {
    this.telephoneOpen = true;
    this.telephoneInput = '';
    this._telephoneState = 'idle';
    this._telephoneMsg = '';
    this._telephoneTimer = 0;
    game.paused = true;
  }

  closeTelephone(game) {
    this.telephoneOpen = false;
    this._telephoneState = 'idle';
    this.telephoneInput = '';
    this._telephoneMsg = '';
    this._telephoneTimer = 0;
    game.paused = false;
  }

  _telephoneDigit(digit, game) {
    if (this._telephoneState !== 'idle') return;
    this.telephoneInput += digit;
    game.audio.pinDigit();
    const n = this.telephoneInput;
    if (n === '911' || n === '999') { this._dialComplete(game); return; }
    if (n.length >= 10) this._dialComplete(game);
  }

  _dialComplete(game) {
    const n = this.telephoneInput;
    this._telephoneState = 'result';

    if (n === '911' || n === '999') {
      game.audio.telephoneBusy();
      this._telephoneMsg = 'EMERGENCY — ALL LINES BUSY';
      this._telephoneTimer = 220;
      return;
    }

    if (n.endsWith('8675309')) {
      game.audio.telephoneRing();
      this._telephoneMsg = 'RINGING...';
      this._telephoneTimer = 420;
      const ui = this;
      setTimeout(() => {
        if (ui.telephoneOpen) {
          ui._telephoneMsg = '"HELLO, JENNY SPEAKING.  WHO IS THIS?"';
          game.speech.speakFemale('Hello. Jenny speaking. Who is this?');
        }
      }, 2600);
      return;
    }

    if (n === '8138843965') {
      game.audio.telephoneFastBusy();
      this._telephoneMsg = 'CALL FAILED — LINE UNAVAILABLE';
      this._telephoneTimer = 200;
      return;
    }

    game.audio.telephoneNoService();
    this._telephoneMsg = 'NO ANSWER AT THIS NUMBER';
    this._telephoneTimer = 200;
  }

  _formatPhoneDisplay(input) {
    const d = input.padEnd(10, '·');
    return `(${d.slice(0,3)})  ${d.slice(3,6)}-${d.slice(6,10)}`;
  }

  openPinPad(game, pin = '1234') {
    this.pinPadOpen = true;
    this.pinInput = '';
    this.pinFlash = null;
    this._correctPin = pin;
    game.paused = true;
  }

  closePinPad(game) {
    this.pinPadOpen = false;
    game.paused = false;
  }

  openDresser(game) {
    this.dresserOpen = true;
    game.paused = true;
  }

  closeDresser(game) {
    this.dresserOpen = false;
    game.paused = false;
  }

  openSettings(game) {
    this.settingsOpen = true;
    game.paused = true;
  }

  closeSettings(game) {
    this.settingsOpen = false;
    game.paused = false;
  }

  isOnCog(mx, my) {
    const cx = 800 - 26, cy = 24;
    return (mx - cx) * (mx - cx) + (my - cy) * (my - cy) <= 144;
  }

  handleSettingsClick(mx, my, game) {
    const { sx, sy, sw, sh, closeBtn } = this._settingsLayout(800, 600);
    if (mx >= closeBtn.x && mx <= closeBtn.x + closeBtn.w &&
        my >= closeBtn.y && my <= closeBtn.y + closeBtn.h) {
      this.closeSettings(game); return;
    }
    // Checkbox rows
    const checkRows = [
      { y: sy + 72,  key: 'sfxEnabled',    obj: game.audio,  prop: 'sfxEnabled'    },
      { y: sy + 92,  key: 'speechEnabled', obj: game.speech, prop: 'speechEnabled' },
      { y: sy + 130, key: 'hintsEnabled',  obj: null,        prop: null            },
    ];
    for (const row of checkRows) {
      if (mx >= sx + 14 && mx <= sx + 14 + 12 && my >= row.y - 9 && my <= row.y + 3) {
        this.settings[row.key] = !this.settings[row.key];
        if (row.obj) row.obj[row.prop] = this.settings[row.key];
        return;
      }
    }
    // Voice rows
    const voices = game.speech.getVoiceList();
    const voiceStartY = sy + 168;
    voices.forEach((v, i) => {
      const vy = voiceStartY + i * 18;
      if (mx >= sx + 8 && mx <= sx + sw - 8 && my >= vy - 12 && my <= vy + 4) {
        game.speech.voice = v;
        return;
      }
    });
  }

  handleKey(key, game) {
    if (this.settingsOpen) {
      if (key === 'Escape') this.closeSettings(game);
      return;
    }
    if (this.telephoneOpen) {
      if (key === 'Escape') { this.closeTelephone(game); return; }
      if (this._telephoneState === 'idle' && /^[0-9]$/.test(key)) {
        this._telephoneDigit(key, game);
      }
      return;
    }
    if (this.dresserOpen) {
      if (key === 'Escape') this.closeDresser(game);
      return;
    }
    if (!this.pinPadOpen) return;
    if (key === 'Escape') { this.closePinPad(game); return; }
    if (key === 'Backspace') { this.pinInput = this.pinInput.slice(0, -1); game.audio.pinClear(); return; }
    if (/^[0-9]$/.test(key) && this.pinInput.length < this._correctPin.length) {
      this.pinInput += key;
      game.audio.pinDigit();
      if (this.pinInput.length === this._correctPin.length) this._submit(game);
    }
  }

  handleClick(mx, my, game) {
    if (this.settingsOpen) { this.handleSettingsClick(mx, my, game); return; }
    if (this.telephoneOpen) { this._handleTelephoneClick(mx, my, game); return; }
    if (this.dresserOpen) { this._handleDresserClick(mx, my, game); return; }
    if (!this.pinPadOpen) return;
    const { px, py, pw, btnW, btnH, btnGap, btnStartX, btnStartY, closeBtn } = this._layout(800, 600);
    if (mx >= closeBtn.x && mx <= closeBtn.x + closeBtn.w &&
        my >= closeBtn.y && my <= closeBtn.y + closeBtn.h) {
      this.closePinPad(game); return;
    }
    const nums = ['1','2','3','4','5','6','7','8','9','','0',''];
    nums.forEach((n, i) => {
      if (!n) return;
      const col = i % 3, row = Math.floor(i / 3);
      const bx = btnStartX + col * (btnW + btnGap);
      const by = btnStartY + row * (btnH + btnGap);
      if (mx >= bx && mx <= bx + btnW && my >= by && my <= by + btnH) {
        if (this.pinInput.length < this._correctPin.length) {
          this.pinInput += n;
          game.audio.pinDigit();
          if (this.pinInput.length === this._correctPin.length) this._submit(game);
        }
      }
    });
  }

  _handleDresserClick(mx, my, game) {
    const { dpx, dpy, dpw, dCloseBtn, drawerRects } = this._dresserLayout(800, 600);
    if (mx >= dCloseBtn.x && mx <= dCloseBtn.x + dCloseBtn.w &&
        my >= dCloseBtn.y && my <= dCloseBtn.y + dCloseBtn.h) {
      this.closeDresser(game); return;
    }
    drawerRects.forEach((dr, i) => {
      if (!(mx >= dr.x && mx <= dr.x + dr.w && my >= dr.y && my <= dr.y + dr.h)) return;
      const slot = this.dresserSlots[i];
      if (!slot.open) {
        slot.open = true; // open drawer
      } else if (slot.open && !slot.taken) {
        // Click open drawer with item → take item (drawer stays open, dresser stays open)
        switch (slot.item) {
          case 'slingshot':
            game.player.hasSlingshot = true;
            game.player.activeTool = 'slingshot';
            game.showMessage('FOUND: SLINGSHOT  —  LEFT CLICK TO FIRE', 'found a slingshot');
            break;
          case 'quarters':
            game.inventory.quarters += 5;
            game.showMessage('FOUND: 5 QUARTERS  —  USE AS SLINGSHOT AMMO', 'found five quarters');
            break;
          case 'flashlight':
            game.player.hasFlashlight = true;
            game.dresser.flashlightTaken = true;
            game.showMessage('FOUND: EMERGENCY FLASHLIGHT  —  PRESS [F] TO TOGGLE', 'found a flashlight');
            break;
        }
        slot.taken = true;
        game.audio.itemPickup();
        // dresser remains open — player must close it manually (ESC)
      } else {
        slot.open = false; // close empty/taken drawer
      }
    });
  }

  _submit(game) {
    if (this.pinInput === this._correctPin) {
      game.room.doorUnlocked = true;
      game.audio.pinSuccess();
      this.closePinPad(game);
      game.showMessage('ACCESS GRANTED', 'Pin accepted.');
    } else {
      this.pinFlash = 'red';
      this.pinFlashTimer = 35;
      this.pinInput = '';
      game.audio.pinError();
      game.speech.speak('Access denied');
    }
  }

  _layout(W, H) {
    const pw = 210, ph = 290;
    const px = Math.round((W - pw) / 2);
    const py = Math.round((H - ph) / 2);
    const btnW = 50, btnH = 32, btnGap = 6;
    const btnStartX = px + 18;
    const btnStartY = py + 110;
    const closeBtn = { x: px + pw - 20, y: py + 6, w: 14, h: 14 };
    return { px, py, pw, ph, btnW, btnH, btnGap, btnStartX, btnStartY, closeBtn };
  }

  _dresserLayout(W, H) {
    const dpw = 280, dph = 260;
    const dpx = Math.round((W - dpw) / 2);
    const dpy = Math.round((H - dph) / 2);
    const dCloseBtn = { x: dpx + dpw - 20, y: dpy + 6, w: 14, h: 14 };
    const drawerH = 58, drawerGap = 8;
    const drawerX = dpx + 20, drawerW = dpw - 40;
    const drawerStartY = dpy + 54;
    const drawerRects = [0, 1, 2].map(i => ({
      x: drawerX,
      y: drawerStartY + i * (drawerH + drawerGap),
      w: drawerW,
      h: drawerH,
    }));
    return { dpx, dpy, dpw, dph, dCloseBtn, drawerH, drawerGap, drawerX, drawerW, drawerStartY, drawerRects };
  }

  _settingsLayout(W, H) {
    const sw = 300, sh = 380;
    const sx = Math.round((W - sw) / 2);
    const sy = Math.round((H - sh) / 2);
    const closeBtn = { x: sx + sw - 20, y: sy + 6, w: 14, h: 14 };
    return { sx, sy, sw, sh, closeBtn };
  }

  _drawSettings(ctx, W, H, game) {
    const { sx, sy, sw, sh, closeBtn } = this._settingsLayout(W, H);

    ctx.fillStyle = 'rgba(0,0,0,0.88)';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#0c180c';
    ctx.fillRect(sx, sy, sw, sh);
    ctx.strokeStyle = '#00aa40'; ctx.lineWidth = 1;
    ctx.strokeRect(sx + 0.5, sy + 0.5, sw - 1, sh - 1);
    ctx.strokeStyle = '#004420';
    ctx.strokeRect(sx + 3.5, sy + 3.5, sw - 7, sh - 7);

    // X close
    ctx.fillStyle = '#1a0808';
    ctx.fillRect(closeBtn.x, closeBtn.y, closeBtn.w, closeBtn.h);
    ctx.strokeStyle = '#551111'; ctx.lineWidth = 1;
    ctx.strokeRect(closeBtn.x + 0.5, closeBtn.y + 0.5, closeBtn.w - 1, closeBtn.h - 1);
    const cbcx = closeBtn.x + 7, cbcy = closeBtn.y + 7, cbr = 3.5;
    ctx.strokeStyle = '#ff3333'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(cbcx - cbr, cbcy - cbr); ctx.lineTo(cbcx + cbr, cbcy + cbr); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cbcx + cbr, cbcy - cbr); ctx.lineTo(cbcx - cbr, cbcy + cbr); ctx.stroke();

    ctx.fillStyle = '#00cc44'; ctx.font = 'bold 11px monospace';
    ctx.fillText('SETTINGS', sx + 14, sy + 22);
    ctx.strokeStyle = '#004420'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(sx + 8, sy + 28); ctx.lineTo(sx + sw - 8, sy + 28); ctx.stroke();

    // Helper to draw a checkbox row
    const drawCheck = (label, checked, y) => {
      ctx.fillStyle = '#334428';
      ctx.fillRect(sx + 14, y - 9, 11, 11);
      ctx.strokeStyle = '#00aa40'; ctx.lineWidth = 1;
      ctx.strokeRect(sx + 14.5, y - 8.5, 10, 10);
      if (checked) {
        ctx.strokeStyle = '#00ff46'; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(sx + 16, y - 3); ctx.lineTo(sx + 19, y); ctx.lineTo(sx + 24, y - 7);
        ctx.stroke();
      }
      ctx.fillStyle = checked ? '#00cc44' : '#445a38';
      ctx.font = '9px monospace';
      ctx.fillText(label, sx + 30, y);
    };

    // AUDIO section
    ctx.fillStyle = '#4a7040'; ctx.font = 'bold 8px monospace';
    ctx.fillText('AUDIO', sx + 14, sy + 52);
    ctx.strokeStyle = '#1a3010'; ctx.lineWidth = 0.5;
    ctx.beginPath(); ctx.moveTo(sx + 8, sy + 56); ctx.lineTo(sx + sw - 8, sy + 56); ctx.stroke();

    drawCheck('SOUND EFFECTS', this.settings.sfxEnabled,    sy + 72);
    drawCheck('SPEECH',        this.settings.speechEnabled, sy + 92);

    ctx.strokeStyle = '#1a3010'; ctx.lineWidth = 0.5;
    ctx.beginPath(); ctx.moveTo(sx + 8, sy + 106); ctx.lineTo(sx + sw - 8, sy + 106); ctx.stroke();

    // DISPLAY section
    ctx.fillStyle = '#4a7040'; ctx.font = 'bold 8px monospace';
    ctx.fillText('DISPLAY', sx + 14, sy + 120);
    ctx.strokeStyle = '#1a3010'; ctx.lineWidth = 0.5;
    ctx.beginPath(); ctx.moveTo(sx + 8, sy + 124); ctx.lineTo(sx + sw - 8, sy + 124); ctx.stroke();

    drawCheck('HINTS', this.settings.hintsEnabled, sy + 140);

    ctx.strokeStyle = '#1a3010'; ctx.lineWidth = 0.5;
    ctx.beginPath(); ctx.moveTo(sx + 8, sy + 152); ctx.lineTo(sx + sw - 8, sy + 152); ctx.stroke();

    // VOICE section
    ctx.fillStyle = '#4a7040'; ctx.font = 'bold 8px monospace';
    ctx.fillText('VOICE SELECT', sx + 14, sy + 166);
    ctx.strokeStyle = '#1a3010'; ctx.lineWidth = 0.5;
    ctx.beginPath(); ctx.moveTo(sx + 8, sy + 170); ctx.lineTo(sx + sw - 8, sy + 170); ctx.stroke();

    const voices = game.speech.getVoiceList();
    if (voices.length === 0) {
      ctx.fillStyle = '#334428'; ctx.font = '8px monospace';
      ctx.fillText('NO VOICES LOADED', sx + 14, sy + 188);
    } else {
      voices.forEach((v, i) => {
        const vy = sy + 188 + i * 18;
        const selected = v === game.speech.voice;
        if (selected) {
          ctx.fillStyle = 'rgba(0,180,60,0.1)';
          ctx.fillRect(sx + 8, vy - 12, sw - 16, 16);
        }
        ctx.fillStyle = selected ? '#00ff46' : '#336628';
        ctx.font = selected ? 'bold 8px monospace' : '8px monospace';
        ctx.fillText((selected ? '● ' : '· ') + v.name.slice(0, 32), sx + 14, vy);
      });
    }

    ctx.fillStyle = '#002a10'; ctx.font = '8px monospace';
    ctx.fillText('[ESC] CLOSE', sx + sw - 80, sy + sh - 8);
  }

  draw(ctx, W, H, game) {
    this._drawHUD(ctx, W, H, game);
    if (this.messageTimer > 0) this._drawMessage(ctx, W, H);
    if (this.dresserOpen) this._drawDresser(ctx, W, H, game);
    if (this.pinPadOpen) this._drawPinPad(ctx, W, H);
    if (this.telephoneOpen) this._drawTelephone(ctx, W, H);
    if (this.settingsOpen) this._drawSettings(ctx, W, H, game);
    if (this.inventoryOpen) this._drawInventory(ctx, W, H, game);
    if (game.wonGame) this._drawWin(ctx, W, H);
  }

  _drawHUD(ctx, W, H, game) {
    ctx.save();
    ctx.font = '10px monospace';
    ctx.fillStyle = '#003314';
    ctx.fillText('RED-TAPE  //  QUARANTINE ZONE  QZ-01', 58, 34);

    // Cog / settings button — upper-right
    const cogX = W - 26, cogY = 24, cogR = 9;
    const active = this.settingsOpen;
    ctx.strokeStyle = active ? '#00cc44' : '#2a6030';
    ctx.fillStyle   = active ? '#152e18' : '#0e1c10';
    ctx.lineWidth   = active ? 1.5 : 1;
    // Gear teeth
    ctx.beginPath();
    const teeth = 8;
    for (let i = 0; i < teeth; i++) {
      const a1 = (i / teeth) * Math.PI * 2;
      const a2 = ((i + 0.35) / teeth) * Math.PI * 2;
      const a3 = ((i + 0.65) / teeth) * Math.PI * 2;
      const a4 = ((i + 1) / teeth) * Math.PI * 2;
      const inner = cogR - 3, outer = cogR + 3;
      const pt = (r, a) => [cogX + Math.cos(a) * r, cogY + Math.sin(a) * r];
      if (i === 0) { const [px, py] = pt(inner, a1); ctx.moveTo(px, py); }
      else { const [px, py] = pt(inner, a1); ctx.lineTo(px, py); }
      const [x2, y2] = pt(outer, a2); ctx.lineTo(x2, y2);
      const [x3, y3] = pt(outer, a3); ctx.lineTo(x3, y3);
      const [x4, y4] = pt(inner, a4); ctx.lineTo(x4, y4);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Center hole
    ctx.fillStyle = '#060606';
    ctx.beginPath(); ctx.arc(cogX, cogY, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = active ? '#00cc44' : '#2a6030';
    ctx.lineWidth = 0.8;
    ctx.stroke();

    ctx.restore();
  }

  _drawMessage(ctx, W, H) {
    ctx.save();
    const alpha = Math.min(1, this.messageTimer / 40);
    ctx.globalAlpha = alpha;
    ctx.font = 'bold 11px monospace';
    const tw = ctx.measureText(this.message).width;
    ctx.fillStyle = 'rgba(0,20,8,0.75)';
    ctx.fillRect(W / 2 - tw / 2 - 10, H - 50, tw + 20, 18);
    ctx.fillStyle = '#00ff46';
    ctx.fillText(this.message, W / 2 - tw / 2, H - 37);
    ctx.restore();
  }

  _drawDresser(ctx, W, H, game) {
    const { dpx, dpy, dpw, dph, dCloseBtn, drawerRects } = this._dresserLayout(W, H);

    ctx.fillStyle = 'rgba(0,0,0,0.88)';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#0f140c';
    ctx.fillRect(dpx, dpy, dpw, dph);
    ctx.strokeStyle = '#3a5a30';
    ctx.lineWidth = 1;
    ctx.strokeRect(dpx + 0.5, dpy + 0.5, dpw - 1, dph - 1);
    ctx.strokeStyle = '#1e3018';
    ctx.strokeRect(dpx + 3.5, dpy + 3.5, dpw - 7, dph - 7);

    // X close — upper right
    ctx.fillStyle = '#1a0808';
    ctx.fillRect(dCloseBtn.x, dCloseBtn.y, dCloseBtn.w, dCloseBtn.h);
    ctx.strokeStyle = '#551111'; ctx.lineWidth = 1;
    ctx.strokeRect(dCloseBtn.x + 0.5, dCloseBtn.y + 0.5, dCloseBtn.w - 1, dCloseBtn.h - 1);
    const cbcx = dCloseBtn.x + dCloseBtn.w / 2, cbcy = dCloseBtn.y + dCloseBtn.h / 2, cbr = 3.5;
    ctx.strokeStyle = '#ff3333'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(cbcx - cbr, cbcy - cbr); ctx.lineTo(cbcx + cbr, cbcy + cbr); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cbcx + cbr, cbcy - cbr); ctx.lineTo(cbcx - cbr, cbcy + cbr); ctx.stroke();

    ctx.fillStyle = '#5a9a48'; ctx.font = 'bold 11px monospace';
    ctx.fillText('STORAGE UNIT', dpx + 14, dpy + 22);
    ctx.fillStyle = '#2e5a20'; ctx.font = '9px monospace';
    ctx.fillText('PERSONAL EFFECTS — QZ-01', dpx + 14, dpy + 36);

    drawerRects.forEach((dr, i) => {
      const slot = this.dresserSlots[i];
      if (slot.open) {
        ctx.fillStyle = '#1a1e14';
        ctx.fillRect(dr.x, dr.y, dr.w, dr.h);
        ctx.strokeStyle = '#3a4a28'; ctx.lineWidth = 1;
        ctx.strokeRect(dr.x + 0.5, dr.y + 0.5, dr.w - 1, dr.h - 1);
        ctx.fillStyle = '#090b07';
        ctx.fillRect(dr.x + 4, dr.y + 4, dr.w - 8, dr.h - 8);

        if (!slot.taken) {
          this._drawDrawerItem(ctx, dr, slot.item);
        } else {
          ctx.fillStyle = '#1e2416'; ctx.font = '8px monospace';
          const ew = ctx.measureText('EMPTY').width;
          ctx.fillText('EMPTY', dr.x + (dr.w - ew) / 2, dr.y + dr.h / 2 + 3);
        }
      } else {
        ctx.fillStyle = '#1e2416';
        ctx.fillRect(dr.x, dr.y, dr.w, dr.h);
        ctx.strokeStyle = '#3a4a28'; ctx.lineWidth = 1;
        ctx.strokeRect(dr.x + 0.5, dr.y + 0.5, dr.w - 1, dr.h - 1);
        ctx.fillStyle = '#2a3422';
        ctx.fillRect(dr.x + 2, dr.y + 2, dr.w - 4, 3);
        const pullW = 48, pullX = dr.x + Math.round((dr.w - pullW) / 2), pullY = dr.y + Math.round((dr.h - 6) / 2);
        ctx.fillStyle = '#4a5438';
        ctx.fillRect(pullX, pullY, pullW, 6);
        ctx.strokeStyle = '#2a3018'; ctx.lineWidth = 1;
        ctx.strokeRect(pullX + 0.5, pullY + 0.5, pullW - 1, 5);
        ctx.fillStyle = '#303828';
        ctx.fillRect(pullX + 2, pullY + 1, pullW - 4, 2);
      }
    });
  }

  _drawDrawerItem(ctx, dr, item) {
    const cx = dr.x + Math.round(dr.w / 2), cy = dr.y + Math.round(dr.h / 2);

    if (item === 'slingshot') {
      // Y-fork slingshot
      ctx.strokeStyle = '#5a3010';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx, cy + 14); ctx.lineTo(cx, cy); ctx.stroke();     // handle
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx - 10, cy - 12); ctx.stroke(); // left fork
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + 10, cy - 12); ctx.stroke(); // right fork
      ctx.lineCap = 'butt';
      // Rubber band
      ctx.strokeStyle = '#663300'; ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx - 10, cy - 12); ctx.lineTo(cx, cy - 6); ctx.lineTo(cx + 10, cy - 12);
      ctx.stroke();
      // Hint
      ctx.fillStyle = '#3a6030'; ctx.font = '8px monospace';
      const ht = '[CLICK TO TAKE]', hw = ctx.measureText(ht).width;
      ctx.fillText(ht, dr.x + (dr.w - hw) / 2, dr.y + dr.h - 7);
    }

    if (item === 'quarters') {
      // 5 gold quarter coins scattered
      const positions = [[-22,-8],[-8,-14],[6,-8],[-15,6],[0,9]];
      positions.forEach(([ox, oy]) => {
        ctx.fillStyle = '#c8b450';
        ctx.beginPath(); ctx.arc(cx + ox, cy + oy, 7, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#907030'; ctx.lineWidth = 0.5; ctx.stroke();
        ctx.fillStyle = '#e8d070';
        ctx.beginPath(); ctx.arc(cx + ox - 2, cy + oy - 2, 2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#806020'; ctx.font = '5px monospace';
        ctx.fillText('25¢', cx + ox - 6, cy + oy + 2);
      });
      ctx.fillStyle = '#3a6030'; ctx.font = '8px monospace';
      const ht = '[CLICK TO TAKE]', hw = ctx.measureText(ht).width;
      ctx.fillText(ht, dr.x + (dr.w - hw) / 2, dr.y + dr.h - 7);
    }

    if (item === 'flashlight') {
      const fx = cx - 30, fy = cy - 8;
      ctx.fillStyle = '#3a2c00';
      ctx.fillRect(fx, fy, 34, 16);
      ctx.strokeStyle = '#221a00'; ctx.lineWidth = 1;
      for (let j = 0; j < 4; j++) {
        ctx.beginPath(); ctx.moveTo(fx + 5 + j * 7, fy + 2); ctx.lineTo(fx + 5 + j * 7, fy + 14); ctx.stroke();
      }
      ctx.fillStyle = '#6a5010';
      ctx.fillRect(fx + 30, fy - 3, 20, 22);
      ctx.fillStyle = '#b89020';
      ctx.beginPath(); ctx.arc(fx + 50, fy + 8, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d8eaff';
      ctx.beginPath(); ctx.arc(fx + 50, fy + 8, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.beginPath(); ctx.arc(fx + 48, fy + 6, 2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3a6030'; ctx.font = '8px monospace';
      const ht = '[CLICK TO TAKE]', hw = ctx.measureText(ht).width;
      ctx.fillText(ht, dr.x + (dr.w - hw) / 2, dr.y + dr.h - 7);
    }
  }

  _drawPinPad(ctx, W, H) {
    const { px, py, pw, ph, btnW, btnH, btnGap, btnStartX, btnStartY, closeBtn } = this._layout(W, H);

    ctx.fillStyle = 'rgba(0,0,0,0.88)';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#0c180c';
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = '#00aa40'; ctx.lineWidth = 1;
    ctx.strokeRect(px + 0.5, py + 0.5, pw - 1, ph - 1);
    ctx.strokeStyle = '#004420';
    ctx.strokeRect(px + 3.5, py + 3.5, pw - 7, ph - 7);

    // X — upper right
    ctx.fillStyle = '#1a0808';
    ctx.fillRect(closeBtn.x, closeBtn.y, closeBtn.w, closeBtn.h);
    ctx.strokeStyle = '#551111'; ctx.lineWidth = 1;
    ctx.strokeRect(closeBtn.x + 0.5, closeBtn.y + 0.5, closeBtn.w - 1, closeBtn.h - 1);
    const cx = closeBtn.x + closeBtn.w / 2, cy = closeBtn.y + closeBtn.h / 2, r = 3.5;
    ctx.strokeStyle = '#ff3333'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(cx - r, cy - r); ctx.lineTo(cx + r, cy + r); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + r, cy - r); ctx.lineTo(cx - r, cy + r); ctx.stroke();

    ctx.fillStyle = '#00cc44'; ctx.font = 'bold 11px monospace';
    ctx.fillText('SECURITY TERMINAL', px + 14, py + 22);
    ctx.fillStyle = '#005522'; ctx.font = '9px monospace';
    ctx.fillText('ENTER ACCESS CODE', px + 18, py + 36);

    const pinLen = this._correctPin.length;
    const dispFlash = this.pinFlash === 'red' ? '#3a0808' : '#060f06';
    ctx.fillStyle = dispFlash;
    ctx.fillRect(px + 18, py + 48, pw - 36, 32);
    ctx.strokeStyle = this.pinFlash === 'red' ? '#ff2222' : '#005522'; ctx.lineWidth = 1;
    ctx.strokeRect(px + 18, py + 48, pw - 36, 32);

    ctx.fillStyle = this.pinFlash === 'red' ? '#ff4444' : '#00ff46';
    ctx.font = `bold ${pinLen > 4 ? 15 : 20}px monospace`;
    const slotW = (pw - 36) / pinLen;
    for (let i = 0; i < pinLen; i++) {
      const ch = i < this.pinInput.length ? '●' : '·';
      const tw = ctx.measureText(ch).width;
      ctx.fillText(ch, px + 18 + i * slotW + (slotW - tw) / 2, py + 70);
    }

    const nums = ['1','2','3','4','5','6','7','8','9','','0',''];
    nums.forEach((n, i) => {
      if (!n) return;
      const col = i % 3, row = Math.floor(i / 3);
      const bx = btnStartX + col * (btnW + btnGap);
      const by = btnStartY + row * (btnH + btnGap);
      ctx.fillStyle = '#090f09';
      ctx.fillRect(bx, by, btnW, btnH);
      ctx.strokeStyle = '#004422'; ctx.lineWidth = 1;
      ctx.strokeRect(bx + 0.5, by + 0.5, btnW - 1, btnH - 1);
      ctx.fillStyle = '#00cc44';
      ctx.font = 'bold 11px monospace';
      const tw = ctx.measureText(n).width;
      ctx.fillText(n, bx + (btnW - tw) / 2, by + btnH / 2 + 4);
    });

    ctx.fillStyle = '#003314'; ctx.font = '8px monospace';
    ctx.fillText(`[0-9] TYPE ${pinLen} DIGITS  [ESC] CANCEL`, px + 8, py + ph - 8);
  }

  handleInventoryClick(mx, my, game) {
    for (const row of this._invToolRows) {
      if (mx >= row.x && mx <= row.x + row.w && my >= row.y && my <= row.y + row.h) {
        game.player.activeTool = (game.player.activeTool === row.toolKey) ? null : row.toolKey;
        return;
      }
    }
  }

  _drawInventory(ctx, W, H, game) {
    const px = 24, py = 24, pw = W - 48, ph = H - 48;
    const midX = Math.round(px + pw / 2);
    const lx = px + 20, rx = midX + 14;

    ctx.fillStyle = 'rgba(4,4,4,0.97)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#060e08';
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = '#00aa40'; ctx.lineWidth = 1.5;
    ctx.strokeRect(px + 0.5, py + 0.5, pw - 1, ph - 1);
    ctx.strokeStyle = '#003a18'; ctx.lineWidth = 1;
    ctx.strokeRect(px + 5.5, py + 5.5, pw - 11, ph - 11);

    // Title
    ctx.fillStyle = '#00cc44'; ctx.font = 'bold 15px monospace';
    const titleTxt = 'INVENTORY';
    ctx.fillText(titleTxt, (W - ctx.measureText(titleTxt).width) / 2, py + 28);
    ctx.strokeStyle = '#004420'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(px + 14, py + 36); ctx.lineTo(px + pw - 14, py + 36); ctx.stroke();

    // Center divider
    ctx.strokeStyle = '#002a14';
    ctx.beginPath(); ctx.moveTo(midX, py + 42); ctx.lineTo(midX, py + ph - 22); ctx.stroke();

    this._invToolRows = [];
    const topY = py + 56;

    // ── LEFT: EQUIPMENT ──────────────────────────────────────────
    let ly = topY;
    ctx.fillStyle = '#4a7040'; ctx.font = 'bold 9px monospace';
    ctx.fillText('EQUIPMENT', lx, ly);
    ctx.strokeStyle = '#1a3010'; ctx.lineWidth = 0.5;
    ctx.beginPath(); ctx.moveTo(lx, ly + 4); ctx.lineTo(midX - 14, ly + 4); ctx.stroke();
    ly += 22;

    const tools = [
      { key: 'slingshot', has: game.player.hasSlingshot, label: 'SLINGSHOT' },
      { key: 'crowbar',   has: game.player.hasCrowbar,   label: 'CROWBAR'   },
    ];
    let hadTool = false;
    for (const tool of tools) {
      if (!tool.has) continue;
      hadTool = true;
      const active = game.player.activeTool === tool.key;
      const rowRect = { x: lx, y: ly - 14, w: midX - lx - 16, h: 22, toolKey: tool.key };
      this._invToolRows.push(rowRect);

      if (active) {
        ctx.fillStyle = 'rgba(0,160,50,0.13)';
        ctx.fillRect(rowRect.x, rowRect.y, rowRect.w, rowRect.h);
        ctx.strokeStyle = 'rgba(0,200,60,0.22)'; ctx.lineWidth = 0.5;
        ctx.strokeRect(rowRect.x + 0.5, rowRect.y + 0.5, rowRect.w - 1, rowRect.h - 1);
      }

      const cbx = lx + 3, cby = ly - 11;
      ctx.fillStyle = active ? '#0d2a0d' : '#080f08';
      ctx.fillRect(cbx, cby, 12, 12);
      ctx.strokeStyle = active ? '#00cc44' : '#2a4028'; ctx.lineWidth = 1;
      ctx.strokeRect(cbx + 0.5, cby + 0.5, 11, 11);
      if (active) {
        ctx.strokeStyle = '#00ff46'; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cbx + 2, cby + 6); ctx.lineTo(cbx + 5, cby + 9); ctx.lineTo(cbx + 10, cby + 2);
        ctx.stroke();
      }
      ctx.fillStyle = active ? '#00ff46' : '#7ab880';
      ctx.font = active ? 'bold 10px monospace' : '10px monospace';
      ctx.fillText(tool.label, lx + 20, ly);
      ly += 28;
    }

    if (!hadTool) {
      ctx.fillStyle = '#2a3828'; ctx.font = '9px monospace';
      ctx.fillText('NO ITEMS FOUND', lx + 4, ly);
      ly += 22;
    }
    ctx.fillStyle = '#1e3018'; ctx.font = '8px monospace';
    ctx.fillText('click row to equip / unequip', lx, ly + 12);

    // ── RIGHT: RESOURCES ─────────────────────────────────────────
    let ry = topY;

    // AMMO
    ctx.fillStyle = '#4a7040'; ctx.font = 'bold 9px monospace';
    ctx.fillText('AMMO', rx, ry);
    ctx.strokeStyle = '#1a3010'; ctx.lineWidth = 0.5;
    ctx.beginPath(); ctx.moveTo(rx, ry + 4); ctx.lineTo(px + pw - 20, ry + 4); ctx.stroke();
    ry += 22;

    const q = game.inventory.quarters;
    if (q > 0) {
      const cols = 8, coinR = 5, coinGap = 16;
      const rows = Math.ceil(Math.min(q, 24) / cols);
      for (let i = 0; i < Math.min(q, 24); i++) {
        const icx = rx + 6 + (i % cols) * coinGap;
        const icy = ry + Math.floor(i / cols) * (coinR * 2 + 4) + coinR;
        ctx.fillStyle = '#c8b450';
        ctx.beginPath(); ctx.arc(icx, icy, coinR, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#907030'; ctx.lineWidth = 0.5; ctx.stroke();
        ctx.fillStyle = '#e8d070';
        ctx.beginPath(); ctx.arc(icx - 1.5, icy - 1.5, 1.8, 0, Math.PI * 2); ctx.fill();
      }
      if (q > 24) {
        ctx.fillStyle = '#7a9060'; ctx.font = '9px monospace';
        ctx.fillText('+' + (q - 24), rx + 6 + cols * coinGap, ry + coinR);
      }
      ctx.fillStyle = '#00cc44'; ctx.font = '10px monospace';
      const qLabel = q + ' QUARTER' + (q !== 1 ? 'S' : '');
      ctx.fillText(qLabel, rx + 6, ry + rows * (coinR * 2 + 4) + 14);
      ry += rows * (coinR * 2 + 4) + 28;
    } else {
      ctx.fillStyle = '#2a3828'; ctx.font = '10px monospace';
      ctx.fillText('— NO AMMO —', rx + 6, ry + 12);
      ry += 28;
    }

    ctx.strokeStyle = '#1a3010'; ctx.lineWidth = 0.5;
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(px + pw - 20, ry); ctx.stroke();
    ry += 18;

    // COLLECTED
    ctx.fillStyle = '#4a7040'; ctx.font = 'bold 9px monospace';
    ctx.fillText('COLLECTED', rx, ry);
    ctx.strokeStyle = '#1a3010';
    ctx.beginPath(); ctx.moveTo(rx, ry + 4); ctx.lineTo(px + pw - 20, ry + 4); ctx.stroke();
    ry += 22;

    const camCount = game.inventory.cameras;
    if (camCount > 0) {
      for (let i = 0; i < Math.min(camCount, 10); i++) {
        const icx = rx + 8 + i * 24, icy = ry + 5;
        ctx.fillStyle = '#2a1a1a'; ctx.fillRect(icx - 7, icy - 4, 12, 8);
        ctx.fillStyle = '#661100';
        ctx.beginPath(); ctx.arc(icx + 4, icy, 2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#00cc44'; ctx.font = '10px monospace';
      ctx.fillText(camCount + 'x SECURITY CAMERA', rx + 6, ry + 24);
      ry += 40;
    } else {
      ctx.fillStyle = '#2a3828'; ctx.font = '10px monospace';
      ctx.fillText('— NONE —', rx + 6, ry + 12);
      ry += 28;
    }

    ctx.strokeStyle = '#1a3010'; ctx.lineWidth = 0.5;
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(px + pw - 20, ry); ctx.stroke();
    ry += 18;

    // MEDICAL SUPPLIES
    ctx.fillStyle = '#4a7040'; ctx.font = 'bold 9px monospace';
    ctx.fillText('MEDICAL', rx, ry);
    ctx.strokeStyle = '#1a3010';
    ctx.beginPath(); ctx.moveTo(rx, ry + 4); ctx.lineTo(px + pw - 20, ry + 4); ctx.stroke();
    ry += 18;

    const med = game.inventory.medSupplies || [];
    const gauzeN   = med.filter(t => t === 'gauze').length;
    const bandaidN = med.filter(t => t === 'bandaid').length;
    const pillsN   = med.filter(t => t === 'pills').length;
    if (gauzeN + bandaidN + pillsN === 0) {
      ctx.fillStyle = '#2a3828'; ctx.font = '10px monospace';
      ctx.fillText('— NONE —', rx + 6, ry + 10);
      ry += 24;
    } else {
      ctx.font = '10px monospace';
      if (gauzeN > 0) {
        ctx.fillStyle = '#00cc44';
        ctx.fillText('MEDICAL GAUZE  ×' + gauzeN, rx + 6, ry + 10);
        ry += 18;
      }
      if (bandaidN > 0) {
        ctx.fillStyle = '#00cc44';
        ctx.fillText('ADHESIVE BANDAGE  ×' + bandaidN, rx + 6, ry + 10);
        ry += 18;
      }
      if (pillsN > 0) {
        ctx.fillStyle = '#00cc44';
        ctx.fillText('ACETAMINOPHEN  ×' + pillsN, rx + 6, ry + 10);
        ry += 18;
      }
      ry += 6;
    }

    ctx.strokeStyle = '#1a3010'; ctx.lineWidth = 0.5;
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(px + pw - 20, ry); ctx.stroke();
    ry += 18;

    // EQUIPPED (wearables)
    ctx.fillStyle = '#4a7040'; ctx.font = 'bold 9px monospace';
    ctx.fillText('EQUIPPED', rx, ry);
    ctx.strokeStyle = '#1a3010';
    ctx.beginPath(); ctx.moveTo(rx, ry + 4); ctx.lineTo(px + pw - 20, ry + 4); ctx.stroke();
    ry += 22;

    if (game.player.hasFlashlight) {
      const col = game.player.flashlightOn ? '#00ff46' : '#7ab880';
      ctx.fillStyle = col; ctx.font = '10px monospace';
      ctx.fillText('FLASHLIGHT  [' + (game.player.flashlightOn ? 'ON ' : 'OFF') + ']  —  F to toggle', rx + 6, ry);
    } else {
      ctx.fillStyle = '#2a3828'; ctx.font = '10px monospace';
      ctx.fillText('— NONE —', rx + 6, ry);
    }

    // Footer
    ctx.fillStyle = '#003314'; ctx.font = '9px monospace';
    const hint = '[TAB]  CLOSE INVENTORY';
    ctx.fillText(hint, (W - ctx.measureText(hint).width) / 2, py + ph - 13);
  }

  _telephoneLayout(W, H) {
    const pw = 210, ph = 290;
    const px = Math.round((W - pw) / 2);
    const py = Math.round((H - ph) / 2);
    const btnW = 50, btnH = 32, btnGap = 6;
    const btnStartX = px + 18;
    const btnStartY = py + 110;
    const closeBtn = { x: px + pw - 20, y: py + 6, w: 14, h: 14 };
    return { px, py, pw, ph, btnW, btnH, btnGap, btnStartX, btnStartY, closeBtn };
  }

  _drawTelephone(ctx, W, H) {
    const { px, py, pw, ph, btnW, btnH, btnGap, btnStartX, btnStartY, closeBtn } = this._telephoneLayout(W, H);

    ctx.fillStyle = 'rgba(0,0,0,0.88)';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#0c180c';
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = '#00aa40'; ctx.lineWidth = 1;
    ctx.strokeRect(px + 0.5, py + 0.5, pw - 1, ph - 1);
    ctx.strokeStyle = '#004420';
    ctx.strokeRect(px + 3.5, py + 3.5, pw - 7, ph - 7);

    // Flathead screws in overlay corners
    const sr = 2.5, sinset = 9;
    const screwCorners = [
      [px + sinset, py + sinset],
      [px + pw - sinset, py + sinset],
      [px + sinset, py + ph - sinset],
      [px + pw - sinset, py + ph - sinset],
    ];
    ctx.strokeStyle = '#1a3020'; ctx.lineWidth = 0.8;
    screwCorners.forEach(([cx, cy]) => {
      ctx.beginPath(); ctx.arc(cx, cy, sr, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - sr + 0.5, cy); ctx.lineTo(cx + sr - 0.5, cy); ctx.stroke();
    });

    // X close
    ctx.fillStyle = '#1a0808';
    ctx.fillRect(closeBtn.x, closeBtn.y, closeBtn.w, closeBtn.h);
    ctx.strokeStyle = '#551111'; ctx.lineWidth = 1;
    ctx.strokeRect(closeBtn.x + 0.5, closeBtn.y + 0.5, closeBtn.w - 1, closeBtn.h - 1);
    const cbcx = closeBtn.x + closeBtn.w / 2, cbcy = closeBtn.y + closeBtn.h / 2, cbr = 3.5;
    ctx.strokeStyle = '#ff3333'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(cbcx - cbr, cbcy - cbr); ctx.lineTo(cbcx + cbr, cbcy + cbr); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cbcx + cbr, cbcy - cbr); ctx.lineTo(cbcx - cbr, cbcy + cbr); ctx.stroke();

    // Title
    ctx.fillStyle = '#00cc44'; ctx.font = 'bold 11px monospace';
    ctx.fillText('TELEPHONE', px + 14, py + 22);
    ctx.fillStyle = '#005522'; ctx.font = '9px monospace';
    ctx.fillText('INTERNAL COMMUNICATIONS', px + 18, py + 36);

    // Display
    const isResult = this._telephoneState === 'result';
    ctx.fillStyle = isResult ? '#091409' : '#060f06';
    ctx.fillRect(px + 18, py + 48, pw - 36, 32);
    ctx.strokeStyle = isResult ? '#00aa40' : '#005522'; ctx.lineWidth = 1;
    ctx.strokeRect(px + 18, py + 48, pw - 36, 32);

    if (isResult) {
      ctx.fillStyle = '#00ff46';
      ctx.font = 'bold 9px monospace';
      const msg = this._telephoneMsg;
      const tw = ctx.measureText(msg).width;
      if (tw <= pw - 44) {
        ctx.fillText(msg, px + 18 + (pw - 36 - tw) / 2, py + 68);
      } else {
        // Two-line wrap
        ctx.font = '8px monospace';
        const mid = Math.floor(msg.length / 2);
        const break1 = msg.lastIndexOf(' ', mid) !== -1 ? msg.lastIndexOf(' ', mid) : mid;
        ctx.fillText(msg.slice(0, break1).trim(), px + 22, py + 62);
        ctx.fillText(msg.slice(break1).trim(), px + 22, py + 74);
      }
    } else {
      ctx.fillStyle = '#00ff46';
      ctx.font = 'bold 13px monospace';
      const display = this._formatPhoneDisplay(this.telephoneInput);
      const tw = ctx.measureText(display).width;
      ctx.fillText(display, px + 18 + (pw - 36 - tw) / 2, py + 69);
    }

    // Keypad
    const nums = ['1','2','3','4','5','6','7','8','9','','0',''];
    const disabled = isResult;
    nums.forEach((n, i) => {
      if (!n) return;
      const col = i % 3, row = Math.floor(i / 3);
      const bx = btnStartX + col * (btnW + btnGap);
      const by = btnStartY + row * (btnH + btnGap);
      ctx.fillStyle = disabled ? '#070d07' : '#090f09';
      ctx.fillRect(bx, by, btnW, btnH);
      ctx.strokeStyle = disabled ? '#1a2e1a' : '#004422'; ctx.lineWidth = 1;
      ctx.strokeRect(bx + 0.5, by + 0.5, btnW - 1, btnH - 1);
      ctx.fillStyle = disabled ? '#224422' : '#00cc44';
      ctx.font = 'bold 11px monospace';
      const tw = ctx.measureText(n).width;
      ctx.fillText(n, bx + (btnW - tw) / 2, by + btnH / 2 + 4);
    });

    // Footer
    ctx.fillStyle = '#003314'; ctx.font = '8px monospace';
    const footer = isResult ? '[ESC]  HANG UP' : '[0-9]  DIAL  ·  [ESC]  HANG UP';
    ctx.fillText(footer, px + 8, py + ph - 8);
  }

  _handleTelephoneClick(mx, my, game) {
    const { px, py, pw, btnW, btnH, btnGap, btnStartX, btnStartY, closeBtn } = this._telephoneLayout(800, 600);
    if (mx >= closeBtn.x && mx <= closeBtn.x + closeBtn.w &&
        my >= closeBtn.y && my <= closeBtn.y + closeBtn.h) {
      this.closeTelephone(game); return;
    }
    if (this._telephoneState !== 'idle') return;
    const nums = ['1','2','3','4','5','6','7','8','9','','0',''];
    nums.forEach((n, i) => {
      if (!n) return;
      const col = i % 3, row = Math.floor(i / 3);
      const bx = btnStartX + col * (btnW + btnGap);
      const by = btnStartY + row * (btnH + btnGap);
      if (mx >= bx && mx <= bx + btnW && my >= by && my <= by + btnH) {
        this._telephoneDigit(n, game);
      }
    });
  }

  _drawWin(ctx, W, H) {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    ctx.fillRect(0, 0, W, H);
    ctx.font = 'bold 26px monospace';
    ctx.fillStyle = '#00ff46';
    const t1 = 'SECTOR CLEARED';
    ctx.fillText(t1, (W - ctx.measureText(t1).width) / 2, H / 2 - 12);
    ctx.font = '12px monospace';
    ctx.fillStyle = '#006622';
    const t2 = 'PROCEEDING TO NEXT AREA . . .';
    ctx.fillText(t2, (W - ctx.measureText(t2).width) / 2, H / 2 + 18);
    ctx.restore();
  }
}
