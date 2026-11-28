// The puzzle itself: three concentric rings of glowing motes turning slowly around
// a moon. Each ring has a hidden target turn; when its motes rest on the fixed guide
// stars it settles with a soft chime, and the night grows a little dimmer and quieter.
// There is no way to lose: a ring that drifts off target simply waits to be turned back.
import {
  ALIGN_DEGREES,
  BREATH_COUNT,
  BREATH_IN_SECONDS,
  BREATH_OUT_SECONDS,
  MOON_RADIUS,
  PHASE_BREATHING,
  PHASE_GOODNIGHT,
  PHASE_TURNING,
  RING_MOTES,
  RING_RADII,
  SETTLE_DWELL_SECONDS,
  SNAP_EASE_PER_SECOND,
} from './config.js';

export const EVENT_SETTLED = 1;
export const EVENT_BREATHING = 2;
export const EVENT_GOODNIGHT = 4;

const TAU = Math.PI * 2;
const DEG = Math.PI / 180;

/** The signed shortest turn from `from` to `to`, in radians, in (-PI, PI]. */
export function turnDifference(from, to) {
  let delta = (to - from) % TAU;
  if (delta > Math.PI) delta -= TAU;
  if (delta <= -Math.PI) delta += TAU;
  return delta;
}

/** One ring: its motes, its target turn, and whether it has settled. */
function createRing(random, index) {
  const motes = [];
  const count = RING_MOTES[index];
  for (let i = 0; i < count; i += 1) {
    motes.push((i / count) * TAU + random.range(-0.06, 0.06));
  }
  return {
    index,
    radius: RING_RADII[index],
    motes,
    // The turn that lays every mote on a guide star. Kept away from 0 so the
    // opening frame always asks for a real, gentle turn.
    target: random.range(0.6, TAU - 0.6),
    angle: 0,
    settled: false,
    alignedSeconds: 0,
  };
}

/** A fresh night sky: drifting dust, the moon, and three unsettled rings. */
export function createWorld(random) {
  const dust = [];
  for (let i = 0; i < 90; i += 1) {
    dust.push({
      angle: random.range(0, TAU),
      radius: random.range(MOON_RADIUS + 30, 430),
      size: random.range(0.6, 1.9),
      twinkle: random.range(0, TAU),
    });
  }
  const world = {
    random,
    dust,
    rings: RING_RADII.map((_, index) => createRing(random, index)),
    selected: 1,
    phase: PHASE_TURNING,
    breathIndex: 0,
    breathSeconds: 0,
    elapsed: 0,
  };
  return world;
}

/** Lay the night out again from the same seed: new targets, nothing settled. */
export function resetWorld(world) {
  const fresh = createWorld(world.random);
  world.dust = fresh.dust;
  world.rings = fresh.rings;
  world.selected = 1;
  world.phase = PHASE_TURNING;
  world.breathIndex = 0;
  world.breathSeconds = 0;
  world.elapsed = 0;
}

/** How many rings have settled. */
export function settledCount(world) {
  return world.rings.filter((ring) => ring.settled).length;
}

/** How far a ring still has to turn, in degrees, to reach its target. */
export function ringDegreesAway(ring) {
  return Math.abs(turnDifference(ring.angle, ring.target)) / DEG;
}

/** Turn the selected ring by `degrees` (positive turns it clockwise), gently. */
export function turnSelectedRing(world, degrees) {
  const ring = world.rings[world.selected];
  if (!ring || ring.settled || world.phase !== PHASE_TURNING) return;
  ring.angle = (ring.angle + degrees * DEG) % TAU;
  // The dwell clock is stepWorld's to keep: it clears it whenever the ring drifts off target.
}

/** Pick which ring the pointer or the keys turn next. */
export function selectRing(world, index) {
  if (index >= 0 && index < world.rings.length) world.selected = index;
}

/** The ring whose circle the pointer is nearest to, for click-to-select. */
export function ringNearestPoint(world, x, y, centreX, centreY) {
  const distance = Math.hypot(x - centreX, y - centreY);
  let best = 0;
  let bestGap = Infinity;
  for (const ring of world.rings) {
    const gap = Math.abs(distance - ring.radius);
    if (gap < bestGap) {
      bestGap = gap;
      best = ring.index;
    }
  }
  return best;
}

/** Advance the world one fixed step: ease near rings home, dwell, settle, breathe. */
export function stepWorld(world, dt) {
  world.elapsed += dt;
  let events = 0;
  if (world.phase === PHASE_TURNING) {
    for (const ring of world.rings) {
      if (ring.settled) continue;
      const away = ringDegreesAway(ring);
      if (away <= ALIGN_DEGREES) {
        // Close enough to feel the pull: ease the last degrees home, then rest.
        const pull = turnDifference(ring.angle, ring.target);
        ring.angle += pull * Math.min(1, SNAP_EASE_PER_SECOND * dt);
        ring.alignedSeconds += dt;
        if (ring.alignedSeconds >= SETTLE_DWELL_SECONDS) {
          ring.settled = true;
          ring.angle = ring.target;
          events |= EVENT_SETTLED;
        }
      } else {
        ring.alignedSeconds = 0;
      }
    }
    if (world.rings.every((ring) => ring.settled)) {
      world.phase = PHASE_BREATHING;
      world.breathIndex = 0;
      world.breathSeconds = 0;
      events |= EVENT_BREATHING;
    }
  } else if (world.phase === PHASE_BREATHING) {
    world.breathSeconds += dt;
    const breathLength = BREATH_IN_SECONDS + BREATH_OUT_SECONDS;
    if (world.breathSeconds >= breathLength) {
      world.breathSeconds -= breathLength;
      world.breathIndex += 1;
      if (world.breathIndex >= BREATH_COUNT) {
        world.phase = PHASE_GOODNIGHT;
        events |= EVENT_GOODNIGHT;
      }
    }
  }
  return events;
}

/** Which part of the breath the cue is in now: 'in', 'out', or 'rest'. */
export function breathPhase(world) {
  if (world.phase !== PHASE_BREATHING) return 'rest';
  if (world.breathSeconds < BREATH_IN_SECONDS) return 'in';
  return 'out';
}

/** How full the breath is, 0 at its start and 1 at its end, for the moon's swell. */
export function breathFullness(world) {
  if (world.phase !== PHASE_BREATHING) return 0;
  if (world.breathSeconds < BREATH_IN_SECONDS) {
    const t = world.breathSeconds / BREATH_IN_SECONDS;
    return t * t * (3 - 2 * t);
  }
  const t = (world.breathSeconds - BREATH_IN_SECONDS) / BREATH_OUT_SECONDS;
  return 1 - t * t * (3 - 2 * t);
}
