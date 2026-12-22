// Deterministic screenshot scenes (?shot=grid|race|items|finish&seed=n).
// Each one freezes the real game mid-moment with the field arranged so the
// shot shows what the game is: the grid, a mid-race pack with item crates,
// drift sparks and a bomb in flight, and the finish with confetti.

import { SEG_LEN } from './config.js';
import { spawnConfetti, spawnDriftSparks } from './physics.js';
import { rankKarts } from './state.js';

function place(state, kart, total, x, speedRatio = 0.8) {
  kart.total = total;
  kart.x = x;
  kart.speed = SEG_LEN * 62 * speedRatio;
}

export function applyShotScene(state, shot) {
  const len = state.track.length;
  const byName = Object.fromEntries(state.karts.map((k) => [k.racer.name, k]));
  const p = state.player;
  state.phase = 'racing';
  state.message = '';

  if (shot === 'grid') {
    // On the starting grid under the banner, whole field ahead, crates beyond.
    state.raceTime = 0;
    const slots = [
      ['紫薯', -0.42], ['桃桃', 0.42], ['小橘', -0.42], ['薄荷', 0.42],
      ['绿豆', -0.42], ['阿蓝', 0.42], ['可可', -0.42],
    ];
    slots.forEach(([name, x], i) => {
      const row = Math.floor(i / 2);
      place(state, byName[name], SEG_LEN * (15.5 - row * 3.4), x + (i % 2 ? 0.05 : -0.05), 0);
    });
    place(state, p, SEG_LEN * 1.8, 0, 0);
    p.lap = 1; p.item = null;
    state.message = '发车格 — 8 位车手，3 圈决胜！';
    state.messageTimer = 9;
  } else if (shot === 'race') {
    // Lap 2, running 3rd in a tight pack, crate row coming up, chili in hand.
    const base = len + SEG_LEN * 124;
    state.raceTime = 74.6;
    place(state, byName['紫薯'], base + SEG_LEN * 13, -0.3);
    place(state, byName['桃桃'], base + SEG_LEN * 8.5, 0.38);
    place(state, p, base, -0.08, 0.92);
    place(state, byName['小橘'], base - SEG_LEN * 4.5, 0.55);
    place(state, byName['薄荷'], base - SEG_LEN * 9, -0.6);
    place(state, byName['绿豆'], base - SEG_LEN * 15, 0.15);
    place(state, byName['阿蓝'], base - SEG_LEN * 21, -0.35);
    place(state, byName['可可'], base - SEG_LEN * 28, 0.5);
    p.lap = 2; p.item = 'chili';
    state.message = '第 2/3 圈 — 辣椒加速在手！';
    state.messageTimer = 9;
  } else if (shot === 'items') {
    // Full drift charge, boost flames lit, a lantern bomb already away and
    // the kart ahead spinning from the last one.
    const base = len + SEG_LEN * 196;
    state.raceTime = 96.2;
    place(state, byName['桃桃'], base + SEG_LEN * 16, 0.3);
    place(state, byName['小橘'], base + SEG_LEN * 9, -0.45);
    byName['小橘.spinTimer'] = 0.75;
    place(state, p, base, 0.18, 1.05);
    p.drifting = 1; p.driftCharge = 0.92; p.boostTimer = 1.4; p.item = 'plane';
    place(state, byName['紫薯'], base - SEG_LEN * 5, -0.55);
    place(state, byName['薄荷'], base - SEG_LEN * 11, 0.6);
    place(state, byName['绿豆'], base - SEG_LEN * 18, -0.1);
    place(state, byName['阿蓝'], base - SEG_LEN * 25, 0.35);
    place(state, byName['可可'], base - SEG_LEN * 33, -0.5);
    p.lap = 2;
    state.projectiles.push({
      kind: 'bomb', total: base + SEG_LEN * 7.5, x: 0.05,
      speed: SEG_LEN * 90, owner: p, life: 5, target: null,
    });
    state.slicks.push({ total: base - SEG_LEN * 7.5, x: -0.2, owner: p, age: 3 });
    for (let i = 0; i < 26; i++) spawnDriftSparks(state, p);
    state.message = '超级漂移加速！';
    state.messageTimer = 9;
  } else if (shot === 'finish') {
    // Crossing the line first on lap 3, confetti up, field strung out behind.
    const base = len * 3 - SEG_LEN * 7;
    state.raceTime = 148.3;
    place(state, p, base, 0.05, 0.98);
    p.lap = 3; p.item = 'shield'; p.shieldTimer = 5; p.boostTimer = 0.8;
    place(state, byName['紫薯'], base - SEG_LEN * 6, -0.4);
    place(state, byName['桃桃'], base - SEG_LEN * 10.5, 0.45);
    place(state, byName['小橘'], base - SEG_LEN * 16, -0.15);
    place(state, byName['薄荷'], base - SEG_LEN * 22, 0.6);
    place(state, byName['绿豆'], base - SEG_LEN * 29, -0.55);
    place(state, byName['阿蓝'], base - SEG_LEN * 37, 0.2);
    place(state, byName['可可'], base - SEG_LEN * 46, -0.3);
    spawnConfetti(state, p);
    state.message = '冲线 — 第一名！🏆';
    state.messageTimer = 9;
  }
  rankKarts(state);
  return state;
}
