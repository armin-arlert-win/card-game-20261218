# Ember & Tide — A Duel of the Four Suits

[![Best Card Game](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![Rank](https://make.fun/badge/best-card-game-20261218-0000/armin-arlert-win/card-game-20261218/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![Reward](https://make.fun/badge/best-card-game-20261218-0000/armin-arlert-win/card-game-20261218/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

An original player-vs-AI card duel on a green felt table. You and Mira the
rival each hold 20 life and a hand of 7 cards from a 40-card deck of four
original suits — **Ember** (flame, red), **Tide** (drop, blue), **Thorn**
(leaf, green) and **Star** (spark, gold) — told apart by colour *and* shape,
never by text alone.

## How to play

Each round both sides play one card face up. The higher **effective value**
wins the trick and deals damage equal to the gap (at least 1):

- **Suit cycle:** Ember burns Thorn, Thorn chokes Tide, Tide douses Ember.
  A card whose suit beats the other's gets **+3**.
- **Star is wild:** it beats nothing and nothing beats it — pure value.
- **Surge:** win 3 tricks in a row and your next win deals **+3 damage**.
- **Focus:** you hold 2 Focus tokens — press **F** to swap the selected
  card for a fresh one from the deck.
- **Mira telegraphs:** each round she shows a mood line hinting which suit
  she favours — answer it with the suit that beats it, or save your big
  cards for when her life runs low.

First side to 0 life loses. If the deck runs out, the higher life wins.

## Controls

- **Mouse:** click a card to select it, click again to play it.
- **Keyboard:** `1–7` select a card, `Enter`/`Space` plays it, `F` spends
  Focus, `R` restarts.
- **Screenshots:** `?shot=title`, `?shot=table`, `?shot=win`, `?shot=loss`
  (with `&seed=N`) stage each screen deterministically.

Sounds are tiny WebAudio synth beeps — no audio files, no network, no
external assets. Vanilla JavaScript, no libraries.

## Play it

Serve `game/` with any static server (for example `node serve.ts`, then
open http://localhost:8080) and click or press Enter to start.
