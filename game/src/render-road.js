// The pseudo-3D road renderer. The track is a ribbon of segments; each frame
// projects the next stretch of them from the camera, paints the sunset sky
// and harbour behind, then draws road, shortcut planks, crates, hazards and
// karts far-to-near so everything overlaps correctly.

import {
  CAMERA_DEPTH, CAMERA_H, DRAW_DIST, PALETTE, PLAYER_Z, ROAD_W, SEG_LEN,
  VIEW_H, VIEW_W, clamp,
} from './config.js';
import { drawItemCrate, drawItemIcon, drawKart, drawRoadside } from './render-sprites.js';

function project(point, cameraX, cameraY, cameraZ) {
  const dz = point.world.z - cameraZ;
  point.camera.x = (point.world.x || 0) - cameraX;
  point.camera.y = point.world.y - cameraY;
  point.camera.z = dz;
  point.screen.scale = CAMERA_DEPTH / Math.max(1, dz);
  point.screen.x = Math.round(VIEW_W / 2 + point.screen.scale * point.camera.x * VIEW_W / 2);
  point.screen.y = Math.round(VIEW_H / 2 - point.screen.scale * point.camera.y * VIEW_H / 2);
  point.screen.w = Math.round(point.screen.scale * ROAD_W * VIEW_W / 2);
}

function polygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
  ctx.closePath(); ctx.fill();
}

export function drawSky(ctx, state, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H * 0.62);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.45, PALETTE.skyMid);
  sky.addColorStop(0.8, PALETTE.skyLow);
  sky.addColorStop(1, PALETTE.horizon);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Cheerful sun with triangular rays, top right
  const sunX = VIEW_W * 0.82 - (state.skyOffset % 900) * 0.2;
  const sunY = VIEW_H * 0.16;
  ctx.save();
  ctx.translate(sunX, sunY);
  ctx.rotate(time * 0.05);
  ctx.fillStyle = 'rgba(255,214,64,0.85)';
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6);
    ctx.beginPath();
    ctx.moveTo(52, -9); ctx.lineTo(96, 0); ctx.lineTo(52, 9);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = '#ffd60a';
  ctx.beginPath(); ctx.arc(sunX, sunY, 52, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff3ae';
  ctx.beginPath(); ctx.arc(sunX - 12, sunY - 12, 34, 0, Math.PI * 2); ctx.fill();

  // Puffy cartoon clouds drifting with parallax
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 263 + 90 - state.skyOffset * (0.25 + i * 0.05)) % (VIEW_W + 320) + VIEW_W + 320) % (VIEW_W + 320) - 160;
    const cy = 52 + (i * 53) % 190;
    const r = 30 + (i * 17) % 26;
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    for (const [dx, dy, rr] of [[0, 0, 1], [-0.9, 0.18, 0.72], [0.9, 0.2, 0.78], [0.25, -0.38, 0.8]]) {
      ctx.beginPath(); ctx.arc(cx + dx * r, cy + dy * r, r * rr, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(168,236,255,0.7)';
    ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.42, r * 1.25, r * 0.34, 0, 0, Math.PI * 2); ctx.fill();
  }

  // Rainbow arc over the harbour, left side
  const rbX = 210 - (state.hillOffset * 0.3 % 80), rbY = VIEW_H * 0.56;
  const rbCols = ['#ff3d71', '#ff8a00', '#ffd60a', '#3dff8e', '#2f9bff', '#9b5cff'];
  ctx.lineWidth = 13;
  rbCols.forEach((c, i) => {
    ctx.strokeStyle = c + 'cc';
    ctx.beginPath(); ctx.arc(rbX, rbY, 215 - i * 14, Math.PI, Math.PI * 2); ctx.stroke();
  });

  // Green cartoon hills, parallaxing at different rates
  drawRidge(ctx, state.hillOffset * 0.35, VIEW_H * 0.47, 58, PALETTE.mountainFar, 3.1);
  drawRidge(ctx, state.hillOffset * 0.8, VIEW_H * 0.52, 84, PALETTE.mountain, 1.7);

  // Ferris wheel on the harbour point, slowly turning, candy cabins
  const fx = 1080 - (state.hillOffset * 0.8 % 120), fy = VIEW_H * 0.34, fr = 118;
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx - 52, fy + fr + 66); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + 52, fy + fr + 66); ctx.stroke();
  ctx.strokeStyle = '#ff5fa2'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(fx, fy, fr, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(fx, fy, fr * 0.62, 0, Math.PI * 2); ctx.stroke();
  const cabinCols = ['#ff3d71', '#ffb020', '#2f9bff', '#3dff8e', '#9b5cff', '#ff8a00'];
  for (let i = 0; i < 12; i++) {
    const a = time * 0.12 + (i / 12) * Math.PI * 2;
    const cx = fx + Math.cos(a) * fr, cy = fy + Math.sin(a) * fr;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(cx, cy); ctx.stroke();
    ctx.fillStyle = cabinCols[i % cabinCols.length];
    ctx.beginPath(); ctx.roundRect(cx - 15, cy - 4, 30, 26, 8); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath(); ctx.roundRect(cx - 10, cy + 1, 20, 9, 4); ctx.fill();
  }
  ctx.fillStyle = '#ffd60a';
  ctx.beginPath(); ctx.arc(fx, fy, 15, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
}

function drawRidge(ctx, offset, baseY, amp, color, freq) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, VIEW_H * 0.62);
  for (let x = 0; x <= VIEW_W; x += 32) {
    const y = baseY - Math.abs(Math.sin((x + offset) * 0.004 * freq)) * amp
      - Math.sin((x + offset) * 0.011 * freq) * amp * 0.28;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW_W, VIEW_H * 0.62);
  ctx.closePath(); ctx.fill();
}

