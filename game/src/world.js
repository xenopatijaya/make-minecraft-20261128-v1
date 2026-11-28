// The block grid of the two sky-isles: generation from a seed, reading and writing cells, mining,
// placing and the two facts the rules lean on: ember is a hazard, basalt cannot be cut.
//
// The low isle is a lens of turf, loam and stone with amber veins and ember pools. The sky isle is
// its mirror, hanging above with its cloudstone underside at the top of the gap and its trees
// growing down. Six sunshards sit in both of them, and one in a cloudstone shelf in between, so
// the world can only be finished by flipping gravity as well as digging and building.
import {
  AIR, AMBER, BARK, BASALT, BLOCKS, CANOPY, CLOUD, EMBER, LOAM, SHARD, SHARDS, STONE, TURF, WORLD,
} from './config.js';

export function createWorld(random) {
  const w = WORLD.width;
  const h = WORLD.height;
  const cells = new Uint8Array(w * h);
  const state = {
    cells,
    shards: [],
    lowerSurface: new Int16Array(w),
    skySurface: new Int16Array(w),
    spawnX: Math.floor(w / 2),
  };

  const index = (x, y) => y * w + x;
  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
  const get = (x, y) => (inside(x, y) ? cells[index(x, y)] : AIR);
  const set = (x, y, id) => {
    if (inside(x, y)) cells[index(x, y)] = id;
  };
  const solid = (x, y) => BLOCKS[get(x, y)].solid;
  const lava = (x, y) => get(x, y) === EMBER;

  /** Fill a horizontal run of rows, stopping at an existing non-air cell. */
  function fillRun(x, from, to, ids) {
    const step = from <= to ? 1 : -1;
    for (let y = from; step > 0 ? y <= to : y >= to; y += step) {
      const id = ids[Math.min(ids.length - 1, Math.abs(y - from))];
      if (id !== undefined) set(x, y, id);
    }
  }

  function generate() {
    cells.fill(AIR);
    state.shards.length = 0;

    // --- The low isle: a lens with a rolling turf top and a ragged stone underside. -----------
    const lowHalf = 48;
    const lowMid = Math.floor(w / 2) + 1;
    let roll = 0;
    for (let x = lowMid - lowHalf; x <= lowMid + lowHalf; x += 1) {
      roll += (random() - 0.5) * 1.5;
      roll = Math.max(-2.6, Math.min(2.6, roll));
      const t = (x - lowMid) / lowHalf;
      const width = Math.max(0, 1 - t * t);
      if (width <= 0.04) {
        state.lowerSurface[x] = -1;
        continue;
      }
      const surface = Math.round(WORLD.surface - 2 + roll + Math.sin(x * 0.23) * 1.4);
      const depth = Math.max(2, Math.round((11 + width * 12) * (0.86 + random() * 0.22)));
      state.lowerSurface[x] = surface;
      for (let y = surface; y <= surface + depth && y < h; y += 1) {
        const d = y - surface;
        const id = d === 0 ? TURF : d < 3 ? LOAM : STONE;
        set(x, y, id);
      }
      // A dark basalt rim under the deepest stone gives the isle a keel.
      const bottom = Math.min(h - 1, surface + depth);
      if (bottom - surface > 4) set(x, bottom, BASALT);
    }

    // --- Amber veins: pockets of ore buried in the low isle's stone. -------------------------
    for (let vein = 0; vein < 11; vein += 1) {
      const cx = 14 + Math.floor(random() * (w - 28));
      const top = state.lowerSurface[cx];
      if (top < 0) continue;
      const cy = top + 4 + Math.floor(random() * 6);
      const size = 2 + Math.floor(random() * 3);
      for (let i = 0; i < size; i += 1) {
        const x = cx + Math.floor((random() - 0.5) * 3);
        const y = cy + Math.floor((random() - 0.5) * 2);
        if (get(x, y) === STONE) set(x, y, AMBER);
      }
    }

    // --- Ember pools near the keel: shallow glowing basins to fall into. ----------------------
    for (let pool = 0; pool < 3; pool += 1) {
      const cx = 26 + pool * 26 + Math.floor(random() * 10);
      const top = state.lowerSurface[cx];
      if (top < 0) continue;
      const cy = top + 9 + Math.floor(random() * 4);
      for (let dx = -3; dx <= 3; dx += 1) {
        for (let dy = 0; dy < 2; dy += 1) {
          if (solid(cx + dx, cy + dy)) set(cx + dx, cy + dy, dy === 0 ? EMBER : STONE);
        }
      }
      set(cx, cy + 2, BASALT);
      set(cx - 3, cy + 1, BASALT);
      set(cx + 3, cy + 1, BASALT);
    }

    // --- Trees on the low isle: bark up, a soft canopy cap. ---------------------------------
    for (const tx of [lowMid - 38, lowMid - 17, lowMid + 21, lowMid + 37]) {
      const top = state.lowerSurface[tx];
      if (top < 0) continue;
      const trunk = 3 + Math.floor(random() * 3);
      for (let i = 1; i <= trunk; i += 1) set(tx, top - i, BARK);
      const crown = top - trunk;
      for (let dy = -2; dy <= 1; dy += 1) {
        for (let dx = -2; dx <= 2; dx += 1) {
          if (Math.abs(dx) === 2 && dy === 1) continue;
          if (Math.abs(dx) === 2 && dy === -2) continue;
          if (get(tx + dx, crown + dy) === AIR) set(tx + dx, crown + dy, CANOPY);
        }
      }
      set(tx, crown, CANOPY);
    }

    // --- The sky isle: the low isle's mirror, its cloudstone underside facing the gap. -------
    const skyHalf = 37;
    const skyMid = lowMid + 1;
    let skyRoll = 0;
    for (let x = skyMid - skyHalf; x <= skyMid + skyHalf; x += 1) {
      skyRoll += (random() - 0.5) * 1.1;
      skyRoll = Math.max(-2.2, Math.min(2.2, skyRoll));
      const t = (x - skyMid) / skyHalf;
      const width = Math.max(0, 1 - t * t);
      if (width <= 0.05) {
        state.skySurface[x] = -1;
        continue;
      }
      const underside = Math.round(WORLD.skyBase + skyRoll - Math.sin(x * 0.3) * 0.8);
      const depth = Math.max(2, Math.round((7 + width * 8) * (0.9 + random() * 0.2)));
      state.skySurface[x] = underside;
      for (let y = underside; y >= underside - depth; y -= 1) {
        if (y < 0) break;
        const d = underside - y;
        const id = d === 0 || d === 1 ? CLOUD : d === depth && depth > 6 ? TURF : STONE;
        set(x, y, id);
      }
    }

    // --- Hanging trees: bark downward, canopy at the low end, roots in the sky isle. --------
    for (const tx of [skyMid - 27, skyMid - 6, skyMid + 15, skyMid + 29]) {
      const under = state.skySurface[tx];
      if (under < 0) continue;
      const trunk = 2 + Math.floor(random() * 3);
      for (let i = 1; i <= trunk; i += 1) set(tx, under + i, BARK);
      const crown = under + trunk + 1;
      for (let dy = -1; dy <= 2; dy += 1) {
        for (let dx = -2; dx <= 2; dx += 1) {
          if (Math.abs(dx) === 2 && dy === 2) continue;
          if (Math.abs(dx) === 2 && dy === -1) continue;
          if (get(tx + dx, crown + dy) === AIR) set(tx + dx, crown + dy, CANOPY);
        }
      }
      set(tx, crown, CANOPY);
    }

    // --- Cloudstone shelves in the gap: places to stand on either side of a flip. -----------
    const shelves = [
      { x: lowMid - 20, y: 39, half: 3 },
      { x: lowMid + 17, y: 38, half: 2 },
    ];
    for (const shelf of shelves) {
      for (let dx = -shelf.half; dx <= shelf.half; dx += 1) set(shelf.x + dx, shelf.y, CLOUD);
      set(shelf.x - shelf.half, shelf.y + 1, CLOUD);
      set(shelf.x + shelf.half, shelf.y + 1, CLOUD);
    }

    // --- The six sunshards, spread over both isles and the gap. ------------------------------
    const spots = [
      { x: lowMid - 29, y: state.lowerSurface[lowMid - 29] + 5 },
      { x: lowMid + 31, y: state.lowerSurface[lowMid + 31] + 7 },
      { x: skyMid - 31, y: state.skySurface[skyMid - 31] - 4 },
      { x: skyMid + 24, y: state.skySurface[skyMid + 24] - 5 },
      { x: shelves[0].x, y: shelves[0].y },
      { x: skyMid - 6, y: state.skySurface[skyMid - 6] + 4 },
    ];
    for (const spot of spots) {
      let { x, y } = spot;
      if (!inside(x, y)) continue;
      if (!solid(x, y)) {
        // Search out from the spot for the nearest solid cell so no shard floats unreachably.
        let best = null;
        for (let radius = 1; radius < 5 && !best; radius += 1) {
          for (let dy = -radius; dy <= radius && !best; dy += 1) {
            for (let dx = -radius; dx <= radius && !best; dx += 1) {
              if (solid(x + dx, y + dy)) best = { x: x + dx, y: y + dy };
            }
          }
        }
        if (!best) continue;
        x = best.x;
        y = best.y;
      }
      set(x, y, SHARD);
      state.shards.push([x, y]);
    }
    while (state.shards.length < SHARDS) {
      // A seed can, in principle, thin a spot out; tuck any missing shard under the low turf.
      const x = 12 + Math.floor(random() * (w - 24));
      const top = state.lowerSurface[x];
      if (top < 0) continue;
      let y = top + 3;
      while (y < h && !solid(x, y)) y += 1;
      if (y >= h) continue;
      set(x, y, SHARD);
      state.shards.push([x, y]);
    }

    state.spawnX = lowMid;
  }

  /** Mine the cell; returns the block that was there, or AIR when nothing could be mined. */
  function dig(x, y) {
    const id = get(x, y);
    if (id === AIR || id === BASALT || id === EMBER || !inside(x, y)) return AIR;
    set(x, y, AIR);
    return id === TURF || id === AMBER ? (id === TURF ? LOAM : STONE) : id;
  }

  /** Place block `id` in an empty cell; false when the cell is taken or out of the world. */
  function place(x, y, id) {
    if (!inside(x, y) || get(x, y) !== AIR) return false;
    set(x, y, id);
    return true;
  }

  /** The first solid row of the low isle's column, or -1 (the sky isle hangs too high to count). */
  function topAt(x) {
    for (let y = Math.floor((WORLD.skyBase + WORLD.surface) / 2); y < h; y += 1) if (solid(x, y)) return y;
    return -1;
  }

  /** The lowest solid row of the sky isle over column x (the floor when gravity is flipped), or -1. */
  function ceilingAt(x) {
    for (let y = 0; y < h; y += 1) {
      if (solid(x, y) && !solid(x, y + 1) && y < h / 2) return y;
    }
    return -1;
  }

  generate();
  return { state, get, set, solid, lava, dig, place, topAt, ceilingAt, generate, inside, width: w, height: h };
}
