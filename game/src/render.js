// FLIPSTEAD's art, all of it drawn here on the canvas: the dusk sky with its sun, clouds and far
// isles; the two block isles with a texture per kind; the walker in a small explorer's suit; the
// shard glow, debris particles, aim and cracks; the HUD of sunshards, score, lives, gravity and
// hotbar; and the title, pause, victory and game-over screens.
import {
  AIR, AMBER, BARK, BASALT, BLOCKS, CANOPY, CLOUD, EMBER, HOTBAR, LIVES, LOAM, PLAYER, SHARD, SHARDS, STONE, TILE, TURF, VIEW,
} from './config.js';
import { MODE_OVER, MODE_PAUSED, MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';
import { hash2 } from './random.js';

const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
const MONO = '"SFMono-Regular", ui-monospace, "Cascadia Mono", Consolas, monospace';
const T = TILE;

export function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function round(g, x, y, w, h, r) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}

function spaced(g, text, x, y, spacing) {
  let cursor = x;
  for (const ch of text) {
    g.fillText(ch, cursor, y);
    cursor += g.measureText(ch).width + spacing;
  }
}

function spacedWidth(g, text, spacing) {
  let total = 0;
  for (const ch of text) total += g.measureText(ch).width + spacing;
  return total - spacing;
}

