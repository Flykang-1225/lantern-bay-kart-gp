// Lantern Bay Kart GP — entry point. Wires input, audio, physics and the
// renderer into one requestAnimationFrame loop and runs the race phases:
// title screen, countdown on the grid, three laps, results, race again.

import { MAX_SPEED, VIEW_H, VIEW_W } from './config.js';
import { createAudio } from './audio.js';
import { AGAIN_BUTTON, START_BUTTON, drawCountdown, drawHud, drawResults, drawTitle } from './hud.js';
import { createInput, pointInRect } from './input.js';
import { useItem } from './items.js';
import { updateParticles, updateRace } from './physics.js';
import { renderWorld } from './render-road.js';
import { applyShotScene } from './shots.js';
import { createRace, rankKarts } from './state.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot');

const input = createInput(canvas);
const audio = createAudio();
let state = createRace(seed);
let lastTime = performance.now();
let elapsed = 0;

if (shot) {
  applyShotScene(state, shot);
  state.frozenShot = true;
}

function startRace() {
  state = createRace(seed);
  state.phase = 'countdown';
  state.countdown = 3.6;
  audio.unlock();
  audio.count(false);
}

function handlePresses() {
  if (input.takePress('KeyM')) audio.toggleMute();
  if (state.frozenShot) { input.clearPresses(); return; }
  if (state.phase === 'title') {
    if (input.takePress('Enter') || input.takePress('Space') ||
        (input.clicked && pointInRect(input.clicked, START_BUTTON))) {
      input.clearPresses();
      startRace();
    }
  } else if (state.phase === 'finished') {
    if (input.takePress('Enter') || input.takePress('Space') ||
        (input.clicked && pointInRect(input.clicked, AGAIN_BUTTON))) {
      input.clearPresses();
      startRace();
    }
  } else if (state.phase === 'racing') {
    if (input.takePress('KeyE') || input.takePress('ControlLeft') || input.takePress('ControlRight')) {
      audio.unlock();
      useItem(state, state.player, audio);
    }
  }
  input.clicked = null;
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  elapsed += dt;
  input.poll();
  handlePresses();

  const player = state.player;
  const speedRatio = player.speed / MAX_SPEED;
  state.skyOffset += player.speed * dt * 0.004 *
    (state.track.segments[Math.floor(Math.abs(player.total) / 200) % state.track.segments.length]?.curve || 0);
  state.hillOffset += player.speed * dt * 0.01;

  if (state.phase === 'countdown' && !state.frozenShot) {
    const before = Math.ceil(state.countdown);
    state.countdown -= dt;
    const after = Math.ceil(state.countdown);
    if (after !== before && after >= 1) audio.count(false);
    if (state.countdown <= 0.15 && before > 0) audio.count(true);
    if (state.countdown <= 0) {
      state.phase = 'racing';
      state.message = '出发！';
      state.messageTimer = 1.1;
    }
    // Revving on the grid: rivals creep, engines sing.
    for (const kart of state.karts) kart.wobble += dt * 7;
  } else if (state.phase === 'racing' && !state.frozenShot) {
    updateRace(state, input, dt, audio);
  } else if (state.phase === 'finished' && !state.frozenShot) {
    // Coast home behind the results plate.
    const coast = { steer: 0, throttle: false, brake: false, drift: false };
    updateRace(state, coast, dt, audio);
    state.phase = 'finished';
  } else if (state.frozenShot) {
    updateParticles(state, 0);           // keep the frozen scene's particles
    for (const kart of state.karts) kart.wobble += dt * 2;
  }
  rankKarts(state);
  audio.engine(state.phase === 'racing' || state.phase === 'countdown' ? speedRatio : 0,
    player.boostTimer > 0);

  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  renderWorld(ctx, state, elapsed, { steer: input.steer });
  if (state.phase === 'title') drawTitle(ctx, state, elapsed);
  else {
    drawHud(ctx, state, elapsed);
    if (state.phase === 'countdown') drawCountdown(ctx, state);
    if (state.phase === 'finished') drawResults(ctx, state, elapsed);
  }
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
