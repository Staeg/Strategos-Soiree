# Balance journal

The running record of the hero redesign and balance pass: what was
measured, what changed, and whether it worked. Newest checkpoint last.

## How to pick this up

```sh
npm run playtest -w @soiree/sim -- <label> [games=64] [first=1] [workers=4]   # Strategist vs Strategist
npm run playtest -w @soiree/sim -- <label> 16 1 4 --luck 8                     # same seeds, different dice
npm run report -w @soiree/sim -- <label>                                       # tables -> playtests/<label>/report.md
```

Chronicles of every match land in `playtests/<label>/games/` (git-ignored).
Each checkpoint below names the label it was measured on, so re-running the
same command at that commit reproduces it.

The loop, every iteration:

1. **Playtest**: 64 seeds (two of every match-up of the 32), Strategist vs
   Strategist. The Strategist samples the rival's hidden hand from cards it
   has not seen spent, plays candidate plans forward in the real sim against
   a Tactician model of the rival, and keeps plays that raise the mean score.
2. **Read**: the report, then a handful of chronicles chosen for the
   question at hand (a hero's losses, a card's fizzles, a lopsided game).
3. **Change**: design changes first (does the card make sense in the
   situation it is built for?), numbers later.
4. **Note it here**: what changed, why, and what the next run said.

## Checkpoint 0: the harness and the baseline

Labels `base0` (64 matches) and `luck0` (16 seeds x 8 lucks).

- Mean match 470 map ticks; 17 fight phases, 74% of which kill nobody.
- Heroes do 71% of structure damage, minions 13%: laning under your own
  tower lets every enemy hero there hit the tower for its full DMG, and
  aggressive heroes chip 25 a tick with no wave. First tower at t76-78.
- XP: minions 59%, camps 33%, kills 3%, towers 5%. First blood's side wins
  59-60%; first tower's side only 34-45%.
- Luck: replaying a seed under 8 different dice, the commoner winner takes
  71% of them.
- Join timing: Reinforce (6) and Sum of Debts (8) resolve after the engages
  they should join, so they can only join engages at their own initiative or
  later. Reinforce chosen 1% of the times it could be played.
- Heroes: Scrimshander 69% (Kill Line 71-2 in its fights), Brass Reliquary
  31% (0 kills), Gnomon 0 kills (High Noon duels 5-14).
