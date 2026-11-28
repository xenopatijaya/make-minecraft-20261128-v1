// Boot and the one loop: input is read every frame, play advances in fixed 1/60 s steps and the
// renderer paints what is there. The title, pause, victory and game-over screens live in the rules.
//
// ?seed=N fixes the isles. ?shot=cover|mine|flip|goal (with &seed=N) stages a screenshot scene
// instead of running the loop, paints it twice and sets window.__shotReady.
import { BEST_KEY, STEP, VIEW } from './config.js';
import { createGame, MODE_OVER, MODE_PAUSED, MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';
import { createAudio } from './audio.js';
import { ACTION_CONFIRM, ACTION_FLIP, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const game = createGame(seed);
const renderer = createRenderer(canvas);
const audio = createAudio();
let muted = false;
let best = 0;

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function keepBest(score) {
  if (score <= best) return;
  best = score;
  try {
    window.localStorage.setItem(BEST_KEY, String(best));
  } catch {
    // Storage can be off: the best then lasts this visit only.
  }
}

function startRun() {
  game.reset(true);
  game.start();
  game.events.length = 0;
  audio.startPad();
  audio.setPlaying(true);
}

function runShot(name) {
  const staged = stageShot(name, game);
  let painted = 0;
  function paint() {
    renderer.draw(game, staged.mouse, staged.best, muted, staged.zoom ?? 1);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, VIEW);
  best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let wasPlaying = false;

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;

    const actions = input.takeActions();
    if (actions & ACTION_MUTE) muted = audio.toggle();
    if (actions & ACTION_MUTE) input.releasePointer();

    const mode = game.run.mode;
    if (actions & ACTION_RESTART) {
      startRun();
    } else if (actions & ACTION_CONFIRM) {
      if (mode === MODE_TITLE || mode === MODE_WON || mode === MODE_OVER) startRun();
      else if (mode === MODE_PAUSED) {
        game.run.mode = MODE_PLAY;
        audio.setPlaying(true);
        input.releasePointer();
      }
    }
    if (actions & ACTION_FLIP) game.flip();
    if (actions & ACTION_PAUSE) {
      if (game.run.mode === MODE_PLAY) {
        game.run.mode = MODE_PAUSED;
        input.releaseAll();
        audio.setPlaying(false);
      } else if (game.run.mode === MODE_PAUSED) {
        game.run.mode = MODE_PLAY;
        audio.setPlaying(true);
      }
    }

    const controls = {
      move: input.move(),
      jump: input.jump(),
      slot: input.takeSlot(),
      dig: input.mouse.dig,
      place: input.mouse.place,
      mouse: input.mouse,
    };
    while (accumulator >= STEP) {
      game.step(STEP, controls);
      controls.slot = -1;
      accumulator -= STEP;
    }

    for (const event of game.events.splice(0)) audio.play(event);

    if (wasPlaying && game.run.mode !== MODE_PLAY) {
      audio.setPlaying(false);
      if (game.run.mode === MODE_OVER) {
        keepBest(game.run.score);
        input.releaseAll();
      }
    }
    wasPlaying = game.run.mode === MODE_PLAY;
    if (game.run.mode === MODE_WON && game.run.score > best) keepBest(game.run.score);

    renderer.draw(game, input.mouse, best, muted);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.run.mode === MODE_PLAY) {
      game.run.mode = MODE_PAUSED;
      audio.setPlaying(false);
    }
  });
  requestAnimationFrame(frame);
}

window.__game = game;
if (shot) runShot(shot);
else runGame();
