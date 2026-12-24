# How the facts were checked

Second reading of `facts/` against the game code and bonk.wiki, December 2026, game version 1.0.69.

## Item facts check, Megabonk 1.0.69

Files: `checked/items_a.json` (43), `checked/items_b.json` (44).

- All 87 were compared with the reference by script (the reference has no Golden key or Crypt key).
- 72 items were checked by reading their logic in the code, including every claim that contradicts the in-game text.
- 15 are simple bonuses. For these the amount (constants) and the way it is added (modifier type) were checked, not every detail line: Battery, Clover, Forbidden Juice, Gym Sauce, Medkit, Oats, Slippery Ring, Time Bracelet, Turbo Socks, Backpack, Beer, Chonkplate, Wizard's Hat, Golden key, Crypt key. For the last two, the unlock checks were read (cage: 1 key; crypt: 4 keys).
- Nothing was tested in the running game.

### Wrong, now corrected

| Item | Was | Now | Code |
|---|---|---|---|
| Ice Cube, Lightning Orb | freeze, stun and charm share 15 enemies at once | each enemy can be frozen / stunned at most 15 times | `Enemy.debuffCounts` is per enemy and per effect |
| Brass Knuckles | added to percentage bonuses | flat bonus, multiplied by percentage bonuses | writes the flat part (+20), not +24 |
| Ghost | 30 s before Duration | Duration counts twice (1.5x gives 67.5 s) | item, then `ItemProjectile.Set` |
| Bob (Dead) | 10 s x Duration | Duration counts twice (1.5x gives 22.5 s) | same |
| Joe's Dagger | only bosses resist execution | 8 ghost types resist too, but still give the Damage bonus | `canBeExecuted`, `DamageUtility.ApplyExecute` |
| Unstable Transfusion | bursts after 5 s without a new stack | a successful first roll resets the 5 s, even with no stack added | `AddDebuff` with 0 stacks |

### Made precise or completed

- Cactus: 15 m spike range added (raw disassembly).
- Anvil: the low rarity is Common; 1 stat half of the time, otherwise 2.
- Bloody Cleaver: 1 stack per HP that Lifesteal gives, only while HP or Overheal is not full.
- Big Bonk: 20x is of the hit's damage; "strong knockback" is 1.25x.
- Spicy Meatball, Grandma's Secret Tonic, Quin's Mask: 8 / 8 / 10 m is a hard limit, Size included.
- Dragonfire: clearer radius wording.
- Spiky Shield: missing in-game text filled in.
- Scarf: `DamageMultiplier` added to stats, evidence method corrected.

### Todo and unsure points

All todos are closed. Closed unsure points:
- Old Mask: 0.6% base elite chance is used as is.
- Beacon: the x1.5 map multiplier only exists on Graveyard, which has one stage, so extra shrines from Beacon never meet it.
- Slutty Cannon: no kill check, confirmed.
- Turbo Skates: n x min(extra speed, 0.4n), confirmed.
- Soul Harvester: listens to the event sent when an enemy is removed, so despawns count.

Still unsure: Borgar max amount 20 (no use found), Speed Boi player slowdown, Golden Ring's Shady Guy check, Weeb Headset (leftover code), and in-game texts (built from format strings, not seen in the running game).

### Remaining differences to bonk.wiki

The code supports our facts in every case.

| Item | bonk.wiki | Code |
|---|---|---|
| Unstable Transfusion | 35% | two rolls, 12.25% with 1 copy |
| Bloody Cleaver | 50% | two rolls, 25% with 1 copy |
| Phantom Shroud | 2 + 0.5n / 3 + 0.5n s | 2 + 0.5(n-1) / 3 + 0.5(n-1) s |
| Giant Fork | 4 + 0.15n | 4 + 0.15(n-1) |
| Energy Core | 4, +2 per extra copy | 5 + 2n (7 with 1 copy) |
| Sucky Magnet | 100 | 100 + 50n, every 15/n s |
| Big Bonk | up to 5 enemies | 20x on the target, 1x to all in radius; 5 is a limit on splashes per tick |
| Cactus | 2 spikes per copy | 1 + 2n |
| Borgar | 8% + 10 HP | whichever is higher: 8% or 8 + 2n |
| Beefy Ring | counts shield | counts current Overheal |
| Bob's Light | radius 50 + 10n | 25 + 5n m (collider radius is 0.5 x scale) |
| Moldy Gloves | 10 stacks per copy | always 10 |
| Electric Plug | 6 + 4n | 6 + 4(n-1) |
| Coward's Cloak | 2 stacks per copy | max 2; 2 + 0.5n s |
| Turbo Skates | cap +40% per copy | cap 0.4 x n squared |
| Golden Shield | 6 per copy | (6 + min(20, level / 5)) x n |
| Spicy Meatball, Grandma's Tonic, Quin's Mask | cap x Size | cap applies after Size |
| Lightning Orb | 8 radius | only a bounce range, and it has 0 bounces |
| Soul Harvester | no flat part | 1.75n x base damage - 9 |
| Beer | flat bonuses | percentage (additive) bonuses |
| Demonic Blade | crit condition not stated | crits only |

