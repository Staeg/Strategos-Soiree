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

## Checkpoint 2: iterations 3 to 6 (labels `v3` to `v6`, 128 matches from `v4`)

From `v4` on every run is 128 matches (64 line-ups, both sides), so a hero's
win rate has a standard error of about 4.4 points.

What changed, and why (read from the chronicles, not only the tables):

- **Scrimshander vs Brass Reliquary** was the one lopsided pair (31/69 in
  `v3`). The Reliquary's Bombard + Tamp Powder razed towers while
  Scrimshander farmed. Bombard now 80 every 5 ticks; Tamp Powder costs 2 and
  fires every 3; Carve's SPD comes every 20 Scrimshaw, not 10 (she outran
  every fight by the late game); Bone Needle 300%. Result: 54/46 in `v6`.
- **Kill Line** went 106-1 then 196-5 even at cost 4: Scrimshander plays it at
  initiative 8 on whoever the earlier fights left wounded. Length 40 -> 30.
  Still the strongest card per play; addressed in iteration 7.
- **Out of the Dark** cost 2 -> 3 and Puncture 180% -> 160%: Vespertine at
  59% killed 4.8 a match and died 0.6.
- **Gnomon's High Noon** is no longer a duel (allies may join, so he is a
  front-liner for a team rather than a lonely gambler) and costs 3. **Hour
  Hand** also gives Gnomon the first turn.
- **Carrion Abacus** (39-45%) HP 900, RES 20, Reckon 130% base: he still needs
  allies' hits, but no longer folds when he arrives first.
- **Halyard's Keeper's Oath** joins from 3 and gives +30 RES; **Fade** rejoins
  the next allied fight within 3 (hit, slip out, hit again); **Wax Seal**
  takes the target's first turn instead of a slow nobody noticed; **Reinforce**
  costs 1; **Press the Attack** lasts the whole fight; **Nightfall** now covers
  the fight phase after it (it used to end exactly when it would matter);
  **Brace** adds +30% DMG; **Unwrite** also strikes for 100%.

`v6` (128): all ten heroes 45-55%. Mean match 555 ticks, 52% of fight phases
kill nobody (74% at baseline), first blood's side wins 59%, the side ahead on
XP at t400 wins 63%, on structures 60%. XP: minions 51%, camps 30%, kills 16%.

Caveat for the card table: *Worth* is the planner's own estimate of a card's
gain over passing. For strategy cards it is noisy and for Nightfall it is
blind (rollouts see everything, so hiding has no value to them). For engage
cards, K-D and margin per fight are the better evidence: Foghorn's worth is
-270 yet its fights go 179-58.

## Checkpoint 3: iterations 7 and 8 (labels `v7`, `v8`)

- **Kill Line** becomes a finisher: Engage (1, 30) a hero under 70% HP (60% in
  `v7` made it playable in only 13% of the hands that held it, and
  Scrimshander fell to 45%). In `v8` it is played 148 times and goes 138-2:
  still the best card in the game per play, but it is a carry's one
  signature at the highest cost, and Scrimshander sits at 54%. Left alone on
  purpose: this is the card the player should be thrilled to draw.
- **Fade** leaves the fight at Vespertine's first kill (or after tick 20) and
  rejoins the next allied fight within 3: a kill chain across fights instead
  of a retreat. Worth -23 -> +13.
- **Unmake** costs 1 Void per enemy, not 2: Lacuna used it 2.1 times a match.
  Lacuna 46% -> 56% (`v7`) -> 48% (`v8`, after the other changes).
- **Press the Attack** +30% DMG; **Brace** and **Bone Needle** also give the
  first turn on tick 1 (the Reliquary is the slowest hero, and a needle that
  lands late lands on a corpse); **Wax Seal** takes 2 turns.
