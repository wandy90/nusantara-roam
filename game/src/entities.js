// entities.js — living things: named villagers who wander their home patch,
// chickens and goats, drifting birds, and the shared little-person painter
// used by both NPCs and the player.
import { makeRng } from './world-data.js';

const SKIN = ['#8d5524', '#a9713f', '#c68642', '#6f451f'];
const SHIRTS = ['#e63946', '#ffb703', '#06d6a0', '#118ab2', '#ef476f', '#ffd166', '#7b2cbf', '#ff8500'];

export function makeVillagers() {
  const defs = [
    ['Bu Sari', 940, 1330, 150], ['Pak Joko', 700, 1480, 190], ['Mbak Rina', 1030, 1380, 130],
    ['Pak Budi', 620, 1600, 180], ['Bu Ani', 780, 1560, 160], ['Kapten Dedi', 2740, 1960, 170],
    ['Nelayan Udin', 2860, 2080, 150], ['Bu Tuti', 900, 1270, 120], ['Pak Haji', 560, 1450, 170],
    ['Dewi', 1540, 1170, 130],
  ];
  const rng = makeRng(777);
  return defs.map(([name, x, y, range], i) => ({
    name, x, y, homeX: x, homeY: y, range,
    tx: x, ty: y, wait: rng() * 2, speed: 42 + rng() * 30,
    dir: 1, walkPhase: rng() * 6, moving: false,
    skin: SKIN[i % SKIN.length], shirt: SHIRTS[i % SHIRTS.length],
    pants: ['#264653', '#5a4636', '#3a506b', '#6a4c93'][i % 4],
    hat: i % 3 === 0 ? 'cap' : i % 3 === 1 ? 'cone' : 'none',
  }));
}

export function updateVillager(v, dt, rng) {
  v.wait -= dt;
  const dx = v.tx - v.x, dy = v.ty - v.y, d = Math.hypot(dx, dy);
  if (d < 8) {
    v.moving = false;
    if (v.wait <= 0) {
      const a = rng() * Math.PI * 2, r = rng() * v.range;
      v.tx = v.homeX + Math.cos(a) * r; v.ty = v.homeY + Math.sin(a) * r * 0.75;
      v.wait = 1 + rng() * 3;
    }
    return;
  }
  v.moving = true;
  v.x += (dx / d) * v.speed * dt; v.y += (dy / d) * v.speed * dt;
  if (Math.abs(dx) > 4) v.dir = dx > 0 ? 1 : -1;
  v.walkPhase += dt * 9;
}

export function makeAnimals() {
  const rng = makeRng(31337);
  const animals = [];
  for (let i = 0; i < 12; i++) {
    animals.push({ kind: 'chicken', x: 560 + rng() * 560, y: 1330 + rng() * 380,
      hx: 0, hy: 0, tx: 0, ty: 0, wait: rng() * 2, phase: rng() * 6, dir: 1 });
  }
  for (let i = 0; i < 6; i++) {
    animals.push({ kind: 'goat', x: 380 + rng() * 700, y: 900 + rng() * 500,
      hx: 0, hy: 0, tx: 0, ty: 0, wait: rng() * 2, phase: rng() * 6, dir: 1 });
  }
  for (const a of animals) { a.hx = a.x; a.hy = a.y; a.tx = a.x; a.ty = a.y; }
  return animals;
}

export function updateAnimal(a, dt, rng) {
  a.wait -= dt; a.phase += dt * 10;
  const dx = a.tx - a.x, dy = a.ty - a.y, d = Math.hypot(dx, dy);
  if (d < 6) {
    if (a.wait <= 0) {
      a.tx = a.hx + (rng() - 0.5) * 300; a.ty = a.hy + (rng() - 0.5) * 220;
      a.wait = 0.6 + rng() * 2.4;
    }
    return;
  }
  const sp = a.kind === 'chicken' ? 55 : 38;
  a.x += (dx / d) * sp * dt; a.y += (dy / d) * sp * dt;
  if (Math.abs(dx) > 3) a.dir = dx > 0 ? 1 : -1;
}