## Check of progression.json

Checked file: `checked/progression.json`. Same keys as the source. The source was not changed.

### What was checked

- Read in the code: all 21 passives, all 19 quest entries, the weapon rules, offers, shop, gold, silver, ranks, tiers and toggler.
- Weapons read in full: Shotgun, Corrupted Sword, Hero Sword, Scythe, Dexecutioner, Katana, Sniper Rifle, Dice, Blood Magic, Aegis, Space Noodle, Frostwalker, Aura, Axe, Black Hole, Poison Flask, Mines, Lightning Staff, Slutty Rocket, Chunkers.
- Weapons read in part: Dragon's Breath, Bananarang, Wireless Dagger, Tornado, Bow, Firestaff, Flamewalker, Bone, Revolver, Sword.
- Recomputed by script, no difference: rarity table, item weights, upgrade strength, chest prices, XP totals, tool prices, shop prices. All 26 tome values match the game data.

### Wrong facts, corrected

| Entry | Was | Now | Why |
|---|---|---|---|
| Frostwalker | Your Duration does not make the freeze longer | It does. Duration removed from the list of useless stats | `EnemyDebuff.GetTicks` multiplies every effect on enemies by the player's Duration |
| Poison Flask | Duration cannot go above 5 s | The 5 s cap applies first, then your Duration counts a second time | `GetPoisonDuration`, then `EnemyDebuff.GetTicks` |
| Plague, Flex | Poison 4 s, stun 3 s | Both x Duration | `EnemyDebuff.GetTicks` |
| Speed Demon | Keep running to get faster | Speed grows by itself, also while standing | `TickSpeedIncrease` has no movement check |
| Speed Demon, value per level | 0.75% damage at full speed | 0.56% at full running speed | The factor is 0.75 x speed / max speed, so 0.75% is only reached above max speed |
| Lock in | Steps of 2% | Changes below 2 percentage points are skipped | `Tick` |
| Corrupted Sword | A flying wave | The wave flies out behind you. Projectile Speed and half of bonus Size help it | `TryInit` turns the direction by 180 degrees |
| Dragon's Breath | Projectile Speed unknown | It makes the cone turn faster | `OnStatUpdate`, jump table read from the game binary (rotation speed = 1500 x stat) |
| Gold | No limit | Limit 2,147,483,647 | `PlayerInventory.ChangeGold` |
| XP | Level n costs ... | Reaching level n costs ... You start at level 0 | `XpUtility` |
| Silver | "other bonuses" | +1% per completed challenge | `ChallengesTracker.OnInventoryInitialized` |
| Offers | 1 in 3 owned, 2 in 3 new | Only if more than 3 options are left | `GetRandomUpgrades` |
| Challenge names | Hard, Harder, Hardest, "no weapons", "no items" | oh no, oh shit, what the fuck, Pacifist, Sticks and stones | Game text |

### Misleading lines, corrected

- "Duration cannot go above X" was removed where Duration does nothing: Blood Magic, Dexecutioner, Scythe, Lightning Staff, Katana, Shotgun, Slutty Rocket, Sniper Rifle, Sword, Corrupted Sword, Hero Sword.
- Useless stats added: Blood Magic, Dexecutioner, Scythe (Projectile Bounces, Projectile Speed, Duration), Lightning Staff (Projectile Speed, Duration), Dice (Projectile Bounces).
- The shop line with internal quest names was merged into the line with the needed quest counts.

### Added, proven in code

- Upgrade values are rounded to 2 decimals. A new tome gives exactly its Common value.
- Shotgun cone about 70 degrees, Dragon's Breath about 60 degrees. The code value (35 and 30) is the angle from the middle, because the test spheres grow with the tangent of that angle.
- Shotgun and Sniper Rifle can be aimed by hand.
- Extra terms of the chest price, Turbo Mode, win conditions of AFK Gaming and Crypt Escape, miniboss and swarm times of the Graveyard.
- Weapon rule: Duration lengthens every effect on enemies, rounded to half seconds.

