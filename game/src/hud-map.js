// hud-map.js — everything drawn over the world: quest tracker, minimap,
// big map overlay (M / Tab), compass arrow, stamina, toasts, title & win cards.
import { WORLD, LANDMARKS } from './world-data.js';
import { ground } from './terrain-render.js';
import { QUESTS, questTarget, questProgress } from './quests.js';
import { nearBike } from './player.js';
import { audioState } from './audio.js';

const FONT = '"Trebuchet MS", "Segoe UI", sans-serif';
function panel(ctx, x, y, w, h, fill = 'rgba(13,54,32,.86)') {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,10,.85)'; ctx.lineWidth = 2.5; ctx.stroke();
}
function text(ctx, str, x, y, size, color = '#ffffff', align = 'left', weight = 'bold') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align; ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

// Draw the island (pre-rendered ground) into a rect, with markers + route.
function drawMapInto(ctx, G, x, y, w, h, big) {
  const sx = w / WORLD.w, sy = h / WORLD.h;
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y, w, h, big ? 16 : 10); ctx.clip();
  ctx.drawImage(ground(), x, y, w, h);
  const target = questTarget(G);
  if (target && G.started) {
    ctx.strokeStyle = '#d90429'; ctx.lineWidth = big ? 5 : 3.5;
    ctx.setLineDash([12, 9]);
    ctx.beginPath();
    ctx.moveTo(x + G.player.x * sx, y + G.player.y * sy);
    ctx.lineTo(x + target.x * sx, y + target.y * sy);
    ctx.stroke(); ctx.setLineDash([]);
    // Pulsing objective star.
    const tx = x + target.x * sx, ty = y + target.y * sy;
    ctx.font = `${big ? 34 : 24}px sans-serif`; ctx.textAlign = 'center';
    ctx.fillText('⭐', tx, ty - 6 + Math.sin(G.time * 4) * 3);
  }
  for (const l of LANDMARKS) {
    const lx = x + l.x * sx, ly = y + l.y * sy;
    ctx.fillStyle = l.color;
    ctx.beginPath(); ctx.arc(lx, ly, big ? 9 : 6, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
    if (big) {
      ctx.font = `bold 19px ${FONT}`; ctx.textAlign = 'center';
      const label = `${l.icon} ${l.name}`;
      const tw = ctx.measureText(label).width + 16;
      ctx.fillStyle = 'rgba(13,54,32,.82)';
      ctx.beginPath(); ctx.roundRect(lx - tw / 2, ly - 40, tw, 27, 9); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.fillText(label, lx, ly - 20);
    }
  }
  // Player arrow.
  const px = x + G.player.x * sx, py = y + G.player.y * sy;
  ctx.save(); ctx.translate(px, py); ctx.rotate(G.player.angle);
  ctx.fillStyle = '#ffd60a'; ctx.strokeStyle = '#7a3b12'; ctx.lineWidth = 2;
  const r = big ? 15 : 11;
  ctx.beginPath(); ctx.moveTo(r, 0); ctx.lineTo(-r * 0.75, r * 0.62); ctx.lineTo(-r * 0.4, 0); ctx.lineTo(-r * 0.75, -r * 0.62);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();
  ctx.strokeStyle = '#14532d'; ctx.lineWidth = big ? 5 : 4;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, big ? 16 : 10); ctx.stroke();
}

