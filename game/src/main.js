// Lantern Tide — a night-market fishing game.
// Cast for the floating market: fill its orders before dusk, sell the creel,
// upgrade your tackle, and sail to deeper, stranger water.
//
// Loop: aim -> charge cast -> bobber -> strike -> reel fight -> catch card ->
// creel / order bonus -> market shop -> next cast. Days run dawn to dusk;
// weather, tide and bait decide which of the 27 species are feeding.

import { SPECIES, SPOTS, BAITS, RODS, LINES, BUYERS, WEATHERS, RARITY, speciesAt, priceOf } from './data.js';
import { drawFish, drawBoat, drawLantern, drawReeds, drawMarketStall, roundRect, star } from './art.js';
import { ensureAudio, sfx } from './audio.js';
import {
  W, H, panel, text, coin, button, tideName, drawHUD, drawOrders,
  drawBottomBar, drawCatchCard, drawLog, drawShop, drawSpots, drawTitle, drawDayEnd,
} from './ui.js';

const WATER_Y = 452;
const canvas = document.getElementById('game');
const c = canvas.getContext('2d');
canvas.width = W;
canvas.height = H;

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
let seed = Number(params.get('seed') || 7);
function rand() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}
function pick(arr) { return arr[Math.floor(rand() * arr.length)]; }
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function lerp(a, b, k) { return a + (b - a) * k; }

const S = {
  mode: 'title', // title | idle | charging | casting | waiting | bite | fight | card | dayEnd
  panel: null, // null | shop | log | spots
  t: 0,
  coins: 60,
  day: 1,
  hour: 7.2,
  weather: WEATHERS[0],
  spot: 0,
  unlockedSpots: [0],
  bait: 'worm',
  baitStock: { crumb: 8, worm: 8, shrimp: 3, crab: 0, petal: 0 },
  rod: 0,
  line: 0,
  rep: 1,
  creel: [],
  collection: {},
  totalCatch: 0,
  dayCatch: 0,
  dayValue: 0,
  dayBest: null,
  ledger: [],
  orders: [],
  mouse: { x: 800, y: 300, down: false },
  keys: {},
  buttons: [],
  muted: false,
  power: 0,
  powerDir: 1,
  castSwing: 0,
  lure: null,
  bobber: null,
  biteTimer: 0,
  nibbles: 0,
  hooked: null,
  fight: null,
  catchCard: null,
  cardTimer: 0,
  toast: null,
  particles: [],
  ripples: [],
  shadows: [],
  birds: [],
  message: '',
  messageTimer: 0,
};

function save() {
  if (SHOT) return;
  try {
    localStorage.setItem('lantern-tide', JSON.stringify({
      coins: S.coins, day: S.day, spot: S.spot, unlockedSpots: S.unlockedSpots,
      baitStock: S.baitStock, rod: S.rod, line: S.line, rep: S.rep,
      collection: S.collection, totalCatch: S.totalCatch,
    }));
  } catch (e) { /* private mode */ }
}

function load() {
  try {
    const raw = localStorage.getItem('lantern-tide');
    if (!raw) return;
    const d = JSON.parse(raw);
    Object.assign(S, {
      coins: d.coins ?? S.coins, day: d.day ?? 1, spot: d.spot ?? 0,
      unlockedSpots: d.unlockedSpots || [0], baitStock: d.baitStock || S.baitStock,
      rod: d.rod || 0, line: d.line || 0, rep: d.rep || 1,
      collection: d.collection || {}, totalCatch: d.totalCatch || 0,
    });
  } catch (e) { /* fresh start */ }
}

function toast(msg, color) {
  S.toast = { msg, color: color || '#ffe9a8', until: S.t + 3.2 };
}

function ledger(label, amount) {
  S.ledger.push({ label, amount });
  if (amount > 0) S.dayValue += amount;
}

function makeOrders() {
  const pool = [];
  for (const spotIdx of S.unlockedSpots) pool.push(...speciesAt(spotIdx));
  const chosen = [];
  const guard = new Set();
  while (chosen.length < 3 && guard.size < pool.length) {
    // bias toward mid-rarity so orders feel achievable but valuable
    const sp = pick(pool);
    if (guard.has(sp.id)) continue;
    guard.add(sp.id);
    const minKg = sp.kg[0] + (sp.kg[1] - sp.kg[0]) * (0.35 + rand() * 0.35);
    chosen.push({
      species: sp.id,
      minKg,
      buyer: pick(BUYERS),
      pay: Math.round(priceOf(sp, minKg) * 2.2),
      done: false,
    });
  }
  S.orders = chosen;
}

function newDay(first) {
  if (!first) {
    S.day += 1;
    sfx.dawn();
  }
  S.hour = 6.4;
  S.dayCatch = 0;
  S.dayValue = 0;
  S.dayBest = null;
  S.ledger = [];
  S.weather = pick(WEATHERS);
  makeOrders();
  S.mode = 'idle';
  S.panel = null;
  toast(`Day ${S.day} — ${S.weather.name}. ${S.weather.desc}`);
  save();
}

// ---------- fish selection ----------

function rollSpecies(depthZone) {
  const tide = tideName(S.hour);
  const pool = speciesAt(S.spot).map((sp) => {
    let w = [100, 55, 24, 8, 2.2][sp.rarity];
    if (sp.bait === S.bait) w *= 3.2;
    if (sp.tide === tide) w *= 2.4;
    else if (sp.tide !== 'day') w *= 0.45;
    if (depthZone === 'far') w *= sp.rarity >= 2 ? 1.9 : 0.75;
    if (depthZone === 'near') w *= sp.rarity >= 2 ? 0.5 : 1.25;
    w *= sp.rarity >= 2 ? S.weather.rare : S.weather.bite;
    // an open market order for this species makes it a little more present:
    // the market's lanterns draw what the market wants.
    if (S.orders.some((o) => !o.done && o.species === sp.id)) w *= 1.7;
    return { sp, w };
  });
  const total = pool.reduce((a, p) => a + p.w, 0);
  let r = rand() * total;
  for (const p of pool) {
    r -= p.w;
    if (r <= 0) return p.sp;
  }
  return pool[0].sp;
}

