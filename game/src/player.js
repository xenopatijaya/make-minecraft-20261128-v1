// The walker: a small box that walks, jumps and falls through the block grid in whichever way
// gravity points, stopped by solid cells on each axis. It also answers the questions the rules ask
// of it: which cell the pointer reaches, whether a cell would be inside the body, whether the body
// is in ember, and whether it has drifted out of the world.
import { PLAYER, REACH } from './config.js';

export function createPlayer(world) {
  const body = { x: 0, y: 0, vx: 0, vy: 0, onGround: false, facing: 1 };

  function spawn(x) {
    body.x = x + 0.5 - PLAYER.width / 2;
    body.vx = 0;
    body.vy = 0;
    const top = world.topAt(x);
    body.y = (top < 0 ? 12 : top) - PLAYER.height - 0.01;
    body.onGround = false;
  }

  /** Put the walker just under the sky isle's underside at column x (for an up-side-down respawn). */
  function spawnUnder(x) {
    body.x = x + 0.5 - PLAYER.width / 2;
    body.vx = 0;
    body.vy = 0;
    const ceiling = world.ceilingAt(x);
    body.y = (ceiling < 0 ? 10 : ceiling) + 1.01;
    body.onGround = false;
  }

  function blocked(x, y) {
    const x0 = Math.floor(x);
    const x1 = Math.floor(x + PLAYER.width - 1e-4);
    const y0 = Math.floor(y);
    const y1 = Math.floor(y + PLAYER.height - 1e-4);
    for (let cy = y0; cy <= y1; cy += 1) {
      for (let cx = x0; cx <= x1; cx += 1) if (world.solid(cx, cy)) return true;
    }
    return false;
  }

  /**
   * Advance one step. `gravityDir` is 1 when down and -1 when up; `move` is -1, 0 or 1; `jump` is
   * a held flag. Returns { landed, tookOff } so the game can play and stage the right sounds.
   */
  function update(dt, move, jump, gravityDir) {
    const wasOnGround = body.onGround;
    body.vx = move * PLAYER.speed;
    if (move !== 0) body.facing = move;
    if (jump && body.onGround) {
      body.vy = -gravityDir * PLAYER.jump;
      body.onGround = false;
    }
    body.vy += gravityDir * PLAYER.gravity * dt;
    body.vy = Math.max(-PLAYER.maxFall, Math.min(PLAYER.maxFall, body.vy));

    const nx = body.x + body.vx * dt;
    if (!blocked(nx, body.y)) body.x = nx;
    else {
      // Step over a one-tile lip when there is room, so a placed block does not trap the walker.
      if (!blocked(nx, body.y - gravityDir * 0.35) && !blocked(nx, body.y - gravityDir * 0.75)) {
        body.x = nx;
        body.y -= gravityDir * 0.75;
      } else body.vx = 0;
    }

    const ny = body.y + body.vy * dt;
    let landed = false;
    body.onGround = false;
    if (!blocked(body.x, ny)) body.y = ny;
    else if (body.vy * gravityDir > 0) {
      // Moving with gravity into a floor: set the feet (or the head) on the surface.
      if (gravityDir > 0) body.y = Math.floor(ny + PLAYER.height) - PLAYER.height - 0.001;
      else body.y = Math.ceil(ny);
      body.vy = 0;
      body.onGround = true;
      landed = !wasOnGround;
    } else {
      // Moving against gravity into a ceiling: stop under it.
      if (gravityDir > 0) body.y = Math.ceil(ny);
      else body.y = Math.floor(ny + PLAYER.height) - PLAYER.height - 0.001;
      body.vy = 0;
    }

    if (blocked(body.x, body.y)) body.y -= gravityDir * 0.4;
    return { landed, tookOff: wasOnGround && !body.onGround && !jump };
  }

  /** Whether a cell is within reach of the walker's middle. */
  function reaches(cx, cy) {
    const mx = body.x + PLAYER.width / 2;
    const my = body.y + PLAYER.height / 2;
    return Math.hypot(cx + 0.5 - mx, cy + 0.5 - my) <= REACH;
  }

  /** Whether a cell overlaps the walker's box (no placing a block inside yourself). */
  function overlaps(cx, cy) {
    return cx + 1 > body.x && cx < body.x + PLAYER.width && cy + 1 > body.y && cy < body.y + PLAYER.height;
  }

  /** Whether the body is in ember (the cell underfoot counts too, so a shallow pool burns). */
  function inEmber() {
    const x0 = Math.floor(body.x + 0.05);
    const x1 = Math.floor(body.x + PLAYER.width - 0.05);
    const y0 = Math.floor(body.y + 0.05);
    const y1 = Math.floor(body.y + PLAYER.height - 0.05);
    for (let y = y0; y <= y1; y += 1) for (let x = x0; x <= x1; x += 1) if (world.lava(x, y)) return true;
    return false;
  }

  /** Whether the walker has drifted out of the world in any direction. */
  function outOfWorld() {
    return body.y + PLAYER.height < -0.2 || body.y > world.height + 0.2 || body.x + PLAYER.width < -0.2 || body.x > world.width + 0.2;
  }

  return { body, spawn, spawnUnder, update, reaches, overlaps, inEmber, outOfWorld, blocked };
}