export function drawAnimal(ctx, a, time) {
  ctx.save(); ctx.translate(a.x, a.y); ctx.scale(a.dir, 1);
  ctx.fillStyle = 'rgba(0,0,0,.15)';
  ctx.beginPath(); ctx.ellipse(0, 8, a.kind === 'goat' ? 20 : 11, 5, 0, 0, 7); ctx.fill();
  if (a.kind === 'chicken') {
    const peck = Math.max(0, Math.sin(time * 3 + a.phase)) * 4;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(0, 0, 11, 8, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(10, -6 + peck, 5.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.arc(10, -12 + peck, 3.4, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffb703';
    ctx.beginPath(); ctx.moveTo(15, -6 + peck); ctx.lineTo(21, -4 + peck); ctx.lineTo(15, -2 + peck); ctx.fill();
    ctx.strokeStyle = '#ffb703'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-3, 7); ctx.lineTo(-3, 12); ctx.moveTo(4, 7); ctx.lineTo(4, 12); ctx.stroke();
  } else {
    ctx.fillStyle = '#f1fa8c'; ctx.fillStyle = '#e8e3d9';
    ctx.beginPath(); ctx.ellipse(0, -4, 21, 12, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(20, -14, 9, 7, 0.4, 0, 7); ctx.fill();
    ctx.strokeStyle = '#8d6e63'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(16, -20); ctx.quadraticCurveTo(10, -30, 4, -28); ctx.stroke();
    ctx.strokeStyle = '#6f451f'; ctx.lineWidth = 4;
    for (const lx of [-13, -6, 9, 15]) { ctx.beginPath(); ctx.moveTo(lx, 5); ctx.lineTo(lx, 16); ctx.stroke(); }
    ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(23, -15, 1.8, 0, 7); ctx.fill();
  }
  ctx.restore();
}

// One painter for every person: legs swing, arms swing opposite, hat on top.
// opts: {skin, shirt, pants, hat, dir, walkPhase, moving, scale, backpack, name}
export function drawPerson(ctx, x, y, o) {
  const s = o.scale || 1;
  const swing = o.moving ? Math.sin(o.walkPhase) * 9 : 0;
  const bob = o.moving ? Math.abs(Math.sin(o.walkPhase)) * 3 : Math.sin(o.walkPhase * 0.4) * 1;
  ctx.save(); ctx.translate(x, y); ctx.scale(o.dir * s, s);
  ctx.fillStyle = 'rgba(0,0,0,.22)';
  ctx.beginPath(); ctx.ellipse(0, 24, 17, 6, 0, 0, 7); ctx.fill();
  ctx.translate(0, -bob);
  // Legs + sandals.
  ctx.strokeStyle = o.pants; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-4, 4); ctx.lineTo(-4 + swing, 22); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(5, 4); ctx.lineTo(5 - swing, 22); ctx.stroke();
  ctx.fillStyle = '#5a4636';
  ctx.fillRect(-9 + swing, 21, 12, 4); ctx.fillRect(0 - swing, 21, 12, 4);
  // Backpack behind the torso.
  if (o.backpack) {
    ctx.fillStyle = '#e4572e'; ctx.fillRect(-17, -22, 11, 26);
    ctx.fillStyle = '#ffb703'; ctx.fillRect(-17, -22, 11, 7);
  }
  // Torso.
  ctx.fillStyle = o.shirt;
  ctx.beginPath(); ctx.roundRect(-11, -24, 22, 30, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(-11, -24, 22, 6);
  // Arms.
  ctx.strokeStyle = o.skin; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(-10, -18); ctx.lineTo(-14 - swing * 0.7, 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(10, -18); ctx.lineTo(14 + swing * 0.7, 2); ctx.stroke();
  // Head + face.
  ctx.fillStyle = o.skin;
  ctx.beginPath(); ctx.arc(0, -36, 12, 0, 7); ctx.fill();
  ctx.fillStyle = '#222';
  ctx.beginPath(); ctx.arc(4, -37, 1.9, 0, 7); ctx.arc(10, -37, 1.9, 0, 7); ctx.fill();
  ctx.strokeStyle = '#7a3b12'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(6, -31, 4, 0.2, 2.4); ctx.stroke();
  // Hats: woven cone (caping) or a cap.
  if (o.hat === 'cone') {
    ctx.fillStyle = '#f2c879';
    ctx.beginPath(); ctx.moveTo(-19, -42); ctx.lineTo(0, -60); ctx.lineTo(19, -42); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#c98d4b'; ctx.lineWidth = 2; ctx.stroke();
  } else if (o.hat === 'cap') {
    ctx.fillStyle = '#d90429';
    ctx.beginPath(); ctx.arc(0, -42, 12, Math.PI, 0); ctx.fill();
    ctx.fillRect(2, -44, 17, 4.5);
  } else {
    ctx.fillStyle = '#2b2118';
    ctx.beginPath(); ctx.arc(0, -41, 12, Math.PI * 0.95, Math.PI * 2.02); ctx.fill();
  }
  ctx.restore();
  if (o.name) {
    ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    const w = ctx.measureText(o.name).width + 14;
    ctx.fillStyle = 'rgba(20,60,35,.72)';
    ctx.beginPath(); ctx.roundRect(x - w / 2, y - 86 * s, w, 21, 10); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.fillText(o.name, x, y - 71 * s);
  }
}

// Birds: a loose flock circling the island, drawn as flapping chevrons.
export function makeBirds() {
  const rng = makeRng(555);
  return Array.from({ length: 14 }, () => ({
    cx: 600 + rng() * 2200, cy: 400 + rng() * 1600,
    r: 180 + rng() * 420, speed: 0.05 + rng() * 0.06, phase: rng() * 7,
  }));
}
export function drawBirds(ctx, birds, time, cam) {
  ctx.strokeStyle = 'rgba(30,50,80,.85)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (const b of birds) {
    const a = time * b.speed + b.phase;
    const x = b.cx + Math.cos(a) * b.r, y = b.cy + Math.sin(a) * b.r * 0.6;
    if (x < cam.x - 60 || x > cam.x + 1400 || y < cam.y - 60 || y > cam.y + 820) continue;
    const flap = Math.sin(time * 9 + b.phase * 7) * 7;
    ctx.beginPath();
    ctx.moveTo(x - 13, y - flap); ctx.quadraticCurveTo(x - 4, y + 3, x, y);
    ctx.quadraticCurveTo(x + 4, y + 3, x + 13, y - flap);
    ctx.stroke();
  }
}

// Simple particle pool (dust, sparkles, confetti, smoke).
export class Particles {
  constructor() { this.list = []; }
  spawn(x, y, opts = {}) {
    this.list.push({
      x, y, vx: opts.vx || 0, vy: opts.vy || 0,
      life: opts.life || 0.8, age: 0, size: opts.size || 6,
      color: opts.color || '#ffffff', gravity: opts.gravity || 0, grow: opts.grow || 0,
    });
  }
  burst(x, y, colors, n = 26, speed = 190) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = speed * (0.35 + Math.random() * 0.85);
      this.spawn(x, y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90,
        life: 0.7 + Math.random() * 0.7, size: 4 + Math.random() * 5,
        color: colors[i % colors.length], gravity: 320 });
    }
  }
  update(dt) {
    for (const p of this.list) {
      p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt;
      p.vy += p.gravity * dt; p.size += p.grow * dt;
    }
    this.list = this.list.filter((p) => p.age < p.life);
  }
  draw(ctx) {
    for (const p of this.list) {
      ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(0.5, p.size), 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}
