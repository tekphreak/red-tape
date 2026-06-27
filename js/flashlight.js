class Flashlight {
  constructor(canvasW, canvasH) {
    this._dark = document.createElement('canvas');
    this._dark.width = canvasW;
    this._dark.height = canvasH;
    this._dctx = this._dark.getContext('2d');
  }

  draw(ctx, player, canvasW, canvasH) {
    const dc = this._dctx;
    const cx = player.cx, cy = player.cy;

    dc.clearRect(0, 0, canvasW, canvasH);
    dc.fillStyle = 'rgba(0,0,0,0.85)';
    dc.fillRect(0, 0, canvasW, canvasH);

    dc.globalCompositeOperation = 'destination-out';

    if (player.flashlightOn) {
      // Cone of light
      const coneLen = 260;
      const halfCone = Math.PI / 5.5; // ~33°, full cone ~66°
      const a = player.facingAngle;

      const grad = dc.createRadialGradient(cx, cy, 0, cx, cy, coneLen);
      grad.addColorStop(0,   'rgba(0,0,0,1)');
      grad.addColorStop(0.65,'rgba(0,0,0,0.9)');
      grad.addColorStop(1,   'rgba(0,0,0,0)');

      dc.beginPath();
      dc.moveTo(cx, cy);
      dc.arc(cx, cy, coneLen, a - halfCone, a + halfCone);
      dc.closePath();
      dc.fillStyle = grad;
      dc.fill();
    }

    // Ambient glow — always present; 75px weak radius when flashlight is off
    const ambR = player.flashlightOn ? 40 : 75;
    const ambGrad = dc.createRadialGradient(cx, cy, 0, cx, cy, ambR);
    if (player.flashlightOn) {
      ambGrad.addColorStop(0, 'rgba(0,0,0,0.82)');
      ambGrad.addColorStop(1, 'rgba(0,0,0,0)');
    } else {
      ambGrad.addColorStop(0,    'rgba(0,0,0,0.82)');
      ambGrad.addColorStop(0.35, 'rgba(0,0,0,0.55)');
      ambGrad.addColorStop(0.68, 'rgba(0,0,0,0.18)');
      ambGrad.addColorStop(1,    'rgba(0,0,0,0)');
    }
    dc.beginPath();
    dc.arc(cx, cy, ambR, 0, Math.PI * 2);
    dc.fillStyle = ambGrad;
    dc.fill();

    dc.globalCompositeOperation = 'source-over';

    ctx.drawImage(this._dark, 0, 0);
  }
}
