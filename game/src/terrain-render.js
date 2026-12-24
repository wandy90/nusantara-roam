// terrain-render.js — paints the island. The ground (grass, terraces, river,
// roads, beach, sea, volcano cone) is pre-rendered once to an offscreen canvas;
// buildings, trees and landmarks are drawn per frame so the player can walk
// behind rooftops and canopies.
import { WORLD, ROADS, RIVER, RIVER_HALF, BRIDGES, HOUSES, TREES, coastX, coastY, makeRng } from './world-data.js';

function traceLine(ctx, line) {
  ctx.beginPath();
  ctx.moveTo(line[0][0], line[0][1]);
  for (let i = 1; i < line.length; i++) {
    const [x, y] = line[i], [px, py] = line[i - 1];
    ctx.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2);
  }
  const last = line[line.length - 1];
  ctx.lineTo(last[0], last[1]);
}

function paintGround(ctx) {
  const rng = makeRng(424242);
  // Base grass with sunny patches.
  ctx.fillStyle = '#69c24a'; ctx.fillRect(0, 0, WORLD.w, WORLD.h);
  const patchCols = ['#7ed957', '#57b53e', '#8ee06a', '#a7e05c', '#5fbf77'];
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = patchCols[Math.floor(rng() * patchCols.length)];
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.ellipse(rng() * WORLD.w, rng() * WORLD.h, 60 + rng() * 190, 40 + rng() * 110, rng() * 3, 0, 7);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Jungle floor is deeper green.
  const jungle = ctx.createRadialGradient(2000, 560, 120, 2000, 560, 760);
  jungle.addColorStop(0, 'rgba(18,110,52,.55)'); jungle.addColorStop(1, 'rgba(18,110,52,0)');
  ctx.fillStyle = jungle; ctx.fillRect(1150, 0, 1750, 1450);
  // Dry golden ground around the volcano.
  const dry = ctx.createRadialGradient(2520, 480, 80, 2520, 480, 560);
  dry.addColorStop(0, 'rgba(222,184,120,.95)'); dry.addColorStop(1, 'rgba(222,184,120,0)');
  ctx.fillStyle = dry; ctx.fillRect(1900, 0, 1250, 1100);

  // Rice terraces: stepped flooded paddies, NW.
  for (let ring = 6; ring >= 1; ring--) {
    const w = ring * 92, h = ring * 62;
    ctx.fillStyle = ring % 2 ? '#3ecf6e' : '#7fe08a';
    ctx.strokeStyle = '#2a9d4f'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(480, 520, w, h, -0.25, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(140,230,255,.75)';
    ctx.beginPath(); ctx.ellipse(480, 512, w * 0.82, h * 0.7, -0.25, 0, 7); ctx.fill();
  }
  // Flower meadows near the village.
  for (let i = 0; i < 260; i++) {
    const x = 250 + rng() * 1150, y = 1080 + rng() * 900;
    ctx.fillStyle = ['#ff5d8f', '#ffd60a', '#ffffff', '#c77dff'][Math.floor(rng() * 4)];
    ctx.beginPath(); ctx.arc(x, y, 3.4, 0, 7); ctx.fill();
  }

  // Sea (east + south) then a sandy rim just inside the coastline.
  ctx.fillStyle = '#00b4d8';
  ctx.beginPath(); ctx.moveTo(WORLD.w, 0);
  for (let y = 0; y <= WORLD.h; y += 60) ctx.lineTo(coastX(y), y);
  ctx.lineTo(WORLD.w, WORLD.h); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(0, WORLD.h);
  for (let x = 0; x <= WORLD.w; x += 60) ctx.lineTo(x, coastY(x));
  ctx.lineTo(WORLD.w, WORLD.h); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#ffe29a'; ctx.lineWidth = 74; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let y = 0; y <= WORLD.h; y += 60) { const x = coastX(y) - 26; y === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
  ctx.stroke();
  ctx.beginPath();
  for (let x = 0; x <= WORLD.w; x += 60) { const y = coastY(x) - 26; x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
  ctx.stroke();
  // Sparkles on the water.
  ctx.fillStyle = 'rgba(255,255,255,.8)';
  for (let i = 0; i < 240; i++) {
    const east = rng() < 0.6;
    const x = east ? coastX(rng() * WORLD.h) + rng() * 220 : rng() * WORLD.w;
    const y = east ? rng() * WORLD.h : coastY(x) + rng() * 130;
    ctx.fillRect(x, y, 16 + rng() * 22, 3);
  }

  // River with pale banks.
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = '#ffe29a'; ctx.lineWidth = RIVER_HALF * 2 + 26; traceLine(ctx, RIVER); ctx.stroke();
  ctx.strokeStyle = '#00b4d8'; ctx.lineWidth = RIVER_HALF * 2; traceLine(ctx, RIVER); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 10;
  ctx.setLineDash([46, 60]); traceLine(ctx, RIVER); ctx.stroke(); ctx.setLineDash([]);
  // Waterfall pool + cliff.
  ctx.fillStyle = '#8d6e63';
  ctx.beginPath(); ctx.ellipse(1180, 330, 150, 86, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#a1887f';
  ctx.beginPath(); ctx.ellipse(1180, 312, 118, 62, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#48cae4';
  ctx.beginPath(); ctx.ellipse(1180, 430, 96, 52, 0, 0, 7); ctx.fill();

  // Volcano cone with lava cap.
  const cone = ctx.createRadialGradient(2460, 410, 40, 2520, 480, 340);
  cone.addColorStop(0, '#9c6644'); cone.addColorStop(0.65, '#7f5539'); cone.addColorStop(1, 'rgba(127,85,57,0)');
  ctx.fillStyle = cone;
  ctx.beginPath(); ctx.arc(2520, 480, 340, 0, 7); ctx.fill();
  ctx.fillStyle = '#6c5849';
  ctx.beginPath(); ctx.arc(2520, 468, 205, 0, 7); ctx.fill();
  ctx.fillStyle = '#5a4636';
  ctx.beginPath(); ctx.arc(2520, 452, 128, 0, 7); ctx.fill();
  ctx.fillStyle = '#ff5400';
  ctx.beginPath(); ctx.ellipse(2520, 438, 74, 34, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffb703';
  ctx.beginPath(); ctx.ellipse(2520, 438, 40, 18, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#ff8500'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(2490, 462); ctx.quadraticCurveTo(2440, 560, 2475, 650); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(2560, 460); ctx.quadraticCurveTo(2620, 545, 2595, 635); ctx.stroke();

  // Roads: warm dirt with a lighter centre and dashed middle line.
  for (const road of ROADS) {
    ctx.strokeStyle = '#c98d4b'; ctx.lineWidth = 54; traceLine(ctx, road); ctx.stroke();
    ctx.strokeStyle = '#e8b96f'; ctx.lineWidth = 42; traceLine(ctx, road); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,248,220,.9)'; ctx.lineWidth = 5;
    ctx.setLineDash([26, 30]); traceLine(ctx, road); ctx.stroke(); ctx.setLineDash([]);
  }
  // Village plaza + market square + harbor apron.
  const plaza = (x, y, r, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };
  plaza(680, 1520, 128, '#f2c879'); plaza(680, 1520, 92, '#f7d79a');
  plaza(980, 1320, 118, '#f2c879');
  ctx.fillStyle = '#d9c8a9'; ctx.fillRect(2560, 1930, 330, 190);
  // Harbor pier into the sea.
  ctx.fillStyle = '#a9713f'; ctx.fillRect(2780, 1992, 380, 62);
  ctx.fillStyle = '#c98d4b';
  for (let x = 2796; x < 3150; x += 34) ctx.fillRect(x, 1996, 24, 54);
  // Bridges: planks across the river.
  for (const b of BRIDGES) {
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.angle);
    ctx.fillStyle = '#8a5a33'; ctx.fillRect(-86, -34, 172, 68);
    ctx.fillStyle = '#b07a45';
    for (let x = -80; x < 84; x += 22) ctx.fillRect(x, -30, 16, 60);
    ctx.fillStyle = '#6f451f'; ctx.fillRect(-86, -40, 172, 9); ctx.fillRect(-86, 31, 172, 9);
    ctx.restore();
  }
}

let groundCanvas = null;
export function ground() {
  if (!groundCanvas) {
    groundCanvas = document.createElement('canvas');
    groundCanvas.width = WORLD.w; groundCanvas.height = WORLD.h;
    paintGround(groundCanvas.getContext('2d'));
  }
  return groundCanvas;
}

// ---- Per-frame objects ------------------------------------------------------
export function drawHouse(ctx, h) {
  const { x, y, w, h: hh } = h;
  ctx.fillStyle = 'rgba(0,0,0,.18)';
  ctx.beginPath(); ctx.ellipse(x + 8, y + hh * 0.52, w * 0.55, 14, 0, 0, 7); ctx.fill();
  ctx.fillStyle = h.wall; ctx.fillRect(x - w / 2, y - hh * 0.1, w, hh * 0.62);
  ctx.strokeStyle = 'rgba(90,60,30,.35)'; ctx.lineWidth = 2;
  ctx.strokeRect(x - w / 2, y - hh * 0.1, w, hh * 0.62);
  // Pitched roof.
  ctx.fillStyle = h.roof;
  ctx.beginPath();
  ctx.moveTo(x - w * 0.62, y - hh * 0.08); ctx.lineTo(x, y - hh * 0.78); ctx.lineTo(x + w * 0.62, y - hh * 0.08);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.28)';
  ctx.beginPath();
  ctx.moveTo(x - w * 0.62, y - hh * 0.08); ctx.lineTo(x, y - hh * 0.78); ctx.lineTo(x, y - hh * 0.08);
  ctx.closePath(); ctx.fill();
  if (h.kind === 'stall') {
    // Striped market awning + spice sacks in front.
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? '#ffffff' : h.roof;
      ctx.fillRect(x - w / 2 + i * (w / 6), y + hh * 0.18, w / 6, 15);
    }
    const sackCols = ['#ff8500', '#d90429', '#ffb703', '#38b000'];
    sackCols.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.ellipse(x - 27 + i * 18, y + hh * 0.55, 9, 7, 0, 0, 7); ctx.fill();
    });
  } else {
    ctx.fillStyle = '#6f451f'; ctx.fillRect(x - 10, y + hh * 0.12, 20, hh * 0.4); // door
    ctx.fillStyle = '#90e0ef';
    ctx.fillRect(x - w * 0.36, y + hh * 0.08, 17, 17);
    ctx.fillRect(x + w * 0.36 - 17, y + hh * 0.08, 17, 17);
  }
}

