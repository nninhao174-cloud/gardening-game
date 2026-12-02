// Sprout Keeper — the garden itself: pure game logic, no DOM, no canvas.
// A fixed 1/60 s step, deterministic under a seed, so a sim can replay it.
//
// The loop: plant seeds in beds, water them, watch them grow through
// stages, harvest them ripe. Slugs crawl in and eat crops — a slug that
// eats a ripe crop costs a life. A day lasts DAY_LENGTH seconds; at the
// end of a day watered crops jump a stage and seeds restock. Three days
// make a season; harvest the season quota to clear it for a bonus.

import {
  ARENA_W,
  ARENA_H,
  GRID_COLS,
  GRID_ROWS,
  GRID_X,
  GRID_Y,
  PLOT_W,
  PLOT_H,
  PLOT_GAP,
  DAY_LENGTH,
  DAYS_PER_SEASON,
  START_LIVES,
  COMBO_WINDOW,
  COMBO_MAX,
  GOLDEN_CHANCE,
  WATER_DRAIN,
  WATERED_GROWTH,
  CROPS,
  CROP_ORDER,
  SEASONS,
  START_SEEDS,
  DAY_RESTOCK,
  SLUG_SPAWN_EVERY,
  SLUG_SPEED,
  SPRAY_POINTS,
  quotaForSeason,
  seasonClearBonus,
} from './config.js';
import { makeRandom } from './random.js';

export const STEP = 1 / 60;

// A fresh garden. seed picks the slug spawns and the golden crops.
export function createWorld(seed) {
  const random = makeRandom(seed);
  const plots = [];
  for (let row = 0; row < GRID_ROWS; row++) {
    for (let col = 0; col < GRID_COLS; col++) {
      plots.push({ col, row, crop: null, water: 55 });
    }
  }
  return {
    seed,
    random,
    time: 0,
    plots,
    gardener: { col: 2, row: 1, targetCol: 2, targetRow: 1, moveT: 0 },
    slugs: [],
    slugTimer: SLUG_SPAWN_EVERY,
    score: 0,
    combo: 0,
    bestCombo: 0,
    comboTimer: 0,
    lives: START_LIVES,
    season: 1,
    day: 1,
    dayTime: 0,
    harvestedThisSeason: 0,
    harvestedTotal: 0,
    seeds: { ...START_SEEDS },
    harvests: { radish: 0, carrot: 0, pumpkin: 0, golden: 0 },
    popups: [],
    particles: [],
    banner: null,
    bannerT: 0,
    gameOver: false,
    cause: '',
    seasonsCleared: 0,
    planted: 0,
    watered: 0,
    sprayed: 0,
  };
}

export function plotAt(world, col, row) {
  if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS) return null;
  return world.plots[row * GRID_COLS + col];
}

export function seasonInfo(world) {
  return SEASONS[(world.season - 1) % SEASONS.length];
}

export function quota(world) {
  return quotaForSeason(world.season);
}

function showBanner(world, text) {
  world.banner = text;
  world.bannerT = 3;
}

function addPopup(world, col, row, text) {
  world.popups.push({ col, row, text, life: 1.4 });
}

function addParticles(world, col, row, colour, count) {
  for (let i = 0; i < count; i++) {
    const a = world.random() * Math.PI * 2;
    world.particles.push({
      col: col + 0.5 + Math.cos(a) * 0.2,
      row: row + 0.5 + Math.sin(a) * 0.2,
      vx: Math.cos(a) * 1.2,
      vy: Math.sin(a) * 1.2 - 0.8,
      life: 0.7,
      colour,
    });
  }
}

// ---- gardener ----

export function moveGardener(world, dcol, drow) {
  if (world.gameOver) return false;
  const g = world.gardener;
  const nc = g.col + dcol;
  const nr = g.row + drow;
  if (nc < 0 || nc >= GRID_COLS || nr < 0 || nr >= GRID_ROWS) return false;
  g.col = nc;
  g.row = nr;
  g.targetCol = nc;
  g.targetRow = nr;
  return true;
}

// Click a bed: walk to it one plot at a time.
export function walkTo(world, col, row) {
  const g = world.gardener;
  g.targetCol = Math.max(0, Math.min(GRID_COLS - 1, col));
  g.targetRow = Math.max(0, Math.min(GRID_ROWS - 1, row));
}

// ---- tools: plant, water, harvest, spray ----

