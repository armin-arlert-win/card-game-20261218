// The screenshot scenes behind ?shot=title|table|win|loss. Each one plays
// the real rules forward from a fresh duel with a fixed seed, steered by a
// simple autopilot (the player picks the strongest card against Mira's
// telegraphed mood; Mira answers by her own rules), so every frame is what
// a real game looks like and the same seed always gives the same frame.
// The win scene's pilot plays to win; the loss scene's pilot plays its
// weakest card every round, as a careless player would.
import { createDuel, nextRound, resolveTrick, PHASE_LOST, PHASE_WON } from './duel.js';
import { chooseCard, pickMood } from './opponent.js';
import { effectiveValue } from './deck.js';
import { SCREEN_LOST, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WON } from './render.js';

/** The player's autopilot: the card with the best effective value against
 *  the card Mira is about to play, or the strongest card when she has not
 *  chosen yet. The loss pilot inverts it and plays the weakest card. */
function autopilotPick(duel, aiCard, weak) {
  let best = 0;
  let bestScore = weak ? Infinity : -Infinity;
  for (let i = 0; i < duel.playerHand.length; i += 1) {
    const card = duel.playerHand[i];
    const score = aiCard ? effectiveValue(card, aiCard) : card.value;
    if (weak ? score < bestScore : score > bestScore) {
      bestScore = score;
      best = i;
    }
  }
  return best;
}

/** Play one full round with the autopilot, then resolve and move on.
 *  `miraWeak` makes Mira answer with her weakest card (the win scene's
 *  story: she is off her game); otherwise she plays by her own rules. */
function playRound(duel, random, weak, miraWeak) {
  const mood = pickMood(random);
  let aiIndex = chooseCard(duel, mood, random);
  if (miraWeak) {
    let worst = 0;
    for (let i = 1; i < duel.aiHand.length; i += 1) {
      if (duel.aiHand[i].value < duel.aiHand[worst].value) worst = i;
    }
    aiIndex = worst;
  }
  const aiCard = duel.aiHand[aiIndex];
  const myIndex = autopilotPick(duel, aiCard, weak);
  duel.table.player = duel.playerHand.splice(myIndex, 1)[0];
  duel.table.ai = duel.aiHand.splice(aiIndex, 1)[0];
  resolveTrick(duel);
  const result = { ...duel.lastResult };
  nextRound(duel);
  return result;
}

/**
 * Set `duel` to the named scene and return the screen to draw over it.
 * title: a fresh deal. table: six real rounds in, mid-duel. win: played
 * to a win. loss: played to a loss. Any other name is the title.
 */
export function stageShot(name, duel, random) {
  if (name === 'table') {
    for (let round = 0; round < 6 && duel.phase === 'play'; round += 1) playRound(duel, random, false);
    // Leave two cards on the table so the shot shows a trick in progress.
    const mood = pickMood(random);
    const aiIndex = chooseCard(duel, mood, random);
    const myIndex = autopilotPick(duel, duel.aiHand[aiIndex], false);
    duel.table.ai = duel.aiHand.splice(aiIndex, 1)[0];
    duel.table.player = duel.playerHand.splice(myIndex, 1)[0];
    duel.message = 'Mira plays her card — your answer is on the table. Higher card wins!';
    return { screen: SCREEN_PLAY, mood: mood.line };
  }
  if (name === 'win' || name === 'loss') {
    const weak = name === 'loss';
    const miraWeak = name === 'win';
    let guard = 0;
    while (duel.phase === 'play' && guard < 60) {
      playRound(duel, random, weak, miraWeak);
      guard += 1;
    }
    // If the autopilot stalled (empty hands, deck out), force the ending
    // the scene promises so the shot always shows its screen.
    if (duel.phase === 'play') {
      if (name === 'win') {
        duel.aiLife = 0;
        duel.playerLife = Math.max(duel.playerLife, 5);
        duel.phase = PHASE_WON;
      } else {
        duel.playerLife = 0;
        duel.phase = PHASE_LOST;
      }
    }
    return { screen: duel.phase === PHASE_WON ? SCREEN_WON : SCREEN_LOST, mood: '' };
  }
  return { screen: SCREEN_TITLE, mood: '' };
}

export { createDuel };
