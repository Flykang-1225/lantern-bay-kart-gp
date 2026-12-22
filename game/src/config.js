// Lantern Bay Kart GP（灯笼港卡丁车）— shared numbers, racer roster and
// item catalogue. Everything the other modules need to agree on lives here
// so the track, physics and rendering all speak the same units.

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const SEG_LEN = 200;          // world units per road segment
export const ROAD_W = 2150;          // half-width of the tarmac, world units
export const CAMERA_H = 1150;        // camera height above the road
export const CAMERA_DEPTH = 0.84;    // focal length factor for projection
export const DRAW_DIST = 96;         // segments drawn ahead of the camera
export const PLAYER_Z = CAMERA_H * CAMERA_DEPTH;

export const TOTAL_LAPS = 3;
export const MAX_SPEED = SEG_LEN * 62;        // top speed, world units / second
export const BOOST_SPEED = SEG_LEN * 82;      // speed while a boost is lit
export const OFFROAD_SPEED = SEG_LEN * 26;    // cap on grass / quay stones
export const ACCEL = MAX_SPEED / 4.2;
export const BRAKE = -MAX_SPEED * 0.9;
export const DECEL = -MAX_SPEED / 6;
export const CENTRIFUGAL = 0.31;              // how hard bends throw you wide

// The eight racers. The player is always first in the list; the rest are
// harbour-town rivals with candy kart colours and a driving temperament
// (skill = cruising pace, nerve = how late they brake for bends).
export const RACERS = [
  { name: '你',     body: '#ffc400', trim: '#ff3d71', helmet: '#fff7e0', skill: 1.00, nerve: 1.00 },
  { name: '小橘',   body: '#ff6b35', trim: '#ffffff', helmet: '#ffe8d6', skill: 0.985, nerve: 0.95 },
  { name: '绿豆',   body: '#22c55e', trim: '#fef08a', helmet: '#dcfce7', skill: 0.975, nerve: 0.90 },
  { name: '桃桃',   body: '#ff5fa2', trim: '#8b5cf6', helmet: '#ffe4f1', skill: 0.99, nerve: 1.02 },
  { name: '阿蓝',   body: '#2f9bff', trim: '#ffd60a', helmet: '#dbeafe', skill: 0.965, nerve: 0.86 },
  { name: '薄荷',   body: '#00c9b7', trim: '#0f766e', helmet: '#ccfbf1', skill: 0.98, nerve: 0.98 },
  { name: '紫薯',   body: '#9b5cff', trim: '#fef08a', helmet: '#ede9fe', skill: 0.995, nerve: 1.05 },
  { name: '可可',   body: '#ff8a00', trim: '#5b21b6', helmet: '#ffedd5', skill: 0.955, nerve: 0.82 },
];

// Items come out of the floating lantern crates. `weight` is the base draw
// chance; the draw is tilted so racers at the back pull stronger items
// (see rollItem in items.js) — that is the comeback engine of the game.
export const ITEMS = {
  chili:  { label: '辣椒加速', short: '辣椒', color: '#ff3d3d', weight: 30 },
  bomb:   { label: '灯笼炸弹', short: '炸弹', color: '#ffb020', weight: 24 },
  plane:  { label: '纸飞机',   short: '飞机', color: '#38bdf8', weight: 20 },
  oil:    { label: '油渍',     short: '油渍', color: '#a78bfa', weight: 16 },
  shield: { label: '泡泡护盾', short: '护盾', color: '#34d399', weight: 14 },
};

// Bright cartoon palette for Lantern Bay: vivid blue sky, candy pink and
// orange accents, turquoise water and green verges — glossy and saturated.
export const PALETTE = {
  skyTop: '#1ea9ff', skyMid: '#57d2ff', skyLow: '#a8ecff', horizon: '#fff6c9',
  sun: '#fff7ae', mountain: '#2fae72', mountainFar: '#63c98f',
  waterA: '#1fc8e8', waterB: '#17b6dd', quayA: '#5ed94f', quayB: '#4fca43',
  roadA: '#5b657d', roadB: '#525c72', rumbleA: '#ff3d71', rumbleB: '#ffffff',
  lane: '#ffffff', dockWood: '#ffb35c', dockWoodDark: '#f59e42',
  fog: 'rgba(178,236,255,',
};

export function clamp(value, lo, hi) { return Math.max(lo, Math.min(hi, value)); }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function overlap(x1, w1, x2, w2, pct = 1) {
  const half = pct / 2;
  return !(x1 + w1 * half < x2 - w2 * half || x1 - w1 * half > x2 + w2 * half);
}
// Deterministic little RNG so screenshot scenes and item draws can be seeded.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
