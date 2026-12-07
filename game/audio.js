// audio.js — tiny synthesized blips, no audio files. The context is created
// lazily on the first user gesture, so it never blocks loading.

let ctx = null;

export function ensureAudio() {
  if (ctx) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  } catch {
    ctx = null;
  }
}

function blip(freq, dur, type = 'sine', gain = 0.08) {
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  } catch {
    // Audio is decoration; a failure never breaks the game.
  }
}

export function playScanStart() {
  blip(660, 0.12, 'sine', 0.06);
}

export function playDiscovery() {
  blip(523, 0.14, 'sine', 0.09);
  setTimeout(() => blip(659, 0.14, 'sine', 0.09), 110);
  setTimeout(() => blip(784, 0.22, 'sine', 0.09), 220);
}

export function playThud() {
  blip(120, 0.12, 'triangle', 0.1);
}

export function playWin() {
  [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => blip(f, 0.25, 'sine', 0.09), i * 130));
}
