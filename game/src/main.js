// Sprout Keeper — boot, the fixed-step loop, HUD and screens.
// The world is pure logic in world.js; this file owns the DOM and the
// canvas, and nothing else.

import { ARENA_W, ARENA_H, CROPS, CROP_ORDER, DAYS_PER_SEASON, DAY_LENGTH } from './config.js';
import {
  createWorld,
  stepWorld,
  seasonInfo,
  quota,
  STEP,
} from './world.js';
import { render } from './render.js';
import { createInput } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 1);

let world = shot ? stageShot(shot, seed) : createWorld(seed);
let screen = shot ? (shot === 'title' ? 'title' : shot === 'over' ? 'over' : 'play') : 'title';
let pendingAction = null;
let last = performance.now();
let acc = 0;

const panels = {
  title: document.getElementById('panel-title'),
  pause: document.getElementById('panel-pause'),
  over: document.getElementById('panel-over'),
};

function fillOverPanel() {
  document.getElementById('over-score').textContent = `Final score ${world.score}`;
  document.getElementById('over-stats').textContent =
    `Seasons cleared: ${world.seasonsCleared} · Harvested: ${world.harvestedTotal} crops · Best combo: ×${world.bestCombo}`;
  document.getElementById('over-cause').textContent = world.cause;
}

function showScreen(name) {
  screen = name;
  if (name === 'over') fillOverPanel();
  for (const [key, el] of Object.entries(panels)) el.classList.toggle('show', key === name);
}

function restart() {
  world = createWorld(seed);
  pendingAction = null;
  showScreen('play');
}

const input = createInput(() => world, {
  onStart() {
    if (screen === 'title' || screen === 'over') restart();
  },
  onPause() {
    if (screen === 'play') showScreen('pause');
    else if (screen === 'pause') showScreen('play');
  },
  onRestart() { restart(); },
  onTool(tool, crop) { updateToolLabel(tool, crop); },
  queueAction(action) { pendingAction = action; },
});

function updateToolLabel(tool, crop) {
  const el = document.getElementById('tool-label');
  const names = { plant: 'PLANT', water: 'WATER', harvest: 'HARVEST', spray: 'SPRAY' };
  const cropName = tool === 'plant' ? ` ${CROPS[crop].name.toUpperCase()}` : '';
  el.textContent = `TOOL: ${names[tool]}${cropName} — watering can in hand`;
  document.querySelectorAll('#tools .tool').forEach((btn) => {
    const active = btn.dataset.tool === tool
      && (tool !== 'plant' || btn.dataset.crop === crop);
    btn.classList.toggle('active', active);
  });
}

document.getElementById('btn-start').addEventListener('click', () => restart());
document.getElementById('btn-restart').addEventListener('click', () => restart());
document.querySelectorAll('#tools .tool').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (btn.dataset.tool === 'plant') input.state.setCrop(btn.dataset.crop);
    input.state.setTool(btn.dataset.tool);
  });
});
window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
  input.onKey(e);
});
canvas.addEventListener('pointerdown', (e) => {
  if (screen !== 'play') return;
  const scale = canvas.getBoundingClientRect().width / ARENA_W;
  input.onPointer(e, canvas, scale);
});

function updateHud() {
  const season = seasonInfo(world);
  document.getElementById('hud-season').innerHTML =
    `SEASON ${world.season} · ${season.name}<small>DAY ${world.day}/${DAYS_PER_SEASON} — ${Math.ceil(DAY_LENGTH - world.dayTime)}s left</small>`;
  const scoreEl = document.getElementById('hud-score');
  scoreEl.innerHTML = `SCORE ${world.score} <small>${world.combo > 1 ? 'COMBO ×' + world.combo : ''}</small>`;
  document.getElementById('hud-lives').textContent = '♥'.repeat(world.lives) + '♡'.repeat(Math.max(0, 3 - world.lives));
  const q = quota(world);
  document.getElementById('quota-label').textContent =
    `HARVEST ${world.harvestedThisSeason}/${q} — clear the season quota for a bonus`;
  document.getElementById('quota-fill').style.width = `${Math.min(100, (world.harvestedThisSeason / q) * 100)}%`;
  const seedBits = CROP_ORDER.map((type) => {
    const dot = `<span class="seed-dot" style="background:${CROPS[type].fruit}"></span>`;
    return `${dot}${CROPS[type].name} ×${world.seeds[type]}`;
  }).join(' · ');
  document.getElementById('inv-seeds').innerHTML = `SEEDS — ${seedBits}`;
  document.getElementById('inv-harvest').textContent =
    `HARVEST — Radish ${world.harvests.radish} · Carrot ${world.harvests.carrot} · Pumpkin ${world.harvests.pumpkin} · ★ Gold ${world.harvests.golden}`;
  const cal = document.getElementById('calendar');
  let days = '';
  for (let d = 1; d <= DAYS_PER_SEASON; d++) {
    const cls = d < world.day ? 'day done' : d === world.day ? 'day now' : 'day';
    days += `<span class="${cls}">${d}</span>`;
  }
  cal.innerHTML = `SEASON CALENDAR ${days} <span>${season.name} rewards ${CROPS[season.reward].name} ×2</span>`;
}

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (screen === 'play') {
    acc += dt;
    while (acc >= STEP) {
      stepWorld(world, STEP);
      acc -= STEP;
    }
    // A clicked bed acts once the gardener walks onto it.
    if (pendingAction) {
      const g = world.gardener;
      if (g.col === pendingAction.col && g.row === pendingAction.row) {
        input.doTool(pendingAction.tool, pendingAction.crop);
        pendingAction = null;
      }
    }
    if (world.gameOver) {
      showScreen('over');
    }
  }
  render(ctx, world);
  updateHud();
  if (!window.__shotReady) window.__shotReady = true;
  requestAnimationFrame(frame);
}

// Fit the whole page (HUD + garden + inventory bar) into the window, so
// a 1280x800 screenshot shows the complete game, bottom bar included.
function fit() {
  const wrap = document.getElementById('wrap');
  const s = Math.min(1, window.innerWidth / 1240, window.innerHeight / wrap.offsetHeight);
  wrap.style.transform = `scale(${s})`;
  wrap.style.transformOrigin = 'top center';
}
window.addEventListener('resize', fit);
fit();

updateToolLabel('plant', 'radish');
if (shot === 'title') showScreen('title');
else if (shot === 'over') showScreen('over');
else showScreen('play');
requestAnimationFrame(frame);
