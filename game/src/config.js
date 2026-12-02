// Sprout Keeper — tuning, crop table, seasons and colours.
// One file, one job: every number the garden runs on lives here.

export const ARENA_W = 1240;
export const ARENA_H = 600;
export const GRID_COLS = 6;
export const GRID_ROWS = 4;
export const GRID_X = 40;
export const GRID_Y = 64;
export const PLOT_W = 185;
export const PLOT_H = 112;
export const PLOT_GAP = 10;

export const DAY_LENGTH = 40; // seconds per day
export const DAYS_PER_SEASON = 3;
export const START_LIVES = 3;
export const COMBO_WINDOW = 4; // seconds between harvests to keep the chain
export const COMBO_MAX = 5;
export const GOLDEN_CHANCE = 0.12; // a planted crop may come up golden
export const WATER_DRAIN = 2; // moisture lost per second
export const WATERED_GROWTH = 20; // moisture above this lets a crop grow

export function quotaForSeason(season) {
  return 5 + season; // season 1: 6 harvests, then +1 each season
}

export function seasonClearBonus(season) {
  return 100 + 25 * (season - 1);
}

// Crops pay off on different schedules: radish is fast and cheap, pumpkin
// is slow and rich. That is the choice the season reward sharpens.
export const CROPS = {
  radish: {
    name: 'Radish',
    stages: 2, // seed -> sprout -> ripe
    growTime: 6, // watered seconds per stage
    points: 10,
    seedCost: 0,
    leaf: '#7ed957',
    fruit: '#ff5d8f',
    stem: '#3f9e4d',
  },
  carrot: {
    name: 'Carrot',
    stages: 3,
    growTime: 9,
    points: 25,
    seedCost: 0,
    leaf: '#4caf50',
    fruit: '#ff8c2e',
    stem: '#2e7d32',
  },
  pumpkin: {
    name: 'Pumpkin',
    stages: 4,
    growTime: 12,
    points: 60,
    seedCost: 0,
    leaf: '#66bb6a',
    fruit: '#ff9800',
    stem: '#33691e',
  },
};

export const CROP_ORDER = ['radish', 'carrot', 'pumpkin'];

export const SEASONS = [
  { name: 'SPRING', reward: 'radish', tint: '#8fce6e', sky: '#bfe8a8' },
  { name: 'SUMMER', reward: 'carrot', tint: '#f2c94c', sky: '#ffe9a8' },
  { name: 'AUTUMN', reward: 'pumpkin', tint: '#e07840', sky: '#ffcf9e' },
  { name: 'WINTER', reward: 'radish', tint: '#9fc4e8', sky: '#cfe6ff' },
];

export const START_SEEDS = { radish: 6, carrot: 4, pumpkin: 2 };
export const DAY_RESTOCK = { radish: 2, carrot: 1, pumpkin: 1 };

export const SLUG_SPAWN_EVERY = 13; // seconds, faster in later seasons
export const SLUG_SPEED = 0.45; // plots per second
export const SPRAY_POINTS = 5;

export const COLOURS = {
  soil: '#6b4a2f',
  soilWet: '#4e3319',
  soilDry: '#8a6a44',
  bed: '#7a5a38',
  grass: '#5cb84a',
  grassDark: '#479a3a',
  path: '#c9a86a',
  gardener: '#ffcf5c',
  gardenerShirt: '#2e7d32',
  can: '#42a5f5',
  slug: '#8e6bbf',
  text: '#fff8e7',
};