export function drawTree(ctx, t, time) {
  const s = t.s, sway = Math.sin(time * 1.3 + t.x * 0.01) * 2;
  ctx.fillStyle = 'rgba(0,0,0,.16)';
  ctx.beginPath(); ctx.ellipse(t.x + 10 * s, t.y + 12 * s, 30 * s, 10 * s, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#7a4a21'; ctx.fillRect(t.x - 5 * s, t.y - 14 * s, 10 * s, 26 * s);
  if (t.kind === 'palm') {
    ctx.strokeStyle = '#2a9d4f'; ctx.lineWidth = 7 * s; ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + t.hue;
      ctx.beginPath(); ctx.moveTo(t.x, t.y - 16 * s);
      ctx.quadraticCurveTo(t.x + Math.cos(a) * 30 * s, t.y - 34 * s + Math.sin(a) * 10 * s,
        t.x + Math.cos(a) * 48 * s, t.y - 12 * s + Math.sin(a) * 20 * s);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffb703';
    ctx.beginPath(); ctx.arc(t.x, t.y - 14 * s, 7 * s, 0, 7); ctx.fill();
    return;
  }
  const greens = t.kind === 'jungle' ? ['#1b7a43', '#219653', '#27ae60'] : ['#2fbf71', '#38b000', '#70e000'];
  const base = t.kind === 'pine' ? -66 : -44;
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = greens[i];
    const r = (t.kind === 'pine' ? 30 - i * 7 : 34 - i * 6) * s;
    ctx.beginPath();
    ctx.arc(t.x + sway * (i + 1) * 0.4, t.y + (base + i * 18) * s, r, 0, 7);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,200,.35)';
  ctx.beginPath(); ctx.arc(t.x - 10 * s + sway, t.y + (base - 4) * s, 11 * s, 0, 7); ctx.fill();
}

