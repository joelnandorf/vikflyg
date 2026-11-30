// Touch / pointer joystick. stickToInput is pure and tested; attachStick wires it to the DOM.

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

/**
 * Map a drag from the stick centre (dx, dy in px, y down) to flight input.
 * Right = roll right, up = pitch up (same as the W key). Output is -1..1 with a dead zone
 * that is rescaled so the response starts from 0 at its edge.
 */
export function stickToInput(dx, dy, radius, deadzone = 0.12) {
  const axis = v => {
    const n = clamp(v / radius, -1, 1);
    const a = Math.abs(n);
    return a < deadzone ? 0 : Math.sign(n) * ((a - deadzone) / (1 - deadzone));
  };
  return { roll: axis(dx), pitch: axis(-dy) };
}

/** Make `base` a joystick with `knob` inside it. Calls onChange({roll, pitch}) on every move. */
export function attachStick(base, knob, onChange) {
  let id = null, cx = 0, cy = 0, radius = 1;
  const move = e => {
    const dx = e.clientX - cx, dy = e.clientY - cy;
    const len = Math.hypot(dx, dy) || 1;
    const k = Math.min(1, radius / len);
    knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
    onChange(stickToInput(dx, dy, radius));
  };
  base.addEventListener('pointerdown', e => {
    if (id !== null) return;
    id = e.pointerId;
    const r = base.getBoundingClientRect();
    cx = r.left + r.width / 2; cy = r.top + r.height / 2; radius = r.width / 2;
    base.setPointerCapture(id);
    move(e);
    e.preventDefault();
  });
  base.addEventListener('pointermove', e => { if (e.pointerId === id) move(e); });
  const end = e => {
    if (e.pointerId !== id) return;
    id = null;
    knob.style.transform = '';
    onChange({ roll: 0, pitch: 0 });
  };
  base.addEventListener('pointerup', end);
  base.addEventListener('pointercancel', end);
}
