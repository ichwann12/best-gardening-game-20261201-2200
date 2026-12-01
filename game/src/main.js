// LUNAR PLOT — boot: wires the canvas, the input and the game loop together.
// Reads ?shot= for staged screenshots and ?autotest=1 for the headless
// scripted play-through, then renders every animation frame.

import { newGameState } from './state.js';
import { render, VIEW_W, VIEW_H } from './render.js';
import { createUi, eventPos, handleClick, handleKey, handleHover } from './input.js';
import { shotState, runAutotest } from './shots.js';

const canvas = document.getElementById('garden');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);

let state = newGameState();
const staged = shotState(params.get('shot') || '');
if (staged) state = staged;

const ui = createUi();

canvas.addEventListener('pointermove', (event) => {
  const pos = eventPos(canvas, event);
  handleHover(ui, pos.x, pos.y);
});

canvas.addEventListener('pointerdown', (event) => {
  const pos = eventPos(canvas, event);
  handleClick(state, ui, pos.x, pos.y);
});

window.addEventListener('keydown', (event) => {
  if (event.key === ' ') event.preventDefault();
  handleKey(state, event.key);
});

// Headless self-test: play a full scripted game and print the numbers.
if (params.get('autotest') === '1') {
  const result = runAutotest();
  const pre = document.createElement('pre');
  pre.id = 'autotest-results';
  pre.textContent = JSON.stringify(result, null, 2);
  document.body.appendChild(pre);
  document.title = `AUTOTEST won=${result.won} coins=${result.coins} harvested=${result.harvestedTotal} nights=${result.nightsPlayed}`;
}

function frame(t) {
  render(ctx, state, ui, t);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
