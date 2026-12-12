# Hero kits

Generated from `packages/sim/src/content.ts` by `npm run kits -w @soiree/sim`; do not edit by hand.
"When" is the initiative (i0-i9) for play-stage cards, else M (motion) or S (strategy).

## Staples

| Card | Cost | When | Keywords | Text |
|---|---|---|---|---|
| Sprint | 0 | M | - | Target hero moves 1 cell. |
| Roam | 1 | M | - | Target hero moves up to 3 cells. |
| Skirmish | 3 | i5 | Engage | Target hero engages an enemy hero within 1. |
| Reinforce | 1 | i4 | Join | Target hero joins a nearby fight. |
| Fall Back | 1 | i2 | - | Later engages cannot target the target hero. |
| Press the Attack | 1 | i4 | Tactic | In target hero's next fight, allies there +30% DMG. |
| Second Wind | 2 | i8 | - | Target hero heals 25%. |
| Hold the Line | 2 | S | - | Target allied tower takes half damage until the next fight phase. |

## The Tallow Duchess (top)

HP 1150 · DMG 120 · RES 10 · SPD 9

- **Map · Drip**, every 5 ticks: Melts an allied minion on her cell: heals 60 and +1 DMG for good.
- **Fight · Gutter**, every 2 turns: 120% DMG, +1% for every 1% HP she is missing, healing half; costs 5% max HP above half health.
- **Ultimate · Last Light (trigger)**: Under 20% HP in a fight: double DMG and cannot die until it ends, burning 2% a tick; then home at 1 HP.

| Card | Cost | When | Keywords | Text |
|---|---|---|---|---|
| Snuff | 3 | i5 | Engage | Engage (1, 30); her first turn is a Gutter. |
| Wax Seal | 1 | i3 | Tactic | In the Duchess's next fight the target loses its first 2 turns and cannot be healed or shielded. |
| Rekindle | 1 | i1 | - | The Duchess heals 20%, and Last Light is ready again. |

## Gnomon (top)

HP 1000 · DMG 110 · RES 20 · SPD 12

- **Map · Long Shadow**: Enemy minions in the lane cell ahead of him stay put half the time.
- **Fight · Eclipse Cut**, every 3 turns: 150% DMG; a faster target loses its next turn.
- **Ultimate · Rewind (card, cooldown 4)**: A card: Gnomon and an ally go back to their HP and place at the start of the phase.

| Card | Cost | When | Keywords | Text |
|---|---|---|---|---|
| High Noon | 3 | i5 | Engage | Engage (1, 40); every turn Gnomon takes in it is an Eclipse Cut. |
| Hour Hand | 1 | i0 | - | Your other cards this phase resolve 2 initiatives earlier; Gnomon's first turn in his next fight comes on tick 1. |
| Stopped Clock | 2 | i3 | - | An enemy within 3 loses its first 2 turns in its next fight. |
| Rewind | 4 | i9 | Ultimate | Gnomon and an ally go back to their HP and place at the start of the phase, even from death. |

## Vespertine (jungle)

HP 700 · DMG 165 · RES 5 · SPD 17

- **Map · Dusk**: Seen only on the same cell as an enemy hero or structure.
- **Fight · Puncture**, every 2 turns: 150% DMG to the weakest enemy; a kill grants another turn.
- **Ultimate · Nightfall (card, cooldown 4)**: A card: the enemy sees only where it stands until the next fight phase.

| Card | Cost | When | Keywords | Text |
|---|---|---|---|---|
| Out of the Dark | 3 | i2 | Engage | Engage (1, 25). |
| Moonpath | 0 | M | - | Vespertine moves up to 3 cells, for nothing. |
| Fade | 1 | i4 | Tactic | Vespertine leaves her next fight at her first kill (or after tick 20) and joins the next allied fight within 3; later engages cannot target her. |
| Nightfall | 3 | S | Ultimate | Until the next fight phase is over, the enemy sees only where it stands. |

## Carrion Abacus (jungle)

HP 900 · DMG 140 · RES 20 · SPD 14

- **Map · Glean**, every 4 ticks: Aggressive: kills an enemy minion next to him and takes its XP.
- **Fight · Reckon**, every 3 turns: Every hit an ally lands in his fight is a Bead (max 10). Reckon: 130% DMG +20% per Bead to the weakest enemy, spending them all.
- **Ultimate · Final Count (trigger)**: A hero dies within 2: he feeds, healing 20%, +5 Beads, and his next turn is a Reckon.

| Card | Cost | When | Keywords | Text |
|---|---|---|---|---|
| Circling | 1 | i7 | Engage | Engage (3, 30) a hero under 50% HP. |
| Updraught | 1 | M | - | Carrion Abacus moves up to 5 cells. |
| Sum of Debts | 1 | i4 | Join | Carrion Abacus joins (3) with 5 Beads already counted; his first turn there is a Reckon. |

## Moth Tenor (mid)

HP 900 · DMG 90 · RES 15 · SPD 13

- **Map · Aria**, every 6 ticks: An enemy minion on or next to him changes sides; he earns it as a kill.
- **Fight · Swoon**, every 2 turns: The target spends its next turn attacking an ally.
- **Ultimate · Encore (card, cooldown 4)**: A card: the strongest enemy in his next fight attacks its own allies for 25 ticks.

