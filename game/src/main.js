// Last Light — boot and the one loop: input is read every frame, the world advances
// in fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. Screens: title, play, paused, game over, win.
//
// ?seed=N fixes the world. ?shot=title|day|night|win (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady
// for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BUILD, EVENT_DAWN, EVENT_EAT, EVENT_GATHER, EVENT_HIT, EVENT_OVER, EVENT_WIN } from './world.js';
import { ACTION_BUILD, ACTION_CONFIRM, ACTION_EAT, ACTION_GATHER, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best result then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, world, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let gathering = false;

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    gathering = false;
    screen = SCREEN_PLAY;
    announce('Playing. Gather wood, berries and stone before night falls.');
  }

  function endGame(won) {
    screen = won ? SCREEN_WIN : SCREEN_OVER;
    if (world.state.nightsSurvived > best) {
      best = world.state.nightsSurvived;
      saveBest(best);
    }
    if (won) audio.win();
    else audio.lose();
    announce(won ? 'You survived! Dawn of day 6.' : `The light went out on day ${world.state.day}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    const click = input.takeClick();
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_WIN)) {
      audio.unlock();
      startGame();
      return;
    }
    if (screen === SCREEN_PAUSED && (actions & (ACTION_PAUSE | ACTION_CONFIRM))) {
      screen = SCREEN_PLAY;
      announce('Playing.');
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    if (actions & ACTION_PAUSE) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
      return;
    }
    if (actions & ACTION_EAT) {
      if (world.eat() & EVENT_EAT) audio.eat();
    }
    const choice = input.takeBuildChoice();
    if (choice) {
      if (world.build(choice) & EVENT_BUILD) audio.build();
    }
    if (actions & ACTION_BUILD) {
      // C cycles: campfire first, then lantern post, then trap, then lantern upgrade.
      const built = world.state.buildings.some((b) => b.kind === 'campfire');
      const next = !built ? 'campfire' : world.state.lanternLevel < 3 ? 'upgrade' : 'trap';
      if (world.build(next) & EVENT_BUILD) audio.build();
    }
    // Hold E (or Space) to keep gathering; a click near the keeper starts it too.
    gathering = input.gatherHeld() || gathering;
    if (click) {
      // Clicking near the keeper gathers; clicking a build row picks it.
      const rect = canvas.getBoundingClientRect();
      const scale = rect.width / 1280;
      const lx = (click.x - (rect.width - 1280 * scale) / 2) / scale;
      const ly = (click.y - (rect.height - 720 * scale) / 2) / scale;
      const p = world.state.player;
      if (Math.hypot(lx - p.x, ly - p.y) < 90) gathering = true;
      if (lx > 1026 && lx < 1266 && ly > 210 && ly < 232) {
        if (world.build('campfire') & EVENT_BUILD) audio.build();
      } else if (lx > 1026 && lx < 1266 && ly > 232 && ly < 254) {
        if (world.build('lanternPost') & EVENT_BUILD) audio.build();
      } else if (lx > 1026 && lx < 1266 && ly > 254 && ly < 274) {
        if (world.build('trap') & EVENT_BUILD) audio.build();
      }
    }
    // G feeds the lantern (checked directly so it works while gathering).
    if (window.__feedKey) {
      window.__feedKey = false;
      world.feedLantern();
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, { x: 0, y: 0 }, false);
      return;
    }
    const events = world.step(STEP, input.direction(), gathering);
    gathering = false;
    if (events & EVENT_GATHER) audio.pickup();
    if (events & EVENT_HIT) audio.hit();
    if (events & EVENT_DAWN) audio.dawn();
    if (events & EVENT_OVER) endGame(false);
    else if (events & EVENT_WIN) endGame(true);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, world, best);
  }

  // G feeds the lantern; M is reserved for mute in a later pass.
  window.addEventListener('keydown', (event) => {
    if (event.code === 'KeyG' && !event.repeat) window.__feedKey = true;
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Last Light. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
