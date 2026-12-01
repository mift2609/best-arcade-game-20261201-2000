// Lumen Drift — all sound is synthesized with WebAudio: no audio files, no network.
// Every effect is a short oscillator or filtered-noise envelope built on the fly.
export function createAudio() {
  let context = null;
  let muted = false;
  let master = null;

  function ensure() {
    if (context) return context;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = 0.22;
    master.connect(context.destination);
    return context;
  }

  /** Resume the context after a user gesture (browsers block audio before one). */
  function unlock() {
    const ctx = ensure();
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx || !master) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function noise(dur, vol, cutoff) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx || !master) return;
    const now = ctx.currentTime;
    const length = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(now);
  }

  const pentatonic = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

  return {
    unlock,
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    /** Collect blip: pitch climbs the pentatonic ladder with the combo. */
    collect(combo) {
      const step = Math.min(pentatonic.length - 1, Math.max(0, combo - 1));
      tone(pentatonic[step], 0.16, 'sine', 0.5, pentatonic[step] * 1.5);
      tone(pentatonic[step] * 2, 0.1, 'triangle', 0.18);
    },
    /** A shard hit: low thud plus a burst of noise. */
    hit() {
      tone(140, 0.3, 'sawtooth', 0.5, 55);
      noise(0.25, 0.4, 900);
    },
    /** Wave-up fanfare: three quick rising notes. */
    waveUp() {
      [440, 554.37, 659.25].forEach((freq, i) => {
        setTimeout(() => tone(freq, 0.18, 'triangle', 0.4), i * 90);
      });
    },
    /** Heart pickup: warm major arpeggio. */
    heart() {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        setTimeout(() => tone(freq, 0.22, 'sine', 0.45), i * 70);
      });
    },
    start() {
      [392, 523.25, 659.25].forEach((freq, i) => {
        setTimeout(() => tone(freq, 0.16, 'triangle', 0.4), i * 80);
      });
    },
    /** Game over: a slow descending line. */
    gameOver() {
      [392, 329.63, 261.63, 196].forEach((freq, i) => {
        setTimeout(() => tone(freq, 0.34, 'sine', 0.45), i * 180);
      });
    },
  };
}
