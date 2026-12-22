// Tiny WebAudio sound kit: every noise is an oscillator, no audio files.
// The engine hum tracks speed, pickups chirp, boosts whoosh up, hits thud.
// Audio only starts after the first user gesture, as browsers require.

export function createAudio() {
  let ctx = null, engineOsc = null, engineGain = null, muted = false;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 620;
    engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
    engineOsc.start();
    return true;
  }

  function blip(freqA, freqB, seconds, type = 'square', volume = 0.08) {
    if (muted || !ensure()) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqA, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqB), t + seconds);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t); osc.stop(t + seconds + 0.02);
  }

  return {
    unlock() { if (!muted) ensure(); },
    toggleMute() {
      muted = !muted;
      if (engineGain) engineGain.gain.value = 0;
      return muted;
    },
    get muted() { return muted; },
    engine(speedRatio, boosting) {
      if (!ctx || muted) return;
      const t = ctx.currentTime;
      engineOsc.frequency.setTargetAtTime(55 + speedRatio * 165 + (boosting ? 40 : 0), t, 0.06);
      engineGain.gain.setTargetAtTime(speedRatio > 0.02 ? 0.028 : 0.012, t, 0.09);
    },
    pickup() { blip(880, 1560, 0.16, 'square', 0.07); },
    boost() { blip(220, 980, 0.42, 'sawtooth', 0.09); },
    driftTier(tier) { blip(tier > 1 ? 1240 : 920, tier > 1 ? 1860 : 1320, 0.14, 'triangle', 0.08); },
    hit() { blip(180, 55, 0.34, 'triangle', 0.14); },
    shieldPop() { blip(620, 1240, 0.2, 'sine', 0.1); },
    count(final) { blip(final ? 1046 : 523, final ? 1046 : 523, final ? 0.5 : 0.22, 'square', 0.09); },
    fanfare() { [523, 659, 784, 1046].forEach((f, i) =>
      setTimeout(() => blip(f, f, 0.34, 'triangle', 0.1), i * 150)); },
  };
}