| Card | Cost | When | Keywords | Text |
|---|---|---|---|---|
| Lure | 2 | i6 | Engage | Engage (2, 40), fought on Moth Tenor's cell; the target attacks its own allies for 12 ticks. |
| Flit | 0 | M | - | Moth Tenor moves up to 2 cells. |
| Lamp Season | 2 | S | - | Next map phase, allied minions in Moth Tenor's lane strike twice as often. |
| Encore | 2 | i3 | Tactic, Ultimate | In the Tenor's next fight, the enemy with the most DMG attacks its own allies for 25 ticks. |

## Lacuna (mid)

HP 700 · DMG 130 · RES 20 · SPD 9

- **Map · Erase**, every 10 ticks: Kills 2 enemy minions on its cell and stores them as Void (max 12).
- **Fight · Unmake**, every 3 turns: 1 Void per enemy in the fight: Lacuna takes the target's fight ability and uses it at once; the target loses its next one.
- **Ultimate · Lacuna (card, cooldown 4)**: A card: cancel the opponent's costliest later card.

| Card | Cost | When | Keywords | Text |
|---|---|---|---|---|
| Elision | 1 | i1 | - | Lacuna moves up to 3 cells, in motion or between fights. |
| Unwrite | 2 | i3 | - | 100% of Lacuna's DMG to an enemy within 3, and its ultimate is erased: back to a full cooldown. |
| Silence Between | 0 | i9 | - | The opponent keeps one card fewer. |
| Lacuna | 2 | i0 | Ultimate | Cancel the opponent's costliest later card. |

## Saint Halyard (support)

HP 1000 · DMG 60 · RES 30 · SPD 9

- **Map · Beam**, every tick: Lights a cell 3 away, sweeping round like a lighthouse.
- **Fight · Lampward**, every 2 turns: The weakest ally gains a 200 + DMG shield.
- **Ultimate · Beacon (card, cooldown 4)**: A card, in motion: an allied hero anywhere arrives on her cell.

| Card | Cost | When | Keywords | Text |
|---|---|---|---|---|
| Rescue Line | 1 | i2 | - | An ally within 3 comes to her cell, out of reach of later engages. |
| Foghorn | 2 | i5 | Engage | Engage (2, 35); every enemy there attacks Halyard for 15 ticks, and she has +40 RES. |
| Keeper's Oath | 1 | i4 | Join | Join (3); allies there +30 RES. |
| Beacon | 2 | M | Ultimate | An allied hero anywhere arrives on her cell. |

## Vintner Ghast (support)

HP 850 · DMG 70 · RES 15 · SPD 11

- **Map · Decant**, every 6 ticks: Sacrifices an allied minion on her cell: allies on or next to it heal 80.
- **Fight · Pour**, every 2 turns: Heals the ally lowest on HP% for 150% DMG; +2 SPD for the fight.
- **Ultimate · Toast (trigger)**: An ally in her fight would die: healed to 30% instead.

| Card | Cost | When | Keywords | Text |
|---|---|---|---|---|
| Spiked Cup | 2 | i6 | Engage | Engage (1, 50); the target takes double damage for 10 ticks. |
| Second Glass | 1 | i8 | - | Allies within 2 heal 15%. |
| Vintage | 2 | S | - | Next map phase, allied minions on Vintner Ghast's cell strike twice as often. |

## Scrimshander (carry)

HP 800 · DMG 90 · RES 15 · SPD 10

- **Map · Carve**: Every enemy minion she kills is Scrimshaw; each 10 is +4 DMG, each 20 is +1 SPD.
- **Fight · Relief**, every 2 turns: An attack that ignores RES.
- **Ultimate · Masterwork (ascension)**: At 100 Scrimshaw her attacks hit every enemy, for good.

| Card | Cost | When | Keywords | Text |
|---|---|---|---|---|
| Kill Line | 4 | i8 | Engage | Engage (1, 30) a hero under 70% HP: the last word. |
| Bone Needle | 1 | i2 | Tactic | Scrimshander's first attack in the next fight comes on tick 1 and deals 300% DMG. |
| Etch | 1 | S | - | Next map phase, every minion Scrimshander kills is two Scrimshaw. |

## Brass Reliquary (carry)

HP 950 · DMG 135 · RES 20 · SPD 7

- **Map · Bombard**, every 5 ticks: 80 damage to the nearest enemy structure within 2.
- **Fight · Grapeshot**, every turn: Every turn: 60% DMG to every enemy.
- **Ultimate · Relic Shell (card, cooldown 4)**: A card: 600 damage to an enemy hero or structure within 4.

| Card | Cost | When | Keywords | Text |
|---|---|---|---|---|
| Ranging Shot | 2 | i4 | - | 150% of the Reliquary's DMG to an enemy within 3, without a fight. |
| Tamp Powder | 2 | S | - | Next map phase, Bombard fires every 3 ticks. |
| Brace | 1 | i3 | Tactic | In Brass Reliquary's next fight, the Reliquary gets +30% DMG, +50 RES and +3 SPD, and fires first on tick 1. |
| Relic Shell | 4 | i9 | Ultimate | 600 damage to an enemy hero or structure within 4. |
