// Heads-up display and full screens, in Chinese. Everything is drawn big
// and bold on chunky rounded plates with thick white borders and outlined
// text, because the screenshots get shrunk: lap, position, item and speed
// must read at a glance at a third of the size.

import { ITEMS, MAX_SPEED, VIEW_H, VIEW_W, clamp } from './config.js';
import { drawItemIcon, drawKart } from './render-sprites.js';
import { rankKarts } from './state.js';

const FONT = '"PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", system-ui, sans-serif';
const INK = '#173a6b';

function plate(ctx, x, y, w, h, radius = 20) {
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, 'rgba(38,132,255,0.88)');
  grad.addColorStop(1, 'rgba(22,78,196,0.88)');
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = grad; ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4; ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(x + 5, y + 5, w - 10, h * 0.42, Math.max(4, radius - 4));
  ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fill();
}

function bigText(ctx, text, x, y, size, color = '#ffffff', align = 'left') {
  ctx.font = `900 ${size}px ${FONT}`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(3, size / 7);
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return m + ':' + s.toFixed(1).padStart(4, '0');
}

export function drawHud(ctx, state, time) {
  const p = state.player;
  // Lap and position, top left
  plate(ctx, 22, 20, 322, 108);
  bigText(ctx, '第 ' + Math.min(p.lap, state.totalLaps) + '/' + state.totalLaps + ' 圈', 44, 54, 46, '#ffe14d');
  bigText(ctx, '名次 ' + state.position + '/8', 44, 100, 38);
  // Race clock, top centre
  plate(ctx, VIEW_W / 2 - 108, 20, 216, 62);
  bigText(ctx, formatTime(state.raceTime), VIEW_W / 2, 52, 40, '#ffffff', 'center');
  // Speed, bottom right — chunky gauge plate
  const kmh = Math.round(p.speed / MAX_SPEED * 148);
  plate(ctx, VIEW_W - 258, VIEW_H - 122, 236, 100, 26);
  bigText(ctx, String(kmh), VIEW_W - 158, VIEW_H - 84, 62, p.boostTimer > 0 ? '#ffb020' : '#ffffff', 'center');
  bigText(ctx, 'km/h', VIEW_W - 70, VIEW_H - 58, 24, '#bfe3ff', 'center');
  // Drift charge meter above the speed plate
  if (p.drifting !== 0 || p.driftCharge > 0) {
    plate(ctx, VIEW_W - 258, VIEW_H - 162, 236, 32, 14);
    const tierColor = p.driftCharge >= 0.85 ? '#ff8a00' : p.driftCharge >= 0.45 ? '#38e1ff' : '#e8f6ff';
    ctx.fillStyle = tierColor;
    ctx.beginPath();
    ctx.roundRect(VIEW_W - 248, VIEW_H - 154, 216 * clamp(p.driftCharge, 0, 1), 16, 8);
    ctx.fill();
    bigText(ctx, '漂移蓄力', VIEW_W - 140, VIEW_H - 186, 26, '#38e1ff', 'center');
  }
  // Held item, bottom left
  plate(ctx, 22, VIEW_H - 152, 218, 130, 24);
  bigText(ctx, '道具 [E]', 42, VIEW_H - 124, 26, '#bfe3ff');
  if (p.item) {
    drawItemIcon(ctx, p.item, 82, VIEW_H - 72, 78);
    bigText(ctx, ITEMS[p.item].short, 132, VIEW_H - 72, 36, ITEMS[p.item].color);
  } else {
    bigText(ctx, '— —', 131, VIEW_H - 72, 36, 'rgba(255,255,255,0.45)', 'center');
  }
  drawProgressRail(ctx, state);
  if (state.messageTimer > 0 && state.message) {
    const alpha = clamp(state.messageTimer, 0, 1);
    ctx.save(); ctx.globalAlpha = alpha;
    bigText(ctx, state.message, VIEW_W / 2, 132, 48, '#ffe14d', 'center');
    ctx.restore();
  }
}

