// Keyboard and mouse input. WASD or arrows move; E or Space gathers and chops;
// F eats a berry; C builds at the campfire ring; 1/2/3 pick what to build;
// P pauses; Enter/Space confirms on menus. Clicking near the player also gathers,
// and clicking a build button in the HUD picks it.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_GATHER = 4;
export const ACTION_EAT = 8;
export const ACTION_BUILD = 16;

const MOVE_KEYS = {
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
};

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  let click = null;
  let mouse = { x: 0, y: 0 };
  let lastBuildChoice = null;

  function onKeyDown(event) {
    if (event.repeat) return;
    held.add(event.code);
    pressed.add(event.code);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
  }
  function onKeyUp(event) {
    held.delete(event.code);
  }
  function onMouseDown(event) {
    const rect = canvas.getBoundingClientRect();
    mouse = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    click = { ...mouse };
  }
  function onMouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    mouse = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousedown', onMouseDown);
  canvas.addEventListener('mousemove', onMouseMove);

  return {
    direction() {
      let x = 0;
      let y = 0;
      for (const code of held) {
        const d = MOVE_KEYS[code];
        if (d) {
          x += d[0];
          y += d[1];
        }
      }
      if (x === 0 && y === 0) return { x: 0, y: 0 };
      const len = Math.hypot(x, y);
      return { x: x / len, y: y / len };
    },
    takeActions() {
      let actions = 0;
      if (pressed.has('Enter') || pressed.has('Space')) actions |= ACTION_CONFIRM;
      if (pressed.has('KeyP') || pressed.has('Escape')) actions |= ACTION_PAUSE;
      if (pressed.has('KeyE') || pressed.has('Space')) actions |= ACTION_GATHER;
      if (pressed.has('KeyF')) actions |= ACTION_EAT;
      if (pressed.has('KeyC')) actions |= ACTION_BUILD;
      // Capture the build choice here, before pressed is cleared.
      if (pressed.has('Digit1')) lastBuildChoice = 'campfire';
      else if (pressed.has('Digit2')) lastBuildChoice = 'lanternPost';
      else if (pressed.has('Digit3')) lastBuildChoice = 'trap';
      pressed.clear();
      return actions;
    },
    takeBuildChoice() {
      const choice = lastBuildChoice;
      lastBuildChoice = null;
      return choice;
    },
    // Held down right now (unlike takeActions, which fires once per press).
    gatherHeld() {
      return held.has('KeyE') || held.has('Space');
    },
    takeClick() {
      const c = click;
      click = null;
      return c;
    },
    mouse() {
      return mouse;
    },
    clearPressed() {
      pressed.clear();
    },
  };
}
