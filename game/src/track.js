// The Lantern Bay circuit: a loop of road segments around the harbour.
// Each segment knows its bend, its height, the roadside dressing that stands
// on it, where the item crates float, and whether the plank dock shortcut
// runs alongside it. The layout is a hand-tuned sequence of straights,
// sweepers and hairpins so the racing line is worth learning.

import { SEG_LEN, makeRng } from './config.js';

const LENGTH = { short: 26, medium: 46, long: 72 };
const CURVE = { easy: 1.6, medium: 3.2, hard: 5.2 };
const HILL = { low: 14, medium: 34, high: 58 };

function lastY(segments) {
  return segments.length === 0 ? 0 : segments[segments.length - 1].p2.world.y;
}

function addSegment(segments, curve, y) {
  const n = segments.length;
  segments.push({
    index: n,
    curve,
    p1: { world: { y: lastY(segments), z: n * SEG_LEN }, camera: {}, screen: {} },
    p2: { world: { y, z: (n + 1) * SEG_LEN }, camera: {}, screen: {} },
    sprites: [],        // roadside dressing: { kind, offset, scale, hue }
    crates: [],         // item crate lanes on this segment: [-0.62, 0, 0.62]
    shortcut: false,    // plank dock runs along the right edge here
    fog: 0, clip: 0, looped: false,
    colorBand: Math.floor(n / 3) % 2,
  });
}

function easeIn(a, b, t) { return a + (b - a) * t * t; }
function easeInOut(a, b, t) { return a + (b - a) * (-Math.cos(t * Math.PI) / 2 + 0.5); }

function addRoad(segments, enter, hold, leave, curve, height) {
  const startY = lastY(segments);
  const endY = startY + height * SEG_LEN;
  const total = enter + hold + leave;
  for (let n = 0; n < enter; n++)
    addSegment(segments, easeIn(0, curve, n / enter), easeInOut(startY, endY, n / total));
  for (let n = 0; n < hold; n++)
    addSegment(segments, curve, easeInOut(startY, endY, (enter + n) / total));
  for (let n = 0; n < leave; n++)
    addSegment(segments, easeInOut(curve, 0, n / leave), easeInOut(startY, endY, (enter + hold + n) / total));
}
function addStraight(segments, num = LENGTH.medium) { addRoad(segments, num, num, num, 0, 0); }
function addHill(segments, num, height) { addRoad(segments, num, num, num, 0, height); }
function addCurve(segments, num, curve, height) { addRoad(segments, num, num, num, curve, height); }
function addSCurves(segments) {
  addRoad(segments, LENGTH.medium, LENGTH.medium, LENGTH.medium, -CURVE.easy, HILL.low);
  addRoad(segments, LENGTH.medium, LENGTH.medium, LENGTH.medium, CURVE.medium, HILL.medium);
  addRoad(segments, LENGTH.medium, LENGTH.medium, LENGTH.medium, CURVE.easy, -HILL.low);
  addRoad(segments, LENGTH.medium, LENGTH.medium, LENGTH.medium, -CURVE.medium, HILL.medium);
  addRoad(segments, LENGTH.medium, LENGTH.medium, LENGTH.medium, -CURVE.easy, -HILL.medium);
}

// Dress the roadside: lantern poles hug both edges the whole way round (it is
// Lantern Bay), with harbour houses, boats, crates and bunting behind them.
function dressRoadside(segments, rng) {
  const kinds = ['house', 'house', 'balloon', 'sign', 'boat', 'tree', 'stall', 'balloon'];
  for (let n = 0; n < segments.length; n++) {
    const seg = segments[n];
    if (n % 6 === 0) {
      seg.sprites.push({ kind: 'lantern', offset: -1.28, scale: 1, hue: rng() });
      seg.sprites.push({ kind: 'lantern', offset: 1.28, scale: 1, hue: rng() });
    }
    if (n % 9 === 4) seg.sprites.push({ kind: kinds[Math.floor(rng() * kinds.length)], offset: -2.1 - rng() * 0.9, scale: 0.9 + rng() * 0.7, hue: rng() });
    if (n % 9 === 0 && !seg.shortcut) seg.sprites.push({ kind: kinds[Math.floor(rng() * kinds.length)], offset: 2.1 + rng() * 0.9, scale: 0.9 + rng() * 0.7, hue: rng() });
    if (n % 24 === 12) seg.sprites.push({ kind: 'bunting', offset: 0, scale: 1, hue: rng() });
  }
}

// Item crates float in rows of three across the road, spaced so a racer who
// misses one row meets the next within a few seconds.
function placeItemCrates(segments) {
  for (let n = 40; n < segments.length; n += 46) {
    segments[n].crates = [-0.62, 0, 0.62];
  }
}

export function buildTrack(seed = 7) {
  const segments = [];
  addStraight(segments, LENGTH.short);                       // start / finish straight
  addCurve(segments, LENGTH.medium, CURVE.easy, HILL.low);   // lantern gate sweeper
  addHill(segments, LENGTH.short, HILL.medium);              // rise over the fish market
  addCurve(segments, LENGTH.long, CURVE.medium, -HILL.low);  // long harbour bend
  addSCurves(segments);                                      // old-town esses
  addCurve(segments, LENGTH.medium, -CURVE.hard, HILL.low);  // lighthouse hairpin (left)
  addStraight(segments, LENGTH.short);
  const shortcutStart = segments.length;
  addCurve(segments, LENGTH.long, CURVE.hard, -HILL.medium); // dock bend — shortcut inside
  const shortcutEnd = segments.length;
  addHill(segments, LENGTH.medium, HILL.high);               // climb to the bell tower
  addCurve(segments, LENGTH.medium, -CURVE.medium, -HILL.medium);
  addCurve(segments, LENGTH.long, -CURVE.easy, 0);           // sunset run home
  addStraight(segments, LENGTH.short);

  // Close the loop smoothly: ease the last heights back to the start height.
  const flat = segments.slice(-LENGTH.short * 2);
  flat.forEach((seg, i) => {
    const t = i / flat.length;
    seg.p2.world.y = seg.p2.world.y * (1 - t);
    if (i + 1 < flat.length) flat[i + 1].p1.world.y = seg.p2.world.y;
  });
  segments[segments.length - 1].p2.world.y = 0;

  for (let n = shortcutStart + 8; n < shortcutEnd - 6; n++) segments[n].shortcut = true;

  const rng = makeRng(seed);
  dressRoadside(segments, rng);
  placeItemCrates(segments);
  segments[0].startLine = true;
  segments[1].startLine = true;
  segments[2].startLine = true;

  return {
    segments,
    length: segments.length * SEG_LEN,
    shortcutStart: shortcutStart * SEG_LEN,
    shortcutEnd: shortcutEnd * SEG_LEN,
  };
}

export function findSegment(track, z) {
  const n = track.segments.length;
  const idx = Math.floor(z / SEG_LEN) % n;
  return track.segments[(idx + n) % n];
}
