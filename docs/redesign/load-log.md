# Load-test log

How the tests work and what they aim for: [PLAN.md](PLAN.md), section 5.
Times are milliseconds from opening the page, shown as median / worst of five
runs, 1920×1080, always from an empty profile unless noted.

## 26 December 2026: M0 and M1, the look sample

Run without a visible window (`--show` brings one back), on the built game,
served locally the way GitHub Pages does it. Another game was using about 30% of
the graphics chip during the final runs, so these are not a quiet machine's
numbers.

| Test | Radeon 780M | RTX 4060 | Target | Result |
|---|---|---|---|---|
| L1 title | 595 / 612 | 275 / 333 | 1000 | pass |
| L2 playable | **2290 / 2389** | **2527 / 2703** | 2000 | **miss** |
| L2 dressed | 2869 / 2902 | 3117 / 3308 | 3500 | pass |
| L3 slow line, playable | 3714 / 3752 | not run | 4500 | pass |
| L3 slow line, dressed | 4299 / 4351 | not run | 9000 | pass |
| L4 second visit, playable | 872 / 916 | not run | 1200, under 50 KB | pass, 0 KB |
| L5 first dive, longest frame | 18 / 30 | 7 / 55 | 50 | pass; one RTX run of five had a 55 ms frame |
| L7 connection lost | keeps running | not run | keeps running | partial, see below |
| L8 three dives in a row | no growth in meshes, textures or shaders | not run | settles | pass for the sample |

- **L2 is the open problem.** The same build measured 1929 to 1961 on the
  Radeon earlier that day and 2200 on the RTX. Most of the time goes to the
  graphics driver compiling shaders, not to downloading. Repeat on a quiet
  machine before deciding anything.
- **L7** was cut off after everything had already arrived, so it shows that
  the game survives losing its connection, not that a half-finished download
  resumes. It needs a slower line and a full match.
- **L6** (resuming into a fight) needs saves, which arrive in M3.
- Downloaded in all: 1975 KB. Shader programs: 14, over the plan's limit of 12.
- Draw calls: 49 on the board, 22 in a fight.

### Today's game, for comparison

Title drawn after 1323 / 1443 in a visible window and 1555 / 1577 without one,
383 KB. So runs without a window read slower, not faster.

### What the tests caught

- The first versions were playable after 2.5 s, with dive frames of 85 to 215 ms.
- Filtering reflections while loading cost 430 ms; they now ship ready filtered.
- Shaders compiled one after another in the first frame; they now compile side
  by side beforehand.
- The fading title swallowed clicks for almost a second.
- The browser's first painting of captions, and a blurred shadow round the hero
  page, each cost a 70 to 85 ms frame. The 3D was not to blame.
- A filmstrip showed fight labels flashing over the map; no number did.
- Tried and dropped, no gain: waking the graphics chip from a worker, compiling
  from stand-in shapes, forcing the driver's queue.

## 29 December 2026: the two prototypes

Production build, home line, cold profile, 1920 × 1080, no window, Radeon 780M,
five runs each, median / worst in ms. `load/run.ts` for one, `load/eldritch.ts`
for two.

| | One, sculpted 3D | Two, eldritch 2.5D | Target |
|---|---|---|---|
| Title | 570 (first run only) | 179 / 191 | 1000 |
| Playable, button pressed at once | **2812 / 3253** | **3093 / 3397** | 2000 |
| Dressed | 3434 / 3882 | 1956 / 2165 (all art drawn) | 3500 |
| Median frame, dive and fight | 12.1 | 6.1 | |
| Longest frame, dive and fight | 43 / **79** | 18 / 36 | 50 |
| Downloaded | 4677 KB | 86 KB | |

- Both miss the playable target. In two, the art is ready after 1659 / 1892; the
  rest is a slow answer to the click while drawing, and the second the bite takes.
