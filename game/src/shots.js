// The screenshot scenes behind ?shot=start|mid|breath. Each one plays the real
// rules forward from a fresh world, so the frame is what a short night really looks
// like and the same seed always gives the same frame:
//   start  — the opening turn, bright, nothing settled yet;
//   mid    — two rings settled by a slow autopilot, the room visibly dimmer;
//   breath — all three rings settled, the closing breath half drawn in.
import { STEP } from './config.js';
import { resetWorld, stepWorld, turnDifference, turnSelectedRing } from './world.js';
import { SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_TURN_SECONDS = 8;
const MID_TURN_DEGREES_PER_SECOND = 12;
const MAX_MID_SECONDS = 240;

/** Turn the selected ring toward its target, a few degrees a step, like a slow hand. */
function autopilotTurn(world, dt) {
  const ring = world.rings[world.selected];
  if (!ring || ring.settled) return;
  const deltaDegrees = turnDifference(ring.angle, ring.target) * (180 / Math.PI);
  if (Math.abs(deltaDegrees) <= 0.5) return;
  const step = Math.max(-MID_TURN_DEGREES_PER_SECOND * dt, Math.min(MID_TURN_DEGREES_PER_SECOND * dt, deltaDegrees));
  turnSelectedRing(world, step);
}

/** Find the next unsettled ring and make it the one the autopilot turns. */
function selectNextUnsettled(world) {
  for (const ring of world.rings) {
    if (!ring.settled) {
      world.selected = ring.index;
      return true;
    }
  }
  return false;
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the dim
 * level to draw it at. The dimming is stepped forward too, so the mid and breath
 * frames are genuinely darker, not just labelled so.
 */
export function stageShot(name, world, dimming) {
  resetWorld(world);
  dimming.level = 1;
  dimming.target = 1;
  if (name !== 'mid' && name !== 'breath') {
    // The opening: one slow turn of the middle ring, then the title over it.
    world.selected = 1;
    for (let i = 0; i < START_TURN_SECONDS / STEP; i += 1) {
      turnSelectedRing(world, MID_TURN_DEGREES_PER_SECOND * STEP);
      stepWorld(world, STEP);
    }
    return { screen: SCREEN_TITLE, dimLevel: 1 };
  }
  // Play the puzzle forward until two rings (mid) or all three (breath) settle.
  const wantSettled = name === 'breath' ? 3 : 2;
  let seconds = 0;
  while (seconds < MAX_MID_SECONDS) {
    const settled = world.rings.filter((ring) => ring.settled).length;
    if (settled >= wantSettled) break;
    selectNextUnsettled(world);
    autopilotTurn(world, STEP);
    stepWorld(world, STEP);
    // Let the dimming chase its target as the rings settle.
    dimming.target = 1 - 0.2 * world.rings.filter((ring) => ring.settled).length;
    dimming.level += (dimming.target - dimming.level) * Math.min(1, 0.25 * STEP);
    seconds += STEP;
  }
  if (name === 'breath') {
    // Halfway through the first slow breath in, the moon half swollen.
    for (let i = 0; i < 2 / STEP; i += 1) {
      stepWorld(world, STEP);
      dimming.level += (0.46 - dimming.level) * Math.min(1, 0.25 * STEP);
    }
  }
  // The still frame shows the night at the dim level it has reached: snap the slow
  // ease to its target so the mid and breath shots are genuinely darker.
  dimming.target = name === 'breath' ? 0.46 : 0.6;
  dimming.level = dimming.target;
  return { screen: SCREEN_PLAY, dimLevel: dimming.level };
}
