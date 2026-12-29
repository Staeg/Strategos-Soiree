# Strategos Soirée

A shotcaller's MOBA: five heroes walk their lanes and camps on a hex map by
themselves, and you only steer them between map phases. Every 50 map ticks,
or at once when rivals meet in the jungle, the match stops for a **fight
phase** in three stages, each committed blind and then revealed: **motion**
(heroes move, all at once), **play** (cards resolve by initiative, and each
initiative's engagements play out in fight ticks before the next resolves)
and **strategy** (stances, the jungler's first camp, and map-phase cards).
The match opens on a strategy stage.

This is the rough structure with the first ten heroes (two per role: before
each match you pick one of each pair and the rival fields the other), against an AI of two difficulties, with
placeholder pixel art drawn entirely from code. The roster is in
[docs/heroes-draft.md](docs/heroes-draft.md). The
rules as implemented, and which gaps were filled by guesswork, are in
[docs/match-rules.md](docs/match-rules.md).

```sh
npm install
npm run dev          # play at http://localhost:5173
npm run dev -w @soiree/game  # the redesign, at http://localhost:5180
npm test             # determinism and rules tests
npm run arena -- 50  # AI-vs-AI win-rate table over 50 seeds per pairing
npm run jungle -- 200 # jungle camp tuning bench: XP, walks home, respawns
npm run build        # static site in packages/client/dist
```

## Saves and bug reports

The game auto-saves as a match begins and as every stage of a fight phase opens; the
title screen then offers **Continue**. A save is the match's setup plus the
journal of the player's commands, which replays the match exactly (AI
included), with a snapshot of the full state as a fallback for saves from an
older build.

If the game breaks, an overlay offers the same record as a **bug report** to
copy or download: the error, its stack and the whole match, replayable.
**F8** downloads one at any time, for bugs that do not crash the game.

## Architecture

```
packages/
  sim/      the game. Pure TypeScript, no engine, no DOM, no clock.
  app-core/ session, saves, rules text and crash reports, shared by both clients.
  client/   Phaser 3 + Vite. Renders the sim; never decides anything. The live game.
  game/     the redesign that will replace it. See docs/redesign/PLAN.md.
```

**The simulation is one function**: `step(state, commands) -> state`. A step
is a map tick, an initiative's worth of reveals, or the next fight tick in
which someone acts, depending on the phase. It uses integer maths only and
draws randomness from seeded sfc32 streams stored inside the state. Same seed
and same commands give the same match on every machine, which is what makes
the rest possible:

- **Multiplayer-ready.** A 1v1 server can run the same package
  authoritatively. Clients and AIs only ever see `viewFor(state, side)`: the
  fogged board, without the rival's hand or uncommitted plays. The client
  talks to the match through a `Session` interface; an online session slots
  in beside `LocalSession`.
- **AI is just another input.** Agents get the same fogged view a player
  does and return commands; they own their own RNG, so thinking never
  perturbs the match.
- **Measurable difficulty.** `npm run arena` plays matches headlessly, which
  is how difficulties get tuned against win rates.
- **Content is data.** Heroes, abilities and cards are small effect ops
  (`engage`, `join`, `empower`, `cull`, `muster`...) interpreted by the sim, so
  the real roster is mostly data entry plus the occasional new op.

**Art** is generated at boot by `client/src/art/forge.ts` from glyph grids
and small procedures (heroes, nexus crystals, cards, effects, the 3×5 font).
Each texture has a stable key, so real sprite sheets can replace them one at
a time. The placeholder art follows one principle, written down with the
hero palettes under "Placeholder art" in
[docs/heroes-draft.md](docs/heroes-draft.md): make every character as
visually distinct as possible.

**The match screen** puts your heroes down the left and the rival's down the
right as their figures, each under a health bar and beside three clocks for
its map ability, fight ability and ultimate (hover a bar to slide it out with
the name and the rest; rivals out of sight are greyed and show only what was
last seen), the board in the middle, the hand along the bottom in every
phase, and mana and the initiative timeline bottom right. Each card shows the
stages it plays in (M, P, S) in its corner. During strategy the controls
under your cast set the selected hero's stance (**s**) and your jungler's
first camp (**c**, then click a camp). HP, DMG, RES and SPD
are drawn as a heart, sword, shield and boot everywhere.

Under your cast sits the **inspect panel**: it shows whatever the pointer is
on (a card at full size, a hero's three abilities, a tower's or camp's
stats), else what you clicked to pin there, else the selected hero. A card
there calls its hero out on the board and brackets what it could land on;
cards nobody could play as things stand (their hero down, nothing in reach)
lie veiled in the hand. Hold **Ctrl** over a card for its full rules.

When a fight breaks out the camera dives into its hex while the figures stop
growing at three times their size, and a solo match pauses until you press
**space** (**z** turns the dive off). Hotkeys hide behind the **?** in the
bottom-left corner, next to a debug **log** of every event.

## Deploying

Pushes to `main` publish the client to GitHub Pages via
`.github/workflows/pages.yml` (set Pages to "GitHub Actions" in the repo
settings once). The Vite build uses a relative base, so the same `dist/` can
later be wrapped as a desktop app (Electron or Tauri).
