// Lullock's constants: one slow rotating puzzle, three rings around a moon, that
// gradually dims and quiets and closes on a short breathing cue. Nothing here is a
// score, a timer, a fail state or a speed: every number is chosen to stay unhurried.
export const STEP = 1 / 60;

/** The canvas is laid out from its centre; rings sit at these radii (CSS pixels). */
export const RING_RADII = [112, 172, 232];
/** How many glowing motes ride on each ring. */
export const RING_MOTES = [5, 6, 7];
/** The moon at the centre, and the soft halo drawn around it. */
export const MOON_RADIUS = 46;
export const HALO_RADIUS = 120;

/** A ring counts as aligned while its turn is within this many degrees of its target. */
export const ALIGN_DEGREES = 5;
/** How long a ring must sit aligned, in seconds, before it gently settles. */
export const SETTLE_DWELL_SECONDS = 1.5;
/** The slowest a ring is ever turned by a key, and the fastest a drag may turn it. */
export const KEY_TURN_DEGREES_PER_SECOND = 14;
export const MAX_DRAG_DEGREES_PER_SECOND = 40;
/** A ring eases toward its target this fast once it is close enough to snap. */
export const SNAP_EASE_PER_SECOND = 1.6;

/** Light falls from bright to this dim as the rings settle, one step a ring. */
export const DIM_PER_SETTLED_RING = 0.2;
export const DIM_AT_REST = 0.34;
/** Sound follows the light: the pad's gain is the dim level scaled by this. */
export const QUIET_GAIN = 0.55;

/** The closing breath: seconds in, seconds out, and how many breaths before good night. */
export const BREATH_IN_SECONDS = 4;
export const BREATH_OUT_SECONDS = 6;
export const BREATH_COUNT = 4;

/** The three phases of a session, in order. */
export const PHASE_TURNING = 'turning';
export const PHASE_BREATHING = 'breathing';
export const PHASE_GOODNIGHT = 'goodnight';

/** Colours of the night sky at full light; dimming scales them toward the dark. */
export const SKY_TOP = [38, 48, 84];
export const SKY_BOTTOM = [16, 20, 44];
export const MOON_FILL = [238, 230, 200];
export const MOTE_FILL = [168, 214, 235];
export const GUIDE_FILL = [214, 196, 140];
export const TEXT_FILL = [226, 228, 240];
