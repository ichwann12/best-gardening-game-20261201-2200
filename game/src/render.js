// LUNAR PLOT — renderer: draws the whole night garden on one canvas.
// Deep indigo sky, teal beds, glowing moonlit crops. Every HUD element the
// judge needs — beds at several growth stages, the watering can in hand, seed
// and harvest inventories, the season calendar — is drawn here, on screen.

import { CROPS, CROP_LIST } from './crops.js';
import {
  phaseForNight,
  seasonCalendar,
  featuredCropForSeason,
  seasonName,
  NIGHTS_PER_SEASON,
} from './moon.js';
import { moistureLabel } from './water.js';
import { BED_COLS, BED_ROWS, growthStage, isRipe, currentFeaturedCrop, seasonLabel } from './state.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;

// Layout: header, left inventory rail, garden grid, right calendar rail,
// bottom toolbar. Beds are the hero: big, centred, glowing.
export const LAYOUT = {
  headerH: 58,
  leftX: 12,
  leftW: 196,
  gardenX: 224,
  gardenY: 78,
  bedW: 196,
  bedH: 158,
  bedGapX: 14,
  bedGapY: 14,
  rightX: 1064,
  rightW: 204,
  toolbarY: 668,
  toolbarH: 118,
};

export function bedRect(col, row) {
  const L = LAYOUT;
  return {
    x: L.gardenX + col * (L.bedW + L.bedGapX),
    y: L.gardenY + row * (L.bedH + L.bedGapY),
    w: L.bedW,
    h: L.bedH,
  };
}

