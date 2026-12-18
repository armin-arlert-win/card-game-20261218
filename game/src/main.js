// Boot and the one loop: input is read every frame, the duel advances one
// trick at a time as cards are played, and the renderer paints what is
// there. The game moves between four screens: title, table, won and lost.
//
// ?seed=N fixes the deal. ?shot=title|table|win|loss (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY } from './config.js';
import { createRandom } from './random.js';
import {
  createDuel, nextRound, resolveTrick, useFocus,
  PHASE_LOST, PHASE_PLAY, PHASE_WON,
} from './duel.js';
import { chooseCard, moodLine, pickMood } from './opponent.js';
import { ACTION_CONFIRM, ACTION_FOCUS, ACTION_RESTART, createInput } from './input.js';
import { createRenderer, SCREEN_LOST, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WON } from './render.js';
import { stageShot } from './shots.js';
import { clickSound, damageSound, loseSound, playCardSound, winSound } from './audio.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);
let duel = createDuel(random);
const renderer = createRenderer(canvas);
let mood = pickMood(random);
let moodText = moodLine(mood, duel);

function readBest() {
  try {
    return window.localStorage.getItem(BEST_KEY) ?? '';
  } catch {
    return '';
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, value);
  } catch {
    // Storage can be off (private windows): the best result then lasts
    // this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, duel, random);
  let painted = 0;
  function paint() {
    renderer.draw(duel, scene.screen, { selected: -1, mood: scene.mood, best: readBest() });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let waiting = false; // a trick is on the table, resolving before the next round
  let waitUntil = 0;

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    duel = createDuel(createRandom(Math.floor(Math.random() * 4294967296)));
    mood = pickMood(random);
    moodText = moodLine(mood, duel);
    input.selected = -1;
    screen = SCREEN_PLAY;
    waiting = false;
    announce('Playing. Choose a card.');
  }

  function endGame(won) {
    screen = won ? SCREEN_WON : SCREEN_LOST;
    const result = won ? 'Won' : 'Lost';
    if (best !== result) {
      best = result;
      saveBest(best);
    }
    if (won) winSound();
    else loseSound();
    announce(won ? 'You win the duel!' : 'Mira wins the duel.');
  }

  /** Play the selected card against Mira's answer, then resolve the trick. */
  function playCard(index) {
    if (screen !== SCREEN_PLAY || waiting) return;
    if (index < 0 || index >= duel.playerHand.length) return;
    const aiIndex = chooseCard(duel, mood, random);
    duel.table.player = duel.playerHand.splice(index, 1)[0];
    duel.table.ai = duel.aiHand.splice(aiIndex, 1)[0];
    playCardSound();
    resolveTrick(duel);
    if (duel.lastResult.winner !== 'tie') damageSound();
    announce(duel.message);
    waiting = true;
    waitUntil = performance.now() + 1400;
    input.selected = -1;
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_RESTART) {
      startGame();
      return;
    }
    if (screen === SCREEN_TITLE || screen === SCREEN_WON || screen === SCREEN_LOST) {
      if (actions & ACTION_CONFIRM) {
        clickSound();
        startGame();
      }
      return;
    }
    if (actions & ACTION_FOCUS) {
      const index = input.selected >= 0 ? input.selected : 0;
      useFocus(duel, index);
      clickSound();
      announce(duel.message);
      return;
    }
    if (actions & ACTION_CONFIRM) {
      const click = input.takeClick();
      const index = click >= 0 ? click : input.selected;
      playCard(index);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    handleActions();
    if (waiting && now >= waitUntil) {
      waiting = false;
      nextRound(duel);
      if (duel.phase === PHASE_WON) endGame(true);
      else if (duel.phase === PHASE_LOST) endGame(false);
      else {
        mood = pickMood(random);
        moodText = moodLine(mood, duel);
      }
    }
    const ui = {
      selected: screen === SCREEN_PLAY ? input.selected : -1,
      mood: screen === SCREEN_PLAY ? moodText : '',
      best,
    };
    renderer.draw(duel, screen, ui);
  }

  announce('Ember and Tide. Press Enter or click to play.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
