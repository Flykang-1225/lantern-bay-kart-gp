// Sprite painting: karts, lantern poles, harbour houses, boats, item crates
// and projectiles — all drawn with canvas shapes, no image files. A kart is
// drawn from behind (the camera's view): fat rear tyres, a coloured body,
// spoiler, exhausts and the driver's helmet, distinct per racer.

import { ITEMS } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Draw one kart centred at (cx, groundY) with body width w. `opts` carries
// steering lean, drift angle, spin rotation, boost flames and shield bubble.
export function drawKart(ctx, kart, cx, groundY, w, opts = {}) {
  const h = w * 0.72;
  const bob = Math.sin(kart.wobble) * h * 0.012;
  ctx.save();
  ctx.translate(cx, groundY + bob);
  if (opts.spin) ctx.rotate(opts.spin);
  ctx.rotate((opts.lean || 0) * 0.06 + (kart.drifting || 0) * 0.16);

  // Shadow
  ctx.fillStyle = 'rgba(20,8,32,0.38)';
  ctx.beginPath(); ctx.ellipse(0, h * 0.03, w * 0.56, h * 0.13, 0, 0, Math.PI * 2); ctx.fill();

  // Boost flames behind the exhausts
  if (kart.boostTimer > 0) {
    for (const side of [-1, 1]) {
      const fx = side * w * 0.21, fy = -h * 0.16;
      const flame = h * (0.85 + Math.sin(kart.wobble * 6 + side) * 0.2);
      const grad = ctx.createLinearGradient(fx, fy, fx, fy + flame);
      grad.addColorStop(0, '#ffffff'); grad.addColorStop(0.3, '#7de8ff');
      grad.addColorStop(0.65, '#2f9bff'); grad.addColorStop(1, 'rgba(47,155,255,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(fx - w * 0.11, fy); ctx.lineTo(fx + w * 0.11, fy); ctx.lineTo(fx, fy + flame);
      ctx.closePath(); ctx.fill();
    }
  }

  // Rear tyres: oversized, glossy, white-wall ring and candy hub cap
  for (const side of [-1, 1]) {
    const tx = side * w * 0.45;
    ctx.fillStyle = '#1d2438';
    roundRect(ctx, tx - w * 0.16, -h * 0.52, w * 0.32, h * 0.52, w * 0.1); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    roundRect(ctx, tx - w * 0.16, -h * 0.52, w * 0.32, h * 0.12, w * 0.06); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(tx, -h * 0.22, w * 0.095, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = kart.racer.trim;
    ctx.beginPath(); ctx.arc(tx, -h * 0.22, w * 0.062, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(tx - w * 0.02, -h * 0.26, w * 0.02, 0, Math.PI * 2); ctx.fill();
  }

  // Body shell: candy gloss, cel outline, white highlight streaks
  ctx.fillStyle = kart.racer.body;
  roundRect(ctx, -w * 0.42, -h * 0.54, w * 0.84, h * 0.44, w * 0.16); ctx.fill();
  ctx.strokeStyle = 'rgba(23,58,107,0.55)';
  ctx.lineWidth = Math.max(1.5, w * 0.014); ctx.stroke();
  ctx.fillStyle = kart.racer.trim;
  roundRect(ctx, -w * 0.42, -h * 0.3, w * 0.84, h * 0.13, w * 0.06); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  roundRect(ctx, -w * 0.36, -h * 0.52, w * 0.5, h * 0.07, w * 0.035); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  roundRect(ctx, -w * 0.36, -h * 0.42, w * 0.3, h * 0.05, w * 0.025); ctx.fill();

  // Side pods
  for (const side of [-1, 1]) {
    ctx.fillStyle = kart.racer.trim;
    roundRect(ctx, side * w * 0.46 - w * 0.09, -h * 0.42, w * 0.18, h * 0.3, w * 0.06); ctx.fill();
  }

  // Spoiler on two struts
  ctx.fillStyle = '#2b2138';
  ctx.fillRect(-w * 0.3, -h * 0.78, w * 0.06, h * 0.3);
  ctx.fillRect(w * 0.24, -h * 0.78, w * 0.06, h * 0.3);
  ctx.fillStyle = kart.racer.trim;
  roundRect(ctx, -w * 0.54, -h * 0.96, w * 1.08, h * 0.17, w * 0.06); ctx.fill();
  ctx.strokeStyle = 'rgba(23,58,107,0.5)';
  ctx.lineWidth = Math.max(1.5, w * 0.013); ctx.stroke();
  ctx.fillStyle = kart.racer.body;
  roundRect(ctx, -w * 0.54, -h * 0.96, w * 1.08, h * 0.07, w * 0.035); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  roundRect(ctx, -w * 0.48, -h * 0.945, w * 0.55, h * 0.035, w * 0.02); ctx.fill();
  for (const side of [-1, 1]) {           // spoiler endplates
    ctx.fillStyle = kart.racer.trim;
    roundRect(ctx, side * w * 0.54 - w * 0.035, -h * 1.04, w * 0.07, h * 0.3, w * 0.03); ctx.fill();
  }

  // Seat, driver torso, arms to the wheel
  ctx.fillStyle = '#2b2138';
  roundRect(ctx, -w * 0.2, -h * 0.86, w * 0.4, h * 0.42, w * 0.1); ctx.fill();
  ctx.fillStyle = kart.racer.body;
  roundRect(ctx, -w * 0.17, -h * 0.82, w * 0.34, h * 0.36, w * 0.09); ctx.fill();
  ctx.strokeStyle = kart.racer.body;
  ctx.lineWidth = w * 0.09; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-w * 0.15, -h * 0.72); ctx.lineTo(-w * 0.3, -h * 0.58); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(w * 0.15, -h * 0.72); ctx.lineTo(w * 0.3, -h * 0.58); ctx.stroke();

  // Chibi helmet: oversized, glossy, little side fins, shiny visor
  for (const side of [-1, 1]) {
    ctx.fillStyle = kart.racer.trim;
    ctx.beginPath();
    ctx.moveTo(side * w * 0.16, -h * 1.24);
    ctx.lineTo(side * w * 0.3, -h * 1.42);
    ctx.lineTo(side * w * 0.28, -h * 1.14);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = kart.racer.helmet;
  ctx.beginPath(); ctx.arc(0, -h * 1.02, w * 0.26, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(23,58,107,0.45)';
  ctx.lineWidth = Math.max(1.5, w * 0.013); ctx.stroke();
  ctx.fillStyle = kart.racer.body;
  ctx.beginPath(); ctx.arc(0, -h * 1.02, w * 0.26, Math.PI * 1.06, Math.PI * 1.94); ctx.fill();
  ctx.fillStyle = '#173a6b';
  roundRect(ctx, -w * 0.23, -h * 1.07, w * 0.46, h * 0.15, w * 0.06); ctx.fill();
  ctx.fillStyle = 'rgba(125,232,255,0.9)';
  roundRect(ctx, -w * 0.19, -h * 1.05, w * 0.38, h * 0.07, w * 0.035); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath(); ctx.ellipse(-w * 0.12, -h * 1.22, w * 0.07, h * 0.045, -0.5, 0, Math.PI * 2); ctx.fill();

  // Exhaust pipes
  ctx.fillStyle = '#8d84a3';
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.arc(side * w * 0.21, -h * 0.16, w * 0.05, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#241d33';
    ctx.beginPath(); ctx.arc(side * w * 0.21, -h * 0.16, w * 0.03, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8d84a3';
  }

  // Bubble shield
  if (kart.shieldTimer > 0) {
    ctx.strokeStyle = 'rgba(110,231,183,0.9)';
    ctx.fillStyle = 'rgba(110,231,183,0.14)';
    ctx.lineWidth = Math.max(2, w * 0.02);
    ctx.beginPath(); ctx.arc(0, -h * 0.52, w * 0.66, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath(); ctx.arc(0, -h * 0.52, w * 0.6, Math.PI * 1.15, Math.PI * 1.55); ctx.stroke();
  }
  ctx.restore();

  // Name plate above rival karts so the field reads at a glance
  if (opts.nameTag && w > 46) {
    ctx.save();
    ctx.font = `900 ${Math.min(28, Math.max(15, w * 0.19))}px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    const label = kart.racer.name;
    const tw = ctx.measureText(label).width + 16;
    const ty = groundY - h * 1.56;
    ctx.fillStyle = 'rgba(22,78,196,0.85)';
    roundRect(ctx, cx - tw / 2, ty - 18, tw, 36, 10); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, cx, ty + 6);
    ctx.restore();
  }
}

// A floating item crate: a glowing paper lantern with a question mark,
// bobbing and spinning slowly so it reads as "pick me up" from far away.
export function drawItemCrate(ctx, cx, cy, size, time, hue = 0) {
  const bob = Math.sin(time * 2.6 + cx * 0.01) * size * 0.07;
  ctx.save();
  ctx.translate(cx, cy + bob);
  const glow = ctx.createRadialGradient(0, 0, size * 0.1, 0, 0, size * 0.95);
  glow.addColorStop(0, 'rgba(255,209,102,0.55)');
  glow.addColorStop(1, 'rgba(255,209,102,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, size * 0.95, 0, Math.PI * 2); ctx.fill();
  ctx.rotate(Math.sin(time * 1.8 + hue * 6) * 0.14);
  ctx.fillStyle = '#ffb020';
  roundRect(ctx, -size * 0.42, -size * 0.42, size * 0.84, size * 0.84, size * 0.18); ctx.fill();
  ctx.fillStyle = '#e5484d';
  roundRect(ctx, -size * 0.42, -size * 0.42, size * 0.84, size * 0.2, size * 0.1); ctx.fill();
  roundRect(ctx, -size * 0.42, size * 0.22, size * 0.84, size * 0.2, size * 0.1); ctx.fill();
  ctx.strokeStyle = 'rgba(120,53,15,0.55)';
  ctx.lineWidth = Math.max(1.5, size * 0.035);
  for (const fx of [-0.24, 0, 0.24]) {
    ctx.beginPath(); ctx.moveTo(size * fx, -size * 0.4); ctx.lineTo(size * fx, size * 0.4); ctx.stroke();
  }
  ctx.fillStyle = '#fff6e3';
  ctx.font = `900 ${size * 0.62}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('?', 0, size * 0.03);
  ctx.restore();
}

// Small item glyph for the HUD slot and for projectiles in flight.
export function drawItemIcon(ctx, item, cx, cy, size) {
  ctx.save();
  ctx.translate(cx, cy);
  const s = size;
  if (item === 'chili') {
    ctx.rotate(0.5);
    ctx.fillStyle = '#e5484d';
    ctx.beginPath();
    ctx.moveTo(-s * 0.1, -s * 0.42);
    ctx.quadraticCurveTo(s * 0.5, -s * 0.1, s * 0.18, s * 0.46);
    ctx.quadraticCurveTo(-s * 0.28, s * 0.2, -s * 0.1, -s * 0.42);
    ctx.fill();
    ctx.strokeStyle = '#3e9b4f'; ctx.lineWidth = s * 0.13; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-s * 0.08, -s * 0.4); ctx.quadraticCurveTo(s * 0.05, -s * 0.62, s * 0.3, -s * 0.58); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.ellipse(s * 0.08, -s * 0.05, s * 0.09, s * 0.24, 0.4, 0, Math.PI * 2); ctx.fill();
  } else if (item === 'bomb') {
    const glow = ctx.createRadialGradient(0, 0, s * 0.05, 0, 0, s * 0.7);
    glow.addColorStop(0, 'rgba(255,176,32,0.8)'); glow.addColorStop(1, 'rgba(255,176,32,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, s * 0.7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffb020';
    ctx.beginPath(); ctx.ellipse(0, 0, s * 0.36, s * 0.44, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#b45309'; ctx.lineWidth = s * 0.05;
    for (const fx of [-0.2, 0, 0.2]) {
      ctx.beginPath(); ctx.moveTo(s * fx, -s * 0.42); ctx.quadraticCurveTo(s * fx * 1.5, 0, s * fx, s * 0.42); ctx.stroke();
    }
    ctx.fillStyle = '#7c2d12';
    ctx.fillRect(-s * 0.16, -s * 0.54, s * 0.32, s * 0.13);
    ctx.fillRect(-s * 0.16, s * 0.41, s * 0.32, s * 0.13);
  } else if (item === 'plane') {
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(s * 0.55, 0); ctx.lineTo(-s * 0.5, -s * 0.38); ctx.lineTo(-s * 0.22, 0);
    ctx.lineTo(-s * 0.5, s * 0.38); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#bae6fd';
    ctx.beginPath();
    ctx.moveTo(s * 0.55, 0); ctx.lineTo(-s * 0.22, 0); ctx.lineTo(-s * 0.5, s * 0.38); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = s * 0.05;
    ctx.beginPath(); ctx.moveTo(s * 0.55, 0); ctx.lineTo(-s * 0.5, -s * 0.38); ctx.stroke();
  } else if (item === 'oil') {
    ctx.fillStyle = '#312244';
    ctx.beginPath(); ctx.ellipse(0, s * 0.14, s * 0.48, s * 0.3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(139,92,246,0.65)';
    ctx.beginPath(); ctx.ellipse(-s * 0.14, s * 0.05, s * 0.24, s * 0.12, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5b4a8a';
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.52);
    ctx.quadraticCurveTo(s * 0.3, -s * 0.08, s * 0.2, s * 0.1);
    ctx.quadraticCurveTo(0, s * 0.24, -s * 0.2, s * 0.1);
    ctx.quadraticCurveTo(-s * 0.3, -s * 0.08, 0, -s * 0.52);
    ctx.fill();
  } else if (item === 'shield') {
    ctx.strokeStyle = '#6ee7b7'; ctx.lineWidth = s * 0.09;
    ctx.fillStyle = 'rgba(110,231,183,0.18)';
    ctx.beginPath(); ctx.arc(0, 0, s * 0.44, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = s * 0.07;
    ctx.beginPath(); ctx.arc(0, 0, s * 0.36, Math.PI * 1.1, Math.PI * 1.55); ctx.stroke();
  }
  ctx.restore();
}

export function itemLabel(item) { return item ? ITEMS[item].label : ''; }

// Roadside dressing. `w` is the sprite's projected width; everything is
// anchored to the ground line gy so it sits on the quay.
export function drawRoadside(ctx, kind, cx, gy, w, hue, time) {
  ctx.save();
  if (kind === 'lantern') {
    const poleH = w * 2.5;
    ctx.strokeStyle = '#33241d'; ctx.lineWidth = Math.max(2, w * 0.07);
    ctx.beginPath(); ctx.moveTo(cx, gy); ctx.lineTo(cx, gy - poleH); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, gy - poleH); ctx.lineTo(cx + (cx < 640 ? w * 0.34 : -w * 0.34), gy - poleH); ctx.stroke();
    const lx = cx + (cx < 640 ? w * 0.34 : -w * 0.34);
    const glow = ctx.createRadialGradient(lx, gy - poleH + w * 0.3, 2, lx, gy - poleH + w * 0.3, w * 0.85);
    glow.addColorStop(0, 'rgba(255,196,86,0.75)'); glow.addColorStop(1, 'rgba(255,196,86,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(lx, gy - poleH + w * 0.3, w * 0.85, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = hue > 0.5 ? '#ff7847' : '#ffb020';
    ctx.beginPath(); ctx.ellipse(lx, gy - poleH + w * 0.3, w * 0.24, w * 0.32, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(124,45,18,0.7)'; ctx.lineWidth = Math.max(1, w * 0.03);
    ctx.beginPath(); ctx.ellipse(lx, gy - poleH + w * 0.3, w * 0.12, w * 0.32, 0, 0, Math.PI * 2); ctx.stroke();
  } else if (kind === 'house') {
    const wall = ['#fff3c9', '#ffc2d4', '#bde0fe', '#caffbf', '#e7c6ff', '#ffd6a5'][Math.floor(hue * 6) % 6];
    const roof = ['#ff3d71', '#9b5cff', '#2f9bff', '#ff8a00', '#00c9b7'][Math.floor(hue * 7) % 5];
    const bw = w * 1.5, bh = w * 1.35;
    ctx.fillStyle = wall; ctx.fillRect(cx - bw / 2, gy - bh, bw, bh);
    ctx.fillStyle = roof;
    ctx.beginPath();
    ctx.moveTo(cx - bw * 0.62, gy - bh); ctx.lineTo(cx, gy - bh - w * 0.72); ctx.lineTo(cx + bw * 0.62, gy - bh);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff';
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++)
      ctx.fillRect(cx - bw * 0.36 + c * bw * 0.3, gy - bh + bh * (0.22 + r * 0.38), bw * 0.17, bh * 0.24);
    ctx.fillStyle = '#5b3a29';
    ctx.fillRect(cx - bw * 0.09, gy - bh * 0.42, bw * 0.18, bh * 0.42);
  } else if (kind === 'boat') {
    const bw = w * 1.7;
    const bobY = gy + Math.sin(time * 1.4 + hue * 9) * w * 0.04;
    ctx.fillStyle = '#7c4a2d';
    ctx.beginPath();
    ctx.moveTo(cx - bw / 2, bobY - w * 0.34); ctx.lineTo(cx + bw / 2, bobY - w * 0.34);
    ctx.lineTo(cx + bw * 0.34, bobY); ctx.lineTo(cx - bw * 0.34, bobY);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#4a2f1d'; ctx.lineWidth = Math.max(2, w * 0.05);
    ctx.beginPath(); ctx.moveTo(cx, bobY - w * 0.34); ctx.lineTo(cx, bobY - w * 1.65); ctx.stroke();
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath();
    ctx.moveTo(cx, bobY - w * 1.6); ctx.lineTo(cx, bobY - w * 0.42); ctx.lineTo(cx + bw * 0.42, bobY - w * 0.42);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e5484d';
    ctx.beginPath();
    ctx.moveTo(cx, bobY - w * 1.6); ctx.lineTo(cx + w * 0.42, bobY - w * 1.42); ctx.lineTo(cx, bobY - w * 1.24);
    ctx.closePath(); ctx.fill();
  } else if (kind === 'crates') {
    const s = w * 0.62;
    ctx.fillStyle = '#a9743f'; ctx.fillRect(cx - s, gy - s, s, s);
    ctx.fillStyle = '#8a5a2e'; ctx.fillRect(cx, gy - s, s, s);
    ctx.fillStyle = '#bc8547'; ctx.fillRect(cx - s * 0.5, gy - s * 1.95, s, s);
    ctx.strokeStyle = 'rgba(74,47,29,0.8)'; ctx.lineWidth = Math.max(1.5, w * 0.035);
    ctx.strokeRect(cx - s, gy - s, s, s); ctx.strokeRect(cx, gy - s, s, s);
    ctx.strokeRect(cx - s * 0.5, gy - s * 1.95, s, s);
  } else if (kind === 'tree') {
    ctx.fillStyle = '#5b3a29';
    ctx.fillRect(cx - w * 0.07, gy - w * 0.9, w * 0.14, w * 0.9);
    ctx.fillStyle = '#22c55e';
    for (const [dx, dy, r] of [[0, -1.45, 0.62], [-0.42, -1.1, 0.44], [0.42, -1.12, 0.46]]) {
      ctx.beginPath(); ctx.arc(cx + dx * w, gy + dy * w, r * w, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#ffb020';
    for (let i = 0; i < 5; i++) {
      const a = hue * 9 + i * 1.7;
      ctx.beginPath(); ctx.arc(cx + Math.cos(a) * w * 0.45, gy - w * 1.25 + Math.sin(a) * w * 0.34, w * 0.07, 0, Math.PI * 2); ctx.fill();
    }
  } else if (kind === 'stall') {
    const bw = w * 1.45, bh = w * 0.95;
    ctx.fillStyle = '#8a5a2e'; ctx.fillRect(cx - bw / 2, gy - bh * 0.55, bw, bh * 0.55);
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? '#ffffff' : '#ff3d71';
      const x0 = cx - bw * 0.58 + (bw * 1.16 * i) / 6;
      ctx.beginPath();
      ctx.moveTo(x0, gy - bh); ctx.lineTo(x0 + bw * 1.16 / 6, gy - bh);
      ctx.lineTo(x0 + bw * 1.16 / 6 - w * 0.06, gy - bh * 0.62); ctx.lineTo(x0 - w * 0.06, gy - bh * 0.62);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#ffd166';
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(cx - bw * 0.32 + i * bw * 0.21, gy - bh * 0.62, w * 0.1, 0, Math.PI * 2); ctx.fill(); }
  } else if (kind === 'balloon') {
    // Bunch of glossy party balloons on a string, bobbing in the breeze
    const bobY = gy - w * 2.1 + Math.sin(time * 1.6 + hue * 9) * w * 0.12;
    ctx.strokeStyle = 'rgba(23,58,107,0.6)'; ctx.lineWidth = Math.max(1.5, w * 0.03);
    ctx.beginPath(); ctx.moveTo(cx, gy); ctx.quadraticCurveTo(cx + w * 0.2, gy - w, cx, bobY + w * 0.5); ctx.stroke();
    const cols = ['#ff3d71', '#ffb020', '#2f9bff', '#3dff8e', '#ff5fa2'];
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + hue * 4;
      const bx = cx + Math.cos(a) * w * 0.42, by = bobY + Math.sin(a) * w * 0.3;
      ctx.fillStyle = cols[i];
      ctx.beginPath(); ctx.ellipse(bx, by, w * 0.34, w * 0.42, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath(); ctx.ellipse(bx - w * 0.12, by - w * 0.16, w * 0.09, w * 0.15, -0.4, 0, Math.PI * 2); ctx.fill();
    }
  } else if (kind === 'sign') {
    // Neon harbour sign board with a star and Chinese characters
    const bw = w * 1.7, bh = w * 1.05, top = gy - w * 2.2;
    ctx.fillStyle = '#5b3a29';
    ctx.fillRect(cx - w * 0.07, top + bh, w * 0.14, gy - top - bh);
    ctx.fillStyle = hue > 0.5 ? '#ff3d71' : '#2f9bff';
    roundRect(ctx, cx - bw / 2, top, bw, bh, w * 0.14); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(2, w * 0.05); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    roundRect(ctx, cx - bw / 2 + w * 0.06, top + w * 0.06, bw - w * 0.12, bh * 0.4, w * 0.1); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${w * 0.52}px "PingFang SC", "Microsoft YaHei", sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(hue > 0.5 ? '灯笼港' : '卡丁车', cx, top + bh * 0.54);
  } else if (kind === 'bunting') {
    // A string of festival flags across the road, sagging in the middle.
    const span = w * 3.4, topY = gy - w * 2.5;
    ctx.strokeStyle = 'rgba(43,33,56,0.85)'; ctx.lineWidth = Math.max(1.5, w * 0.03);
    ctx.beginPath();
    ctx.moveTo(cx - span / 2, topY);
    ctx.quadraticCurveTo(cx, topY + w * 0.55, cx + span / 2, topY);
    ctx.stroke();
    const colors = ['#ff3d71', '#ffb020', '#2f9bff', '#3dff8e', '#ff5fa2', '#9b5cff'];
    for (let i = 0; i < 11; i++) {
      const t = (i + 0.5) / 11;
      const fx = cx - span / 2 + span * t;
      const fy = topY + Math.sin(t * Math.PI) * w * 0.42;
      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath();
      ctx.moveTo(fx - w * 0.13, fy); ctx.lineTo(fx + w * 0.13, fy); ctx.lineTo(fx, fy + w * 0.34);
      ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
}
