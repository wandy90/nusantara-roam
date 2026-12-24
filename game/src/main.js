// main.js — boot, game loop, camera, world drawing order, screenshot states.
// Nusantara Roam: a bright top-down open world. Walk or ride across one island,
// following the quest chain from market to harbor to volcano.
import { WORLD, LANDMARKS, SPICE_SPOTS, makeRng } from './world-data.js';
import { ground, visibleObjects, drawTemple, drawLighthouse, drawWaterfall, drawBoat } from './terrain-render.js';
import { makeVillagers, updateVillager, makeAnimals, updateAnimal, drawAnimal,
  drawPerson, makeBirds, drawBirds, Particles } from './entities.js';
import { makePlayer, makeBike, updatePlayer, drawBike, drawPlayer } from './player.js';
import { makeQuestState, updateQuests, drawQuestWorld } from './quests.js';
import { drawHud, drawBigMap, drawStartOverlay, drawWinOverlay } from './hud-map.js';
import { initInput, consumePress } from './input.js';
import { ensureAudio, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const VW = canvas.width, VH = canvas.height;
document.getElementById('fallback')?.remove();

const rng = makeRng(20261224);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const G = {
  time: 0, started: false, mapOpen: false, won: false,
  player: makePlayer(680, 1560),
  bike: makeBike(756, 1508),
  quest: makeQuestState(),
  villagers: makeVillagers(),
  animals: makeAnimals(),
  birds: makeBirds(),
  particles: new Particles(),
  cam: { x: 0, y: 0 },
  toastText: '', toastUntil: 0,
  toast(msg) { this.toastText = msg; this.toastUntil = this.time + 3.4; },
};

// Drifting cloud shadows for a living sky.
const clouds = Array.from({ length: 16 }, () => ({
  x: rng() * WORLD.w, y: rng() * WORLD.h, r: 190 + rng() * 260, speed: 14 + rng() * 20,
}));

function startGame() {
  if (G.started) return;
  G.started = true;
  G.quest.startedAt = G.time;
  G.toast('⭐ Ambil paket rempah di Pasar Rempah!');
}
initInput(() => { ensureAudio(); });
canvas.addEventListener('pointerdown', () => { ensureAudio(); startGame(); });

// ---- Screenshot states (?shot=1..4): real, deterministic game states --------
function applyShot(n) {
  G.started = true;
  G.quest.startedAt = 0;
  // Freeze villagers/animals at their home spots so shots are deterministic.
  for (const v of G.villagers) { v.tx = v.x; v.ty = v.y; v.wait = 9999; }
  for (const a of G.animals) { a.tx = a.x; a.ty = a.y; a.wait = 9999; }
  if (n === 1) {
    // Cover: between village and market, bike beside you, quest ahead.
    G.player.x = 858; G.player.y = 1432; G.player.dir = 1; G.player.angle = -0.4;
    G.bike.x = 782; G.bike.y = 1496; G.bike.angle = 0.3;
    G.toastText = ''; G.toastUntil = 0;
  } else if (n === 2) {
    // Big map open, parcel on board, route drawn to the harbor.
    G.player.x = 1100; G.player.y = 1400; G.player.angle = 0.6; G.player.carrying = true;
    G.quest.stage = 1; G.quest.coins = 50; G.mapOpen = true;
    G.bike.x = 1040; G.bike.y = 1460;
  } else if (n === 3) {
    // Riding the coastal road toward the lighthouse.
    G.player.x = 2760; G.player.y = 1992; G.player.riding = true;
    G.player.angle = -0.42; G.player.dir = 1; G.player.speedNow = 430; G.player.carrying = true;
    G.bike.x = G.player.x; G.bike.y = G.player.y; G.bike.angle = -0.42; G.bike.parked = false;
    G.quest.stage = 3; G.quest.coins = 250; G.quest.spice = 6;
    G.quest.visited = new Set(['candi', 'terjun']);
    for (const s of SPICE_SPOTS) s.taken = true;
  } else if (n === 4) {
    // Temple clearing, spice hunt well advanced.
    G.player.x = 1680; G.player.y = 1092; G.player.dir = 1; G.player.angle = -1.2;
    G.bike.x = 1768; G.bike.y = 1188; G.bike.angle = 0.8;
    G.quest.stage = 2; G.quest.spice = 4; G.quest.coins = 130;
    SPICE_SPOTS[0].taken = true; SPICE_SPOTS[1].taken = true;
    SPICE_SPOTS[3].taken = true; SPICE_SPOTS[5].taken = true;
  }
  snapCamera();
}
const shotParam = new URLSearchParams(location.search).get('shot');
if (shotParam) applyShot(Number(shotParam));

function snapCamera() {
  G.cam.x = clamp(G.player.x - VW / 2, 0, WORLD.w - VW);
  G.cam.y = clamp(G.player.y - VH / 2, 0, WORLD.h - VH);
}
snapCamera();

function resetGame() {
  location.search = '';
}

function update(dt) {
  G.time += dt;
  if (consumePress('enter') || consumePress(' ')) startGame();
  if (consumePress('m') || consumePress('tab')) { if (G.started) G.mapOpen = !G.mapOpen; }
  if (consumePress('escape')) G.mapOpen = false;
  if (consumePress('p')) G.toast(toggleMute() ? '🔇 Suara mati / Muted' : '🔊 Suara hidup / Sound on');
  if (consumePress('r') && G.quest.done) resetGame();

  if (G.started && !G.mapOpen) {
    updatePlayer(G, dt);
    updateQuests(G);
    if (G.quest.done && !G.won) G.won = true;
  }
  for (const v of G.villagers) updateVillager(v, dt, rng);
  for (const a of G.animals) updateAnimal(a, dt, rng);
  for (const c of clouds) { c.x += c.speed * dt; if (c.x - c.r > WORLD.w) c.x = -c.r; }
  G.particles.update(dt);
  // Volcano smoke puffs.
  if (Math.random() < dt * 7) {
    G.particles.spawn(2520 + (Math.random() - 0.5) * 40, 420,
      { vx: 16 + Math.random() * 18, vy: -52 - Math.random() * 30,
        life: 3.4, size: 15, grow: 13, color: 'rgba(120,120,130,.5)' });
  }
  // Smooth camera follow.
  const tx = clamp(G.player.x - VW / 2, 0, WORLD.w - VW);
  const ty = clamp(G.player.y - VH / 2, 0, WORLD.h - VH);
  G.cam.x += (tx - G.cam.x) * Math.min(1, dt * 6);
  G.cam.y += (ty - G.cam.y) * Math.min(1, dt * 6);
}

function drawWorld() {
  const { cam } = G;
  ctx.save();
  ctx.translate(-Math.round(cam.x), -Math.round(cam.y));
  ctx.drawImage(ground(), cam.x, cam.y, VW, VH, cam.x, cam.y, VW, VH);
  drawWaterfall(ctx, G.time);
  drawBoat(ctx, 3006, 2118, G.time * 1.6, '#ff8500');
  drawBoat(ctx, 3260, 1660, G.time * 1.3 + 2, '#4cc9f0');
  drawQuestWorld(ctx, G, G.time);

  // Y-sorted actors + scenery so you can pass behind roofs and canopies.
  const drawables = visibleObjects(cam, VW, VH);
  drawables.push({ y: 980 + 62, draw: (c) => drawTemple(c, G.time) });
  drawables.push({ y: 1880 + 26, draw: (c) => drawLighthouse(c, G.time) });
  for (const v of G.villagers) {
    drawables.push({ y: v.y + 24, draw: (c) => drawPerson(c, v.x, v.y, { ...v, scale: 1.05 }) });
  }
  for (const a of G.animals) drawables.push({ y: a.y + 10, draw: (c) => drawAnimal(c, a, G.time) });
  if (!G.player.riding) {
    drawables.push({ y: G.bike.y + 16, draw: (c) => drawBike(c, G.bike, null) });
    drawables.push({ y: G.player.y + 26, draw: (c) => drawPlayer(c, G.player, G.time) });
  } else {
    drawables.push({ y: G.player.y + 26, draw: (c) => drawBike(c, G.bike, G.player) });
  }
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw(ctx, G.time);
  G.particles.draw(ctx);
  drawBirds(ctx, G.birds, G.time, cam);
  // Cloud shadows.
  ctx.fillStyle = 'rgba(30,70,50,.13)';
  for (const c of clouds) {
    if (c.x + c.r < cam.x || c.x - c.r > cam.x + VW || c.y + c.r < cam.y || c.y - c.r > cam.y + VH) continue;
    ctx.beginPath(); ctx.ellipse(c.x, c.y, c.r, c.r * 0.55, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(c.x + c.r * 0.5, c.y + 26, c.r * 0.6, c.r * 0.36, 0, 0, 7); ctx.fill();
  }
  // Landmark name signs in the world.
  ctx.font = 'bold 21px "Trebuchet MS", sans-serif'; ctx.textAlign = 'center';
  for (const l of LANDMARKS) {
    if (l.x < cam.x - 160 || l.x > cam.x + VW + 160 || l.y < cam.y - 160 || l.y > cam.y + VH + 160) continue;
    const label = `${l.icon} ${l.name}`;
    const w = ctx.measureText(label).width + 26;
    const ly = l.y - (l.id === 'gunung' ? 330 : l.id === 'mercusuar' ? 248 : l.id === 'candi' ? 238 : 128);
    ctx.fillStyle = 'rgba(255,248,220,.94)';
    ctx.beginPath(); ctx.roundRect(l.x - w / 2, ly, w, 34, 10); ctx.fill();
    ctx.strokeStyle = l.color; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#274b2f'; ctx.fillText(label, l.x, ly + 24);
  }
  ctx.restore();
  // Golden-morning vignette.
  const vg = ctx.createRadialGradient(VW / 2, VH / 2, VH * 0.55, VW / 2, VH / 2, VH * 1.05);
  vg.addColorStop(0, 'rgba(255,200,80,0)'); vg.addColorStop(1, 'rgba(255,150,40,.16)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, VW, VH);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  drawWorld();
  if (G.started) drawHud(ctx, G, VW, VH);
  if (G.mapOpen) drawBigMap(ctx, G, VW, VH);
  if (!G.started) { drawHud(ctx, G, VW, VH); drawStartOverlay(ctx, G, VW, VH); }
  if (G.won) drawWinOverlay(ctx, G, VW, VH);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Test hook: lets automated playtests read position / quest state.
window.__game = G;
