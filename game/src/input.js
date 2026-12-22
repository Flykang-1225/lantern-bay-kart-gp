// Keyboard and mouse input. Keys are tracked as held-state plus a small
// queue of one-shot presses (item use, start, mute) so a tap between frames
// is never lost. Mouse steering is optional: hold the pointer left or right
// of centre to lean that way, click buttons on the title/results screens.

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const input = {
    steer: 0, throttle: false, brake: false, drift: false,
    mouseX: -1, mouseDown: false, clicked: null,
    takePress(code) { const had = pressed.has(code); pressed.delete(code); return had; },
    anyPress() { return pressed.size > 0; },
    clearPresses() { pressed.clear(); },
  };

  const GAME_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space']);
  window.addEventListener('keydown', (e) => {
    if (GAME_KEYS.has(e.code)) e.preventDefault();
    if (!e.repeat) pressed.add(e.code);
    held.add(e.code);
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  window.addEventListener('blur', () => held.clear());

  function toCanvas(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (canvas.width / r.width),
      y: (e.clientY - r.top) * (canvas.height / r.height),
    };
  }
  canvas.addEventListener('pointermove', (e) => { input.mouseX = toCanvas(e).x; });
  canvas.addEventListener('pointerdown', (e) => {
    input.mouseDown = true;
    input.clicked = toCanvas(e);
    pressed.add('MouseClick');
  });
  window.addEventListener('pointerup', () => { input.mouseDown = false; });

  input.poll = () => {
    const left = held.has('ArrowLeft') || held.has('KeyA');
    const right = held.has('ArrowRight') || held.has('KeyD');
    input.steer = (right ? 1 : 0) - (left ? 1 : 0);
    if (input.steer === 0 && input.mouseDown && input.mouseX >= 0) {
      const dx = input.mouseX - canvas.width / 2;
      if (Math.abs(dx) > 70) input.steer = dx > 0 ? 1 : -1;
    }
    input.throttle = held.has('ArrowUp') || held.has('KeyW');
    input.brake = held.has('ArrowDown') || held.has('KeyS');
    input.drift = held.has('ShiftLeft') || held.has('ShiftRight') || held.has('Space');
  };
  return input;
}

export function pointInRect(point, rect) {
  return point && point.x >= rect.x && point.x <= rect.x + rect.w &&
         point.y >= rect.y && point.y <= rect.y + rect.h;
}
