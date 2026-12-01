// LUNAR PLOT — input: mouse clicks and keyboard, mapped to garden actions.
// Clicks hit beds, toolbar seed buttons, the can, the well and End Night;
// keys 1–5 pick seeds, C picks the can, Space ends the night, R refills.

import { CROP_LIST } from './crops.js';
import { BED_COLS, BED_ROWS, actOnBed, buySeed, endNight, refillCan } from './state.js';
import { bedAtPoint, bedRect, LAYOUT, toolbarGeometry } from './render.js';
import { sfx, toggleMute } from './audio.js';

export function createUi() {
  return { hoverBed: -1, mouseX: 0, mouseY: 0, mouseInGarden: false };
}

/** Canvas coordinates from a pointer event (canvas is scaled by CSS). */
export function eventPos(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * canvas.width,
    y: ((event.clientY - rect.top) / rect.height) * canvas.height,
  };
}

function seedButtonAt(x, y) {
  const g = toolbarGeometry();
  if (y < g.top || y > g.top + g.height) return -1;
  for (let i = 0; i < CROP_LIST.length; i++) {
    const bx = g.seedX(i);
    if (x >= bx && x <= bx + g.seedW) return i;
  }
  return -1;
}

function canButtonAt(x, y) {
  const g = toolbarGeometry();
  return x >= g.canX && x <= g.canX + g.canW && y >= g.top && y <= g.top + g.height;
}

function endNightButtonAt(x, y) {
  const g = toolbarGeometry();
  return x >= g.endX && x <= g.endX + g.endW && y >= g.top && y <= g.top + g.height;
}

function wellAt(x, y) {
  const L = LAYOUT;
  const wy = LAYOUT.headerH + 14 + 308;
  return x >= L.rightX && x <= L.rightX + L.rightW && y >= wy && y <= wy + 118;
}

function seedRowAt(x, y) {
  const L = LAYOUT;
  const panelY = LAYOUT.headerH + 14;
  const rowY = panelY + 50;
  if (x < L.leftX || x > L.leftX + L.leftW) return -1;
  for (let i = 0; i < CROP_LIST.length; i++) {
    const top = rowY + i * 38 - 16;
    if (y >= top && y <= top + 34) return i;
  }
  return -1;
}

/** Handle a click. Returns a short action label for sounds/feedback. */
export function handleClick(state, ui, x, y) {
  if (!state.started) {
    // Start button on the overlay.
    if (x >= 520 && x <= 760 && y >= 548 && y <= 596) {
      state.started = true;
      sfx.night();
      return 'start';
    }
    return 'none';
  }
  if (state.won) {
    state.won = false; // dismiss the banner, keep playing
    return 'dismiss-win';
  }
  const seedRow = seedRowAt(x, y);
  if (seedRow >= 0) {
    const crop = CROP_LIST[seedRow];
    state.selectedSeed = crop.id;
    state.tool = 'seed';
    return 'select-seed';
  }
  const seedBtn = seedButtonAt(x, y);
  if (seedBtn >= 0) {
    const crop = CROP_LIST[seedBtn];
    state.selectedSeed = crop.id;
    state.tool = 'seed';
    return 'select-seed';
  }
  if (canButtonAt(x, y)) {
    state.tool = 'can';
    return 'select-can';
  }
  if (wellAt(x, y)) {
    refillCan(state.can);
    state.message = 'Refilled the watering can at the well.';
    sfx.water();
    return 'refill';
  }
  if (endNightButtonAt(x, y)) {
    endNight(state);
    sfx.night();
    return 'end-night';
  }
  const bed = bedAtPoint(x, y);
  if (bed >= 0) {
    const action = actOnBed(state, bed);
    if (action === 'plant') sfx.plant();
    else if (action === 'water') sfx.water();
    else if (action === 'harvest') {
      sfx.harvest();
      sfx.coin();
    } else if (action === 'shoo') sfx.shoo();
    else if (action === 'empty-can' || action === 'no-plant') sfx.error();
    return action;
  }
  return 'none';
}

/** Handle a key press. Returns a short action label. */
export function handleKey(state, key) {
  const k = key.toLowerCase();
  if (!state.started) {
    if (k === ' ' || k === 'enter') {
      state.started = true;
      sfx.night();
      return 'start';
    }
    return 'none';
  }
  if (k >= '1' && k <= '5') {
    const crop = CROP_LIST[Number(k) - 1];
    if (crop) {
      state.selectedSeed = crop.id;
      state.tool = 'seed';
      return 'select-seed';
    }
  }
  if (k === 'c') {
    state.tool = 'can';
    return 'select-can';
  }
  if (k === 'h') {
    state.tool = 'harvest';
    return 'select-harvest';
  }
  if (k === 'r') {
    refillCan(state.can);
    state.message = 'Refilled the watering can at the well.';
    sfx.water();
    return 'refill';
  }
  if (k === ' ') {
    endNight(state);
    sfx.night();
    return 'end-night';
  }
  if (k === 'm') {
    const muted = toggleMute();
    state.message = muted ? 'Sound off.' : 'Sound on.';
    return 'mute';
  }
  if (k === 'n' && state.won) {
    return 'new-season';
  }
  if (k === 'b') {
    // Quick-buy the selected seed at the stall.
    return buySeed(state, state.selectedSeed) ? 'buy' : 'no-buy';
  }
  return 'none';
}

/** Hover tracking for bed highlight + the can cursor. */
export function handleHover(ui, x, y) {
  ui.mouseX = x;
  ui.mouseY = y;
  ui.hoverBed = bedAtPoint(x, y);
  const L = LAYOUT;
  ui.mouseInGarden =
    x >= L.gardenX &&
    x <= L.rightX - 12 &&
    y >= L.gardenY &&
    y <= L.gardenY + BED_ROWS * (158 + 14);
}

export { bedRect, BED_COLS, BED_ROWS };