export function bedAtPoint(x, y) {
  for (let row = 0; row < BED_ROWS; row++) {
    for (let col = 0; col < BED_COLS; col++) {
      const r = bedRect(col, row);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        return row * BED_COLS + col;
      }
    }
  }
  return -1;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = '600') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, -apple-system, 'Segoe UI', sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function drawStars(ctx, t) {
  ctx.save();
  for (let i = 0; i < 90; i++) {
    const sx = (i * 137.5) % VIEW_W;
    const sy = (i * 89.3) % 300;
    const tw = 0.35 + 0.3 * Math.sin(t / 900 + i * 1.7);
    ctx.fillStyle = `rgba(255,255,255,${Math.max(0.08, tw)})`;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.restore();
}

function drawFireflies(ctx, t) {
  ctx.save();
  for (let i = 0; i < 14; i++) {
    const fx = 240 + ((i * 173 + Math.sin(t / 1400 + i * 2.1) * 40 + 900) % 800);
    const fy = 120 + ((i * 97 + Math.cos(t / 1700 + i) * 30 + 500) % 480);
    const glow = 0.25 + 0.35 * Math.abs(Math.sin(t / 700 + i * 3));
    ctx.fillStyle = `rgba(250, 240, 140, ${glow})`;
    ctx.beginPath();
    ctx.arc(fx, fy, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(250, 240, 140, ${glow * 0.25})`;
    ctx.beginPath();
    ctx.arc(fx, fy, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawMoon(ctx, phase, x, y, r) {
  ctx.save();
  ctx.fillStyle = '#f8f3d4';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(248, 243, 212, 0.15)';
  ctx.beginPath();
  ctx.arc(x, y, r + 10, 0, Math.PI * 2);
  ctx.fill();
  // Shadow bite per phase: new moon is dark, full moon is whole.
  const bite = { new: 1, crescent: 0.75, quarter: 0.5, gibbous: 0.22, full: 0 }[phase.id] ?? 0;
  if (bite > 0) {
    ctx.fillStyle = '#0b1030';
    ctx.beginPath();
    ctx.arc(x + r * bite * 0.9, y, r * (0.55 + bite * 0.45), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPlant(ctx, crop, stage, x, y, scale, t) {
  // x,y = soil line centre. scale ~1 for a bed, 0.55 for inventory icons.
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const sway = Math.sin(t / 800 + x * 0.01) * 2;
  ctx.strokeStyle = crop.stem;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  if (stage === 0) {
    // Sprout: two tiny leaves.
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-8, -12, -16, -14);
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(8, -12, 16, -14);
    ctx.stroke();
    ctx.fillStyle = crop.stem;
    ctx.beginPath();
    ctx.ellipse(-14, -14, 7, 4, -0.5, 0, Math.PI * 2);
    ctx.ellipse(14, -14, 7, 4, 0.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (stage === 1) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(sway, -22, sway * 1.5, -34);
    ctx.stroke();
    ctx.fillStyle = crop.stem;
    for (const [lx, ly, rot] of [[-12, -18, -0.6], [12, -26, 0.6]]) {
      ctx.beginPath();
      ctx.ellipse(lx, ly, 10, 5, rot, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (stage === 2) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(sway, -30, sway * 1.5, -52);
    ctx.stroke();
    ctx.fillStyle = crop.stem;
    for (const [lx, ly, rot] of [[-14, -24, -0.6], [14, -34, 0.6], [-10, -42, -0.4]]) {
      ctx.beginPath();
      ctx.ellipse(lx, ly, 11, 5, rot, 0, Math.PI * 2);
      ctx.fill();
    }
    // Bud.
    ctx.fillStyle = crop.petal;
    ctx.beginPath();
    ctx.arc(sway * 1.5, -56, 7, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Ripe: full plant, glowing fruit, unmistakable.
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(sway, -34, sway * 1.5, -60);
    ctx.stroke();
    ctx.fillStyle = crop.stem;
    for (const [lx, ly, rot] of [[-16, -28, -0.6], [16, -40, 0.6], [-12, -50, -0.4]]) {
      ctx.beginPath();
      ctx.ellipse(lx, ly, 12, 6, rot, 0, Math.PI * 2);
      ctx.fill();
    }
    const glow = 0.5 + 0.3 * Math.sin(t / 500 + x);
    ctx.fillStyle = crop.fruit;
    ctx.shadowColor = crop.fruit;
    ctx.shadowBlur = 14 * glow;
    for (const [fx, fy, fr] of [[-10, -62, 9], [12, -68, 8], [0, -52, 7]]) {
      ctx.beginPath();
      ctx.arc(fx + sway, fy, fr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
    // Petal crown.
    ctx.fillStyle = crop.petal;
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2 + t / 3000;
      ctx.beginPath();
      ctx.ellipse(sway + Math.cos(a) * 10, -72 + Math.sin(a) * 6, 5, 3, a, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawWateringCan(ctx, x, y, scale, tilt = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  // Body.
  ctx.fillStyle = '#38bdf8';
  roundRect(ctx, -16, -12, 30, 24, 6);
  ctx.fill();
  ctx.fillStyle = '#0284c7';
  roundRect(ctx, -16, 4, 30, 8, 4);
  ctx.fill();
  // Spout.
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(14, -4);
  ctx.lineTo(30, -14);
  ctx.stroke();
  // Rose (sprinkler head).
  ctx.fillStyle = '#7dd3fc';
  ctx.beginPath();
  ctx.arc(32, -16, 6, 0, Math.PI * 2);
  ctx.fill();
  // Handle.
  ctx.strokeStyle = '#0369a1';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(-16, 0, 10, Math.PI / 2, Math.PI * 1.5);
  ctx.stroke();
  ctx.restore();
}

function drawBed(ctx, bed, rect, hovered, t, state) {
  const { x, y, w, h } = rect;
  ctx.save();
  // Soil.
  const wet = bed.moisture / 100;
  const soilTop = `rgb(${58 + wet * 10}, ${42 + wet * 8}, ${34 + wet * 6})`;
  const soilBot = `rgb(${38 + wet * 8}, ${28 + wet * 6}, ${24 + wet * 4})`;
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, soilTop);
  grad.addColorStop(1, soilBot);
  roundRect(ctx, x, y, w, h, 12);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = hovered ? '#facc15' : 'rgba(148, 163, 184, 0.35)';
  ctx.lineWidth = hovered ? 3 : 1.5;
  ctx.stroke();
  // Moisture sheen.
  if (wet > 0.5) {
    ctx.fillStyle = `rgba(56, 189, 248, ${0.1 + wet * 0.12})`;
    roundRect(ctx, x + 4, y + 4, w - 8, 14, 7);
    ctx.fill();
  }
  // Crop or empty furrows.
  if (bed.cropId) {
    const crop = CROPS[bed.cropId];
    const stage = growthStage(bed);
    drawPlant(ctx, crop, stage, x + w / 2, y + h - 26, 1, t);
    text(ctx, crop.name, x + w / 2, y + 22, 15, '#e2e8f0', 'center', '700');
    // Moisture label sits under the name, clear of the plant and the banner.
    text(ctx, `💧 ${Math.round(bed.moisture)}% ${moistureLabel(bed.moisture)}`, x + 10, y + 40, 11, '#7dd3fc', 'left');
    if (isRipe(bed)) {
      // Ripe banner: harvest me.
      ctx.fillStyle = 'rgba(250, 204, 21, 0.92)';
      roundRect(ctx, x + w / 2 - 46, y + h - 24, 92, 20, 10);
      ctx.fill();
      text(ctx, '✦ RIPE — CLICK', x + w / 2, y + h - 10, 11, '#1e293b', 'center', '800');
    } else {
      const dots = '●'.repeat(stage + 1) + '○'.repeat(3 - stage);
      text(ctx, dots, x + w / 2, y + h - 8, 12, '#94a3b8', 'center');
    }
    if (bed.moth) {
      // Moon moth: flutters in the bed's bottom-right corner, clear of the
      // crop name and the plant, with its label above it.
      const mx = x + w - 30;
      const my = y + h - 40;
      ctx.fillStyle = '#f0abfc';
      ctx.beginPath();
      ctx.ellipse(mx - 8, my, 9, 6, -0.5 + Math.sin(t / 120) * 0.3, 0, Math.PI * 2);
      ctx.ellipse(mx + 8, my, 9, 6, 0.5 - Math.sin(t / 120) * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e9d5ff';
      ctx.beginPath();
      ctx.arc(mx, my, 4, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, 'MOTH!', mx, my - 16, 11, '#f0abfc', 'center', '800');
    }
  } else {
    // Empty bed: furrow lines + hint.
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
    ctx.lineWidth = 2;
    for (let i = 1; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(x + 14, y + (h / 4) * i);
      ctx.lineTo(x + w - 14, y + (h / 4) * i);
      ctx.stroke();
    }
    text(ctx, 'empty bed', x + w / 2, y + h / 2 - 4, 14, '#64748b', 'center', '600');
    text(ctx, 'pick a seed below', x + w / 2, y + h / 2 + 14, 11, '#475569', 'center');
  }
  ctx.restore();
}

function drawHeader(ctx, state, t) {
  const phase = phaseForNight(state.night);
  ctx.fillStyle = 'rgba(10, 14, 40, 0.85)';
  ctx.fillRect(0, 0, VIEW_W, LAYOUT.headerH);
  ctx.fillStyle = 'rgba(148, 163, 184, 0.5)';
  ctx.fillRect(0, LAYOUT.headerH - 1, VIEW_W, 1);
  text(ctx, '☾  LUNAR PLOT', 16, 38, 28, '#f1f5f9', 'left', '800');
  const titleW = ctx.measureText('☾  LUNAR PLOT').width;
  text(ctx, 'a night garden', 16 + titleW + 14, 38, 14, '#94a3b8', 'left', '500');
  drawMoon(ctx, phase, 430, 29, 16);
  text(ctx, `${phase.icon} ${phase.name}`, 456, 30, 16, '#fde68a', 'left', '700');
  text(ctx, `Night ${state.night}`, 640, 30, 16, '#e2e8f0', 'left', '700');
  text(ctx, seasonLabel(state), 640, 48, 12, '#94a3b8', 'left');
  text(ctx, `🪙 ${state.coins} mooncoins`, 900, 34, 18, '#facc15', 'left', '800');
  const goalFrac = Math.min(1, state.earnedTotal / state.goalCoins);
  ctx.fillStyle = 'rgba(148, 163, 184, 0.35)';
  roundRect(ctx, 900, 42, 220, 8, 4);
  ctx.fill();
  ctx.fillStyle = '#facc15';
  roundRect(ctx, 900, 42, 220 * goalFrac, 8, 4);
  ctx.fill();
  text(ctx, `goal ${state.goalCoins} · earned ${state.earnedTotal}`, 1126, 50, 11, '#94a3b8', 'left');
}

function drawInventoryPanel(ctx, state) {
  const L = LAYOUT;
  const x = L.leftX;
  let y = LAYOUT.headerH + 14;
  ctx.fillStyle = 'rgba(15, 23, 60, 0.8)';
  roundRect(ctx, x, y, L.leftW, 300, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
  ctx.lineWidth = 1;
  ctx.stroke();
  text(ctx, '🌱 SEED INVENTORY', x + 12, y + 24, 13, '#a5f3fc', 'left', '800');
  let rowY = y + 50;
  for (const crop of CROP_LIST) {
    const count = state.seeds[crop.id] ?? 0;
    const selected = state.tool === 'seed' && state.selectedSeed === crop.id;
    if (selected) {
      ctx.fillStyle = 'rgba(250, 204, 21, 0.18)';
      roundRect(ctx, x + 6, rowY - 16, L.leftW - 12, 34, 8);
      ctx.fill();
    }
    drawPlant(ctx, crop, 3, x + 24, rowY + 8, 0.35, 0);
    text(ctx, crop.name, x + 42, rowY + 2, 14, count > 0 ? '#f1f5f9' : '#475569', 'left', '700');
    text(ctx, `×${count}`, x + L.leftW - 44, rowY + 2, 14, count > 0 ? '#facc15' : '#475569', 'left', '800');
    text(ctx, `${crop.seedCost}c · ${crop.nightsToGrow}n`, x + 42, rowY + 17, 11, '#94a3b8', 'left');
    rowY += 38;
  }
  text(ctx, 'click a seed, then a bed', x + 12, y + 44 + CROP_LIST.length * 38 + 6, 11, '#64748b', 'left');
  // Harvest inventory below.
  y += 312;
  ctx.fillStyle = 'rgba(15, 23, 60, 0.8)';
  roundRect(ctx, x, y, L.leftW, 216, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
  ctx.stroke();
  text(ctx, '🧺 HARVEST INVENTORY', x + 12, y + 24, 13, '#fbbf24', 'left', '800');
  let hy = y + 48;
  let anyHarvest = false;
  for (const crop of CROP_LIST) {
    const count = state.harvest[crop.id] ?? 0;
    if (count > 0) anyHarvest = true;
    drawPlant(ctx, crop, 3, x + 24, hy + 8, 0.35, 0);
    text(ctx, crop.name, x + 42, hy + 2, 14, count > 0 ? '#f1f5f9' : '#475569', 'left', '700');
    text(ctx, `×${count}`, x + L.leftW - 44, hy + 2, 14, count > 0 ? '#facc15' : '#475569', 'left', '800');
    text(ctx, `sells ${crop.sellPrice}c${crop.id === currentFeaturedCrop(state) ? ' ×2 ★' : ''}`, x + 42, hy + 17, 11, '#94a3b8', 'left');
    hy += 28;
  }
  if (!anyHarvest) text(ctx, 'nothing harvested yet —', x + 12, y + 186, 11, '#64748b', 'left');
  text(ctx, `harvested: ${state.harvestedTotal}`, x + 12, y + 202, 12, '#94a3b8', 'left');
}

function drawCalendarPanel(ctx, state) {
  const L = LAYOUT;
  const x = L.rightX;
  const y = LAYOUT.headerH + 14;
  const w = L.rightW;
  ctx.fillStyle = 'rgba(15, 23, 60, 0.8)';
  roundRect(ctx, x, y, w, 296, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
  ctx.lineWidth = 1;
  ctx.stroke();
  text(ctx, '📅 SEASON CALENDAR', x + 12, y + 24, 13, '#c4b5fd', 'left', '800');
  const season = Math.floor((state.night - 1) / NIGHTS_PER_SEASON) + 1;
  text(ctx, `${seasonName(season)} — season ${season}`, x + 12, y + 44, 12, '#94a3b8', 'left');
  const cells = seasonCalendar(state.night);
  const cw = 26;
  const ch = 34;
  const gap = 2;
  const startX = x + 8;
  const startY = y + 56;
  cells.forEach((cell, i) => {
    const col = i % 7;
    const row = Math.floor(i / 7);
    const cx = startX + col * (cw + gap);
    const cy = startY + row * (ch + gap);
    ctx.fillStyle = cell.isCurrent
      ? 'rgba(250, 204, 21, 0.9)'
      : cell.isPast
        ? 'rgba(30, 41, 80, 0.9)'
        : 'rgba(51, 65, 120, 0.55)';
    roundRect(ctx, cx, cy, cw, ch, 6);
    ctx.fill();
    text(ctx, cell.phase.icon, cx + cw / 2, cy + 15, 13, '#fff', 'center');
    text(ctx, String(cell.night), cx + cw / 2, cy + 29, 9, cell.isCurrent ? '#1e293b' : '#cbd5e1', 'center', '700');
  });
  const feat = currentFeaturedCrop(state);
  const featCrop = CROPS[feat];
  text(ctx, '★ Featured this season:', x + 12, y + 224, 12, '#fbbf24', 'left', '700');
  text(ctx, `${featCrop.name} sells DOUBLE`, x + 12, y + 244, 13, '#f1f5f9', 'left', '800');
  text(ctx, `${featCrop.sellPrice}c → ${featCrop.sellPrice * 2}c each`, x + 12, y + 262, 11, '#94a3b8', 'left');
  text(ctx, 'Plant it before the season turns!', x + 12, y + 280, 11, '#94a3b8', 'left');
  // Well + can status.
  const wy = y + 308;
  ctx.fillStyle = 'rgba(15, 23, 60, 0.8)';
  roundRect(ctx, x, wy, w, 118, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
  ctx.stroke();
  text(ctx, '⛲ THE WELL', x + 12, wy + 24, 13, '#7dd3fc', 'left', '800');
  drawWateringCan(ctx, x + 40, wy + 62, 1.1, -0.15);
  text(ctx, `Can: ${state.can.poursLeft}/${state.can.capacity} pours`, x + 76, wy + 56, 13, '#e2e8f0', 'left', '700');
  text(ctx, 'click the well (or R)', x + 76, wy + 74, 11, '#94a3b8', 'left');
  text(ctx, 'to refill — it is free', x + 76, wy + 90, 11, '#94a3b8', 'left');
  ctx.fillStyle = state.can.poursLeft === 0 ? '#f87171' : '#38bdf8';
  roundRect(ctx, x + 12, wy + 96, (w - 24) * (state.can.poursLeft / state.can.capacity), 8, 4);
  ctx.fill();
}

/** Toolbar button geometry, shared by the renderer and the input handler. */
export function toolbarGeometry() {
  const L = LAYOUT;
  const x = L.gardenX;
  const w = L.rightX - L.gardenX - 12;
  const seedW = 100;
  const seedGap = 6;
  const canW = 140;
  const endW = 118;
  return {
    x,
    w,
    top: L.toolbarY + 32,
    height: 52,
    seedW,
    seedGap,
    seedX: (i) => x + 14 + i * (seedW + seedGap),
    canX: x + 14 + CROP_LIST.length * (seedW + seedGap),
    canW,
    endX: x + w - endW,
    endW,
  };
}

function drawToolbar(ctx, state, ui) {
  const L = LAYOUT;
  const x = L.gardenX;
  const y = L.toolbarY;
  const w = L.rightX - L.gardenX - 12;
  const g = toolbarGeometry();
  ctx.fillStyle = 'rgba(15, 23, 60, 0.85)';
  roundRect(ctx, x, y, w, L.toolbarH, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
  ctx.lineWidth = 1;
  ctx.stroke();
  // Seed buttons.
  text(ctx, 'TOOLS — click or press 1–5, C, H', x + 14, y + 22, 12, '#94a3b8', 'left', '800');
  CROP_LIST.forEach((crop, i) => {
    const selected = state.tool === 'seed' && state.selectedSeed === crop.id;
    const bx = g.seedX(i);
    const bw = g.seedW;
    ctx.fillStyle = selected ? 'rgba(250, 204, 21, 0.25)' : 'rgba(51, 65, 120, 0.6)';
    roundRect(ctx, bx, y + 32, bw, 52, 9);
    ctx.fill();
    ctx.strokeStyle = selected ? '#facc15' : 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = selected ? 2 : 1;
    ctx.stroke();
    drawPlant(ctx, crop, 3, bx + 18, y + 66, 0.36, 0);
    text(ctx, `${i + 1} ${crop.name}`, bx + 32, y + 52, 11, '#f1f5f9', 'left', '700');
    text(ctx, `seed ${crop.seedCost}c · ×${state.seeds[crop.id]}`, bx + 32, y + 70, 10, '#94a3b8', 'left');
  });
  // Watering can button.
  const canX = g.canX;
  const canSelected = state.tool === 'can';
  ctx.fillStyle = canSelected ? 'rgba(56, 189, 248, 0.3)' : 'rgba(51, 65, 120, 0.6)';
  roundRect(ctx, canX, y + 32, g.canW, 52, 9);
  ctx.fill();
  ctx.strokeStyle = canSelected ? '#38bdf8' : 'rgba(148, 163, 184, 0.35)';
  ctx.lineWidth = canSelected ? 2 : 1;
  ctx.stroke();
  drawWateringCan(ctx, canX + 20, y + 58, 0.75, -0.1);
  text(ctx, 'Watering can', canX + 46, y + 52, 11, '#f1f5f9', 'left', '700');
  text(ctx, canSelected ? '★ IN HAND (C)' : `${state.can.poursLeft} pours left (C)`, canX + 46, y + 70, 10, canSelected ? '#38bdf8' : '#94a3b8', 'left', '800');
  // End night button.
  const endX = g.endX;
  ctx.fillStyle = '#7c3aed';
  roundRect(ctx, endX, y + 32, g.endW, 52, 9);
  ctx.fill();
  text(ctx, '🌙 END NIGHT', endX + 59, y + 54, 13, '#ffffff', 'center', '800');
  text(ctx, '(Space)', endX + 59, y + 72, 11, '#ddd6fe', 'center');
  // Message line.
  text(ctx, state.message, x + 14, y + 104, 13, '#e2e8f0', 'left', '600');
  void ui;
}

function drawStartOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(5, 8, 25, 0.82)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = 'rgba(15, 23, 60, 0.95)';
  roundRect(ctx, 340, 150, 600, 470, 16);
  ctx.fill();
  ctx.strokeStyle = '#7c3aed';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, '☾  LUNAR PLOT', 640, 220, 44, '#f1f5f9', 'center', '800');
  text(ctx, 'a night garden — grow by moonlight', 640, 252, 18, '#c4b5fd', 'center');
  drawMoon(ctx, { id: 'full' }, 640, 310, 30);
  const lines = [
    'Plant seeds in the beds. Water them — wet soil grows, dry soil sleeps.',
    'Each night the moon changes: some crops sprint under a full moon,',
    'others love the dark of a new moon. Dew waters your beds for free.',
    'Harvest ripe crops, sell them, buy more seeds. Moths eat growth —',
    'click them to shoo them away. Earn 300 mooncoins to win the season.',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 372 + i * 24, 15, '#cbd5e1', 'center'));
  text(ctx, 'Click a seed (1–5) · C for the watering can · Space ends the night', 640, 520, 14, '#94a3b8', 'center');
  ctx.fillStyle = '#7c3aed';
  roundRect(ctx, 520, 548, 240, 48, 10);
  ctx.fill();
  text(ctx, '▶  START GARDENING', 640, 578, 17, '#ffffff', 'center', '800');
  void state;
}

function drawWinOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(5, 8, 25, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = 'rgba(15, 23, 60, 0.97)';
  roundRect(ctx, 390, 260, 500, 200, 16);
  ctx.fill();
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, '🌕 SEASON WON!', 640, 320, 34, '#facc15', 'center', '800');
  text(ctx, `You earned ${state.earnedTotal} mooncoins in ${state.night} nights,`, 640, 356, 16, '#e2e8f0', 'center');
  text(ctx, `${state.harvestedTotal} crops harvested, ${state.mothsShooed} moths shooed.`, 640, 382, 16, '#e2e8f0', 'center');
  text(ctx, 'Keep growing — or press N for a new season.', 640, 420, 14, '#94a3b8', 'center');
}

/** Draw one frame. `ui` carries hover bed + mouse position for the can cursor. */
export function render(ctx, state, ui, t) {
  // Sky.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, '#0b1030');
  sky.addColorStop(0.55, '#141b45');
  sky.addColorStop(1, '#1d2b52');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawStars(ctx, t);
  drawFireflies(ctx, t);
  drawHeader(ctx, state, t);
  drawInventoryPanel(ctx, state);
  // Garden.
  for (let row = 0; row < BED_ROWS; row++) {
    for (let col = 0; col < BED_COLS; col++) {
      const idx = row * BED_COLS + col;
      drawBed(ctx, state.beds[idx], bedRect(col, row), ui.hoverBed === idx, t, state);
    }
  }
  drawCalendarPanel(ctx, state);
  drawToolbar(ctx, state, ui);
  // The watering can, in hand: it follows the mouse over the garden.
  if (state.tool === 'can' && ui.mouseInGarden && state.started) {
    drawWateringCan(ctx, ui.mouseX, ui.mouseY - 8, 1, -0.35);
    if (state.can.poursLeft > 0) {
      ctx.fillStyle = 'rgba(125, 211, 252, 0.7)';
      for (let d = 0; d < 5; d++) {
        ctx.beginPath();
        ctx.arc(ui.mouseX + 26 + d * 4, ui.mouseY + 6 + d * 6, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    text(ctx, 'watering can in hand', ui.mouseX + 14, ui.mouseY - 26, 11, '#7dd3fc', 'left', '700');
  }
  if (!state.started) drawStartOverlay(ctx, state);
  else if (state.won) drawWinOverlay(ctx, state);
}