function rollWeight(sp) {
  const k = Math.pow(rand(), 1.6); // most fish modest, a few whoppers
  return sp.kg[0] + (sp.kg[1] - sp.kg[0]) * k;
}

// ---------- actions ----------

function startCharge() {
  if (S.mode !== 'idle' || S.panel) return;
  if ((S.baitStock[S.bait] || 0) <= 0) {
    toast(`Out of ${BAITS.find((b) => b.id === S.bait).name}! Buy more at the market.`, '#ff9d76');
    S.panel = 'shop';
    return;
  }
  if (S.creel.length >= 12) {
    toast('Creel is full — sell at the market first!', '#ff9d76');
    S.panel = 'shop';
    return;
  }
  S.mode = 'charging';
  S.power = 0;
  S.powerDir = 1;
}

function releaseCast() {
  if (S.mode !== 'charging') return;
  S.baitStock[S.bait] -= 1;
  const power = S.power / 100;
  const aimX = clamp(S.mouse.x, 520, 1190);
  const targetX = clamp(430 + power * 760 * RODS[S.rod].power * 0.82 + (aimX - 850) * 0.18, 500, 1200);
  S.lure = {
    x: 560, y: WATER_Y - 190, sx: 560, sy: WATER_Y - 190,
    tx: targetX, ty: WATER_Y + 6, k: 0,
    depth: targetX > 950 ? 'far' : targetX > 700 ? 'mid' : 'near',
  };
  S.mode = 'casting';
  S.castSwing = 1;
  sfx.cast();
  S.hour += 0.04;
}

function landLure() {
  const lure = S.lure;
  S.bobber = { x: lure.tx, y: WATER_Y + 4, depth: lure.depth, dip: 0 };
  S.lure = null;
  S.mode = 'waiting';
  S.nibbles = 0;
  const base = 2.2 + rand() * 3.4;
  S.biteTimer = base / S.weather.bite;
  splash(lure.tx, WATER_Y + 4, 14, 0.7);
  ripple(lure.tx, WATER_Y + 8);
  sfx.plop();
}

function strike() {
  if (S.mode === 'bite') {
    const sp = rollSpecies(S.bobber.depth);
    const kg = rollWeight(sp);
    S.hooked = { species: sp, kg };
    const strength = 0.55 + sp.rarity * 0.34 + kg / Math.max(2, sp.kg[1]) * 0.55;
    S.fight = {
      dist: clamp((S.bobber.x - 430) / 22, 14, 34),
      tension: 42,
      stamina: 46 + strength * 62,
      maxStamina: 46 + strength * 62,
      strength,
      phase: rand() * 10,
      burst: 0,
      burstTimer: 1.2,
      fishX: S.bobber.x,
      fishY: WATER_Y + 60 + rand() * 90,
      leap: 0,
      perfect: 0,
    };
    S.mode = 'fight';
    S.bobber = null;
    splash(S.fight.fishX, WATER_Y + 4, 30, 1.2);
    sfx.hook();
    sfx.bigSplash();
    toast(`Hooked! Something ${sp.rarity >= 2 ? 'rare' : 'strong'} is on the line…`);
  } else if (S.mode === 'waiting') {
    // struck too early: the fish spooks
    splash(S.bobber.x, WATER_Y + 4, 18, 0.9);
    sfx.escape();
    toast('Too soon — it spooked!', '#ff9d76');
    S.bobber = null;
    S.mode = 'idle';
  }
}

function landFish() {
  const { species: sp, kg } = S.hooked;
  const price = priceOf(sp, kg);
  S.creel.push({ species: sp, kg, price });
  S.dayCatch += 1;
  S.totalCatch += 1;
  if (!S.dayBest || kg > S.dayBest.kg) S.dayBest = { species: sp, kg };
  const rec = S.collection[sp.id] || { count: 0, best: 0 };
  const record = kg > rec.best && rec.count > 0;
  rec.count += 1;
  rec.best = Math.max(rec.best, kg);
  S.collection[sp.id] = rec;

  let orderPay = 0;
  let buyer = null;
  const ord = S.orders.find((o) => !o.done && o.species === sp.id && kg >= o.minKg);
  if (ord) {
    ord.done = true;
    orderPay = ord.pay;
    buyer = ord.buyer;
    S.coins += orderPay;
    ledger(`Order: ${sp.name}`, orderPay);
    if (S.orders.every((o) => o.done)) {
      S.rep = Math.min(5, S.rep + 1);
      toast('All orders filled! The market raises your reputation ★');
    }
    sfx.order();
    sfx.coin();
  }
  S.catchCard = { species: sp, kg, price, record, orderPay, buyer };
  S.cardTimer = 0;
  S.mode = 'card';
  S.fight = null;
  S.hooked = null;
  splash(470, WATER_Y + 2, 42, 1.5);
  sfx.catchJingle(sp.rarity);
  sfx.bigSplash();
  S.hour += 0.1;
  save();
}

function loseFish(reason) {
  const sp = S.hooked ? S.hooked.species : null;
  splash(S.fight ? S.fight.fishX : 800, WATER_Y + 4, 34, 1.3);
  sfx.escape();
  toast(reason === 'snap'
    ? `The line snapped! ${sp ? 'That was a ' + sp.name + '…' : ''}`
    : `It threw the hook${sp ? ' — a ' + sp.name + ' got away' : ''}.`, '#ff9d76');
  S.fight = null;
  S.hooked = null;
  S.mode = 'idle';
  S.hour += 0.06;
}

function sellAll() {
  if (!S.creel.length) return;
  const total = S.creel.reduce((a, f) => a + f.price, 0);
  const n = S.creel.length;
  S.coins += total;
  ledger(`Sold ${n} fish at market`, total);
  S.creel = [];
  sfx.coin();
  toast(`Sold ${n} fish for ${total} coins. The stall keeper bows.`);
  save();
}

