// Lantern Tide — all art is drawn with canvas paths: fish by shape family,
// the lantern boat, the angler, hills, reeds and floating market lanterns.

export function fishPalette(sp) {
  return {
    body: `hsl(${sp.hue} 62% 52%)`,
    belly: `hsl(${sp.hue} 70% 78%)`,
    fin: `hsl(${(sp.hue + 26) % 360} 58% 50%)`,
    dark: `hsl(${sp.hue} 55% 30%)`,
    glow: `hsl(${sp.hue} 90% 68%)`,
  };
}

// Draws a fish centred at (x, y), `len` pixels nose-to-tail, facing right unless flip.
export function drawFish(c, sp, x, y, len, flip, t, opts) {
  const o = opts || {};
  const pal = o.silhouette
    ? { body: 'rgba(8,38,58,0.55)', belly: 'rgba(8,38,58,0.4)', fin: 'rgba(8,38,58,0.5)', dark: 'rgba(8,38,58,0.7)', glow: 'rgba(8,38,58,0.5)' }
    : fishPalette(sp);
  const wag = Math.sin(t * (o.wagSpeed || 6) + (o.phase || 0)) * 0.16;
  const depthRatio = { slim: 0.26, deep: 0.48, long: 0.3, round: 0.62, cat: 0.4, koi: 0.4, shark: 0.34, eel: 0.18, ray: 0.5 }[sp.shape] || 0.36;
  const h = len * depthRatio;
  c.save();
  c.translate(x, y);
  if (flip) c.scale(-1, 1);
  if (o.tilt) c.rotate(o.tilt);

  // tail
  c.fillStyle = pal.fin;
  c.beginPath();
  const tailX = -len * 0.42;
  const tailSpread = h * (sp.shape === 'eel' ? 0.42 : 0.66);
  c.moveTo(tailX, 0);
  c.quadraticCurveTo(tailX - len * 0.22, -tailSpread + wag * len * 0.3, tailX - len * 0.3, -tailSpread * 0.9 + wag * len * 0.42);
  c.quadraticCurveTo(tailX - len * 0.16, wag * len * 0.2, tailX - len * 0.3, tailSpread * 0.9 + wag * len * 0.42);
  c.quadraticCurveTo(tailX - len * 0.22, tailSpread + wag * len * 0.3, tailX, 0);
  c.fill();

  // body
  const grad = c.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, pal.dark);
  grad.addColorStop(0.42, pal.body);
  grad.addColorStop(1, pal.belly);
  c.fillStyle = grad;
  c.beginPath();
  if (sp.shape === 'ray') {
    c.moveTo(len * 0.5, 0);
    c.quadraticCurveTo(len * 0.1, -h * 0.95, -len * 0.45, -h * 0.25);
    c.quadraticCurveTo(-len * 0.2, 0, -len * 0.45, h * 0.25);
    c.quadraticCurveTo(len * 0.1, h * 0.95, len * 0.5, 0);
  } else if (sp.shape === 'eel') {
    c.moveTo(len * 0.5, 0);
    c.bezierCurveTo(len * 0.15, -h * 0.7 + wag * len * 0.2, -len * 0.2, h * 0.5 - wag * len * 0.3, -len * 0.48, wag * len * 0.5);
    c.bezierCurveTo(-len * 0.2, h * 0.9 - wag * len * 0.3, len * 0.15, h * 0.7 + wag * len * 0.2, len * 0.5, 0);
  } else {
    c.moveTo(len * 0.5, 0);
    c.bezierCurveTo(len * 0.28, -h * 0.62, -len * 0.18, -h * 0.58, -len * 0.44, -h * 0.12);
    c.quadraticCurveTo(-len * 0.48, 0, -len * 0.44, h * 0.12);
    c.bezierCurveTo(-len * 0.18, h * 0.58, len * 0.28, h * 0.62, len * 0.5, 0);
  }
  c.fill();

  if (!o.silhouette) {
    // scale arcs
    c.strokeStyle = 'rgba(255,255,255,0.28)';
    c.lineWidth = Math.max(1, len * 0.008);
    for (let i = 0; i < 5; i++) {
      const sx = len * (0.22 - i * 0.13);
      c.beginPath();
      c.arc(sx, 0, h * 0.3, -1.1, 1.1);
      c.stroke();
    }
    // koi patches / stripes
    if (sp.shape === 'koi') {
      c.fillStyle = 'rgba(255,255,255,0.85)';
      ellipse(c, len * 0.12, -h * 0.14, len * 0.13, h * 0.22, 0.4);
      ellipse(c, -len * 0.2, h * 0.1, len * 0.1, h * 0.18, -0.3);
      c.fillStyle = pal.fin;
      ellipse(c, -len * 0.02, h * 0.16, len * 0.08, h * 0.14, 0.2);
    } else if (sp.shape === 'deep' || sp.shape === 'long') {
      c.fillStyle = 'rgba(20,40,60,0.25)';
      for (let i = 0; i < 3; i++) {
        c.save();
        c.translate(len * (0.14 - i * 0.16), 0);
        c.rotate(0.18);
        c.fillRect(-len * 0.025, -h * 0.42, len * 0.05, h * 0.84);
        c.restore();
      }
    }
    // dorsal + pectoral fins
    c.fillStyle = pal.fin;
    c.beginPath();
    c.moveTo(len * 0.12, -h * 0.44);
    c.quadraticCurveTo(-len * 0.08, -h * 0.78, -len * 0.26, -h * 0.4);
    c.quadraticCurveTo(-len * 0.05, -h * 0.34, len * 0.12, -h * 0.44);
    c.fill();
    c.beginPath();
    const flap = Math.sin(t * 8 + (o.phase || 0)) * 0.3;
    c.moveTo(len * 0.16, h * 0.12);
    c.quadraticCurveTo(len * 0.02, h * (0.55 + flap * 0.2), -len * 0.08, h * 0.5);
    c.quadraticCurveTo(len * 0.05, h * 0.2, len * 0.16, h * 0.12);
    c.fill();
    if (sp.shape === 'shark') {
      c.beginPath();
      c.moveTo(len * 0.02, -h * 0.4);
      c.lineTo(-len * 0.1, -h * 1.15);
      c.lineTo(-len * 0.24, -h * 0.38);
      c.closePath();
      c.fill();
    }
    if (sp.shape === 'cat') {
      c.strokeStyle = pal.dark;
      c.lineWidth = Math.max(1.2, len * 0.012);
      for (const s of [-1, 1]) {
        c.beginPath();
        c.moveTo(len * 0.44, s * h * 0.08);
        c.quadraticCurveTo(len * 0.62, s * h * 0.3, len * 0.58, s * h * 0.55);
        c.stroke();
      }
    }
    if (sp.id === 'voidangler' || sp.id === 'lanternjack') {
      c.strokeStyle = pal.dark;
      c.lineWidth = Math.max(1.2, len * 0.01);
      c.beginPath();
      c.moveTo(len * 0.3, -h * 0.4);
      c.quadraticCurveTo(len * 0.55, -h * 0.9, len * 0.68, -h * 0.55);
      c.stroke();
      const glow = c.createRadialGradient(len * 0.68, -h * 0.52, 0, len * 0.68, -h * 0.52, len * 0.16);
      glow.addColorStop(0, 'rgba(255,240,180,0.95)');
      glow.addColorStop(1, 'rgba(255,240,180,0)');
      c.fillStyle = glow;
      c.beginPath();
      c.arc(len * 0.68, -h * 0.52, len * 0.16, 0, Math.PI * 2);
      c.fill();
    }
    // gill + eye + mouth
    c.strokeStyle = 'rgba(15,35,55,0.35)';
    c.lineWidth = Math.max(1, len * 0.01);
    c.beginPath();
    c.arc(len * 0.24, 0, h * 0.34, -1.2, 1.2);
    c.stroke();
    c.fillStyle = '#fff';
    c.beginPath();
    c.arc(len * 0.36, -h * 0.14, Math.max(2, len * 0.045), 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#14202e';
    c.beginPath();
    c.arc(len * 0.375, -h * 0.14, Math.max(1.2, len * 0.026), 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = 'rgba(15,35,55,0.55)';
    c.beginPath();
    if (o.mouthOpen) {
      c.ellipse(len * 0.47, h * 0.05, len * 0.045, h * 0.12, 0, 0, Math.PI * 2);
      c.fillStyle = 'rgba(90,25,35,0.85)';
      c.fill();
    } else {
      c.arc(len * 0.42, h * 0.06, len * 0.05, 0.3, 2.4);
      c.stroke();
    }
    if (sp.rarity >= 3) {
      c.fillStyle = 'rgba(255,230,160,0.9)';
      for (let i = 0; i < 4; i++) {
        const sx = Math.sin(t * 2.4 + i * 1.7 + (o.phase || 0)) * len * 0.34;
        const sy = Math.cos(t * 3.1 + i * 2.3) * h * 0.42;
        star(c, sx, sy, len * 0.028);
      }
    }
  }
  c.restore();
}

function ellipse(c, x, y, rx, ry, rot) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  c.fill();
}

