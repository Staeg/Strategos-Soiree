# The 3D rebuild: milestone plan

Status: proposed 2026-12-26. Nothing here is built yet.

**Goal.** Replace the pixel-art client with a 3D, steampunk-Victorian game:
a living map in the spirit of Victoria and Age of Wonders 4, from which the
camera dives without a cut into fights that look like Bioshock, Dishonored and
Nier. It must still start fast in a browser tab.

## 1. Decisions

| Question | Decision | Why |
|---|---|---|
| What gets rebuilt | The whole client, from an empty package. `packages/sim` stays. | The sim has no engine, DOM or clock in it, is deterministic and tested, and holds all the balance work. Rewriting it adds risk and no beauty. |
| Platform | Browser first | Already on GitHub Pages, no install. Unity, Unreal or Godot web exports ship a whole engine before the first pixel. |
| Renderer | **Three.js, `WebGLRenderer` (WebGL 2)** | Smallest download of those measured (below), and the fastest first frame. |
| Interface | **HTML and CSS over the canvas, with Solid** | Sharp text at any size, real layout and accessibility, and it can appear before the 3D is ready. |
| Models | **Blender 5.3 scripts in the repo**, run headless | Blender is installed here; baking on the GPU and glTF export both worked in a test. Any model can later be replaced by a hand-made one under the same name. |
| Asset formats | glTF with meshopt, gzip on top; colour and wear baked into the vertices; one shared 264 KB brushwork texture | Quick to decode. M1 showed KTX2 and its decoder are not needed: there is almost nothing left to compress. |
| Build, tests | Vite, Vitest, Playwright | The first two are already here; Playwright drives the load tests. |

### Renderer measurements

A minimal lit scene, minified and gzipped, measured 2026-12-26. The Three.js
rows also include the glTF, KTX2 and animation code, and the WebGPU row bloom;
the other two do not, so they flatter Babylon and PlayCanvas.

| Renderer | gzip |
|---|---|
| **Three.js WebGL** | **211 KB** |
| Three.js WebGPU | 342 KB |
| Babylon.js | 473 KB |
| PlayCanvas | 566 KB |
| *Today's whole game (Phaser)* | *387 KB* |

