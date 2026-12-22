// Driving physics and rival AI. The player model is deliberately kart-like:
// quick steering that sharpens with speed, a drift that charges boost tiers
// while held through a bend, off-road drag, and a plank-dock shortcut that
// rewards nerve. Rivals follow racing lines, dodge slicks, use their items
// and rubber-band gently so the pack stays in sight.

import {
  ACCEL, BOOST_SPEED, BRAKE, CENTRIFUGAL, DECEL, MAX_SPEED, OFFROAD_SPEED,
  SEG_LEN, clamp, overlap,
} from './config.js';
import { findSegment } from './track.js';
import { giveItem, hitKart, updateHazards, useItem } from './items.js';
import { rankKarts, sayMessage } from './state.js';

export function segmentAt(state, total) {
  const len = state.track.length;
  return findSegment(state.track, ((total % len) + len) % len);
}

export function onShortcut(state, kart) {
  const seg = segmentAt(state, kart.total);
  return seg.shortcut && kart.x > 1.02 && kart.x < 1.78;
}
export function onRoad(state, kart) {
  return Math.abs(kart.x) <= 1 || onShortcut(state, kart);
}

function approachSpeed(speed, target, accel, dt) {
  if (speed < target) return Math.min(target, speed + accel * dt);
  return Math.max(target, speed - accel * dt);
}

export function updatePlayer(state, input, dt, audio) {
  const p = state.player;
  const seg = segmentAt(state, p.total);
  const speedRatio = p.speed / MAX_SPEED;
  const startPosition = p.total;

  if (p.spinTimer > 0) {
    p.spinTimer -= dt;
    p.speed = approachSpeed(p.speed, MAX_SPEED * 0.18, MAX_SPEED * 1.4, dt);
  } else {
    const steerPower = dt * 1.75 * Math.min(1, speedRatio * 1.6 + 0.25);
    const wantsDrift = input.drift && input.steer !== 0 && p.speed > MAX_SPEED * 0.42;
    if (wantsDrift) {
      if (p.drifting === 0) p.drifting = input.steer;
      p.x += input.steer * steerPower * 0.72;
      const before = p.driftCharge;
      p.driftCharge = clamp(p.driftCharge + dt * (0.34 + Math.abs(seg.curve) * 0.05), 0, 1);
      if (audio && ((before < 0.45 && p.driftCharge >= 0.45) || (before < 0.85 && p.driftCharge >= 0.85)))
        audio.driftTier(p.driftCharge >= 0.85 ? 2 : 1);
      spawnDriftSparks(state, p);
    } else {
      if (p.drifting !== 0) releaseDrift(state, p, audio);
      p.x += input.steer * steerPower;
    }
    // Bends push the kart wide; holding a line against them is the game.
    p.x -= dt * speedRatio * seg.curve * CENTRIFUGAL * 0.36;

    const boosting = p.boostTimer > 0;
    let top = boosting ? BOOST_SPEED : MAX_SPEED;
    if (onShortcut(state, p)) top *= 1.13;             // dock planks are quick
    if (!onRoad(state, p)) top = Math.min(top, OFFROAD_SPEED);
    if (input.throttle) p.speed = approachSpeed(p.speed, top, boosting ? ACCEL * 1.9 : ACCEL, dt);
    else if (input.brake) p.speed = approachSpeed(p.speed, 0, -BRAKE, dt);
    else p.speed = approachSpeed(p.speed, 0, -DECEL, dt);
    if (p.speed > top) p.speed = approachSpeed(p.speed, top, MAX_SPEED * 0.85, dt);
  }

  p.x = clamp(p.x, -2.35, 2.35);
  p.total += p.speed * dt;
  collectCrates(state, p, seg, audio);
  checkLap(state, p, startPosition, audio);
}

function releaseDrift(state, kart, audio) {
  const charge = kart.driftCharge;
  kart.drifting = 0;
  kart.driftCharge = 0;
  if (charge >= 0.85) {
    kart.boostTimer = Math.max(kart.boostTimer, 1.7);
    if (kart.isPlayer) { sayMessage(state, '超级漂移加速！'); if (audio) audio.boost(); }
  } else if (charge >= 0.45) {
    kart.boostTimer = Math.max(kart.boostTimer, 0.95);
    if (kart.isPlayer) { sayMessage(state, '漂移加速！'); if (audio) audio.boost(); }
  }
}

export function spawnDriftSparks(state, kart) {
  const color = kart.driftCharge >= 0.85 ? '#ff9f43' : kart.driftCharge >= 0.45 ? '#54c8ff' : '#e8e4da';
  for (let i = 0; i < 3; i++) {
    state.particles.push({
      kind: 'spark', total: kart.total + SEG_LEN * 0.15,
      x: kart.x + (state.rng() - 0.5) * 0.55, height: 0.06,
      vx: -kart.drifting * (0.6 + state.rng()), vy: 0.6 + state.rng() * 1.1,
      life: 0.32 + state.rng() * 0.25, color, size: 3 + state.rng() * 4,
    });
  }
}

function collectCrates(state, kart, seg, audio) {
  if (!seg.crates.length || kart.lastCrateSeg === seg.index) return;
  for (const lane of seg.crates) {
    if (Math.abs(kart.x - lane) < 0.4) {
      kart.lastCrateSeg = seg.index;
      giveItem(state, kart, audio);
      return;
    }
  }
}