### Wording

Stat names follow the game: Projectile Count, Projectile Bounces, Movement Speed, XP Gain, Gold Gain, Silver Gain, Powerup Multiplier, Elite Spawn Increase. The lines "These stats do nothing for it: ..." use the new names too. Code that matches the old names must be adapted.

### Weapon upgrades with modifyType Flat

`WeaponData.Init` sets the base values and `WeaponBase.UpdateStat` computes (base + flat) x (1 + percent) x multipliers.

| Site shows | Right? | Note |
|---|---|---|
| Duration "+0.4 s", "+1 s" | Yes | Base is in seconds (Mines 4 s, Poison Flask 3 s). Your Duration is applied afterwards |
| Projectile Speed "+2", "+4", "+0.2", "+0.35" | Yes | Plain number in the weapon's own unit, never percent. Compare with the base: Poison Flask 16, Hero and Corrupted Sword 30, Bone 0.35, Dice 0.6, Chunkers 1.5. So Bone +0.2 is +57% of its base |
| Size "+15%" (Bow, +0.15) | Yes | Base is 1 |

The game itself prints Duration with "s" and Projectile Speed as a plain number (`StatUtility.GetWeaponModificationString`).

### Differences to bonk.wiki

| Topic | bonk.wiki | Code | Right |
|---|---|---|---|
| Frostwalker freeze with Duration | Longer | Longer | bonk.wiki (source file was wrong) |
| Luck per pot | 0.5 / 0.75 / 1% | 0.25 / 0.5 / 0.75% | Our file |
| Gamba and Chaos Tome | 18 stats, no Luck, XP or Gold | 27 stats, with these | Our file |
| Plague radius | +0.05 per level, max 12 | 4 x Size, the constants are unused | Our file |
| Speed Demon | 0.7% per level | 0.75% before the speed factor | Our file |
| Enduring | 0.7% Size, max +300% | 0.75%, damage max x3 | Our file |
| Bullseye cooldown | -4% per level | -0.04 s per level | Our file |
| Lock in | Up to +1% per level | Missing share x (100% + 1% per level) | Our file |
| Shotgun | +1 blast per Quantity | Always 2 blasts, 25% stronger each | Our file |
| Dice Crit Chance | Up to 100 times a minute | At most 36 a minute (1.67 s) | Our file |
| Duration on Corrupted and Hero Sword | Wave flies further | Wave always 0.3 s | Our file |
| Projectile Speed on Axe and Black Hole | Useful | Not used | Our file |
| Projectile Speed on Dragon's Breath | No effect | Cone turns faster | Our corrected file |
| Hero Sword upgrades | None listed | Size, Damage, Projectile Count, Projectile Speed | Our file |
| First level-up | Level 1 to 2 costs 7 XP | Level 0 to 1 costs 7 XP | Our file |

### Still unsure

- Which boss attacks count as boss damage for Flex.
- Real hit size of bullets, arrows and daggers.
- Starting radius of Aura and Frostwalker.
- The base values of the Chaos stats agree with bonk.wiki. The number of each stat was not traced one by one in the code.

## Check of mechanics.json and interactables.json (1.0.69)

34 entries edited; the rest is wording. "Code" = method reread in the listing (asm where the listing was unclear).

### Wrong facts corrected
1. **Base damage is 8 + character level, not a fixed 8** (MyPlayer.OnLevelUp, CalculateBaseDamage). Burn = 0.85 x (8 + level) x Damage per second, Bloodmark = 0.75 x (8 + level) x Damage per stack. The old text gave 6.8 and 6. The item files already have it right.
2. **Red Ghosts were reversed** (KillEnemyTrigger.OnTriggerEnter, checked in asm). Nuke and Graveyard lamp explosion always kill them. The Bob's Lantern item is the one with a 33% chance, else 4% of max HP (matches items_b.json).
3. **Target enemy count** (StageSummoner.GetNumTargetEnemies). "Stage progress" is stage timer / MapData.stageDuration, which is 600 on every map. So the ramp always takes 10 minutes: 205 at 10:00, only 185 at the end of a 9:00 stage and 165 at the end of an 8:00 stage; on the Graveyard it is full 6 minutes early.
   **The note "stageDuration is not used by the game" is therefore not correct**: it is read here (offset 0xA4 on currentMap). Stage length itself does come from StageTimeline.stageTime (10/9/8, Graveyard 16), and all stage lengths and events in the facts match that.
