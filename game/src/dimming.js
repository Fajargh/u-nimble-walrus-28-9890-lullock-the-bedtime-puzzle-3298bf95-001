// The dimming: as rings settle, the light falls and the sound quiets, smoothly and
// never in a jump. The level is a single number, 1 at full light down to the dim at
// rest, and every part of the scene reads it: sky, moon, motes, text and audio.
import {
  DIM_AT_REST,
  DIM_PER_SETTLED_RING,
  PHASE_BREATHING,
  PHASE_GOODNIGHT,
  QUIET_GAIN,
} from './config.js';
import { settledCount } from './world.js';

/** The target light level for the world's state right now. */
export function targetDimLevel(world) {
  if (world.phase === PHASE_GOODNIGHT) return DIM_AT_REST;
  const level = 1 - DIM_PER_SETTLED_RING * settledCount(world);
  if (world.phase === PHASE_BREATHING) return Math.min(level, DIM_AT_REST + 0.12);
  return level;
}

/** A dimming that chases its target slowly, so no frame ever jumps darker. */
export function createDimming() {
  return { level: 1, target: 1 };
}

/** Ease the dimming toward its target; call once a step. */
export function stepDimming(dimming, world, dt) {
  dimming.target = targetDimLevel(world);
  const rate = 0.25;
  dimming.level += (dimming.target - dimming.level) * Math.min(1, rate * dt);
  return dimming.level;
}

/** The audio gain that belongs to a light level: quiet follows dim, gently. */
export function gainForDimLevel(level) {
  return QUIET_GAIN * (0.35 + 0.65 * level);
}

/** A short line that says how far the night has dimmed, for the footer. */
export function dimmingLine(world) {
  const settled = settledCount(world);
  if (world.phase === PHASE_GOODNIGHT) return 'the night is dim now · rest well';
  if (world.phase === PHASE_BREATHING) return 'the room is dim and quiet · breathe with the moon';
  if (settled === 0) return 'turn a ring until its lights rest on the stars';
  if (settled === 1) return 'one ring settled · the light softens';
  return 'two rings settled · the room grows dimmer and quieter';
}
