// scene.js — the night itself: a gradient sky dome, drifting stars, a soft moon,
// slow motes, and the moon dial the puzzle sits on. Everything here is lit and
// dimmed through the handles createScene returns.

import * as THREE from '../vendor/three.module.min.js';
import { range } from './random.js';

// A soft radial-gradient texture drawn on a canvas — no image file needed.
function dialTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.05, size / 2, size / 2, size * 0.5);
  g.addColorStop(0, '#f4eedd');
  g.addColorStop(0.45, '#ddd6bd');
  g.addColorStop(0.8, '#8d97c2');
  g.addColorStop(1, '#39406e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  // A few faint maria, like the face of a quiet moon.
  ctx.globalAlpha = 0.05;
  ctx.fillStyle = '#6d759e';
  for (const [x, y, r] of [[0.38, 0.42, 0.09], [0.6, 0.55, 0.12], [0.5, 0.3, 0.06], [0.66, 0.36, 0.05]]) {
    ctx.beginPath();
    ctx.arc(x * size, y * size, r * size, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createScene(rng) {
  const scene = new THREE.Scene();

  // --- sky dome: a gradient shader that deepens with the dimming uniform ---
  const skyUniforms = {
    uDim: { value: 0 },
    uTop: { value: new THREE.Color('#1c2452') },
    uHorizon: { value: new THREE.Color('#3d4a7d') },
    uBottom: { value: new THREE.Color('#070a1c') },
  };
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(48, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: skyUniforms,
      vertexShader: `
        varying vec3 vPos;
        void main() {
          vPos = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        uniform float uDim;
        uniform vec3 uTop;
        uniform vec3 uHorizon;
        uniform vec3 uBottom;
        varying vec3 vPos;
        void main() {
          float h = normalize(vPos).y; // -1 below, +1 above
          vec3 col = h > 0.0
            ? mix(uHorizon, uTop, pow(h, 0.7))
            : mix(uHorizon, uBottom, pow(-h, 0.6));
          col *= 1.0 - 0.62 * uDim; // the sky itself darkens as the session dims
          gl_FragColor = vec4(col, 1.0);
        }`,
    }),
  );
  scene.add(sky);

  // --- lights: cool moonlight from above, warm light from the dial ---
  const ambient = new THREE.AmbientLight(0x8a94c8, 0.55);
  scene.add(ambient);
  const moonLight = new THREE.DirectionalLight(0xdfe6ff, 1.15);
  moonLight.position.set(4, 6, 7);
  scene.add(moonLight);
  const dialLight = new THREE.PointLight(0xffe9b8, 12, 14, 1.6);
  dialLight.position.set(0, 0, 3.2);
  scene.add(dialLight);

  // --- stars: seeded points on a dome behind the dial, turning almost imperceptibly ---
  const starCount = 520;
  const starPos = new Float32Array(starCount * 3);
  const starCol = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = range(rng, 0, Math.PI * 2);
    const phi = range(rng, 0.12, Math.PI * 0.62); // upper dome, behind the dial
    const r = range(rng, 26, 42);
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi) - 4;
    starPos[i * 3 + 2] = -Math.abs(r * Math.sin(phi) * Math.sin(theta)) - 4;
    const tint = range(rng, 0.75, 1);
    const warm = rng() < 0.25;
    starCol[i * 3] = tint;
    starCol[i * 3 + 1] = tint * (warm ? 0.88 : 0.95);
    starCol[i * 3 + 2] = tint * (warm ? 0.75 : 1);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
  const starMat = new THREE.PointsMaterial({
    size: 0.14,
    sizeAttenuation: true,
    vertexColors: true,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
  });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  // The small moon, high and to the right, with a soft halo. Placed well clear
  // of the dial in screen space, so it is never hidden behind it.
  const moonGroup = new THREE.Group();
  const moon = new THREE.Mesh(
    new THREE.CircleGeometry(1.1, 48),
    new THREE.MeshBasicMaterial({ color: 0xf5efdd, fog: false }),
  );
  moonGroup.add(moon);
  const halo = new THREE.Mesh(
    new THREE.CircleGeometry(2.2, 48),
    new THREE.MeshBasicMaterial({ color: 0xf5efdd, transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }),
  );
  halo.position.z = -0.05;
  moonGroup.add(halo);
  moonGroup.position.set(8.5, 5.0, -18);
  scene.add(moonGroup);

  // --- the moon dial: a large soft disc the crescent settles into ---
  const dial = new THREE.Mesh(
    new THREE.CircleGeometry(2.75, 72),
    new THREE.MeshStandardMaterial({ map: dialTexture(), roughness: 0.85, metalness: 0 }),
  );
  dial.position.z = 0;
  scene.add(dial);
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(2.75, 0.045, 12, 96),
    new THREE.MeshBasicMaterial({ color: 0xd8c9a3, transparent: true, opacity: 0.75 }),
  );
  scene.add(rim);
  // A faint outer glow ring around the dial.
  const rimGlow = new THREE.Mesh(
    new THREE.TorusGeometry(2.95, 0.09, 12, 96),
    new THREE.MeshBasicMaterial({ color: 0x9fb0e0, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  scene.add(rimGlow);

  // --- slow drifting motes, like dust in moonlight ---
  const moteCount = 70;
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = range(rng, -7, 7);
    motePos[i * 3 + 1] = range(rng, -4, 4.5);
    motePos[i * 3 + 2] = range(rng, -3, 2);
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({
    size: 0.05,
    color: 0xd8c9a3,
    transparent: true,
    opacity: 0.5,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  scene.add(motes);

  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 120);
  camera.position.set(0, 0.35, 10.5);
  camera.lookAt(0, 0, 0);

  return {
    scene,
    camera,
    // Handles the dimming curve drives; each is a plain number the curve sets.
    lights: { ambient, moonLight, dialLight },
    starMat,
    moteMat,
    skyUniforms,
    moonGroup,
    dial,
    update(dt, time) {
      stars.rotation.y = time * 0.004; // the sky turns slower than a breath
      moonGroup.position.y = 5.0 + Math.sin(time * 0.05) * 0.05;
      motes.rotation.y = time * 0.006;
      const p = moteGeo.attributes.position;
      for (let i = 0; i < moteCount; i++) {
        let y = p.getY(i) + dt * 0.05;
        if (y > 4.6) y = -4.2;
        p.setY(i, y);
      }
      p.needsUpdate = true;
    },
  };
}
