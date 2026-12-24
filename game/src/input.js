// input.js — keyboard state. Held keys live in a Set; one-shot presses are
// queued so the game loop can react exactly once (mount, map, mute…).
export const keys = new Set();
const pressedQueue = [];

export function initInput(onFirstGesture) {
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'tab'].includes(k)) e.preventDefault();
    if (!keys.has(k)) pressedQueue.push(k);
    keys.add(k);
    onFirstGesture();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  window.addEventListener('pointerdown', onFirstGesture);
  window.addEventListener('blur', () => keys.clear());
}
export const held = (...names) => names.some((n) => keys.has(n));
export function consumePress(name) {
  const i = pressedQueue.indexOf(name);
  if (i < 0) return false;
  pressedQueue.splice(i, 1);
  return true;
}
export function moveVector() {
  let x = 0, y = 0;
  if (held('a', 'arrowleft')) x -= 1;
  if (held('d', 'arrowright')) x += 1;
  if (held('w', 'arrowup')) y -= 1;
  if (held('s', 'arrowdown')) y += 1;
  const len = Math.hypot(x, y);
  return len ? { x: x / len, y: y / len } : { x: 0, y: 0 };
}
