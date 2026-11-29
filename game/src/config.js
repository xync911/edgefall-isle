// Every tuning number for Edgefall Isle: world size, block ids, the five blocks you can
// place, the player's body, and how fast the rim cracks and falls.

export const WORLD = { w: 96, h: 48, d: 96, chunk: 16 };
export const MAIN = { cx: 44, cz: 48, radius: 22, surface: 22 };
export const DRIFT = { cx: 82, cz: 42, radius: 8.2, surface: 20 };
export const SUNSTONE_TOTAL = 12;

export const AIR = 0;
export const GRASS = 1;
export const DIRT = 2;
export const STONE = 3;
export const WOOD = 4;
export const LEAVES = 5;
export const SUNSTONE = 6;
export const LANTERN = 7;
export const PLANKS = 8;
export const EMBER = 9;
export const DEEP = 10;

/** The five blocks the player can place, in hotbar order. */
export const HOTBAR = [DIRT, STONE, WOOD, LEAVES, SUNSTONE];

export const PLAYER = {
  width: 0.62,
  height: 1.72,
  eye: 1.55,
  speed: 5.6,
  sprint: 8.0,
  jump: 8.9,
  gravity: 26,
  reach: 5.6,
  step: 1.02,
};

/** Rim decay: seconds before the first wave, the crack telegraph, and the fastest cadence. */
export const CRUMBLE = {
  firstDelay: 8,
  baseInterval: 8.5,
  minInterval: 3.6,
  crackTime: 2.7,
  columnsPerWave: 5,
};

export const SEED_DEFAULT = 7;
