// Lantern Tide — HUD, market orders, catch card, collection log and shop panels.
// Panels are drawn on the same canvas; clickable regions register into S.buttons.

import { SPECIES, SPOTS, BAITS, RODS, LINES, RARITY, priceOf } from './data.js';
import { drawFish, drawLantern, roundRect, star } from './art.js';

export const W = 1280;
export const H = 720;

export function panel(c, x, y, w, h, alpha) {
  c.save();
  c.shadowColor = 'rgba(6,24,40,0.45)';
  c.shadowBlur = 18;
  c.shadowOffsetY = 6;
  c.fillStyle = `rgba(16,38,56,${alpha == null ? 0.88 : alpha})`;
  roundRect(c, x, y, w, h, 16);
  c.fill();
  c.restore();
  c.strokeStyle = 'rgba(255,217,125,0.55)';
  c.lineWidth = 1.6;
  roundRect(c, x, y, w, h, 16);
  c.stroke();
}

export function text(c, str, x, y, size, color, align, weight, font) {
  c.fillStyle = color || '#f4ead2';
  c.font = `${weight || ''} ${size}px ${font || 'Georgia, "Times New Roman", serif'}`.trim();
  c.textAlign = align || 'left';
  c.textBaseline = 'alphabetic';
  c.fillText(str, x, y);
}

export function coin(c, x, y, r) {
  c.fillStyle = '#ffd24d';
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#c98f16';
  c.lineWidth = 2;
  c.beginPath(); c.arc(x, y, r - 2.5, 0, Math.PI * 2); c.stroke();
  c.fillStyle = '#a8740e';
  c.font = `bold ${r * 1.15}px Georgia, serif`;
  c.textAlign = 'center';
  c.fillText('◍', x, y + r * 0.42);
}

export function button(c, S, x, y, w, h, label, action, opts) {
  const o = opts || {};
  const hover = S.mouse.x >= x && S.mouse.x <= x + w && S.mouse.y >= y && S.mouse.y <= y + h;
  c.fillStyle = o.disabled ? 'rgba(90,105,115,0.85)' : hover ? '#e4572e' : (o.fill || '#b23a1d');
  roundRect(c, x, y, w, h, 10);
  c.fill();
  c.strokeStyle = 'rgba(255,217,125,0.8)';
  c.lineWidth = 1.4;
  roundRect(c, x, y, w, h, 10);
  c.stroke();
  text(c, label, x + w / 2, y + h / 2 + (o.size || 16) * 0.36, o.size || 16, '#fff6e0', 'center', 'bold');
  if (!o.disabled) S.buttons.push({ x, y, w, h, action });
}

export function tideName(hour) {
  if (hour < 8.5) return 'dawn';
  if (hour < 17) return 'day';
  return 'dusk';
}

