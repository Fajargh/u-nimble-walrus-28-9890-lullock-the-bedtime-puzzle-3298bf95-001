// The closing breath: after the last ring settles, the moon swells and shrinks with
// slow breaths — four seconds in, six seconds out, four breaths — and then the night
// says good night. The words are the whole cue: nothing counts, nothing rushes.
import {
  BREATH_COUNT,
  BREATH_IN_SECONDS,
  BREATH_OUT_SECONDS,
  PHASE_BREATHING,
  PHASE_GOODNIGHT,
} from './config.js';
import { breathFullness, breathPhase } from './world.js';

/** The word the breathing cue shows right now: in, out, or the closing rest. */
export function breathWord(world) {
  if (world.phase === PHASE_GOODNIGHT) return 'good night';
  if (world.phase !== PHASE_BREATHING) return '';
  return breathPhase(world) === 'in' ? 'breathe in' : 'breathe out';
}

/** The small line under the breath word: which breath this is, out of four. */
export function breathCountLine(world) {
  if (world.phase === PHASE_GOODNIGHT) return 'the puzzle is done · sleep well';
  if (world.phase !== PHASE_BREATHING) return '';
  return `breath ${Math.min(world.breathIndex + 1, BREATH_COUNT)} of ${BREATH_COUNT} · in for ${BREATH_IN_SECONDS}, out for ${BREATH_OUT_SECONDS}`;
}

/** How wide the moon's halo should swell with the breath, 0 at rest to 1 at full. */
export function breathSwell(world) {
  if (world.phase === PHASE_GOODNIGHT) return 0.25;
  if (world.phase !== PHASE_BREATHING) return 0;
  return breathFullness(world);
}