function doAction(action) {
  ensureAudio();
  if (action === 'start') { sfx.click(); newDay(true); return; }
  if (action === 'nextDay') { newDay(false); return; }
  if (action === 'closePanel') { S.panel = null; sfx.click(); return; }
  if (action === 'openShop') { S.panel = 'shop'; sfx.click(); return; }
  if (action === 'openLog') { S.panel = 'log'; sfx.click(); return; }
  if (action === 'openSpots') { S.panel = 'spots'; sfx.click(); return; }
  if (action === 'mute') { S.muted = !S.muted; return; }
  if (action === 'castHint') { toast('Hold mouse or SPACE on the water, release to cast.'); return; }
  if (action === 'sellAll') { sellAll(); return; }
  if (action.startsWith('bait:')) {
    S.bait = action.slice(5);
    sfx.click();
    return;
  }
  if (action.startsWith('buyBait:')) {
    const b = BAITS.find((x) => x.id === action.slice(8));
    if (S.coins >= b.price) {
      S.coins -= b.price;
      S.baitStock[b.id] = (S.baitStock[b.id] || 0) + 5;
      ledger(`Bait: ${b.name} ×5`, -b.price);
      sfx.coin();
      save();
    }
    return;
  }
  if (action === 'buyRod') {
    const next = RODS[S.rod + 1];
    if (next && S.coins >= next.price) {
      S.coins -= next.price;
      S.rod += 1;
      ledger(`Rod: ${next.name}`, -next.price);
      toast(`New rod: ${next.name}!`);
      sfx.coin();
      save();
    }
    return;
  }
  if (action === 'buyLine') {
    const next = LINES[S.line + 1];
    if (next && S.coins >= next.price) {
      S.coins -= next.price;
      S.line += 1;
      ledger(`Line: ${next.name}`, -next.price);
      toast(`New line: ${next.name}!`);
      sfx.coin();
      save();
    }
    return;
  }
  if (action.startsWith('spot:')) {
    S.spot = Number(action.slice(5));
    S.panel = null;
    S.shadows = [];
    toast(`You sail to ${SPOTS[S.spot].name}.`);
    sfx.click();
    save();
    return;
  }
  if (action.startsWith('unlockSpot:')) {
    const i = Number(action.slice(11));
    if (S.coins >= SPOTS[i].unlock && !S.unlockedSpots.includes(i)) {
      S.coins -= SPOTS[i].unlock;
      S.unlockedSpots.push(i);
      ledger(`Chart: ${SPOTS[i].name}`, -SPOTS[i].unlock);
      S.spot = i;
      S.panel = null;
      toast(`${SPOTS[i].name} unlocked! New species await.`);
      sfx.order();
      save();
    }
    return;
  }
}

// ---------- particles ----------

function splash(x, y, n, power) {
  for (let i = 0; i < n; i++) {
    S.particles.push({
      x: x + (rand() - 0.5) * 26, y,
      vx: (rand() - 0.5) * 190 * power,
      vy: -(90 + rand() * 240) * power,
      life: 0.55 + rand() * 0.5, age: 0,
      r: 2.4 + rand() * 4.2,
    });
  }
}

function ripple(x, y) {
  S.ripples.push({ x, y, r: 6, age: 0 });
}

function sparkle(x, y, n, color) {
  for (let i = 0; i < n; i++) {
    S.particles.push({
      x: x + (rand() - 0.5) * 60, y: y + (rand() - 0.5) * 30,
      vx: (rand() - 0.5) * 40, vy: -30 - rand() * 50,
      life: 0.8 + rand() * 0.6, age: 0, r: 2 + rand() * 2.4, color,
    });
  }
}

// ---------- update ----------

function update(dt) {
  S.t += dt;
  S.castSwing = Math.max(0, S.castSwing - dt * 2.2);
  if (S.messageTimer > 0) S.messageTimer -= dt;

  for (const p of S.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += (p.color ? -60 : 620) * dt;
  }
  S.particles = S.particles.filter((p) => p.age < p.life);
  for (const r of S.ripples) { r.age += dt; r.r += dt * 46; }
  S.ripples = S.ripples.filter((r) => r.age < 1.6);

  // ambient fish shadows
  if (S.shadows.length < 7 && rand() < dt * 0.7) {
    const pool = speciesAt(S.spot);
    S.shadows.push({
      sp: pick(pool), x: 480 + rand() * 760, y: WATER_Y + 46 + rand() * 150,
      dir: rand() < 0.5 ? 1 : -1, speed: 22 + rand() * 38, len: 44 + rand() * 66, phase: rand() * 9,
    });
  }
  for (const sh of S.shadows) {
    sh.x += sh.dir * sh.speed * dt;
    sh.y += Math.sin(S.t * 1.6 + sh.phase) * 9 * dt;
    if (sh.x < 430) sh.dir = 1;
    if (sh.x > 1240) sh.dir = -1;
  }
  if (S.birds.length < 4 && rand() < dt * 0.12) {
    S.birds.push({ x: -40, y: 90 + rand() * 110, speed: 42 + rand() * 30, phase: rand() * 9 });
  }
  for (const b of S.birds) b.x += b.speed * dt;
  S.birds = S.birds.filter((b) => b.x < W + 60);

  if (S.panel || S.mode === 'title' || S.mode === 'dayEnd') return;

  // clock
  if (S.mode !== 'card') S.hour += dt * 0.011;
  if (S.hour >= 20 && S.mode !== 'fight' && S.mode !== 'card') {
    S.mode = 'dayEnd';
    S.bobber = null;
    return;
  }

  if (S.mode === 'charging') {
    S.power += S.powerDir * dt * 105;
    if (S.power >= 100) { S.power = 100; S.powerDir = -1; }
    if (S.power <= 0) { S.power = 0; S.powerDir = 1; }
  } else if (S.mode === 'casting' && S.lure) {
    S.lure.k += dt * 1.55;
    const k = Math.min(1, S.lure.k);
    S.lure.x = lerp(S.lure.sx, S.lure.tx, k);
    S.lure.y = lerp(S.lure.sy, S.lure.ty, k) - Math.sin(k * Math.PI) * 150;
    if (k >= 1) landLure();
  } else if (S.mode === 'waiting' && S.bobber) {
    S.biteTimer -= dt;
    S.bobber.dip = Math.max(0, S.bobber.dip - dt * 3);
    if (S.biteTimer < 1.1 && S.nibbles < 2 && rand() < dt * 2.4) {
      S.nibbles += 1;
      S.bobber.dip = 1;
      ripple(S.bobber.x, WATER_Y + 8);
      sfx.nibble();
    }
    if (rand() < dt * 0.8) ripple(S.bobber.x + (rand() - 0.5) * 60, WATER_Y + 10 + rand() * 16);
    if (S.biteTimer <= 0) {
      S.mode = 'bite';
      S.biteTimer = 0.95;
      S.bobber.dip = 2.2;
      splash(S.bobber.x, WATER_Y + 4, 16, 0.9);
      ripple(S.bobber.x, WATER_Y + 8);
      sfx.bite();
    }
  } else if (S.mode === 'bite') {
    S.biteTimer -= dt;
    if (S.biteTimer <= 0) {
      toast('It stole the bait and vanished…', '#ff9d76');
      sfx.escape();
      S.bobber = null;
      S.mode = 'idle';
    }
  } else if (S.mode === 'fight' && S.fight) {
    updateFight(dt);
  } else if (S.mode === 'card') {
    S.cardTimer += dt;
    if (S.cardTimer > 4.2) dismissCard();
  }
}

