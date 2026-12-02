// Sprout Keeper — headless sim test. Plays the real world through the real
// tool functions, no DOM, no canvas. Run: node checks/sim-test.mjs

import {
  createWorld,
  stepWorld,
  moveGardener,
  plantSeed,
  waterPlot,
  harvestPlot,
  sprayPlot,
  seasonInfo,
  STEP,
} from '../game/src/world.js';
import { CROPS } from '../game/src/config.js';

let passed = 0;
let failed = 0;
function check(name, ok, detail = '') {
  if (ok) { passed++; console.log(`PASS  ${name}`); }
  else { failed++; console.log(`FAIL  ${name} ${detail}`); }
}

function ripePlot(world, plot) {
  return plot.crop && plot.crop.stage >= CROPS[plot.crop.type].stages;
}

function forceRipe(world, col, row, type) {
  world.gardener.col = col;
  world.gardener.row = row;
  world.gardener.targetCol = col;
  world.gardener.targetRow = row;
  plantSeed(world, type);
  const plot = world.plots[row * 6 + col];
  plot.crop.stage = CROPS[type].stages;
  plot.crop.golden = false;
  plot.water = 80;
  return plot;
}

// Autopilot: harvest ripe first, water thirsty crops, spray a slug on the
// gardener's bed, else plant the season's rewarded crop on an empty bed.
function autopilotStep(world) {
  const g = world.gardener;
  const ripe = world.plots.find((p) => ripePlot(world, p));
  if (ripe && g.col === ripe.col && g.row === ripe.row) { harvestPlot(world); return; }
  const thirsty = world.plots.find((p) => p.crop && p.water <= 25);
  if (thirsty && g.col === thirsty.col && g.row === thirsty.row) { waterPlot(world); return; }
  const slugHere = world.slugs.some((s) => Math.round(s.col) === g.col && Math.round(s.row) === g.row);
  if (slugHere) { sprayPlot(world); return; }
  const target = ripe || thirsty || world.plots.find((p) => !p.crop);
  if (!target) return;
  if (g.col !== target.col) moveGardener(world, Math.sign(target.col - g.col), 0);
  else if (g.row !== target.row) moveGardener(world, 0, Math.sign(target.row - g.row));
  else if (!target.crop) {
    const type = seasonInfo(world).reward;
    if (world.seeds[type] > 0) plantSeed(world, type);
    else if (world.seeds.radish > 0) plantSeed(world, 'radish');
  }
}

function runSim(seed, seconds) {
  const world = createWorld(seed);
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i++) {
    autopilotStep(world);
    stepWorld(world, STEP);
  }
  return world;
}

// 1. Determinism: the same seed plays the same 30 s.
{
  const a = runSim(7, 30);
  const b = runSim(7, 30);
  check('deterministic 30 s sim — same score both runs', a.score === b.score, `(${a.score} vs ${b.score})`);
}

// 2-4. A 90 s autopilot run scores, harvests and advances the season.
{
  const w = runSim(7, 90);
  check('autopilot scores over 90 s', w.score > 0, `(score ${w.score})`);
  check('autopilot harvests crops', w.harvestedTotal > 0, `(${w.harvestedTotal})`);
  check('season advances past day 1', w.season > 1 || w.day > 1, `(season ${w.season} day ${w.day})`);
  console.log(`      90 s sim: score ${w.score}, harvested ${w.harvestedTotal}, season ${w.season} day ${w.day}, lives ${w.lives}`);
}

// 5. A slug eating a ripe crop costs a life and names the cause.
{
  const w = createWorld(3);
  forceRipe(w, 2, 1, 'pumpkin');
  w.slugs.push({ col: 2, row: 1, tx: 2, ty: 1, speed: 0.45 });
  stepWorld(w, STEP);
  check('slug eating a ripe crop costs one life', w.lives === 2, `(lives ${w.lives})`);
  check('slug loss names the cause', w.cause.includes('slug') && w.cause.includes('pumpkin'), `(${w.cause})`);
}

