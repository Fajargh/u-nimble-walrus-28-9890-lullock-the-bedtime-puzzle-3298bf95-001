// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps, the dimming chases the settled rings, the pad follows the dimming,
// and the renderer paints the night. The session moves through three screens —
// title, play, and the closing breath into good night — and a fresh night is one
// key or click away.
//
// ?seed=N fixes the night's layout. ?shot=start|mid|breath (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { PHASE_GOODNIGHT, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_GOODNIGHT, EVENT_SETTLED, resetWorld, stepWorld, turnSelectedRing } from './world.js';
import { createDimming, stepDimming } from './dimming.js';
import { beginAudio, chimeAudio, createAudio, stepAudio, toggleMuted } from './audio.js';
import { ACTION_BEGIN, ACTION_MUTE, ACTION_RESTART, createInput } from './input.js';
import { createRenderer, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const dimming = createDimming();
const audio = createAudio();
const renderer = createRenderer(canvas);
renderer.resize();

window.addEventListener('resize', () => {
  renderer.resize();
});

function runShot(name) {
  const scene = stageShot(name, world, dimming);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.dimLevel, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, world);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function beginNight() {
    beginAudio(audio);
    if (screen === SCREEN_TITLE) {
      screen = SCREEN_PLAY;
      announce('The night begins. Turn a ring until its lights rest on the stars.');
    }
  }

  function beginAgain() {
    resetWorld(world);
    dimming.level = 1;
    dimming.target = 1;
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('A new quiet night. Turn a ring until its lights rest on the stars.');
  }

  function step() {
    const degrees = input.takeTurn();
    if (degrees !== 0) {
      // Turning is itself the first interaction: the pad may start.
      beginAudio(audio);
      turnSelectedRing(world, degrees);
    }
    const events = stepWorld(world, STEP);
    if (events & EVENT_SETTLED) {
      chimeAudio(audio);
      announce('A ring settles. The light softens.');
    }
    if (events & EVENT_GOODNIGHT) {
      announce('Good night. The puzzle is done.');
    }
    stepDimming(dimming, world, STEP);
    stepAudio(audio, dimming.level, STEP);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = toggleMuted(audio);
      announce(muted ? 'Sound hushed.' : 'Sound back, softly.');
    }
    if (actions & ACTION_RESTART && screen === SCREEN_PLAY) {
      beginAgain();
    } else if (actions & ACTION_BEGIN) {
      beginAudio(audio);
      if (screen === SCREEN_TITLE) beginNight();
      else if (world.phase === PHASE_GOODNIGHT) beginAgain();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world, dimming.level, screen);
  }

  // Leaving the tab quiets the pad while the night waits.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stepAudio(audio, 0, 0.5);
  });

  announce('Lullock. Press Space or click to begin the night.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
