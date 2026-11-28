// The rules of a run: the two isles and the walker, the blocks carried, the sunshards found, the
// clock, the lives, and the gravity that the flip turns around. One step advances the walker, the
// mining and placing the pointer asks for, the particles, the camera and the two ways a life ends
// (ember, or drifting out of the world), and a run ends when all six shards are up or the lives
// are gone.
import {
  AIR, AMBER, BLOCKS, HOTBAR, LIVES, LOAM, PLAYER, SCORE, SHARD, SHARDS, START_CARRY, STEP, TILE, VIEW,
} from './config.js';
import { createPlayer } from './player.js';
import { createRandom } from './random.js';
import { createWorld } from './world.js';

export const MODE_TITLE = 'title';
export const MODE_PLAY = 'play';
export const MODE_PAUSED = 'paused';
export const MODE_WON = 'won';
export const MODE_OVER = 'over';

const MINE_SPEED = 7.5;
const PLACE_EVERY = 0.11;

export function createGame(seed) {
  const random = createRandom(seed);
  const world = createWorld(random);
  const player = createPlayer(world);
  const run = {
    mode: MODE_TITLE,
    time: 0,
    shards: 0,
    score: 0,
    lives: LIVES,
    slot: 0,
    carry: { ...START_CARRY },
    gravity: 1,
    dug: 0,
    placed: 0,
    message: '',
    messageTime: 0,
    invuln: 0,
    aim: { x: -1, y: -1 },
    mining: { x: -1, y: -1, progress: 0, hardness: 0 },
    placedCooldown: 0,
    shake: 0,
    flipFlash: 0,
    bonus: 0,
    cause: '',
  };
  const camera = { x: 0, y: 0 };
  const particles = [];
  const events = [];
  let spawnX = world.state.spawnX;

  function snapCamera() {
    const b = player.body;
    camera.x = (b.x + PLAYER.width / 2) * TILE - VIEW.width / 2;
    camera.y = (b.y + PLAYER.height / 2) * TILE - VIEW.height / 2;
    clampCamera();
  }

  function clampCamera() {
    camera.x = Math.max(0, Math.min(world.width * TILE - VIEW.width, camera.x));
    camera.y = Math.max(0, Math.min(world.height * TILE - VIEW.height, camera.y));
  }

  function follow(rate) {
    const b = player.body;
    const tx = (b.x + PLAYER.width / 2) * TILE - VIEW.width / 2;
    const ty = (b.y + PLAYER.height / 2) * TILE - VIEW.height / 2;
    camera.x += (tx - camera.x) * rate;
    camera.y += (ty - camera.y) * rate;
    clampCamera();
  }

  function reset(fresh = true) {
    if (fresh) world.generate();
    spawnX = world.state.spawnX;
    player.spawn(spawnX);
    Object.assign(run, {
      mode: MODE_TITLE,
      time: 0,
      shards: 0,
      score: 0,
      lives: LIVES,
      slot: 0,
      carry: { ...START_CARRY },
      gravity: 1,
      dug: 0,
      placed: 0,
      message: '',
      messageTime: 0,
      invuln: 0,
      aim: { x: -1, y: -1 },
      mining: { x: -1, y: -1, progress: 0, hardness: 0 },
      placedCooldown: 0,
      shake: 0,
      flipFlash: 0,
      bonus: 0,
      cause: '',
    });
    particles.length = 0;
    events.length = 0;
    snapCamera();
  }

  function start() {
    run.mode = MODE_PLAY;
    run.message = 'Six sunshards. One sky. Flip it.';
    run.messageTime = 3.2;
    events.push('start');
  }

  const cellAt = (px, py) => ({ x: Math.floor((px + camera.x) / TILE), y: Math.floor((py + camera.y) / TILE) });

  function burst(cx, cy, color, count, spread = 1) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (0.6 + Math.random() * 2.2) * spread;
      particles.push({
        x: cx + 0.2 + Math.random() * 0.6,
        y: cy + 0.2 + Math.random() * 0.6,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.2,
        life: 0.45 + Math.random() * 0.55,
        maxLife: 1,
        size: 0.09 + Math.random() * 0.13,
        color,
        sparkle: false,
      });
      particles[particles.length - 1].maxLife = particles[particles.length - 1].life;
    }
  }

  function sparkle(cx, cy, count = 18) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1 + Math.random() * 3;
      particles.push({
        x: cx + 0.5,
        y: cy + 0.5,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.6 + Math.random() * 0.8,
        maxLife: 1,
        size: 0.08 + Math.random() * 0.12,
        color: i % 3 === 0 ? '#fff6cf' : '#ffd166',
        sparkle: true,
      });
      particles[particles.length - 1].maxLife = particles[particles.length - 1].life;
    }
  }

  function setMessage(text, time = 2.2) {
    run.message = text;
    run.messageTime = time;
  }

  /** Mine a cell now (the pointer's held dig goes through this once its hardness is spent). */
  function digAt(cx, cy) {
    if (!world.inside(cx, cy) || !player.reaches(cx, cy)) return false;
    const was = world.get(cx, cy);
    const id = world.dig(cx, cy);
    if (id === AIR) return false;
    run.dug += 1;
    const color = BLOCKS[was].face ?? '#ffffff';
    burst(cx, cy, color, 8);
    events.push('dig');
    if (id === SHARD) {
      run.shards += 1;
      run.score += SCORE.shard;
      sparkle(cx, cy, 22);
      run.shake = Math.max(run.shake, 3);
      events.push('pickup');
      if (run.shards >= SHARDS) {
        finishRun();
      } else {
        setMessage(`Sunshard ${run.shards} of ${SHARDS}`);
      }
    } else if (was === AMBER) {
      run.score += SCORE.amber;
      events.push('amber');
    }
    if (id in run.carry) run.carry[id] += 1;
    return true;
  }

  /** Place the selected hotbar block at a cell now. */
  function placeAt(cx, cy) {
    const id = HOTBAR[run.slot];
    if (!(id in run.carry) || run.carry[id] <= 0) return false;
    if (!world.inside(cx, cy) || !player.reaches(cx, cy) || player.overlaps(cx, cy)) return false;
    if (!world.place(cx, cy, id)) return false;
    run.carry[id] -= 1;
    run.placed += 1;
    burst(cx, cy, BLOCKS[id].face, 5, 0.6);
    events.push('place');
    return true;
  }

  function finishRun() {
    if (run.mode === MODE_WON) return;
    run.mode = MODE_WON;
    run.bonus = Math.max(0, Math.round((SCORE.timeParSeconds - run.time) * SCORE.timeBonusPerSecond));
    run.score += run.bonus;
    run.shake = Math.max(run.shake, 5);
    events.push('win');
  }

  function loseLife(cause) {
    if (run.invuln > 0 || run.mode !== MODE_PLAY) return;
    run.lives -= 1;
    run.cause = cause;
    run.shake = 9;
    burst(Math.floor(player.body.x), Math.floor(player.body.y), '#ff7a52', 26, 1.4);
    events.push('hurt');
    if (run.lives <= 0) {
      run.mode = MODE_OVER;
      setMessage('');
      events.push('lose');
      return;
    }
    run.invuln = 1.8;
    run.mining.progress = 0;
    if (run.gravity > 0) player.spawn(spawnX);
    else player.spawnUnder(world.state.spawnX);
    snapCamera();
    setMessage(cause === 'ember' ? 'Singed! Back to the isle.' : 'Lost to the sky! Hold on.', 2.4);
  }

  function flip() {
    if (run.mode !== MODE_PLAY) return false;
    run.gravity *= -1;
    player.body.onGround = false;
    player.body.vy = 0;
    run.flipFlash = 0.55;
    run.shake = 6;
    events.push('flip');
    setMessage(run.gravity > 0 ? 'Gravity down — mind the drop.' : 'Gravity up — the sky isle is the floor.', 2.6);
    return true;
  }

  /** One step of play. */
  function step(dt, controls) {
    if (run.mode !== MODE_PLAY) return;
    run.time += dt;
    run.placedCooldown = Math.max(0, run.placedCooldown - dt);
    run.invuln = Math.max(0, run.invuln - dt);
    run.shake = Math.max(0, run.shake - dt * 22);
    run.flipFlash = Math.max(0, run.flipFlash - dt);
    if (run.messageTime > 0) run.messageTime = Math.max(0, run.messageTime - dt);

    if (controls.slot >= 0) run.slot = controls.slot;

    const { landed } = player.update(dt, controls.move, controls.jump, run.gravity);
    if (landed) {
      events.push('land');
      const b = player.body;
      const footY = run.gravity > 0 ? b.y + PLAYER.height : b.y;
      burst(Math.floor(b.x + PLAYER.width / 2), Math.floor(footY), '#cfd8e0', 4, 0.5);
    }

    run.aim = cellAt(controls.mouse.x, controls.mouse.y);
    if (controls.dig) {
      const { x, y } = run.aim;
      if (world.inside(x, y) && player.reaches(x, y)) {
        const hardness = BLOCKS[world.get(x, y)].hardness;
        if (hardness > 0) {
          if (run.mining.x !== x || run.mining.y !== y) {
            run.mining.x = x;
            run.mining.y = y;
            run.mining.progress = 0;
            run.mining.hardness = hardness;
          }
          run.mining.progress += dt * MINE_SPEED;
          if (run.mining.progress >= hardness) {
            run.mining.progress = 0;
            run.mining.x = -1;
            digAt(x, y);
          }
        } else {
          run.mining.x = -1;
        }
      } else {
        run.mining.x = -1;
      }
    } else {
      run.mining.x = -1;
    }

    if (controls.place && run.placedCooldown <= 0) {
      if (placeAt(run.aim.x, run.aim.y)) run.placedCooldown = PLACE_EVERY;
    }

    // Particles drift with gravity so debris falls up when the world does.
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.vy += run.gravity * 14 * dt;
      p.vx *= 0.985;
      p.vy *= 0.99;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    if (player.inEmber()) loseLife('ember');
    else if (player.outOfWorld()) loseLife('void');

    follow(0.16);
  }

  reset(true);
  return {
    world,
    player,
    run,
    camera,
    particles,
    events,
    step,
    flip,
    reset,
    start,
    cellAt,
    digAt,
    placeAt,
    setMessage,
    snapCamera,
    follow,
    clampCamera,
    moveCameraTo(x, y) {
      camera.x = x;
      camera.y = y;
      clampCamera();
    },
  };
}

export { STEP };
