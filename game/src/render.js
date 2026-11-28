// The painting of Lullock: a night sky that darkens as the rings settle, a moon at
// its centre, three rings of glowing motes turning around it, and the words of the
// night — the title, the gentle hint, the breathing cue, the good night. Everything
// is drawn on one canvas with soft, low-contrast colours that stay readable as the
// light falls; nothing flashes, nothing moves fast.
import {
  GUIDE_FILL,
  HALO_RADIUS,
  MOON_FILL,
  MOON_RADIUS,
  MOTE_FILL,
  PHASE_BREATHING,
  PHASE_GOODNIGHT,
  SKY_BOTTOM,
  SKY_TOP,
  TEXT_FILL,
} from './config.js';
import { dimmingLine } from './dimming.js';
import { breathCountLine, breathSwell, breathWord } from './breathing.js';
import { breathFullness, ringDegreesAway, settledCount } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';

const TAU = Math.PI * 2;

/** Scale one colour toward the dark by the light level. */
function shade(rgb, level) {
  return `rgb(${Math.round(rgb[0] * level)}, ${Math.round(rgb[1] * level)}, ${Math.round(rgb[2] * level)})`;
}

/** The same colour with an alpha, so glows can stay soft. */
function shadeAlpha(rgb, level, alpha) {
  return `rgba(${Math.round(rgb[0] * level)}, ${Math.round(rgb[1] * level)}, ${Math.round(rgb[2] * level)}, ${alpha})`;
}

/** A small four-point star, for the guide marks and the drifting dust. */
function drawStar(context, x, y, size, colour) {
  context.fillStyle = colour;
  context.beginPath();
  context.moveTo(x, y - size);
  context.quadraticCurveTo(x, y, x + size, y);
  context.quadraticCurveTo(x, y, x, y + size);
  context.quadraticCurveTo(x, y, x - size, y);
  context.quadraticCurveTo(x, y, x, y - size);
  context.fill();
}

/** The moon, its halo swelling with the breath, and the dust around it. */
function drawSky(context, world, dimLevel, width, height, centreX, centreY) {
  const gradient = context.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, shade(SKY_TOP, dimLevel));
  gradient.addColorStop(1, shade(SKY_BOTTOM, dimLevel));
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);

  for (const speck of world.dust) {
    const twinkle = 0.45 + 0.35 * Math.sin(world.elapsed * 0.5 + speck.twinkle);
    const x = centreX + Math.cos(speck.angle) * speck.radius;
    const y = centreY + Math.sin(speck.angle) * speck.radius * 0.82;
    drawStar(context, x, y, speck.size, shadeAlpha(TEXT_FILL, dimLevel, 0.5 * twinkle));
  }

  const swell = 1 + breathSwell(world) * 0.22;
  const halo = context.createRadialGradient(centreX, centreY, MOON_RADIUS, centreX, centreY, HALO_RADIUS * swell);
  halo.addColorStop(0, shadeAlpha(MOON_FILL, dimLevel, 0.28));
  halo.addColorStop(1, shadeAlpha(MOON_FILL, dimLevel, 0));
  context.fillStyle = halo;
  context.beginPath();
  context.arc(centreX, centreY, HALO_RADIUS * swell, 0, TAU);
  context.fill();

  context.fillStyle = shade(MOON_FILL, Math.min(1, dimLevel + 0.25));
  context.beginPath();
  context.arc(centreX, centreY, MOON_RADIUS, 0, TAU);
  context.fill();
  // Two soft craters, so the moon is a face of the night, not a flat disc.
  context.fillStyle = shadeAlpha(MOON_FILL, dimLevel, 0.35);
  context.beginPath();
  context.arc(centreX - 14, centreY - 8, 9, 0, TAU);
  context.arc(centreX + 12, centreY + 12, 6, 0, TAU);
  context.fill();
}

