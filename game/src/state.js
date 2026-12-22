// Race state: one object every module reads and the physics module advances.
// Karts carry a total distance (laps folded in) so ranking is a single sort,
// plus the little flags that make items, drifts and spin-outs readable.

import { RACERS, TOTAL_LAPS, makeRng } from './config.js';
import { buildTrack } from './track.js';

export function makeKart(racer, gridSlot) {
  return {
    racer,
    isPlayer: gridSlot === 7,               // player starts at the back, 8th
    gridSlot,
    total: 0,                               // world units covered, laps included
    x: gridSlot % 2 === 0 ? -0.42 : 0.42,   // lateral offset, -1..1 is tarmac
    speed: 0,
    lap: 1,
    finished: false,
    finishTime: 0,
    item: null,                             // held item key, or null
    boostTimer: 0,                          // seconds of boost remaining
    spinTimer: 0,                           // >0 while spinning from a hit
    shieldTimer: 0,
    driftCharge: 0,                         // 0..1, tiers at 0.45 and 0.85
    drifting: 0,                            // -1 left, 0 none, 1 right
    wobble: Math.random() * Math.PI * 2,    // idle bob phase for the sprite
    aiLane: 0,                              // rival's current target lane
    aiThink: 0,                             // seconds until the rival re-plans
    lastCrateSeg: -1,
    contactTimer: 0,                       // so one crate row pays out once
  };
}

export function createRace(seed = 7) {
  const track = buildTrack(seed);
  const karts = RACERS.map((racer, i) => makeKart(racer, 7 - i));
  // Grid order: rivals fill slots 0..6 ahead, the player takes slot 7.
  karts.sort((a, b) => a.gridSlot - b.gridSlot);
  for (const kart of karts) {
    const row = Math.floor(kart.gridSlot / 2);
    kart.total = -row * 1450 - (kart.gridSlot % 2) * 420;  // staggered behind the line
    kart.aiLane = kart.x;
  }
  return {
    track,
    karts,
    player: karts.find((k) => k.isPlayer),
    phase: 'title',            // title | countdown | racing | finished
    countdown: 0,
    raceTime: 0,
    position: 8,
    cameraZ: 0,
    skyOffset: 0, hillOffset: 0,
    projectiles: [],           // lantern bombs and paper planes in flight
    slicks: [],                // dropped oil: { total, x, owner }
    particles: [],             // sparks, confetti, splash rings
    message: '', messageTimer: 0,
    rng: makeRng(seed * 31 + 5),
    totalLaps: TOTAL_LAPS,
    shake: 0,
  };
}

export function rankKarts(state) {
  const order = [...state.karts].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.total - a.total;
  });
  state.position = order.indexOf(state.player) + 1;
  return order;
}

export function sayMessage(state, text, seconds = 2.2) {
  state.message = text;
  state.messageTimer = seconds;
}
