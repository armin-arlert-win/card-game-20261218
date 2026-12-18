// Small WebAudio synth beeps: no audio files, nothing fetched. A short
// blip for playing a card, a low thud for damage, a bright arpeggio for a
// win and a falling line for a loss. Silent until the player first
// interacts, so browsers never block it.
let context = null;

function audioContext() {
  if (!context) {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      context = new AudioContext();
    } catch {
      context = null;
    }
  }
  return context;
}

function tone(freq, when, length, type, volume) {
  const ctx = audioContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0, ctx.currentTime + when);
  gain.gain.linearRampToValueAtTime(volume, ctx.currentTime + when + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + when + length);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime + when);
  osc.stop(ctx.currentTime + when + length + 0.05);
}

export function playCardSound() {
  tone(520, 0, 0.12, 'triangle', 0.18);
  tone(780, 0.06, 0.1, 'triangle', 0.12);
}

export function damageSound() {
  tone(160, 0, 0.22, 'sawtooth', 0.16);
}

export function winSound() {
  [523, 659, 784, 1047].forEach((freq, i) => tone(freq, i * 0.09, 0.22, 'triangle', 0.18));
}

export function loseSound() {
  [392, 330, 262, 196].forEach((freq, i) => tone(freq, i * 0.11, 0.24, 'sine', 0.16));
}

export function clickSound() {
  tone(660, 0, 0.06, 'sine', 0.1);
}
