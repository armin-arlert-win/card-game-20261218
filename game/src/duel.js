// The duel itself: state, the trick rules, and the round resolution. One
// duel is a plain object so the renderer, the screenshots and the AI can all
// read the same truth: life totals, hands, the cards on the table, the trick
// streaks and the message line the table shows.
import {
  HAND_SIZE, START_FOCUS, START_LIFE, SURGE_BONUS, SURGE_STREAK,
} from './config.js';
import { buildDeck, drawCard, effectiveValue, shuffleDeck, suitBeats } from './deck.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_WON = 'won';
export const PHASE_LOST = 'lost';

/** A fresh duel: shuffled deck, seven cards each, full life, no tricks yet. */
export function createDuel(random) {
  const deck = shuffleDeck(buildDeck(), random);
  const duel = {
    deck,
    playerHand: [],
    aiHand: [],
    playerLife: START_LIFE,
    aiLife: START_LIFE,
    playerFocus: START_FOCUS,
    aiFocus: 0,
    playerTricks: 0,
    aiTricks: 0,
    playerStreak: 0,
    aiStreak: 0,
    round: 1,
    table: { player: null, ai: null },
    lastResult: null,
    message: 'Choose a card to play. Higher card wins the trick.',
    phase: PHASE_PLAY,
    surge: null,
  };
  for (let i = 0; i < HAND_SIZE; i += 1) {
    duel.playerHand.push(drawCard(deck));
    duel.aiHand.push(drawCard(deck));
  }
  return duel;
}

/** Deal one fresh card to a hand when the deck still has cards. */
export function refillHand(duel, hand) {
  const card = drawCard(duel.deck);
  if (card) hand.push(card);
}

/**
 * Resolve one trick once both sides have played. Higher effective value
 * wins; the winner deals damage equal to the gap (at least 1), doubled
 * by a burning Surge. A tie deals nothing and neither streak grows.
 * Returns a short line describing what happened, for the table.
 */
export function resolveTrick(duel) {
  const mine = duel.table.player;
  const theirs = duel.table.ai;
  const myValue = effectiveValue(mine, theirs);
  const theirValue = effectiveValue(theirs, mine);
  let line;
  if (myValue === theirValue) {
    duel.playerStreak = 0;
    duel.aiStreak = 0;
    line = `Tied ${myValue} — ${myValue}! No damage. Draw again.`;
    duel.lastResult = { winner: 'tie', damage: 0 };
  } else if (myValue > theirValue) {
    const gap = myValue - theirValue;
    const surge = duel.playerStreak + 1 >= SURGE_STREAK;
    const damage = Math.max(1, gap) + (surge ? SURGE_BONUS : 0);
    duel.aiLife = Math.max(0, duel.aiLife - damage);
    duel.playerStreak += 1;
    duel.aiStreak = 0;
    duel.playerTricks += 1;
    duel.surge = surge ? 'player' : null;
    line = surge
      ? `SURGE! You win the trick ${myValue} — ${theirValue} and deal ${damage} damage!`
      : `You win the trick ${myValue} — ${theirValue}: ${damage} damage to Mira.`;
    duel.lastResult = { winner: 'player', damage };
  } else {
    const gap = theirValue - myValue;
    const surge = duel.aiStreak + 1 >= SURGE_STREAK;
    const damage = Math.max(1, gap) + (surge ? SURGE_BONUS : 0);
    duel.playerLife = Math.max(0, duel.playerLife - damage);
    duel.aiStreak += 1;
    duel.playerStreak = 0;
    duel.aiTricks += 1;
    duel.surge = surge ? 'ai' : null;
    line = surge
      ? `SURGE! Mira wins the trick ${theirValue} — ${myValue} and deals ${damage} damage!`
      : `Mira wins the trick ${theirValue} — ${myValue}: ${damage} damage to you.`;
    duel.lastResult = { winner: 'ai', damage };
  }
  duel.message = line;
  return line;
}

/** Clear the table after a trick and draw back up to a full hand. */
export function nextRound(duel) {
  duel.table = { player: null, ai: null };
  refillHand(duel, duel.playerHand);
  refillHand(duel, duel.aiHand);
  duel.round += 1;
  duel.surge = null;
  if (duel.aiLife <= 0) duel.phase = PHASE_WON;
  else if (duel.playerLife <= 0) duel.phase = PHASE_LOST;
  else if (duel.deck.length === 0 && duel.playerHand.length === 0 && duel.aiHand.length === 0) {
    duel.phase = duel.playerLife >= duel.aiLife ? PHASE_WON : PHASE_LOST;
  }
}

/** Spend one Focus token to swap the selected card for a fresh one. */
export function useFocus(duel, index) {
  if (duel.playerFocus <= 0) return 'No Focus left.';
  if (index < 0 || index >= duel.playerHand.length) return 'Pick a card first.';
  const card = duel.playerHand[index];
  if (!card) return 'Pick a card first.';
  const fresh = drawCard(duel.deck);
  if (!fresh) return 'The deck is empty.';
  duel.deck.push(card);
  shuffleDeck(duel.deck, { int: (n) => Math.floor(Math.random() * n) });
  duel.playerHand[index] = fresh;
  duel.playerFocus -= 1;
  duel.message = `Focus spent: swapped for a fresh card. ${duel.playerFocus} Focus left.`;
  return duel.message;
}

/** One-line summary of the suit cycle, shown on the title screen. */
export function cycleHint() {
  return 'Ember burns Thorn · Thorn chokes Tide · Tide douses Ember · Star is wild';
}
