// Last Light — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 16,
  speed: 230,
  gatherRange: 64,
  gatherTime: 0.55,
  hitCooldown: 1.0,
};

export const NEEDS = {
  healthMax: 100,
  hungerMax: 100,
  hungerDrain: 0.55, // hunger points lost per second
  starveDamage: 2.2, // health lost per second while hunger is 0
  darkDamage: 3.0, // health lost per second in darkness at night
  wispDamage: 12,
  berryFood: 28,
  healPerBerry: 0,
};

/** One full day (day + night) in seconds; night is the last part of it. */
export const CYCLE = {
  dayLength: 75,
  nightFraction: 0.42, // last 42% of the cycle is night
  daysToWin: 5,
};

/** Lantern fuel: burns while lit, refilled by feeding it wood. */
export const LANTERN = {
  fuelMax: 100,
  burnPerSecond: 1.1,
  woodFuel: 34,
  baseRadius: 150,
  radiusPerLevel: 55,
  maxLevel: 3,
};

export const COSTS = {
  campfire: { wood: 6, stone: 4 },
  lanternPost: { wood: 8, stone: 2 },
  lanternUpgrade: { wood: 10, stone: 6 },
  trap: { wood: 4, stone: 3 },
};

export const WORLD = {
  trees: 26,
  bushes: 14,
  stones: 16,
  wispsPerNight: 5,
  wispSpeed: 96,
  wispRadius: 15,
  respawnDay: 6, // new trees/bushes sprout each dawn, up to this many
};

export const PALETTE = {
  backdrop: '#0a0d16',
  daySky: '#7fb069',
  duskSky: '#c97b4a',
  nightSky: '#0d1526',
  grassDay: '#4d7c4f',
  grassNight: '#1d3325',
  ground: '#3a2f26',
  tree: '#2d5a2e',
  treeTrunk: '#5a3d24',
  bush: '#7a9e3f',
  berry: '#d94f6a',
  stone: '#8a8f98',
  player: '#ffd166',
  playerCoat: '#3e6b8e',
  wisp: '#9b7ede',
  wispEye: '#e8e6ff',
  fire: '#ff9f1c',
  fireCore: '#ffe066',
  panel: '#141a26',
  panelEdge: '#ffb703',
  text: '#f4f1de',
  muted: '#a8b2c1',
  barHealth: '#e63946',
  barHunger: '#f4a261',
  barFuel: '#ffd166',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best result is kept between visits (this browser only). */
export const BEST_KEY = 'last-light.best';