function dismissCard() {
  S.catchCard = null;
  S.mode = S.hour >= 20 ? 'dayEnd' : 'idle';
}

function updateFight(dt) {
  const f = S.fight;
  const sp = S.hooked.species;
  const reeling = S.mouse.down || S.keys[' '];
  f.burstTimer -= dt;
  if (f.burstTimer <= 0) {
    f.burstTimer = 0.9 + rand() * 1.5;
    const temper = sp.fight;
    f.burst = temper === 'brute' ? 0.75 + rand() * 0.4
      : temper === 'runner' ? (rand() < 0.55 ? 1.25 : 0.25)
      : temper === 'trickster' ? (rand() < 0.5 ? 1.1 : 0.1)
      : temper === 'jumper' ? (rand() < 0.4 ? 1.0 : 0.35)
      : temper === 'diver' ? 0.55 + rand() * 0.5
      : 0.4 + rand() * 0.45;
    if (temper === 'jumper' && f.burst > 0.9 && f.leap <= 0) {
      f.leap = 0.85;
      splash(f.fishX, WATER_Y + 4, 26, 1.25);
      sfx.splash();
    }
  }
  f.leap = Math.max(0, f.leap - dt);

  const rodPower = RODS[S.rod].power;
  const lineStrength = LINES[S.line].strength;
  const pull = f.burst * f.strength;

  if (reeling) {
    f.tension += (26 + pull * 34) * dt / lineStrength;
    const gain = (2.6 * rodPower) * (f.tension > 88 ? 0.35 : 1) * (1.15 - f.burst * 0.45);
    f.dist -= Math.max(0.25, gain) * dt * 2.1;
    if (f.tension >= 42 && f.tension <= 78) {
      f.stamina -= dt * 13 * rodPower;
      f.perfect += dt;
    } else {
      f.stamina -= dt * 5;
    }
    if (rand() < dt * 22) sfx.reelTick();
    if (f.tension > 84 && rand() < dt * 3) sfx.strain();
  } else {
    f.tension -= 46 * dt;
    f.dist += pull * dt * 3.4;
    f.stamina -= dt * 1.6;
  }
  f.tension = clamp(f.tension, 0, 104);
  f.stamina = Math.max(0, f.stamina);
  // a tired fish comes in almost on its own
  if (f.stamina <= 0) f.dist -= dt * 7;

  const targetX = 452 + f.dist * 21;
  f.fishX = lerp(f.fishX, targetX, Math.min(1, dt * 3.2));
  const depthBase = sp.fight === 'diver' ? WATER_Y + 128 : WATER_Y + 74;
  f.fishY = lerp(f.fishY, depthBase + Math.sin(S.t * 2.2 + f.phase) * 20 - (f.leap > 0 ? Math.sin((0.85 - f.leap) / 0.85 * Math.PI) * 118 : 0), Math.min(1, dt * 4));
  if (f.fishY < WATER_Y + 26 && rand() < dt * 9) {
    splash(f.fishX, WATER_Y + 4, 5, 0.8);
    ripple(f.fishX, WATER_Y + 8);
  }

  if (f.tension >= 100) { loseFish('snap'); return; }
  if (f.dist > 42) { loseFish('escape'); return; }
  if (f.dist <= 1.6) { landFish(); }
}

// ---------- scenery ----------

function skyColors() {
  const spot = SPOTS[S.spot];
  const duskK = clamp((S.hour - 16.5) / 3.5, 0, 1);
  const dawnK = clamp((8.5 - S.hour) / 2.5, 0, 1);
  return { spot, duskK, dawnK };
}

