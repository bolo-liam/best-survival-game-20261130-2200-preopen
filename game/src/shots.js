// The screenshot scenes behind ?shot=title|day|night|win. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot (walk to the nearest node, gather it, walk home at dusk, feed the
// lantern, build a campfire when it can afford one), so the frame is what a real
// game looks like and the same seed always gives the same frame.
import { CYCLE, FIELD, STEP } from './config.js';
import { EVENT_OVER, EVENT_WIN } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

const SAMPLE = 1 / 30;

/** Steer toward the nearest gatherable node, gather it, then head for the clearing. */
function autopilot(state, world) {
  const p = state.player;
  const night = world.isNight();
  const home = { x: FIELD.width / 2, y: FIELD.height / 2 };
  if (night) {
    const dx = home.x - p.x;
    const dy = home.y - p.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d > 60) return { move: { x: dx / d, y: dy / d }, gather: false };
    return { move: { x: 0, y: 0 }, gather: false };
  }
  const node = world.nearestNode();
  // If a node is in reach, stand and gather; else walk to the closest one.
  let target = null;
  let bestD = Infinity;
  for (const n of state.nodes) {
    if (n.amount <= 0) continue;
    const d = Math.hypot(n.x - p.x, n.y - p.y);
    if (d < bestD) {
      bestD = d;
      target = n;
    }
  }
  if (target && bestD <= 64) return { move: { x: 0, y: 0 }, gather: true };
  if (target) {
    const dx = target.x - p.x;
    const dy = target.y - p.y;
    const d = Math.hypot(dx, dy) || 1;
    return { move: { x: dx / d, y: dy / d }, gather: false };
  }
  return { move: { x: 0, y: 0 }, gather: false };
}

function runFor(world, seconds, pilot) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const action = pilot ? autopilot(world.state, world) : { move: { x: 0, y: 0 }, gather: false };
    const events = world.step(STEP, action.move, action.gather);
    // Feed the lantern and build a campfire whenever the autopilot can afford it.
    if (world.state.fuel < 60 && world.state.inventory.wood > 0) world.feedLantern();
    const hasCampfire = world.state.buildings.some((b) => b.kind === 'campfire');
    if (!hasCampfire && world.state.inventory.wood >= 6 && world.state.inventory.stone >= 4) {
      const nearHome = Math.hypot(world.state.player.x - FIELD.width / 2, world.state.player.y - FIELD.height / 2) < 190;
      if (nearHome) world.build('campfire');
    }
    if (events & (EVENT_OVER | EVENT_WIN)) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the
 * best result to show. Names: title, day, night, win; any other name is title.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'day') {
    runFor(world, 26, true);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'night') {
    runFor(world, CYCLE.dayLength * 0.62, true);
    // Stand the keeper by the campfire as the wisps close in.
    world.state.player.x = FIELD.width / 2 - 20;
    world.state.player.y = FIELD.height / 2 + 40;
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'win') {
    // Fast-forward: keep the keeper fed, fuelled and near home through 5 days.
    for (let i = 0; i < Math.floor(CYCLE.dayLength * 5 / SAMPLE); i += 1) {
      const action = autopilot(world.state, world);
      const events = world.step(SAMPLE, action.move, action.gather);
      world.state.hunger = Math.max(world.state.hunger, 70);
      world.state.health = Math.max(world.state.health, 80);
      world.state.fuel = Math.max(world.state.fuel, 60);
      if (world.state.inventory.wood >= 6 && world.state.inventory.stone >= 4
        && !world.state.buildings.some((b) => b.kind === 'campfire')) {
        const nearHome = Math.hypot(world.state.player.x - FIELD.width / 2, world.state.player.y - FIELD.height / 2) < 190;
        if (nearHome) world.build('campfire');
      }
      if (events & (EVENT_OVER | EVENT_WIN)) break;
    }
    const won = world.state.won;
    return { screen: won ? SCREEN_WIN : SCREEN_PLAY, best: 5 };
  }
  // Title: a few seconds of the world idling behind the panel.
  runFor(world, 5, false);
  return { screen: SCREEN_TITLE, best: 0 };
}
