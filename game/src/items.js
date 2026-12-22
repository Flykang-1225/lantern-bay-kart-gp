// Items: what the lantern crates hand out and what happens when one is used.
// The draw is tilted by race position — leaders mostly pull oil and shields
// to defend with, while the back of the field pulls boosts and planes, so a
// race is never settled until the last lap.

import { ITEMS, MAX_SPEED, SEG_LEN } from './config.js';
import { sayMessage } from './state.js';

export function rollItem(state, kart) {
  const order = [...state.karts].sort((a, b) => b.total - a.total);
  const place = order.indexOf(kart);            // 0 = leading
  const weights = { ...Object.fromEntries(Object.entries(ITEMS).map(([k, v]) => [k, v.weight])) };
  weights.chili += place * 7;                   // comeback fuel at the back
  weights.plane += place * 5;
  weights.bomb += place * 2;
  weights.oil += Math.max(0, 14 - place * 3);   // defence for the front
  weights.shield += Math.max(0, 10 - place * 2);
  let total = Object.values(weights).reduce((a, b) => a + b, 0);
  let roll = state.rng() * total;
  for (const [key, w] of Object.entries(weights)) {
    roll -= w;
    if (roll <= 0) return key;
  }
  return 'chili';
}

export function giveItem(state, kart, audio) {
  if (kart.item || kart.finished) return;
  kart.item = rollItem(state, kart);
  if (kart.isPlayer) {
    sayMessage(state, ITEMS[kart.item].label + '！按 E 使用');
    if (audio) audio.pickup();
  }
}

// A hit spins a kart exactly once: speed bleeds off, steering locks for a
// beat, then control returns. A bubble shield eats the hit instead.
export function hitKart(state, kart, audio, cause) {
  if (kart.finished || kart.spinTimer > 0) return false;
  if (kart.shieldTimer > 0) {
    kart.shieldTimer = 0;
    burst(state, kart, '#6ee7b7', 14);
    if (kart.isPlayer) { sayMessage(state, '护盾挡下啦！'); if (audio) audio.shieldPop(); }
    return false;
  }
  kart.spinTimer = 1.15;
  kart.boostTimer = 0;
  kart.driftCharge = 0;
  burst(state, kart, '#ffd166', 16);
  if (kart.isPlayer) {
    sayMessage(state, cause === 'oil' ? '踩到油渍，打滑啦！' : '被击中啦！');
    state.shake = 0.45;
    if (audio) audio.hit();
  }
  return true;
}

export function burst(state, kart, color, count) {
  for (let i = 0; i < count; i++) {
    state.particles.push({
      kind: 'spark', total: kart.total, x: kart.x, height: 0.4 + state.rng() * 0.5,
      vx: (state.rng() - 0.5) * 2.4, vy: 1 + state.rng() * 2, life: 0.5 + state.rng() * 0.4,
      color, size: 3 + state.rng() * 5,
    });
  }
}

export function useItem(state, kart, audio) {
  const item = kart.item;
  if (!item || kart.spinTimer > 0 || kart.finished) return;
  kart.item = null;
  if (item === 'chili') {
    kart.boostTimer = Math.max(kart.boostTimer, 2.6);
    if (kart.isPlayer) { sayMessage(state, '辣椒加速！'); if (audio) audio.boost(); }
  } else if (item === 'shield') {
    kart.shieldTimer = 9;
    if (kart.isPlayer) sayMessage(state, '泡泡护盾开启！');
  } else if (item === 'oil') {
    state.slicks.push({ total: kart.total - SEG_LEN * 2, x: kart.x, owner: kart, age: 0 });
    if (kart.isPlayer) sayMessage(state, '油渍已放下');
  } else if (item === 'bomb' || item === 'plane') {
    state.projectiles.push({
      kind: item, total: kart.total + SEG_LEN * 2, x: kart.x,
      speed: kart.speed + MAX_SPEED * 0.55, owner: kart, life: 6,
      target: item === 'plane' ? rivalAhead(state, kart) : null,
    });
    if (kart.isPlayer) sayMessage(state, item === 'bomb' ? '灯笼炸弹发射！' : '纸飞机出发！');
  }
}

export function rivalAhead(state, kart) {
  let best = null, bestGap = Infinity;
  for (const other of state.karts) {
    if (other === kart || other.finished) continue;
    const gap = other.total - kart.total;
    if (gap > 0 && gap < bestGap) { bestGap = gap; best = other; }
  }
  return best;
}

// Projectiles and slicks advance with the world and check their collisions.
export function updateHazards(state, dt, audio) {
  for (const p of state.projectiles) {
    p.life -= dt;
    if (p.kind === 'plane' && p.target && !p.target.finished) {
      p.x += Math.sign(p.target.x - p.x) * Math.min(Math.abs(p.target.x - p.x), dt * 1.6);
      p.speed = Math.max(p.speed, p.target.speed + MAX_SPEED * 0.34);
    }
    p.total += p.speed * dt;
    for (const kart of state.karts) {
      if (kart === p.owner || kart.finished) continue;
      if (Math.abs(kart.total - p.total) < SEG_LEN * 1.1 && Math.abs(kart.x - p.x) < 0.42) {
        hitKart(state, kart, audio, p.kind);
        p.life = 0;
        break;
      }
    }
  }
  state.projectiles = state.projectiles.filter((p) => p.life > 0);

  for (const slick of state.slicks) {
    slick.age += dt;
    for (const kart of state.karts) {
      if (kart === slick.owner && slick.age < 1.2) continue;
      if (Math.abs(kart.total - slick.total) < SEG_LEN * 0.9 && Math.abs(kart.x - slick.x) < 0.34) {
        if (hitKart(state, kart, audio, 'oil')) slick.age = 999;
      }
    }
  }
  state.slicks = state.slicks.filter((s) => s.age < 40);
}
