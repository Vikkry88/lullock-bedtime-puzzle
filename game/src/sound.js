// sound.js — WebAudio only, no audio files. A soft pad (two detuned sines over a
// low-passed wash of noise, like distant wind) that quiets on the same curve as
// the dimming, one soft chime when the piece settles, and a faint tone that
// marks each breath. Nothing starts before the Begin click (a user gesture).

export function createSound() {
  let ctx = null;
  let master = null;
  let padGain = null;
  let started = false;

  // Two seconds of brown-ish noise, looped through a low-pass filter.
  function noiseBuffer(audioCtx) {
    const len = audioCtx.sampleRate * 2;
    const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02; // leaky integrator: soft, low rumble
      data[i] = last * 3.2;
    }
    return buf;
  }

  function startPad() {
    // Two detuned sines, a fifth apart, breathing very slowly.
    const oscA = ctx.createOscillator();
    oscA.type = 'sine';
    oscA.frequency.value = 110;
    const oscB = ctx.createOscillator();
    oscB.type = 'sine';
    oscB.frequency.value = 164.81;
    oscB.detune.value = 4;
    const oscC = ctx.createOscillator();
    oscC.type = 'sine';
    oscC.frequency.value = 220;
    oscC.detune.value = -3;

    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 620;
    padFilter.Q.value = 0.4;

    padGain = ctx.createGain();
    padGain.gain.value = 0;
    padGain.gain.linearRampToValueAtTime(0.16, ctx.currentTime + 3);

    // The wind: looped noise, low-passed, barely there.
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer(ctx);
    noise.loop = true;
    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'lowpass';
    noiseFilter.frequency.value = 320;
    const noiseGain = ctx.createGain();
    noiseGain.gain.value = 0.05;

    oscA.connect(padFilter);
    oscB.connect(padFilter);
    oscC.connect(padFilter);
    padFilter.connect(padGain);
    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(padGain);
    padGain.connect(master);

    // A slow swell on the pad, like a tide, every ~24 seconds.
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 1 / 24;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.04;
    lfo.connect(lfoGain);
    lfoGain.connect(padGain.gain);

    oscA.start();
    oscB.start();
    oscC.start();
    noise.start();
    lfo.start();
  }

  return {
    // Call from the Begin click. Safe to call twice.
    start() {
      if (started) return;
      started = true;
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = 0.9;
      master.connect(ctx.destination);
      startPad();
    },
    get ready() {
      return started;
    },
    // Quiet the pad on the same curve as the dimming: progress 0 → full, 1 → a whisper.
    setQuiet(progress) {
      if (!padGain || !ctx) return;
      const target = 0.16 * (1 - 0.72 * Math.max(0, Math.min(1, progress)));
      padGain.gain.setTargetAtTime(target, ctx.currentTime, 0.8);
    },
    // One soft chime: two high sines that bloom and decay over four seconds.
    chime() {
      if (!ctx || !master) return;
      const t = ctx.currentTime;
      for (const [freq, vol] of [[880, 0.16], [1318.5, 0.08], [1760, 0.04]]) {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.05);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 4);
        osc.connect(g);
        g.connect(master);
        osc.start(t);
        osc.stop(t + 4.2);
      }
    },
    // A faint tone marking a breath: a slow swell in, then away.
    breathTone(inward) {
      if (!ctx || !master) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = inward ? 523.25 : 392;
      const g = ctx.createGain();
      const dur = inward ? 4 : 6;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.05, t + dur * 0.4);
      g.gain.linearRampToValueAtTime(0, t + dur);
      osc.connect(g);
      g.connect(master);
      osc.start(t);
      osc.stop(t + dur + 0.1);
    },
  };
}
