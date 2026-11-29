// puzzle.js — the crescent piece and its socket: how the piece turns, how it
// knows it is home, and how it settles in with a soft ripple of light.

import * as THREE from '../vendor/three.module.min.js';

// The crescent is the outer disc minus an offset inner disc. The two circles meet
// at x = 0.5333, y = ±0.8459; the outer arc sweeps the long way round through
// 180°, and the inner arc comes back through 180° on the other side.
export function crescentShape() {
  const outerAngle = Math.atan2(0.84591, 0.53333); // ~57.8°
  const innerAngle = Math.atan2(0.84591, 0.08333); // ~84.4°
  const shape = new THREE.Shape();
  shape.absarc(0, 0, 1.0, outerAngle, -outerAngle, false);
  shape.absarc(0.45, 0, 0.85, -innerAngle, innerAngle, true);
  return shape;
}

function crescentGeometry(depth) {
  const geo = new THREE.ExtrudeGeometry(crescentShape(), {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.045,
    bevelSegments: 3,
    curveSegments: 64,
  });
  geo.translate(0, 0, -depth / 2);
  geo.computeVertexNormals();
  return geo;
}

export function createPuzzle(scene) {
  // The socket: the same crescent, dark and shallow, resting on the dial face,
  // sized to match the piece (the piece is the same shape scaled 1.55), with a
  // faint glowing guide outline just larger than the piece.
  const socket = new THREE.Mesh(
    new THREE.ShapeGeometry(crescentShape(), 64),
    new THREE.MeshStandardMaterial({ color: 0x232c55, roughness: 0.9 }),
  );
  socket.scale.setScalar(1.57);
  socket.position.z = 0.03;
  scene.add(socket);
  const guide = new THREE.Mesh(
    new THREE.ShapeGeometry(crescentShape(), 64),
    new THREE.MeshBasicMaterial({ color: 0x9fb0e0, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  guide.scale.setScalar(1.64);
  guide.position.z = 0.02;
  scene.add(guide);

  // The piece: an extruded crescent with a soft warm edge, floating above the dial.
  const piece = new THREE.Mesh(
    crescentGeometry(0.34),
    new THREE.MeshStandardMaterial({
      color: 0xf2e9d0,
      emissive: 0xffdf9e,
      emissiveIntensity: 0.35,
      roughness: 0.35,
      metalness: 0.05,
    }),
  );
  piece.scale.setScalar(1.55);
  scene.add(piece);

  // A warm halo behind the piece, so it glows against the night.
  const halo = new THREE.Mesh(
    new THREE.CircleGeometry(1.85, 48),
    new THREE.MeshBasicMaterial({ color: 0xffe9b8, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  scene.add(halo);

  // The settle ripple: a ring that blooms once when the piece comes home.
  const ripple = new THREE.Mesh(
    new THREE.RingGeometry(0.96, 1.0, 72),
    new THREE.MeshBasicMaterial({ color: 0xffe9b8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
  );
  ripple.position.z = 0.12;
  scene.add(ripple);

  const FLOAT_Z = 1.25;
  const HOME_Z = 0.28;
  const state = {
    angle: 0,
    targetAngle: 0,
    z: FLOAT_Z,
    settling: 0, // 0 = not settling, otherwise seconds into the settle
    settleFromAngle: 0,
    settleFromZ: FLOAT_Z,
    rippleT: -1,
  };

  // Wrap an angle to (-π, π] so "how far from home" is always the short way.
  function wrap(a) {
    return Math.atan2(Math.sin(a), Math.cos(a));
  }

  return {
    piece,
    state,
    // The opening angle: far enough that the session takes a little while.
    placeAt(angle) {
      state.angle = angle;
      state.targetAngle = angle;
      state.z = FLOAT_Z;
      state.settling = 0;
      state.rippleT = -1;
      piece.rotation.z = angle;
      piece.position.z = FLOAT_Z;
      piece.position.x = 0;
      piece.position.y = 0;
      halo.position.set(0, 0, FLOAT_Z - 0.4);
      ripple.material.opacity = 0;
    },
    // How far the piece still is from home, in radians.
    distanceHome() {
      return Math.abs(wrap(state.angle));
    },
    beginSettle() {
      state.settling = 0.0001;
      state.settleFromAngle = state.angle;
      state.settleFromZ = state.z;
    },
    update(dt, time) {
      if (state.settling > 0) {
        // Ease down into the socket over ~1.4 s, never snapping.
        state.settling += dt;
        const t = Math.min(1, state.settling / 1.4);
        const e = 1 - Math.pow(1 - t, 3);
        const a0 = state.settleFromAngle;
        state.angle = a0 + (wrap(0 - a0)) * e;
        state.z = state.settleFromZ + (HOME_Z - state.settleFromZ) * e;
        if (t >= 1) state.settling = 0;
      } else {
        // Turn toward the target, capped at a slow angular speed: it can never spin fast.
        const MAX_SPEED = 0.42; // radians per second — a slow, sleepy turn
        const diff = wrap(state.targetAngle - state.angle);
        const step = Math.max(-MAX_SPEED * dt, Math.min(MAX_SPEED * dt, diff));
        state.angle += step;
      }
      piece.rotation.z = state.angle;
      // A gentle bob while it floats, gone once it is home.
      const settled = state.z <= HOME_Z + 0.01;
      const bob = settled ? 0 : Math.sin(time * 0.7) * 0.06;
      piece.position.z = state.z + bob;
      piece.position.y = settled ? 0 : Math.sin(time * 0.45) * 0.04;
      halo.position.set(piece.position.x, piece.position.y, piece.position.z - 0.4);
      halo.material.opacity = 0.1 + 0.03 * Math.sin(time * 0.7);
      guide.material.opacity = 0.18 + 0.08 * Math.sin(time * 0.5);
      // The ripple blooms and fades over two slow seconds.
      if (state.rippleT >= 0) {
        state.rippleT += dt;
        const t = state.rippleT / 2;
        if (t >= 1) {
          state.rippleT = -1;
          ripple.material.opacity = 0;
        } else {
          const s = 1 + t * 2.6;
          ripple.scale.setScalar(s);
          ripple.material.opacity = 0.5 * (1 - t);
        }
      }
    },
    ripple() {
      state.rippleT = 0;
    },
  };
}
