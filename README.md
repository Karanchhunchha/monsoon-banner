# Monsoon Banner — Tactics of the Flooded Ford

[![make.fun](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Karanchhunchha/monsoon-banner/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Karanchhunchha/monsoon-banner/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)

A complete, original turn-based tactics game that plays offline in a desktop
browser. Built for the make.fun bounty
[Make the best turn-based tactics game](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600).

**By Karan Chhunchha** — built with an AI coding agent (Muse), disclosed per bounty rules.

## The game

Raiders are crossing the flooded ford. You command five defenders — Asha the
spearman, Dev the archer, Rana the cavalry, Mira the storm mage and Tara the
healer — against five raiders with an expected-value AI that scores every
reachable tile and target before it strikes.

**Win** by routing all raiders, or by moving any unit onto the 🏴 Banner Fort.
**Lose** if your whole squad falls.

## Systems

- **Terrain matters** — forest and hills cost 2 movement and grant defense +
  avoid; the river blocks movement except at bridges; the fort is a strongpoint.
- **Classes** — archers strike only at range 2, mages hit hard at range 1–2,
  cavalry moves 6, the healer restores 9 HP to an adjacent ally.
- **Forecasts** — hover a target to see damage, hit chance, lethality and the
  counterattack before you commit. Hover a move tile to preview the exact path.
- **Danger zone** — toggle ☠ to shade every tile the raiders can strike next
  turn, computed from real movement + weapon range.
- **Raider AI** — scores every reachable tile/target by expected damage,
  focus-fires the healer and mage, finishes the wounded, avoids suicidal
  counters and threatened tiles, guards the fort, and retreats wounded
  raiders onto safe terrain.
- **Difficulty** — Story / Normal / Hard scales raider attack and HP.
- **Undo** — take back a move before you commit to End Turn (key U).
- **Victory grade** — S/A/B/C/D from speed, survivors and remaining HP.
- **Deterministic combat** — seeded rolls, counters, HP bars, battle log,
  score cards, victory/defeat overlay, optional WebAudio sound, CSS rain.
- **Keyboard** — arrow keys move the cursor, Enter selects, E ends the turn.
- **Hardened** — CSP, escaped log rendering, phase/side-validated actions
  (no friendly fire), and a loopback-only static server that serves only
  `game/` and `screenshots/` with security headers.

## Run it

Open `game/index.html` in Chrome — no build, no network. Or:

```sh
node serve.ts        # http://localhost:8077/
node tests/test_logic.js   # 21 logic tests
node main.ts         # writes out/dossier.json with screenshots
```

## Layout

- `game/index.html` — UI, rendering, input, sound, screenshot scenarios
- `game/logic.js` — pure tactics engine (movement, combat, AI), DOM-free
- `tests/test_logic.js` — 21 tests including a full simulated battle
- `screenshots/` — 4 real renders (`?shot=1..4` stages each scene)
- `main.ts` — dossier generator · `serve.ts` — local static server

MIT licensed.
