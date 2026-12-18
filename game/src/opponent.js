// Mira, the AI opponent. She plays readable, counterable cards: each round
// she leans toward one suit and telegraphs it in a mood line, so the player
// can answer with the suit that beats it. Her choices are simple rules, not
// hidden luck: save big cards when ahead, strike hard when behind.
import { effectiveValue, suitBeats, suitOf } from './deck.js';

/** Moods Mira can show. Each names the suit she is leaning toward. */
export const MOODS = [
  { suit: 'ember', line: 'Mira stokes the coals — she favours Ember.' },
  { suit: 'tide', line: 'Mira watches the water — she favours Tide.' },
  { suit: 'thorn', line: 'Mira fingers a thorn — she favours Thorn.' },
  { suit: 'star', line: 'Mira gazes at the stars — she plays it cool.' },
];

/** Pick Mira's mood for the round from the seeded random source. */
export function pickMood(random) {
  return MOODS[random.int(MOODS.length)];
}

/**
 * Choose Mira's card. She prefers the mood suit when she has one, plays
 * her strongest card when her life is low, and otherwise plays a middling
 * card so her big cards stay hidden for later — a habit the player can
 * punish by forcing her to answer a strong card.
 */
export function chooseCard(duel, mood, random) {
  const hand = duel.aiHand;
  if (hand.length === 0) return -1;
  const desperate = duel.aiLife <= 7;
  const ahead = duel.aiLife > duel.playerLife + 6;
  let best = 0;
  let bestScore = -Infinity;
  for (let i = 0; i < hand.length; i += 1) {
    const card = hand[i];
    let score = card.value + random.next() * 1.5;
    if (mood && card.suit === mood.suit) score += 2.5;
    if (desperate) score += card.value * 0.8;
    if (ahead && card.value >= 8) score -= 4;
    if (suitBeats(card.suit, 'ember') && duel.playerStreak >= 2) score += 1;
    if (score > bestScore) {
      bestScore = score;
      best = i;
    }
  }
  return best;
}

/** A readable hint of what Mira is about to do, for the table's mood line. */
export function moodLine(mood, duel) {
  if (duel.aiLife <= 7) return 'Mira is cornered — expect her strongest card!';
  if (duel.aiStreak >= 2) return `${mood.line} Her streak is burning.`;
  return mood.line;
}