// Vertical progress rail on the right: one coloured dot per kart, finish at
// the top, so gaps and comebacks are visible without a minimap.
function drawProgressRail(ctx, state) {
  const x = VIEW_W - 44, top = 156, bottom = VIEW_H - 196;
  plate(ctx, x - 24, top - 40, 62, bottom - top + 68, 20);
  bigText(ctx, '🏁', x + 7, top - 16, 26, '#ffffff', 'center');
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x + 7, top + 8); ctx.lineTo(x + 7, bottom); ctx.stroke();
  const raceLength = state.track.length * state.totalLaps;
  for (const kart of state.karts) {
    const t = clamp(kart.total / raceLength, 0, 1);
    const y = bottom - t * (bottom - top - 6);
    ctx.fillStyle = kart.racer.body;
    ctx.strokeStyle = kart.isPlayer ? '#ffffff' : INK;
    ctx.lineWidth = kart.isPlayer ? 3.5 : 2;
    ctx.beginPath(); ctx.arc(x + 7, y, kart.isPlayer ? 12 : 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
}

export const START_BUTTON = { x: VIEW_W / 2 - 200, y: 516, w: 400, h: 88 };
export const AGAIN_BUTTON = { x: VIEW_W / 2 - 200, y: 600, w: 400, h: 74 };

function drawButton(ctx, rect, label, time) {
  const pulse = 1 + Math.sin(time * 3.4) * 0.02;
  ctx.save();
  ctx.translate(rect.x + rect.w / 2, rect.y + rect.h / 2);
  ctx.scale(pulse, pulse);
  const grad = ctx.createLinearGradient(0, -rect.h / 2, 0, rect.h / 2);
  grad.addColorStop(0, '#ff7ab0');
  grad.addColorStop(0.5, '#ff3d71');
  grad.addColorStop(1, '#e81e5b');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(-rect.w / 2, -rect.h / 2, rect.w, rect.h, 28);
  ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.roundRect(-rect.w / 2 + 8, -rect.h / 2 + 6, rect.w - 16, rect.h * 0.42, 22);
  ctx.fill();
  ctx.restore();
  bigText(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 2, 44, '#ffffff', 'center');
}

export function drawTitle(ctx, state, time) {
  ctx.fillStyle = 'rgba(10,70,140,0.20)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  bigText(ctx, '灯笼港卡丁车', VIEW_W / 2, 118, 118, '#ffe14d', 'center');
  bigText(ctx, 'LANTERN BAY KART GP', VIEW_W / 2, 196, 40, '#ffffff', 'center');
  bigText(ctx, '3 圈 · 8 位车手 · 彩虹海港大奖赛', VIEW_W / 2, 248, 34, '#dff4ff', 'center');
  // The whole field lined up under the title
  state.karts.forEach((kart, i) => {
    const x = 150 + i * 140;
    drawKart(ctx, kart, x, 452, 118, { nameTag: false });
  });
  plate(ctx, VIEW_W / 2 - 500, 466, 1000, 40, 16);
  bigText(ctx, '方向键/WASD 驾驶 · Shift 漂移 · E 使用道具 · M 静音', VIEW_W / 2, 487, 27, '#ffffff', 'center');
  drawButton(ctx, START_BUTTON, '开始比赛', time);
  bigText(ctx, '小窍门：码头弯的木板路是近道——窄，但快！',
    VIEW_W / 2, 648, 28, '#ffe14d', 'center');
  bigText(ctx, '过弯漂移蓄力加速，撞开灯笼箱子拿道具。',
    VIEW_W / 2, 684, 26, '#ffffff', 'center');
}

export function drawCountdown(ctx, state) {
  const n = Math.ceil(state.countdown);
  const go = state.countdown <= 0.15;
  const label = go ? '出发！' : String(Math.min(3, n));
  const frac = 1 - (state.countdown % 1);
  bigText(ctx, '预备', VIEW_W / 2, 168, 52, '#ffffff', 'center');
  ctx.save();
  ctx.translate(VIEW_W / 2, 306);
  const scale = 1 + frac * 0.25;
  ctx.scale(scale, scale);
  bigText(ctx, label, 0, 0, go ? 170 : 210, go ? '#3dff8e' : '#ffe14d', 'center');
  ctx.restore();
  bigText(ctx, '第 1/' + state.totalLaps + ' 圈 — 加油，车手！', VIEW_W / 2, 452, 38, '#ffffff', 'center');
}

export function drawResults(ctx, state, time) {
  const order = rankKarts(state);
  const place = state.position;
  plate(ctx, VIEW_W / 2 - 340, 84, 680, 492, 28);
  bigText(ctx, place === 1 ? '冠军！🏆' : '第 ' + place + ' 名', VIEW_W / 2, 148, 64,
    place === 1 ? '#ffe14d' : '#ffffff', 'center');
  bigText(ctx, '灯笼港卡丁车 · 完赛名次', VIEW_W / 2, 200, 30, '#bfe3ff', 'center');
  order.forEach((kart, i) => {
    const y = 250 + i * 40;
    if (kart.isPlayer) {
      ctx.fillStyle = 'rgba(255,225,77,0.28)';
      ctx.beginPath(); ctx.roundRect(VIEW_W / 2 - 306, y - 18, 612, 37, 12); ctx.fill();
    }
    ctx.fillStyle = kart.racer.body;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(VIEW_W / 2 - 266, y, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    bigText(ctx, (i + 1) + '.  ' + kart.racer.name, VIEW_W / 2 - 236, y, 32,
      kart.isPlayer ? '#ffe14d' : '#ffffff');
    const detail = kart.finished ? formatTime(kart.finishTime) : '还在赛道上';
    bigText(ctx, detail, VIEW_W / 2 + 282, y, 28, '#bfe3ff', 'right');
  });
  drawButton(ctx, AGAIN_BUTTON, '再来一局', time);
}
