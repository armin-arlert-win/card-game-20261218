// The deck: 40 cards, four original suits times values 1-10. A card is a
// plain { suit, value } pair; suits carry their own colour and glyph, so a
// card is readable by value, colour and shape at once.
import { MAX_VALUE, MIN_VALUE, SUITS } from './config.js';

/** Build a fresh ordered deck: every suit, every value, low to high. */
export function buildDeck() {
  const deck = [];
  for (const suit of SUITS) {
    for (let value = MIN_VALUE; value <= MAX_VALUE; value += 1) {
      deck.push({ suit: suit.id, value });
    }
  }
  return deck;
}

/** Shuffle in place with the seeded random source. */
export function shuffleDeck(deck, random) {
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = random.int(i + 1);
    const held = deck[i];
    deck[i] = deck[j];
    deck[j] = held;
  }
  return deck;
}

/** Draw the top card, or null when the deck is empty. */
export function drawCard(deck) {
  return deck.length > 0 ? deck.pop() : null;
}

/** Look a suit up by id; falls back to Star so a bad id never crashes. */
export function suitOf(id) {
  return SUITS.find((suit) => suit.id === id) ?? SUITS[3];
}

/** True when suit A beats suit B in the Ember > Thorn > Tide > Ember cycle.
 *  Star is wild: it beats nothing and nothing beats it. */
export function suitBeats(a, b) {
  return suitOf(a).beats === b;
}

/** A card's fighting strength against one opposing card: its value plus the
 *  suit bonus when its suit beats the other's. */
export function effectiveValue(card, other) {
  if (!card || !other) return card ? card.value : 0;
  return card.value + (suitBeats(card.suit, other.suit) ? 3 : 0);
}