// Big set-piece landmarks drawn in the world.
export function drawTemple(ctx, time) {
  const x = 1680, y = 980;
  ctx.fillStyle = 'rgba(0,0,0,.2)';
  ctx.beginPath(); ctx.ellipse(x + 14, y + 66, 150, 26, 0, 0, 7); ctx.fill();
  const tiers = [[250, 54], [196, 48], [146, 44], [100, 40], [60, 38]];
  let ty = y + 58;
  tiers.forEach(([w, h], i) => {
    ty -= h;
    ctx.fillStyle = ['#8d6e63', '#a1887f', '#8d6e63', '#bcaaa4', '#8d6e63'][i];
    ctx.fillRect(x - w / 2, ty, w, h);
    ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fillRect(x - w / 2, ty, w, 9);
    ctx.fillStyle = '#5d4037';
    for (let dx = -w / 2 + 18; dx < w / 2 - 10; dx += 34) ctx.fillRect(x + dx, ty + 18, 15, h - 24);
  });
  // Golden finial + prayer flags.
  ctx.fillStyle = '#ffb703';
  ctx.beginPath(); ctx.moveTo(x - 16, ty); ctx.lineTo(x, ty - 58); ctx.lineTo(x + 16, ty); ctx.closePath(); ctx.fill();
  const flagCols = ['#ff5d8f', '#ffd60a', '#4cc9f0', '#80ed99', '#c77dff'];
  for (const dir of [-1, 1]) {
    ctx.strokeStyle = 'rgba(90,60,30,.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, ty - 44);
    ctx.quadraticCurveTo(x + dir * 110, ty + 6, x + dir * 196, ty + 74); ctx.stroke();
    for (let i = 0; i < 7; i++) {
      const t = i / 7, fx = x + dir * (14 + t * 176), fy = ty - 40 + t * t * 112 + Math.sin(time * 3 + i) * 2;
      ctx.fillStyle = flagCols[i % 5]; ctx.fillRect(fx - 7, fy, 14, 17);
    }
  }
  ctx.fillStyle = '#3e2723'; ctx.fillRect(x - 21, y + 6, 42, 52); // doorway
  ctx.fillStyle = '#ffd60a'; ctx.fillRect(x - 21, y + 6, 42, 7);
}

