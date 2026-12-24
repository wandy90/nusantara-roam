// player.js — the hero and the motorbike: movement, stamina, collision with
// trees/houses/water, mounting, dust, and drawing both on foot and riding.
import { WORLD, isWater, solidCircles } from './world-data.js';
import { drawPerson } from './entities.js';
import { moveVector, held, consumePress } from './input.js';
import * as sfx from './audio.js';

const SOLIDS = solidCircles();

export function makePlayer(x, y) {
  return {
    x, y, dir: 1, angle: 0, speedNow: 0, walkPhase: 0, moving: false,
    stamina: 100, riding: false, stepTimer: 0, carrying: false,
    look: { skin: '#a9713f', shirt: '#ffb703', pants: '#264653', hat: 'cone' },
  };
}
export function makeBike(x, y) {
  return { x, y, angle: 0.35, parked: true };
}

function blocked(x, y, r) {
  if (x < 46 || y < 46 || x > WORLD.w - 46 || y > WORLD.h - 46) return true;
  if (isWater(x, y)) return true;
  for (const s of SOLIDS) {
    const dx = x - s.x, dy = y - s.y, rr = r + s.r;
    if (dx * dx + dy * dy < rr * rr) return true;
  }
  return false;
}

// Try to move, sliding along obstacles axis by axis.
function tryMove(p, dx, dy, r) {
  let bumped = false;
  if (!blocked(p.x + dx, p.y, r)) p.x += dx; else bumped = true;
  if (!blocked(p.x, p.y + dy, r)) p.y += dy; else bumped = true;
  return bumped;
}

export function updatePlayer(G, dt) {
  const p = G.player, bike = G.bike;
  const v = moveVector();
  const wantRun = held('shift');
  let speed;
  if (p.riding) {
    speed = wantRun ? 560 : 430;
  } else if (wantRun && p.stamina > 1 && (v.x || v.y)) {
    speed = 330; p.stamina = Math.max(0, p.stamina - dt * 26);
  } else {
    speed = 205; p.stamina = Math.min(100, p.stamina + dt * 17);
  }
  p.moving = !!(v.x || v.y);
  p.speedNow = p.moving ? speed : 0;
  if (p.moving) {
    const bumped = tryMove(p, v.x * speed * dt, v.y * speed * dt, p.riding ? 24 : 17);
    if (bumped && Math.random() < 0.06) sfx.sfxBump();
    if (Math.abs(v.x) > 0.15) p.dir = v.x > 0 ? 1 : -1;
    p.angle = Math.atan2(v.y, v.x);
    p.walkPhase += dt * (p.riding ? 4 : speed / 26);
    if (p.riding) {
      bike.x = p.x; bike.y = p.y; bike.angle = p.angle;
      if (Math.random() < 0.75) {
        G.particles.spawn(p.x - Math.cos(p.angle) * 34, p.y - Math.sin(p.angle) * 34 + 14,
          { vx: -v.x * 60 + (Math.random() - 0.5) * 40, vy: -14 - Math.random() * 26,
            life: 0.55, size: 6, grow: 16, color: 'rgba(232,201,150,.85)' });
      }
    } else {
      p.stepTimer -= dt;
      if (p.stepTimer <= 0) { sfx.sfxStep(); p.stepTimer = speed > 260 ? 0.24 : 0.34; }
    }
  }
  sfx.setEngine(p.riding, p.moving ? speed / 560 : 0.12);

  // E mounts / dismounts the bike when close.
  if (consumePress('e')) {
    if (p.riding) {
      p.riding = false; bike.parked = true;
      p.x += Math.cos(p.angle + Math.PI / 2) * 44;
      p.y += Math.sin(p.angle + Math.PI / 2) * 44;
      sfx.sfxMount(); G.toast('Turun dari motor / Dismounted');
    } else if (Math.hypot(p.x - bike.x, p.y - bike.y) < 86) {
      p.riding = true; bike.parked = false; p.x = bike.x; p.y = bike.y;
      sfx.sfxMount(); G.toast('Naik motor! Shift = ngebut / Riding! Shift = boost');
    }
  }
}

