# The eldritch rebuild: milestone plan

Status: 2026-12-29. The look is approved and the whole game is implemented in
`packages/game`: M0 to M5 are built, apart from what each one lists as open.
M6, the switchover, has not started. The old client is still the live game.

**Goal.** Replace the pixel-art client with a flat, hand-inked, three-colour
nightmare of a garden party, in which the map itself turns into the
battlefield. It must start fast in a browser tab.

## 1. Decisions

| Question | Decision | Why |
|---|---|---|
| What gets rebuilt | The whole client. `packages/sim` stays. | The sim has no engine, DOM or clock in it, is deterministic and tested, and holds all the balance work. |
| Platform | Browser first | Already on GitHub Pages, no install. |
| Renderer | **Our own, about 14 KB of WebGL 2 source** (`press.ts`) | The look is flat cards, three ink plates and one printing pass. No engine offers that, and each would cost 200 KB or more. |
| Art | **Drawn by code when the game starts** (`land.ts`, `cast.ts`) | Nothing to download, sharp at any size, and every line shares one hand. |
| Interface | HTML and CSS, with drawings printed by the same code | Real text and accessibility. No framework so far; revisit at M4 if the page code gets unwieldy. |
| Build, tests | Vite, Vitest, Playwright | Already here; Playwright drives the load tests. |

### What real matches demand

From 12 AI-against-AI matches played headlessly:

| | Median | 90th percentile | Most |
|---|---|---|---|
| Actions in a fight | 13 | 26 | 49 |
| Fights at the same time | 1 | 2 | 3 |
| Heroes in a fight | 3 | 5 | 6 |

The first fight came as early as map tick 43 (about 11 seconds at 4x speed),
and there were at most 141 minions at once. So: at most six detailed
characters and one battlefield on screen.

## 2. The look

**Premise, unchanged:** a ball held at the edge of the world, half courtly and
half uncanny. The ten heroes keep their silhouettes.

1. **Three inks on paper:** black, coral and absinthe, a little out of register
   and screened into dots. No fourth colour, no gradients, no lighting.
2. **Lines boil** at 8 frames a second and puppets move at 12; the camera is smooth.
3. **Things are wrong by being put together wrongly**, not by being gory: a clock
   wading on bird legs, a teapot somebody lives in, a dress with a staircase in it.
4. **Ration the body parts.** Eyes are the one recurring human motif. No mouths
   or teeth; a hand now and then. Draw first on insects, keys, clocks, moons,
   letters, doors, games, crockery, umbrellas, fungi and instruments.
5. **Everything stands on a hex.** The board is the sim's own 61 cells. Roads run
   through cell centres from edge to edge, and each building, creature and hero
   belongs to one cell and is sized for it.
6. **What a side cannot see is shut:** eyelids, envelopes, trapdoors, moths and
   shells, which open a little as the pointer passes.

7. **Health is always the same bar**: filled from the left, a notch every 250,
   shields striped, recent loss in white. Green is yours and coral theirs,
   backed up by side, plinth shape and position.
8. **A blow names its target.** An arrow over it, a mark under it, everybody
   else darkened, and a line of text. No two heroes attack alike.

### From map to battle

There is one place, not two. When a fight starts, the contested cell swells
until it holds the fighters, the rest of the estate curls up behind it like a
page with its houses and trees attached, everything shut opens to watch, and
the camera sinks to a seat in front. The heroes stay on screen throughout.
No cut, no cover, no loading screen; going back runs the same thing in reverse.

## 3. Architecture

```
packages/
  sim/       unchanged
  app-core/  session, save, rules text; no engine
  game/      the new client
    pen.ts, motifs.ts    the drawing hand, and shapes it repeats
    land.ts, cast.ts     every drawing: ground, roads, scenery; characters
    studio.ts            draws them when needed and keeps them
    press.ts             renderer: cards, the bend, the printing pass
    puppets.ts           how characters are jointed and move
    world.ts             the board, which is also the battlefield
    moves.ts             every hero's attack, ability and ultimate, aimed
    fight.ts             turns a settled fight into blows, one at a time
    game.ts              the clock, camera, zoom, and what the player is doing
    hud.ts, lobby.ts     the interface; title and lineup
    chronicle.ts         the match in words, for the log
  client/    today's game, deleted at the end
```

1. The new client reads only `viewFor`'s fogged view. Anything hidden must also
   be invisible in effects, sound and labels.
2. **`fight.ts` owns fight timing.** One blow at a time, never overlapping, and
   up to 2.3 times faster in long fights. A 32-blow fight still takes about 18
   seconds at 1x, over the 12 first planned: any faster and it was unclear who
   hit whom. Speeds and skipping cover the rest. The sim is unaffected.
3. Fights play one after another, the largest first. **Tab** skips to the end.
4. Heroes share a set of joints and moves, plus a few signature moves each.
5. Budget: 400 cards drawn a frame.

## 4. Loading design

There is almost nothing to download, so the time goes to drawing.

- **Budget: 250 KB for everything**, checked by the build. The old plan allowed
  8.5 MB. Now: 184 KB by the build's count.
- The title needs only HTML. Drawing goes on behind it in short slices, while
  the graphics driver builds the two shaders.
- Fight drawings follow once the board can be played, and never during the zoom.
- Workers draw, so the page never waits. All ten heroes are in every match.
- A **service worker** keeps files for good, since GitHub Pages has browsers
  recheck them after 10 minutes.

## 5. Manual load tests

I run these at the end of **every** milestone, in real Chrome on the real
graphics chips, on the built site. Playwright opens it with a new profile and
sets the network speed. It runs without a window, so it does not disturb the
desktop (`--show` opens one); I look through the filmstrip it leaves. A number without a look is not a
pass. Results go in `docs/redesign/load-log.md`, failures included.

