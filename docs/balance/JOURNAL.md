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

## Checkpoint 1: structure, and the first redesign

### Structural changes (labels `struct1`-`struct4`)

| Change | Why | Effect |
|---|---|---|
| Heroes no longer hit a tower for their full DMG while its defender holds under it; the tower shoots them instead | Heroes did 71% of structure damage and towers fell by t78 | hero share 71% -> 38% |
| Aggressive siege (25 a tick) only beside the hero's own minions | "Towers fall to waves, heroes only help", as the code always said | |
| Jungle encounters are brawls: at initiative 5 every hero still on the cell is engaged for 40 ticks; they no longer push back the scheduled fight phase, and cannot recur within 15 ticks | 74% of fight phases killed nobody; encounters on no mana were empty and delayed the real fights | empty phases 74% -> 54% |
| Waves grow by 1 minion per enemy structure fallen in their lane (3 was a runaway: first tower's side won 89%) | Before, a tower lead did not predict a win at all (34-52%) | first tower's side wins 69%, the t200 leader 66% |
| Kill bounty: killers share 10% of the victim's XP on top of 10 + 10; respawn is 15 ticks + 1 per 100 XP | Kills gave 3% of all XP; first blood's side won 44-59% | kills 4% -> 11-17% of XP |
| Reinforce and Sum of Debts move to initiative 4 | Joins resolve before the engages they join; at 6 and 8 they missed every engage at 5 | |

### Hero redesign v1 (label `v1`, `v1b` with both sides of every match-up)

Every hero keeps its fantasy; most cards changed. The aim for each is one
thing it does alone and one thing it gives (or needs from) a team.

- **Tallow Duchess**: Gutter now hits harder the lower she is (+1% DMG per 1%
  HP missing), so burning herself down is the plan, not the price. Snuff
  opens with a Gutter. *Wax Seal* (new): her target can be neither healed
  nor shielded, the answer to Ghast and Halyard. *Rekindle* heals and makes
  Last Light ready again. Drip grows +1 DMG a minion, not +2 (85 Drips a
  match made +170 DMG).
- **Gnomon**: *High Noon* is a duel in which every turn of both heroes is a
  fight ability. *Hour Hand* moves all your other cards 2 initiatives
  earlier, under the enemy's Fall Backs and over their engages. *Stopped
  Clock* (new) takes an enemy's first 2 turns in its next fight. *Rewind*
  takes an ally back too, and costs 3.
- **Vespertine**: Fade also makes her untargetable by later engages (hit and
  run).
- **Carrion Abacus**: *Ledger*: every hit his allies land in his fight is a
  Bead; Reckon spends them all on the weakest enemy. Alone he has no Beads:
  a scavenger who needs a team to feed on. Circling costs 1, reaches 3, under
  50%. Sum of Debts costs 1 and joins from 3.
- **Moth Tenor**: Swoon every 2nd turn. *Encore* (new ultimate, replaces
  Lantern Procession, chosen 6%): the strongest enemy in his fight attacks
  its own allies for 25 ticks.
- **Lacuna**: Unmake *steals*: Lacuna uses the target's fight ability itself.
  *Unwrite* now erases an enemy's ultimate (full cooldown, card out of hand;
  an ascension loses 20 charges).
- **Saint Halyard**: *Rescue Line* pulls an ally to her and out of reach.
  *Foghorn* makes every enemy in the fight attack her for 15 ticks.
- **Scrimshander**: Carve +4 DMG per 10 (was 5). *Etch* (replaces Ivory
  Ward, chosen 5%): next map phase every kill is 2 Scrimshaw; greed the
  opponent should punish.
- **Brass Reliquary**: SPD 7, and Grapeshot is every turn at 60% to every
  enemy: weak in a duel, a monster in a brawl, if someone keeps her alive.
  *Ranging Shot* (replaces Fuse): 150% DMG to an enemy within 3, no fight.

### Iteration 2 (label `v2`)

Reading `v1b`: Gnomon's High Noon locked the Duchess out of every turn (Eclipse
Cut dazed always, and in High Noon every turn is a Cut): "Duchess 0 dealt /
660 taken" in duel after duel. Eclipse Cut dazes only a faster target again
(the duelist who punishes speed), at 150%. Kill Line went 106-1: cost 4.
Tamp Powder was worth more per mana than any card: cost 2, every 3 ticks.
Moth Tenor (36%) did nothing in a duel: Lure now also charms its target for
12 ticks, Encore costs 2, HP 900 DMG 90. The Strategist now also tries an
engage together with a waiting card as one step (Tactics never look worth it
alone), and prices only mana that would have carried over.

`v2`: XP lead now predicts the winner (64% at t200, 80% at t400); a
structure lead barely does (47%, 63%). Fights kill in 51% of phases. Hero
win rates 39-61%; with 64 matches one rate has a standard error of about 6
points, so only big gaps mean anything at this sample size.