export function plantSeed(world, type) {
  if (world.gameOver) return 'game over';
  const plot = plotAt(world, world.gardener.col, world.gardener.row);
  if (!plot) return 'no plot';
  if (plot.crop) return 'already planted';
  if ((world.seeds[type] ?? 0) <= 0) return 'no seeds';
  const golden = world.random() < GOLDEN_CHANCE;
  plot.crop = { type, stage: 0, growth: 0, golden };
  world.seeds[type] -= 1;
  world.planted += 1;
  addParticles(world, plot.col, plot.row, '#a1887f', 6);
  return golden ? 'planted golden' : 'planted';
}

export function waterPlot(world) {
  if (world.gameOver) return 'game over';
  const plot = plotAt(world, world.gardener.col, world.gardener.row);
  if (!plot) return 'no plot';
  plot.water = 100;
  world.watered += 1;
  addParticles(world, plot.col, plot.row, '#42a5f5', 8);
  return 'watered';
}

export function harvestPlot(world) {
  if (world.gameOver) return 'game over';
  const plot = plotAt(world, world.gardener.col, world.gardener.row);
  const crop = plot?.crop;
  if (!crop) return 'nothing to harvest';
  const def = CROPS[crop.type];
  if (crop.stage < def.stages) return 'not ripe yet';
  // Combo: harvests close together chain up to x5.
  world.combo = world.comboTimer > 0 ? Math.min(world.combo + 1, COMBO_MAX) : 1;
  world.comboTimer = COMBO_WINDOW;
  world.bestCombo = Math.max(world.bestCombo, world.combo);
  const seasonBonus = seasonInfo(world).reward === crop.type ? 2 : 1;
  const goldenBonus = crop.golden ? 2 : 1;
  const points = def.points * world.combo * seasonBonus * goldenBonus;
  world.score += points;
  world.harvestedThisSeason += 1;
  world.harvestedTotal += 1;
  world.harvests[crop.type] += 1;
  if (crop.golden) world.harvests.golden += 1;
  const label = `+${points}${world.combo > 1 ? ' x' + world.combo : ''}${crop.golden ? ' GOLD!' : ''}`;
  addPopup(world, plot.col, plot.row, label);
  addParticles(world, plot.col, plot.row, def.fruit, 10);
  plot.crop = null;
  if (world.harvestedThisSeason >= quota(world)) {
    const bonus = seasonClearBonus(world.season);
    world.score += bonus;
    world.seasonsCleared += 1;
    showBanner(world, `SEASON CLEAR! +${bonus} bonus`);
    world.harvestedThisSeason = 0;
  }
  return 'harvested';
}

export function sprayPlot(world) {
  if (world.gameOver) return 'game over';
  const g = world.gardener;
  const hit = world.slugs.findIndex(
    (s) => Math.round(s.col) === g.col && Math.round(s.row) === g.row,
  );
  if (hit === -1) return 'no pest here';
  world.slugs.splice(hit, 1);
  world.sprayed += 1;
  world.score += SPRAY_POINTS;
  addPopup(world, g.col, g.row, `+${SPRAY_POINTS} pest gone`);
  addParticles(world, g.col, g.row, '#b39ddb', 8);
  return 'sprayed';
}

// ---- slugs ----

function spawnSlug(world) {
  // Slugs slip in from a random edge and hunt the nearest crop.
  const edge = Math.floor(world.random() * 4);
  let col = 0;
  let row = 0;
  if (edge === 0) { col = 0; row = Math.floor(world.random() * GRID_ROWS); }
  if (edge === 1) { col = GRID_COLS - 1; row = Math.floor(world.random() * GRID_ROWS); }
  if (edge === 2) { col = Math.floor(world.random() * GRID_COLS); row = 0; }
  if (edge === 3) { col = Math.floor(world.random() * GRID_COLS); row = GRID_ROWS - 1; }
  world.slugs.push({ col, row, tx: col, ty: row, speed: SLUG_SPEED });
}

function nearestCropPlot(world, slug) {
  let best = null;
  let bestD = Infinity;
  for (const plot of world.plots) {
    if (!plot.crop) continue;
    // Golden crops smell sweet: slugs hunt them first.
    const d = Math.abs(plot.col - slug.col) + Math.abs(plot.row - slug.row)
      + (plot.crop.golden ? -2 : 0);
    if (d < bestD) { bestD = d; best = plot; }
  }
  return best;
}

