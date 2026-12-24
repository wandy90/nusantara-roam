// quests.js — the five-stage errand chain that pulls the player across the
// whole island: fetch, deliver, collect, sightsee, summit.
import { landmarkById, SPICE_SPOTS } from './world-data.js';
import * as sfx from './audio.js';

export const QUESTS = [
  { title: 'Ambil paket rempah di Pasar', en: 'Pick up the spice parcel at the Market', reward: 50 },
  { title: 'Antar paket ke Pelabuhan', en: 'Deliver the parcel to the Harbor', reward: 80 },
  { title: 'Kumpulkan 6 karung rempah', en: 'Collect 6 spice sacks', reward: 120 },
  { title: 'Kunjungi 4 landmark', en: 'Visit 4 landmarks', reward: 120 },
  { title: 'Naik ke kaki Gunung Api!', en: 'Reach the Volcano foot!', reward: 200 },
];
const SIGHTSEEING = ['candi', 'terjun', 'sawah', 'mercusuar'];

export function makeQuestState() {
  return { stage: 0, spice: 0, visited: new Set(), coins: 0, done: false, startedAt: 0, finishedAt: 0 };
}

// Where the beacon / compass / minimap route should point right now.
export function questTarget(G) {
  const q = G.quest, p = G.player;
  if (q.done) return null;
  if (q.stage === 0) { const l = landmarkById('pasar'); return { x: l.x, y: l.y, label: l.name }; }
  if (q.stage === 1) { const l = landmarkById('pelabuhan'); return { x: l.x, y: l.y, label: l.name }; }
  if (q.stage === 2) {
    let best = null, bd = Infinity;
    for (const s of SPICE_SPOTS) {
      if (s.taken) continue;
      const d = Math.hypot(s.x - p.x, s.y - p.y);
      if (d < bd) { bd = d; best = s; }
    }
    return best ? { x: best.x, y: best.y, label: 'Karung rempah' } : null;
  }
  if (q.stage === 3) {
    let best = null, bd = Infinity;
    for (const id of SIGHTSEEING) {
      if (q.visited.has(id)) continue;
      const l = landmarkById(id);
      const d = Math.hypot(l.x - p.x, l.y - p.y);
      if (d < bd) { bd = d; best = l; }
    }
    return best ? { x: best.x, y: best.y, label: best.name } : null;
  }
  return { x: 2460, y: 640, label: 'Gunung Api' };
}

export function questProgress(G) {
  const q = G.quest;
  if (q.stage === 2) return `${q.spice}/6 karung`;
  if (q.stage === 3) return `${q.visited.size}/4 landmark`;
  if (q.done) return 'Selesai! / Done!';
  return `Tahap ${q.stage + 1}/5`;
}

function completeStage(G) {
  const q = G.quest;
  q.coins += QUESTS[q.stage].reward;
  G.particles.burst(G.player.x, G.player.y - 40,
    ['#ffd60a', '#ff5d8f', '#4cc9f0', '#80ed99', '#ffb703'], 42, 260);
  q.stage += 1;
  if (q.stage >= QUESTS.length) {
    q.done = true; q.finishedAt = G.time;
    sfx.sfxWin();
    G.toast('🎉 Semua tugas selesai! / All quests done!');
  } else {
    sfx.sfxQuest();
    G.toast(`✔ Tugas selesai! Berikutnya: ${QUESTS[q.stage].title}`);
  }
}

export function updateQuests(G) {
  const q = G.quest, p = G.player;
  if (q.done || !G.started) return;
  const near = (x, y, r) => Math.hypot(p.x - x, p.y - y) < r;
  if (q.stage === 0 && near(980, 1320, 95)) {
    p.carrying = true; sfx.sfxPickup(); completeStage(G);
  } else if (q.stage === 1 && near(2720, 2020, 115)) {
    p.carrying = false; completeStage(G);
  } else if (q.stage === 2) {
    for (const s of SPICE_SPOTS) {
      if (!s.taken && near(s.x, s.y, 58)) {
        s.taken = true; q.spice += 1; sfx.sfxPickup();
        G.particles.burst(s.x, s.y - 18, ['#ffb703', '#ff8500', '#ffd60a'], 24, 170);
        G.toast(`🌶 Karung rempah ${q.spice}/6 terkumpul!`);
        if (q.spice >= 6) completeStage(G);
      }
    }
  } else if (q.stage === 3) {
    for (const id of SIGHTSEEING) {
      const l = landmarkById(id);
      if (!q.visited.has(id) && near(l.x, l.y, 175)) {
        q.visited.add(id); sfx.sfxPickup();
        G.particles.burst(p.x, p.y - 40, ['#c77dff', '#4cc9f0', '#ffd60a'], 30, 210);
        G.toast(`📍 ${l.name} dikunjungi (${q.visited.size}/4)`);
        if (q.visited.size >= 4) completeStage(G);
      }
    }
  } else if (q.stage === 4 && near(2460, 640, 130)) {
    completeStage(G);
  }
}

// Glowing sacks + a tall beacon of light on the current objective.
export function drawQuestWorld(ctx, G, time) {
  for (const s of SPICE_SPOTS) {
    if (s.taken) continue;
    const bob = Math.sin(time * 3 + s.x) * 5;
    ctx.fillStyle = 'rgba(255,183,3,.35)';
    ctx.beginPath(); ctx.ellipse(s.x, s.y + 14, 30, 10, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#bc6c25';
    ctx.beginPath(); ctx.ellipse(s.x, s.y - 6 + bob, 17, 21, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#ff8500';
    ctx.beginPath(); ctx.ellipse(s.x, s.y - 24 + bob, 11, 8, 0, 0, 7); ctx.fill();
    ctx.font = '22px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('🌶', s.x, s.y - 34 + bob);
  }
  const t = questTarget(G);
  if (!t || !G.started) return;
  const grad = ctx.createLinearGradient(t.x, t.y - 340, t.x, t.y);
  grad.addColorStop(0, 'rgba(255,214,10,0)');
  grad.addColorStop(1, 'rgba(255,214,10,.55)');
  ctx.fillStyle = grad;
  ctx.fillRect(t.x - 26, t.y - 340, 52, 340);
  ctx.strokeStyle = '#ffd60a'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(t.x, t.y + 8, 52 + Math.sin(time * 4) * 8, 18, 0, 0, 7); ctx.stroke();
  const bounce = Math.abs(Math.sin(time * 3.2)) * 16;
  ctx.font = 'bold 44px "Trebuchet MS", sans-serif'; ctx.textAlign = 'center';
  ctx.lineWidth = 7; ctx.strokeStyle = '#7a3b12';
  ctx.strokeText('▼', t.x, t.y - 92 - bounce);
  ctx.fillStyle = '#ffd60a'; ctx.fillText('▼', t.x, t.y - 92 - bounce);
}
