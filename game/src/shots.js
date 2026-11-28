// The four screenshot scenes behind ?shot=cover|mine|flip|goal. Each one resets the real world
// from the seed, then stages a moment with the game's own rules and drawing: a bridge and a
// broken pit for the mining shot, the walker under the sky isle for the flip, and one shard short
// of the win for the goal shot. The cover is the title over the whole vista. The same seed always
// gives the same frame.
import { CLOUD, LOAM, SHARD, STEP, TILE, VIEW } from './config.js';
import { MODE_PLAY, MODE_TITLE } from './game.js';

/** Hold the controls for `seconds` of play. */
function play(game, seconds, controls = {}) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    game.step(STEP, { move: 0, jump: false, slot: -1, dig: false, place: false, mouse: { x: 0, y: 0 }, ...controls });
  }
}

/** The screen point at the middle of a cell, for the aim outline the renderer draws. */
function onCell(game, cx, cy) {
  return { x: cx * TILE + TILE / 2 - game.camera.x, y: cy * TILE + TILE / 2 - game.camera.y };
}

/** Add a little glitter around a cell without touching the block. */
function glitter(game, cx, cy, count) {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 0.4 + Math.random() * 2.4;
    game.particles.push({
      x: cx + 0.5,
      y: cy + 0.5,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.9 + Math.random() * 1.4,
      maxLife: 2.2,
      size: 0.07 + Math.random() * 0.1,
      color: i % 3 === 0 ? '#fff6cf' : '#ffd166',
      sparkle: true,
    });
  }
}

/**
 * Set `game` to the named scene, returning the mouse position the renderer should show and the
 * best score the HUD should read.
 */
export function stageShot(name, game) {
  game.reset(true);
  const world = game.world;
  const spawnX = world.state.spawnX;
  const mouse = { x: VIEW.width / 2, y: VIEW.height / 2 };
  let best = 0;

  if (name === 'cover' || name === undefined || name === 'title') {
    game.run.mode = MODE_TITLE;
    // Hold the frame on the gap: the sky isle's underside up top, the low isle's turf (and the
    // walker, and the cloudstone shelf's shard) below, and the air the flip crosses in between.
    game.player.spawn(spawnX);
    game.moveCameraTo(spawnX * TILE - VIEW.width / 2, TILE * 38.5 - VIEW.height / 2);
    return { mouse, best: 2410, zoom: 0.72 };
  }

  game.run.mode = MODE_PLAY;
  game.player.spawn(spawnX);
  game.snapCamera();

  if (name === 'mine') {
    const x0 = spawnX;
    const top = world.topAt(x0);
    // Dig a small pit to the right, then bridge its lip with cloudstone: broken and placed blocks.
    for (let dx = 1; dx <= 3; dx += 1) {
      game.digAt(x0 + dx, top);
      game.digAt(x0 + dx, top + 1);
    }
    game.run.slot = 1;
    game.placeAt(x0 + 2, top - 1);
    game.placeAt(x0 + 3, top - 1);
    game.placeAt(x0 + 4, top - 1);
    game.run.slot = 0;
    game.placeAt(x0 + 4, top - 2);
    game.run.slot = 1;
    // Hold a dig halfway into the stone under the pit's far wall so the cracks show.
    let crack = null;
    for (let dx = 2; dx <= 4 && !crack; dx += 1) {
      for (let dy = 1; dy <= 3; dy += 1) {
        if (world.get(x0 + dx, top + dy) === 3) crack = { x: x0 + dx, y: top + dy };
      }
    }
    if (crack) {
      game.run.mining = { x: crack.x, y: crack.y, progress: 1.9, hardness: 3 };
      mouse.x = onCell(game, crack.x, crack.y).x;
      mouse.y = onCell(game, crack.x, crack.y).y;
    }
    Object.assign(game.run, { time: 108, shards: 1, score: 420, lives: 2 });
    game.run.carry[CLOUD] = 9;
    game.run.carry[LOAM] = 13;
    game.run.message = '';
    game.run.messageTime = 0;
    play(game, 0.22, { mouse });
    game.snapCamera();
    best = 2410;
    return { mouse, best };
  }

  if (name === 'flip') {
    const x = spawnX + 9;
    const ceiling = world.ceilingAt(x);
    game.run.gravity = -1;
    game.player.spawnUnder(x);
    game.player.body.onGround = true;
    // Build a little hanging shelf out from the sky isle's underside.
    game.run.slot = 1;
    game.placeAt(x - 2, ceiling + 1);
    game.placeAt(x - 3, ceiling + 1);
    game.placeAt(x - 2, ceiling + 2);
    game.placeAt(x - 3, ceiling + 2);
    game.run.slot = 2;
    game.placeAt(x - 4, ceiling + 1);
    game.run.slot = 1;
    game.run.carry[CLOUD] = 6;
    Object.assign(game.run, { time: 176, shards: 3, score: 980, lives: 2, invuln: 0 });
    game.run.message = 'Gravity up — the sky isle is the floor.';
    game.run.messageTime = 6;
    mouse.x = onCell(game, x - 2, ceiling + 3).x;
    mouse.y = onCell(game, x - 2, ceiling + 3).y;
    play(game, 0.3, { mouse });
    game.snapCamera();
    best = 2410;
    return { mouse, best };
  }

  if (name === 'goal') {
    // Stand on the cloudstone shelf where one of the last shards is set.
    const shelfShard = world.state.shards.find(([, y]) => y > 35 && y < 43) ?? world.state.shards[world.state.shards.length - 1];
    const [sx, sy] = shelfShard;
    game.player.body.x = sx - 1.2;
    game.player.body.y = sy - 1.72 - 0.01;
    game.player.body.vx = 0;
    game.player.body.vy = 0;
    game.player.body.onGround = true;
    game.run.gravity = 1;
    Object.assign(game.run, { time: 268, shards: 5, score: 1580, lives: 2, invuln: 0, message: '', messageTime: 0 });
    game.run.carry[CLOUD] = 3;
    mouse.x = onCell(game, sx, sy).x;
    mouse.y = onCell(game, sx, sy).y;
    game.snapCamera();
    glitter(game, sx, sy, 26);
    play(game, 0.16, { mouse });
    game.snapCamera();
    best = 2410;
    return { mouse, best };
  }

  game.run.mode = MODE_TITLE;
  game.moveCameraTo(spawnX * TILE - VIEW.width / 2, TILE * 38.5 - VIEW.height / 2);
  return { mouse, best: 2410, zoom: 0.72 };
}
