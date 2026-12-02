// Sprout Keeper — keyboard and mouse input, turned into garden actions.
// Keys: WASD/arrows walk, 1/2/3 plant a seed, Space water, H harvest,
// X spray a pest, P pause, R restart, Enter start. Clicking a bed walks
// the gardener there; clicking a tool button picks the tool, and clicking
// a bed with a tool uses it at once.

import { moveGardener, walkTo, plantSeed, waterPlot, harvestPlot, sprayPlot } from './world.js';
import { CROP_ORDER } from './config.js';

export function createInput(getWorld, hooks) {
  const worldOf = () => getWorld();
  let selectedTool = 'plant';
  let selectedCrop = 'radish';
  const state = {
    get tool() { return selectedTool; },
    get crop() { return selectedCrop; },
    setTool(tool) { selectedTool = tool; hooks.onTool(tool, selectedCrop); },
    setCrop(crop) { selectedCrop = crop; hooks.onTool(selectedTool, crop); },
  };

  function useToolAt(col, row) {
    walkTo(worldOf(), col, row);
    // Act once the gardener arrives: the main loop applies the pending
    // action when the gardener reaches the target bed.
    hooks.queueAction({ tool: selectedTool, crop: selectedCrop, col, row });
  }

  function doTool(tool, crop) {
    const world = worldOf();
    if (tool === 'plant') return plantSeed(world, crop);
    if (tool === 'water') return waterPlot(world);
    if (tool === 'harvest') return harvestPlot(world);
    if (tool === 'spray') return sprayPlot(world);
    return '';
  }

  function onKey(event) {
    const world = worldOf();
    const key = event.key.toLowerCase();
    if (key === 'enter' && hooks.onStart) { hooks.onStart(); return; }
    if (key === 'p' && hooks.onPause) { hooks.onPause(); return; }
    if (key === 'r' && hooks.onRestart) { hooks.onRestart(); return; }
    if (world.gameOver) return;
    if (key === 'arrowup' || key === 'w') moveGardener(world, 0, -1);
    else if (key === 'arrowdown' || key === 's') moveGardener(world, 0, 1);
    else if (key === 'arrowleft' || key === 'a') moveGardener(world, -1, 0);
    else if (key === 'arrowright' || key === 'd') moveGardener(world, 1, 0);
    else if (key === '1') { state.setCrop('radish'); state.setTool('plant'); }
    else if (key === '2') { state.setCrop('carrot'); state.setTool('plant'); }
    else if (key === '3') { state.setCrop('pumpkin'); state.setTool('plant'); }
    else if (key === ' ') { event.preventDefault(); doTool('water'); }
    else if (key === 'h') doTool('harvest');
    else if (key === 'x') doTool('spray');
    hooks.onTool(selectedTool, selectedCrop);
  }

  function onPointer(event, canvas, scale) {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) / scale;
    const y = (event.clientY - rect.top) / scale;
    const col = Math.floor((x - 60) / 140);
    const row = Math.floor((y - 86) / 112);
    if (col < 0 || col >= 6 || row < 0 || row >= 4) return;
    useToolAt(col, row);
  }

  return { state, onKey, onPointer, doTool };
}

export { CROP_ORDER };