WebGPU would allow heavier effects, but costs 131 KB more, and one
[published benchmark](https://discourse.threejs.org/t/webgpurenderer-2x-slower-cpu-and-5-10x-slower-first-frame-than-webglrenderer-on-many-mesh-scenes-r183-same-on-both-backends/91904)
on an older release saw a first frame of 167 ms against 32 ms. The look below
comes from baked light, fog and grading, which WebGL 2 does well. Revisit only
if milestone 1 fails on looks because of it.

### What real matches demand

From 12 AI-against-AI matches played headlessly:

| | Median | 90th percentile | Most |
|---|---|---|---|
| Actions in a fight | 13 | 26 | 49 |
| Fights at the same time | 1 | 2 | 3 |
| Heroes in a fight | 3 | 5 | 6 |

The first fight came as early as map tick 43 (about 11 seconds at 4x speed),
and there were at most 141 minions at once. So: at most six detailed
characters, one arena on screen, and roughly ten seconds to load combat.

## 2. The look

**Premise, unchanged:** a ball held at the edge of the world, half courtly and
half uncanny. The ten heroes keep their silhouettes and signature colours.

### Overworld: a living tabletop estate

- **From Victoria:** gaslit streets, smoking chimneys, little trains and
  carriages on the lanes. Unseen cells turn into an **engraved paper map**.
- **From Age of Wonders 4:** bold, readable hexes, oversized landmarks, chunky
  heroes and rich colour per region.
- Lanes are boulevards, the jungle is overgrown pleasure gardens, the river
  divides them, and the cores are two rival opera houses.
- Late golden hour, tilted camera, slight miniature blur at the edges.

### Combat: inside the diorama

- **From Bioshock:** art deco brass, wet floors, neon and shafts of light.
- **From Dishonored:** painterly textures, long faces and hands, whalebone and
  oil. Broad brushwork, not photographic detail, which also keeps files small.
- **From Nier:** drained ivory and ash, drifting particles, stillness before a
  blow. Only signature and team colours stay saturated.

### Interface

Engraved ivory cards, brass gauges for clocks and thin ink rules. On the map it
is warm and ornate; in a fight it thins to a spare ivory layer. Decoration never
sits behind small text.

## 3. Architecture

```
packages/
  sim/       unchanged
  app-core/  session, save, rules text: moved out of client, no engine
  game/      the new client
    shell/     HTML title, loader, service worker (tiny, no Three.js)
    ui/        Solid components; read the view, send intents
    stage/     renderer, camera, quality tiers, shared materials
    overworld/ board, heroes, minions, map fog
    combat/    arenas, fighters, effects
    director/  turns sim events into timed beats
  assets/    Blender scripts, packing and budget checks
  client/    today's game, deleted at the end
```

**Rules that hold it together**

1. The new client reads only `viewFor`'s fogged view, as today. Anything hidden
   must also be invisible in effects, sound and debug labels.
2. **The director owns fight timing.** Today a fight step lasts 220 ms, too
   short for a 3D blow. The director holds the next step until the current beat
   is ready: about 350 ms between blows at 1x, tightening so that no fight runs
   past 12 seconds. The sim counts steps, not time, so saves and replays are
   unaffected.
3. The director shows one fight, yours first. Others play on the map, and
   **Tab** switches.
4. The dive is one continuous camera move in one scene. The hex's miniature set
   gives way to its arena behind smoke halfway down.
5. All ten heroes share one skeleton and one base set of moves, plus a few
   signature moves each.
6. Few shaders: at most 12 variants, all compiled before they are needed.
   Lighting is baked, with one live shadow-casting light.
7. Board units are instanced. Budget: 150 draw calls on the map, 200 in a fight.

## 4. Loading design

**Playable before pretty.** Nothing waits for something it does not need.

| Stage | Contents | Budget on the wire |
|---|---|---|
| 0. Title | HTML, styles, two cut-down fonts, a poster image | 200 KB |
| 1. Playable | Code (330 KB), board shapes with colour baked into the vertices, small heroes | 1.25 MB |
| 2. Dressed | Brushwork texture | 2.0 MB |
| 3. Combat | Shared arena kit and moves (1.5 MB), ten heroes (350 KB each) | 5.0 MB |
| **Everything** | | **8.5 MB planned, 10 MB hard cap** |

- Stage 1 starts downloading while the title is on screen; stage 3 starts once
  the board is dressed, with the ten fielded heroes first.
- **Continue is the hard case.** Saves are written as a fight phase opens, so a
  resumed match can need combat within seconds. It then loads before stage 2.
- **Never a loading screen for a fight.** If combat is not ready, the fight
  plays on the board with the small heroes, and the next one dives.
- Decoding happens in workers. Uploads are spread out over frames. Shaders are
  compiled in the background during the map phase.
- GitHub Pages compresses models and WebAssembly, but tells browsers to recheck
  after 10 minutes and offers no way to change that (checked on a site it
  hosts). A **service worker** therefore keeps content-named files for good, so
  a second visit downloads almost nothing.
- CI fails a build that goes over any budget above.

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
| L3 | Slow line | L2 on Slow. Does the undressed board look deliberate, and does anything jump when textures arrive? | Playable 4.5 s, dressed 9 s |
| L4 | Second visit | Close Chrome, reopen, Continue. | Playable 1.2 s, under 50 KB downloaded |
| L5 | First dive | Fresh match at 4x to the first fight. Watch the dive frame by frame. | No loading pause, no frame over 50 ms |
| L6 | Resume into a fight | Empty cache, saved match at its play stage, commit at once. | Fight starts at once; dives if combat arrived, else plays on the board |
| L7 | Bad connection | Go offline halfway through stage 3, then return. | The match continues; loading resumes by itself |
| L8 | Long session | Three matches in a row. | GPU memory settles; third start no slower than the first |

L1 and L2 run on both of this laptop's graphics chips (RTX 4060 and Radeon
780M). From milestone 2, L1, L2 and L4 are repeated on the real GitHub Pages
address with no throttling, because a local server hides hosting problems.

**A missed target blocks the milestone.** The fix is to cut or defer content,
not to raise the target; changing a target needs your agreement.

**Smoothness**, checked in the same sitting: 60 fps on the RTX at 1440p High and
on the Radeon at 1080p Medium, with 141 minions on the map and with a six-hero
fight.

## 6. Milestones

Each ends in something you can open and play. The current game stays live until
milestone 7; the new one is published beside it under `/next/`.

### M0. Foundations and baseline
- Land the uncommitted Vitest upgrade and test fixes first, separately.
- Move session, save and rules text to `app-core`; the old client uses them too.
- Create `game`: title, loader, empty 3D stage, service worker, budget check.
- Build the load-test runner and record **today's game** as the baseline. Only
  its size is known so far, not its load time.