function drawScenery() {
  const { spot, duskK } = skyColors();
  const sky = c.createLinearGradient(0, 0, 0, WATER_Y);
  sky.addColorStop(0, spot.sky[0]);
  sky.addColorStop(0.62, spot.sky[1]);
  sky.addColorStop(1, spot.sky[2]);
  c.fillStyle = sky;
  c.fillRect(0, 0, W, WATER_Y);

  // sun / moon travelling the day
  const dayK = clamp((S.hour - 6) / 14, 0, 1);
  const sunX = 140 + dayK * 1000;
  const sunY = WATER_Y - 60 - Math.sin(dayK * Math.PI) * 265;
  const night = S.spot === 3 || duskK > 0.75;
  if (night) {
    for (let i = 0; i < 90; i++) {
      const sx = ((i * 173) % W) + Math.sin(i * 7.3) * 8;
      const sy = (i * 97) % 300 + 16;
      c.fillStyle = `rgba(255,246,220,${0.35 + 0.5 * Math.abs(Math.sin(S.t * 1.4 + i))})`;
      star(c, sx, sy, 2.6);
    }
  }
  const sunGlow = c.createRadialGradient(sunX, sunY, 0, sunX, sunY, 150);
  sunGlow.addColorStop(0, night ? 'rgba(230,235,255,0.5)' : 'rgba(255,226,150,0.75)');
  sunGlow.addColorStop(1, 'rgba(255,226,150,0)');
  c.fillStyle = sunGlow;
  c.beginPath(); c.arc(sunX, sunY, 150, 0, Math.PI * 2); c.fill();
  c.fillStyle = night ? '#eef1ff' : '#fff3c4';
  c.beginPath(); c.arc(sunX, sunY, night ? 30 : 40, 0, Math.PI * 2); c.fill();
  if (night) {
    c.fillStyle = spot.sky[1];
    c.beginPath(); c.arc(sunX + 13, sunY - 8, 26, 0, Math.PI * 2); c.fill();
  }

  // clouds
  c.fillStyle = night ? 'rgba(40,36,84,0.55)' : 'rgba(255,250,238,0.8)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + S.t * (5 + i * 1.6)) % (W + 320)) - 160;
    const cy = 66 + (i % 3) * 52;
    cloud(cx, cy, 0.8 + (i % 3) * 0.28);
  }

  // distant hills + pagoda silhouette
  c.fillStyle = spot.hill;
  c.globalAlpha = 0.55;
  hill(0, WATER_Y, 190, 0.004, 1.7);
  c.globalAlpha = 0.85;
  hill(0, WATER_Y, 120, 0.006, 4.2);
  c.globalAlpha = 1;
  pagoda(1052, WATER_Y - 96, spot.hill);
  pagoda(148, WATER_Y - 70, spot.hill);

  // birds
  c.strokeStyle = 'rgba(30,45,70,0.75)';
  c.lineWidth = 2.4;
  c.lineCap = 'round';
  for (const b of S.birds) {
    const flap = Math.sin(S.t * 9 + b.phase) * 6;
    c.beginPath();
    c.moveTo(b.x - 13, b.y + flap);
    c.quadraticCurveTo(b.x - 4, b.y - 4, b.x, b.y);
    c.quadraticCurveTo(b.x + 4, b.y - 4, b.x + 13, b.y + flap);
    c.stroke();
  }

  // water
  const water = c.createLinearGradient(0, WATER_Y, 0, H);
  water.addColorStop(0, spot.water[0]);
  water.addColorStop(0.4, spot.water[1]);
  water.addColorStop(1, spot.water[2]);
  c.fillStyle = water;
  c.fillRect(0, WATER_Y, W, H - WATER_Y);

  // sun glitter path
  c.fillStyle = night ? 'rgba(220,228,255,0.20)' : 'rgba(255,230,160,0.30)';
  for (let i = 0; i < 46; i++) {
    const gy = WATER_Y + 8 + i * 5.4;
    const spread = 26 + i * 3.4;
    const gx = sunX + Math.sin(i * 12.9 + S.t * 2.4) * spread;
    const gw = 16 + ((i * 37) % 30);
    c.fillRect(gx - gw / 2, gy, gw, 2.4);
  }

  // underwater light rays + plants
  c.fillStyle = 'rgba(255,255,255,0.05)';
  for (let i = 0; i < 5; i++) {
    const rx = 520 + i * 170 + Math.sin(S.t * 0.4 + i) * 22;
    c.beginPath();
    c.moveTo(rx, WATER_Y);
    c.lineTo(rx + 56, WATER_Y);
    c.lineTo(rx + 120, H);
    c.lineTo(rx - 30, H);
    c.closePath(); c.fill();
  }
  c.strokeStyle = 'rgba(24,90,70,0.65)';
  c.lineWidth = 4;
  c.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    const px = 460 + i * 52 + ((i * 29) % 23);
    const sway = Math.sin(S.t * 1.2 + i * 1.4) * 12;
    c.beginPath();
    c.moveTo(px, H - 52);
    c.quadraticCurveTo(px + sway * 0.4, H - 118, px + sway, H - 150 - (i % 4) * 16);
    c.stroke();
  }

  // surface wave lines
  c.strokeStyle = 'rgba(255,255,255,0.4)';
  c.lineWidth = 2;
  for (let row = 0; row < 3; row++) {
    c.beginPath();
    for (let x = 0; x <= W; x += 14) {
      const y = WATER_Y + 3 + row * 15 + Math.sin(x * 0.021 + S.t * (1.7 + row * 0.5)) * 2.6;
      if (x === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.stroke();
  }

  // floating market lanterns drifting on the water
  for (let i = 0; i < 5; i++) {
    const lx = 560 + i * 158 + Math.sin(S.t * 0.5 + i * 2.1) * 18;
    const ly = WATER_Y + 30 + (i % 2) * 42 + Math.sin(S.t * 1.5 + i) * 3;
    c.fillStyle = 'rgba(255,205,110,0.16)';
    c.beginPath(); c.ellipse(lx, ly + 16, 30, 7, 0, 0, Math.PI * 2); c.fill();
    drawLantern(c, lx, ly, 10, true);
  }

  // ambient shadows under the surface
  for (const sh of S.shadows) {
    drawFish(c, sh.sp, sh.x, sh.y, sh.len, sh.dir < 0, S.t, { silhouette: true, phase: sh.phase, wagSpeed: 4.5 });
  }

  drawReeds(c, 66, WATER_Y + 14, S.t, 1.25);
  drawReeds(c, 1236, WATER_Y + 18, S.t, 1.1);
  drawMarketStall(c, 1128, WATER_Y + 2, S.t, 0.92);
}

function cloud(x, y, s) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  for (const [ox, oy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [12, -14, 26]]) {
    c.beginPath(); c.arc(ox, oy, r, 0, Math.PI * 2); c.fill();
  }
  c.restore();
}

function hill(x0, baseY, amp, freq, phase) {
  c.beginPath();
  c.moveTo(x0, baseY);
  for (let x = x0; x <= W; x += 16) {
    c.lineTo(x, baseY - Math.abs(Math.sin(x * freq + phase)) * amp - 12);
  }
  c.lineTo(W, baseY);
  c.closePath();
  c.fill();
}

