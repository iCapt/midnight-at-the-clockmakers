# Midnight at the Clockmaker's

[![Make.fun](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)
[![Rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/icapt/midnight-at-the-clockmakers/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)
[![Reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/icapt/midnight-at-the-clockmakers/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)

A painted point-and-click mystery for the make.fun bounty
**"Make the best point and click game"**
(`best-point-and-click-game-20261206-2000`, $100 pot, 50 paid, free entry).

You are Wren, the clockmaker's apprentice. Master Aldous has vanished,
and the tower clock strikes midnight in 120 minutes. Five rooms, each
with its own rule — a timed Study, a deduction Parlour, a count-win
Cellar, and an evidence-only Tower accusation. Every clue you find grows
the Case Book (12 clues, 3 suspects, 12 feats); the tower clock is
always running.

## Play

Serve `game/` locally (`node serve.ts`, then http://localhost:8080) or
open `game/index.html` in a desktop browser. No network requests, mouse
only. Click hotspots to explore, the inventory strip to use items, MAP
for the five-room map, CASE BOOK for the clues, suspects and feats.

## Shots

Four staged screenshots from the real running sim (seed 1, run
`seed1-runA`), via `?shot=cover|choice|map|ledger&seed=1`:

1. **Cover** — the Workshop, 11:47 PM, 13 minutes to midnight, lantern
   and brass key in hand, no clues yet. Which door first?
2. **Choice** — the Parlour: press Marlowe (10 min) or let the alibi
   stand. The torn letter says otherwise.
3. **Map** — five rooms, five rules; the Case Book at 8/12 clues.
4. **Ledger** — midnight, the accusation: 12 clues, 3 suspects resolved,
   CASE CLOSED.

## Verify

- `main.ts` (Node 22) writes `game/` + `screenshots/` + `dossier.json`
  to `/output` (`MAKEFUN_OUTPUT_DIR=out node main.ts` locally).
- Kit check: `node <kit>/cli/makefun.mjs check --repo <dir>
  --transcripts <dir>`.
- CCLS gate: `hidden_files/ccls/ccls_gate.py check <dir> --slug
  best-point-and-click-game-20261206-2000 --owner icapt --repo
  midnight-at-the-clockmakers`.

Repo: `iCapt/midnight-at-the-clockmakers` (created at submit time).
License: see LICENSE.