function stepSlugs(world, dt) {
  world.slugTimer -= dt;
  const maxSlugs = 2 + Math.min(world.season, 4);
  if (world.slugTimer <= 0 && world.slugs.length < maxSlugs) {
    spawnSlug(world);
    world.slugTimer = Math.max(6, SLUG_SPAWN_EVERY - world.season);
  }
  for (const slug of world.slugs) {
    const target = nearestCropPlot(world, slug);
    if (!target) continue;
    slug.tx = target.col;
    slug.ty = target.row;
    const dx = slug.tx - slug.col;
    const dy = slug.ty - slug.row;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.25) {
      // The slug arrived and eats the crop.
      const crop = target.crop;
      const ripe = crop && crop.stage >= CROPS[crop.type].stages;
      target.crop = null;
      if (ripe) {
        world.lives -= 1;
        world.combo = 0;
        world.comboTimer = 0;
        world.cause = `A slug ate your ripe ${CROPS[crop.type].name.toLowerCase()}!`;
        addPopup(world, target.col, target.row, 'SLUG ATE IT!');
        if (world.lives <= 0) {
          world.lives = 0;
          world.gameOver = true;
        }
      }
      slug.dead = true;
      continue;
    }
    const step = (slug.speed * dt) / dist;
    slug.col += dx * step;
    slug.row += dy * step;
  }
  world.slugs = world.slugs.filter((s) => !s.dead);
}

// ---- day and season ----

function endDay(world) {
  world.day += 1;
  // Water and soil carry between days: watered crops jump a stage, and
  // the gardener gets fresh seeds.
  for (const plot of world.plots) {
    if (plot.crop && plot.water > WATERED_GROWTH) {
      const def = CROPS[plot.crop.type];
      plot.crop.stage = Math.min(plot.crop.stage + 1, def.stages);
      plot.crop.growth = 0;
    }
  }
  for (const type of CROP_ORDER) world.seeds[type] += DAY_RESTOCK[type];
  if (world.day > DAYS_PER_SEASON) {
    world.day = 1;
    world.season += 1;
    world.harvestedThisSeason = 0;
    showBanner(world, `${seasonInfo(world).name} SEASON ${world.season} — ${CROPS[seasonInfo(world).reward].name} pays double!`);
  } else {
    showBanner(world, `DAY ${world.day} — crops grew overnight!`);
  }
  world.dayTime = 0;
}

// ---- the step ----

export function stepWorld(world, dt) {
  if (world.gameOver) return;
  world.time += dt;
  world.dayTime += dt;

  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) world.combo = 0;
  }
  if (world.bannerT > 0) {
    world.bannerT -= dt;
    if (world.bannerT <= 0) world.banner = null;
  }

  // Walk toward a clicked bed, one plot per 0.14 s.
  const g = world.gardener;
  g.moveT -= dt;
  if ((g.col !== g.targetCol || g.row !== g.targetRow) && g.moveT <= 0) {
    const dc = Math.sign(g.targetCol - g.col);
    const dr = dc === 0 ? Math.sign(g.targetRow - g.row) : 0;
    g.col += dc;
    g.row += dr;
    g.moveT = 0.14;
  }

  // Soil dries out; watered crops grow through their stages.
  for (const plot of world.plots) {
    plot.water = Math.max(0, plot.water - WATER_DRAIN * dt);
    const crop = plot.crop;
    if (!crop) continue;
    const def = CROPS[crop.type];
    if (crop.stage >= def.stages) continue;
    if (plot.water > WATERED_GROWTH) {
      crop.growth += dt;
      if (crop.growth >= def.growTime) {
        crop.growth = 0;
        crop.stage += 1;
        addParticles(world, plot.col, plot.row, def.leaf, 4);
      }
    }
  }

  stepSlugs(world, dt);

  for (const p of world.popups) p.life -= dt;
  world.popups = world.popups.filter((p) => p.life > 0);
  for (const p of world.particles) {
    p.col += p.vx * dt;
    p.row += p.vy * dt;
    p.vy += 2.4 * dt;
    p.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);

  if (world.dayTime >= DAY_LENGTH) endDay(world);
}

// Plot centre in arena pixels, for drawing and popups.
export function plotCentre(col, row) {
  return {
    x: GRID_X + col * (PLOT_W + PLOT_GAP) + PLOT_W / 2,
    y: GRID_Y + row * (PLOT_H + PLOT_GAP) + PLOT_H / 2,
  };
}

export { ARENA_W, ARENA_H, GRID_COLS, GRID_ROWS };
