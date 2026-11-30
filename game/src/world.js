// Last Light world: the keeper, the clearing, the day/night cycle and the night wisps.
// Rules: gather wood from trees, berries from bushes and stone from rocks; hunger
// drains and berries feed it; the lantern burns fuel and its light is the only safe
// place at night — darkness outside the light drains health, and gloom wisps hunt
// the keeper after dark. Build a campfire (warmth + light), lantern posts (light),
// and spike traps (hurt wisps). Survive to the dawn of day 6 to win.
import { CYCLE, COSTS, FIELD, LANTERN, NEEDS, PLAYER, WORLD } from './config.js';

export const EVENT_NONE = 0;
export const EVENT_GATHER = 1;
export const EVENT_HIT = 2;
export const EVENT_OVER = 4;
export const EVENT_WIN = 8;
export const EVENT_BUILD = 16;
export const EVENT_EAT = 32;
export const EVENT_DAWN = 64;

export const KIND_TREE = 'tree';
export const KIND_BUSH = 'bush';
export const KIND_STONE = 'stone';

const MARGIN = 90;
const CLEARING = { x: FIELD.width / 2, y: FIELD.height / 2, r: 130 };

function farFromClearing(x, y) {
  return Math.hypot(x - CLEARING.x, y - CLEARING.y) > CLEARING.r + 30;
}