**Networks:** *Home* 20 Mbps, 40 ms. *Slow* 4 Mbps, 100 ms.
**Method:** five runs, one after another so they do not disturb each other;
record the median and the worst. A pass needs the median inside the target and
the worst within 1.5 times of it.

| # | Test | What I do and look for | Target |
|---|---|---|---|
| L1 | Cold title | Empty cache, Home. Time until the title shows and its button answers. | 1.0 s |
| L2 | Cold board | From pressing Play as soon as it answers, through the lineup without pausing, until I can select a hero. | Playable 2.0 s, dressed 3.5 s |
| L3 | Slow line | L2 on Slow. Does the title hold up while the rest arrives? | Playable 4.5 s, dressed 9 s |
| L4 | Second visit | Close Chrome, reopen, Continue. | Playable 1.2 s, under 50 KB downloaded |
| L5 | First dive | Fresh match at 4x to the first fight. Watch the dive frame by frame. | No loading pause, no frame over 50 ms |
| L6 | Resume into a fight | Empty cache, saved match at its play stage, commit at once. | Fight starts at once |
| L7 | Bad connection | Go offline once the title shows, then play. | The match continues |
| L8 | Long session | Three matches in a row. | GPU memory settles; third start no slower than the first |

L1 and L2 run on both of this laptop's graphics chips (RTX 4060 and Radeon
780M). From milestone 2, L1, L2 and L4 are repeated on the real GitHub Pages
address with no throttling, because a local server hides hosting problems.

**A missed target blocks the milestone.** The fix is to cut or defer content,
not to raise the target; changing a target needs your agreement.

**Smoothness**, checked in the same sitting: 60 fps on the RTX at 1440p and
on the Radeon at 1080p, with 141 minions on the map and with a six-hero
fight.

## 6. Milestones

Each ends in something you can open and play. The current game stays live until
M6; the new one is published beside it under `/next/`.

### M0. Foundations *(done)*
Shared `app-core`, the `game` package, load tests, today's game as a baseline.

### M1. The look *(approved)*
Both looks were prototyped, and the eldritch one was chosen. The updated
prototype has the real board, two heroes, a zoom with no cut, one exchange of
blows, three cards and the main panels. The board is a tableau: only its layout
comes from the sim, and the fight is staged.

**Done when** you approve it in motion.

### M2. The real board *(built; not on `/next/`)*
- Everything on the map read from a match: heroes, waves, camps, towers whole,
  damaged and fallen, and real fog.
- Movement from hex to hex, and the zoom into **any** cell, including board
  corners, jungle cells and lanes with bends.
- Small versions of the other eight heroes.

**Done when** the board shows any saved match correctly, every cell type can be
told apart in a still, and L1 to L4 pass locally and on `/next/`.

### M3. Playable from start to finish *(built)*
- Selecting, aiming, reach and camp picking; every control in a plain but
  complete interface; fights staged simply from the sim's events.
- Title, difficulty, lineup, Continue, autosave, crash report and F8.

**Done when** I win and lose a full match, everything in the checklist below
works, and L1 to L4, L6 and L7 pass.

### M4. The interface, finished *(open: text scaling, 4K)*
- Hand, inspector, casts, initiative timeline, strategy controls, log, lineup.
- All 44 card faces.
- Keyboard use, reduced motion, text scaling, and state never shown by colour
  alone: with three inks this needs care. Checked from 1280x720 to 4K.

**Done when** you can play without the README and all text is readable at 1280x720.

### M5. Combat and the whole cast *(open: the 50-fight comparison)*
- Director, camera, fight choice, skip and speeds; up to six heroes on one hex.
- The other eight heroes in four pairs, each with its fight ability and ultimate.

**Done when** 50 recorded fights show the same hits, deaths and order as the
sim's events, none passes 12 seconds, each hero is recognisable by silhouette
at board size, and L1 to L6 pass with the full cast.

### M6. Hardening and switchover
- All of L1 to L8, on both graphics chips and the hosted site, in Chrome, Edge
  and Firefox. **You** repeat L1, L2 and L4 on a second device if you have one;
  I cannot test Safari from this machine.
- Recovery from a lost graphics context; a clear message without WebGL 2.
- Make `game` the main site, keep the old one at `/classic/` for one release,
  then delete Phaser and `client`, and update the README.

**Done when** every test passes on the live address, and an autosave from the
old game continues in the new one.

### Nothing may get lost (checked at M3, M4 and M7)

Lineup pairs and difficulty; Continue and autosave; speeds and pause; dive on or
off and pause on fights; inspecting and pinning; full rules on Ctrl; reach and
unplayable cards; discard choice; stances and first camp; both casts with last
seen state; mana and timeline; debug log; hotkeys and help; bug report.

## 7. Risks

| Risk | Answer |
|---|---|
| Three inks and busy linework make the board hard to read | Pale ground, dark platforms under heroes, nothing standing next to them unless the rules put it there. Judged in stills at every milestone. |
| Ten heroes take too long to draw at the start | Draw only those in the match, spread out; L2 after every pair of heroes. |
| The zoom looks right only in the middle of the board | M2 tests it on every kind of cell. |
| Six heroes on one hex get crowded | Tried early in M5 with stand-ins. |
| Fights become slow to sit through | 12-second ceiling, speeds, skip, and turning the zoom off. |
| Two clients drift apart | Shared `app-core`; only bug fixes go into the old client. |

## 8. Left out

New heroes, balance changes, online play, phone layouts, a desktop app and
sound. The game has no sound today, and it deserves a plan of its own after M5.