function checkLap(state, kart, before, audio) {
  const len = state.track.length;
  const lapBefore = Math.floor(Math.max(0, before) / len);
  const lapAfter = Math.floor(Math.max(0, kart.total) / len);
  if (lapAfter <= lapBefore) return;
  kart.lap = lapAfter + 1;
  if (lapAfter >= state.totalLaps && !kart.finished) {
    kart.finished = true;
    kart.finishTime = state.raceTime;
    if (kart.isPlayer) {
      state.phase = 'finished';
      sayMessage(state, '完赛啦！', 4);
      spawnConfetti(state, kart);
      if (audio) audio.fanfare();
    }
  } else if (kart.isPlayer) {
    sayMessage(state, kart.lap === state.totalLaps ? '最后一圈！' : '第 ' + kart.lap + ' / ' + state.totalLaps + ' 圈');
    if (audio) audio.count(true);
  }
}

export function spawnConfetti(state, kart) {
  const colors = ['#ffcf3f', '#e5484d', '#54c8ff', '#6ee7b7', '#ff8fab'];
  for (let i = 0; i < 90; i++) {
    state.particles.push({
      kind: 'confetti', total: kart.total + (state.rng() - 0.5) * SEG_LEN * 6,
      x: kart.x + (state.rng() - 0.5) * 2.2, height: 1.6 + state.rng() * 1.6,
      vx: (state.rng() - 0.5) * 1.2, vy: -0.5 - state.rng() * 0.8,
      life: 1.6 + state.rng() * 1.4, color: colors[i % colors.length], size: 4 + state.rng() * 5,
    });
  }
}

export function updateRival(state, kart, dt, audio) {
  const seg = segmentAt(state, kart.total);
  const before = kart.total;
  kart.aiThink -= dt;
  if (kart.aiThink <= 0) {
    kart.aiThink = 0.5 + state.rng() * 0.9;
    // Racing line: lean into the bend, sometimes take the dock shortcut,
    // and step around oil when it is close ahead.
    kart.aiLane = clamp(-seg.curve * 0.14, -0.72, 0.72) + (state.rng() - 0.5) * 0.35;
    if (seg.shortcut && state.rng() < 0.4) kart.aiLane = 1.38;
    for (const slick of state.slicks) {
      const gap = slick.total - kart.total;
      if (gap > 0 && gap < SEG_LEN * 7 && Math.abs(slick.x - kart.aiLane) < 0.45)
        kart.aiLane = slick.x > 0 ? -0.6 : 0.6;
    }
    if (kart.item && state.rng() < 0.55) useItem(state, kart, audio);
  }

  if (kart.spinTimer > 0) {
    kart.spinTimer -= dt;
    kart.speed = approachSpeed(kart.speed, MAX_SPEED * 0.16, MAX_SPEED * 1.4, dt);
  } else {
    const gapToPlayer = kart.total - state.player.total;
    const rubberBand = clamp(1 - gapToPlayer / (SEG_LEN * 260), 0.93, 1.07);
    const bendCap = MAX_SPEED * kart.racer.skill * kart.racer.nerve *
      clamp(1.12 - Math.abs(seg.curve) * 0.055, 0.72, 1.05);
    let top = Math.min(MAX_SPEED * kart.racer.skill * rubberBand, bendCap);
    if (kart.boostTimer > 0) top = BOOST_SPEED * 0.96;
    if (!onRoad(state, kart)) top = Math.min(top, OFFROAD_SPEED);
    kart.speed = approachSpeed(kart.speed, top, ACCEL * 0.92, dt);
    kart.x += clamp(kart.aiLane - kart.x, -dt * 1.5, dt * 1.5);
  }
  kart.x = clamp(kart.x, -2.2, 2.2);
  kart.total += kart.speed * dt;
  collectCrates(state, kart, seg, audio);
  checkLap(state, kart, before, audio);
}

// Kart-to-kart contact: a nudge that costs the faster kart its momentum and
// shoves both apart, so barging through the pack is never free.
export function resolveKartContact(state) {
  const karts = state.karts;
  for (let i = 0; i < karts.length; i++) {
    for (let j = i + 1; j < karts.length; j++) {
      const a = karts[i], b = karts[j];
      if (Math.abs(a.total - b.total) > SEG_LEN * 0.85) continue;
      if (!overlap(a.x, 0.52, b.x, 0.52, 0.9)) continue;
      const push = a.x <= b.x ? -1 : 1;
      a.x += push * 0.06; b.x -= push * 0.06;
      if (a.contactTimer > 0 || b.contactTimer > 0) continue;
      a.contactTimer = 0.4; b.contactTimer = 0.4;
      const faster = a.speed > b.speed ? a : b;
      faster.speed *= 0.93;
      if (faster.isPlayer) state.shake = Math.max(state.shake, 0.18);
    }
  }
}

export function updateRace(state, input, dt, audio) {
  state.raceTime += dt;
  for (const kart of state.karts) {
    kart.boostTimer = Math.max(0, kart.boostTimer - dt);
    kart.shieldTimer = Math.max(0, kart.shieldTimer - dt);
    kart.contactTimer = Math.max(0, (kart.contactTimer || 0) - dt);
    kart.wobble += dt * (4 + kart.speed / MAX_SPEED * 9);
  }
  updatePlayer(state, input, dt, audio);
  for (const kart of state.karts) if (!kart.isPlayer) updateRival(state, kart, dt, audio);
  resolveKartContact(state);
  updateHazards(state, dt, audio);
  updateParticles(state, dt);
  rankKarts(state);
  state.messageTimer = Math.max(0, state.messageTimer - dt);
  state.shake = Math.max(0, state.shake - dt);
}

export function updateParticles(state, dt) {
  for (const p of state.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.height += p.vy * dt;
    p.vy -= (p.kind === 'confetti' ? 0.55 : 3.2) * dt;
    if (p.height < 0.02) { p.height = 0.02; p.vy = Math.abs(p.vy) * 0.35; }
  }
  state.particles = state.particles.filter((p) => p.life > 0);
}
