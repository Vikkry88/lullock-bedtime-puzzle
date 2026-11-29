// breathing.js — the closing cue. After the piece settles, a soft ring of light
// breathes: it expands for ~4 s ("breathe in…"), holds briefly, contracts for
// ~6 s ("breathe out…"). Three slow breaths, then "Goodnight." and the session rests.

import * as THREE from '../vendor/three.module.min.js';

const BREATHS = 3;
const IN_SECONDS = 4;
const HOLD_SECONDS = 1;
const OUT_SECONDS = 6;

export function createBreathing(scene, onBreathTone) {
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1.45, 1.52, 96),
    new THREE.MeshBasicMaterial({ color: 0xffe9b8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
  );
  ring.position.z = 0.7;
  scene.add(ring);
  // A second, fainter ring trailing a little behind the first.
  const echo = new THREE.Mesh(
    new THREE.RingGeometry(1.47, 1.52, 96),
    new THREE.MeshBasicMaterial({ color: 0x9fb0e0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
  );
  echo.position.z = 0.68;
  scene.add(echo);

  const el = document.getElementById('breath');
  const state = {
    active: false,
    t: 0, // seconds into the whole breathing sequence
    phase: '',
    done: false,
  };
  const CYCLE = IN_SECONDS + HOLD_SECONDS + OUT_SECONDS;

  function phaseAt(t) {
    const within = t % CYCLE;
    if (within < IN_SECONDS) return { name: 'in', local: within / IN_SECONDS, text: 'breathe in…' };
    if (within < IN_SECONDS + HOLD_SECONDS) return { name: 'hold', local: 0, text: 'breathe in…' };
    return { name: 'out', local: (within - IN_SECONDS - HOLD_SECONDS) / OUT_SECONDS, text: 'breathe out…' };
  }

  return {
    get active() {
      return state.active;
    },
    get done() {
      return state.done;
    },
    // For deterministic screenshots: jump straight into a breath phase.
    stage(phase, local) {
      state.active = true;
      state.done = false;
      const breathIndex = 0;
      if (phase === 'in') state.t = breathIndex * CYCLE + local * IN_SECONDS;
      else if (phase === 'hold') state.t = breathIndex * CYCLE + IN_SECONDS + 0.2;
      else state.t = breathIndex * CYCLE + IN_SECONDS + HOLD_SECONDS + local * OUT_SECONDS;
      this.update(0);
    },
    start() {
      state.active = true;
      state.t = 0;
      state.phase = '';
      state.done = false;
      if (el) {
        el.textContent = 'breathe in…';
        el.classList.remove('hidden');
      }
    },
    stop() {
      state.active = false;
      ring.material.opacity = 0;
      echo.material.opacity = 0;
      if (el) el.classList.add('hidden');
    },
    update(dt) {
      if (!state.active || state.done) return;
      const prevPhase = state.phase;
      state.t += dt;
      const breathIndex = Math.floor(state.t / CYCLE);
      if (breathIndex >= BREATHS) {
        state.done = true;
        state.active = false;
        ring.material.opacity = 0;
        echo.material.opacity = 0;
        if (el) el.classList.add('hidden');
        return;
      }
      const phase = phaseAt(state.t);
      state.phase = phase.name;
      // Mark each new phase with a faint tone (only while sound is running).
      if (phase.name !== prevPhase && onBreathTone && (phase.name === 'in' || phase.name === 'out')) {
        onBreathTone(phase.name === 'in');
      }
      if (el && el.textContent !== phase.text) el.textContent = phase.text;
      // The ring: small at rest, wide at the top of the breath.
      let scale;
      if (phase.name === 'in') scale = 0.55 + 0.6 * (1 - Math.cos((phase.local * Math.PI) / 2)) / 1;
      else if (phase.name === 'hold') scale = 1.15;
      else scale = 1.15 - 0.6 * (1 - Math.cos((phase.local * Math.PI) / 2));
      const target = 0.55 + 0.6 * ((scale - 0.55) / 0.6);
      ring.scale.setScalar(target);
      echo.scale.setScalar(Math.max(0.55, target - 0.18));
      ring.material.opacity = 0.7;
      echo.material.opacity = 0.3;
    },
  };
}
