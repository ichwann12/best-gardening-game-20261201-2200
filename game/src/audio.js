// LUNAR PLOT — sound: tiny synthesised WebAudio blips, no audio files.
// Every sound is built from oscillators at play time, so the game ships
// with zero media files and zero network requests.

let ctx = null;
let muted = false;

function audioCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

/** One soft note: frequency, seconds long, triangle wave, gentle decay. */
function note(freq, seconds = 0.12, type = 'triangle', gain = 0.08, when = 0) {
  if (muted) return;
  const ac = audioCtx();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.05);
}

export const sfx = {
  plant() {
    note(330, 0.1, 'triangle', 0.07);
    note(494, 0.14, 'triangle', 0.05, 0.06);
  },
  water() {
    note(520, 0.09, 'sine', 0.06);
    note(392, 0.12, 'sine', 0.05, 0.07);
    note(262, 0.16, 'sine', 0.04, 0.14);
  },
  harvest() {
    note(523, 0.1, 'triangle', 0.08);
    note(659, 0.1, 'triangle', 0.08, 0.07);
    note(784, 0.18, 'triangle', 0.09, 0.14);
  },
  coin() {
    note(988, 0.08, 'square', 0.035);
    note(1319, 0.16, 'square', 0.03, 0.06);
  },
  shoo() {
    note(880, 0.06, 'sawtooth', 0.03);
    note(660, 0.1, 'sawtooth', 0.03, 0.05);
  },
  night() {
    note(196, 0.3, 'sine', 0.06);
    note(294, 0.3, 'sine', 0.05, 0.12);
    note(392, 0.4, 'sine', 0.04, 0.24);
  },
  error() {
    note(160, 0.14, 'square', 0.04);
  },
  win() {
    [523, 659, 784, 1047].forEach((f, i) => note(f, 0.22, 'triangle', 0.08, i * 0.11));
  },
};
