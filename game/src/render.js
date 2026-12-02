// Sprout Keeper — draws the garden on a canvas: beds, crops at every
// stage, the gardener with the watering can in hand, slugs, particles,
// popups and the season banner. Big, bright and readable at thumbnail size.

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
  CROPS,
  SEASONS,
  COLOURS,
} from './config.js';
import { plotCentre, seasonInfo } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCrop(ctx, cx, cy, crop, t) {
  const def = CROPS[crop.type];
  const ripe = crop.stage >= def.stages;
  const pulse = ripe ? 1 + Math.sin(t * 5) * 0.07 : 1;
  const fy = cy + 6; // fruit centre
  if (crop.golden) {
    // Big gold halo so a golden crop reads across the whole garden.
    const glow = ctx.createRadialGradient(cx, fy, 6, cx, fy, 62);
    glow.addColorStop(0, 'rgba(255, 215, 0, 0.6)');
    glow.addColorStop(1, 'rgba(255, 215, 0, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, fy, 62, 0, Math.PI * 2);
    ctx.fill();
  } else if (ripe) {
    // Soft white ring around anything ready to harvest.
    const glow = ctx.createRadialGradient(cx, fy, 6, cx, fy, 40);
    glow.addColorStop(0, 'rgba(255, 255, 255, 0.35)');
    glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, fy, 40, 0, Math.PI * 2);
    ctx.fill();
  }
  if (crop.stage === 0) {
    // Seeds: five pale dots in the soil.
    ctx.fillStyle = '#e8dcc8';
    for (const [dx, dy] of [[-14, 8], [-6, -2], [4, 6], [12, -2], [0, 10]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  // Leaves grow with the stage — big and leafy, never a dot.
  const leafSize = 16 + crop.stage * 9;
  ctx.fillStyle = def.leaf;
  for (const [dx, dy, rot] of [[-1, -1, -0.6], [1, -1, 0.6], [0, -1.5, 0], [-0.5, -0.8, -1.1], [0.5, -0.8, 1.1]]) {
    ctx.beginPath();
    ctx.ellipse(cx + dx * leafSize * 0.5, cy + dy * leafSize * 0.42, leafSize * 0.55, leafSize * 0.3, rot, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = def.stem;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx, cy + 14);
  ctx.lineTo(cx, cy - leafSize * 0.45);
  ctx.stroke();
  if (crop.stage >= 1) {
    // The fruit: a different, unmistakable shape per crop, big when ripe.
    const r = (ripe ? 21 : 11 + crop.stage * 3) * pulse;
    ctx.fillStyle = def.fruit;
    if (crop.type === 'carrot') {
      // Orange cone pointing into the soil, wide leafy top.
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.9, fy - r * 0.7);
      ctx.lineTo(cx + r * 0.9, fy - r * 0.7);
      ctx.lineTo(cx, fy + r * 1.5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#d35400';
      ctx.lineWidth = 2;
      for (const dy of [-0.2, 0.25, 0.7]) {
        ctx.beginPath();
        ctx.moveTo(cx - r * 0.55, fy + r * dy);
        ctx.lineTo(cx + r * 0.55, fy + r * dy);
        ctx.stroke();
      }
    } else if (crop.type === 'pumpkin') {
      // Big ribbed orange sphere with a stem.
      ctx.beginPath();
      ctx.arc(cx, fy, r * 1.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(180, 80, 0, 0.55)';
      ctx.lineWidth = 3;
      for (const dx of [-0.6, 0, 0.6]) {
        ctx.beginPath();
        ctx.ellipse(cx + dx * r * 0.5, fy, r * 0.55, r * 1.2, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.strokeStyle = def.stem;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx, fy - r * 1.2);
      ctx.lineTo(cx + 4, fy - r * 1.6);
      ctx.stroke();
    } else {
      // Radish: round pink bulb, half-buried, with a white root tip.
      ctx.beginPath();
      ctx.arc(cx, fy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.moveTo(cx - 5, fy + r * 0.7);
      ctx.lineTo(cx + 5, fy + r * 0.7);
      ctx.lineTo(cx, fy + r * 1.5);
      ctx.closePath();
      ctx.fill();
    }
    // Gloss highlight.
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.arc(cx - r * 0.35, fy - r * 0.4, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
    if (ripe) {
      // Big sparkle cross on a ripe crop.
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      const s = 10;
      ctx.beginPath();
      ctx.moveTo(cx - s, fy);
      ctx.lineTo(cx + s, fy);
      ctx.moveTo(cx, fy - s);
      ctx.lineTo(cx, fy + s);
      ctx.stroke();
    }
  }
  if (crop.golden) {
    ctx.fillStyle = '#ffd700';
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.lineWidth = 4;
    ctx.strokeText('★', cx + 30, cy - 22);
    ctx.fillText('★', cx + 30, cy - 22);
  }
}

function drawSlug(ctx, slug, t) {
  const c = plotCentre(slug.col, slug.row);
  const wob = Math.sin(t * 6 + slug.col * 3) * 2;
  // Pulsing red danger ring: the threat must be obvious at a glance.
  const ringR = 34 + Math.sin(t * 5) * 4;
  ctx.strokeStyle = 'rgba(255, 70, 60, 0.85)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(c.x, c.y + 12, ringR, 0, Math.PI * 2);
  ctx.stroke();
  // Slime trail behind it.
  ctx.fillStyle = 'rgba(190, 160, 255, 0.5)';
  for (const [dx, dy, r] of [[-34, 18, 5], [-26, 22, 4], [-42, 14, 4]]) {
    ctx.beginPath();
    ctx.arc(c.x + dx, c.y + dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = COLOURS.slug;
  ctx.beginPath();
  ctx.ellipse(c.x, c.y + 16 + wob * 0.3, 28, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(c.x + 17, c.y + 4 + wob * 0.3, 13, 0, Math.PI * 2);
  ctx.fill();
  // Darker back stripe.
  ctx.fillStyle = 'rgba(60, 30, 110, 0.5)';
  ctx.beginPath();
  ctx.ellipse(c.x - 4, c.y + 10 + wob * 0.3, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Eye stalks.
  ctx.strokeStyle = COLOURS.slug;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(c.x + 11, c.y - 4);
  ctx.lineTo(c.x + 8, c.y - 18);
  ctx.moveTo(c.x + 21, c.y - 4);
  ctx.lineTo(c.x + 23, c.y - 18);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(c.x + 8, c.y - 19, 4.5, 0, Math.PI * 2);
  ctx.arc(c.x + 23, c.y - 19, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(c.x + 8, c.y - 19, 2.2, 0, Math.PI * 2);
  ctx.arc(c.x + 23, c.y - 19, 2.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawGardener(ctx, world, t) {
  const g = world.gardener;
  const c = plotCentre(g.col, g.row);
  const bob = Math.sin(t * 4) * 2;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(c.x, c.y + 34, 30, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body: green shirt, straw hat — a third bigger than before.
  ctx.fillStyle = COLOURS.gardenerShirt;
  roundRect(ctx, c.x - 20, c.y - 8 + bob, 40, 34, 10);
  ctx.fill();
  // Apron straps.
  ctx.fillStyle = '#ffd54f';
  ctx.fillRect(c.x - 14, c.y - 8 + bob, 6, 34);
  ctx.fillRect(c.x + 8, c.y - 8 + bob, 6, 34);
  ctx.fillStyle = '#ffdb99';
  ctx.beginPath();
  ctx.arc(c.x, c.y - 21 + bob, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8b64c';
  ctx.beginPath();
  ctx.ellipse(c.x, c.y - 26 + bob, 27, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2e7d32';
  ctx.beginPath();
  ctx.arc(c.x - 6, c.y - 22 + bob, 2.5, 0, Math.PI * 2);
  ctx.arc(c.x + 6, c.y - 22 + bob, 2.5, 0, Math.PI * 2);
  ctx.fill();
  // Smile.
  ctx.strokeStyle = '#7a4a21';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(c.x, c.y - 16 + bob, 6, 0.2, Math.PI - 0.2);
  ctx.stroke();
  // The watering can, held out to the right, big and blue.
  ctx.fillStyle = COLOURS.can;
  roundRect(ctx, c.x + 16, c.y - 2 + bob, 24, 17, 5);
  ctx.fill();
  ctx.strokeStyle = COLOURS.can;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(c.x + 38, c.y + 3 + bob);
  ctx.lineTo(c.x + 54, c.y - 10 + bob);
  ctx.stroke();
  // Water drops falling from the spout.
  ctx.fillStyle = '#bbdefb';
  for (const [dx, dy] of [[0, 0], [7, -4], [4, 5], [10, 2]]) {
    ctx.beginPath();
    ctx.arc(c.x + 56 + dx, c.y - 12 + dy + bob, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Selection ring on the gardener's plot.
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 6]);
  roundRect(ctx, GRID_X + g.col * (PLOT_W + PLOT_GAP) - 3, GRID_Y + g.row * (PLOT_H + PLOT_GAP) - 3, PLOT_W + 6, PLOT_H + 6, 12);
  ctx.stroke();
  ctx.setLineDash([]);
}

export function render(ctx, world) {
  const t = world.time;
  const season = seasonInfo(world);
  // Bright, saturated grass with a strong season wash.
  ctx.fillStyle = COLOURS.grass;
  ctx.fillRect(0, 0, ARENA_W, ARENA_H);
  ctx.fillStyle = season.sky;
  ctx.globalAlpha = 0.3;
  ctx.fillRect(0, 0, ARENA_W, ARENA_H);
  ctx.globalAlpha = 1;
  // Warm sun in the top-right grass corner.
  const sunX = ARENA_W - 22;
  const sunY = 26;
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 30);
  sunGlow.addColorStop(0, 'rgba(255, 240, 150, 0.9)');
  sunGlow.addColorStop(1, 'rgba(255, 240, 150, 0)');
  ctx.fillStyle = sunGlow;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffeb3b';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 12, 0, Math.PI * 2);
  ctx.fill();
  // Grass tufts in the margins.
  ctx.strokeStyle = COLOURS.grassDark;
  ctx.lineWidth = 2;
  for (let i = 0; i < 60; i++) {
    const x = ((i * 173) % 1220) + 10;
    const y = ((i * 97) % 580) + 10;
    if (x > GRID_X - 20 && x < GRID_X + GRID_COLS * (PLOT_W + PLOT_GAP) + 20
      && y > GRID_Y - 20 && y < GRID_Y + GRID_ROWS * (PLOT_H + PLOT_GAP) + 20) continue;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 4, y - 8);
    ctx.moveTo(x + 4, y);
    ctx.lineTo(x + 7, y - 9);
    ctx.stroke();
  }
  // Wildflowers in the grass strips.
  const flowers = [[70, 24, '#ff8fb3'], [220, 40, '#ffd54f'], [420, 18, '#fff'], [700, 44, '#ff8fb3'], [900, 20, '#ffd54f'], [1100, 42, '#fff'], [60, 572, '#ffd54f'], [300, 580, '#ff8fb3'], [640, 574, '#fff'], [980, 580, '#ff8fb3'], [1180, 570, '#ffd54f']];
  for (const [fx, fy, fc] of flowers) {
    ctx.fillStyle = fc;
    for (const [dx, dy] of [[-5, 0], [5, 0], [0, -5], [0, 5]]) {
      ctx.beginPath();
      ctx.arc(fx + dx, fy + dy, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ff9800';
    ctx.beginPath();
    ctx.arc(fx, fy, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Two butterflies drifting over the grass.
  for (const [bx, by, ph] of [[300, 30, 0], [860, 576, 2]]) {
    const wx = bx + Math.sin(t * 1.5 + ph) * 14;
    const wy = by + Math.cos(t * 2 + ph) * 6;
    const flap = Math.sin(t * 10 + ph) * 0.5;
    ctx.fillStyle = '#e1bee7';
    ctx.beginPath();
    ctx.ellipse(wx - 6, wy, 7, 4 + flap * 3, -0.4, 0, Math.PI * 2);
    ctx.ellipse(wx + 6, wy, 7, 4 + flap * 3, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6a1b9a';
    ctx.beginPath();
    ctx.arc(wx, wy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Wooden fence around the garden.
  const fx0 = GRID_X - 14;
  const fy0 = GRID_Y - 14;
  const fx1 = GRID_X + GRID_COLS * (PLOT_W + PLOT_GAP) - PLOT_GAP + 14;
  const fy1 = GRID_Y + GRID_ROWS * (PLOT_H + PLOT_GAP) - PLOT_GAP + 14;
  ctx.strokeStyle = '#8d6e3f';
  ctx.lineWidth = 6;
  ctx.strokeRect(fx0, fy0, fx1 - fx0, fy1 - fy0);
  ctx.fillStyle = '#a9824f';
  for (let px = fx0; px <= fx1; px += 120) {
    ctx.fillRect(px - 5, fy0 - 10, 10, 20);
    ctx.fillRect(px - 5, fy1 - 10, 10, 20);
  }
  for (let py = fy0 + 60; py <= fy1; py += 120) {
    ctx.fillRect(fx0 - 10, py - 5, 20, 10);
    ctx.fillRect(fx1 - 10, py - 5, 20, 10);
  }
  // Beds.
  for (const plot of world.plots) {
    const x = GRID_X + plot.col * (PLOT_W + PLOT_GAP);
    const y = GRID_Y + plot.row * (PLOT_H + PLOT_GAP);
    ctx.fillStyle = COLOURS.bed;
    roundRect(ctx, x - 4, y - 4, PLOT_W + 8, PLOT_H + 8, 12);
    ctx.fill();
    const wet = plot.water / 100;
    ctx.fillStyle = wet > 0.5 ? COLOURS.soilWet : wet > 0.2 ? COLOURS.soil : COLOURS.soilDry;
    roundRect(ctx, x, y, PLOT_W, PLOT_H, 10);
    ctx.fill();
    // Furrows.
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 3;
    for (let f = 1; f <= 3; f++) {
      ctx.beginPath();
      ctx.moveTo(x + 8, y + (f * PLOT_H) / 4);
      ctx.lineTo(x + PLOT_W - 8, y + (f * PLOT_H) / 4);
      ctx.stroke();
    }
    // Soil speckles (deterministic per plot) and cracks when bone dry.
    const seed = plot.col * 7 + plot.row * 13;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    for (let s = 0; s < 8; s++) {
      const sx = x + 14 + ((seed * 31 + s * 53) % (PLOT_W - 28));
      const sy = y + 12 + ((seed * 17 + s * 37) % (PLOT_H - 30));
      ctx.beginPath();
      ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    if (wet > 0.5) {
      ctx.fillStyle = 'rgba(120, 190, 255, 0.5)';
      for (let s = 0; s < 5; s++) {
        const sx = x + 20 + ((seed * 41 + s * 61) % (PLOT_W - 40));
        const sy = y + 16 + ((seed * 23 + s * 47) % (PLOT_H - 36));
        ctx.beginPath();
        ctx.arc(sx, sy, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (wet <= 0.2) {
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 30, y + 20);
      ctx.lineTo(x + 44, y + 34);
      ctx.lineTo(x + 38, y + 48);
      ctx.moveTo(x + PLOT_W - 40, y + 30);
      ctx.lineTo(x + PLOT_W - 26, y + 44);
      ctx.stroke();
    }
    // Moisture bar at the plot's foot.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(x + 8, y + PLOT_H - 12, PLOT_W - 16, 6);
    ctx.fillStyle = plot.water > 20 ? '#42a5f5' : '#ff7043';
    ctx.fillRect(x + 8, y + PLOT_H - 12, (PLOT_W - 16) * (plot.water / 100), 6);
    if (plot.crop) {
      const c = plotCentre(plot.col, plot.row);
      drawCrop(ctx, c.x, c.y - 6, plot.crop, t);
    }
  }
  for (const slug of world.slugs) drawSlug(ctx, slug, t);
  drawGardener(ctx, world, t);
  // Particles.
  for (const p of world.particles) {
    const c = { x: GRID_X + p.col * (PLOT_W + PLOT_GAP), y: GRID_Y + p.row * (PLOT_H + PLOT_GAP) };
    ctx.globalAlpha = Math.max(0, p.life / 0.7);
    ctx.fillStyle = p.colour;
    ctx.beginPath();
    ctx.arc(c.x, c.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Score popups, kept below the HUD.
  ctx.textAlign = 'center';
  for (const p of world.popups) {
    const c = plotCentre(p.col, p.row);
    const y = Math.max(150, c.y - 34 - (1.4 - p.life) * 30);
    ctx.globalAlpha = Math.min(1, p.life);
    ctx.font = 'bold 30px sans-serif';
    ctx.fillStyle = '#ffd54f';
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 4;
    ctx.strokeText(p.text, c.x, y);
    ctx.fillText(p.text, c.x, y);
  }
  ctx.globalAlpha = 1;
  // Season banner.
  if (world.banner) {
    ctx.font = 'bold 34px sans-serif';
    const w = ctx.measureText(world.banner).width + 48;
    ctx.fillStyle = 'rgba(20, 40, 16, 0.85)';
    roundRect(ctx, (ARENA_W - w) / 2, 220, w, 58, 14);
    ctx.fill();
    ctx.fillStyle = '#fff8e7';
    ctx.textAlign = 'center';
    ctx.fillText(world.banner, ARENA_W / 2, 258);
  }
}

export { SEASONS };