export function createRenderer(canvas) {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const g = canvas.getContext('2d');

  // ---------------------------------------------------------------------------------------------
  // The tile textures. Each one is a flat face, a bevel and a few seeded marks, so blocks read as
  // hand-made voxels and never shimmer from frame to frame.
  // ---------------------------------------------------------------------------------------------
  function tile(id, sx, sy, wx, wy, time, aboveAir, belowAir) {
    const block = BLOCKS[id];
    const face = block.face;
    if (id === TURF) {
      g.fillStyle = '#7c4e33';
      g.fillRect(sx, sy, T, T);
      g.fillStyle = '#8d5b3b';
      g.fillRect(sx + 2, sy + T * 0.34, T - 4, 3);
      const band = T * 0.34;
      g.fillStyle = '#5cae72';
      g.beginPath();
      g.moveTo(sx, sy);
      g.lineTo(sx + T, sy);
      g.lineTo(sx + T, sy + band);
      for (let i = 4; i >= 0; i -= 1) {
        const px = sx + (i / 4) * T;
        g.lineTo(px, sy + band + Math.sin(i * 2.1 + wx) * 2.4 + 1);
      }
      g.closePath();
      g.fill();
      g.fillStyle = '#7ac98a';
      g.fillRect(sx, sy, T, 4);
      g.strokeStyle = 'rgba(38,92,58,0.55)';
      g.lineWidth = 1.4;
      for (let i = 0; i < 3; i += 1) {
        const px = sx + 6 + hash2(wx, wy, i + 3) * (T - 12);
        const py = sy + band - 3 + hash2(wx, wy, i + 9) * 3;
        g.beginPath();
        g.moveTo(px, py + 4);
        g.lineTo(px + (hash2(wx, wy, i + 5) - 0.5) * 5, py - 3);
        g.stroke();
      }
      g.fillStyle = 'rgba(255,255,255,0.16)';
      g.fillRect(sx, sy, T, 2);
      return;
    }
    if (id === CLOUD) {
      g.fillStyle = '#b7c9dc';
      g.fillRect(sx, sy, T, T);
      g.fillStyle = '#dcebf7';
      g.beginPath();
      g.arc(sx + T * 0.34, sy + T * 0.42, T * 0.28, 0, Math.PI * 2);
      g.arc(sx + T * 0.68, sy + T * 0.5, T * 0.24, 0, Math.PI * 2);
      g.arc(sx + T * 0.52, sy + T * 0.32, T * 0.26, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = 'rgba(255,255,255,0.55)';
      g.beginPath();
      g.arc(sx + T * 0.4, sy + T * 0.32, T * 0.13, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = 'rgba(120,148,176,0.5)';
      g.lineWidth = 1;
      g.strokeRect(sx + 0.5, sy + 0.5, T - 1, T - 1);
      return;
    }
    if (id === EMBER) {
      const grad = g.createLinearGradient(sx, sy, sx, sy + T);
      grad.addColorStop(0, '#ffb15c');
      grad.addColorStop(0.5, '#f2652f');
      grad.addColorStop(1, '#c9341a');
      g.fillStyle = grad;
      g.fillRect(sx, sy, T, T);
      g.strokeStyle = 'rgba(255,230,160,0.8)';
      g.lineWidth = 2;
      for (let row = 0; row < 2; row += 1) {
        g.beginPath();
        for (let i = 0; i <= 8; i += 1) {
          const px = sx + (i / 8) * T;
          const py = sy + T * (0.3 + row * 0.36) + Math.sin(i * 1.7 + time * 3 + row * 2 + wx) * 3;
          if (i === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        }
        g.stroke();
      }
      g.fillStyle = 'rgba(255,240,190,0.85)';
      for (let i = 0; i < 2; i += 1) {
        const bx = sx + T * (0.25 + hash2(wx, wy, i) * 0.5);
        const by = sy + T * (0.5 - ((time * 0.4 + hash2(wx, wy, i + 4)) % 1) * 0.5);
        g.beginPath();
        g.arc(bx, by, 2.2, 0, Math.PI * 2);
        g.fill();
      }
      return;
    }

    g.fillStyle = face;
    g.fillRect(sx, sy, T, T);

    if (id === LOAM) {
      g.fillStyle = 'rgba(90,54,34,0.55)';
      for (let i = 0; i < 5; i += 1) {
        const px = sx + hash2(wx, wy, i) * (T - 5);
        const py = sy + hash2(wx, wy, i + 11) * (T - 5);
        g.fillRect(px, py, 3, 3);
      }
      g.fillStyle = 'rgba(214,164,120,0.35)';
      for (let i = 0; i < 3; i += 1) {
        const px = sx + hash2(wx, wy, i + 21) * (T - 6);
        const py = sy + hash2(wx, wy, i + 31) * (T - 6);
        g.fillRect(px, py, 4, 2);
      }
    } else if (id === STONE) {
      g.fillStyle = 'rgba(44,54,68,0.45)';
      for (let i = 0; i < 4; i += 1) {
        const px = sx + hash2(wx, wy, i) * (T - 8);
        const py = sy + hash2(wx, wy, i + 7) * (T - 8);
        g.fillRect(px, py, 5 + hash2(wx, wy, i + 2) * 4, 2.5);
      }
      g.strokeStyle = 'rgba(160,175,195,0.28)';
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(sx + 5, sy + T * 0.66);
      g.lineTo(sx + T * 0.4, sy + T * 0.5);
      g.lineTo(sx + T * 0.62, sy + T * 0.56);
      g.stroke();
    } else if (id === BARK) {
      g.fillStyle = 'rgba(40,26,18,0.55)';
      for (let i = 0; i < 3; i += 1) {
        const px = sx + 5 + i * (T / 3);
        g.fillRect(px, sy + 2, 2.4, T - 4);
      }
      g.fillStyle = 'rgba(160,116,86,0.35)';
      g.fillRect(sx + 2, sy + 3, 2, T - 6);
    } else if (id === CANOPY) {
      g.fillStyle = '#256d4f';
      g.fillRect(sx, sy, T, T);
      g.fillStyle = '#3fa97b';
      for (let i = 0; i < 4; i += 1) {
        const px = sx + T * (0.2 + hash2(wx, wy, i) * 0.6);
        const py = sy + T * (0.2 + hash2(wx, wy, i + 6) * 0.6);
        g.beginPath();
        g.arc(px, py, T * 0.19, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = 'rgba(160,232,190,0.5)';
      g.beginPath();
      g.arc(sx + T * 0.4, sy + T * 0.3, T * 0.07, 0, Math.PI * 2);
      g.fill();
    } else if (id === AMBER) {
      g.fillStyle = 'rgba(44,54,68,0.5)';
      g.fillRect(sx + 4, sy + 5, T - 8, T - 10);
      for (let i = 0; i < 3; i += 1) {
        const px = sx + T * (0.28 + hash2(wx, wy, i) * 0.44);
        const py = sy + T * (0.28 + hash2(wx, wy, i + 3) * 0.44);
        const glow = g.createRadialGradient(px, py, 1, px, py, T * 0.2);
        glow.addColorStop(0, '#ffe3a0');
        glow.addColorStop(0.55, '#f2b04a');
        glow.addColorStop(1, 'rgba(210,130,40,0)');
        g.fillStyle = glow;
        g.beginPath();
        g.arc(px, py, T * 0.22, 0, Math.PI * 2);
        g.fill();
      }
    } else if (id === BASALT) {
      g.fillStyle = '#262b37';
      g.fillRect(sx, sy, T, T);
      g.strokeStyle = 'rgba(90,102,124,0.35)';
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(sx + 3, sy + T - 5);
      g.lineTo(sx + T - 5, sy + 4);
      g.stroke();
      g.fillStyle = 'rgba(120,134,158,0.25)';
      g.fillRect(sx + 4, sy + 4, 5, 3);
    } else if (id === SHARD) {
      g.fillStyle = '#4a5668';
      g.fillRect(sx, sy, T, T);
      g.fillStyle = 'rgba(30,38,50,0.5)';
      g.fillRect(sx + 4, sy + 5, T - 8, T - 10);
    }

    // Bevel: lit top-left, shadowed bottom-right, with a bright rim where the block faces air.
    g.fillStyle = 'rgba(255,255,255,0.10)';
    g.fillRect(sx, sy, T, 2);
    g.fillStyle = 'rgba(0,0,0,0.16)';
    g.fillRect(sx, sy + T - 2.5, T, 2.5);
    if (aboveAir) {
      g.fillStyle = 'rgba(255,255,255,0.20)';
      g.fillRect(sx, sy, T, 2);
    }
    if (belowAir) {
      g.fillStyle = 'rgba(0,0,0,0.28)';
      g.fillRect(sx, sy + T - 4, T, 4);
    }
    g.strokeStyle = 'rgba(0,0,0,0.10)';
    g.lineWidth = 1;
    g.strokeRect(sx + 0.5, sy + 0.5, T - 1, T - 1);
  }

  // ---------------------------------------------------------------------------------------------
  // The sky and its far isles, in screen space with a slow parallax.
  // ---------------------------------------------------------------------------------------------
  function drawSky(camera, time) {
    const grad = g.createLinearGradient(0, 0, 0, VIEW.height);
    grad.addColorStop(0, '#0c1630');
    grad.addColorStop(0.34, '#254566');
    grad.addColorStop(0.62, '#7a6a76');
    grad.addColorStop(0.8, '#d9916a');
    grad.addColorStop(1, '#f4c98b');
    g.fillStyle = grad;
    g.fillRect(0, 0, VIEW.width, VIEW.height);

    g.save();
    g.globalAlpha = 0.65;
    for (let i = 0; i < 46; i += 1) {
      const sx = hash2(i, 3, 1) * VIEW.width;
      const sy = hash2(i, 7, 2) * VIEW.height * 0.45;
      const twinkle = 0.4 + 0.6 * Math.sin(time * 1.1 + i * 1.7) ** 2;
      g.fillStyle = `rgba(220,236,255,${0.14 + twinkle * 0.42})`;
      g.fillRect(sx, sy, 1.6, 1.6);
    }
    g.restore();

    // The sun, low over the horizon of the far isles.
    const sunX = VIEW.width * 0.73 - camera.x * 0.03;
    const sunY = VIEW.height * 0.34 - camera.y * 0.05 + 40;
    const halo = g.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
    halo.addColorStop(0, 'rgba(255,238,198,0.95)');
    halo.addColorStop(0.18, 'rgba(255,210,140,0.55)');
    halo.addColorStop(0.55, 'rgba(246,150,94,0.16)');
    halo.addColorStop(1, 'rgba(246,150,94,0)');
    g.fillStyle = halo;
    g.fillRect(sunX - 200, sunY - 200, 400, 400);
    g.fillStyle = '#fff3d4';
    g.beginPath();
    g.arc(sunX, sunY, 42, 0, Math.PI * 2);
    g.fill();

    // Soft cloud bands, three depths.
    const layers = [
      { depth: 0.06, y: 0.24, alpha: 0.16, scale: 1.25, drift: 3 },
      { depth: 0.14, y: 0.44, alpha: 0.24, scale: 0.9, drift: 6 },
      { depth: 0.26, y: 0.66, alpha: 0.32, scale: 0.65, drift: 10 },
    ];
    layers.forEach((layer, li) => {
      g.fillStyle = li === 2 ? `rgba(255,224,190,${layer.alpha})` : `rgba(210,226,238,${layer.alpha})`;
      for (let i = 0; i < 7; i += 1) {
        const baseX = ((i * 271 + layer.drift * time) % (VIEW.width + 420)) - 210 - camera.x * layer.depth;
        const baseY = VIEW.height * layer.y + Math.sin(i * 1.9 + li) * 26 - camera.y * layer.depth * 0.4;
        const w = 130 * layer.scale + hash2(i, li, 2) * 120;
        g.beginPath();
        g.ellipse(baseX, baseY, w, 18 * layer.scale, 0, 0, Math.PI * 2);
        g.ellipse(baseX + w * 0.5, baseY - 8 * layer.scale, w * 0.5, 14 * layer.scale, 0, 0, Math.PI * 2);
        g.fill();
      }
    });

    // Far floating isles, silhouettes only, to say this is a sky of islands.
    const far = [
      { x: 0.16, y: 0.72, s: 1.1, depth: 0.18, tone: '#3a4b63' },
      { x: 0.84, y: 0.62, s: 0.8, depth: 0.24, tone: '#44546d' },
      { x: 0.47, y: 0.82, s: 1.45, depth: 0.1, tone: '#2f4058' },
    ];
    far.forEach((isle, i) => {
      const bx = isle.x * VIEW.width - camera.x * isle.depth;
      const by = isle.y * VIEW.height - camera.y * isle.depth * 0.5;
      const w = 190 * isle.s;
      g.fillStyle = isle.tone;
      g.globalAlpha = 0.7;
      g.beginPath();
      g.moveTo(bx - w, by);
      g.quadraticCurveTo(bx - w * 0.55, by - 34 * isle.s, bx, by - 38 * isle.s);
      g.quadraticCurveTo(bx + w * 0.55, by - 30 * isle.s, bx + w, by);
      g.quadraticCurveTo(bx + w * 0.4, by + 18, bx, by + 26 + i * 8);
      g.quadraticCurveTo(bx - w * 0.42, by + 16, bx - w, by);
      g.fill();
      g.globalAlpha = 1;
      g.fillStyle = 'rgba(255,225,190,0.18)';
      g.fillRect(bx - w * 0.8, by - 2, w * 1.6, 3);
    });
  }

  // Screen-space glowing motes, drifting with the gravity direction.
  function drawMotes(time, gravity) {
    g.save();
    for (let i = 0; i < 22; i += 1) {
      const sx = (hash2(i, 1, 4) * VIEW.width + Math.sin(time * 0.3 + i) * 30) % VIEW.width;
      const raw = (hash2(i, 2, 5) * VIEW.height + time * (8 + i) * gravity) % VIEW.height;
      const sy = gravity > 0 ? ((raw % VIEW.height) + VIEW.height) % VIEW.height : ((raw % VIEW.height) + VIEW.height) % VIEW.height;
      const a = 0.12 + 0.18 * Math.sin(time * 1.4 + i * 2.3) ** 2;
      g.fillStyle = `rgba(255,226,164,${a})`;
      g.beginPath();
      g.arc(sx, sy, 1.4 + (i % 3) * 0.5, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  }

  // ---------------------------------------------------------------------------------------------
  // The world: tiles, shard glow, debris and the walker.
  // ---------------------------------------------------------------------------------------------
  function drawWorld(game, time, zoom) {
    const { world, camera } = game;
    const shake = game.run.shake;
    const ox = shake > 0 ? Math.sin(time * 92) * shake : 0;
    const oy = shake > 0 ? Math.cos(time * 74) * shake * 0.7 : 0;
    g.save();
    if (zoom !== 1) {
      g.translate(VIEW.width / 2, VIEW.height / 2);
      g.scale(zoom, zoom);
      g.translate(-VIEW.width / 2, -VIEW.height / 2);
    }
    g.translate(-camera.x + ox, -camera.y + oy);

    const x0 = Math.max(0, Math.floor(camera.x / T) - 1);
    const y0 = Math.max(0, Math.floor(camera.y / T) - 1);
    const x1 = Math.min(world.width - 1, Math.ceil((camera.x + VIEW.width) / T) + 1);
    const y1 = Math.min(world.height - 1, Math.ceil((camera.y + VIEW.height) / T) + 1);
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const id = world.get(x, y);
        if (id === AIR) continue;
        tile(id, x * T, y * T, x, y, time, !world.solid(x, y - 1), !world.solid(x, y + 1));
      }
    }

    // Sunshard glow, drawn behind everything else and pulsing.
    for (const [x, y] of world.state.shards) {
      if (world.get(x, y) !== SHARD) continue;
      const cx = x * T + T / 2;
      const cy = y * T + T / 2;
      const pulse = 1 + Math.sin(time * 2.4 + x * 0.7) * 0.14;
      const glow = g.createRadialGradient(cx, cy, 3, cx, cy, T * 2.1 * pulse);
      glow.addColorStop(0, 'rgba(255,240,180,0.62)');
      glow.addColorStop(0.35, 'rgba(255,196,90,0.26)');
      glow.addColorStop(1, 'rgba(255,170,60,0)');
      g.fillStyle = glow;
      g.fillRect(cx - T * 2.2, cy - T * 2.2, T * 4.4, T * 4.4);
      const facet = g.createLinearGradient(cx - 10, cy - 12, cx + 10, cy + 12);
      facet.addColorStop(0, '#fff8dc');
      facet.addColorStop(0.45, '#ffd977');
      facet.addColorStop(1, '#e89a2f');
      g.fillStyle = facet;
      g.beginPath();
      g.moveTo(cx, cy - T * 0.42 * pulse);
      g.lineTo(cx + T * 0.3 * pulse, cy - T * 0.04);
      g.lineTo(cx + T * 0.17, cy + T * 0.36 * pulse);
      g.lineTo(cx, cy + T * 0.48 * pulse);
      g.lineTo(cx - T * 0.17, cy + T * 0.36 * pulse);
      g.lineTo(cx - T * 0.3 * pulse, cy - T * 0.04);
      g.closePath();
      g.fill();
      g.strokeStyle = 'rgba(255,255,240,0.85)';
      g.lineWidth = 1.5;
      g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.85)';
      g.beginPath();
      g.moveTo(cx - 2, cy - T * 0.34 * pulse);
      g.lineTo(cx + T * 0.12 * pulse, cy - T * 0.05);
      g.lineTo(cx, cy + T * 0.12);
      g.closePath();
      g.fill();
    }

    // Debris.
    for (const p of game.particles) {
      const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      g.globalAlpha = alpha;
      g.fillStyle = p.color;
      if (p.sparkle) {
        const s = p.size * T * 2.6;
        g.beginPath();
        g.moveTo(p.x * T, p.y * T - s);
        g.lineTo(p.x * T + s * 0.32, p.y * T);
        g.lineTo(p.x * T, p.y * T + s);
        g.lineTo(p.x * T - s * 0.32, p.y * T);
        g.closePath();
        g.fill();
      } else {
        g.fillRect(p.x * T, p.y * T, p.size * T, p.size * T);
      }
    }
    g.globalAlpha = 1;

    drawWalker(game, time);
    g.restore();
  }

  function drawWalker(game, time) {
    const b = game.player.body;
    const w = PLAYER.width * T;
    const h = PLAYER.height * T;
    const cx = (b.x + PLAYER.width / 2) * T;
    const cy = (b.y + PLAYER.height / 2) * T;
    const run = game.run;
    if (run.invuln > 0 && Math.floor(run.invuln * 12) % 2 === 0) return;
    const walking = Math.abs(b.vx) > 0.1 && b.onGround;
    const bob = walking ? Math.sin(time * 15) * 1.6 : 0;
    const leg = walking ? Math.sin(time * 15) * 0.22 : 0;

    g.save();
    g.translate(cx, cy);
    if (run.gravity < 0) g.scale(1, -1);
    g.translate(0, bob);

    // Shadow-ish grounding glow.
    g.fillStyle = 'rgba(10,18,30,0.25)';
    g.beginPath();
    g.ellipse(0, h / 2 + 2, w * 0.62, 4, 0, 0, Math.PI * 2);
    g.fill();

    // Legs.
    g.fillStyle = '#31505a';
    g.save();
    g.translate(-w * 0.16, h * 0.28);
    g.rotate(leg);
    g.fillRect(-w * 0.13, 0, w * 0.24, h * 0.24);
    g.fillStyle = '#d9a24a';
    g.fillRect(-w * 0.15, h * 0.2, w * 0.3, h * 0.07);
    g.restore();
    g.fillStyle = '#31505a';
    g.save();
    g.translate(w * 0.18, h * 0.28);
    g.rotate(-leg);
    g.fillRect(-w * 0.12, 0, w * 0.24, h * 0.24);
    g.fillStyle = '#d9a24a';
    g.fillRect(-w * 0.15, h * 0.2, w * 0.3, h * 0.07);
    g.restore();

    // Body: a cream survey suit with a copper pack and a deep-teal belt.
    g.fillStyle = '#efe3cb';
    round(g, -w * 0.42, -h * 0.2, w * 0.84, h * 0.5, w * 0.16);
    g.fill();
    g.fillStyle = '#d7c8a9';
    g.fillRect(-w * 0.42, h * 0.08, w * 0.84, h * 0.07);
    g.fillStyle = '#c9883f';
    g.fillRect(-w * 0.44, h * 0.12, w * 0.88, h * 0.055);
    g.fillStyle = '#a96f2f';
    g.fillRect(-w * 0.1, h * 0.12, w * 0.2, h * 0.055);
    // Pack.
    const facing = b.facing >= 0 ? 1 : -1;
    g.fillStyle = '#8f5a3a';
    round(g, -facing * w * 0.66 - (facing > 0 ? 0 : w * 0.16), -h * 0.1, w * 0.22, h * 0.3, 4);
    g.fill();
    g.fillStyle = '#d9a24a';
    g.fillRect(-facing * w * 0.64 - (facing > 0 ? 0 : w * 0.16), h * 0.04, w * 0.16, 3);

    // Helmet and glowing visor.
    g.fillStyle = '#dff0ec';
    g.beginPath();
    g.arc(0, -h * 0.29, w * 0.4, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#b9cfc9';
    g.beginPath();
    g.arc(0, -h * 0.27, w * 0.4, 0.15, Math.PI - 0.15);
    g.fill();
    g.fillStyle = '#3fd6c4';
    round(g, facing > 0 ? -w * 0.04 : -w * 0.34, -h * 0.33, w * 0.38, h * 0.12, 5);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,0.7)';
    g.fillRect(facing > 0 ? w * 0.03 : -w * 0.3, -h * 0.31, w * 0.1, h * 0.03);
    // Lamp.
    g.fillStyle = '#ffe9a8';
    g.beginPath();
    g.arc(facing * w * 0.32, -h * 0.36, 2.6, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  function drawAim(game, mouse, time) {
    const cell = game.cellAt(mouse.x, mouse.y);
    if (!game.player.reaches(cell.x, cell.y)) return;
    const sx = cell.x * T - game.camera.x;
    const sy = cell.y * T - game.camera.y;
    const id = game.world.get(cell.x, cell.y);
    const blocked = id === AIR;
    const pulse = 0.55 + Math.sin(time * 6) * 0.2;
    g.strokeStyle = blocked ? `rgba(255,240,200,${pulse})` : `rgba(255,255,255,${pulse})`;
    g.lineWidth = 2;
    g.strokeRect(sx + 1.5, sy + 1.5, T - 3, T - 3);
    if (blocked) {
      g.fillStyle = 'rgba(255,240,200,0.08)';
      g.fillRect(sx + 2, sy + 2, T - 4, T - 4);
    }
    // Mining cracks grow with the held dig.
    const m = game.run.mining;
    if (m.x === cell.x && m.y === cell.y && m.progress > 0 && m.hardness > 0) {
      const k = Math.min(1, m.progress / m.hardness);
      g.save();
      g.beginPath();
      g.rect(sx, sy, T, T);
      g.clip();
      g.strokeStyle = 'rgba(20,24,32,0.85)';
      g.lineWidth = 2;
      const branches = Math.floor(2 + k * 3);
      for (let i = 0; i < branches; i += 1) {
        const px = sx + hash2(m.x, m.y, i) * T;
        const py = sy + hash2(m.x, m.y, i + 5) * T;
        g.beginPath();
        g.moveTo(px, py);
        g.lineTo(px + (hash2(m.x, m.y, i + 9) - 0.5) * T * 0.9 * k, py + (hash2(m.x, m.y, i + 13) - 0.5) * T * 0.9 * k);
        g.stroke();
      }
      g.restore();
    }
  }

  // ---------------------------------------------------------------------------------------------
  // HUD.
  // ---------------------------------------------------------------------------------------------
  function glass(x, y, w, h, r = 12, alpha = 0.52) {
    g.fillStyle = `rgba(8,16,28,${alpha})`;
    round(g, x, y, w, h, r);
    g.fill();
    g.strokeStyle = 'rgba(200,226,240,0.16)';
    g.lineWidth = 1;
    g.stroke();
  }

  function shardPip(x, y, size, filled, time, index) {
    g.save();
    g.translate(x, y);
    if (filled) {
      g.shadowColor = 'rgba(255,204,110,0.9)';
      g.shadowBlur = 10;
    }
    g.beginPath();
    g.moveTo(0, -size);
    g.lineTo(size * 0.78, -size * 0.05);
    g.lineTo(0, size);
    g.lineTo(-size * 0.78, -size * 0.05);
    g.closePath();
    if (filled) {
      const grad = g.createLinearGradient(-size, -size, size, size);
      grad.addColorStop(0, '#fff6cf');
      grad.addColorStop(0.5, '#ffd166');
      grad.addColorStop(1, '#e8982c');
      g.fillStyle = grad;
    } else {
      g.fillStyle = 'rgba(255,255,255,0.18)';
    }
    g.fill();
    g.shadowBlur = 0;
    g.strokeStyle = filled ? 'rgba(255,248,220,0.9)' : 'rgba(210,230,240,0.6)';
    g.lineWidth = 1.4;
    g.stroke();
    if (filled) {
      g.fillStyle = 'rgba(255,255,255,0.75)';
      g.beginPath();
      g.moveTo(-size * 0.12, -size * 0.62);
      g.lineTo(size * 0.2, -size * 0.04);
      g.lineTo(-size * 0.02, size * 0.2);
      g.closePath();
      g.fill();
    }
    g.restore();
  }

  function gravityCard(game) {
    const w = 190;
    const h = 66;
    const x = VIEW.width - w - 24;
    const y = 24;
    glass(x, y, w, h, 12, 0.55);
    const up = game.run.gravity < 0;
    const pulse = 0.5 + 0.5 * Math.sin(game.run.time * 4);
    g.save();
    g.translate(x + 36, y + h / 2);
    g.fillStyle = up ? '#7fe3d0' : '#ffd166';
    g.shadowColor = g.fillStyle;
    g.shadowBlur = 8 + pulse * 8;
    g.beginPath();
    if (up) {
      g.moveTo(0, -16);
      g.lineTo(12, 2);
      g.lineTo(4, 2);
      g.lineTo(4, 15);
      g.lineTo(-4, 15);
      g.lineTo(-4, 2);
      g.lineTo(-12, 2);
    } else {
      g.moveTo(0, 16);
      g.lineTo(12, -2);
      g.lineTo(4, -2);
      g.lineTo(4, -15);
      g.lineTo(-4, -15);
      g.lineTo(-4, -2);
      g.lineTo(-12, -2);
    }
    g.closePath();
    g.fill();
    g.restore();
    g.fillStyle = 'rgba(220,236,246,0.7)';
    g.font = `bold 10px ${FONT}`;
    g.textAlign = 'left';
    g.fillText('GRAVITY', x + 58, y + 24);
    g.fillStyle = '#ffffff';
    g.font = `bold 17px ${FONT}`;
    g.fillText(up ? 'UP' : 'DOWN', x + 58, y + 43);
    g.fillStyle = 'rgba(220,236,246,0.6)';
    g.font = `11px ${FONT}`;
    g.fillText('[F] flip', x + 58, y + 57);
  }

  function livesCard(game) {
    const x = VIEW.width - 214;
    const y = 100;
    g.textAlign = 'right';
    g.fillStyle = 'rgba(220,236,246,0.65)';
    g.font = `bold 10px ${FONT}`;
    g.fillText('LIVES', x - 78, y + 20);
    for (let i = 0; i < LIVES; i += 1) {
      const px = x - 60 + i * 26;
      const alive = i < game.run.lives;
      g.save();
      g.translate(px, y + 14);
      g.beginPath();
      g.moveTo(0, 9);
      g.bezierCurveTo(-12, 0, -9, -10, 0, -5);
      g.bezierCurveTo(9, -10, 12, 0, 0, 9);
      g.closePath();
      g.fillStyle = alive ? '#ff8a6b' : 'rgba(255,255,255,0.12)';
      g.fill();
      if (alive) {
        g.strokeStyle = 'rgba(255,220,200,0.7)';
        g.lineWidth = 1;
        g.stroke();
      }
      g.restore();
    }
  }

  function scoreCard(game, best) {
    const x = 24;
    const y = 24;
    const w = 384;
    const h = 106;
    glass(x, y, w, h, 14, 0.58);
    g.textAlign = 'left';
    g.fillStyle = 'rgba(220,236,246,0.62)';
    g.font = `bold 10px ${FONT}`;
    g.fillText('SUNSHARDS', x + 20, y + 24);
    for (let i = 0; i < SHARDS; i += 1) shardPip(x + 154 + i * 30, y + 19, 9, i < game.run.shards, game.run.time, i);
    g.fillStyle = '#ffffff';
    g.font = `bold 26px ${FONT}`;
    g.fillText(`${game.run.shards} / ${SHARDS}`, x + 20, y + 58);
    g.fillStyle = 'rgba(220,236,246,0.62)';
    g.font = `bold 10px ${FONT}`;
    g.fillText('SCORE', x + 20, y + 84);
    g.fillStyle = '#ffd98a';
    g.font = `bold 20px ${MONO}`;
    g.fillText(String(game.run.score).padStart(4, '0'), x + 68, y + 85);
    g.fillStyle = 'rgba(220,236,246,0.62)';
    g.font = `12px ${MONO}`;
    const bestText = best > 0 ? `BEST ${best}` : 'BEST —';
    g.fillText(bestText, x + w - 20 - g.measureText(bestText).width, y + 85);
    g.fillStyle = 'rgba(220,236,246,0.55)';
    g.font = `12px ${MONO}`;
    const timeText = formatTime(game.run.time);
    g.fillText(timeText, x + w - 20 - g.measureText(timeText).width, y + 58);
  }

  function drawHotbar(game) {
    const size = 62;
    const gap = 8;
    const total = HOTBAR.length * size + (HOTBAR.length - 1) * gap;
    const x0 = VIEW.width / 2 - total / 2;
    const y = VIEW.height - size - 58;
    glass(x0 - 12, y - 12, total + 24, size + 30, 16, 0.5);
    HOTBAR.forEach((id, i) => {
      const x = x0 + i * (size + gap);
      const active = game.run.slot === i;
      const count = game.run.carry[id] ?? 0;
      if (active) {
        g.fillStyle = 'rgba(255,214,130,0.18)';
        round(g, x - 4, y - 4, size + 8, size + 8, 10);
        g.fill();
        g.strokeStyle = '#ffd166';
        g.lineWidth = 2;
        g.stroke();
        g.shadowColor = 'rgba(255,209,102,0.8)';
        g.shadowBlur = 14;
        g.stroke();
        g.shadowBlur = 0;
      } else {
        glass(x, y, size, size, 9, 0.4);
      }
      g.save();
      g.beginPath();
      round(g, x, y, size, size, 9);
      g.clip();
      tile(id, x + 11, y + 11, i * 7 + 3, 5, 0, true, false);
      g.restore();
      g.fillStyle = count > 0 ? 'rgba(255,255,255,0.92)' : 'rgba(255,255,255,0.32)';
      g.font = `bold 11px ${MONO}`;
      g.textAlign = 'left';
      g.fillText(String(i + 1), x + 6, y + 15);
      g.textAlign = 'right';
      g.font = `bold 13px ${MONO}`;
      g.fillText(String(count), x + size - 6, y + size - 7);
    });
    g.textAlign = 'center';
    g.fillStyle = 'rgba(220,236,246,0.55)';
    g.font = `12px ${FONT}`;
    g.fillText('A / D walk   ·   W jump   ·   F flip gravity   ·   LMB mine   ·   RMB place', VIEW.width / 2, y + size + 24);
  }

  function drawToast(game) {
    if (game.run.messageTime <= 0 || !game.run.message) return;
    const alpha = Math.min(1, game.run.messageTime * 2);
    g.save();
    g.globalAlpha = alpha;
    g.font = `bold 18px ${FONT}`;
    const w = g.measureText(game.run.message).width + 48;
    const x = VIEW.width / 2 - w / 2;
    const y = 148;
    glass(x, y, w, 44, 22, 0.62);
    g.fillStyle = '#fff6dc';
    g.textAlign = 'center';
    g.fillText(game.run.message, VIEW.width / 2, y + 28);
    g.restore();
  }

  function drawHud(game, best) {
    scoreCard(game, best);
    gravityCard(game);
    livesCard(game);
    drawHotbar(game);
    drawToast(game);
    if (game.run.flipFlash > 0) {
      const a = game.run.flipFlash;
      const grad = g.createRadialGradient(VIEW.width / 2, VIEW.height / 2, 80, VIEW.width / 2, VIEW.height / 2, VIEW.width * 0.7);
      grad.addColorStop(0, `rgba(200,255,244,${a * 0.28})`);
      grad.addColorStop(0.6, `rgba(120,220,210,${a * 0.14})`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, VIEW.width, VIEW.height);
      g.strokeStyle = `rgba(220,255,248,${a * 0.7})`;
      g.lineWidth = 2;
      for (let i = 0; i < 14; i += 1) {
        const y = (hash2(i, 9, 3) * VIEW.height + game.run.time * 900) % VIEW.height;
        const x = hash2(i, 4, 8) * VIEW.width;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x, y + 40 + hash2(i, 1, 1) * 90);
        g.stroke();
      }
    }
  }

  // ---------------------------------------------------------------------------------------------
  // Screens.
  // ---------------------------------------------------------------------------------------------
  function drawLogo(time, y, scale = 1) {
    g.save();
    g.textAlign = 'center';
    const size = Math.round(96 * scale);
    g.font = `bold ${size}px ${FONT}`;
    const text = 'FLIPSTEAD';
    const spacing = 6 * scale;
    const width = spacedWidth(g, text, spacing);
    const grad = g.createLinearGradient(VIEW.width / 2, y - size, VIEW.width / 2, y + 10);
    grad.addColorStop(0, '#fff8e2');
    grad.addColorStop(0.55, '#ffd783');
    grad.addColorStop(1, '#f0a23f');
    g.fillStyle = grad;
    g.shadowColor = 'rgba(255,196,110,0.45)';
    g.shadowBlur = 24 + Math.sin(time * 1.4) * 6;
    spaced(g, text, VIEW.width / 2 - width / 2, y, spacing);
    g.shadowBlur = 0;
    g.strokeStyle = 'rgba(20,30,46,0.55)';
    g.lineWidth = 1.5;
    g.restore();
  }

  function drawTitle(game, best, time) {
    g.save();
    const veil = g.createLinearGradient(0, 0, 0, VIEW.height);
    veil.addColorStop(0, 'rgba(6,12,26,0.52)');
    veil.addColorStop(0.4, 'rgba(6,12,26,0.24)');
    veil.addColorStop(0.7, 'rgba(6,12,26,0.42)');
    veil.addColorStop(1, 'rgba(6,12,26,0.7)');
    g.fillStyle = veil;
    g.fillRect(0, 0, VIEW.width, VIEW.height);

    drawLogo(time, 246, 1);

    g.textAlign = 'center';
    g.fillStyle = '#ffe6ad';
    g.font = `bold 24px ${FONT}`;
    g.fillText('A voxel isle with an inside-out sky', VIEW.width / 2, 288);
    g.fillStyle = 'rgba(226,240,250,0.82)';
    g.font = `17px ${FONT}`;
    g.fillText('Mine both isles. Build across the gap. Bring up six sunshards.', VIEW.width / 2, 326);
    g.fillStyle = 'rgba(255,214,130,0.95)';
    g.font = `bold 17px ${FONT}`;
    g.fillText('Press F to flip gravity — what falls up can build down.', VIEW.width / 2, 354);

    const keys = [
      ['A / D', 'walk'],
      ['W / Space', 'jump'],
      ['F', 'flip gravity'],
      ['LMB / RMB', 'mine / place'],
      ['1 – 5', 'pick block'],
      ['P / M / R', 'pause / mute / restart'],
    ];
    keys.forEach(([key, what], i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const x = VIEW.width / 2 - 300 + col * 205;
      const y = 404 + row * 34;
      g.textAlign = 'right';
      g.fillStyle = '#ffd98a';
      g.font = `bold 13px ${MONO}`;
      g.fillText(key, x + 66, y);
      g.textAlign = 'left';
      g.fillStyle = 'rgba(226,240,250,0.78)';
      g.font = `14px ${FONT}`;
      g.fillText(what, x + 78, y);
    });

    const blink = 0.62 + 0.38 * Math.sin(time * 3.4);
    g.save();
    g.globalAlpha = blink;
    g.textAlign = 'center';
    g.font = `bold 23px ${FONT}`;
    const label = 'PRESS SPACE OR CLICK TO DIG IN';
    const w = g.measureText(label).width + 62;
    g.fillStyle = 'rgba(255,209,102,0.16)';
    round(g, VIEW.width / 2 - w / 2, 482, w, 50, 25);
    g.fill();
    g.strokeStyle = 'rgba(255,209,102,0.7)';
    g.lineWidth = 1.5;
    g.stroke();
    g.fillStyle = '#fff4d6';
    g.fillText(label, VIEW.width / 2, 514);
    g.restore();

    if (best > 0) {
      g.textAlign = 'center';
      g.fillStyle = 'rgba(226,240,250,0.6)';
      g.font = `14px ${MONO}`;
      g.fillText(`BEST SCORE ${best}`, VIEW.width / 2, 566);
    }
    g.restore();
  }

  function drawPause(game) {
    g.fillStyle = 'rgba(5,10,20,0.66)';
    g.fillRect(0, 0, VIEW.width, VIEW.height);
    g.textAlign = 'center';
    g.fillStyle = '#fff6dc';
    g.font = `bold 52px ${FONT}`;
    g.fillText('Paused', VIEW.width / 2, 320);
    g.font = `19px ${FONT}`;
    g.fillStyle = 'rgba(226,240,250,0.85)';
    g.fillText('Press P or Space to go on', VIEW.width / 2, 368);
    g.fillStyle = 'rgba(226,240,250,0.6)';
    g.font = `15px ${FONT}`;
    g.fillText(`Sunshards ${game.run.shards} / ${SHARDS}   ·   Score ${game.run.score}   ·   ${formatTime(game.run.time)}`, VIEW.width / 2, 404);
  }

  function drawWin(game, best) {
    g.fillStyle = 'rgba(5,10,20,0.7)';
    g.fillRect(0, 0, VIEW.width, VIEW.height);
    const glow = g.createRadialGradient(VIEW.width / 2, 250, 20, VIEW.width / 2, 250, 460);
    glow.addColorStop(0, 'rgba(255,206,120,0.22)');
    glow.addColorStop(1, 'rgba(255,206,120,0)');
    g.fillStyle = glow;
    g.fillRect(0, 0, VIEW.width, VIEW.height);
    g.textAlign = 'center';
    g.fillStyle = '#fff6dc';
    g.font = `bold 56px ${FONT}`;
    g.fillText('The sky is lit', VIEW.width / 2, 250);
    g.fillStyle = '#ffd98a';
    g.font = `bold 20px ${FONT}`;
    g.fillText('All six sunshards brought up', VIEW.width / 2, 292);
    g.fillStyle = '#ffffff';
    g.font = `bold 34px ${MONO}`;
    g.fillText(`SCORE ${game.run.score}`, VIEW.width / 2, 356);
    g.fillStyle = 'rgba(226,240,250,0.85)';
    g.font = `17px ${FONT}`;
    g.fillText(`Time ${formatTime(game.run.time)}   ·   Bonus +${game.run.bonus}   ·   ${game.run.dug} blocks mined   ·   ${game.run.placed} placed`, VIEW.width / 2, 396);
    if (best > 0) {
      g.fillStyle = 'rgba(255,217,138,0.9)';
      g.font = `15px ${MONO}`;
      g.fillText(`BEST ${best}`, VIEW.width / 2, 428);
    }
    g.fillStyle = 'rgba(226,240,250,0.9)';
    g.font = `bold 20px ${FONT}`;
    g.fillText('Press R to flip a new world', VIEW.width / 2, 484);
  }

  function drawOver(game) {
    g.fillStyle = 'rgba(8,6,14,0.78)';
    g.fillRect(0, 0, VIEW.width, VIEW.height);
    const glow = g.createRadialGradient(VIEW.width / 2, 260, 10, VIEW.width / 2, 260, 420);
    glow.addColorStop(0, 'rgba(255,110,80,0.16)');
    glow.addColorStop(1, 'rgba(255,110,80,0)');
    g.fillStyle = glow;
    g.fillRect(0, 0, VIEW.width, VIEW.height);
    g.textAlign = 'center';
    g.fillStyle = '#ffd0b8';
    g.font = `bold 26px ${FONT}`;
    g.fillText('THE ISLES GO DARK', VIEW.width / 2, 236);
    g.fillStyle = '#fff6dc';
    g.font = `bold 68px ${FONT}`;
    g.fillText('Run over', VIEW.width / 2, 310);
    g.fillStyle = 'rgba(226,240,250,0.85)';
    g.font = `18px ${FONT}`;
    g.fillText(game.run.cause === 'ember' ? 'The ember below was hungrier than you were.' : 'You drifted out of the isles.', VIEW.width / 2, 348);
    g.fillStyle = '#ffd98a';
    g.font = `bold 24px ${MONO}`;
    g.fillText(`SCORE ${game.run.score}`, VIEW.width / 2, 398);
    g.fillStyle = 'rgba(226,240,250,0.8)';
    g.font = `16px ${FONT}`;
    g.fillText(`${game.run.shards} of ${SHARDS} sunshards   ·   ${formatTime(game.run.time)}   ·   ${game.run.dug} blocks mined`, VIEW.width / 2, 432);
    g.fillStyle = 'rgba(255,244,214,0.95)';
    g.font = `bold 20px ${FONT}`;
    g.fillText('Press R to try another isle', VIEW.width / 2, 486);
  }

  function drawVignette() {
    const v = g.createRadialGradient(VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.42, VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.95);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(3,7,14,0.55)');
    g.fillStyle = v;
    g.fillRect(0, 0, VIEW.width, VIEW.height);
  }

  /** Paint the whole frame for `game` in its mode; `best` is the best score kept (0 for none). */
  function draw(game, mouse, best, muted = false, zoom = 1) {
    const time = game.run.time;
    drawSky(game.camera, time);
    drawWorld(game, time, zoom);
    drawMotes(time, game.run.gravity);

    if (game.run.mode === MODE_PLAY) {
      if (zoom === 1) drawAim(game, mouse, time);
      drawHud(game, best);
    } else if (game.run.mode === MODE_TITLE) {
      drawTitle(game, best, time);
    } else if (game.run.mode === MODE_PAUSED) {
      drawHud(game, best);
      drawPause(game);
    } else if (game.run.mode === MODE_WON) {
      drawHud(game, best);
      drawWin(game, best);
    } else if (game.run.mode === MODE_OVER) {
      drawHud(game, best);
      drawOver(game);
    }
    if (muted) {
      g.textAlign = 'right';
      g.fillStyle = 'rgba(226,240,250,0.55)';
      g.font = `12px ${MONO}`;
      g.fillText('MUTED', VIEW.width - 24, VIEW.height - 18);
    }
    drawVignette();
  }

  return { draw };
}
