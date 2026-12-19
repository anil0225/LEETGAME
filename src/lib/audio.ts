// Synthesized Web Audio SFX — zero external audio assets required
let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.08,
  delay = 0,
  endFreq?: number
) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

function playNoiseBurst(duration: number, gainPeak = 0.08, delay = 0) {
  const ctx = getCtx();
  if (!ctx) return;
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * duration);
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (length * 0.35));
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(650, ctx.currentTime + delay);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(gainPeak, ctx.currentTime + delay);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + delay + duration);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(ctx.currentTime + delay);
}

export const sfx = {
  click(enabled: boolean) {
    if (!enabled) return;
    playTone(540, 0.055, 'triangle', 0.045, 0, 720);
  },
  step(enabled: boolean) {
    if (!enabled) return;
    playTone(420, 0.07, 'sine', 0.05, 0, 520);
  },
  laserCast(enabled: boolean) {
    if (!enabled) return;
    playTone(880, 0.14, 'sawtooth', 0.05, 0, 260);
    playTone(1320, 0.1, 'triangle', 0.04, 0.02, 520);
  },
  comboUp(enabled: boolean, combo: number) {
    if (!enabled) return;
    const base = 440 * Math.pow(1.06, Math.min(combo, 16));
    playTone(base, 0.11, 'triangle', 0.065, 0, base * 1.25);
    playTone(base * 1.5, 0.14, 'sine', 0.05, 0.05);
  },
  error(enabled: boolean) {
    if (!enabled) return;
    playTone(210, 0.14, 'sawtooth', 0.055, 0, 110);
    playTone(150, 0.18, 'sawtooth', 0.05, 0.07, 90);
  },
  shieldBreak(enabled: boolean) {
    if (!enabled) return;
    playNoiseBurst(0.18, 0.09, 0);
    playTone(440, 0.14, 'triangle', 0.075, 0, 740);
    playTone(740, 0.18, 'sine', 0.07, 0.06, 1100);
  },
  explosion(enabled: boolean) {
    if (!enabled) return;
    playNoiseBurst(0.38, 0.12, 0);
    playTone(160, 0.34, 'sawtooth', 0.09, 0, 42);
  },
  victory(enabled: boolean) {
    if (!enabled) return;
    playNoiseBurst(0.25, 0.08, 0);
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, idx) => {
      playTone(n, 0.26, 'triangle', 0.07, idx * 0.085);
    });
  },
  nuance(enabled: boolean) {
    if (!enabled) return;
    playTone(587.33, 0.11, 'sine', 0.055, 0);
    playTone(880, 0.18, 'sine', 0.055, 0.08);
  },
};
