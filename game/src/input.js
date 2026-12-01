// Lumen Drift — keyboard + mouse input, kept apart from the simulation so the
// world can be driven by an autopilot for screenshots and tests.
export function createInput(canvas) {
  const keys = new Set();
  const mouse = { x: 0, y: 0, active: false, down: false };
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  /** Tell input how the 1280x720 field maps onto the canvas pixels. */
  function setTransform(s, ox, oy) {
    scale = s;
    offsetX = ox;
    offsetY = oy;
  }

  function toField(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left - offsetX) / scale,
      y: (clientY - rect.top - offsetY) / scale,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
      event.preventDefault();
    }
    keys.add(event.key.toLowerCase());
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.key.toLowerCase());
  });
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('pointermove', (event) => {
    const p = toField(event.clientX, event.clientY);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.active = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toField(event.clientX, event.clientY);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.active = true;
    mouse.down = true;
  });
  window.addEventListener('pointerup', () => {
    mouse.down = false;
  });

  function axis(neg, pos) {
    return (keys.has(pos) ? 1 : 0) - (keys.has(neg) ? 1 : 0);
  }

  return {
    setTransform,
    mouse,
    /** -1/0/1 steering from arrows or WASD, plus the mouse target when the pointer moved. */
    steering() {
      return {
        x: axis('arrowleft', 'arrowright') || axis('a', 'd'),
        y: axis('arrowup', 'arrowdown') || axis('w', 's'),
        mouse: mouse.active ? { x: mouse.x, y: mouse.y } : null,
        mouseDown: mouse.down,
      };
    },
    /** True on the frame a key was pressed; main.js clears it each frame. */
    pressed: new Set(),
    consume(key) {
      const k = key.toLowerCase();
      if (this.pressed.has(k)) {
        this.pressed.delete(k);
        return true;
      }
      return false;
    },
  };
}

/** Wire one-shot key presses into input.pressed (called once, from main.js). */
export function trackPresses(input) {
  window.addEventListener('keydown', (event) => {
    if (!event.repeat) input.pressed.add(event.key.toLowerCase());
  });
}