- Publish `/next/`.

**Done when** old and new both build, all tests pass, an old save restores
identically, and L1 and L4 pass on the empty stage.

### M1. The look, proved small *(your go or no-go)*
- One board corner: a tower, boulevard, garden, some fog and a minion wave.
- One arena, and two contrasting heroes: **the Tallow Duchess** (flesh, wax,
  flame) and **Brass Reliquary** (pure machine).
- The full dive, one exchange of blows, and the way back.
- A sample card, gauge and panel in the new style.
- The Blender-to-game pipeline, as far as this needs.

**Done when** you approve it in motion, both heroes fit 350 KB each, and L2 and
L5 pass on this slice. This is the biggest risk in the plan, so it comes before
any volume. If scripted characters are not good enough, we decide here between
bought, commissioned or simpler models, with only two heroes spent.

### M2. The overworld
- All 61 cells, three lanes, river, gardens, both opera houses, towers in
  intact, damaged and fallen states, and all five camps.
- Map fog as engraved paper, smoke, traffic and lamplight.
- Camera pan, zoom and reset; three quality tiers chosen automatically.

**Done when** the board shows any saved match correctly, every cell type can be
told apart in a still, the smoothness targets hold, and L1 to L4 pass locally
and on `/next/`.

### M3. Playable from start to finish
- Ten small board heroes, minion waves, creeps, and movement between steps.
- Selecting, aiming, reach and camp picking on the 3D board.
- Every control in a plain but complete interface; fights play on the board.
- Title, difficulty, lineup, Continue, autosave, crash report and F8.

**Done when** I win and lose a full match, everything in the checklist below
works, and L1 to L4 and L7 pass.

### M4. The interface, finished
- Final hand, inspector, casts, initiative timeline, strategy controls and log.
- 44 card faces, composed from a small set of engraved plates and hero emblems.
- Lineup as a ballroom with the heroes on the floor; menus and transitions.
- Keyboard use throughout, reduced motion, text scaling, and state never shown
  by colour alone. Checked from 1280x720 to 4K.

**Done when** you can play without the README, all text is readable at 1280x720,
and L1 to L4 pass, with the interface adding no more than 60 KB of code.

### M5. Combat
- Director, dive, camera shots, fight choice, skip and speeds.
- Arena kit with five settings: boulevard, garden, river, tower, opera house.
- Shared moves, impacts, damage, shields, healing, deaths and leaving a fight.
- Ivory combat interface and the grade that goes with it.
- M1's two heroes finished; the other eight stand in on the shared skeleton.

**Done when** 50 recorded fights show the same hits, deaths and order as the
sim's events, none passes 12 seconds, a tie of three fights stays followable,
and L5 and L6 pass.

### M6. The whole cast
- The other eight heroes in four pairs: Gnomon and Vespertine, Carrion Abacus
  and Moth Tenor, Lacuna and Saint Halyard, Vintner Ghast and Scrimshander.
- Fight ability and ultimate for each; map abilities visible on the board.
- L5 after **every pair**, not only at the end, so growth is caught early.

**Done when** each hero is recognisable by silhouette alone at board size, all
fit their budget, and L1 to L6 pass with the full cast.

### M7. Hardening and switchover
- All of L1 to L8, on both graphics chips and on the hosted site, in Chrome,
  Edge and Firefox. **You** repeat L1, L2 and L4 on a second device if you have
  one; I cannot test Safari from this machine.
- Recovery from a lost graphics context; a clear message without WebGL 2.
- Fix what a one-hour play session turns up.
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
| Scripted characters look cheap | Judged at M1 with two heroes. The cast favours masks, coats and machines, which suit scripting better than faces. |
| Beauty eats the load budget | CI limits, tests every milestone, and cutting before raising targets. |
| First-frame stutter from shaders on Windows | 12 variants at most, compiled early; L5 always uses a new profile. |
| Fights become slow to sit through | 12-second ceiling, speeds, skip, and turning the dive off. |
| Model files swell the repository | Commit packed files only when assets change; move them out if they pass 200 MB of history. |
| Two clients drift apart | Shared `app-core`; only bug fixes go into the old client. |

## 8. Left out

New heroes, balance changes, online play, phone layouts, a desktop app and
sound. The game has no sound today, and it deserves a plan of its own after M5.