export function drawHud(ctx, G, vw, vh) {
  const q = G.quest;
  // --- Quest tracker, top-left ---
  panel(ctx, 16, 14, 470, 104);
  text(ctx, '🧭 NUSANTARA ROAM', 34, 44, 24, '#ffd60a');
  if (q.done) {
    text(ctx, '🎉 Semua tugas selesai! / All done!', 34, 78, 21);
    text(ctx, 'Jelajah bebas — free roam!', 34, 102, 17, '#b7f0c2');
  } else {
    text(ctx, `⭐ ${QUESTS[q.stage].title}`, 34, 76, 21);
    text(ctx, `${QUESTS[q.stage].en} · ${questProgress(G)}`, 34, 102, 16, '#b7f0c2');
  }
  // --- Minimap, top-right ---
  const mw = 272, mh = 208, mx = vw - mw - 16, my = 14;
  panel(ctx, mx - 8, my - 8, mw + 16, mh + 40);
  drawMapInto(ctx, G, mx, my, mw, mh, false);
  text(ctx, '✦ PETA / MAP — tekan M', mx + mw / 2, my + mh + 26, 16, '#ffd60a', 'center');
  // --- Status, bottom-left ---
  panel(ctx, 16, vh - 128, 330, 84);
  text(ctx, `🪙 ${q.coins} koin   🌶 ${q.spice}/6   📍 ${q.visited.size}/4`, 32, vh - 94, 20);
  text(ctx, G.player.riding ? `🏍 ${Math.round(G.player.speedNow * 0.16)} km/jam` : '🚶 Jalan kaki', 32, vh - 66, 17, '#b7f0c2');
  // Stamina bar.
  ctx.fillStyle = 'rgba(255,255,255,.25)';
  ctx.beginPath(); ctx.roundRect(196, vh - 80, 132, 13, 7); ctx.fill();
  ctx.fillStyle = G.player.stamina > 25 ? '#80ed99' : '#ff5d5d';
  ctx.beginPath(); ctx.roundRect(196, vh - 80, 132 * (G.player.stamina / 100), 13, 7); ctx.fill();
  text(ctx, '⚡', 172, vh - 66, 16);
  // --- Controls bar, bottom centre ---
  panel(ctx, vw / 2 - 400, vh - 44, 800, 34, 'rgba(13,54,32,.78)');
  text(ctx, 'WASD/Panah: jalan · Shift: lari · E: naik/turun motor · M: peta · P: suara ' +
    (audioState.muted ? 'OFF' : 'ON'), vw / 2, vh - 21, 17, '#ffffff', 'center');
  // --- Context prompt ---
  if (nearBike(G)) {
    panel(ctx, vw / 2 - 210, vh - 110, 420, 44, 'rgba(217,4,41,.92)');
    text(ctx, '🏍 Tekan E — Naik Motor! / Press E to ride', vw / 2, vh - 81, 20, '#ffffff', 'center');
  } else if (G.player.riding) {
    panel(ctx, vw / 2 - 190, vh - 110, 380, 44, 'rgba(13,54,32,.85)');
    text(ctx, '🏍 E: turun · Shift: ngebut!', vw / 2, vh - 81, 20, '#ffd60a', 'center');
  }
  // --- Compass arrow to objective at screen edge ---
  const target = questTarget(G);
  if (target && G.started && !G.mapOpen) {
    const dx = target.x - G.player.x, dy = target.y - G.player.y;
    const dist = Math.round(Math.hypot(dx, dy) / 10);
    const sx = target.x - G.cam.x, sy = target.y - G.cam.y;
    if (sx < 60 || sx > vw - 60 || sy < 60 || sy > vh - 60) {
      const cx = Math.max(70, Math.min(vw - 70, sx));
      const cy = Math.max(150, Math.min(vh - 130, sy));
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.atan2(dy, dx));
      ctx.fillStyle = '#d90429'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(30, 0); ctx.lineTo(-16, 17); ctx.lineTo(-8, 0); ctx.lineTo(-16, -17);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
      panel(ctx, cx - 62, cy + 26, 124, 30, 'rgba(217,4,41,.9)');
      text(ctx, `⭐ ${dist} m`, cx, cy + 48, 18, '#ffffff', 'center');
    } else {
      panel(ctx, vw / 2 - 150, 14, 300, 38, 'rgba(217,4,41,.9)');
      text(ctx, `⭐ ${target.label} · ${dist} m`, vw / 2, 40, 19, '#ffffff', 'center');
    }
  }
  // --- Toast ---
  if (G.toastText && G.time < G.toastUntil) {
    ctx.font = `bold 21px ${FONT}`;
    const w = Math.min(vw - 80, ctx.measureText(G.toastText).width + 48);
    panel(ctx, vw / 2 - w / 2, 128, w, 46, 'rgba(255,183,3,.95)');
    text(ctx, G.toastText, vw / 2, 159, 21, '#4a2c00', 'center');
  }
}