// 6. Spray removes a slug on the gardener's bed.
{
  const w = createWorld(3);
  w.slugs.push({ col: 2, row: 1, tx: 2, ty: 1, speed: 0.45 });
  const before = w.score;
  const result = sprayPlot(w);
  check('spray removes the slug', result === 'sprayed' && w.slugs.length === 0, `(${result})`);
  check('spray pays +5', w.score === before + 5, `(${w.score - before})`);
}

// 7. A watered crop grows; 8. dry soil grows nothing.
{
  const w = createWorld(5);
  w.gardener.col = 0; w.gardener.row = 0;
  w.gardener.targetCol = 0; w.gardener.targetRow = 0;
  plantSeed(w, 'radish');
  const plot = w.plots[0];
  plot.water = 100;
  for (let i = 0; i < 60 * 7; i++) stepWorld(w, STEP);
  check('watered radish grows a stage in 7 s', plot.crop && plot.crop.stage >= 1, `(stage ${plot.crop?.stage})`);
  const w2 = createWorld(5);
  w2.gardener.col = 0; w2.gardener.row = 0;
  w2.gardener.targetCol = 0; w2.gardener.targetRow = 0;
  plantSeed(w2, 'radish');
  w2.plots[0].water = 0;
  for (let i = 0; i < 60 * 7; i++) stepWorld(w2, STEP);
  check('dry soil grows nothing in 7 s', w2.plots[0].crop && w2.plots[0].crop.stage === 0, `(stage ${w2.plots[0].crop?.stage})`);
}

// 9. A golden crop pays double — and spring rewards radish, so a golden
// spring radish pays 10 x 2 (season) x 2 (golden) = 40.
{
  const w = createWorld(11);
  const plot = forceRipe(w, 1, 1, 'radish');
  plot.crop.golden = true;
  const before = w.score;
  harvestPlot(w);
  check('golden spring radish pays 40', w.score - before === 40, `(+${w.score - before})`);
}

// 10. Two quick harvests chain a combo.
{
  const w = createWorld(11);
  forceRipe(w, 0, 0, 'radish');
  harvestPlot(w);
  forceRipe(w, 0, 1, 'radish');
  harvestPlot(w);
  check('second quick harvest chains combo x2', w.combo === 2, `(combo ${w.combo})`);
}

// 11. Clearing the season quota pays the bonus.
{
  const w = createWorld(11);
  w.harvestedThisSeason = 5; // season 1 quota is 6
  forceRipe(w, 0, 0, 'radish');
  const before = w.score;
  harvestPlot(w);
  check('season quota clear pays a bonus', w.score - before > 10, `(+${w.score - before})`);
  check('season clear is counted', w.seasonsCleared === 1);
}

// 12. Losing the last life ends the game with the score kept.
{
  const w = createWorld(3);
  w.lives = 1;
  forceRipe(w, 2, 1, 'pumpkin');
  const scoreBefore = w.score;
  w.slugs.push({ col: 2, row: 1, tx: 2, ty: 1, speed: 0.45 });
  stepWorld(w, STEP);
  check('last life lost ends the game', w.gameOver === true);
  check('final score is kept at game over', w.score === scoreBefore, `(${w.score})`);
}

// 13. A harvest shows a score popup that fades out.
{
  const w = createWorld(11);
  forceRipe(w, 0, 0, 'radish');
  harvestPlot(w);
  check('harvest shows a score popup', w.popups.length === 1 && w.popups[0].text.startsWith('+'), `(${w.popups[0]?.text})`);
  for (let i = 0; i < 60 * 2; i++) stepWorld(w, STEP);
  check('score popup fades out', w.popups.length === 0);
}

// 14. Planting with no seeds fails gracefully, and planting on a
// planted bed is refused.
{
  const w = createWorld(11);
  w.seeds.radish = 0;
  w.gardener.col = 0; w.gardener.row = 0;
  check('planting with no seeds is refused', plantSeed(w, 'radish') === 'no seeds');
  w.seeds.radish = 1;
  plantSeed(w, 'radish');
  check('planting on a planted bed is refused', plantSeed(w, 'radish') === 'already planted');
}

console.log(`SIM: ${passed} passed, ${failed} failed`);
process.exitCode = failed === 0 ? 0 : 1;
