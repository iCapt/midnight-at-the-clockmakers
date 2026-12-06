// MIDNIGHT AT THE CLOCKMAKER'S — boot + loop.
// Play mode: a live game (click to play, requestAnimationFrame loop).
// Shot mode (?shot=cover|choice|map|ledger&seed=1): the sim stages the
// named shot from the real engine and draws one fixed frame, so a
// headless screenshot is deterministic.
import { VIEW, SEED } from './config.js';
import { createWorld } from './world.js';
import { draw } from './render.js';
import { makeUi, handleClick } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  canvas.style.width = `${VIEW.width * scale}px`;
  canvas.style.height = `${VIEW.height * scale}px`;
}

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || SEED) || SEED;
const shot = params.get('shot');
const world = createWorld(seed);
const ui = makeUi();

if (shot) {
  // Shot mode: stage, draw once at a fixed shimmer phase, stop.
  fitCanvas();
  const staged = stageShot(shot, world);
  Object.assign(ui, staged);
  draw(ctx, world, ui, 0.6);
  status.textContent = `Shot ${shot}, seed ${seed}: ${world.phase}, ${world.minutesLeft} minutes left, ${world.clues.length}/12 clues.`;
  document.title = `MIDNIGHT — shot ${shot} ready`;
} else {
  // Play mode: live loop + clicks.
  fitCanvas();
  window.addEventListener('resize', fitCanvas);
  canvas.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * VIEW.width;
    const y = ((event.clientY - rect.top) / rect.height) * VIEW.height;
    handleClick(world, ui, x, y);
    status.textContent = world.message;
  });
  const started = performance.now();
  function frame(now) {
    draw(ctx, world, ui, (now - started) / 1000);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