function drawSegment(ctx, seg, time) {
  const p1 = seg.p1.screen, p2 = seg.p2.screen;
  const band = seg.colorBand;
  // Ground: harbour water on the left, stone quay on the right, banded so
  // speed is readable.
  ctx.fillStyle = band ? PALETTE.waterA : PALETTE.waterB;
  ctx.fillRect(0, p2.y, VIEW_W, p1.y - p2.y);
  ctx.fillStyle = band ? PALETTE.quayA : PALETTE.quayB;
  const quayX = p1.x + p1.w * 1.06;
  ctx.beginPath();
  ctx.moveTo(quayX, p1.y); ctx.lineTo(VIEW_W, p1.y);
  ctx.lineTo(VIEW_W, p2.y); ctx.lineTo(p2.x + p2.w * 1.06, p2.y);
  ctx.closePath(); ctx.fill();

  const r1 = p1.w / 7.5, r2 = p2.w / 7.5;
  const rumble = band ? PALETTE.rumbleA : PALETTE.rumbleB;
  polygon(ctx, p1.x - p1.w - r1, p1.y, p1.x - p1.w, p1.y, p2.x - p2.w, p2.y, p2.x - p2.w - r2, p2.y, rumble);
  polygon(ctx, p1.x + p1.w + r1, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w + r2, p2.y, rumble);
  polygon(ctx, p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y,
    band ? PALETTE.roadA : PALETTE.roadB);

  // Plank-dock shortcut along the right edge: wooden boards on posts over
  // the water, narrower than the road but quicker.
  if (seg.shortcut) {
    const d1a = p1.x + p1.w * 1.1, d1b = p1.x + p1.w * 1.86;
    const d2a = p2.x + p2.w * 1.1, d2b = p2.x + p2.w * 1.86;
    polygon(ctx, d1a, p1.y, d1b, p1.y, d2b, p2.y, d2a, p2.y,
      band ? PALETTE.dockWood : PALETTE.dockWoodDark);
    ctx.strokeStyle = 'rgba(74,47,29,0.75)';
    ctx.lineWidth = Math.max(1, p1.w * 0.012);
    ctx.beginPath(); ctx.moveTo(d1a, p1.y); ctx.lineTo(d2a, p2.y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(d1b, p1.y); ctx.lineTo(d2b, p2.y); ctx.stroke();
    if (band) {
      ctx.beginPath(); ctx.moveTo(d1a, p1.y); ctx.lineTo(d1b, p1.y); ctx.stroke();
    }
  }

  // Lane dashes
  if (band) {
    const l1 = p1.w / 46, l2 = p2.w / 46;
    for (const laneX of [-0.34, 0.34]) {
      polygon(ctx,
        p1.x + p1.w * laneX - l1, p1.y, p1.x + p1.w * laneX + l1, p1.y,
        p2.x + p2.w * laneX + l2, p2.y, p2.x + p2.w * laneX - l2, p2.y, PALETTE.lane);
    }
  }

  // Chequered start / finish line
  if (seg.startLine) {
    const cols = 10;
    for (let c = 0; c < cols; c++) {
      const t0 = -1 + (2 * c) / cols, t1 = -1 + (2 * (c + 1)) / cols;
      polygon(ctx,
        p1.x + p1.w * t0, p1.y, p1.x + p1.w * t1, p1.y,
        p2.x + p2.w * t1, p2.y, p2.x + p2.w * t0, p2.y,
        (c + seg.index) % 2 ? '#173a6b' : '#ffffff');
    }
  }
}

function drawStartBanner(ctx, seg) {
  const p = seg.p1.screen;
  if (p.w < 60) return;
  const postH = p.w * 1.05;
  ctx.fillStyle = '#173a6b';
  ctx.fillRect(p.x - p.w * 1.22, p.y - postH, Math.max(4, p.w * 0.07), postH);
  ctx.fillRect(p.x + p.w * 1.15, p.y - postH, Math.max(4, p.w * 0.07), postH);
  const bw = p.w * 2.5, bh = p.w * 0.34;
  ctx.fillStyle = '#ff3d71';
  ctx.fillRect(p.x - bw / 2, p.y - postH - bh * 0.4, bw, bh);
  ctx.fillStyle = '#ffd60a';
  ctx.fillRect(p.x - bw / 2, p.y - postH - bh * 0.4, bw, bh * 0.14);
  ctx.fillRect(p.x - bw / 2, p.y - postH + bh * 0.46, bw, bh * 0.14);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(2, bh * 0.05);
  ctx.strokeRect(p.x - bw / 2, p.y - postH - bh * 0.4, bw, bh);
  ctx.fillStyle = '#fff6e3';
  ctx.font = `900 ${bh * 0.56}px "PingFang SC", "Microsoft YaHei", sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('灯笼港卡丁车', p.x, p.y - postH + bh * 0.12);
  for (let i = 0; i < 9; i++) {
    const lx = p.x - bw / 2 + (bw * (i + 0.5)) / 9;
    ctx.fillStyle = ['#ff3d71', '#ffb020', '#2f9bff', '#3dff8e'][i % 4];
    ctx.beginPath();
    ctx.ellipse(lx, p.y - postH + bh * 0.78, bh * 0.13, bh * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Screen position of anything at (total, x) relative to the camera, or null
// when it is behind or beyond the draw distance.
function placeOnRoad(state, cameraZ, total, x) {
  const len = state.track.length;
  let dz = total - cameraZ;
  dz = ((dz % len) + len) % len;
  if (dz > len / 2) dz -= len;
  if (dz < SEG_LEN * 0.4 || dz > DRAW_DIST * SEG_LEN) return null;
  const segIndex = Math.floor((((total % len) + len) % len) / SEG_LEN);
  const seg = state.track.segments[segIndex];
  if (!seg.p1.screen.scale) return null;
  const scale = CAMERA_DEPTH / dz;
  const roadY = seg.p1.screen.y;
  const roadX = seg.p1.screen.x;
  const roadW = seg.p1.screen.w;
  return {
    x: roadX + roadW * x,
    y: roadY,
    scale,
    w: scale * ROAD_W * VIEW_W / 2,
    clipY: seg.clip || VIEW_H,
  };
}

export function renderWorld(ctx, state, time, opts = {}) {
  const player = state.player;
  const trackLen = state.track.length;
  const position = ((player.total % trackLen) + trackLen) % trackLen;
  const baseSeg = state.track.segments[Math.floor(position / SEG_LEN) % state.track.segments.length];
  const basePct = (position % SEG_LEN) / SEG_LEN;
  const playerSeg = state.track.segments[
    Math.floor((((player.total + PLAYER_Z) % trackLen) + trackLen) % trackLen / SEG_LEN) %
    state.track.segments.length];
  const playerPct = (((player.total + PLAYER_Z) % SEG_LEN) + SEG_LEN) % SEG_LEN / SEG_LEN;
  const playerY = playerSeg.p1.world.y + (playerSeg.p2.world.y - playerSeg.p1.world.y) * playerPct;
  const cameraZ = position - PLAYER_Z;
  const shakeX = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 26 : 0;
  const shakeY = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 18 : 0;

  drawSky(ctx, state, time);
  ctx.save();
  ctx.translate(shakeX, shakeY);

  let maxY = VIEW_H;
  let x = 0, dx = -(baseSeg.curve * basePct);
  const drawn = [];
  for (let n = 0; n < DRAW_DIST; n++) {
    const seg = state.track.segments[(baseSeg.index + n) % state.track.segments.length];
    seg.looped = seg.index < baseSeg.index;
    seg.fog = Math.pow(n / DRAW_DIST, 2.2);
    seg.clip = maxY;
    const loopZ = seg.looped ? trackLen : 0;
    project(seg.p1, player.x * ROAD_W - x, playerY + CAMERA_H, cameraZ - loopZ);
    project(seg.p2, player.x * ROAD_W - x - dx, playerY + CAMERA_H, cameraZ - loopZ);
    x += dx;
    dx += seg.curve;
    if (seg.p1.camera.z <= CAMERA_DEPTH || seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= maxY) {
      seg.hidden = true;
      continue;
    }
    seg.hidden = false;
    drawSegment(ctx, seg, time);
    drawn.push(seg);
    maxY = seg.p1.screen.y;
  }

  // Everything standing on the road, far to near.
  for (let n = drawn.length - 1; n >= 0; n--) {
    const seg = drawn[n];
    const p = seg.p1.screen;
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, VIEW_W, seg.clip); ctx.clip();

    for (const sprite of seg.sprites) {
      if (sprite.kind === 'bunting') {
        drawRoadside(ctx, 'bunting', p.x, p.y, p.w * 0.62, sprite.hue, time);
      } else {
        const sx = p.x + p.w * sprite.offset;
        const sw = p.w * 0.34 * sprite.scale;
        if (sw > 3) drawRoadside(ctx, sprite.kind, sx, p.y, sw, sprite.hue, time);
      }
    }
    if (seg.index === 6) drawStartBanner(ctx, seg);

    for (const lane of seg.crates) {
      const size = p.w * 0.34;
      if (size > 6) drawItemCrate(ctx, p.x + p.w * lane, p.y - size * 0.85, size, time, lane);
    }

    for (const slick of state.slicks) {
      const at = placeOnRoad(state, cameraZ, slick.total, slick.x);
      if (at && Math.floor((((slick.total % trackLen) + trackLen) % trackLen) / SEG_LEN) === seg.index) {
        ctx.fillStyle = 'rgba(38,26,61,0.88)';
        ctx.beginPath();
        ctx.ellipse(at.x, at.y, at.w * 0.3, at.w * 0.075, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(139,92,246,0.5)';
        ctx.beginPath();
        ctx.ellipse(at.x - at.w * 0.08, at.y - at.w * 0.02, at.w * 0.15, at.w * 0.035, 0, 0, Math.PI * 2); ctx.fill();
      }
    }

    for (const proj of state.projectiles) {
      const at = placeOnRoad(state, cameraZ, proj.total, proj.x);
      if (at && Math.floor((((proj.total % trackLen) + trackLen) % trackLen) / SEG_LEN) === seg.index) {
        drawItemIcon(ctx, proj.kind, at.x, at.y - at.w * 0.34, clamp(at.w * 0.22, 8, 76));
      }
    }

    for (const kart of state.karts) {
      if (kart.isPlayer && !opts.showPlayerInWorld) continue;
      const at = placeOnRoad(state, cameraZ, kart.total, kart.x);
      if (!at) continue;
      const segOfKart = Math.floor((((kart.total % trackLen) + trackLen) % trackLen) / SEG_LEN);
      if (segOfKart !== seg.index) continue;
      const kw = clamp(at.w * 0.46, 4, 340);
      drawKart(ctx, kart, at.x, at.y, kw, {
        nameTag: true,
        spin: kart.spinTimer > 0 ? (1.15 - kart.spinTimer) * Math.PI * 2 : 0,
      });
    }

    for (const particle of state.particles) {
      const at = placeOnRoad(state, cameraZ, particle.total, particle.x);
      if (!at) continue;
      const segOfP = Math.floor((((particle.total % trackLen) + trackLen) % trackLen) / SEG_LEN);
      if (segOfP !== seg.index) continue;
      ctx.fillStyle = particle.color;
      const s = clamp(particle.size * at.scale * 60, 1.5, 16);
      ctx.fillRect(at.x - s / 2, at.y - at.w * particle.height * 0.16 - s / 2, s, s * (particle.kind === 'confetti' ? 0.55 : 1));
    }

    if (seg.fog > 0.02) {
      ctx.fillStyle = PALETTE.fog + (seg.fog * 0.72).toFixed(3) + ')';
      ctx.fillRect(0, seg.p2.screen.y, VIEW_W, seg.p1.screen.y - seg.p2.screen.y + 2);
    }
    ctx.restore();
  }

  // The player's own kart, large at the bottom of the frame.
  if (!opts.hidePlayer) {
    const bounce = Math.sin(time * 22) * (player.speed / (SEG_LEN * 62)) * 3.2;
    const offroadShake = Math.abs(player.x) > 1 && player.speed > 0 ? (Math.random() - 0.5) * 5 : 0;
    drawKart(ctx, player, VIEW_W / 2 + offroadShake, VIEW_H - 26 + bounce, 300, {
      lean: opts.steer || 0,
      spin: player.spinTimer > 0 ? (1.15 - player.spinTimer) * Math.PI * 2 : 0,
    });
  }
  ctx.restore();

  // Speed lines streaking past while boosting or drifting hard
  const rush = player.boostTimer > 0 ? 1 : player.drifting !== 0 && player.driftCharge > 0.4 ? 0.55 : 0;
  if (rush > 0 && !opts.hidePlayer) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineCap = 'round';
    for (let i = 0; i < 26; i++) {
      const side = i % 2 ? 1 : -1;
      const t = ((i * 137 + Math.floor(time * 900)) % 720) / 720;
      const y = t * VIEW_H;
      const edge = side < 0 ? 0 : VIEW_W;
      const len = (90 + (i * 53) % 170) * rush;
      const inset = ((i * 71) % 130) * rush;
      ctx.lineWidth = 3 + (i % 3) * 2;
      ctx.globalAlpha = 0.25 + rush * 0.55 * (1 - Math.abs(y - VIEW_H / 2) / (VIEW_H / 2));
      ctx.beginPath();
      ctx.moveTo(edge + side * -inset, y);
      ctx.lineTo(edge + side * -(inset + len), y + (y - VIEW_H / 2) * 0.08);
      ctx.stroke();
    }
    ctx.restore();
  }
}
