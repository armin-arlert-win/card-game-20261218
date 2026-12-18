// Every tuning number, colour and suit in one place. The table is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule
// below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** Starting life for each duelist. */
export const START_LIFE = 20;

/** Cards dealt to each hand at the start, and drawn after every trick. */
export const HAND_SIZE = 7;

/** How many Focus tokens the player starts with (redraw one card each). */
export const START_FOCUS = 2;

/** Bonus added to a card's value when its suit beats the other suit. */
export const SUIT_BONUS = 3;

/** Extra damage dealt while a 3-trick Surge is burning. */
export const SURGE_BONUS = 3;

/** Tricks in a row that light a Surge. */
export const SURGE_STREAK = 3;

/** The four original suits. Each is told apart by colour AND shape, never
 *  by text alone: a flame, a drop, a leaf and a four-point spark. */
export const SUITS = [
  { id: 'ember', name: 'Ember', glyph: 'flame', colour: '#ff5a3c', dark: '#b3271a', beats: 'thorn' },
  { id: 'tide', name: 'Tide', glyph: 'drop', colour: '#2fa8ff', dark: '#0d5aa8', beats: 'ember' },
  { id: 'thorn', name: 'Thorn', glyph: 'leaf', colour: '#3ecf6a', dark: '#177a37', beats: 'tide' },
  { id: 'star', name: 'Star', glyph: 'spark', colour: '#ffc93c', dark: '#a67c00', beats: null },
];

/** Values printed on the cards, 1 to 10 in each suit. */
export const MIN_VALUE = 1;
export const MAX_VALUE = 10;

export const PALETTE = {
  felt: '#14532d',
  feltDark: '#0d3a1f',
  feltLight: '#1d6b3c',
  rail: '#5b3a1e',
  railDark: '#3d2712',
  panel: '#101820',
  panelEdge: '#2c3e50',
  text: '#f4f1e6',
  muted: '#b8c4b0',
  gold: '#ffc93c',
  red: '#ff5a3c',
  blue: '#2fa8ff',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best result is kept between visits (this browser only). */
export const BEST_KEY = 'ember-tide-duel.best';