export function drawLighthouse(ctx, time) {
  const x = 3060, y = 1880;
  // Rotating light beam.
  const a = time * 0.55;
  const beam = ctx.createRadialGradient(x, y - 150, 8, x, y - 150, 330);
  beam.addColorStop(0, 'rgba(255,240,160,.5)'); beam.addColorStop(1, 'rgba(255,240,160,0)');
  ctx.fillStyle = beam;
  ctx.beginPath(); ctx.moveTo(x, y - 150);
  ctx.arc(x, y - 150, 330, a - 0.16, a + 0.16); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.2)';
  ctx.beginPath(); ctx.ellipse(x + 10, y + 26, 58, 15, 0, 0, 7); ctx.fill();
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? '#ffffff' : '#e63946';
    const wBot = 62 - i * 6, wTop = 56 - i * 6, yy = y + 22 - i * 36;
    ctx.beginPath();
    ctx.moveTo(x - wBot / 2, yy); ctx.lineTo(x + wBot / 2, yy);
    ctx.lineTo(x + wTop / 2, yy - 36); ctx.lineTo(x - wTop / 2, yy - 36);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#023e8a'; ctx.fillRect(x - 30, y - 176, 60, 20);
  ctx.fillStyle = '#ffe66d'; ctx.fillRect(x - 17, y - 172, 34, 30);
  ctx.fillStyle = '#e63946';
  ctx.beginPath(); ctx.moveTo(x - 34, y - 176); ctx.lineTo(x, y - 216); ctx.lineTo(x + 34, y - 176); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5a4636'; ctx.fillRect(x - 11, y - 16, 22, 38);
}