export function drawBigMap(ctx, G, vw, vh) {
  ctx.fillStyle = 'rgba(8,38,24,.72)'; ctx.fillRect(0, 0, vw, vh);
  const w = 990, h = 572, x = (vw - w) / 2, y = 84;
  panel(ctx, x - 14, y - 62, w + 28, h + 116, 'rgba(255,248,220,.97)');
  text(ctx, '✦ PETA PULAU NUSANTARA — Island Map ✦', vw / 2, y - 22, 30, '#14532d', 'center');
  drawMapInto(ctx, G, x, y, w, h, true);
  const target = questTarget(G);
  const dist = target ? Math.round(Math.hypot(target.x - G.player.x, target.y - G.player.y) / 10) : 0;
  text(ctx, target ? `⭐ Tujuan: ${target.label} · ${dist} m · garis merah = rute / red dashed = route` : '🎉 Semua tugas selesai!',
    vw / 2, y + h + 34, 20, '#14532d', 'center');
  text(ctx, 'Tekan M / Tab / Esc untuk tutup', vw / 2, y + h + 34 + 0, 1, 'rgba(0,0,0,0)', 'center');
}

export function drawStartOverlay(ctx, G, vw, vh) {
  ctx.fillStyle = 'rgba(8,38,24,.45)'; ctx.fillRect(0, 0, vw, vh);
  panel(ctx, vw / 2 - 430, 92, 860, 470, 'rgba(13,54,32,.94)');
  text(ctx, '🌴 NUSANTARA ROAM 🌋', vw / 2, 168, 54, '#ffd60a', 'center');
  text(ctx, 'Rimba & Rute — jelajahi pulau, antar rempah, naik motor!', vw / 2, 208, 23, '#ffffff', 'center');
  text(ctx, 'Explore the island, deliver spices, ride the motorbike!', vw / 2, 238, 20, '#b7f0c2', 'center');
  const lines = [
    '⭐ 5 tugas: Pasar → Pelabuhan → 6 karung → 4 landmark → Gunung Api',
    '✦ Peta & rute selalu terlihat (M = peta besar)',
    '🏍 Motor di desa: tekan E untuk naik, Shift untuk ngebut',
    '⌨ WASD/Panah jalan · Shift lari · P suara',
  ];
  lines.forEach((l, i) => text(ctx, l, vw / 2, 292 + i * 42, 22, '#ffffff', 'center'));
  const pulse = 0.75 + Math.sin(G.time * 4) * 0.25;
  ctx.globalAlpha = pulse;
  panel(ctx, vw / 2 - 250, 468, 500, 58, 'rgba(217,4,41,.96)');
  text(ctx, '▶ KLIK / ENTER — MULAI / START', vw / 2, 507, 27, '#ffffff', 'center');
  ctx.globalAlpha = 1;
}

export function drawWinOverlay(ctx, G, vw, vh) {
  const secs = Math.max(1, Math.round(G.quest.finishedAt - G.quest.startedAt));
  const mm = Math.floor(secs / 60), ss = String(secs % 60).padStart(2, '0');
  const stars = secs < 420 ? 3 : secs < 720 ? 2 : 1;
  panel(ctx, vw / 2 - 380, 150, 760, 380, 'rgba(13,54,32,.95)');
  text(ctx, '🎉 PULAU TERTAKLUKKAN! 🎉', vw / 2, 228, 44, '#ffd60a', 'center');
  text(ctx, 'Island conquered — all 5 quests complete!', vw / 2, 266, 22, '#ffffff', 'center');
  text(ctx, '⭐'.repeat(stars) + '☆'.repeat(3 - stars), vw / 2, 336, 58, '#ffd60a', 'center');
  text(ctx, `⏱ Waktu ${mm}:${ss} · 🪙 ${G.quest.coins} koin · 🌶 6/6 · 📍 4/4`, vw / 2, 392, 25, '#ffffff', 'center');
  text(ctx, 'Terus jelajah bebas, atau tekan R untuk main lagi', vw / 2, 448, 21, '#b7f0c2', 'center');
  text(ctx, 'Keep free-roaming, or press R to play again', vw / 2, 480, 18, '#b7f0c2', 'center');
}