export function clockLabel(hour) {
  const hh = Math.floor(hour);
  const mm = Math.floor((hour - hh) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function drawHUD(c, S) {
  // top bar
  const grad = c.createLinearGradient(0, 0, 0, 64);
  grad.addColorStop(0, 'rgba(10,30,48,0.92)');
  grad.addColorStop(1, 'rgba(10,30,48,0.78)');
  c.fillStyle = grad;
  c.fillRect(0, 0, W, 64);
  c.fillStyle = 'rgba(255,217,125,0.7)';
  c.fillRect(0, 63, W, 2);

  drawLantern(c, 34, 30, 13, true);
  text(c, 'LANTERN TIDE', 58, 28, 21, '#ffd97d', 'left', 'bold');
  text(c, SPOTS[S.spot].name + ' · ' + SPOTS[S.spot].tag, 58, 50, 13.5, '#bfe0ea');

  coin(c, 470, 32, 12);
  text(c, `${S.coins}`, 490, 40, 22, '#ffe9a8', 'left', 'bold');
  text(c, 'coins', 490 + String(S.coins).length * 13 + 6, 40, 13, '#bfe0ea');

  text(c, `Day ${S.day}`, 650, 28, 19, '#f4ead2', 'left', 'bold');
  text(c, `${clockLabel(S.hour)} · ${tideName(S.hour)} tide · ${S.weather.name}`, 650, 50, 13.5, '#bfe0ea');

  text(c, `Caught today  ${S.dayCatch}`, 950, 28, 17, '#f4ead2', 'left', 'bold');
  coin(c, 950, 47, 8);
  text(c, `day's worth ${S.dayValue}  ·  creel ${S.creel.length}/12`, 964, 52, 13.5, '#ffe9a8');

  // reputation stars
  for (let i = 0; i < 5; i++) {
    c.fillStyle = i < S.rep ? '#ffd24d' : 'rgba(255,255,255,0.25)';
    star(c, 1160 + i * 24, 26, 10);
  }
  text(c, 'market rep', 1160, 52, 12, '#bfe0ea', 'left');
}

export function drawOrders(c, S, x, y, compact) {
  const w = compact ? 300 : 340;
  panel(c, x, y, w, 52 + S.orders.length * 62, 0.86);
  text(c, '⚑  MARKET ORDERS', x + 16, y + 30, 17, '#ffd97d', 'left', 'bold');
  text(c, 'fill before dusk', x + w - 14, y + 30, 12.5, '#bfe0ea', 'right');
  S.orders.forEach((ord, i) => {
    const oy = y + 46 + i * 62;
    const sp = SPECIES.find((s) => s.id === ord.species);
    c.fillStyle = ord.done ? 'rgba(90,160,90,0.35)' : 'rgba(255,255,255,0.07)';
    roundRect(c, x + 10, oy, w - 20, 54, 10);
    c.fill();
    drawFish(c, sp, x + 44, oy + 28, 52, false, S.t, { phase: i * 2 });
    text(c, sp.name, x + 80, oy + 22, 15.5, ord.done ? '#a8d8a8' : '#f4ead2', 'left', 'bold');
    text(c, `≥ ${ord.minKg.toFixed(1)} kg · ${ord.buyer}`, x + 80, oy + 42, 12.5, '#bfe0ea');
    coin(c, x + w - 58, oy + 24, 8);
    text(c, `${ord.pay}`, x + w - 46, oy + 30, 16, '#ffe9a8', 'left', 'bold');
    if (ord.done) {
      c.save();
      c.translate(x + w - 52, oy + 42);
      c.rotate(-0.18);
      c.strokeStyle = '#7fd08a';
      c.lineWidth = 2;
      roundRect(c, -30, -11, 60, 20, 4);
      c.stroke();
      text(c, 'FILLED', 0, 4, 12, '#7fd08a', 'center', 'bold');
      c.restore();
    }
  });
}

export function drawBottomBar(c, S) {
  const y = H - 58;
  const grad = c.createLinearGradient(0, y, 0, H);
  grad.addColorStop(0, 'rgba(10,30,48,0.72)');
  grad.addColorStop(1, 'rgba(10,30,48,0.94)');
  c.fillStyle = grad;
  c.fillRect(0, y, W, 58);
  c.fillStyle = 'rgba(255,217,125,0.6)';
  c.fillRect(0, y, W, 2);

  text(c, 'BAIT', 18, y + 22, 11, '#bfe0ea', 'left', 'bold');
  BAITS.forEach((b, i) => {
    const bx = 18 + i * 118;
    const sel = S.bait === b.id;
    const stock = S.baitStock[b.id] || 0;
    c.fillStyle = sel ? 'rgba(228,87,46,0.92)' : 'rgba(255,255,255,0.09)';
    roundRect(c, bx, y + 28, 110, 24, 8);
    c.fill();
    if (sel) {
      c.strokeStyle = '#ffd97d';
      c.lineWidth = 1.6;
      roundRect(c, bx, y + 28, 110, 24, 8);
      c.stroke();
    }
    text(c, `${i + 1} ${b.name} ×${stock}`, bx + 55, y + 45, 12.5, stock ? '#fff6e0' : '#8aa5b5', 'center', sel ? 'bold' : '');
    S.buttons.push({ x: bx, y: y + 28, w: 110, h: 24, action: 'bait:' + b.id });
  });

  button(c, S, 640, y + 12, 118, 36, '🎣 Cast', 'castHint', { size: 15 });
  button(c, S, 768, y + 12, 118, 36, '🏪 Market', 'openShop', { size: 15, fill: '#2e6b8e' });
  button(c, S, 896, y + 12, 118, 36, '📖 Log', 'openLog', { size: 15, fill: '#2e6b8e' });
  button(c, S, 1024, y + 12, 118, 36, '⛵ Spots', 'openSpots', { size: 15, fill: '#2e6b8e' });
  button(c, S, 1152, y + 12, 110, 36, S.muted ? '🔇 Sound' : '🔊 Sound', 'mute', { size: 15, fill: '#2e6b8e' });
}

export function drawCatchCard(c, S) {
  const card = S.catchCard;
  if (!card) return;
  const sp = card.species;
  const rar = RARITY[sp.rarity];
  const w = 560;
  const h = 380;
  const x = (W - w) / 2;
  const y = 120;
  c.fillStyle = 'rgba(6,20,34,0.45)';
  c.fillRect(0, 0, W, H);
  panel(c, x, y, w, h, 0.95);
  // rarity ribbon
  c.fillStyle = rar.color;
  roundRect(c, x + 22, y + 20, 150, 30, 8);
  c.fill();
  text(c, rar.name.toUpperCase(), x + 97, y + 41, 15, '#14202e', 'center', 'bold');
  if (card.record) text(c, '★ NEW RECORD ★', x + w - 24, y + 41, 16, '#ffd24d', 'right', 'bold');
  text(c, sp.name, x + w / 2, y + 92, 38, '#fff6e0', 'center', 'bold');
  // fish portrait in a water window
  const wg = c.createLinearGradient(0, y + 108, 0, y + 248);
  wg.addColorStop(0, '#3d9db5');
  wg.addColorStop(1, '#0d4763');
  c.fillStyle = wg;
  roundRect(c, x + 60, y + 108, w - 120, 140, 14);
  c.fill();
  c.save();
  roundRect(c, x + 60, y + 108, w - 120, 140, 14);
  c.clip();
  c.strokeStyle = 'rgba(255,255,255,0.35)';
  c.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    c.beginPath();
    for (let px = x + 60; px <= x + w - 60; px += 10) {
      const py = y + 122 + i * 30 + Math.sin(px * 0.05 + S.t * 2 + i) * 3;
      if (px === x + 60) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.stroke();
  }
  const size = Math.min(330, 150 + card.kg * 14);
  drawFish(c, sp, x + w / 2, y + 180, size, false, S.t, { wagSpeed: 9, mouthOpen: true });
  c.restore();
  const stats = [
    ['Weight', `${card.kg.toFixed(2)} kg`],
    ['Length', `${Math.round(18 + card.kg * 9)} cm`],
    ['Market price', `${card.price} coins`],
    ['Caught today', `#${S.dayCatch}`],
  ];
  stats.forEach((s, i) => {
    const sx = x + 52 + i * 122;
    text(c, s[0], sx, y + 282, 12.5, '#bfe0ea', 'left', 'bold');
    text(c, s[1], sx, y + 306, 19, '#ffe9a8', 'left', 'bold');
  });
  text(c, sp.note, x + w / 2, y + 336, 14.5, '#d8e8ee', 'center', 'italic');
  if (card.orderPay) {
    text(c, `⚑ Order filled for ${card.buyer}: +${card.orderPay} coins bonus!`, x + w / 2, y + 360, 16, '#7fd08a', 'center', 'bold');
  }
}

export function drawLog(c, S) {
  panel(c, 90, 84, 1100, 540, 0.96);
  text(c, '📖  ANGLER’S LOG', 126, 132, 30, '#ffd97d', 'left', 'bold');
  const found = SPECIES.filter((s) => S.collection[s.id]).length;
  text(c, `${found} of ${SPECIES.length} species · ${S.totalCatch} fish landed all-time`, 126, 160, 16, '#bfe0ea');
  button(c, S, 1046, 104, 108, 38, '✕ Close', 'closePanel', { size: 15 });

  // species grid
  const gx = 126;
  const gy = 182;
  const cw = 168;
  const ch = 92;
  SPECIES.forEach((sp, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    if (row > 3) return;
    const x = gx + col * (cw + 10);
    const y = gy + row * (ch + 10);
    const rec = S.collection[sp.id];
    c.fillStyle = rec ? 'rgba(255,255,255,0.09)' : 'rgba(255,255,255,0.03)';
    roundRect(c, x, y, cw, ch, 10);
    c.fill();
    c.strokeStyle = RARITY[sp.rarity].color;
    c.lineWidth = rec ? 1.6 : 0.7;
    roundRect(c, x, y, cw, ch, 10);
    c.stroke();
    if (rec) {
      drawFish(c, sp, x + cw / 2, y + 36, 94, false, S.t, { phase: i });
      text(c, sp.name, x + cw / 2, y + 66, 13.5, '#f4ead2', 'center', 'bold');
      text(c, `×${rec.count} · best ${rec.best.toFixed(2)} kg`, x + cw / 2, y + 84, 12, '#ffe9a8', 'center');
    } else {
      drawFish(c, sp, x + cw / 2, y + 34, 104, false, S.t, { silhouette: true, phase: i });
      text(c, '???', x + cw / 2, y + 66, 14, '#7d97a8', 'center', 'bold');
      text(c, `${SPOTS[sp.spot].name} · ${sp.tide}`, x + cw / 2, y + 84, 11.5, '#7d97a8', 'center');
    }
  });
  text(c, '…and rarer silhouettes wait in deeper water', gx, gy + 4 * (ch + 10) + 8, 13, '#7d97a8', 'left', 'italic');

  // ledger
  const lx = 856;
  panel(c, lx, 182, 298, 408, 0.7);
  text(c, '💰  DAY LEDGER', lx + 18, 216, 18, '#ffd97d', 'left', 'bold');
  let ly = 248;
  const lines = S.ledger.slice(-11);
  if (!lines.length) text(c, 'No sales yet today.', lx + 18, ly, 14, '#bfe0ea');
  lines.forEach((ln) => {
    text(c, ln.label, lx + 18, ly, 13.5, '#e8f0e8');
    text(c, (ln.amount >= 0 ? '+' : '') + ln.amount, lx + 280, ly, 13.5, ln.amount >= 0 ? '#7fd08a' : '#ff9d76', 'right', 'bold');
    ly += 26;
  });
  c.fillStyle = 'rgba(255,217,125,0.6)';
  c.fillRect(lx + 18, 522, 262, 2);
  text(c, 'What today was worth', lx + 18, 552, 15, '#f4ead2', 'left', 'bold');
  coin(c, lx + 208, 544, 9);
  text(c, `${S.dayValue}`, lx + 280, 552, 20, '#ffe9a8', 'right', 'bold');
  text(c, `Creel: ${S.creel.length} fish worth ${S.creel.reduce((a, f) => a + f.price, 0)}`, lx + 18, 578, 13.5, '#bfe0ea');
}

export function drawShop(c, S) {
  panel(c, 70, 84, 1140, 540, 0.96);
  text(c, '🏪  THE FLOATING MARKET', 106, 132, 30, '#ffd97d', 'left', 'bold');
  text(c, 'Sell the creel, stock bait, upgrade tackle — orders pay triple.', 106, 160, 16, '#bfe0ea');
  coin(c, 990, 122, 13);
  text(c, `${S.coins}`, 1012, 131, 24, '#ffe9a8', 'left', 'bold');
  button(c, S, 1086, 104, 108, 38, '✕ Close', 'closePanel', { size: 15 });

  // creel column
  const cx = 106;
  panel(c, cx, 182, 330, 408, 0.7);
  text(c, `🧺 CREEL (${S.creel.length}/12)`, cx + 18, 216, 18, '#ffd97d', 'left', 'bold');
  let cy = 246;
  S.creel.slice(0, 8).forEach((f) => {
    drawFish(c, f.species, cx + 48, cy - 5, 50, false, S.t, { phase: cy });
    text(c, f.species.name, cx + 78, cy, 14.5, '#f4ead2', 'left', 'bold');
    text(c, `${f.kg.toFixed(2)} kg`, cx + 78, cy + 17, 12, '#bfe0ea');
    coin(c, cx + 258, cy - 2, 8);
    text(c, `${f.price}`, cx + 312, cy + 4, 15, '#ffe9a8', 'right', 'bold');
    cy += 40;
  });
  if (!S.creel.length) text(c, 'Empty. The fish are waiting.', cx + 18, cy, 14.5, '#bfe0ea');
  const total = S.creel.reduce((a, f) => a + f.price, 0);
  button(c, S, cx + 18, 524, 294, 44, `Sell all for ${total} coins`, 'sellAll', { size: 17, disabled: !S.creel.length });

  // bait + tackle column
  const bx = 462;
  panel(c, bx, 182, 356, 408, 0.7);
  text(c, '🪱 BAIT & TACKLE', bx + 18, 216, 18, '#ffd97d', 'left', 'bold');
  let by = 244;
  BAITS.forEach((b) => {
    text(c, `${b.name} ×${S.baitStock[b.id] || 0}`, bx + 18, by, 15, '#f4ead2', 'left', 'bold');
    text(c, b.desc, bx + 18, by + 17, 11.5, '#bfe0ea');
    button(c, S, bx + 252, by - 18, 86, 34, `Buy · ${b.price}`, 'buyBait:' + b.id, { size: 13.5, disabled: S.coins < b.price, fill: '#2e6b8e' });
    by += 46;
  });
  by += 6;
  const nextRod = RODS[S.rod + 1];
  text(c, `🎣 ${RODS[S.rod].name}`, bx + 18, by, 15, '#f4ead2', 'left', 'bold');
  text(c, nextRod ? `Next: ${nextRod.name}` : 'Best rod on the water.', bx + 18, by + 17, 11.5, '#bfe0ea');
  if (nextRod) button(c, S, bx + 232, by - 18, 106, 34, `Upgrade · ${nextRod.price}`, 'buyRod', { size: 13, disabled: S.coins < nextRod.price });
  by += 52;
  const nextLine = LINES[S.line + 1];
  text(c, `🧵 ${LINES[S.line].name}`, bx + 18, by, 15, '#f4ead2', 'left', 'bold');
  text(c, nextLine ? `Next: ${nextLine.name}` : 'Strongest line woven.', bx + 18, by + 17, 11.5, '#bfe0ea');
  if (nextLine) button(c, S, bx + 232, by - 18, 106, 34, `Upgrade · ${nextLine.price}`, 'buyLine', { size: 13, disabled: S.coins < nextLine.price });

  // orders column
  drawOrders(c, S, 844, 182, false);
  text(c, 'Orders refresh at dawn.', 844, 182 + 52 + S.orders.length * 62 + 30, 13, '#bfe0ea', 'left', 'italic');
  text(c, `Weather: ${S.weather.name} — ${S.weather.desc}`, 844, 182 + 52 + S.orders.length * 62 + 56, 13, '#bfe0ea');
}

export function drawSpots(c, S) {
  panel(c, 190, 150, 900, 400, 0.96);
  text(c, '⛵  FISHING SPOTS', 226, 202, 30, '#ffd97d', 'left', 'bold');
  button(c, S, 946, 172, 108, 38, '✕ Close', 'closePanel', { size: 15 });
  SPOTS.forEach((spot, i) => {
    const x = 226 + i * 214;
    const y = 232;
    const unlocked = S.coins >= spot.unlock || S.unlockedSpots.includes(i);
    const here = S.spot === i;
    const g = c.createLinearGradient(0, y, 0, y + 210);
    g.addColorStop(0, spot.sky[1]);
    g.addColorStop(0.55, spot.water[0]);
    g.addColorStop(1, spot.water[2]);
    c.fillStyle = g;
    roundRect(c, x, y, 196, 210, 14);
    c.fill();
    c.strokeStyle = here ? '#ffd24d' : 'rgba(255,255,255,0.4)';
    c.lineWidth = here ? 3 : 1.4;
    roundRect(c, x, y, 196, 210, 14);
    c.stroke();
    drawLantern(c, x + 34, y + 42, 11, true);
    const pool = SPECIES.filter((s) => s.spot === i);
    drawFish(c, pool[pool.length - 1], x + 104, y + 128, 118, false, S.t, { silhouette: !unlocked, phase: i * 3 });
    text(c, spot.name, x + 98, y + 182, 17, '#fff6e0', 'center', 'bold');
    text(c, spot.tag, x + 98, y + 202, 11.5, '#e8f4f8', 'center');
    if (here) text(c, '⚓ YOU ARE HERE', x + 98, y + 30, 13, '#ffd24d', 'center', 'bold');
    else if (unlocked) button(c, S, x + 38, y + 222, 120, 38, 'Sail here', 'spot:' + i, { size: 15 });
    else button(c, S, x + 28, y + 222, 140, 38, `Unlock · ${spot.unlock}`, 'unlockSpot:' + i, { size: 14, disabled: S.coins < spot.unlock, fill: '#2e6b8e' });
  });
  text(c, 'Deeper water holds rarer fish — and the market knows it.', 640, 528, 15, '#bfe0ea', 'center', 'italic');
}

export function drawTitle(c, S) {
  c.fillStyle = 'rgba(8,22,38,0.42)';
  c.fillRect(0, 0, W, H);
  drawLantern(c, 470, 150, 26, true);
  drawLantern(c, 810, 150, 26, true);
  text(c, 'LANTERN TIDE', W / 2, 196, 76, '#ffd97d', 'center', 'bold');
  text(c, 'the night-market fishing game', W / 2, 234, 24, '#f4ead2', 'center', 'italic');
  panel(c, 340, 268, 600, 208, 0.88);
  const lines = [
    'Cast into lantern-lit water. Fight the fish on the line.',
    'Fill the floating market’s orders before dusk —',
    'the right species, at the right weight, pays triple.',
    '',
    'Hold mouse / SPACE to charge a cast, release to throw.',
    'Strike when the bobber plunges. Reel with SPACE,',
    'ease off when the tension needle screams red.',
  ];
  lines.forEach((ln, i) => text(c, ln, W / 2, 306 + i * 25, 17.5, i < 3 ? '#ffe9a8' : '#d8e8ee', 'center', i < 3 ? 'bold' : ''));
  button(c, S, 520, 512, 240, 56, '🎣  Start fishing', 'start', { size: 21 });
  text(c, 'Mouse + keyboard · sound on for splashes · progress saves in your browser', W / 2, 606, 14, '#bfe0ea', 'center');
}

export function drawDayEnd(c, S) {
  c.fillStyle = 'rgba(8,22,38,0.55)';
  c.fillRect(0, 0, W, H);
  panel(c, 390, 130, 500, 430, 0.96);
  drawLantern(c, W / 2, 196, 22, true);
  text(c, `Day ${S.day} is done`, W / 2, 262, 38, '#ffd97d', 'center', 'bold');
  text(c, 'The market lanterns dim. Here is what the day was worth:', W / 2, 292, 15.5, '#bfe0ea', 'center', 'italic');
  const rows = [
    ['Fish caught', `${S.dayCatch}`],
    ['Orders filled', `${S.orders.filter((o) => o.done).length} of ${S.orders.length}`],
    ['Best fish', S.dayBest ? `${S.dayBest.species.name} · ${S.dayBest.kg.toFixed(2)} kg` : '—'],
    ['Day’s worth', `${S.dayValue} coins`],
    ['Coins in purse', `${S.coins}`],
  ];
  rows.forEach((r, i) => {
    const y = 338 + i * 36;
    text(c, r[0], 470, y, 17, '#d8e8ee');
    text(c, r[1], 810, y, 17, '#ffe9a8', 'right', 'bold');
  });
  button(c, S, 520, 486, 240, 52, '🌅  Next dawn', 'nextDay', { size: 19 });
}

export function creelValue(S) {
  return S.creel.reduce((a, f) => a + f.price, 0);
}

export { priceOf };