export function drawBike(ctx, bike, rider) {
  ctx.save(); ctx.translate(bike.x, bike.y); ctx.rotate(bike.angle);
  ctx.fillStyle = 'rgba(0,0,0,.25)';
  ctx.beginPath(); ctx.ellipse(2, 17, 46, 11, 0, 0, 7); ctx.fill();
  // Wheels.
  for (const wx of [-32, 34]) {
    ctx.fillStyle = '#22252a';
    ctx.beginPath(); ctx.arc(wx, 12, 15, 0, 7); ctx.fill();
    ctx.fillStyle = '#cfd8dc';
    ctx.beginPath(); ctx.arc(wx, 12, 6.5, 0, 7); ctx.fill();
  }
  // Body: teal step-through scooter.
  ctx.fillStyle = '#00a8a8';
  ctx.beginPath();
  ctx.moveTo(-36, 10); ctx.quadraticCurveTo(-40, -16, -14, -17);
  ctx.lineTo(16, -15); ctx.quadraticCurveTo(38, -14, 40, 4); ctx.lineTo(30, 12);
  ctx.lineTo(-24, 12); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#007f7f'; ctx.fillRect(-30, -20, 34, 9);      // seat
  ctx.fillStyle = '#37474f'; ctx.fillRect(-14, 4, 30, 8);        // floorboard
  ctx.strokeStyle = '#37474f'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(34, 8); ctx.lineTo(30, -26); ctx.stroke(); // fork
  ctx.beginPath(); ctx.moveTo(18, -30); ctx.lineTo(42, -30); ctx.stroke(); // bars
  ctx.fillStyle = '#ffe66d'; ctx.beginPath(); ctx.arc(40, -18, 7, 0, 7); ctx.fill(); // lamp
  ctx.fillStyle = '#e63946'; ctx.fillRect(-42, -12, 8, 9);       // tail light
  // Delivery box on the back.
  ctx.fillStyle = '#ffb703'; ctx.fillRect(-52, -34, 24, 24);
  ctx.fillStyle = '#e4572e'; ctx.fillRect(-52, -34, 24, 7);
  ctx.restore();
  if (rider) {
    // Rider sits upright over the bike, helmet on.
    drawPerson(ctx, bike.x - 2, bike.y - 16, {
      ...rider.look, dir: Math.cos(bike.angle) >= 0 ? 1 : -1,
      walkPhase: 0, moving: false, scale: 1.06, backpack: rider.carrying,
    });
    ctx.fillStyle = '#d90429';
    ctx.beginPath(); ctx.arc(bike.x - 2, bike.y - 16 - 44, 15, Math.PI, 0); ctx.fill();
    ctx.fillRect(bike.x - 17, bike.y - 62, 30, 5);
  }
}

export function drawPlayer(ctx, p, time) {
  if (p.riding) return; // drawn with the bike
  // Soft golden ring so the hero pops in screenshots.
  ctx.strokeStyle = 'rgba(255,214,10,.9)'; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 26, 26 + Math.sin(time * 4) * 3, 10, 0, 0, 7);
  ctx.stroke();
  drawPerson(ctx, p.x, p.y, {
    ...p.look, dir: p.dir, walkPhase: p.walkPhase, moving: p.moving,
    scale: 1.18, backpack: true, name: 'Kamu / You',
  });
  if (p.carrying) {
    ctx.fillStyle = '#bc6c25';
    ctx.beginPath(); ctx.ellipse(p.x - p.dir * 24, p.y - 6, 13, 16, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffb703'; ctx.fillRect(p.x - p.dir * 24 - 8, p.y - 24, 16, 7);
  }
}

export function nearBike(G) {
  return !G.player.riding && Math.hypot(G.player.x - G.bike.x, G.player.y - G.bike.y) < 86;
}
