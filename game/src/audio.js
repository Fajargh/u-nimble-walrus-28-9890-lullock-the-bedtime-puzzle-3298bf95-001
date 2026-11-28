// The sound of Lullock: a soft pad that never startles, and one gentle chime each
// time a ring settles. Everything is made in code with WebAudio oscillators — there
// are no audio files — and the gain follows the dimming, so the night quiets as it
// darkens. Sound starts only after the first touch or key, so the page never
// autoplay-blocks, and a quiet toggle (M) lets the player hush it entirely.
import { gainForDimLevel } from './dimming.js';

/** Build the audio voice; nothing sounds until `begin()` runs on an interaction. */
export function createAudio() {
  return {
    context: null,
    padGain: null,
    master: null,
    started: false,
    muted: false,
  };
}

/** Start the pad on the player's first interaction. Safe to call more than once. */
export function beginAudio(audio) {
  if (audio.started) return;
  try {
    const context = new (window.AudioContext || window.webkitAudioContext)();
    const master = context.createGain();
    master.gain.value = 0;
    master.connect(context.destination);
    const padGain = context.createGain();
    padGain.gain.value = 0.5;
    padGain.connect(master);
    // Two slow sine voices a fifth apart, through a low filter, breathing slowly.
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    filter.connect(padGain);
    for (const frequency of [110, 164.81, 220]) {
      const voice = context.createOscillator();
      voice.type = 'sine';
      voice.frequency.value = frequency;
      voice.detune.value = (frequency === 164.81 ? 3 : -2);
      voice.connect(filter);
      voice.start();
    }
    const swell = context.createOscillator();
    swell.type = 'sine';
    swell.frequency.value = 0.05;
    const swellGain = context.createGain();
    swellGain.gain.value = 0.12;
    swell.connect(swellGain);
    swellGain.connect(padGain.gain);
    swell.start();
    audio.context = context;
    audio.padGain = padGain;
    audio.master = master;
    audio.started = true;
  } catch {
    // No audio device, or the browser refused: the game stays silent, and plays on.
    audio.started = false;
  }
}

/** Follow the dimming: the pad's master gain eases toward the level's gain. */
export function stepAudio(audio, dimLevel, dt) {
  if (!audio.started || !audio.context || !audio.master) return;
  const target = audio.muted ? 0 : gainForDimLevel(dimLevel) * 0.5;
  const now = audio.context.currentTime;
  audio.master.gain.setTargetAtTime(target, now, Math.max(0.1, dt * 4));
}

/** One soft chime when a ring settles: a high sine that fades out over seconds. */
export function chimeAudio(audio) {
  if (!audio.started || !audio.context || !audio.master) return;
  const context = audio.context;
  const now = context.currentTime;
  const gain = context.createGain();
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(0.22, now + 0.4);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);
  gain.connect(audio.master);
  for (const [frequency, when] of [[523.25, 0], [783.99, 0.35]]) {
    const voice = context.createOscillator();
    voice.type = 'sine';
    voice.frequency.value = frequency;
    voice.connect(gain);
    voice.start(now + when);
    voice.stop(now + when + 3.4);
  }
}

/** Hush or unhush the pad; returns the new muted state. */
export function toggleMuted(audio) {
  audio.muted = !audio.muted;
  return audio.muted;
}
