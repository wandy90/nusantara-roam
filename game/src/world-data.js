// world-data.js — the island itself: size, landmarks, roads, river, buildings,
// trees and spice sacks. Everything is placed by hand or by a seeded generator,
// so the world is identical on every load (important for fair quest routes).

export const WORLD = { w: 3400, h: 2600 };

// Seeded RNG (mulberry32) so scatter never reshuffles between visits.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const LANDMARKS = [
  { id: 'desa',      name: 'Desa Sukamaju',   en: 'Village',       x: 680,  y: 1520, icon: '⌂', color: '#e4572e' },
  { id: 'pasar',     name: 'Pasar Rempah',    en: 'Spice Market',  x: 980,  y: 1320, icon: '⛺', color: '#d90429' },
  { id: 'sawah',     name: 'Sawah Terasering',en: 'Rice Terraces', x: 480,  y: 520,  icon: '🌾', color: '#38b000' },
  { id: 'terjun',    name: 'Air Terjun',      en: 'Waterfall',     x: 1180, y: 380,  icon: '💧', color: '#0096c7' },
  { id: 'candi',     name: 'Candi Rimba',     en: 'Jungle Temple', x: 1680, y: 980,  icon: '🛕', color: '#7b2cbf' },
  { id: 'gunung',    name: 'Gunung Api',      en: 'Volcano',       x: 2520, y: 480,  icon: '🌋', color: '#ef476f' },
  { id: 'pelabuhan', name: 'Pelabuhan',       en: 'Harbor',        x: 2720, y: 2020, icon: '⚓', color: '#023e8a' },
  { id: 'mercusuar', name: 'Mercusuar',       en: 'Lighthouse',    x: 3060, y: 1880, icon: '🗼', color: '#ff8500' },
];
export const landmarkById = (id) => LANDMARKS.find((l) => l.id === id);

// Road network: polylines the player can follow between every landmark.
export const ROADS = [
  [[680,1520],[830,1440],[980,1320],[1300,1180],[1520,1085],[1680,980]],           // village→market→temple
  [[980,1320],[800,1010],[610,700],[480,560]],                                       // market→terraces
  [[980,1320],[1060,950],[1140,600],[1180,440]],                                     // market→waterfall
  [[1680,980],[1980,800],[2280,660],[2460,620]],                                     // temple→volcano foot
  [[1680,980],[1900,1180],[2080,1560],[2380,1820],[2720,2020]],                      // temple→harbor
  [[680,1520],[1100,1780],[1600,1980],[2050,2080],[2520,2120],[2720,2020]],          // village→harbor coast road
  [[2720,2020],[2900,1970],[3030,1900]],                                             // harbor→lighthouse
  [[680,1520],[620,1100],[540,760],[480,560]],                                       // village→terraces
  [[1180,440],[1450,620],[1680,900]],                                                // waterfall→temple trail
];

// River from the waterfall down to the south-east sea.
export const RIVER = [[1180,380],[1240,680],[1430,1030],[1730,1390],[2120,1740],[2550,2140],[2920,2380],[3100,2520]];
export const RIVER_HALF = 52;

// Wooden bridges where roads cross the river (water is walkable here).
export const BRIDGES = [
  { x: 1520, y: 1085, angle: -0.42 },
  { x: 2080, y: 1560, angle: 0.95 },
  { x: 2520, y: 2120, angle: -0.12 },
];

export function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - ax) * dx + (py - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + t * dx, cy = ay + t * dy;
  return Math.hypot(px - cx, py - cy);
}
export function distToPolyline(px, py, line) {
  let best = Infinity;
  for (let i = 0; i < line.length - 1; i++) {
    best = Math.min(best, distToSegment(px, py, line[i][0], line[i][1], line[i + 1][0], line[i + 1][1]));
  }
  return best;
}
export const distToRoads = (x, y) => Math.min(...ROADS.map((r) => distToPolyline(x, y, r)));
export const distToRiver = (x, y) => distToPolyline(x, y, RIVER);

// Wavy coastline: ocean to the east and south.
export const coastX = (y) => 3160 + 110 * Math.sin(y * 0.0016 + 1.2);
export const coastY = (x) => 2440 + 70 * Math.sin(x * 0.0018);
export function isOcean(x, y) { return x > coastX(y) || y > coastY(x); }
export function isWater(x, y) {
  if (BRIDGES.some((b) => Math.hypot(x - b.x, y - b.y) < 95)) return false;
  if (x > 2780 && x < 3160 && y > 1985 && y < 2065) return false; // harbor pier
  return isOcean(x, y) || distToRiver(x, y) < RIVER_HALF;
}

