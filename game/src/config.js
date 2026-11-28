// Every tuning number of FLIPSTEAD in one place: the size of the sky-isles, the block kinds and
// their colours, the walker's body, speed and reach, and the few constants the rules and the
// renderer share. Tiles are the unit of length; seconds the unit of time.

/** The fixed simulation step, in seconds. */
export const STEP = 1 / 60;
/** The drawing surface, in pixels; the canvas is scaled to the window. */
export const VIEW = { width: 1280, height: 720 };
/** One tile on screen, in pixels. */
export const TILE = 36;
/**
 * The world, in tiles. Two isles float in the sky: the low isle's turf lies near `surface`, the
 * sky isle's underside near `skyBase`, and the air between them is the gap the twist is for.
 */
export const WORLD = { width: 112, height: 76, surface: 48, skyBase: 30 };

/** How many sunshards a world hides, how many lives a run gives and how generous the reach is. */
export const SHARDS = 6;
export const LIVES = 3;
export const REACH = 5.6;

export const AIR = 0;
export const TURF = 1;
export const LOAM = 2;
export const STONE = 3;
export const BARK = 4;
export const CANOPY = 5;
export const AMBER = 6;
export const SHARD = 7;
export const EMBER = 8;
export const BASALT = 9;
export const CLOUD = 10;

/**
 * Each block kind: its name, its colours (a face and a highlight), whether it is solid, how many
 * mining hits it takes, and whether it can be carried and placed.
 */
export const BLOCKS = [
  { name: 'Air', face: null, edge: null, solid: false, hardness: 0, carry: false },
  { name: 'Turf', face: '#5cae72', edge: '#8bd69a', solid: true, hardness: 1, carry: true },
  { name: 'Loam', face: '#95603c', edge: '#b9805a', solid: true, hardness: 1, carry: true },
  { name: 'Stone', face: '#6c7a8e', edge: '#8b98a9', solid: true, hardness: 3, carry: true },
  { name: 'Bark', face: '#5c4030', edge: '#7d5842', solid: true, hardness: 2, carry: true },
  { name: 'Canopy', face: '#2f8a63', edge: '#4dbd88', solid: true, hardness: 1, carry: true },
  { name: 'Amber', face: '#6c7a8e', edge: '#f2b04a', solid: true, hardness: 3, carry: true },
  { name: 'Sunshard', face: '#ffd977', edge: '#fff3c8', solid: true, hardness: 1, carry: false },
  { name: 'Ember', face: '#e8562f', edge: '#ffb066', solid: false, hardness: 0, carry: false },
  { name: 'Basalt', face: '#2b3140', edge: '#454d60', solid: true, hardness: 0, carry: false },
  { name: 'Cloudstone', face: '#c8d7e6', edge: '#eef5fb', solid: true, hardness: 1, carry: true },
];

/** The blocks the walker can place, in hotbar order (keys 1 to 5). */
export const HOTBAR = [LOAM, CLOUD, STONE, BARK, CANOPY];

/** What the walker starts carrying, so a bridge can begin at once. */
export const START_CARRY = { [LOAM]: 18, [CLOUD]: 14, [STONE]: 0, [BARK]: 0, [CANOPY]: 0 };

export const PLAYER = { width: 0.72, height: 1.72, speed: 6.6, jump: 12.4, gravity: 34, maxFall: 26 };

/** Score values: a sunshard, a lump of amber ore, and the win's bonus per second left unspent. */
export const SCORE = { shard: 250, amber: 25, timeBonusPerSecond: 4, timeParSeconds: 420 };

export const BEST_KEY = 'flipstead-best';
