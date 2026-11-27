// Keyboard and mouse input. Every action is a bit in a mask so the world can
// read "jump was pressed this step" without caring which key produced it.
// Clicks and taps count as confirm (start / restart) and also as jump while
// playing, so the whole game is playable with a mouse alone.

export const ACTION_JUMP = 1;
export const ACTION_SLIDE = 2;
export const ACTION_DASH = 4;
export const ACTION_HIDE = 8;
export const ACTION_CONFIRM = 16;
export const ACTION_PAUSE = 32;
export const ACTION_MUTE = 64;

const KEY_ACTIONS = {
  Space: ACTION_JUMP,
  ArrowUp: ACTION_JUMP,
  KeyW: ACTION_JUMP,
  ArrowDown: ACTION_SLIDE,
  KeyS: ACTION_SLIDE,
  ShiftLeft: ACTION_DASH,
  ShiftRight: ACTION_DASH,
  KeyX: ACTION_DASH,
  KeyH: ACTION_HIDE,
  ArrowLeft: ACTION_HIDE,
  Enter: ACTION_CONFIRM,
  KeyR: ACTION_CONFIRM,
  KeyP: ACTION_PAUSE,
  Escape: ACTION_PAUSE,
  KeyM: ACTION_MUTE,
};

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  let pointer = { x: 0, y: 0, clicked: false };
  let clicked = false;

  function keyDown(event) {
    const action = KEY_ACTIONS[event.code];
    if (action === undefined) return;
    if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
    if (!event.repeat) pressed.add(action);
    held.add(action);
  }
  function keyUp(event) {
    const action = KEY_ACTIONS[event.code];
    if (action !== undefined) held.delete(action);
  }
  function onPointerDown(event) {
    const rect = canvas.getBoundingClientRect();
    pointer = { x: event.clientX - rect.left, y: event.clientY - rect.top, clicked: true };
    clicked = true;
    pressed.add(ACTION_CONFIRM);
    pressed.add(ACTION_JUMP);
  }
  function onPointerMove(event) {
    const rect = canvas.getBoundingClientRect();
    pointer = { x: event.clientX - rect.left, y: event.clientY - rect.top, clicked: pointer.clicked };
  }

  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);

  return {
    /** Actions pressed since the last call, as a bitmask (edges, not holds). */
    takeActions() {
      let mask = 0;
      for (const action of pressed) mask |= action;
      pressed.clear();
      return mask;
    },
    /** Actions held down right now, as a bitmask. */
    heldActions() {
      let mask = 0;
      for (const action of held) mask |= action;
      return mask;
    },
    /** True while the slide key is held. */
    get sliding() {
      return held.has(ACTION_SLIDE);
    },
    /** The last pointer position in canvas CSS pixels, plus a click edge. */
    takePointer() {
      const wasClicked = clicked;
      clicked = false;
      return { x: pointer.x, y: pointer.y, clicked: wasClicked };
    },
  };
}