// ---- Buildings -------------------------------------------------------------
const ROOFS = ['#e4572e', '#d90429', '#ff8500', '#7b2cbf', '#0096c7', '#ef476f', '#bc6c25'];
function buildHouses() {
  const rng = makeRng(20261224);
  const houses = [];
  const add = (x, y, kind) => houses.push({
    x, y, kind, w: kind === 'stall' ? 74 : 92, h: kind === 'stall' ? 56 : 76,
    roof: ROOFS[Math.floor(rng() * ROOFS.length)],
    wall: ['#fff3d6', '#ffe5ec', '#e0fbfc', '#fefae0'][Math.floor(rng() * 4)],
  });
  // Village ring around the plaza.
  for (let i = 0; i < 15; i++) {
    const a = (i / 15) * Math.PI * 2;
    const r = 215 + rng() * 130;
    const x = 680 + Math.cos(a) * r, y = 1520 + Math.sin(a) * r * 0.78;
    if (distToRoads(x, y) > 78) add(x, y, 'house');
  }
  add(520, 1380, 'house'); add(860, 1660, 'house'); add(470, 1660, 'house');
  // Market stalls in two rows.
  for (let i = 0; i < 5; i++) { add(860 + i * 62, 1245, 'stall'); add(860 + i * 62, 1410, 'stall'); }
  // Harbor cottages + warehouse.
  add(2580, 1900, 'house'); add(2820, 1880, 'house'); add(2620, 2160, 'house');
  add(2860, 2150, 'house'); add(2720, 2180, 'stall');
  // A lone hut by the terraces and one at the volcano foot.
  add(700, 470, 'house'); add(2380, 760, 'house');
  return houses;
}
export const HOUSES = buildHouses();

// ---- Trees -----------------------------------------------------------------
function buildTrees() {
  const rng = makeRng(987654);
  const trees = [];
  const clear = (x, y) =>
    x > 60 && y > 60 && x < WORLD.w - 60 && y < WORLD.h - 60 &&
    !isOcean(x, y) && distToRiver(x, y) > 95 && distToRoads(x, y) > 72 &&
    Math.hypot(x - 680, y - 1520) > 300 && Math.hypot(x - 980, y - 1320) > 230 &&
    Math.hypot(x - 480, y - 520) > 330 && Math.hypot(x - 1680, y - 980) > 210 &&
    Math.hypot(x - 2520, y - 480) > 360 && Math.hypot(x - 2720, y - 2020) > 260 &&
    Math.hypot(x - 3060, y - 1880) > 150 &&
    !HOUSES.some((h) => Math.hypot(x - h.x, y - h.y) < 95);
  const plant = (x, y, kind) => { if (clear(x, y)) trees.push({ x, y, kind, s: 0.8 + rng() * 0.55, hue: rng() }); };
  // Dense jungle belt across the north-centre.
  for (let i = 0; i < 520; i++) {
    const x = 1500 + rng() * 1050, y = 180 + rng() * 780;
    if (Math.hypot(x - 1680, y - 980) > 240) plant(x, y, 'jungle');
  }
  // Scattered groves everywhere else.
  for (let i = 0; i < 620; i++) plant(rng() * WORLD.w, rng() * WORLD.h, rng() < 0.3 ? 'pine' : 'round');
  // Palms along the coast.
  for (let i = 0; i < 130; i++) {
    const y = 300 + rng() * 2050;
    plant(coastX(y) - 60 - rng() * 160, y, 'palm');
    const x = 400 + rng() * 2600;
    plant(x, coastY(x) - 60 - rng() * 140, 'palm');
  }
  return trees;
}
export const TREES = buildTrees();

// Six spice sacks hidden around the island for quest 3.
export const SPICE_SPOTS = [
  { x: 560, y: 700, taken: false },   // by the terraces
  { x: 1240, y: 560, taken: false },  // waterfall trail
  { x: 1960, y: 720, taken: false },  // jungle edge
  { x: 1520, y: 1900, taken: false }, // coast road
  { x: 2380, y: 1500, taken: false }, // river bend
  { x: 2920, y: 2050, taken: false }, // harbor pier end
];

// Solid circles the player bumps into.
export function solidCircles() {
  const solids = [];
  for (const h of HOUSES) solids.push({ x: h.x, y: h.y + 6, r: h.w * 0.42 });
  for (const t of TREES) solids.push({ x: t.x, y: t.y + 8, r: 15 * t.s });
  solids.push({ x: 1680, y: 950, r: 105 });   // temple
  solids.push({ x: 3060, y: 1860, r: 42 });   // lighthouse
  solids.push({ x: 2520, y: 480, r: 300 });   // volcano cone
  return solids;
}
