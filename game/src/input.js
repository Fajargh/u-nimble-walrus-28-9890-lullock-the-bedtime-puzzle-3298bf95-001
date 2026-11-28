// Mouse and keyboard for Lullock. Dragging a ring turns it at a gentle pace —
// the drag follows the pointer's angle around the moon, capped so a fast flick can
// never spin the night — and the arrow keys turn the selected ring slowly. Clicking
// a ring selects it; Tab or the up/down keys move between rings. Space begins the
// night, M hushes the sound, and R starts a new night from the good-night screen.
import { KEY_TURN_DEGREES_PER_SECOND, MAX_DRAG_DEGREES_PER_SECOND, STEP } from './config.js';
import { ringNearestPoint, selectRing, turnSelectedRing } from './world.js';

export const ACTION_BEGIN = 1;
export const ACTION_RESTART = 2;
export const ACTION_MUTE = 4;

/** Listen on the canvas; `takeTurn` gives the frame's turn, `takeActions` its taps. */
export function createInput(canvas, world) {
  const state = {
    keys: new Set(),
    actions: 0,
    turnDegrees: 0,
    dragging: false,
    lastAngle: 0,
  };

  function pointerAngle(event) {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left - rect.width / 2;
    const y = event.clientY - rect.top - rect.height / 2;
    return Math.atan2(y, x);
  }

  function signedAngleDelta(from, to) {
    let delta = to - from;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta <= -Math.PI) delta += Math.PI * 2;
    return delta;
  }

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    selectRing(world, ringNearestPoint(world, x, y, rect.width / 2, rect.height / 2));
    state.dragging = true;
    state.lastAngle = pointerAngle(event);
    canvas.setPointerCapture(event.pointerId);
    state.actions |= ACTION_BEGIN;
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!state.dragging) return;
    const angle = pointerAngle(event);
    const deltaDegrees = signedAngleDelta(state.lastAngle, angle) * (180 / Math.PI);
    state.lastAngle = angle;
    // Cap the turn per frame: even a wild flick turns the ring slowly.
    const cap = MAX_DRAG_DEGREES_PER_SECOND * STEP;
    state.turnDegrees += Math.max(-cap, Math.min(cap, deltaDegrees));
  });

  function endDrag() {
    state.dragging = false;
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key;
    if (key === ' ' || key === 'Enter') {
      state.actions |= ACTION_BEGIN;
      event.preventDefault();
    } else if (key === 'r' || key === 'R') {
      state.actions |= ACTION_RESTART;
    } else if (key === 'm' || key === 'M') {
      state.actions |= ACTION_MUTE;
    } else if (key === 'Tab') {
      selectRing(world, (world.selected + 1) % world.rings.length);
      event.preventDefault();
    } else if (key === 'ArrowUp' || key === 'ArrowDown') {
      const step = key === 'ArrowUp' ? -1 : 1;
      selectRing(world, (world.selected + step + world.rings.length) % world.rings.length);
      event.preventDefault();
    } else {
      state.keys.add(key);
    }
  });
  window.addEventListener('keyup', (event) => {
    state.keys.delete(event.key);
  });

  return {
    /** The degrees the selected ring should turn this frame, from keys and drag. */
    takeTurn() {
      let degrees = state.turnDegrees;
      state.turnDegrees = 0;
      if (state.keys.has('ArrowLeft')) degrees -= KEY_TURN_DEGREES_PER_SECOND * STEP;
      if (state.keys.has('ArrowRight')) degrees += KEY_TURN_DEGREES_PER_SECOND * STEP;
      if (state.keys.has('a') || state.keys.has('A')) degrees -= KEY_TURN_DEGREES_PER_SECOND * STEP;
      if (state.keys.has('d') || state.keys.has('D')) degrees += KEY_TURN_DEGREES_PER_SECOND * STEP;
      return degrees;
    },
    /** One-shot actions tapped since the last call (begin, restart, mute). */
    takeActions() {
      const actions = state.actions;
      state.actions = 0;
      return actions;
    },
    /** Whether the pointer is holding a ring right now. */
    isDragging() {
      return state.dragging;
    },
  };
}