function pagoda(x, baseY, color) {
  c.save();
  c.translate(x, baseY);
  c.fillStyle = color;
  let w = 74;
  let y = 0;
  for (let tier = 0; tier < 3; tier++) {
    c.fillRect(-w / 2 + 12, y - 34, w - 24, 34);
    c.beginPath();
    c.moveTo(-w / 2 - 8, y - 32);
    c.quadraticCurveTo(0, y - 52, w / 2 + 8, y - 32);
    c.quadraticCurveTo(0, y - 40, -w / 2 - 8, y - 32);
    c.fill();
    y -= 46;
    w -= 18;
  }
  c.fillRect(-2, y - 18, 4, 20);
  c.fillStyle = 'rgba(255,205,110,0.9)';
  c.fillRect(-7, -24, 14, 16);
  c.restore();
}

// ---------- playfield drawing ----------

function drawLine(from, to, slack) {
  c.strokeStyle = 'rgba(250,250,244,0.92)';
  c.lineWidth = 1.8;
  c.beginPath();
  c.moveTo(from.x, from.y);
  const midX = (from.x + to.x) / 2;
  const midY = Math.max(from.y, to.y) + slack;
  c.quadraticCurveTo(midX, midY, to.x, to.y);
  c.stroke();
}

function drawPlayfield() {
  const bend = S.mode === 'fight' && S.fight ? clamp(S.fight.tension / 100, 0.12, 1) : S.mode === 'bite' ? 0.55 : 0.06;
  const rod = drawBoat(c, 318, WATER_Y + 8, S.t, bend, S.castSwing, true);

  if (S.mode === 'idle' && !S.panel) {
    // aim marker
    const ax = clamp(S.mouse.x, 520, 1190);
    c.strokeStyle = 'rgba(255,217,125,0.85)';
    c.lineWidth = 2;
    c.setLineDash([6, 6]);
    c.beginPath(); c.ellipse(ax, WATER_Y + 10, 42, 11, 0, 0, Math.PI * 2); c.stroke();
    c.setLineDash([]);
    text(c, ax > 950 ? 'deep water' : ax > 700 ? 'mid water' : 'shallows', ax, WATER_Y + 40, 13, 'rgba(255,246,224,0.9)', 'center', 'bold');
    drawLine({ x: rod.x, y: rod.y }, { x: rod.x + 26, y: WATER_Y - 6 }, 34);
    drawBobber(rod.x + 26, WATER_Y - 6, 0);
  }

  if (S.mode === 'charging') {
    const ax = clamp(430 + (S.power / 100) * 760 * RODS[S.rod].power * 0.82 + (clamp(S.mouse.x, 520, 1190) - 850) * 0.18, 500, 1200);
    c.strokeStyle = 'rgba(255,120,80,0.9)';
    c.lineWidth = 2.4;
    c.beginPath(); c.ellipse(ax, WATER_Y + 10, 46, 12, 0, 0, Math.PI * 2); c.stroke();
    // power meter
    panel(c, 440, 556, 400, 46, 0.88);
    text(c, 'CAST POWER', 640, 578, 13, '#bfe0ea', 'center', 'bold');
    const grad = c.createLinearGradient(462, 0, 818, 0);
    grad.addColorStop(0, '#7fd08a');
    grad.addColorStop(0.65, '#ffd24d');
    grad.addColorStop(1, '#e4572e');
    c.fillStyle = 'rgba(255,255,255,0.14)';
    roundRect(c, 462, 584, 356, 12, 6); c.fill();
    c.fillStyle = grad;
    roundRect(c, 462, 584, 356 * (S.power / 100), 12, 6); c.fill();
    drawLine({ x: rod.x, y: rod.y }, { x: rod.x + 18, y: WATER_Y - 26 }, 20);
  }

  if (S.mode === 'casting' && S.lure) {
    drawLine({ x: rod.x, y: rod.y }, S.lure, 26);
    drawBobber(S.lure.x, S.lure.y, 0);
  }

  if ((S.mode === 'waiting' || S.mode === 'bite') && S.bobber) {
    const dip = S.bobber.dip * 7;
    drawLine({ x: rod.x, y: rod.y }, { x: S.bobber.x, y: WATER_Y - 4 + dip }, 52);
    drawBobber(S.bobber.x, WATER_Y - 2 + dip, S.bobber.dip);
    if (S.mode === 'bite') {
      const pulse = 1 + Math.sin(S.t * 18) * 0.16;
      c.save();
      c.translate(S.bobber.x, WATER_Y - 74);
      c.scale(pulse, pulse);
      c.fillStyle = '#e4572e';
      c.beginPath(); c.arc(0, 0, 27, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#ffd97d';
      c.lineWidth = 3;
      c.beginPath(); c.arc(0, 0, 27, 0, Math.PI * 2); c.stroke();
      text(c, '!', 0, 15, 42, '#fff6e0', 'center', 'bold');
      c.restore();
      text(c, 'STRIKE!  (SPACE / click)', S.bobber.x, WATER_Y - 118, 19, '#fff6e0', 'center', 'bold');
    } else {
      text(c, 'watch the bobber…', S.bobber.x, WATER_Y - 44, 15, 'rgba(255,246,224,0.92)', 'center', 'italic');
    }
  }

  if (S.mode === 'fight' && S.fight && S.hooked) {
    const f = S.fight;
    const sp = S.hooked.species;
    const len = clamp(120 + S.hooked.kg * 13, 130, 300);
    drawLine({ x: rod.x, y: rod.y }, { x: f.fishX + len * 0.34, y: f.fishY - 6 }, clamp(30 - f.tension * 0.3, 2, 30));
    drawFish(c, sp, f.fishX, f.fishY, len, true, S.t, {
      wagSpeed: 11, mouthOpen: true, tilt: clamp((WATER_Y - f.fishY) * 0.002, -0.3, 0.35),
    });
    drawFightHUD(f, sp);
  }

  // ripples + particles
  for (const r of S.ripples) {
    c.strokeStyle = `rgba(255,255,255,${0.55 * (1 - r.age / 1.6)})`;
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(r.x, r.y, r.r, r.r * 0.26, 0, 0, Math.PI * 2);
    c.stroke();
  }
  for (const p of S.particles) {
    c.fillStyle = p.color || `rgba(225,246,255,${0.9 * (1 - p.age / p.life)})`;
    c.beginPath();
    c.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    c.fill();
  }

  // weather overlays
  if (S.weather.id === 'rain') {
    c.strokeStyle = 'rgba(210,235,250,0.5)';
    c.lineWidth = 1.6;
    for (let i = 0; i < 90; i++) {
      const rx = (i * 149 + S.t * 420) % W;
      const ry = (i * 211 + S.t * 640) % H;
      c.beginPath(); c.moveTo(rx, ry); c.lineTo(rx - 5, ry + 17); c.stroke();
    }
  } else if (S.weather.id === 'fog') {
    for (let i = 0; i < 5; i++) {
      const fx = ((i * 331 + S.t * 14) % (W + 480)) - 240;
      const fy = 300 + i * 42;
      const g = c.createRadialGradient(fx, fy, 0, fx, fy, 260);
      g.addColorStop(0, 'rgba(235,245,240,0.34)');
      g.addColorStop(1, 'rgba(235,245,240,0)');
      c.fillStyle = g;
      c.beginPath(); c.ellipse(fx, fy, 280, 56, 0, 0, Math.PI * 2); c.fill();
    }
  }
}

function drawBobber(x, y, dip) {
  c.save();
  c.translate(x, y + Math.sin(S.t * 2.6 + x) * 2);
  c.fillStyle = '#e4572e';
  c.beginPath(); c.arc(0, 0, 9, Math.PI, Math.PI * 2); c.fill();
  c.fillStyle = '#fff6e0';
  c.beginPath(); c.arc(0, 0, 9, 0, Math.PI); c.fill();
  c.strokeStyle = 'rgba(20,40,60,0.5)';
  c.lineWidth = 1.4;
  c.beginPath(); c.arc(0, 0, 9, 0, Math.PI * 2); c.stroke();
  c.strokeStyle = '#8a5a33';
  c.lineWidth = 2.4;
  c.beginPath(); c.moveTo(0, -8); c.lineTo(0, -22 - dip * 2); c.stroke();
  c.fillStyle = '#ffd24d';
  c.beginPath(); c.arc(0, -24 - dip * 2, 4, 0, Math.PI * 2); c.fill();
  c.restore();
}

function drawFightHUD(f, sp) {
  panel(c, 440, 84, 560, 104, 0.9);
  const rar = RARITY[sp.rarity];
  text(c, `🎣 ${sp.name} on the line!`, 466, 116, 21, '#fff6e0', 'left', 'bold');
  text(c, rar.name, 974, 116, 15, rar.color, 'right', 'bold');
  // tension
  text(c, 'TENSION', 466, 142, 12, '#bfe0ea', 'left', 'bold');
  const grad = c.createLinearGradient(466, 0, 974, 0);
  grad.addColorStop(0, '#5fb6e8');
  grad.addColorStop(0.45, '#7fd08a');
  grad.addColorStop(0.75, '#ffd24d');
  grad.addColorStop(1, '#e4572e');
  c.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(c, 466, 148, 508, 15, 7); c.fill();
  c.fillStyle = grad;
  roundRect(c, 466, 148, 508 * clamp(f.tension / 100, 0, 1), 15, 7); c.fill();
  // perfect zone brackets
  c.strokeStyle = 'rgba(255,255,255,0.85)';
  c.lineWidth = 2;
  for (const k of [0.42, 0.78]) {
    c.beginPath();
    c.moveTo(466 + 508 * k, 145);
    c.lineTo(466 + 508 * k, 166);
    c.stroke();
  }
  text(c, f.tension > 84 ? '⚠ EASE OFF — LINE SCREAMING!' : 'hold SPACE to reel · keep tension in the green',
    720, 184, 14.5, f.tension > 84 ? '#ff9d76' : '#d8e8ee', 'center', 'bold');
  // distance + stamina chips
  panel(c, 1024, 84, 218, 104, 0.9);
  text(c, `${f.dist.toFixed(1)} m`, 1133, 122, 30, '#ffe9a8', 'center', 'bold');
  text(c, 'from the boat', 1133, 144, 13, '#bfe0ea', 'center');
  text(c, 'FISH STAMINA', 1046, 166, 11, '#bfe0ea', 'left', 'bold');
  c.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(c, 1046, 171, 174, 9, 4); c.fill();
  c.fillStyle = '#e4572e';
  roundRect(c, 1046, 171, 174 * clamp(f.stamina / f.maxStamina, 0, 1), 9, 4); c.fill();
}

function drawHint() {
  if (S.panel || S.mode === 'title' || S.mode === 'dayEnd' || S.mode === 'card') return;
  const hints = {
    idle: 'Aim with the mouse · hold to charge the cast · 1–5 bait · B market · L log',
    charging: 'Release to throw — far water hides rarer fish!',
    casting: '',
    waiting: 'Nibbles tease. Strike only on the plunge!',
    bite: '',
    fight: 'Reel in bursts. Let it run when the needle reddens.',
  };
  const hint = hints[S.mode];
  if (hint) {
    c.fillStyle = 'rgba(10,30,48,0.66)';
    roundRect(c, W / 2 - 330, H - 98, 660, 30, 15);
    c.fill();
    text(c, hint, W / 2, H - 78, 15, '#f4ead2', 'center');
  }
}

function draw() {
  S.buttons = [];
  drawScenery();
  drawPlayfield();
  if (S.mode !== 'title') {
    drawHUD(c, S);
    if (!S.panel && S.mode !== 'dayEnd' && S.mode !== 'card' && S.mode !== 'fight') drawOrders(c, S, 958, 76, true);
    drawBottomBar(c, S);
    drawHint();
  }
  if (S.toast && S.t < S.toast.until && S.mode !== 'title') {
    c.font = 'bold 17px Georgia, serif';
    const w = c.measureText(S.toast.msg).width + 44;
    c.fillStyle = 'rgba(10,30,48,0.88)';
    roundRect(c, W / 2 - w / 2, 72, w, 38, 19);
    c.fill();
    c.strokeStyle = 'rgba(255,217,125,0.7)';
    c.lineWidth = 1.4;
    roundRect(c, W / 2 - w / 2, 72, w, 38, 19);
    c.stroke();
    text(c, S.toast.msg, W / 2, 97, 17, S.toast.color, 'center', 'bold');
  }
  if (S.panel === 'shop') drawShop(c, S);
  else if (S.panel === 'log') drawLog(c, S);
  else if (S.panel === 'spots') drawSpots(c, S);
  if (S.mode === 'card') drawCatchCard(c, S);
  if (S.mode === 'dayEnd') drawDayEnd(c, S);
  if (S.mode === 'title') drawTitle(c, S);
}

// ---------- input ----------

function toGame(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - rect.left) * (W / rect.width),
    y: (e.clientY - rect.top) * (H / rect.height),
  };
}

