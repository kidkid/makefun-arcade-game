// Ember Harvest — the game loop, the state machine wiring and the shot mode.
// Owns the canvas, the clock and the transitions between title, play, pause
// and game over; the world owns the rules and the renderer owns the drawing.
import { CONFIG } from './config.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { World } from './world.js';
import { Renderer } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = CONFIG.width;
canvas.height = CONFIG.height;

const sound = new SoundBank();
const world = new World(sound);
const input = new Input(canvas);
const renderer = new Renderer(canvas);

const params = new URLSearchParams(window.location.search);
const shotMode = applyShot(world, params);

// Exposed for playtesting and screenshots: score, lives, wave, state.
window.__ember = { world, input, sound };

function fitCanvas() {
  const scale = Math.min(window.innerWidth / CONFIG.width, window.innerHeight / CONFIG.height);
  canvas.style.width = `${Math.floor(CONFIG.width * scale)}px`;
  canvas.style.height = `${Math.floor(CONFIG.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

// --- state transitions -----------------------------------------------------

function onTitleKey() {
  if (input.wasPressed('Enter') || input.wasPressed(' ') || input.mouseDown) {
    sound.ensure();
    world.startGame();
    input.dashQueued = false;
  }
}

function onOverKey() {
  if (input.wasPressed('r') || input.wasPressed('Enter')) {
    sound.ensure();
    world.startGame();
    input.dashQueued = false;
  }
}

function onPausedKey() {
  if (input.wasPressed('p') || input.wasPressed('Escape')) {
    world.state = 'playing';
  }
  if (input.wasPressed('r')) {
    world.startGame();
  }
}

// --- the loop ---------------------------------------------------------------

let last = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  if (!shotMode) {
    if (world.state === 'title') onTitleKey();
    else if (world.state === 'over') onOverKey();
    else if (world.state === 'paused') onPausedKey();
    world.update(dt, input);
    input.endFrame();
  }
  renderer.draw(world);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
