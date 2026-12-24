// audio.js — tiny WebAudio synth: pickups, quest fanfare, footsteps, bike engine.
// No audio files; everything is oscillators. Starts on first user gesture.
let ctx = null, master = null, engineOsc = null, engineGain = null;
export const audioState = { muted: false };

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
  } catch { ctx = null; }
}
export function toggleMute() {
  audioState.muted = !audioState.muted;
  if (master) master.gain.value = audioState.muted ? 0 : 0.5;
  return audioState.muted;
}
function tone(freq, dur, type = 'sine', vol = 0.22, when = 0, slideTo = null) {
  if (!ctx || audioState.muted) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g); g.connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}
export const sfxPickup = () => { tone(880, 0.12, 'triangle', 0.25); tone(1318, 0.18, 'triangle', 0.22, 0.08); };
export const sfxQuest = () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.28, 'triangle', 0.26, i * 0.11));
export const sfxWin = () => [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone(f, 0.4, 'triangle', 0.28, i * 0.15));
export const sfxStep = () => tone(140 + Math.random() * 40, 0.05, 'sine', 0.05);
export const sfxMount = () => tone(220, 0.2, 'square', 0.12, 0, 440);
export const sfxBump = () => tone(110, 0.09, 'sine', 0.12);

// Continuous putt-putt while riding; pitch follows speed.
export function setEngine(on, speedRatio = 0) {
  if (!ctx) return;
  if (on && !engineOsc) {
    engineOsc = ctx.createOscillator(); engineGain = ctx.createGain();
    engineOsc.type = 'sawtooth'; engineGain.gain.value = 0.045;
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 620;
    engineOsc.connect(filter); filter.connect(engineGain); engineGain.connect(master);
    engineOsc.start();
  }
  if (engineOsc) {
    engineOsc.frequency.value = 58 + speedRatio * 95;
    engineGain.gain.value = on && !audioState.muted ? 0.045 : 0;
    if (!on) { try { engineOsc.stop(); } catch { /* already stopped */ } engineOsc = null; engineGain = null; }
  }
}