export function star(c, x, y, r) {
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const rad = i % 2 === 0 ? r : r * 0.38;
    const px = x + Math.cos(ang) * rad;
    const py = y + Math.sin(ang) * rad;
    if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
  }
  c.closePath();
  c.fill();
}

export function roundRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

// The lantern boat with its angler. rodTip is returned so the line can be drawn to it.
// bend: 0 (relaxed) .. 1 (fully loaded). castSwing rotates the rod during a cast.
export function drawBoat(c, x, waterY, t, bend, castSwing, lanternGlow) {
  const bob = Math.sin(t * 1.4) * 3;
  const y = waterY + bob;
  c.save();
  c.translate(x, y);

  // hull
  const hullGrad = c.createLinearGradient(0, -26, 0, 26);
  hullGrad.addColorStop(0, '#8a5a33');
  hullGrad.addColorStop(1, '#5d3a1e');
  c.fillStyle = hullGrad;
  c.beginPath();
  c.moveTo(-118, -18);
  c.quadraticCurveTo(-104, 16, -58, 24);
  c.lineTo(72, 24);
  c.quadraticCurveTo(116, 14, 128, -22);
  c.quadraticCurveTo(60, -8, 0, -8);
  c.quadraticCurveTo(-70, -8, -118, -18);
  c.fill();
  c.fillStyle = '#a8743f';
  c.fillRect(-112, -20, 232, 7);
  c.strokeStyle = 'rgba(60,35,15,0.5)';
  c.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    c.beginPath();
    c.moveTo(-100 + i * 4, -4 + i * 7);
    c.quadraticCurveTo(0, 4 + i * 6, 108 - i * 6, -8 + i * 7);
    c.stroke();
  }
  // painted wave stripe
  c.strokeStyle = '#ffd97d';
  c.lineWidth = 3;
  c.beginPath();
  for (let px = -96; px <= 96; px += 8) {
    const py = 12 + Math.sin(px * 0.09) * 3;
    if (px === -96) c.moveTo(px, py); else c.lineTo(px, py);
  }
  c.stroke();

  // crates + bucket of catch
  c.fillStyle = '#7a4f2a';
  c.fillRect(-102, -44, 40, 26);
  c.strokeStyle = 'rgba(50,30,12,0.6)';
  c.strokeRect(-102, -44, 40, 26);
  c.beginPath();
  c.moveTo(-102, -44); c.lineTo(-62, -18);
  c.moveTo(-62, -44); c.lineTo(-102, -18);
  c.stroke();
  c.fillStyle = '#3f6d8e';
  c.beginPath();
  c.moveTo(-48, -18); c.lineTo(-44, -42); c.lineTo(-16, -42); c.lineTo(-12, -18);
  c.closePath(); c.fill();
  c.fillStyle = '#9fd8e8';
  c.beginPath();
  c.ellipse(-30, -42, 14, 4, 0, 0, Math.PI * 2);
  c.fill();
  // fish tail sticking out of the bucket
  c.fillStyle = '#ffb84d';
  c.beginPath();
  const tw = Math.sin(t * 7) * 4;
  c.moveTo(-32, -42);
  c.lineTo(-42 + tw, -58);
  c.lineTo(-24 + tw, -56);
  c.closePath(); c.fill();

  // lantern pole at the stern
  c.strokeStyle = '#4a2f18';
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(-108, -18);
  c.quadraticCurveTo(-116, -78, -96, -104);
  c.stroke();
  drawLantern(c, -94, -96 + Math.sin(t * 1.8) * 2, 15, lanternGlow);

  // angler
  const lean = bend * 10 - (castSwing || 0) * 8;
  c.save();
  c.translate(28 + lean * 0.4, -16);
  // legs
  c.strokeStyle = '#33506e';
  c.lineWidth = 10;
  c.lineCap = 'round';
  c.beginPath(); c.moveTo(0, -34); c.lineTo(16, -8); c.stroke();
  c.beginPath(); c.moveTo(0, -34); c.lineTo(-14, -6); c.stroke();
  // coat
  const coat = c.createLinearGradient(0, -96, 0, -30);
  coat.addColorStop(0, '#e4572e');
  coat.addColorStop(1, '#b23a1d');
  c.fillStyle = coat;
  c.beginPath();
  c.moveTo(-15, -30);
  c.quadraticCurveTo(-19, -78, -8, -94);
  c.lineTo(14, -94);
  c.quadraticCurveTo(22, -70, 17, -30);
  c.quadraticCurveTo(0, -24, -15, -30);
  c.fill();
  c.fillStyle = '#ffd97d';
  c.fillRect(-13, -52, 29, 6);
  // head + straw hat
  c.fillStyle = '#f2c49b';
  c.beginPath(); c.arc(3, -104, 13, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#2b2b3a';
  c.beginPath(); c.arc(8, -106, 2.2, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#2b2b3a';
  c.lineWidth = 2;
  c.beginPath(); c.arc(9, -99, 4, 0.2, 1.6); c.stroke();
  c.fillStyle = '#e8c96a';
  c.beginPath(); c.ellipse(2, -114, 26, 7, -0.08, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.ellipse(2, -118, 14, 8, 0, Math.PI, Math.PI * 2); c.fill();
  c.fillStyle = '#c0392b';
  c.fillRect(-12, -117, 28, 4);
  // arms to the rod grip
  const gripX = 34 + lean;
  const gripY = -72 - (castSwing || 0) * 26;
  c.strokeStyle = '#e4572e';
  c.lineWidth = 9;
  c.beginPath(); c.moveTo(10, -86); c.quadraticCurveTo(24, -80, gripX, gripY); c.stroke();
  c.strokeStyle = '#c94a26';
  c.beginPath(); c.moveTo(8, -78); c.quadraticCurveTo(20, -66, gripX - 12, gripY + 9); c.stroke();
  c.fillStyle = '#f2c49b';
  c.beginPath(); c.arc(gripX, gripY, 5.5, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(gripX - 12, gripY + 9, 5.5, 0, Math.PI * 2); c.fill();
  c.restore();

  // rod: a quadratic curve from grip to tip, bending under load
  const grip = { x: 28 + lean * 0.4 + 34 + lean, y: -16 - 72 - (castSwing || 0) * 26 };
  const rodLen = 215;
  const baseAng = -0.62 - (castSwing || 0) * 0.9 + bend * 0.34;
  const tip = {
    x: grip.x + Math.cos(baseAng) * rodLen,
    y: grip.y + Math.sin(baseAng) * rodLen + bend * 66,
  };
  const ctrl = {
    x: grip.x + Math.cos(baseAng - 0.12) * rodLen * 0.55,
    y: grip.y + Math.sin(baseAng - 0.12) * rodLen * 0.55 + bend * 16,
  };
  c.strokeStyle = '#6b4423';
  c.lineWidth = 5;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(grip.x - 26, grip.y + 16);
  c.lineTo(grip.x, grip.y);
  c.stroke();
  c.strokeStyle = '#8a5a33';
  c.lineWidth = 3.4;
  c.beginPath();
  c.moveTo(grip.x, grip.y);
  c.quadraticCurveTo(ctrl.x, ctrl.y, tip.x, tip.y);
  c.stroke();
  // reel
  c.fillStyle = '#c9a227';
  c.beginPath(); c.arc(grip.x - 4, grip.y + 12, 8, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#7a5c14';
  c.beginPath(); c.arc(grip.x - 4, grip.y + 12, 3.4, 0, Math.PI * 2); c.fill();

  c.restore();
  return { x: x + tip.x, y: y + tip.y, gripX: x + grip.x, gripY: y + grip.y };
}

export function drawLantern(c, x, y, r, glow) {
  if (glow !== false) {
    const g = c.createRadialGradient(x, y, 0, x, y, r * 3.4);
    g.addColorStop(0, 'rgba(255,205,110,0.55)');
    g.addColorStop(1, 'rgba(255,205,110,0)');
    c.fillStyle = g;
    c.beginPath(); c.arc(x, y, r * 3.4, 0, Math.PI * 2); c.fill();
  }
  c.fillStyle = '#ffdf9e';
  c.beginPath();
  c.ellipse(x, y, r * 0.82, r, 0, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = 'rgba(190,90,30,0.75)';
  c.lineWidth = 1.6;
  for (const k of [-0.55, -0.28, 0, 0.28, 0.55]) {
    c.beginPath();
    c.ellipse(x, y, Math.abs(r * 0.82 * Math.cos(k * 1.9)) + 1, r, 0, 0, Math.PI * 2);
    c.stroke();
  }
  c.fillStyle = '#8a3b1d';
  c.fillRect(x - r * 0.4, y - r - 4, r * 0.8, 5);
  c.fillRect(x - r * 0.4, y + r - 1, r * 0.8, 5);
  c.strokeStyle = '#c0392b';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(x, y + r + 4);
  c.lineTo(x, y + r + 13);
  c.stroke();
}

export function drawReeds(c, x, waterY, t, scale, color) {
  c.save();
  c.translate(x, waterY);
  c.scale(scale || 1, scale || 1);
  c.strokeStyle = color || '#2e6b4f';
  c.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const bx = (i - 3) * 9;
    const sway = Math.sin(t * 1.3 + i * 1.1 + x * 0.01) * 6;
    const hgt = 66 + ((i * 37) % 44);
    c.lineWidth = 3.4;
    c.beginPath();
    c.moveTo(bx, 6);
    c.quadraticCurveTo(bx + sway * 0.4, -hgt * 0.6, bx + sway, -hgt);
    c.stroke();
    if (i % 3 === 0) {
      c.fillStyle = '#7a4a21';
      c.beginPath();
      c.ellipse(bx + sway, -hgt - 8, 4.5, 13, sway * 0.02, 0, Math.PI * 2);
      c.fill();
    }
  }
  c.restore();
}

export function drawMarketStall(c, x, waterY, t, scale) {
  c.save();
  c.translate(x, waterY);
  c.scale(scale || 1, scale || 1);
  // raft
  c.fillStyle = '#6b4423';
  c.fillRect(-86, -8, 172, 12);
  c.fillStyle = '#7d5230';
  for (let i = 0; i < 6; i++) c.fillRect(-86 + i * 29, -8, 3, 12);
  // posts + awning
  c.strokeStyle = '#4a2f18';
  c.lineWidth = 5;
  c.beginPath(); c.moveTo(-72, -8); c.lineTo(-72, -96); c.stroke();
  c.beginPath(); c.moveTo(72, -8); c.lineTo(72, -96); c.stroke();
  for (let i = 0; i < 8; i++) {
    c.fillStyle = i % 2 ? '#f4e3c2' : '#c0392b';
    const ax = -88 + i * 22;
    c.beginPath();
    c.moveTo(ax, -96);
    c.lineTo(ax + 22, -96);
    c.lineTo(ax + 18, -122);
    c.lineTo(ax + 4, -122);
    c.closePath(); c.fill();
  }
  // counter with fish on ice
  c.fillStyle = '#8a5a33';
  c.fillRect(-74, -44, 148, 36);
  c.fillStyle = '#dff3f8';
  c.fillRect(-74, -50, 148, 10);
  const fishCols = ['#ffb84d', '#5fb6e8', '#e4572e', '#7fd08a'];
  for (let i = 0; i < 4; i++) {
    c.fillStyle = fishCols[i];
    const fx = -52 + i * 36;
    c.beginPath();
    c.ellipse(fx, -54, 15, 6, 0, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.moveTo(fx - 14, -54); c.lineTo(fx - 23, -61); c.lineTo(fx - 23, -47);
    c.closePath(); c.fill();
    c.fillStyle = '#14202e';
    c.beginPath(); c.arc(fx + 9, -55, 1.8, 0, Math.PI * 2); c.fill();
  }
  // hanging lanterns + sign
  drawLantern(c, -58, -78 + Math.sin(t * 2) * 2, 10);
  drawLantern(c, 58, -78 + Math.cos(t * 1.7) * 2, 10);
  c.fillStyle = '#3a2612';
  roundRect(c, -34, -92, 68, 22, 4);
  c.fill();
  c.fillStyle = '#ffd97d';
  c.font = 'bold 13px Georgia, serif';
  c.textAlign = 'center';
  c.fillText('MARKET', 0, -77);
  c.restore();
}