canvas.addEventListener('mousemove', (e) => {
  const p = toGame(e);
  S.mouse.x = p.x;
  S.mouse.y = p.y;
});

canvas.addEventListener('mousedown', (e) => {
  ensureAudio();
  const p = toGame(e);
  S.mouse.x = p.x;
  S.mouse.y = p.y;
  S.mouse.down = true;
  const btn = [...S.buttons].reverse().find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (btn) { doAction(btn.action); return; }
  if (S.mode === 'card') { dismissCard(); return; }
  if (S.mode === 'bite' || S.mode === 'waiting') { strike(); return; }
  if (S.mode === 'idle') startCharge();
});

window.addEventListener('mouseup', () => {
  S.mouse.down = false;
  if (S.mode === 'charging') releaseCast();
});

window.addEventListener('keydown', (e) => {
  ensureAudio();
  if (e.key === ' ') e.preventDefault();
  if (e.repeat) return;
  S.keys[e.key] = true;
  const k = e.key.toLowerCase();
  if (k >= '1' && k <= '5') S.bait = BAITS[Number(k) - 1].id;
  else if (k === 'b') S.panel = S.panel === 'shop' ? null : 'shop';
  else if (k === 'l') S.panel = S.panel === 'log' ? null : 'log';
  else if (k === 'escape') S.panel = null;
  else if (e.key === ' ') {
    if (S.mode === 'title') doAction('start');
    else if (S.mode === 'card') dismissCard();
    else if (S.mode === 'bite' || S.mode === 'waiting') strike();
    else if (S.mode === 'idle') startCharge();
  }
});

