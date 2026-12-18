// Keyboard and mouse input. Clicking a card selects it; clicking it again
// (or Enter / Space) plays it. Keys 1-7 select a card, F spends Focus on
// the selected card, R restarts, Enter/Space confirms from title and end
// screens. The game reads actions once a frame with takeActions().
export const ACTION_CONFIRM = 1;
export const ACTION_FOCUS = 2;
export const ACTION_RESTART = 4;

export function createInput(canvas) {
  let actions = 0;
  let selected = -1;
  let clickedIndex = -1;

  function keyIndex(code) {
    if (code.startsWith('Digit')) {
      const n = Number(code.slice(5));
      if (n >= 1 && n <= 9) return n - 1;
    }
    return -1;
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const index = keyIndex(event.code);
    if (index >= 0) {
      selected = index;
      return;
    }
    if (event.code === 'Enter' || event.code === 'Space') {
      actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (event.code === 'KeyF') actions |= ACTION_FOCUS;
    else if (event.code === 'KeyR') actions |= ACTION_RESTART;
    else if (event.code === 'ArrowLeft') selected = Math.max(0, selected - 1);
    else if (event.code === 'ArrowRight') selected += 1;
  });

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 1280;
    const y = ((event.clientY - rect.top) / rect.height) * 720;
    clickedIndex = -1;
    // The renderer owns the hand layout; ask it where the click landed.
    if (typeof window.__handHitTest === 'function') {
      const hit = window.__handHitTest(x, y);
      if (hit >= 0) {
        if (selected === hit) {
          clickedIndex = hit;
          actions |= ACTION_CONFIRM;
        } else {
          selected = hit;
        }
      } else if (typeof window.__buttonHitTest === 'function') {
        const button = window.__buttonHitTest(x, y);
        if (button === 'focus') actions |= ACTION_FOCUS;
        else if (button === 'restart') actions |= ACTION_RESTART;
        else if (button === 'start') actions |= ACTION_CONFIRM;
      }
    }
  });

  return {
    get selected() { return selected; },
    set selected(value) { selected = value; },
    /** The card index a double-click confirmed, or -1; consumed on read. */
    takeClick() {
      const taken = clickedIndex;
      clickedIndex = -1;
      return taken;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
