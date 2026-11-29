// main.js — bootstrap and the session state machine:
//   title → turning → settling → breathing → rest
// One session, one slow puzzle, no score, no timer, no fail state.

import * as THREE from '../vendor/three.module.min.js';
import { mulberry32 } from './random.js';
import { createScene } from './scene.js';
import { createPuzzle } from './puzzle.js';
import { createDimming } from './dimming.js';
import { createSound } from './sound.js';
import { createBreathing } from './breathing.js';
import { applyShot, isShotMode } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? 7) || 7;
const rng = mulberry32(seed);

const canvas = document.getElementById('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;

const world = createScene(rng);
const puzzle = createPuzzle(world.scene);
const dimming = createDimming({ ...world, renderer });
const sound = createSound();
const breathing = createBreathing(world.scene, (inward) => sound.breathTone(inward));

// --- session state -----------------------------------------------------------
const session = {
  state: 'title', // title | turning | settling | breathing | rest
  startDiff: 2.1, // opening distance from home, in radians
  progress: 0,
  keys: { left: false, right: false },
};

const titleEl = document.getElementById('title');
const beginBtn = document.getElementById('begin');
const hintEl = document.getElementById('hint');
const goodnightEl = document.getElementById('goodnight');
const againBtn = document.getElementById('again');
const statusEl = document.getElementById('status');

function show(el) {
  el.classList.remove('hidden');
}
function hide(el) {
  el.classList.add('hidden');
}

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h, false);
  world.camera.aspect = w / h;
  world.camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

// --- opening -----------------------------------------------------------------
// The piece starts turned away from home by a seeded angle, so every session
// begins with a little turning to do.
puzzle.placeAt(-session.startDiff);
puzzle.update(0, 0);

function beginSession() {
  sound.start();
  hide(titleEl);
  show(hintEl);
  session.state = 'turning';
  if (statusEl) statusEl.textContent = 'The crescent turns. Drag slowly, or use the arrow keys.';
  window.setTimeout(() => hide(hintEl), 9000);
}

beginBtn.addEventListener('click', beginSession);

againBtn.addEventListener('click', () => {
  hide(goodnightEl);
  breathing.stop();
  session.progress = 0;
  session.startDiff = 1.6 + rng() * 0.9;
  puzzle.placeAt((rng() < 0.5 ? -1 : 1) * session.startDiff);
  session.state = 'turning';
  show(hintEl);
  window.setTimeout(() => hide(hintEl), 9000);
  if (statusEl) statusEl.textContent = 'A new quiet turn begins.';
});

// --- input: drag, or hold an arrow key --------------------------------------
let dragging = false;
let lastX = 0;

canvas.addEventListener('pointerdown', (e) => {
  if (session.state !== 'turning') return;
  dragging = true;
  lastX = e.clientX;
  canvas.classList.add('dragging');
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  if (!dragging || session.state !== 'turning') return;
  const dx = e.clientX - lastX;
  lastX = e.clientX;
  // Dragging right turns the piece clockwise; the target is eased toward, so
  // a fast flick can never make it spin.
  puzzle.state.targetAngle += dx * 0.0042;
});
function endDrag() {
  dragging = false;
  canvas.classList.remove('dragging');
}
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);

window.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') {
    session.keys.left = true;
    e.preventDefault();
  } else if (e.key === 'ArrowRight') {
    session.keys.right = true;
    e.preventDefault();
  } else if (e.key === 'Enter' && session.state === 'title') {
    beginSession();
  }
});
window.addEventListener('keyup', (e) => {
  if (e.key === 'ArrowLeft') session.keys.left = false;
  if (e.key === 'ArrowRight') session.keys.right = false;
});

// --- the loop ----------------------------------------------------------------
let lastNow = performance.now();
let elapsed = 0;
let frames = 0;

function tick(now) {
  requestAnimationFrame(tick);
  // Clamp dt to [0, 0.05]: the first frame's timestamp can precede the clock
  // this loop started from, and a negative dt would turn the piece the wrong way.
  const dt = Math.max(0, Math.min((now - lastNow) / 1000, 0.05));
  lastNow = now;
  frames += 1;

  if (session.state === 'turning') {
    // Held keys turn the piece at the same slow pace as a drag.
    if (session.keys.left) puzzle.state.targetAngle -= 0.5 * dt;
    if (session.keys.right) puzzle.state.targetAngle += 0.5 * dt;
    const dist = puzzle.distanceHome();
    session.progress = Math.max(0, Math.min(1, 1 - dist / session.startDiff));
    if (dist < 0.05) {
      session.state = 'settling';
      puzzle.beginSettle();
      sound.chime();
      puzzle.ripple();
      hide(hintEl);
      if (statusEl) statusEl.textContent = 'The crescent settles into the moon dial.';
    }
  } else if (session.state === 'settling') {
    session.progress = 1;
    if (puzzle.state.settling === 0) {
      session.state = 'breathing';
      breathing.start();
    }
  } else if (session.state === 'breathing') {
    breathing.update(dt);
    if (breathing.done) {
      session.state = 'rest';
      show(goodnightEl);
      if (statusEl) statusEl.textContent = 'Goodnight.';
    }
  } else if (session.state === 'rest') {
    dimming.holdDusk();
  }

  if (session.state !== 'rest') {
    dimming.update(session.state === 'breathing' ? 1 : session.progress, dt);
  }
  sound.setQuiet(session.state === 'breathing' || session.state === 'rest' ? 1 : session.progress);

  puzzle.update(dt, elapsed);
  world.update(dt, elapsed);
  renderer.render(world.scene, world.camera);

  // Deterministic screenshots: once the staged frame has rendered, say so.
  if (isShotMode() && frames === 3) {
    window.setTimeout(() => {
      window.__shotReady = true;
    }, 350);
  }
}

// In shot mode the staging module sets the session up directly; otherwise the
// title screen waits for Begin.
if (isShotMode()) {
  applyShot({ session, puzzle, breathing, dimming, sound, hide, show, titleEl, hintEl, goodnightEl });
  hide(titleEl);
  hide(hintEl);
}

// A small handle for automated checks (and for anyone curious in the console):
// the session state, the puzzle and the breathing cue, live.
window.__lullock = { session, puzzle, breathing, dimming, sound };

tick(performance.now());