export function drawWaterfall(ctx, time) {
  const x = 1180;
  const grad = ctx.createLinearGradient(x, 300, x, 440);
  grad.addColorStop(0, '#caf0f8'); grad.addColorStop(1, '#00b4d8');
  ctx.fillStyle = grad; ctx.fillRect(x - 42, 300, 84, 138);
  ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const lx = x - 34 + i * 14, off = (time * 260 + i * 37) % 130;
    ctx.beginPath(); ctx.moveTo(lx, 304 + off); ctx.lineTo(lx, 330 + off); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  for (let i = 0; i < 9; i++) {
    const px = x - 62 + ((i * 53 + time * 40) % 124);
    ctx.beginPath(); ctx.ellipse(px, 442 + Math.sin(time * 4 + i) * 4, 17, 8, 0, 0, 7); ctx.fill();
  }
  // Rainbow in the mist.
  const cols = ['rgba(255,80,80,.5)', 'rgba(255,170,0,.5)', 'rgba(255,230,0,.5)', 'rgba(80,220,120,.5)', 'rgba(80,160,255,.5)'];
  cols.forEach((c, i) => {
    ctx.strokeStyle = c; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(x, 452, 108 - i * 9, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  });
}

export function drawBoat(ctx, x, y, bob, sail) {
  ctx.save(); ctx.translate(x, y + Math.sin(bob) * 4); ctx.rotate(Math.sin(bob * 0.7) * 0.05);
  ctx.fillStyle = '#9c6644';
  ctx.beginPath(); ctx.moveTo(-58, 0); ctx.lineTo(58, 0); ctx.lineTo(38, 26); ctx.lineTo(-38, 26); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e4572e'; ctx.fillRect(-58, -8, 116, 10);
  ctx.fillStyle = '#6f451f'; ctx.fillRect(-3, -74, 6, 70);
  ctx.fillStyle = sail;
  ctx.beginPath(); ctx.moveTo(4, -72); ctx.lineTo(4, -12); ctx.lineTo(48, -12); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(-4, -66); ctx.lineTo(-4, -12); ctx.lineTo(-36, -12); ctx.closePath(); ctx.fill();
  ctx.restore();
}

// All y-sorted world objects near the camera, merged with actors by main.js.
export function visibleObjects(cam, vw, vh) {
  const pad = 220, out = [];
  for (const h of HOUSES) {
    if (h.x > cam.x - pad && h.x < cam.x + vw + pad && h.y > cam.y - pad && h.y < cam.y + vh + pad) {
      out.push({ y: h.y + 30, draw: (ctx) => drawHouse(ctx, h) });
    }
  }
  for (const t of TREES) {
    if (t.x > cam.x - pad && t.x < cam.x + vw + pad && t.y > cam.y - pad && t.y < cam.y + vh + pad) {
      out.push({ y: t.y + 10, draw: (ctx, time) => drawTree(ctx, t, time) });
    }
  }
  return out;
}
