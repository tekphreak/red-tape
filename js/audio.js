class GameAudio {
  constructor() {
    this.ac = null;
    this._stepTimer = 0;
    this.sfxEnabled = true;

    const init = () => {
      if (!this.ac) this.ac = new AudioContext();
      document.removeEventListener('keydown', init, true);
      document.removeEventListener('click', init, true);
    };
    document.addEventListener('keydown', init, true);
    document.addEventListener('click', init, true);
  }

  _ctx() {
    if (!this.ac) this.ac = new AudioContext();
    if (this.ac.state === 'suspended') this.ac.resume();
    return this.ac;
  }

  // Call every frame from game loop; plays a step when the timer fires
  tickFootstep(moving, crouching) {
    if (!this.sfxEnabled || !moving) { this._stepTimer = 0; return; }
    const interval = crouching ? 30 : 18;
    this._stepTimer++;
    if (this._stepTimer >= interval) {
      this._stepTimer = 0;
      this._playStep(crouching);
    }
  }

  _playStep(crouching) {
    const ac = this._ctx();
    const dur = 0.065;
    const buf = ac.createBuffer(1, Math.ceil(ac.sampleRate * dur), ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
    }
    const src = ac.createBufferSource();
    src.buffer = buf;

    const lo = ac.createBiquadFilter();
    lo.type = 'highpass';
    lo.frequency.value = crouching ? 150 : 280;

    const hi = ac.createBiquadFilter();
    hi.type = 'lowpass';
    hi.frequency.value = crouching ? 600 : 1200;

    const gain = ac.createGain();
    gain.gain.value = crouching ? 0.1 : 0.25;

    src.connect(lo);
    lo.connect(hi);
    hi.connect(gain);
    gain.connect(ac.destination);
    src.start();
  }

  doorOpen() {
    if (!this.sfxEnabled) return;
    const ac = this._ctx();
    const dur = 1.0;

    // Low mechanical rumble
    const osc = ac.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = 52;
    const oscGain = ac.createGain();
    oscGain.gain.setValueAtTime(0, ac.currentTime);
    oscGain.gain.linearRampToValueAtTime(0.055, ac.currentTime + 0.12);
    oscGain.gain.setValueAtTime(0.055, ac.currentTime + dur - 0.15);
    oscGain.gain.linearRampToValueAtTime(0, ac.currentTime + dur);
    osc.connect(oscGain); oscGain.connect(ac.destination);
    osc.start(); osc.stop(ac.currentTime + dur);

    // Metal scrape noise
    const bufLen = Math.ceil(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, bufLen, ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) d[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource();
    src.buffer = buf;
    const f = ac.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = 180; f.Q.value = 0.6;
    const nGain = ac.createGain();
    nGain.gain.setValueAtTime(0, ac.currentTime);
    nGain.gain.linearRampToValueAtTime(0.07, ac.currentTime + 0.18);
    nGain.gain.setValueAtTime(0.07, ac.currentTime + dur - 0.18);
    nGain.gain.linearRampToValueAtTime(0, ac.currentTime + dur);
    src.connect(f); f.connect(nGain); nGain.connect(ac.destination);
    src.start();
  }

  // Call each frame from game loop; plays a brief servo tick when camera is panning
  tickCameraPan(moving) {
    if (!this.sfxEnabled || !moving) { this._camTimer = 0; return; }
    this._camTimer = (this._camTimer || 0) + 1;
    if (this._camTimer % 7 === 1) this._playCameraTick();
  }

  _playCameraTick() {
    const ac = this._ctx();
    const osc = ac.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 1700 + Math.random() * 200;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.012, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.035);
    osc.connect(g); g.connect(ac.destination);
    osc.start(); osc.stop(ac.currentTime + 0.035);
  }

  itemPickup() {
    if (!this.sfxEnabled) return;
    const ac = this._ctx();
    [[0, 660, 0.11], [0.09, 880, 0.09], [0.2, 1320, 0.07]].forEach(([delay, freq, vol]) => {
      const t = ac.currentTime + delay;
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      osc.connect(g); g.connect(ac.destination);
      osc.start(t); osc.stop(t + 0.22);
    });
  }

  pinDigit() {
    if (!this.sfxEnabled) return;
    this._tone(1046, 'sine', 0.09, 0.09);
  }

  pinClear() {
    if (!this.sfxEnabled) return;
    this._tone(440, 'sine', 0.06, 0.08);
  }

  pinError() {
    if (!this.sfxEnabled) return;
    this._tone(140, 'sawtooth', 0.07, 0.32);
  }

  pinSuccess() {
    if (!this.sfxEnabled) return;
    // Ascending three-note chime
    const ac = this._ctx();
    [[0, 660], [0.1, 880], [0.2, 1100]].forEach(([delay, freq]) => {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const t = ac.currentTime + delay;
      g.gain.setValueAtTime(0.08, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      osc.connect(g);
      g.connect(ac.destination);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  slingshotFire() {
    if (!this.sfxEnabled) return;
    const ac = this._ctx();
    const osc = ac.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(700, ac.currentTime);
    osc.frequency.exponentialRampToValueAtTime(180, ac.currentTime + 0.1);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.09, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.1);
    osc.connect(g); g.connect(ac.destination);
    osc.start(); osc.stop(ac.currentTime + 0.1);
  }

  cameraHit() {
    if (!this.sfxEnabled) return;
    const ac = this._ctx();
    const dur = 0.22;
    const buf = ac.createBuffer(1, Math.ceil(ac.sampleRate * dur), ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 1.8);
    }
    const src = ac.createBufferSource();
    src.buffer = buf;
    const f = ac.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.4;
    const g = ac.createGain();
    g.gain.value = 0.35;
    src.connect(f); f.connect(g); g.connect(ac.destination);
    src.start();
  }

  crateBreak() {
    if (!this.sfxEnabled) return;
    const ac = this._ctx();
    const dur = 0.18;
    const buf = ac.createBuffer(1, Math.ceil(ac.sampleRate * dur), ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2);
    }
    const src = ac.createBufferSource();
    src.buffer = buf;
    const f = ac.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = 350; f.Q.value = 0.25;
    const g = ac.createGain();
    g.gain.value = 0.45;
    src.connect(f); f.connect(g); g.connect(ac.destination);
    src.start();
    this._tone(55, 'sine', 0.28, 0.12);
  }

  metalDetector() {
    if (!this.sfxEnabled) return;
    const ac = this._ctx();
    [[0, 2200], [0.14, 1900]].forEach(([delay, freq]) => {
      const t = ac.currentTime + delay;
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'square';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.07, t);
      g.gain.setValueAtTime(0.07, t + 0.055);
      g.gain.linearRampToValueAtTime(0, t + 0.09);
      osc.connect(g); g.connect(ac.destination);
      osc.start(t); osc.stop(t + 0.1);
    });
  }

  announcementChime() {
    if (!this.sfxEnabled) return;
    const ac = this._ctx();
    [[0, 880], [0.38, 1108], [0.76, 1318]].forEach(([delay, freq]) => {
      const t = ac.currentTime + delay;
      // Primary bell tone
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.2, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
      osc.connect(g); g.connect(ac.destination);
      osc.start(t); osc.stop(t + 0.65);
      // Harmonic overtone for warmth
      const osc2 = ac.createOscillator();
      const g2 = ac.createGain();
      osc2.type = 'sine';
      osc2.frequency.value = freq * 2.0;
      g2.gain.setValueAtTime(0, t);
      g2.gain.linearRampToValueAtTime(0.06, t + 0.03);
      g2.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc2.connect(g2); g2.connect(ac.destination);
      osc2.start(t); osc2.stop(t + 0.3);
    });
  }

  telephoneRing() {
    if (!this.sfxEnabled) return;
    const ac = this._ctx();
    // Two short bursts (double-ring pattern)
    [0, 0.22].forEach(delay => {
      const t = ac.currentTime + delay;
      const dur = 0.18;
      [480, 430].forEach(freq => {
        const osc = ac.createOscillator();
        osc.type = 'square';
        osc.frequency.value = freq;
        const g = ac.createGain();
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.055, t + 0.02);
        g.gain.setValueAtTime(0.055, t + dur - 0.02);
        g.gain.linearRampToValueAtTime(0, t + dur);
        osc.connect(g); g.connect(ac.destination);
        osc.start(t); osc.stop(t + dur);
      });
    });
  }

  telephoneBusy() {
    if (!this.sfxEnabled) return;
    const ac = this._ctx();
    // Standard busy: 480Hz + 620Hz, 0.5s on / 0.5s off, 3 cycles
    for (let i = 0; i < 3; i++) {
      const t = ac.currentTime + i * 1.0;
      [480, 620].forEach(freq => {
        const osc = ac.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const g = ac.createGain();
        g.gain.setValueAtTime(0.045, t);
        g.gain.setValueAtTime(0.045, t + 0.48);
        g.gain.linearRampToValueAtTime(0, t + 0.5);
        osc.connect(g); g.connect(ac.destination);
        osc.start(t); osc.stop(t + 0.5);
      });
    }
  }

  telephoneFastBusy() {
    if (!this.sfxEnabled) return;
    const ac = this._ctx();
    // Reorder / fast busy: 480Hz + 620Hz, 0.25s on / 0.25s off
    for (let i = 0; i < 6; i++) {
      const t = ac.currentTime + i * 0.5;
      [480, 620].forEach(freq => {
        const osc = ac.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const g = ac.createGain();
        g.gain.setValueAtTime(0.045, t);
        g.gain.setValueAtTime(0.045, t + 0.23);
        g.gain.linearRampToValueAtTime(0, t + 0.25);
        osc.connect(g); g.connect(ac.destination);
        osc.start(t); osc.stop(t + 0.25);
      });
    }
  }

  telephoneNoService() {
    if (!this.sfxEnabled) return;
    const ac = this._ctx();
    // SIT tones (Special Information Tones): 913 / 1370 / 1777 Hz
    [[0, 913.8], [0.27, 1370.6], [0.54, 1776.7]].forEach(([delay, freq]) => {
      const t = ac.currentTime + delay;
      const osc = ac.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const g = ac.createGain();
      g.gain.setValueAtTime(0.06, t);
      g.gain.setValueAtTime(0.06, t + 0.22);
      g.gain.linearRampToValueAtTime(0, t + 0.25);
      osc.connect(g); g.connect(ac.destination);
      osc.start(t); osc.stop(t + 0.25);
    });
  }

  _tone(freq, type, vol, dur) {
    const ac = this._ctx();
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(vol, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  }
}
