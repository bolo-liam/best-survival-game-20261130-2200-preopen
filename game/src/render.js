// Drawing only: the world's state and the current screen in, pixels out. The
// 1280x720 playfield is scaled to fit the window and centred. Day paints a green
// clearing under a bright sky; night paints the same clearing dark, lit only by
// the lantern's glow, the campfire and the lantern posts. Canvas text for the HUD.
import { FIELD, FONT, PALETTE } from './config.js';
import { KIND_BUSH, KIND_STONE, KIND_TREE } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

const PANEL = { width: 660, top: 120, line: 32, bottom: 78 };

function barLabel(value, max) {
  return `${Math.ceil(value)} / ${max}`;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.fillText(value, x, y);
  }

  function circle(x, y, r, color) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.fill();
  }

  function rect(x, y, w, h, color) {
    context.fillStyle = color;
    context.fillRect(x, y, w, h);
  }

  function drawGround(state, light) {
    const night = light < 0.5;
    context.fillStyle = night ? PALETTE.grassNight : PALETTE.grassDay;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // Grass speckles.
    for (let i = 0; i < 90; i += 1) {
      const gx = (i * 137.5) % FIELD.width;
      const gy = 120 + ((i * 89.3) % (FIELD.height - 140));
      context.fillStyle = night ? '#24402c' : '#5d8f5a';
      context.fillRect(gx, gy, 5, 3);
    }
    // The old stone ring clearing at the centre.
    circle(FIELD.width / 2, FIELD.height / 2, 130, night ? '#4a3f33' : '#8a7a5a');
    circle(FIELD.width / 2, FIELD.height / 2, 112, night ? '#3d342a' : '#a08b62');
    for (let i = 0; i < 10; i += 1) {
      const a = (i / 10) * Math.PI * 2;
      circle(FIELD.width / 2 + Math.cos(a) * 122, FIELD.height / 2 + Math.sin(a) * 122, 9, '#6b6f78');
    }
    // A dirt path from the clearing to the south edge.
    context.fillStyle = night ? '#3a3128' : '#9c8a6a';
    context.fillRect(FIELD.width / 2 - 26, FIELD.height / 2 + 110, 52, FIELD.height);
  }

  function drawNode(node, t) {
    const sway = Math.sin(t * 1.4 + node.sway) * 2;
    if (node.kind === KIND_TREE) {
      rect(node.x - 4, node.y - 6, 8, 26, PALETTE.treeTrunk);
      circle(node.x + sway, node.y - 22, 26, PALETTE.tree);
      circle(node.x + sway - 14, node.y - 8, 17, '#356b35');
      circle(node.x + sway + 14, node.y - 8, 17, '#356b35');
      if (node.amount <= 0) {
        context.fillStyle = '#c9c2b2';
        context.font = `13px ${FONT}`;
        context.textAlign = 'center';
        context.fillText('stripped', node.x, node.y + 40);
      }
    } else if (node.kind === KIND_BUSH) {
      circle(node.x, node.y, 20, PALETTE.bush);
      circle(node.x - 10, node.y - 6, 12, '#8fb04a');
      circle(node.x + 10, node.y - 6, 12, '#8fb04a');
      for (let i = 0; i < node.amount; i += 1) {
        circle(node.x - 10 + i * 10, node.y - 10 + (i % 2) * 8, 4, PALETTE.berry);
      }
    } else if (node.kind === KIND_STONE) {
      context.fillStyle = PALETTE.stone;
      context.beginPath();
      context.moveTo(node.x - 20, node.y + 10);
      context.lineTo(node.x - 8, node.y - 16);
      context.lineTo(node.x + 12, node.y - 12);
      context.lineTo(node.x + 20, node.y + 10);
      context.closePath();
      context.fill();
      context.fillStyle = '#a9adb6';
      context.beginPath();
      context.moveTo(node.x - 8, node.y - 16);
      context.lineTo(node.x + 2, node.y - 18);
      context.lineTo(node.x + 12, node.y - 12);
      context.closePath();
      context.fill();
    }
  }

  function drawBuildings(state) {
    for (const b of state.buildings) {
      if (b.kind === 'campfire') {
        circle(b.x, b.y, 26, '#5a4632');
        circle(b.x, b.y, 18, '#3a2f26');
        const flick = 1 + Math.sin(state.time * 9) * 0.12;
        circle(b.x, b.y - 6, 14 * flick, PALETTE.fire);
        circle(b.x, b.y - 8, 8 * flick, PALETTE.fireCore);
        rect(b.x - 20, b.y + 8, 40, 5, '#6b4a2a');
        rect(b.x - 20, b.y + 8, 40, 5, '#6b4a2a');
      } else {
        rect(b.x - 3, b.y - 26, 6, 30, '#5a3d24');
        circle(b.x, b.y - 30, 12, PALETTE.fireCore);
        circle(b.x, b.y - 30, 7, PALETTE.fire);
      }
    }
    for (const t of state.traps) {
      if (!t.armed) continue;
      context.fillStyle = '#c8ccd4';
      for (let i = -1; i <= 1; i += 1) {
        context.beginPath();
        context.moveTo(t.x + i * 12 - 5, t.y + 10);
        context.lineTo(t.x + i * 12, t.y - 12);
        context.lineTo(t.x + i * 12 + 5, t.y + 10);
        context.closePath();
        context.fill();
      }
    }
  }

  function drawWisps(state) {
    for (const w of state.wisps) {
      const bob = Math.sin(w.phase) * 4;
      context.fillStyle = 'rgba(155, 126, 222, 0.35)';
      circle(w.x, w.y + bob, w.r + 8, 'rgba(155, 126, 222, 0.25)');
      circle(w.x, w.y + bob, w.r, PALETTE.wisp);
      circle(w.x - 5, w.y + bob - 2, 3, PALETTE.wispEye);
      circle(w.x + 5, w.y + bob - 2, 3, PALETTE.wispEye);
      context.fillStyle = '#2a1a4a';
      circle(w.x - 5, w.y + bob - 2, 1.5, '#2a1a4a');
      circle(w.x + 5, w.y + bob - 2, 1.5, '#2a1a4a');
    }
  }

  function drawPlayer(state) {
    const p = state.player;
    const blink = p.hitTimer > 0 && Math.floor(p.hitTimer * 10) % 2 === 0;
    if (!blink) {
      // Lantern glow around the keeper.
      const glow = context.createRadialGradient(p.x, p.y, 8, p.x, p.y, 150);
      glow.addColorStop(0, 'rgba(255, 209, 102, 0.55)');
      glow.addColorStop(1, 'rgba(255, 209, 102, 0)');
      context.fillStyle = glow;
      context.fillRect(p.x - 160, p.y - 160, 320, 320);
    }
    // Shadow.
    circle(p.x, p.y + 14, 14, 'rgba(0,0,0,0.3)');
    // Coat, head, hood.
    circle(p.x, p.y, 16, PALETTE.playerCoat);
    circle(p.x, p.y - 4, 11, '#f2c89b');
    context.fillStyle = '#2c4a63';
    context.beginPath();
    context.arc(p.x, p.y - 6, 12, Math.PI, 0);
    context.fill();
    // The lantern in hand.
    circle(p.x + p.facing * 20, p.y + 4, 7, '#3a2f26');
    circle(p.x + p.facing * 20, p.y + 4, 5, state.fuel > 0 ? PALETTE.fireCore : '#555');
    if (p.gatherTimer > 0) {
      const frac = p.gatherTimer / 0.55;
      context.strokeStyle = PALETTE.panelEdge;
      context.lineWidth = 4;
      context.beginPath();
      context.arc(p.x, p.y - 26, 12, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
      context.stroke();
    }
  }

  // The darkness is painted on an offscreen canvas first (dark fill with light
  // holes punched out), then drawn over the world: punching holes straight into
  // the main canvas would erase the world itself.
  const darkCanvas = document.createElement('canvas');
  darkCanvas.width = FIELD.width;
  darkCanvas.height = FIELD.height;
  const darkCtx = darkCanvas.getContext('2d');

  function punchLight(ctx, x, y, r) {
    const g = ctx.createRadialGradient(x, y, 10, x, y, r);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawNightOverlay(state, light) {
    if (light > 0.9) return;
    const darkness = 1 - light;
    darkCtx.clearRect(0, 0, FIELD.width, FIELD.height);
    darkCtx.globalCompositeOperation = 'source-over';
    darkCtx.fillStyle = `rgba(6, 10, 24, ${0.72 * darkness})`;
    darkCtx.fillRect(0, 0, FIELD.width, FIELD.height);
    darkCtx.globalCompositeOperation = 'destination-out';
    const p = state.player;
    const lr = 150 + (state.lanternLevel - 1) * 55;
    punchLight(darkCtx, p.x, p.y, state.fuel > 0 ? lr : 50);
    for (const b of state.buildings) {
      punchLight(darkCtx, b.x, b.y, b.kind === 'campfire' ? 190 : 150);
    }
    darkCtx.globalCompositeOperation = 'source-over';
    context.drawImage(darkCanvas, 0, 0);
  }

  function drawBar(x, y, w, h, frac, color, label, valueText) {
    rect(x, y, w, h, '#0d1117');
    context.strokeStyle = '#3a4356';
    context.lineWidth = 1;
    context.strokeRect(x, y, w, h);
    if (frac > 0) rect(x + 1, y + 1, (w - 2) * Math.max(0, Math.min(1, frac)), h - 2, color);
    text(label, x, y - 6, 13, PALETTE.muted, 'left');
    text(valueText, x + w, y - 6, 13, PALETTE.text, 'right');
  }

  function drawHud(state, world) {
    // Top bar.
    rect(0, 0, FIELD.width, 64, 'rgba(10, 13, 22, 0.88)');
    rect(0, 64, FIELD.width, 2, PALETTE.panelEdge);
    text('LAST LIGHT', 18, 40, 26, PALETTE.panelEdge, 'left');
    const frac = world.cycleFraction();
    const night = world.isNight();
    const clock = night ? 'NIGHT — stay in the light!' : 'DAY — gather while it lasts';
    text(`Day ${state.day} / 5   ${clock}`, 240, 40, 18, night ? '#c9a7ff' : PALETTE.text, 'left');
    // Day progress sun/moon dial.
    circle(1080, 32, 13, night ? '#e8e6ff' : '#ffd166');
    context.strokeStyle = '#3a4356';
    context.lineWidth = 2;
    context.beginPath();
    context.arc(1080, 32, 20, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
    context.stroke();
    text(night ? 'Night' : 'Day', 1110, 38, 15, PALETTE.muted, 'left');

    // Left panel: vitals.
    rect(14, 78, 240, 132, 'rgba(20, 26, 38, 0.92)');
    context.strokeStyle = PALETTE.panelEdge;
    context.strokeRect(14, 78, 240, 132);
    drawBar(28, 112, 212, 14, state.health / 100, PALETTE.barHealth, 'HEALTH', barLabel(state.health, 100));
    drawBar(28, 152, 212, 14, state.hunger / 100, PALETTE.barHunger, 'HUNGER', barLabel(state.hunger, 100));
    drawBar(28, 192, 212, 14, state.fuel / 100, PALETTE.barFuel, 'LANTERN FUEL', barLabel(state.fuel, 100));

    // Right panel: inventory + build.
    rect(FIELD.width - 254, 78, 240, 196, 'rgba(20, 26, 38, 0.92)');
    context.strokeStyle = PALETTE.panelEdge;
    context.strokeRect(FIELD.width - 254, 78, 240, 196);
    text('INVENTORY', FIELD.width - 240, 102, 15, PALETTE.panelEdge, 'left');
    text(`Wood   ${state.inventory.wood}`, FIELD.width - 240, 128, 17, PALETTE.text, 'left');
    text(`Berries ${state.inventory.food}  (F to eat)`, FIELD.width - 240, 152, 17, PALETTE.text, 'left');
    text(`Stone  ${state.inventory.stone}`, FIELD.width - 240, 176, 17, PALETTE.text, 'left');
    text('BUILD  (near clearing)', FIELD.width - 240, 206, 14, PALETTE.panelEdge, 'left');
    text('1 Campfire  6w+4s', FIELD.width - 240, 228, 15, PALETTE.text, 'left');
    text('2 Lantern post  8w+2s', FIELD.width - 240, 250, 15, PALETTE.text, 'left');
    text('3 Spike trap  4w+3s', FIELD.width - 240, 268, 15, PALETTE.text, 'left');

    // Bottom hint + messages.
    text('WASD / arrows move   •   E gather   •   F eat berries   •   G feed lantern   •   C build   •   P pause', 18, FIELD.height - 14, 15, PALETTE.muted, 'left');
    let my = FIELD.height - 64;
    for (let i = state.messages.length - 1; i >= 0; i -= 1) {
      const m = state.messages[i];
      text(m.text, FIELD.width / 2, my, 15, PALETTE.text, 'center');
      my -= 20;
    }
    if (state.fuel < 25) {
      text('LANTERN LOW — press G to feed it wood!', FIELD.width / 2, 96, 18, '#ff6b6b', 'center');
    }
    if (night && state.wisps.length > 0) {
      text(`Gloom wisps: ${state.wisps.length} — the light slows them, traps destroy them`, FIELD.width / 2, 120, 16, '#c9a7ff', 'center');
    }
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + 44 + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    rect(0, 0, FIELD.width, FIELD.height, 'rgba(5, 8, 16, 0.72)');
    rect(x, y, PANEL.width, height, PALETTE.panel);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.strokeRect(x, y, PANEL.width, height);
    // Shrink a long title until it fits inside the panel.
    let titleSize = 40;
    context.font = `${titleSize}px ${FONT}`;
    while (titleSize > 22 && context.measureText(title).width > PANEL.width - 40) {
      titleSize -= 2;
      context.font = `${titleSize}px ${FONT}`;
    }
    text(title, FIELD.width / 2, y + 56, titleSize, PALETTE.panelEdge, 'center');
    let ly = y + 56 + 44;
    for (const line of lines) {
      text(line, FIELD.width / 2, ly, 20, PALETTE.text, 'center');
      ly += PANEL.line;
    }
    text(prompt, FIELD.width / 2, y + height - 30, 18, PALETTE.muted, 'center');
  }

  function draw(state, screen, world, best) {
    resize();
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    const light = world.daylight();
    // Sky tint behind the field.
    context.fillStyle = light > 0.6 ? '#87a96b' : light > 0.3 ? '#b0703f' : '#0d1526';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    drawGround(state, light);
    drawBuildings(state);
    for (const node of state.nodes) drawNode(node, state.time);
    drawWisps(state);
    drawPlayer(state);
    drawNightOverlay(state, light);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(state, world);
    if (screen === SCREEN_TITLE) {
      drawPanel('LAST LIGHT', [
        'The last lantern in the valley is yours to keep.',
        'Gather wood, berries and stone by day.',
        'Feed the lantern, build a campfire, raise lantern posts.',
        'At night the gloom wisps hunt — darkness itself drains you.',
        'Survive to the dawn of day 6 to win.',
      ], 'Press Space or click to begin');
    } else if (screen === SCREEN_PAUSED) {
      drawPanel('PAUSED', ['The night waits for no one.', 'Press P or Space to keep going.'], 'P / Space to resume');
    } else if (screen === SCREEN_OVER) {
      drawPanel('THE LIGHT WENT OUT', [
        `You survived ${state.nightsSurvived} night${state.nightsSurvived === 1 ? '' : 's'} on day ${state.day}.`,
        `Gathered ${state.gathered} resources, built ${state.built} things, beat ${state.wispsBeaten} wisps.`,
        `Best: ${Math.max(best, state.nightsSurvived)} nights survived.`,
      ], 'Press Space to try again');
    } else if (screen === SCREEN_WIN) {
      drawPanel('DAWN OF DAY 6 — YOU SURVIVED!', [
        'The valley is safe. The last light never went out.',
        `Gathered ${state.gathered} resources, built ${state.built} things, beat ${state.wispsBeaten} wisps.`,
      ], 'Press Space to play again');
    }
  }

  return { draw };
}