export function createWorld(random) {
  const state = freshState();

  function freshState() {
    return {
      time: 0,
      day: 1,
      player: { x: FIELD.width / 2, y: FIELD.height / 2 + 60, vx: 0, vy: 0, facing: 1, hitTimer: 0, gatherTimer: 0, gatherTarget: null },
      health: NEEDS.healthMax,
      hunger: NEEDS.hungerMax,
      fuel: LANTERN.fuelMax,
      lanternLevel: 1,
      inventory: { wood: 0, food: 2, stone: 0 },
      nodes: [],
      wisps: [],
      buildings: [],
      traps: [],
      messages: [],
      gathered: 0,
      built: 0,
      wispsBeaten: 0,
      nightsSurvived: 0,
      over: false,
      won: false,
      nightSpawned: false,
    };
  }

  function scatterNodes() {
    state.nodes = [];
    let guard = 0;
    const kinds = [];
    for (let i = 0; i < WORLD.trees; i += 1) kinds.push(KIND_TREE);
    for (let i = 0; i < WORLD.bushes; i += 1) kinds.push(KIND_BUSH);
    for (let i = 0; i < WORLD.stones; i += 1) kinds.push(KIND_STONE);
    for (const kind of kinds) {
      let x = 0;
      let y = 0;
      do {
        x = random.range(MARGIN, FIELD.width - MARGIN);
        y = random.range(MARGIN + 70, FIELD.height - MARGIN);
        guard += 1;
      } while (!farFromClearing(x, y) && guard < 200);
      state.nodes.push({ kind, x, y, amount: kind === KIND_TREE ? 3 : kind === KIND_BUSH ? 3 : 2, sway: random.range(0, Math.PI * 2) });
    }
  }

  function cycleFraction() {
    return (state.time % CYCLE.dayLength) / CYCLE.dayLength;
  }

  function isNight() {
    return cycleFraction() >= 1 - CYCLE.nightFraction;
  }

  function daylight() {
    const f = cycleFraction();
    const nightStart = 1 - CYCLE.nightFraction;
    if (f < nightStart - 0.08) return 1;
    if (f < nightStart) return 1 - (f - (nightStart - 0.08)) / 0.08 * 0.55;
    if (f < 0.96) return 0.12;
    return 0.12 + (f - 0.96) / 0.04 * 0.88;
  }

  function lightRadiusAt(x, y) {
    let radius = 0;
    const lanternR = (LANTERN.baseRadius + (state.lanternLevel - 1) * LANTERN.radiusPerLevel) * (state.fuel > 0 ? 1 : 0.25);
    if (Math.hypot(x - state.player.x, y - state.player.y) < lanternR) radius = Math.max(radius, lanternR);
    for (const b of state.buildings) {
      const r = b.kind === 'campfire' ? 190 : 150;
      const d = Math.hypot(x - b.x, y - b.y);
      if (d < r) radius = Math.max(radius, r - d);
    }
    return radius;
  }

  function inLight(x, y) {
    if (lightRadiusAt(x, y) > 0) return true;
    return Math.hypot(x - state.player.x, y - state.player.y) < 40;
  }

  function nearestNode() {
    let best = null;
    let bestD = Infinity;
    for (const node of state.nodes) {
      if (node.amount <= 0) continue;
      const d = Math.hypot(node.x - state.player.x, node.y - state.player.y);
      if (d < bestD) {
        bestD = d;
        best = node;
      }
    }
    return bestD <= PLAYER.gatherRange ? best : null;
  }

  function spawnWisps() {
    const count = WORLD.wispsPerNight + state.day - 1;
    for (let i = 0; i < count; i += 1) {
      const angle = random.range(0, Math.PI * 2);
      const edge = random.pick([
        { x: 40, y: random.range(100, FIELD.height - 60) },
        { x: FIELD.width - 40, y: random.range(100, FIELD.height - 60) },
        { x: random.range(60, FIELD.width - 60), y: 110 },
        { x: random.range(60, FIELD.width - 60), y: FIELD.height - 40 },
      ]);
      void angle;
      state.wisps.push({
        x: edge.x, y: edge.y, r: WORLD.wispRadius,
        speed: WORLD.wispSpeed + state.day * 6 + random.range(-12, 12),
        phase: random.range(0, Math.PI * 2), hp: 1,
      });
    }
  }

  function pushMessage(text) {
    state.messages.push({ text, t: 0 });
    if (state.messages.length > 4) state.messages.shift();
  }

  function gather() {
    const node = nearestNode();
    if (!node) {
      pushMessage('Nothing to gather here — walk up to a tree, bush or rock.');
      return EVENT_NONE;
    }
    node.amount -= 1;
    state.gathered += 1;
    if (node.kind === KIND_TREE) {
      state.inventory.wood += 1;
      pushMessage('+1 wood');
    } else if (node.kind === KIND_BUSH) {
      state.inventory.food += 1;
      pushMessage('+1 berries');
    } else {
      state.inventory.stone += 1;
      pushMessage('+1 stone');
    }
    if (node.amount <= 0) pushMessage(node.kind === KIND_TREE ? 'The tree is stripped bare.' : node.kind === KIND_BUSH ? 'The bush is picked clean.' : 'The rock is mined out.');
    return EVENT_GATHER;
  }

  function eat() {
    if (state.inventory.food <= 0) {
      pushMessage('No berries — gather some from a bush first.');
      return EVENT_NONE;
    }
    state.inventory.food -= 1;
    state.hunger = Math.min(NEEDS.hungerMax, state.hunger + NEEDS.berryFood);
    state.health = Math.min(NEEDS.healthMax, state.health + 4);
    pushMessage('Ate berries. Hunger +28, health +4.');
    return EVENT_EAT;
  }

  function canAfford(cost) {
    return state.inventory.wood >= cost.wood && state.inventory.stone >= cost.stone;
  }

  function pay(cost) {
    state.inventory.wood -= cost.wood;
    state.inventory.stone -= cost.stone;
  }

  function build(kind) {
    const nearHome = Math.hypot(state.player.x - CLEARING.x, state.player.y - CLEARING.y) < 190;
    if (kind === 'campfire') {
      if (state.buildings.some((b) => b.kind === 'campfire')) {
        pushMessage('The campfire already burns.');
        return EVENT_NONE;
      }
      if (!nearHome) {
        pushMessage('Build the campfire near the clearing — by the old stone ring.');
        return EVENT_NONE;
      }
      if (!canAfford(COSTS.campfire)) {
        pushMessage('Campfire needs 6 wood + 4 stone.');
        return EVENT_NONE;
      }
      pay(COSTS.campfire);
      state.buildings.push({ kind: 'campfire', x: CLEARING.x - 70, y: CLEARING.y - 30 });
      state.built += 1;
      pushMessage('Campfire built! Its light and warmth hold the dark back.');
      return EVENT_BUILD;
    }
    if (kind === 'lanternPost') {
      if (!canAfford(COSTS.lanternPost)) {
        pushMessage('Lantern post needs 8 wood + 2 stone.');
        return EVENT_NONE;
      }
      pay(COSTS.lanternPost);
      state.buildings.push({ kind: 'lanternPost', x: state.player.x, y: state.player.y });
      state.built += 1;
      pushMessage('Lantern post raised — a new pool of light.');
      return EVENT_BUILD;
    }
    if (kind === 'trap') {
      if (!canAfford(COSTS.trap)) {
        pushMessage('Spike trap needs 4 wood + 3 stone.');
        return EVENT_NONE;
      }
      pay(COSTS.trap);
      state.traps.push({ x: state.player.x, y: state.player.y, r: 26, armed: true });
      state.built += 1;
      pushMessage('Spike trap set — wisps that cross it are destroyed.');
      return EVENT_BUILD;
    }
    if (kind === 'upgrade') {
      if (state.lanternLevel >= LANTERN.maxLevel) {
        pushMessage('The lantern is already at its brightest.');
        return EVENT_NONE;
      }
      if (!canAfford(COSTS.lanternUpgrade)) {
        pushMessage('Lantern upgrade needs 10 wood + 6 stone.');
        return EVENT_NONE;
      }
      pay(COSTS.lanternUpgrade);
      state.lanternLevel += 1;
      state.built += 1;
      pushMessage(`Lantern brighter — level ${state.lanternLevel}.`);
      return EVENT_BUILD;
    }
    return EVENT_NONE;
  }

  function feedLantern() {
    if (state.inventory.wood <= 0) {
      pushMessage('No wood to feed the lantern.');
      return EVENT_NONE;
    }
    if (state.fuel >= LANTERN.fuelMax) {
      pushMessage('The lantern is already full.');
      return EVENT_NONE;
    }
    state.inventory.wood -= 1;
    state.fuel = Math.min(LANTERN.fuelMax, state.fuel + LANTERN.woodFuel);
    pushMessage('Fed the lantern +34 fuel.');
    return EVENT_EAT;
  }

  function step(dt, move, gathering) {
    if (state.over || state.won) return EVENT_NONE;
    let events = EVENT_NONE;
    const beforeNight = isNight();
    state.time += dt;
    const prevDay = state.day;
    state.day = Math.floor(state.time / CYCLE.dayLength) + 1;

    // Dawn: a new day begins, fresh growth sprouts, wisps burn away.
    if (state.day > prevDay) {
      state.nightsSurvived += 1;
      state.wisps = [];
      state.nightSpawned = false;
      let sprouted = 0;
      for (let i = 0; i < WORLD.respawnDay && sprouted < WORLD.respawnDay; i += 1) {
        const kind = random.pick([KIND_TREE, KIND_BUSH, KIND_STONE]);
        const x = random.range(MARGIN, FIELD.width - MARGIN);
        const y = random.range(MARGIN + 70, FIELD.height - MARGIN);
        if (!farFromClearing(x, y)) continue;
        state.nodes.push({ kind, x, y, amount: kind === KIND_TREE ? 3 : 2, sway: random.range(0, Math.PI * 2) });
        sprouted += 1;
      }
      pushMessage(`Dawn of day ${state.day}. You survived the night.`);
      events |= EVENT_DAWN;
    }
    if (state.day > CYCLE.daysToWin) {
      state.won = true;
      return events | EVENT_WIN;
    }

    const night = isNight();
    if (night && !beforeNight && !state.nightSpawned) {
      state.nightSpawned = true;
      spawnWisps();
      pushMessage('Night falls. The gloom wisps are coming — stay in the light!');
    }
    if (!night) state.nightSpawned = false;

    // Movement.
    const p = state.player;
    p.x = Math.min(FIELD.width - 30, Math.max(30, p.x + move.x * PLAYER.speed * dt));
    p.y = Math.min(FIELD.height - 30, Math.max(110, p.y + move.y * PLAYER.speed * dt));
    if (move.x !== 0) p.facing = move.x > 0 ? 1 : -1;
    if (p.hitTimer > 0) p.hitTimer -= dt;

    // Gathering takes a moment of standing still beside a node.
    if (gathering) {
      const target = nearestNode();
      if (target) {
        p.gatherTimer += dt;
        p.gatherTarget = target;
        if (p.gatherTimer >= PLAYER.gatherTime) {
          p.gatherTimer = 0;
          events |= gather();
        }
      } else {
        p.gatherTimer = 0;
        p.gatherTarget = null;
      }
    } else {
      p.gatherTimer = 0;
      p.gatherTarget = null;
    }

    // Hunger and fuel always tick down.
    state.hunger = Math.max(0, state.hunger - NEEDS.hungerDrain * dt);
    if (state.fuel > 0) state.fuel = Math.max(0, state.fuel - LANTERN.burnPerSecond * dt);
    if (state.hunger <= 0) state.health -= NEEDS.starveDamage * dt;

    // Darkness at night drains health outside any light.
    if (night && !inLight(p.x, p.y)) state.health -= NEEDS.darkDamage * dt;
    // A campfire nearby warms the keeper a little.
    for (const b of state.buildings) {
      if (b.kind === 'campfire' && Math.hypot(p.x - b.x, p.y - b.y) < 120) {
        state.health = Math.min(NEEDS.healthMax, state.health + 1.2 * dt);
      }
    }

    // Wisps drift toward the keeper; the light burns them, traps destroy them.
    for (let i = state.wisps.length - 1; i >= 0; i -= 1) {
      const w = state.wisps[i];
      const dx = p.x - w.x;
      const dy = p.y - w.y;
      const d = Math.hypot(dx, dy) || 1;
      const inLantern = Math.hypot(w.x - p.x, w.y - p.y) < (LANTERN.baseRadius + (state.lanternLevel - 1) * LANTERN.radiusPerLevel) * 0.8 && state.fuel > 0;
      const speed = inLantern ? w.speed * 0.45 : w.speed;
      w.x += (dx / d) * speed * dt;
      w.y += (dy / d) * speed * dt;
      w.phase += dt * 3;
      let dead = false;
      for (const t of state.traps) {
        if (t.armed && Math.hypot(w.x - t.x, w.y - t.y) < t.r + w.r) {
          t.armed = false;
          dead = true;
          state.wispsBeaten += 1;
          pushMessage('A trap caught a wisp!');
          break;
        }
      }
      if (!dead && d < p.r + PLAYER.radius && p.hitTimer <= 0) {
        state.health -= NEEDS.wispDamage;
        p.hitTimer = PLAYER.hitCooldown;
        events |= EVENT_HIT;
        pushMessage('A wisp struck you! -12 health.');
      }
      if (dead) state.wisps.splice(i, 1);
    }

    for (const m of state.messages) m.t += dt;
    state.messages = state.messages.filter((m) => m.t < 6);

    if (state.health <= 0) {
      state.health = 0;
      state.over = true;
      return events | EVENT_OVER;
    }
    return events;
  }

  function reset() {
    const fresh = freshState();
    for (const key of Object.keys(state)) delete state[key];
    Object.assign(state, fresh);
    scatterNodes();
  }

  scatterNodes();

  return {
    state,
    step,
    reset,
    gather,
    eat,
    build,
    feedLantern,
    nearestNode,
    isNight,
    daylight,
    cycleFraction,
    lightRadiusAt,
    inLight,
  };
}