window.addEventListener('keyup', (e) => {
  S.keys[e.key] = false;
  if (e.key === ' ' && S.mode === 'charging') releaseCast();
});

// ---------- deterministic screenshot staging ----------

function stageShot(name) {
  seed = 4242;
  S.coins = 486;
  S.day = 3;
  S.hour = name === 'fight' ? 17.6 : 10.4;
  S.weather = WEATHERS[name === 'log' ? 2 : 0];
  S.spot = name === 'fight' ? 1 : 0;
  S.unlockedSpots = [0, 1, 2];
  S.bait = 'shrimp';
  S.baitStock = { crumb: 6, worm: 9, shrimp: 7, crab: 4, petal: 2 };
  S.rod = 1;
  S.line = 1;
  S.rep = 3;
  S.dayCatch = 14;
  S.totalCatch = 63;
  S.dayValue = 312;
  S.creel = [
    { species: SPECIES[7], kg: 1.84, price: 16 },
    { species: SPECIES[10], kg: 3.92, price: 71 },
    { species: SPECIES[8], kg: 0.62, price: 18 },
    { species: SPECIES[3], kg: 4.65, price: 57 },
    { species: SPECIES[12], kg: 2.31, price: 196 },
  ];
  S.ledger = [
    { label: 'Order: Lantern Jack', amount: 118 },
    { label: 'Sold 6 fish at market', amount: 142 },
    { label: 'Bait: River Shrimp ×5', amount: -6 },
    { label: 'Order: Reed Perch', amount: 34 },
    { label: 'Sold 4 fish at market', amount: 58 },
    { label: 'Bait: Moon Petal ×5', amount: -14 },
  ];
  S.collection = {};
  SPECIES.forEach((sp, i) => {
    if (i % 3 !== 2) {
      S.collection[sp.id] = { count: 1 + (i * 7) % 9, best: sp.kg[0] + (sp.kg[1] - sp.kg[0]) * 0.72 };
    }
  });
  S.orders = [
    { species: 'lanternjack', minKg: 3.4, buyer: 'The Gilded Wok', pay: 132, done: true },
    { species: 'phoenixfin', minKg: 2.1, buyer: 'Hotel Starfall', pay: 286, done: false },
    { species: 'coralgrouper', minKg: 5.2, buyer: 'Soup Auntie Lin', pay: 74, done: false },
  ];
  S.dayBest = { species: SPECIES[12], kg: 2.31 };
  S.toast = null;

  if (name === 'fight') {
    const sp = SPECIES.find((s) => s.id === 'lanternjack');
    S.mode = 'fight';
    S.hooked = { species: sp, kg: 4.86 };
    S.fight = {
      dist: 12.4, tension: 63, stamina: 58, maxStamina: 118, strength: 1.5,
      phase: 2, burst: 0.9, burstTimer: 9, fishX: 806, fishY: WATER_Y - 34, leap: 0.45, perfect: 3,
    };
    for (let i = 0; i < 3; i++) ripple(806 + (i - 1) * 70, WATER_Y + 8 + i * 6);
    splash(806, WATER_Y + 2, 70, 1.7);
    splash(720, WATER_Y + 2, 34, 1.15);
    splash(880, WATER_Y + 2, 26, 1);
  } else if (name === 'catch') {
    const sp = SPECIES.find((s) => s.id === 'phoenixfin');
    S.mode = 'card';
    S.catchCard = { species: sp, kg: 2.86, price: 196, record: true, orderPay: 286, buyer: 'Hotel Starfall' };
    S.orders[1].done = true;
    sparkle(640, 300, 26, 'rgba(255,217,125,0.95)');
  } else if (name === 'market') {
    S.mode = 'idle';
    S.panel = 'shop';
  } else if (name === 'log') {
    S.mode = 'idle';
    S.panel = 'log';
  } else {
    S.mode = 'idle';
  }
  // freeze a few particles mid-air for the still frame
  for (const p of S.particles) { p.age = p.life * 0.35; p.y -= 26; }
}

// ---------- boot ----------

load();
makeOrders();
if (SHOT) stageShot(SHOT);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!SHOT) update(dt);
  else S.t += dt * 0.25;
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__lanternReady = true;