- One's detailed heroes put `heroes` at 2357 of 700 KB and `playable` at 1524 of
  1250 KB, so `npm run build` ends in an error after writing its files. The
  budgets have not been changed. (`playable` also counts two's 40 KB.)
- Two's longest frame comes from watching the page itself, one's from its own
  frame log.

## 29 December 2026: the updated eldritch prototype

Same method, `load/run.ts`, home line, five cold runs on the Radeon 780M,
median / worst in ms. Two other games and a browser were running, using a third
to half of the processor.

| | Before | Now | Target | Result |
|---|---|---|---|---|
| Title | 179 / 191 | 182 / 207 | 1000 | pass |
| Playable, button pressed at once | 3093 / 3397 | **2064 / 2505** | 2000 | **narrow miss** |
| Dressed | 1956 / 2165 | 2162 / 2611 | 3500 | pass |
| Median frame, zoom and fight | 6.1 | 10.9 | | |
| Longest frame, zoom and fight | 18 / 36 | 15 / 16 | 50 | pass |
| Downloaded | 86 KB | 95 KB | 250 | pass |

- **Playable** measured 1978 / 2222 and 2116 / 2652 in two earlier sets of the
  same day with nearly the same build, so it sits on the line. Repeat on a quiet machine.
- Those two sets also had single frames of up to 153 ms, at different moments in
  each run. Repainting both health bars on every blow explained the 34 to 47 ms
  ones at the first hit, and is fixed. The larger ones did not come back in the
  last set, but their cause was not found.
- Letting the driver build shaders while the drawing goes on saved about 200 ms.
- Not run for this build: the slow line, second visit, lost connection, long
  session, and the RTX 4060.

## 29 December 2026: the whole game

Production build, L1 home line (20 Mbit/s, 40 ms), new profile, headless Chrome,
1920x1080, median / worst of **three** runs. "Pressed" now includes the lineup
screen, clicked through at once by the script.

| | Median / worst | Target | |
|---|---|---|---|
| Title | 201 / 204 | 1000 | pass |
| Playable | 1720 / 1925 | 2000 | pass |
| Dressed | 2998 / 3051 | 3500 | pass |
| Median frame, zoom and fight | 6.1 | | |
| Longest frame, zoom and fight | 18 / 24 | 50 | pass |
| Downloaded | 164 / 165 KB | 250 | pass |

Also run: three whole matches between two AIs (`load/whole.ts`), comparing the
health and cell shown with the rules' own on every frame between fights; every
control once (`load/touch.ts`); a lost graphics context.

- **Caught:** at 2x speed and above, a card's damage was taken off the shown
  health twice. Fixed.
- **Chrome's renderer crashed** (access violation, 0xC0000005) in some runs of
  the photographing script. Explained the same day, below: not the game.
- Not run: the slow line, second visit, lost connection, long session, the RTX
  4060, other browsers.

## 29 December 2026: the crash, and a review

**The crash was made by the test commands.** Every crashed run had been started
under Git Bash's `timeout`, and died as its time ran out. A blank page with no
game in it "crashes" the same way when `timeout` ends it, and does not without.
So: never judge a crash from a run that was cut short; let scripts end themselves.

Found by reading the code, fixed, and checked by `load/bugs.ts`, which fails on the old
code: discard marks lost on playing a card or committing before the strategy;
Ctrl+S, C, L and Z taken as game keys; heroes left standing in a pose after a card;
highlights and the end screen of one match carried into the next; the board not
refitted when the window changes; one broken frame reported on every frame; no
way on when a painter cannot load.

Median frame's own work, same match, nothing else running: 1.7 to 1.2 ms, by telling the
graphics card only what changed. Cards in the hand are reused, not redrawn.

Same production load test, median / worst of the second of two sets of **five**
runs (the first was alike):

| | Median / worst | Target | |
|---|---|---|---|
| Title | 201 / 213 | 1000 | pass |
| Playable | 1637 / 1672 | 2000 | pass |
| Dressed | 2761 / 2859 | 3500 | pass |
| Median frame, zoom and fight | 6.1 / 6.1 | | |
| Longest frame, zoom and fight | 18 / **79** | 50 | **one run in ten missed** |
| Downloaded | 166 / 166 KB | 250 | pass |

- **Open:** that single 79 ms frame, and one run of the first set whose fight ran at
  14 ms a frame instead of 6. Neither came back. The page's own work never passed
  11 ms in the profile, so the graphics card or the busy PC is likelier; not proved.
- Not run: the slow line, second visit, lost connection, long session, the RTX
  4060, other browsers.