- Fix: the Tactician offered riders (Snuff's opening) with no target, which
  the sim rejects; a Tactician-vs-Tactician match then never left its plan
  stage. This also wasted the rival model's choices in the Strategist's
  rollouts.

`v8` (128): every hero 46-54%. 15.2 deaths a match, 52% of fight phases kill
nobody, first blood's side wins 55%, first tower's side 52%, the XP leader at
t400 70%. Low-use cards (chosen under 10% of the time they are playable) are
now the reactive ones: Fall Back, Reinforce, Press the Attack, Fade. Each is
played 50-300 times; they are cards for the right moment, and the planner
does take them when it comes.

### Luck and skill (labels `luck8`, `skill`)

- Replaying 16 seeds under 8 different dice, the likelier winner of a seed
  takes 66% of the replays (71% at baseline). That is not more randomness:
  at baseline the seed often fixed a lopsided match-up (Scrimshander's side
  lost 69% of the time), and a fair line-up between equal players should
  be close to a coin. The question that matters is the next one.
- Skill beats the dice: the Strategist beats the Tactician 21 of 24 (both
  sides of 12 seeds), the Tactician beats the Novice 24 of 24
  (`npm run skill -w @soiree/sim`).

## Trajectory so far

| Label | Matches | Hero win rates | Empty fight phases | Kills' share of XP | Notes |
|---|---|---|---|---|---|
| base0 | 64 | 31-69% | 74% | 3% | Heroes razed towers; kills worthless |
| struct4 | 64 | 25-75% | 54% | 14% | Siege, brawls, bounty, wave growth |
| v1b | 64 | 33-67% | 55% | 12% | All ten heroes redesigned |
| v3 | 64 | 31-72% | 56% | 14% | Carry pair still lopsided |
| v6 | 128 | 45-55% | 52% | 16% | Carry pair fixed |
| v8 | 128 | 46-54% | 52% | 17% | Card-level pass |

What worked: tying siege to minions (structure damage stopped being a hero
race and lanes started to matter); brawl encounters (they removed a fifth of
the empty fight phases at once); the kill bounty with longer respawns late
(kills now pay); small, targeted kit changes read off single fights in the
chronicles (High Noon's perma-daze, Nightfall ending before the fight it was
for, Puncture recursing on undying targets). What did not: wave growth of 3
(runaway), Kill Line at 60% (unplayable), and the planner's *Worth* column
for strategy cards, which should not be used for balance.

Next, when this resumes: Foghorn, Hold the Line and Nightfall read badly on
*Worth* but well on fights; a rollout that respects fog would settle
Nightfall. Reactive staples (Fall Back, Reinforce) are fine but rare.

## Checkpoint 4: iterations 9 onward (labels `v9`...)

- **`v9`: a fizzle that nobody caused costs nothing.** A card whose hero fell
  earlier in the phase, or whose target is already dead or hidden, comes
  back to the hand with its mana (an ultimate does not go on cooldown).
  Cancelled, evaded and out-of-reach cards are still spent: those are the
  opponent's play. In `v8` 53 Relic Shells (22% of them) and 69 Second Winds
  were lost to their own hero dying at an earlier initiative, the most
  feel-bad moment in the logs. Heroes 43-57%; matches 50 ticks longer.
- **`v10`: Rewind reaches a fallen ally.** Its text always said "even from
  death", but aiming at an ally who had died earlier in the phase fizzled
  (30 of 305 plays). Fizzles 32 -> 0, chosen 36% -> 45%, Gnomon 49% -> 55%.
  Vespertine 58% / Carrion Abacus 42% (the jungle pair always sums to 100).
- **`v11`: Sum of Debts** joins with 5 Beads already counted, so its opening
  Reckon lands at 230% on the weakest enemy: the scavenger arrives to collect.
  In `v10` it went 108-71 and Abacus died 2.4 times a match, the most of any
  hero, joining fights with an empty Ledger.
- `v11` came out identical to `v10` to the last digit: the new `beads` op was
  missing from the set of armed ops, so the card silently did nothing. The
  set is now built from a record keyed by the `ArmedOp` union, so the type
  checker refuses a new armed op that is not in it. `v11b` (with the fix):
  Sum of Debts chosen 18% -> 24%, but Abacus still 43%.
- **`v12`: Final Count feeds** him: when a hero dies within 2, Abacus heals
  20% as well as taking 5 Beads. Carrion, at last. Abacus 43% -> 51%.
- **Noise.** `v12` and `v12b` are the same rules on different seeds (128
  each). The support pair read 37/63 in one and 48/52 in the other. A pair's
  gap at 128 matches swings by about 9 points either way, so from here on a
  change is judged on 256 matches. Together they say: Gnomon 58 / Duchess 42
  (Gnomon gained most from the Rewind fix), Ghast 57 / Halyard 43 (Halyard
  dies 3.9 times a match beside the Reliquary), Scrimshander 56 / Reliquary
  44 (the Reliquary dies most of anyone, 3.2).
- **`v13`** (256): Rewind costs 4; Gutter every 2nd turn, not 3rd (the Duchess
  barely dies but barely matters, 6 abilities a match); Foghorn also gives
  Halyard +40 RES while she calls every enemy onto herself; Reliquary HP 950.
  Result (256): top 53/47, support 52/48 (Halyard 2.1 deaths, was 2.5),
  carry 51/49. The jungle pair reads 59/41 for Vespertine, though `v12` +
  `v12b` had it 51/49; she has been at 53-59% in every run since `v9`.
- **`v14`** (256): Puncture 160% -> 150%.
  Result (256): eight heroes at 49-51%. Ghast 58 / Halyard 42: over three
  runs of 256 the support pair averages about 56/44, so that edge is real.
- **`v15`** (256): Lampward shields for 260 + DMG, not 200.
  Result (256): every hero 46-54%, Halyard 49% (1.8 deaths, was 2.1).
- **`v16`** (256): High Noon costs 2. Its fights went 102-83 in `v15`, the
  worst record of any hero engage; Gnomon 47%.
  Result (256): High Noon 117-69, every hero 46-54% again (Gnomon 46%).

### Trajectory, continued

| Label | Matches | Hero win rates | Empty fight phases | Kills' share of XP | Notes |
|---|---|---|---|---|---|
| v8 | 128 | 46-54% | 52% | 17% | End of checkpoint 3 |
| v12 + v12b | 256 | 42-58% | 51% | 16% | Bigger samples show three real pair gaps |
| v14 | 256 | 42-58% | 52% | 16% | Eight heroes 49-51%; only the supports apart |
| v15 | 256 | 46-54% | 52% | 16% | |
| v16 | 256 | 46-54% | 53% | 15% | High Noon fixed |

What worked here: fixing what felt bad in single games (a card lost to its
own hero's death, a Rewind that could not reach the ally it was for, an
opening Reckon with no Beads) before touching numbers; then judging numbers
only on 256 matches. What did not: reading 128-match pair gaps under 10
points as signal.
