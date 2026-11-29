// dimming.js — the dim curve. Progress runs 0 → 1 as the crescent nears home;
// the displayed dim chases it slowly, so light and sound never jump. Every
// number here is a smooth interpolation between a brighter opening and a deep dusk.

export function createDimming(handles) {
  const { lights, starMat, moteMat, skyUniforms } = handles;
  const state = { dim: 0 }; // the displayed dim, eased toward the target
  const vignette = document.getElementById('vignette');
  const renderer = handles.renderer;

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }
  // A gentle ease so the first steps of dimming are barely felt.
  function ease(p) {
    return p * p * (3 - 2 * p);
  }

  return {
    get dim() {
      return state.dim;
    },
    // progress: 0 at the start, 1 when the piece is home. dt in seconds.
    update(progress, dt) {
      const target = Math.max(0, Math.min(1, progress));
      // Chase the target at ~0.35 per second: a slow fade, never a step.
      const rate = 1 - Math.exp(-dt * 1.1);
      state.dim += (target - state.dim) * rate;
      const d = ease(state.dim);
      renderer.toneMappingExposure = lerp(1.18, 0.5, d);
      lights.ambient.intensity = lerp(0.55, 0.16, d);
      lights.moonLight.intensity = lerp(1.15, 0.4, d);
      lights.dialLight.intensity = lerp(12, 4.5, d);
      starMat.opacity = lerp(0.95, 0.5, d);
      moteMat.opacity = lerp(0.5, 0.22, d);
      skyUniforms.uDim.value = d;
      if (vignette) vignette.style.opacity = String(lerp(0, 0.85, d));
    },
    // Used by the breathing phase: hold the room at full dusk.
    holdDusk() {
      this.update(1, 1);
    },
  };
}