4. **Luck does not affect Shady Guy or Microwave rarity.** Both Start methods pass Luck 0. The text said Luck improves it. (Items inside the Shady Guy still use half your Luck.)
5. **Boss Curse** also adds a boss to every miniboss event and +16% HP per curse (EventMiniboss, SpawnStageBoss, SpawnBoss). The text only named the stage boss.
6. **Key** is n / (n + 10), not 10% per copy (ItemKey.OnInitOrAmountChanged).
7. **Big Bob's speed never scales** (EnemyStats.GetSpeed skips him). Added as exception to the speed formula.
8. Charge Shrine Epic chance at 50% Luck is 3.7% (3.748), not 3.8%.
9. Freeze: Ice Crystal does not use 3 seconds (2.5 + 0.1 per copy, max 6; from the checked item file).
10. XP: every enemy is worth 1 XP (all EnemyData), elites 10. The text suggested different values per enemy.

Wording: removed "flagged", "proc coefficient", "physics tick", "1e+10", "chest price stat" and similar. Added missing Enemy speed / Enemy damage factors to the formulas. "Graveyard has no stage bonus" moved from unsure to facts (it is stage index 0).

### Checked by script, no difference
- Enemy table: all 51 rows against EnemyData (HP, damage, speed, cost, earliest time, flying, elite, execute, poison, knockback resistance, maps).
- Charge Shrine: list of 28 stats against the code; common values against bonk.wiki's table; rarity steps 1.2 / 1.4 / 1.6 / 2.
- Balance offers: the 25 stats against the list in code, x2 / x0.5 read in code.
- Stage timelines: length, events, swarm enemies, miniboss lists, bosses against StageData.
- Luck tables recomputed from the weights. The weights come from bonk.wiki; the formula was read in code.

### Confirmed by reading code
Armor, evasion, boss armor share, crit levels, damage order, Aegis, shield without carry-over, shield recharge, overheal, lifesteal, regen, healing, fall damage, stat formula, enemy HP / damage / speed / knockback scaling, tier factors, swarm growth, elite chance and pool, miniboss 3x / 9x / 20x / 40x, enemy caps, target count, credits, spawn interval, ghost order, freeze (30% speed), stun (velocity 0), freeze and stun limit, poison, burn, bloodmark, execute, player poison / bleed / slow / freeze, the timed powerups and the Nuke, drop chance of powerups and chests, chest price, free chests, Charge Shrine timing, Greed Shrine, Balance, Moai, Shady Guy, Microwave, Challenge shrine, pots, gravestones, coffins, Bush, Bandit, Desert graves, Skeleton King, frogs, tumbleweed, lamp armor, crypt overtime, banana spawn.

### Remaining differences to bonk.wiki
| Topic | Facts | bonk.wiki | Right |
|---|---|---|---|
| Nuke | reaches 75 | radius 150 | Facts. 150 is the size; the collider radius is 0.5, so the reach is 75 |
| Pot Luck | 0.25 / 0.5 / 0.75% | 0.5 / 0.75 / 1% | Facts. 0.005 x (0.5 + 0.5 x stage index), index starts at 0 |
| Microwave price | 34% of chest price | full chest price | Facts (GetPrice) |
| Banana | all 3 maps | Forest | Facts. SpawnOther has no map check |
| Frogs | Forest, HP 20 x (25 + level) | "Any" map, 1,000 HP | Facts |
| Final swarm target | (50 + 2.5 per second) x multiplier | 2.5 per second, no 50 | Facts |
| Greed Shrine | at least 25 gold | no minimum named | Facts |
| Max speed, swarm speed, crypt speed bonus | given | not mentioned | Facts |
| Miniboss HP 3x to 40x | given | not mentioned | Facts |
| Spooky Steve | crypt overtime | "not traced" | Facts |
| Rage | also 2x attack speed | damage only | Facts |
| Balance Shrine name | Shrine of Balance | also "Bald Heads" | Name only |
| Greater Ghost / Medium Scorpion | Black Ghost / Big Scorpion | internal names | Facts use the game text |

### Not reread, taken from the first reading
Crypt seconds per room, rail and climb speeds, sandstorm times, tornado count, fall immunity by character names, final boss weapon steal, Old Mask tile, map tile sizes, Magnet, unlock lists. The constants I saw for lamps, lava, sandstorm length and tumbleweed interval match.

### Still unsure
Final boss pylon healing (0.023 x max HP per minute x a pylon count, all or active), Beacon heal amount, first 6 chests on a new save, whether Boss Curses reset per stage (no reset line found; wiki's runs suggest they do), tornado lift, tumbleweed silver amount, whether Spooky Steve can really be killed, unused nuke protection setting, unused armor penetration function.
