// Sprout Keeper — staged setups for the screenshots. Each shot builds a
// world that already looks like a real moment of play, then lets the
// autopilot run it for a few seconds so the frame is dense and alive.
// ?shot=title | play | season | over   (seed=1 by default)

import { createWorld } from './world.js';

function plantAt(world, col, row, type, stage, water) {
  // Staging sets the bed directly: it is a photo setup, not a play
  // action, so it does not spend seeds from the inventory.
  const plot = world.plots[row * 6 + col];
  plot.crop = { type, stage, growth: 0, golden: false };
  plot.water = water;
}

// Each shot builds a world that already looks like a real moment of play.
export function stageShot(shot, seed) {
  const world = createWorld(seed);
  if (shot === 'title') {
    // A tidy young garden for the title screen.
    plantAt(world, 1, 1, 'radish', 2, 90);
    plantAt(world, 2, 1, 'carrot', 2, 80);
    plantAt(world, 3, 1, 'pumpkin', 2, 85);
    plantAt(world, 1, 2, 'carrot', 3, 70);
    plantAt(world, 4, 2, 'radish', 2, 95);
    plantAt(world, 2, 2, 'pumpkin', 3, 75);
    plantAt(world, 0, 0, 'carrot', 1, 80);
    plantAt(world, 4, 0, 'radish', 2, 85);
    plantAt(world, 5, 1, 'carrot', 2, 70);
    plantAt(world, 0, 2, 'pumpkin', 1, 75);
    plantAt(world, 5, 2, 'radish', 2, 90);
    plantAt(world, 1, 3, 'carrot', 1, 80);
    plantAt(world, 3, 3, 'pumpkin', 2, 70);
    plantAt(world, 4, 3, 'radish', 1, 85);
    world.gardener.col = 3;
    world.gardener.row = 2;
    world.gardener.targetCol = 3;
    world.gardener.targetRow = 2;
    return world;
  }
  if (shot === 'season') {
    // Late autumn: pumpkins ripe, a season-clear banner up.
    world.season = 3;
    world.day = 3;
    world.score = 2480;
    world.harvestedTotal = 21;
    world.harvestedThisSeason = 8; // season 3 quota is 8 — bar reads full
    plantAt(world, 0, 0, 'pumpkin', 4, 80);
    plantAt(world, 1, 0, 'pumpkin', 4, 70);
    plantAt(world, 2, 0, 'pumpkin', 3, 60);
    plantAt(world, 3, 0, 'carrot', 3, 90);
    plantAt(world, 4, 0, 'radish', 2, 85);
    plantAt(world, 0, 1, 'carrot', 2, 75);
    plantAt(world, 1, 1, 'pumpkin', 4, 65);
    plantAt(world, 2, 1, 'pumpkin', 2, 55);
    plantAt(world, 3, 1, 'radish', 1, 80);
    plantAt(world, 0, 2, 'radish', 2, 90);
    plantAt(world, 4, 1, 'pumpkin', 4, 70);
    plantAt(world, 5, 2, 'carrot', 3, 60);
    plantAt(world, 1, 2, 'pumpkin', 3, 75);
    plantAt(world, 2, 2, 'carrot', 3, 85);
    plantAt(world, 3, 2, 'pumpkin', 4, 70);
    plantAt(world, 0, 3, 'carrot', 2, 80);
    plantAt(world, 1, 3, 'pumpkin', 2, 65);
    plantAt(world, 2, 3, 'radish', 2, 90);
    plantAt(world, 3, 3, 'carrot', 3, 75);
    plantAt(world, 4, 3, 'pumpkin', 3, 60);
    plantAt(world, 5, 3, 'radish', 1, 70);
    world.plots[3 * 6 + 3].crop.golden = true;
    world.slugs.push({ col: 4, row: 2, tx: 4, ty: 2, speed: 0.45 });
    world.banner = 'SEASON CLEAR! +150 bonus';
    world.bannerT = 3;
    world.gardener.col = 2;
    world.gardener.row = 2;
    world.gardener.targetCol = 2;
    world.gardener.targetRow = 2;
    return world;
  }
  if (shot === 'over') {
    // Game over: a full season of work behind it.
    world.season = 2;
    world.day = 2;
    world.score = 1860;
    world.harvestedTotal = 17;
    world.bestCombo = 4;
    world.lives = 0;
    world.gameOver = true;
    world.cause = 'A slug ate your ripe pumpkin!';
    plantAt(world, 1, 1, 'pumpkin', 3, 40);
    plantAt(world, 2, 1, 'carrot', 2, 30);
    plantAt(world, 3, 2, 'radish', 2, 50);
    plantAt(world, 0, 2, 'pumpkin', 1, 25);
    return world;
  }
  // play — the cover: season 2, summer, mid-day, dense and busy.
  world.season = 2;
  world.day = 2;
  world.dayTime = 18;
  world.score = 1240;
  world.combo = 4;
  world.comboTimer = 3;
  world.bestCombo = 4;
  world.harvestedThisSeason = 7;
  world.harvestedTotal = 13;
  plantAt(world, 0, 0, 'radish', 2, 95);
  plantAt(world, 1, 0, 'carrot', 2, 80);
  plantAt(world, 2, 0, 'pumpkin', 2, 70);
  plantAt(world, 3, 0, 'carrot', 3, 90);
  plantAt(world, 4, 0, 'radish', 1, 60);
  plantAt(world, 5, 0, 'pumpkin', 1, 75);
  plantAt(world, 0, 1, 'carrot', 3, 85);
  plantAt(world, 1, 1, 'pumpkin', 3, 65);
  plantAt(world, 2, 1, 'radish', 2, 95);
  plantAt(world, 3, 1, 'pumpkin', 4, 70);
  plantAt(world, 4, 1, 'carrot', 1, 55);
  plantAt(world, 0, 2, 'pumpkin', 2, 60);
  plantAt(world, 1, 2, 'radish', 1, 80);
  plantAt(world, 2, 2, 'carrot', 2, 70);
  plantAt(world, 3, 2, 'pumpkin', 4, 85);
  plantAt(world, 4, 2, 'radish', 2, 90);
  plantAt(world, 5, 2, 'carrot', 3, 65);
  plantAt(world, 0, 3, 'radish', 2, 75);
  plantAt(world, 1, 3, 'pumpkin', 1, 50);
  plantAt(world, 2, 3, 'carrot', 1, 85);
  plantAt(world, 3, 3, 'radish', 1, 65);
  // A golden crop and a slug closing in — the risk that pays.
  world.plots[1 * 6 + 3].crop.golden = true;
  world.slugs.push({ col: 4.6, row: 2.4, tx: 3, ty: 2, speed: 0.45 });
  world.popups.push({ col: 3, row: 2, text: '+100 x4', life: 1.2 });
  world.gardener.col = 2;
  world.gardener.row = 2;
  world.gardener.targetCol = 2;
  world.gardener.targetRow = 2;
  return world;
}