/** One ring: its faint circle, its guide stars, its motes, and its settling glow. */
function drawRing(context, world, ring, dimLevel, centreX, centreY) {
  const selected = world.selected === ring.index && !ring.settled;
  context.strokeStyle = shadeAlpha(TEXT_FILL, dimLevel, ring.settled ? 0.35 : selected ? 0.5 : 0.22);
  context.lineWidth = selected ? 2 : 1;
  context.beginPath();
  context.arc(centreX, centreY, ring.radius, 0, TAU);
  context.stroke();

  // The guide stars: where the motes want to rest, fixed to the night.
  for (const mote of ring.motes) {
    const angle = ring.target + mote;
    const x = centreX + Math.cos(angle) * ring.radius;
    const y = centreY + Math.sin(angle) * ring.radius;
    drawStar(context, x, y, ring.settled ? 5 : 4, shadeAlpha(GUIDE_FILL, dimLevel, ring.settled ? 0.9 : 0.55));
  }

  // The motes themselves, riding the ring as it turns.
  const near = ringDegreesAway(ring);
  for (const mote of ring.motes) {
    const angle = ring.angle + mote;
    const x = centreX + Math.cos(angle) * ring.radius;
    const y = centreY + Math.sin(angle) * ring.radius;
    const glow = ring.settled ? 14 : near <= 12 ? 12 : 8;
    const moteGlow = context.createRadialGradient(x, y, 0, x, y, glow);
    moteGlow.addColorStop(0, shadeAlpha(MOTE_FILL, dimLevel, ring.settled ? 0.9 : 0.7));
    moteGlow.addColorStop(1, shadeAlpha(MOTE_FILL, dimLevel, 0));
    context.fillStyle = moteGlow;
    context.beginPath();
    context.arc(x, y, glow, 0, TAU);
    context.fill();
    context.fillStyle = shade(MOTE_FILL, Math.min(1, dimLevel + 0.3));
    context.beginPath();
    context.arc(x, y, ring.settled ? 5 : 4.5, 0, TAU);
    context.fill();
  }

  // A soft arc that grows as the ring nears its target, so the player feels the pull.
  if (!ring.settled && near <= 20) {
    const arc = context.createRadialGradient(centreX, centreY, ring.radius - 8, centreX, centreY, ring.radius + 8);
    arc.addColorStop(0, shadeAlpha(GUIDE_FILL, dimLevel, 0));
    arc.addColorStop(0.5, shadeAlpha(GUIDE_FILL, dimLevel, 0.25 * (1 - near / 20)));
    arc.addColorStop(1, shadeAlpha(GUIDE_FILL, dimLevel, 0));
    context.fillStyle = arc;
    context.beginPath();
    context.arc(centreX, centreY, ring.radius + 8, 0, TAU);
    context.arc(centreX, centreY, ring.radius - 8, 0, TAU, true);
    context.fill();
  }
}

/** Centred text that stays readable even at the dimmest light. */
function drawText(context, text, x, y, size, dimLevel, weight = '300') {
  context.fillStyle = shadeAlpha(TEXT_FILL, Math.max(dimLevel, 0.55), 0.95);
  context.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(text, x, y);
}

/** The words of the night: title, hint, breath, and good night. */
function drawWords(context, world, screen, dimLevel, width, height, centreX, centreY) {
  if (screen === SCREEN_TITLE) {
    drawText(context, 'Lullock', centreX, centreY - 300, 54, dimLevel, '400');
    drawText(context, 'a bedtime puzzle that dims you to sleep', centreX, centreY - 258, 19, dimLevel);
    drawText(context, 'turn the rings until their lights rest on the stars', centreX, centreY + 292, 18, dimLevel);
    drawText(context, 'drag a ring · or ← → to turn · ↑ ↓ to choose a ring · M to hush', centreX, centreY + 322, 15, dimLevel);
    drawText(context, 'click or press Space to begin the night', centreX, centreY + 352, 16, dimLevel);
    return;
  }
  if (world.phase === PHASE_BREATHING) {
    const word = breathWord(world);
    const swell = 1 + breathFullness(world) * 0.08;
    drawText(context, word, centreX, centreY - 300, Math.round(40 * swell), dimLevel, '400');
    drawText(context, breathCountLine(world), centreX, centreY - 262, 16, dimLevel);
    drawText(context, dimmingLine(world), centreX, height - 36, 15, dimLevel);
    return;
  }
  if (world.phase === PHASE_GOODNIGHT) {
    drawText(context, 'good night', centreX, centreY - 300, 44, dimLevel, '400');
    drawText(context, 'the puzzle is done · sleep well', centreX, centreY - 260, 18, dimLevel);
    drawText(context, 'press R or click to begin another quiet night', centreX, centreY + 300, 15, dimLevel);
    return;
  }
  const settled = settledCount(world);
  const phaseLine = settled === 0
    ? 'the first turn · take your time'
    : settled === 1
      ? 'one ring settled · the light softens'
      : 'two rings settled · almost there';
  drawText(context, 'Lullock', centreX, 44, 26, dimLevel, '400');
  drawText(context, phaseLine, centreX, 76, 15, dimLevel);
  drawText(context, dimmingLine(world), centreX, height - 36, 15, dimLevel);
}

/** Paint the whole night: sky, moon, rings, and the words over them. */
export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  return {
    draw(world, dimLevel, screen) {
      const width = canvas.width;
      const height = canvas.height;
      const centreX = width / 2;
      const centreY = height / 2 + 10;
      context.clearRect(0, 0, width, height);
      drawSky(context, world, dimLevel, width, height, centreX, centreY);
      for (const ring of world.rings) drawRing(context, world, ring, dimLevel, centreX, centreY);
      drawWords(context, world, screen, dimLevel, width, height, centreX, centreY);
    },
    /** Fit the canvas to its window. */
    resize() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    },
  };
}
