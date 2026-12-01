# Seasons 67–88 final balance audit

Reviewed November 22, 2026 against the [RoyaleAPI final-balance archive](https://royaleapi.com/blog/tags/balance?lang=en). Scope: all 22 requested seasons, 26 final/bonus/mid-season reports, two linked rework guides, and 34 original official reports. All 570 imported quotations still occur in the freshly retrieved primary sources. Original history, canonical database observations and card identities remain intact.

The public correction ledger is [history-season-reviews.js](history-season-reviews.js). Each imported change has an exact expected form ID, stat, before/after pair and unit, the original quote, the refreshed primary hash, and its reviewed presentation. Secondary table coordinates/quotes and normalization controls are retained where used. The overlay refuses changed inputs and is idempotent. 48 supplemental/relocated rows include the missing July bonus maintenance, May Goblin Hut details, September Log fix, launch adjustments, final August additions, and explicit derived DPS/area breakdowns.

## S67/S68 owner follow-up (November 23, 2026)

The January7 P.E.K.K.A Evolution rework now shows small0–990, medium991–1989, and large1990+ defeated-troop maximum HP at Level11. P.E.K.K.A and S68 Royal Chef use two-card widths on layouts with at least two tracks. Chef minimum18→24seconds and maximum30→40seconds are separate nerfs, ordered together. January30 P.E.K.K.A duplicate rows are hidden; the Rune Giant nerf is presented once in February4 S68 BC per the owner, with original January30 provenance retained. Its projectile rule explicitly names Firecracker/Hunter; its attached-component rule names Ram Rider’s Rider, Goblin Machine’s Rocket and Goblin Giant’s Spear Goblins, including source-named Evolutions. Fire Spirit/Furnace and Musketeer/Three Musketeers show grouped affected-card icons instead of duplicated BC entries. The now-empty January30 entry is omitted from all visible navigation and groups.

## Season coverage

| Season | Imported updates / changes | Supplemental rows | Final reference |
| --- | --- | --- | --- |
| S67 | 3 / 40 | 0 | [RoyaleAPI](https://royaleapi.com/blog/season-67-balance-final-january-2025) |
| S68 | 2 / 18 | 3 | [RoyaleAPI](https://royaleapi.com/blog/season-68-balance-final-february-2025) |
| S69 | 1 / 12 | 1 | [RoyaleAPI](https://royaleapi.com/blog/season-69-balance-final-march-2025) |
| S70 | 2 / 24 | 2 | [RoyaleAPI](https://royaleapi.com/blog/season-70-balance-final-april-2025) |
| S71 | 1 / 12 | 5 | [RoyaleAPI](https://royaleapi.com/blog/season-71-balance-2025-may) |
| S72 | 1 / 16 | 0 | [RoyaleAPI](https://royaleapi.com/blog/season-72-balance-june-2025) |
| S73 | 2 / 19 | 4 | [RoyaleAPI](https://royaleapi.com/blog/season-73-balance-final-july-2025) |
| S74 | 3 / 38 | 1 | [RoyaleAPI](https://royaleapi.com/blog/season-74-balance-final-august-2025) |
| S75 | 2 / 14 | 1 | [RoyaleAPI](https://royaleapi.com/blog/season-75-balance-final-september-2025) |
| S76 | 3 / 42 | 1 | [RoyaleAPI](https://royaleapi.com/blog/season-76-balance-final-october-2025) |
| S77 | 1 / 14 | 8 | [RoyaleAPI](https://royaleapi.com/blog/season-77-balance-final-november-2025) |
| S78 | 3 / 25 | 0 | [RoyaleAPI](https://royaleapi.com/blog/season-78-balance-final-december-2025) |
| S79 | 1 / 18 | 0 | [RoyaleAPI](https://royaleapi.com/blog/season-79-balance-final-january-2026) |
| S80 | 2 / 18 | 1 | [RoyaleAPI](https://royaleapi.com/blog/season-80-balance-final-february-2026) |
| S81 | 3 / 29 | 4 | [RoyaleAPI](https://royaleapi.com/blog/season-81-balance-final-march-2026) |
| S82 | 1 / 18 | 0 | [RoyaleAPI](https://royaleapi.com/blog/season-82-balance-final-april-2026) |
| S83 | 1 / 18 | 0 | [RoyaleAPI](https://royaleapi.com/blog/season-83-balance-final-may-2026) |
| S84 | 1 / 31 | 0 | [RoyaleAPI](https://royaleapi.com/blog/season-84-balance-final-june-2026) |
| S85 | 1 / 17 | 0 | [RoyaleAPI](https://royaleapi.com/blog/season-85-balance-final-july-2026) |
| S86 | 2 / 87 | 11 | [RoyaleAPI](https://royaleapi.com/blog/season-86-balance-final-august-2026) |
| S87 | 2 / 27 | 6 | [RoyaleAPI](https://royaleapi.com/blog/season-87-balance-final-september-2026) |
| S88 | 2 / 33 | 0 | [RoyaleAPI](https://royaleapi.com/blog/season-88-balance-final-october-2026) |

## Resolution rules and material findings

- Isolate every stat's quote. Calculate a percentage from its own displayed pair when the quoted percentage is unrelated or mathematically inconsistent. Distinguish seconds per attack from attacks per second; switch between reciprocal timing/rate presentations using the clock button. Percentages of a bonus/slowdown and percentages of the full speed multiplier are different quantities.
- Explicit primary final values prevail over conflicting secondary endpoints. Both remain visible/recoverable. S67 Recruits273→266 vs Royal273→276; S68 Chef threshold20→33% vs20→30%; S73 Boss Bandit cooldown0→3s vs0→5s; S74 Witch56→76 vs56→66; S84 Rocket371→342 vs371→343; S85 Miner49→39 vs48→40; S86 Spirits230→215 vs230→217. The last three spirit records remain raw but share one visible source-linked row.
- Other source distinctions: S67 Mighty Miner2.25s is rounded to2.3s by Royal; S68 Chef official minimum18→24s conflicts with Royal24→30s. S85 Royal accidentally places Hero Knight's shield row under Hero Balloon; explicit official identity wins. S88 Monk official0.93s is rounded to0.9s by Royal. October19 Skeleton spread0.4→0.5tiles is retained as **spread**, with Royal's radius0.53→0.66tiles documented separately.
- Correct source errors: S67 Spear Goblins3→4seconds becomes0.3→0.4seconds; S76 Berserker's table says Damage above reciprocal attack intervals; S86 Void damage cells incorrectly say Hits/Second; S86 Rune Giant2662→2816 is+5.8%, despite Royal's−30% label. The old S86 Battle Healer148→204 /1.5→1.6 proposal is excluded: final148→268 /1.5→2 is used.
- Date handling: June2025 moves from June2 publication placement to June3 live report; July2025 from July7 to July8. February4, March4, May5 and August4 are confirmed by live final reports. January7 remains publication placement because January8 was only tentative. April9 remains publication placement because Royal incorrectly repeats March4 in the April intro. Explicit official September2, April6, August4 and October6 deployment subsections take precedence over secondary season-start/publication dates. July10 bonus report says maintenance happened recently; exact deployment day stays unknown.
- Named upcoming-season client updates retain their calendar dates but group with their content season: March31→S70, June28→S73, September25→S76, November21/26→S78 and the February23 March client update→S81. The separate February23 balance maintenance stays S80.
- Explicitly named shared forms/units use grouped icons. Differing Base/Evolution Mortar intervals stay separate. Shared Goblins/Barbarians/Spirits changes do not become their spawner's own damage/HP. Later Hero forms are not projected into old patches. Duplicate raw rows stay retained.
- Cast totals, ongoing DPS, aggregate health pools and pre-release/uncertain launch adjustments cannot become ordinary one-hit attacks. S70 Executioner, S71 Witch and S81 Magic Archer reported launch adjustments remain preview evidence with no independently confirmed effective day; they cannot enter combat anchors/current supplemental facts.

## Level 11 evidence and limits

The user's Level11-only display rule remains enforced. No current screenshot is used to backfill an older patch. Unknown absolute values stay hidden while relative changes/mechanics remain available.

The ledger distinguishes explicit official Level11 statements from **inferred report normalization** corroborated by independently dated controls. The latter is an inference about a particular final table's normalization, never a claim that every report explicitly labels Level11. Controls include the previously reviewed, explicitly Level11 P.E.K.K.A healing, Cannon barrage, Tesla pulse, Dagger Duchess, Goblin Machine, Goblinstein, and Archers Power Shot release chains. Pinned March2023 game tables reproduce Electro Wizard110 per bolt (91×121%, floored), Log290 normal/58tower (240×121%, floored;20%), MiniPEKKA1361HP, Battle Healer1717HP (810×212%, floored), Witch838HP (524×160%, floored), and Phoenix1052HP/217damage and80% hatchling842/174. Links/arithmetic are retained in the previous verification ledger and each new proof.

S80 P.E.K.K.A healing409/778/1477→430/819/1551 is retained in the expected raw pair but displayed as the corroborated Level11 final160/304/577→168/320/606, not as the raw source level. S83 official raw Giant Skeleton1413→1313 and bombs209→269 /418→269 conflict with its article-wide Level11 annotation: the corroborated final table gives3617→3361,535→688,1070→688. Flooring raw×256% reproduces every endpoint. Electro Giant reflected50→38 similarly corresponds to128→97. This arithmetic explains these specific pairs; it is not a blanket rarity-scaling rule.

Further component proofs: Cannon Cart combined1648 is824shield+824body before its1730 single-pool rework. Goblin Curse September30→35DPS and6→10towerDPS match Royal totals180→210 and36→60 over6seconds. Vines134DPS matches the corroborated October before-total335 over2.5seconds. Goblin Machine's separately listed150→176DPS is retained with source rounding, distinct from135→212damage and0.9→1.2seconds.

Furnace's896→727HP is directly anchored by [the release screenshot](https://cdns3.royaleapi.com/static/img/blog/2025-07-season-74/furnace/v1-67015b5b/furnace-a-288-3.jpg), which explicitly shows Level11 / Showing Challenge Levels and896HP; its SHA256 is retained in the row proof.

Two imported numerical pairs still lack defensible normalization: February23,2026 Hero Wizard Tornado Crown Tower120→43; December1,2025 Lava Pup217→215 (the prose discusses a Level16 interaction, without establishing the pair's level). Their absolute values are hidden and relative changes shown.

## Complete reconciliation

Rows below describe displayed values; the machine ledger retains all original values and quotations. Hidden duplicate rows are marked. Preview rows are excluded from combat comparisons.

| Placement | Card / form | Stat | Before | After | Unit | Review / level |
| --- | --- | --- | --- | --- | --- | --- |
| 2025-01-07 (reported) | Archer Queen / base | Cloaking Cape Cooldown | 15 | 17 | seconds | Level-independent |
| 2025-01-07 (reported) | Cannon Cart / base | Moving Cart · Shield Hitpoints | 892 | 824 | hp | Lv11 / level-independent |
| 2025-01-07 (reported) | Cannon Cart / base | Stationary Cannon · Hitpoints | 820 | 824 | hp | Lv11 / level-independent |
| 2025-01-07 (reported) | Fisherman / base | Slow Duration from Anchor | 2.5 | 1.5 | seconds | Level-independent |
| 2025-01-07 (reported) | Goblinstein / base | Doctor Hitpoints | 885 | 721 | hp | Lv11 / level-independent |
| 2025-01-07 (reported) | Ram Rider / base | Hitpoints | 1767 | 1696 | hp | Lv11 / level-independent |
| 2025-01-07 (reported) | Spear Goblins / base | First Hit Time | 0.3 | 0.4 | seconds | Level-independent |
| 2025-01-07 (reported) | Bomber / evolution | Repeated Damage from One Attack | Could hit same enemy twice | Cannot hit same enemy twice | mechanic | Level-independent |
| 2025-01-07 (reported) | Electro Dragon / evolution | Extra Chain Damage | 192 | 128 | damage | Lv11 / level-independent |
| 2025-01-07 (reported) | Goblin Barrel / evolution | Decoy Barrel Indicator | Identical appearance | Additional visual indicator | mechanic | Level-independent |
| 2025-01-07 (reported) | Ice Spirit / evolution | Ice Blasts | 3 | 2 | count | Level-independent |
| 2025-01-07 (reported) | Ice Spirit / evolution | Ice Blast Damage | 110 | 163 | damage | Lv11 / level-independent |
| 2025-01-07 (reported) | Skeletons / evolution | Skeletons on Deploy | 4 | 3 | count | Level-independent |
| 2025-01-07 (reported) | P.E.K.K.A / evolution | Heal per Death | Fixed amount | Scales with defeated troop HP | mechanic | Level-independent |
| 2025-01-07 (reported) | P.E.K.K.A / evolution | Heal Small (Level 11) | 282 | 142 | healing | Lv11 / level-independent |
| 2025-01-07 (reported) | P.E.K.K.A / evolution | Heal Medium (Level 11) | 282 | 282 | healing | Lv11 / level-independent |
| 2025-01-07 (reported) | P.E.K.K.A / evolution | Heal Large (Level 11) | 282 | 565 | healing | Lv11 / level-independent |
| 2025-01-07 (reported) | Royal Recruits / evolution | Charge Range | 1.5 | 2 | tiles | Level-independent |
| 2025-01-07 (reported) | Royal Recruits / evolution | Charge Damage | 273 | 266 | damage | Conflict recorded; Lv11 / level-independent |
| 2025-01-07 (reported) | Dark Prince / base | Charge Range | 3.5 | 3 | tiles | Level-independent |
| 2025-01-07 (reported) | Baby Dragon / base | Attack Splash Radius | 1.2 | 1.5 | tiles | Level-independent |
| 2025-01-07 (reported) | Witch / base | Attack Splash Radius | 1 | 1.5 | tiles | Level-independent |
| 2025-01-07 (reported) | Electro Giant / base | Sight Clipping | 0 | 2 | tiles | Level-independent |
| 2025-01-07 (reported) | Goblin Demolisher / base | Fuse Lifetime after 50% HP | 7 | 8 | seconds | Level-independent |
| 2025-01-07 (reported) | Goblin Machine / base | Damage | 135 | 212 | damage | Lv11 / level-independent |
| 2025-01-07 (reported) | Goblin Machine / base | Hit Time | 0.9 | 1.2 | seconds | Level-independent |
| 2025-01-07 (reported) | Goblin Machine / base | Damage per Second | 150 | 176 | dps | Lv11 / level-independent |
| 2025-01-07 (reported) | Mighty Miner / base | Damage Increase Time | 2.25 | 2 | seconds | Conflict recorded; Level-independent |
| 2025-01-07 (reported) | Mini P.E.K.K.A / base | Damage | 720 | 754 | damage | Lv11 / level-independent |
| 2025-01-07 (reported) | Cannon / evolution | Barrage Damage | 320 | 353 | damage | Lv11 / level-independent |
| 2025-01-07 (reported) | Wall Breakers / evolution | Death Damage to Troops and Buildings | 195 | 292 | damage | Lv11 / level-independent |
| 2025-01-07 (reported) | Dagger Duchess / base | Projectile Speed | 600 | 1000 | source units | Level-independent |
| 2025-01-07 (reported) | Lumberjack / base | Rage Duration | 6 | 5.5 | seconds | Level-independent |
| 2025-01-07 (reported) | Lumberjack / base | Damage | 242 | 256 | damage | Lv11 / level-independent |
| 2025-01-21 (reported) | Rune Giant / base | Enchantment after Destruction | Ends on destruction | Persists after destruction | mechanic | Level-independent |
| 2025-01-30 | Rune Giant / base | Enchantment Projectile Damage | Full bonus per projectile | Bonus divided among projectiles | mechanic | Grouped duplicate; Level-independent |
| 2025-01-30 | Rune Giant / base | Enchantment on Attached Troops | Applied | No longer applied | mechanic | Grouped duplicate; Level-independent |
| 2025-01-30 | P.E.K.K.A / evolution | Heal Small (Level 11) | 282 | 142 | healing | Grouped duplicate; Lv11 / level-independent |
| 2025-01-30 | P.E.K.K.A / evolution | Heal Medium (Level 11) | 282 | 282 | healing | Grouped duplicate; Lv11 / level-independent |
| 2025-01-30 | P.E.K.K.A / evolution | Heal Large (Level 11) | 282 | 565 | healing | Grouped duplicate; Lv11 / level-independent |
| 2025-02-04 | Dart Goblin / base | Ranged Damage | 142 | 135 | damage | Lv11 / level-independent |
| 2025-02-04 | Goblinstein / base | Monster Hitpoints | 2598 | 2393 | hp | Lv11 / level-independent |
| 2025-02-04 | P.E.K.K.A / base | Range | 1.6 | 1.2 | tiles | Level-independent |
| 2025-02-04 | Lava Hound / base | Lava Pups Damage | 90 | 84 | damage | Lv11 / level-independent |
| 2025-02-04 | Goblin Giant / evolution | Goblin Spawn Speed | 1.5 | 1.8 | seconds | Level-independent |
| 2025-02-04 | Royal Chef / base | Minimum Cooking Time | 18 | 24 | seconds | Conflict recorded; Level-independent |
| 2025-02-04 | Royal Chef / base | Hit Time | 0.9 | 1 | seconds | Level-independent |
| 2025-02-04 | Royal Chef / base | Buff Threshold | 20 | 33 | percent | Conflict recorded; Level-independent |
| 2025-02-04 | Royal Chef / base | Cooking after Tower Destruction | Previous cooking speed | Cooks slower | mechanic | Level-independent |
| 2025-02-04 | Fire Spirit / base | Range | 2 | 2.5 | tiles | Level-independent |
| 2025-02-04 | Furnace / base | Spawned Fire Spirit · Range | 2 | 2.5 | tiles | Grouped duplicate; Level-independent |
| 2025-02-04 | Musketeer / base | First Hit Time | 0.8 | 0.7 | seconds | Level-independent |
| 2025-02-04 | Three Musketeers / base | First Hit Time | 0.8 | 0.7 | seconds | Grouped duplicate; Level-independent |
| 2025-02-04 | Giant Snowball / evolution | Roll Distance | 4 | 4.5 | tiles | Level-independent |
| 2025-02-04 | Lumberjack / evolution | Instant Destruction by Spells | Possible | Fixed | mechanic | Level-independent |
| 2025-02-04 | Royal Chef / base | Maximum Cooking Time | 30 | 40 | seconds | Level-independent |
| 2025-02-04 | Rune Giant / base | Enchantment Projectile Damage | Full bonus per projectile | Bonus divided among projectiles | mechanic | Level-independent |
| 2025-02-04 | Rune Giant / base | Enchantment on Attached Troops | Applied | No longer applied | mechanic | Level-independent |
| 2025-02-11 (reported) | Berserker / base | Hit Time | 0.6 | 0.5 | seconds | Level-independent |
| 2025-02-11 (reported) | Berserker / base | Damage per Second | Previous DPS | +20% (absolute values unspecified) | relative | Level-independent |
| 2025-02-11 (reported) | Lumberjack / evolution | Ghost Lifetime Extension by Rage | Possible | Disabled | mechanic | Level-independent |
| 2025-03-04 | Arrows / base | Radius | 4 | 3.5 | tiles | Level-independent |
| 2025-03-04 | The Log / base | Crown Tower Damage | 58 | 44 | damage | Lv11 / level-independent |
| 2025-03-04 | Cannon / base | Hit Time | 0.9 | 1 | seconds | Level-independent |
| 2025-03-04 | Rage / base | Rage Duration after Leaving Area | 2 | 1 | seconds | Level-independent |
| 2025-03-04 | Rune Giant / base | Hitpoints | 2803 | 2508 | hp | Lv11 / level-independent |
| 2025-03-04 | Rune Giant / base | Enchantment Linger Duration | Indefinite | 5 seconds | duration | Level-independent |
| 2025-03-04 | Electro Wizard / base | Damage per Bolt | 110 | 116 | damage | Lv11 / level-independent |
| 2025-03-04 | Giant Snowball / evolution | Slowdown Duration | 3 | 4 | seconds | Level-independent |
| 2025-03-04 | Royal Chef / base | Minimum Cooking Time | 24 | 21 | seconds | Level-independent |
| 2025-03-04 | Princess / base | Deploy Time | 1 | 1.2 | seconds | Level-independent |
| 2025-03-04 | Princess / base | First Hit Time | 0.5 | 0.3 | seconds | Level-independent |
| 2025-03-04 | Void / base | Strike Interval | 1.3 | 1 | seconds | Level-independent |
| 2025-03-04 | Royal Chef / base | Maximum Cooking Time | 40 | 35 | seconds | Level-independent |
| 2025-03-31 (reported) | Executioner / base | Rage Attack Speed | Not increased | Now increased | mechanic | Level-independent |
| 2025-03-31 (reported) | Ram Rider / base | Rage Attack Speed | Not increased | Now increased | mechanic | Level-independent |
| 2025-03-31 (reported) | Hunter / evolution | Net Capture | Could fail | Capture corrected | mechanic | Level-independent |
| 2025-03-31 (reported) | Hunter / evolution | Air Troop Grounding | Could fail | Grounding corrected | mechanic | Level-independent |
| 2025-03-31 (reported) | Mega Knight / evolution | Knockback across River | Could allow river crossing | Fixed | mechanic | Level-independent |
| 2025-03-31 (reported) | Mega Knight / evolution | Electro Giant Knockback | Could fail | Fixed | mechanic | Level-independent |
| 2025-03-31 (reported) | Rune Giant / base | Enchanting while Captured | Possible | Disabled while captured by Evolved Goblin Cage | mechanic | Level-independent |
| 2025-03-31 (reported) | Rune Giant / base | Enchantment Issues | Unspecified issues | Fixed (details unspecified) | mechanic | Level-independent |
| 2025-03-31 (reported) | Monk / base | Pensive Protection Issues | Unspecified issues | Fixed (details unspecified) | mechanic | Level-independent |
| 2025-03-31 (reported) | Royal Chef / base | Pancake Buff Spawn Interaction | Could prevent troop spawning | Fixed | mechanic | Level-independent |
| 2025-03-31 (reported) | Royal Chef / base | Pancake Targets | Could miss dashing or underground targets | Now hits dashing units and underground Mighty Miner | mechanic | Level-independent |
| 2025-03-31 (reported) | Electro Dragon / evolution | Enchantment Trigger | Every third lightning bounce | Every third attack | mechanic | Level-independent |
| 2025-04-09 (reported) | Tornado / base | Damage | 168 | 84 | damage | Lv11 / level-independent |
| 2025-04-09 (reported) | Rage / base | Damage | 192 | 148 | damage | Lv11 / level-independent |
| 2025-04-09 (reported) | Goblinstein / base | Monster Hitpoints | 2393 | 2304 | hp | Lv11 / level-independent |
| 2025-04-09 (reported) | Dagger Duchess / base | Damage | 112 | 107 | damage | Lv11 / level-independent |
| 2025-04-09 (reported) | Goblin Gang / base | Goblins First Hit Speed | 0.4 | 0.6 | seconds | Level-independent |
| 2025-04-09 (reported) | Berserker / base | Hitpoints | 832 | 896 | hp | Lv11 / level-independent |
| 2025-04-09 (reported) | Suspicious Bush / base | Bush Goblin Damage | 227 | 256 | damage | Lv11 / level-independent |
| 2025-04-09 (reported) | Tesla / evolution | Pulse Damage | 148 | 174 | damage | Lv11 / level-independent |
| 2025-04-09 (reported) | Lumberjack / evolution | Cycles | 1 | 2 | count | Level-independent |
| 2025-04-09 (reported) | Lumberjack / evolution | Ghost Damage | 192 | 256 | damage | Lv11 / level-independent |
| 2025-04-09 (reported) | Goblins / base | First Hit Time | 0.4 | 0.6 | seconds | Level-independent |
| 2025-04-09 (reported) | Goblins / base | Deploy Time | 1.2 | 1 | seconds | Level-independent |
| 2025-04-09 (reported) | Executioner / evolution | Ability Knockback | 2 | 1.5 | tiles | Preview; Level-independent |
| 2025-04-09 (reported) | Executioner / evolution | Ability Damage | 337 | 294 | damage | Preview; Lv11 / level-independent |
| 2025-05-05 | Guards / base | Damage | 122 | 117 | damage | Lv11 / level-independent |
| 2025-05-05 | Cannon / evolution | Barrage Radius | 2.5 | 2 | tiles | Level-independent |
| 2025-05-05 | Witch / evolution | Heal per Skeleton | 109 | 73 | healing | Preview; Lv11 / level-independent |
| 2025-05-05 | Witch / evolution | Max Hitpoints | 1090 | 1048 | hp | Preview; Lv11 / level-independent |
| 2025-05-05 | P.E.K.K.A / evolution | Heal Small (Level 11) | 142 | 160 | healing | Lv11 / level-independent |
| 2025-05-05 | P.E.K.K.A / evolution | Heal Medium (Level 11) | 282 | 304 | healing | Lv11 / level-independent |
| 2025-05-05 | P.E.K.K.A / evolution | Heal Large (Level 11) | 565 | 577 | healing | Lv11 / level-independent |
| 2025-05-05 | Royal Chef / base | Hitpoints | 2703 | 2921 | hp | Lv11 / level-independent |
| 2025-05-05 | Cannon Cart / base | Combined Hitpoints | 1648 | 1730 | hp | Lv11 / level-independent |
| 2025-05-05 | Cannon Cart / base | Health Structure | Separate shield and HP | Combined HP; building at 50% HP | mechanic | Level-independent |
| 2025-05-05 | Golden Knight / base | Dashing Dash Direction | Forward only | Can also dash backwards | mechanic | Level-independent |
| 2025-05-05 | Goblin Hut / base | Spawn Trigger | Previous passive spawning | Spawns when enemy troops approach | mechanic | Level-independent |
| 2025-05-05 | Goblin Hut / base | Hitpoints | 847 | 1305 | hp | Lv11 / level-independent |
| 2025-05-05 | Goblin Hut / base | Spawn Interval | 11 | 1.7 | seconds | Level-independent |
| 2025-05-05 | Goblin Hut / base | Lifetime | 29 | 30 | seconds | Level-independent |
| 2025-05-05 | Goblin Hut / base | Activation Range | — | 6 | tiles | Level-independent |
| 2025-05-05 | Witch / evolution | Overheal Limit | 130 | 125 | percent | Preview; Level-independent |
| 2025-06-03 | Boss Bandit / base | Hitpoints | 2803 | 2721 | hp | Lv11 / level-independent |
| 2025-06-03 | Goblin Hut / base | Hitpoints | 1305 | 1228 | hp | Lv11 / level-independent |
| 2025-06-03 | Goblin Hut / base | Spawn Speed | 1.7 | 1.8 | seconds | Level-independent |
| 2025-06-03 | Lightning / base | Crown Tower Damage | 318 | 286 | damage | Lv11 / level-independent |
| 2025-06-03 | Ice Spirit / evolution | Ice Blast Damage | 163 | 110 | damage | Lv11 / level-independent |
| 2025-06-03 | Witch / evolution | Heal per Skeleton | 73 | 64 | healing | Lv11 / level-independent |
| 2025-06-03 | Cannon Cart / base | Hitpoints | 1730 | 1809 | hp | Lv11 / level-independent |
| 2025-06-03 | Goblin Demolisher / base | Fuse Lifetime after 50% HP | 8 | 10 | seconds | Level-independent |
| 2025-06-03 | Little Prince / base | Guardian Damage | 199 | 202 | damage | Lv11 / level-independent |
| 2025-06-03 | Little Prince / base | Ability Damage | 207 | 230 | damage | Lv11 / level-independent |
| 2025-06-03 | Rune Giant / base | Hitpoints | 2508 | 2662 | hp | Lv11 / level-independent |
| 2025-06-03 | Wizard / evolution | Explosion Damage | 230 | 281 | damage | Lv11 / level-independent |
| 2025-06-03 | Hunter / evolution | Net Duration | 4 | 3 | seconds | Level-independent |
| 2025-06-03 | Hunter / evolution | Net Cooldown | 4 | 5 | seconds | Level-independent |
| 2025-06-03 | Hunter / evolution | First Hit Time | 0.8 | 0.7 | seconds | Level-independent |
| 2025-06-03 | Hunter / base | First Hit Time | 0.8 | 0.7 | seconds | Level-independent |
| 2025-06-28 (reported) | Fisherman / base | Hook on Jumping Mega Knight | Could not grab | Can grab mid-jump | mechanic | Level-independent |
| 2025-06-28 (reported) | Cannon Cart / base | Target on Form Switch | Retargets | Keeps target | mechanic | Level-independent |
| 2025-06-28 (reported) | Goblin Hut / base | Spawn near Invisible Troop | Previous behavior | Stops spawning near invisible troop | mechanic | Level-independent |
| 2025-06-28 (reported) | Goblin Giant / base | Spear Goblin Rune Giant Buff | Incorrect buff | Corrected | mechanic | Level-independent |
| 2025-06-28 (reported) | Tornado / base | Preview Stats | Incorrect | Corrected (values unspecified) | display | Level-independent |
| 2025-07-08 | Ice Spirit / base | Freeze Duration | 1.2 | 1.1 | seconds | Level-independent |
| 2025-07-08 | The Log / base | Damage | 289 | 266 | damage | Lv11 / level-independent |
| 2025-07-08 | Goblin Barrel / evolution | Decoy Goblin Damage | 120 | 89 | damage | Lv11 / level-independent |
| 2025-07-08 | Witch / evolution | Heal per Skeleton | 64 | 56 | healing | Lv11 / level-independent |
| 2025-07-08 | Giant Skeleton / base | Damage | 266 | 276 | damage | Lv11 / level-independent |
| 2025-07-08 | Ice Golem / base | Hitpoints | 1198 | 1315 | hp | Lv11 / level-independent |
| 2025-07-08 | Mini P.E.K.K.A / base | Hitpoints | 1361 | 1433 | hp | Lv11 / level-independent |
| 2025-07-08 | Rascals / base | Rascal Boy Damage | 133 | 204 | damage | Lv11 / level-independent |
| 2025-07-08 | Rascals / base | Rascal Girl Damage | 133 | 125 | damage | Lv11 / level-independent |
| 2025-07-08 | Boss Bandit / base | Hitpoints | 2721 | 2624 | hp | Lv11 / level-independent |
| 2025-07-08 | Boss Bandit / base | Ability Cooldown | 0 | 3 | seconds | Conflict recorded; Level-independent |
| 2025-07-08 | Boss Bandit / base | Ability Charges | Resets at 50% HP | 2 charges; no HP reset | mechanic | Level-independent |
| 2025-07-08 | Monk / base | Hitpoints | 2150 | 2214 | hp | Lv11 / level-independent |
| 2025-07-08 | Monk / base | Ability Damage Reduction | 80 | 65 | percent | Level-independent |
| 2025-07-10 (reported) | Spirit Empress / base | Ground · Hitpoints | 1024 | 1075 | hp | Lv11 / level-independent |
| 2025-07-10 (reported) | Spirit Empress / base | Air · Hit Time | 1.5 | 1.4 | seconds | Level-independent |
| 2025-07-10 (reported) | Electro Wizard / base | Deploy Stun against Prince Charge | Could fail to stop charge | Correctly stops charge | mechanic | Level-independent |
| 2025-07-10 (reported) | Ice Wizard / base | Deploy Damage against Evolved Skeleton Barrel | Could destroy unspawned second barrel | No longer damages the second barrel before it spawns | mechanic | Level-independent |
| 2025-08-04 (reported) | Furnace / base | Card Type | Building | Walking troop | mechanic | Level-independent |
| 2025-08-04 (reported) | Furnace / base | Attack and Spawning | Previous passive spawning | Attacks enemies with cauldron brew and spawns Fire Spirits individually | mechanic | Level-independent |
| 2025-08-04 | Cannoneer / base | Hit Time | 2.4 | 2.1 | seconds | Level-independent |
| 2025-08-04 | Cannoneer / base | Damage | 386 | 320 | damage | Lv11 / level-independent |
| 2025-08-04 | Dagger Duchess / base | Hit Time | 0.45 | 0.5 | seconds | Level-independent |
| 2025-08-04 | Royal Chef / base | Minimum Cooking Time | 21 | 23 | seconds | Level-independent |
| 2025-08-04 | Royal Chef / base | Maximum Cooking Time | 35 | 38 | seconds | Level-independent |
| 2025-08-04 | Giant Snowball / evolution | Rolling Duration | 1.25 | 0.75 | seconds | Level-independent |
| 2025-08-04 | Skeleton Barrel / evolution | Death Damage | 256 | 238 | damage | Lv11 / level-independent |
| 2025-08-04 | Miner / base | Hit Time | 1.2 | 1.3 | seconds | Level-independent |
| 2025-08-04 | Rage / base | Damage | 148 | 179 | damage | Lv11 / level-independent |
| 2025-08-04 | Rage / base | Duration | 5.5 | 4.5 | seconds | Level-independent |
| 2025-08-04 | Spear Goblins / base | Range | 5.5 | 5 | tiles | Level-independent |
| 2025-08-04 | Spear Goblins / base | First Hit Time | 0.4 | 0.5 | seconds | Level-independent |
| 2025-08-04 | Firecracker / base | Sight Range | 8.5 | 8 | tiles | Level-independent |
| 2025-08-04 | Firecracker / base | Self Knockback | 1.5 | 1 | tiles | Level-independent |
| 2025-08-04 | Spirit Empress / base | Air · Range | 4.5 | 5 | tiles | Level-independent |
| 2025-08-04 | Spirit Empress / base | Air · Hitpoints | 1254 | 1318 | hp | Lv11 / level-independent |
| 2025-08-04 | Spirit Empress / base | Ground · Hitpoints | 1075 | 1134 | hp | Lv11 / level-independent |
| 2025-08-04 | Phoenix / base | Crown Tower Death Damage Reduction | 70 | 0 | percent | Level-independent |
| 2025-08-04 | Golem / base | Golemite Damage | 48 | 84 | damage | Lv11 / level-independent |
| 2025-08-04 | Zappies / base | First Hit Time | 1.1 | 0.8 | seconds | Level-independent |
| 2025-08-04 | Minions / base | Range | 1.6 | 2.5 | tiles | Level-independent |
| 2025-08-04 | Minion Horde / base | Range | 1.6 | 2.5 | tiles | Grouped duplicate; Level-independent |
| 2025-08-04 | Witch / evolution | Heal per Skeleton | 56 | 76 | healing | Conflict recorded; Lv11 / level-independent |
| 2025-08-04 | Witch / evolution | Heal from Other Skeletons | 56 | 0 | healing | Lv11 / level-independent |
| 2025-08-04 | Dart Goblin / evolution | Poison Cloud Duration | 4 | 1 | seconds | Level-independent |
| 2025-08-04 | Dart Goblin / evolution | Hit Time | 0.7 | 0.8 | seconds | Level-independent |
| 2025-08-04 | Dart Goblin / evolution | Damage | 133 | 156 | damage | Lv11 / level-independent |
| 2025-08-04 | Dart Goblin / base | Hit Time | 0.7 | 0.8 | seconds | Level-independent |
| 2025-08-04 | Dart Goblin / base | Damage | 133 | 156 | damage | Lv11 / level-independent |
| 2025-08-04 | Archers / evolution | Power Shot Damage | 215 | 168 | damage | Lv11 / level-independent |
| 2025-08-04 | Archers / evolution | Power Shot Minimum Range | 4.5 | 4 | tiles | Level-independent |
| 2025-08-04 | Archers / evolution | Damage | 107 | 112 | damage | Lv11 / level-independent |
| 2025-08-04 | Goblin Hut / base | Spear Goblin Deploy Delay | 1 | 0.5 | seconds | Level-independent |
| 2025-08-04 | Goblin Hut / base | Spawn Speed | 1.8 | 1.9 | seconds | Level-independent |
| 2025-08-04 | Archers / base | Damage | 107 | 112 | damage | Lv11 / level-independent |
| 2025-08-06 | Furnace / base | Spawn Speed | 5 | 7 | seconds | Level-independent |
| 2025-08-06 | Furnace / base | Hitpoints | 896 | 727 | hp | Lv11 / level-independent |
| 2025-09-02 | Furnace / evolution | Hot Spawn Interval | 1.8 | 2.4 | seconds | Level-independent |
| 2025-09-02 | Spirit Empress / base | Air · Hitpoints | 1318 | 1192 | hp | Lv11 / level-independent |
| 2025-09-02 | Minions / base | Hit Time | 1 | 1.1 | seconds | Level-independent |
| 2025-09-02 | Cannoneer / base | Hit Time | 2.1 | 2.2 | seconds | Level-independent |
| 2025-09-02 | Little Prince / base | Ability Knockback | 2 | 2.5 | tiles | Level-independent |
| 2025-09-02 | Little Prince / base | Ability Damage | 230 | 256 | damage | Lv11 / level-independent |
| 2025-09-02 | Goblinstein / base | Monster Hitpoints | 2304 | 2385 | hp | Lv11 / level-independent |
| 2025-09-02 | Dark Prince / base | Damage | 248 | 266 | damage | Lv11 / level-independent |
| 2025-09-02 | Dark Prince / base | Charge Damage | 496 | 532 | damage | Lv11 / level-independent |
| 2025-09-02 | Goblin Curse / base | Damage Amplification | 20 | 0 | percent | Level-independent |
| 2025-09-02 | Goblin Curse / base | Damage per Second | 30 | 35 | dps | Lv11 / level-independent |
| 2025-09-02 | Goblin Curse / base | Crown Tower Damage per Second | 6 | 10 | dps | Lv11 / level-independent |
| 2025-09-02 | The Log / base | Damage | 266 | 268 | damage | Lv11 / level-independent |
| 2025-09-05 (reported) | Vines / base | Damage per Second | 162 | 134 | dps | Lv11 / level-independent |
| 2025-09-05 (reported) | Goblin Giant / evolution | Spawn Speed | 1.8 | 2.2 | seconds | Level-independent |
| 2025-09-25 (reported) | Mirror / base | Champion Mirroring | Unavailable | Enabled | mechanic | Level-independent |
| 2025-09-25 (reported) | Skeleton King / base | Soul Bar on Duplicate Deployment | Previous behavior | Resets | mechanic | Level-independent |
| 2025-09-25 (reported) | Prince / base | Attack after Interrupted Charge | Could attack instantly | No longer attacks instantly | mechanic | Level-independent |
| 2025-09-25 (reported) | Monk / base | Arrows Damage during Pensive Protection | Increased damage | Corrected | mechanic | Level-independent |
| 2025-09-25 (reported) | Goblin Cage / evolution | Capture of Jumping Mega Knight | Possible | Disabled during jump | mechanic | Level-independent |
| 2025-09-25 (reported) | Vines / base | Target HP Evaluation | Ignored shields | Includes shields | mechanic | Level-independent |
| 2025-09-25 (reported) | Lightning / base | Target HP Evaluation | Ignored shields | Includes shields | mechanic | Level-independent |
| 2025-09-25 (reported) | Spirit Empress / base | Air · Pathfinding | Previous behavior | Improved | mechanic | Level-independent |
| 2025-10-06 | Berserker / base | Hit Time | 0.5 | 0.6 | seconds | Level-independent |
| 2025-10-06 | Bomber / base | Hitpoints | 332 | 304 | hp | Lv11 / level-independent |
| 2025-10-06 | Furnace / base | Movement Speed | Slow (45) | Medium (60) | speed | Level-independent |
| 2025-10-06 | Goblin Drill / base | First Goblin Spawn Delay | 0.8 | 1 | seconds | Level-independent |
| 2025-10-06 | Goblin Hut / base | Hitpoints | 1228 | 1180 | hp | Lv11 / level-independent |
| 2025-10-06 | Goblin Giant / base | Hitpoints | 3233 | 3020 | hp | Lv11 / level-independent |
| 2025-10-06 | Goblin Giant / base | Backpack Spear Goblin · Range | 5.5 | 5 | tiles | Level-independent |
| 2025-10-06 | Goblin Giant / base | Backpack Spear Goblin · First Hit Time | 0.4 | 0.5 | seconds | Level-independent |
| 2025-10-06 | Goblin Machine / base | Rocket Damage | 391 | 304 | damage | Lv11 / level-independent |
| 2025-10-06 | Goblin Machine / base | Hitpoints | 2304 | 2150 | hp | Lv11 / level-independent |
| 2025-10-06 | Guards / base | First Hit Time | 0.4 | 0.5 | seconds | Level-independent |
| 2025-10-06 | Ice Wizard / base | Slowdown Effect | 35 | 30 | percent | Level-independent |
| 2025-10-06 | Fisherman / base | Slowdown Effect | 35 | 30 | percent | Grouped duplicate; Level-independent |
| 2025-10-06 | Giant Snowball / base | Slowdown Effect | 35 | 30 | percent | Grouped duplicate; Level-independent |
| 2025-10-06 | Ice Golem / base | Slowdown Effect | 35 | 30 | percent | Grouped duplicate; Level-independent |
| 2025-10-06 | Minions / base | Damage | 117 | 107 | damage | Lv11 / level-independent |
| 2025-10-06 | Prince / base | Distance Needed for Charge | 2 | 2.5 | tiles | Level-independent |
| 2025-10-06 | Royal Recruits / evolution | Distance Needed for Charge | 2 | 2.5 | tiles | Grouped duplicate; Level-independent |
| 2025-10-06 | Ram Rider / base | Distance Needed for Charge | 2 | 2.5 | tiles | Grouped duplicate; Level-independent |
| 2025-10-06 | Rage / base | Boost | 35 | 30 | percent | Level-independent |
| 2025-10-06 | Lumberjack / base | Rage Boost | 35 | 30 | percent | Grouped duplicate; Level-independent |
| 2025-10-06 | Barbarians / evolution | Rage Boost | 35 | 30 | percent | Grouped duplicate; Level-independent |
| 2025-10-06 | Battle Ram / evolution | Rage Boost | 35 | 30 | percent | Grouped duplicate; Level-independent |
| 2025-10-06 | Skeletons / base | Hit Time | 1 | 1.1 | seconds | Level-independent |
| 2025-10-06 | Vines / base | Duration | 2.5 | 2 | seconds | Level-independent |
| 2025-10-06 | Vines / base | Total Damage | 335 | 306 | damage | Lv11 / level-independent |
| 2025-10-06 | Baby Dragon / evolution | Cycles | 1 | 2 | count | Level-independent |
| 2025-10-06 | Cannon / evolution | Barrage Damage | 353 | 304 | damage | Lv11 / level-independent |
| 2025-10-06 | Goblin Cage / evolution | Brawler Hitpoints | 1187 | 1080 | hp | Lv11 / level-independent |
| 2025-10-06 | Valkyrie / evolution | Hitpoints | 2096 | 1907 | hp | Lv11 / level-independent |
| 2025-10-06 | Wall Breakers / evolution | Death Damage to Troops | 291 | 258 | damage | Lv11 / level-independent |
| 2025-10-06 | Witch / evolution | Heal per Skeleton | 76 | 60 | healing | Lv11 / level-independent |
| 2025-10-06 | Royal Chef / base | Hitpoints | 2921 | 2703 | hp | Lv11 / level-independent |
| 2025-10-06 | Vines / base | Damage Ticks | 5 | 2 | count | Level-independent |
| 2025-10-24 | Skeleton King / base | Ability Radius | 4 | 3.5 | tiles | Level-independent |
| 2025-11-03 | Goblin Hut / base | Spawn Speed | 1.9 | 2.1 | seconds | Level-independent |
| 2025-11-03 | Elixir Collector / base | Production Speed | 12 | 13 | seconds | Level-independent |
| 2025-11-03 | Elixir Collector / base | Lifetime | 86 | 93 | seconds | Level-independent |
| 2025-11-03 | Wall Breakers / base | Damage | 391 | 350 | damage | Lv11 / level-independent |
| 2025-11-03 | Wall Breakers / evolution | Runner · Damage | 197 | 184 | damage | Lv11 / level-independent |
| 2025-11-03 | Royal Ghost / evolution | Souldiers Area Damage | 261 | 133 | damage | Lv11 / level-independent |
| 2025-11-03 | Rascals / base | Boy Damage | 204 | 217 | damage | Lv11 / level-independent |
| 2025-11-03 | Phoenix / base | Respawned Phoenix Hitpoints | 842 | 1052 | hp | Lv11 / level-independent |
| 2025-11-03 | Phoenix / base | Respawned Phoenix Damage | 174 | 217 | damage | Lv11 / level-independent |
| 2025-11-03 | Spirit Empress / base | Ground · Hitpoints | 1134 | 1244 | hp | Lv11 / level-independent |
| 2025-11-03 | Little Prince / base | Guardian Damage | 202 | 217 | damage | Lv11 / level-independent |
| 2025-11-03 | Goblin Drill / evolution | Spawn on First Submerge | 1 | 2 | count | Level-independent |
| 2025-11-03 | Goblin Drill / evolution | Submerge Goblin Placement | Could be pushed onto towers | Fixed | mechanic | Level-independent |
| 2025-11-03 | Golden Knight / base | Dash Delay | 0.2 | 0.05 | seconds | Level-independent |
| 2025-11-03 | Three Musketeers / base | Deployed Troops | 3 Musketeers | 3 Elite Musketeers | mechanic | Level-independent |
| 2025-11-03 | Three Musketeers / base | Hitpoints per Troop | 721 | 883 | hp | Lv11 / level-independent |
| 2025-11-03 | Three Musketeers / base | Ranged Damage | 217 | 204 | damage | Lv11 / level-independent |
| 2025-11-03 | Three Musketeers / base | Ranged DPS | 217 | 170 | dps | Lv11 / level-independent |
| 2025-11-03 | Three Musketeers / base | Hit Time | 1 | 1.2 | seconds | Lv11 / level-independent |
| 2025-11-03 | Three Musketeers / base | Bayonet Damage | — | 314 | damage | Lv11 / level-independent |
| 2025-11-03 | Three Musketeers / base | Bayonet DPS | — | 262 | dps | Conflict recorded; Lv11 / level-independent |
| 2025-11-03 | Three Musketeers / base | Bayonet Range | — | 1.6 | tiles | Lv11 / level-independent |
| 2025-11-21 (reported) | Firecracker / evolution | Crown Tower Damage | Excess damage | Corrected (values unspecified) | mechanic | Level-independent |
| 2025-11-21 (reported) | Valkyrie / evolution | Crown Tower Damage | Excess damage | Corrected (values unspecified) | mechanic | Level-independent |
| 2025-11-21 (reported) | Tornado / base | Crown Tower Damage | Excess damage | Corrected (values unspecified) | mechanic | Level-independent |
| 2025-11-21 (reported) | Monk / base | Firecracker Projectile during Ability | Previous behavior | Takes damage | mechanic | Level-independent |
| 2025-11-21 (reported) | Three Musketeers / base | Target Selection | Could waste attacks on same target | Smarter separated targeting | mechanic | Level-independent |
| 2025-11-21 (reported) | Miner / base | Underground Collision | Collided with troops | No troop collision | mechanic | Level-independent |
| 2025-11-21 (reported) | Royal Ghost / evolution | Gameplay Issues | Unspecified issues | Fixed (details unspecified) | mechanic | Level-independent |
| 2025-11-26 | Giant Snowball / evolution | Crown Tower Damage | Did not deal damage | Now deals damage (value unspecified) | mechanic | Level-independent |
| 2025-11-26 | Tower Princess / base | Level 16 Lava Pup Hit Count | Previous interaction | Defeats Lava Pup in 2 hits | mechanic | Grouped duplicate; Level-independent |
| 2025-11-26 | Three Musketeers / base | Attack Modes | Ranged attacks | Ranged attacks and extra close-range bayonet damage | mechanic | Grouped duplicate; Level-independent |
| 2025-12-01 | Baby Dragon / evolution | Speedup Allies | 50 | 30 | percent | Level-independent |
| 2025-12-01 | Cannon / evolution | Barrage Damage | 304 | 281 | damage | Lv11 / level-independent |
| 2025-12-01 | Executioner / evolution | Close Quarters Damage | 294 | 268 | damage | Lv11 / level-independent |
| 2025-12-01 | Valkyrie / evolution | Tornado Radius | 5.5 | 5 | tiles | Level-independent |
| 2025-12-01 | Royal Ghost / evolution | Souldier Damage | 130 | 102 | damage | Lv11 / level-independent |
| 2025-12-01 | Royal Ghost / evolution | Souldier Spawn Damage | 261 | 204 | damage | Lv11 / level-independent |
| 2025-12-01 | Barbarian Barrel / base | Damage | 240 | 230 | damage | Lv11 / level-independent |
| 2025-12-01 | Barbarian Barrel / base | Barbarian Deploy Time | 0.5 | 1 | seconds | Level-independent |
| 2025-12-01 | Electro Spirit / base | Chain Speed | 0.2 | 0.25 | seconds | Level-independent |
| 2025-12-01 | Goblin Demolisher / base | Hit Time | 1.2 | 1.1 | seconds | Level-independent |
| 2025-12-01 | Magic Archer / base | Damage | 133 | 143 | damage | Lv11 / level-independent |
| 2025-12-01 | Freeze / base | Damage | 115 | 148 | damage | Lv11 / level-independent |
| 2025-12-01 | Void / base | Single Target Damage | 320 | 340 | damage | Lv11 / level-independent |
| 2025-12-01 | Lava Hound / base | Lava Pup HP Rounding (Level 16 only) | Survives 2 Princess Tower attacks | Defeated by 2 Princess Tower attacks | mechanic | Level-independent |
| 2025-12-01 | Three Musketeers / base | Target Selection | Could waste attacks on same target | Smarter separated targeting | mechanic | Grouped duplicate; Level-independent |
| 2026-01-12 | Knight / hero | Shield Hitpoints | 819 | 768 | hp | Lv11 / level-independent |
| 2026-01-12 | Mini P.E.K.K.A / hero | Damage Healed | 40 | 30 | percent | Level-independent |
| 2026-01-12 | Mini P.E.K.K.A / base | Hitpoints | 1433 | 1390 | hp | Lv11 / level-independent |
| 2026-01-12 | Musketeer / hero | Turret Deploy Time | 1 | 2 | seconds | Level-independent |
| 2026-01-12 | Boss Bandit / base | Damage | 268 | 245 | damage | Lv11 / level-independent |
| 2026-01-12 | Boss Bandit / base | Dash Damage | 537 | 491 | damage | Lv11 / level-independent |
| 2026-01-12 | Boss Bandit / base | Hit Time | 1.2 | 1.1 | seconds | Level-independent |
| 2026-01-12 | Golden Knight / base | Ability Cooldown | 8 | 12 | seconds | Level-independent |
| 2026-01-12 | Skeleton Army / evolution | Ghost Skeletons Speed | Fast (90) | Medium (60) | speed | Level-independent |
| 2026-01-12 | Skeleton Army / evolution | Skeleton General Spawn Placement | Previous placement | 1 tile higher | mechanic | Level-independent |
| 2026-01-12 | Skeleton Barrel / evolution | Death Damage | 238 | 220 | damage | Lv11 / level-independent |
| 2026-01-12 | Dart Goblin / base | Damage | 156 | 151 | damage | Lv11 / level-independent |
| 2026-01-12 | Little Prince / base | Damage | 99 | 104 | damage | Lv11 / level-independent |
| 2026-01-12 | Furnace / base | Hit Time | 1.8 | 1.7 | seconds | Level-independent |
| 2026-01-12 | Giant Skeleton / base | Hit Time | 1.4 | 1.3 | seconds | Level-independent |
| 2026-01-12 | Ram Rider / base | Ram Hit Time | 1.8 | 1.7 | seconds | Level-independent |
| 2026-01-12 | Graveyard / base | Skeleton Count | 13 | 14 | count | Level-independent |
| 2026-01-12 | Graveyard / base | Spawn Pattern | Random | Fixed | mechanic | Level-independent |
| 2026-02-02 | Mini P.E.K.K.A / hero | Cooking Time | 20 | 22 | seconds | Level-independent |
| 2026-02-02 | Witch / evolution | Heal per Skeleton | 60 | 53 | healing | Lv11 / level-independent |
| 2026-02-02 | Giant / base | Hitpoints | 4090 | 3968 | hp | Lv11 / level-independent |
| 2026-02-02 | Graveyard / base | Spawn Pattern | Previous pattern | Skeletons spawn further from center | mechanic | Level-independent |
| 2026-02-02 | Minions / base | Hit Time | 1.1 | 1.2 | seconds | Level-independent |
| 2026-02-02 | Three Musketeers / base | Hit Time | 1.2 | 1.3 | seconds | Level-independent |
| 2026-02-02 | Wizard / hero | Tornado Pull Strength | 200 | 250 | source units | Level-independent |
| 2026-02-02 | Goblin Drill / evolution | Goblins Spawned on Second Resurface | 1 | 2 | count | Level-independent |
| 2026-02-02 | P.E.K.K.A / evolution | Heal Small | 160 | 168 | healing | Lv11 / level-independent |
| 2026-02-02 | P.E.K.K.A / evolution | Heal Medium | 304 | 320 | healing | Lv11 / level-independent |
| 2026-02-02 | P.E.K.K.A / evolution | Heal Large | 577 | 606 | healing | Lv11 / level-independent |
| 2026-02-02 | Musketeer / hero | Turret Range | 5.5 | 3.5 | tiles | Level-independent |
| 2026-02-02 | Musketeer / hero | Turret Deploy Time | 2 | 1 | seconds | Level-independent |
| 2026-02-02 | Balloon / base | Hitpoints | 1679 | 1676 | hp | Lv11 / level-independent |
| 2026-02-02 | Barbarian Barrel / base | Damage | 230 | 232 | damage | Lv11 / level-independent |
| 2026-02-02 | Graveyard / base | Average Spawn Radius | 2.9 | 3.3 | tiles | Level-independent |
| 2026-02-23 | Sparky / base | Charge after Hero Knight Taunt | Could reset | No longer resets | mechanic | Level-independent |
| 2026-02-23 | Knight / hero | Taunt Targets | Did not affect listed targets | Now affects Goblin Giant’s Spear Goblins and Ram Rider | mechanic | Level-independent |
| 2026-02-23 | Tornado / base | Pull Targets | Did not pull listed targets | Now pulls Phoenix Egg and meditating Monk | mechanic | Level-independent |
| 2026-02-23 | Skeleton King / base | Soul Collection in Left Slot | Could fail with 2 Champions or Heroes | Corrected | mechanic | Level-independent |
| 2026-02-23 | Goblins / hero | Brigade Count | 4 | 3 | count | Level-independent |
| 2026-02-23 | Goblins / hero | Banner Duration | 7 | 5 | seconds | Level-independent |
| 2026-02-23 | Wizard / hero | Tornado Crown Tower Damage | 120 | 43 | damage | Level unverified |
| 2026-03-02 | Ice Golem / hero | Freeze Duration | 2 | 1.5 | seconds | Lv11 / level-independent |
| 2026-03-02 | Knight / hero | Taunt Radius | 7.5 | 6.5 | tiles | Lv11 / level-independent |
| 2026-03-02 | Mega Minion / hero | Warp Damage | 468 | 412 | damage | Lv11 / level-independent |
| 2026-03-02 | Royal Hogs / evolution | Landing Damage | 115 | 84 | damage | Lv11 / level-independent |
| 2026-03-02 | Dart Goblin / base | Sight Range | 7.5 | 7 | tiles | Lv11 / level-independent |
| 2026-03-02 | Royal Ghost / base | Invisibility Delay | 1.8 | 2 | seconds | Lv11 / level-independent |
| 2026-03-02 | Royal Giant / base | Hit Time | 1.7 | 1.8 | seconds | Lv11 / level-independent |
| 2026-03-02 | Vines / base | Deploy Time | 0.4 | 0.9 | seconds | Lv11 / level-independent |
| 2026-03-02 | Musketeer / hero | Turret Range | 3.5 | 4 | tiles | Lv11 / level-independent |
| 2026-03-02 | Bats / base | Hit Time | 1.3 | 1.2 | seconds | Lv11 / level-independent |
| 2026-03-02 | Phoenix / base | Egg Hitpoints | 240 | 317 | hp | Lv11 / level-independent |
| 2026-03-02 | Phoenix / base | Egg Lifetime | 4.3 | 3.8 | seconds | Lv11 / level-independent |
| 2026-03-02 | Electro Dragon / evolution | Extra Chain Damage | 128 | 64 | damage | Lv11 / level-independent |
| 2026-03-02 | Electro Dragon / base | Hitpoints | 949 | 998 | hp | Lv11 / level-independent |
| 2026-03-02 | Executioner / evolution | Knockback | 1.5 | 1 | tiles | Lv11 / level-independent |
| 2026-03-02 | Executioner / base | Damage | 168 | 179 | damage | Lv11 / level-independent |
| 2026-03-02 | Barbarians / base | Hitpoints | 670 | 691 | hp | Lv11 / level-independent |
| 2026-03-02 | Barbarians / base | Hit Time | 1.3 | 1.4 | seconds | Lv11 / level-independent |
| 2026-03-02 | Spirit Empress / base | Ground · Hitpoints | 1244 | 1152 | hp | Lv11 / level-independent |
| 2026-03-02 | Spirit Empress / base | Ground · Movement Speed | Medium (60) | Fast (90) | speed | Lv11 / level-independent |
| 2026-03-02 | Spirit Empress / base | Air · Hitpoints | 1192 | 1177 | hp | Lv11 / level-independent |
| 2026-03-02 | Magic Archer / hero | Decoy Hitpoints | 691 | 627 | hp | Preview; Lv11 / level-independent |
| 2026-03-02 | Magic Archer / hero | Ability Cooldown | 20 | 25 | seconds | Preview; Lv11 / level-independent |
| 2026-03-02 | Electro Dragon / evolution | Hitpoints | 949 | 998 | hp | Lv11 / level-independent |
| 2026-03-02 | Executioner / evolution | Damage | 168 | 179 | damage | Lv11 / level-independent |
| 2026-03-16 | Barbarian Barrel / hero | Pathing behind King Towers | Could get stuck | No longer gets stuck | mechanic | Level-independent |
| 2026-03-16 | Arrows / base | Stats Page Damage Display | Did not reflect all waves | Reflects all 3 waves | display | Hidden from BC; Level unverified |
| 2026-03-16 | Executioner / evolution | Damage Consistency with Base | Inconsistent (values unspecified) | Same damage as base (values unspecified) | mechanic | Level-independent |
| 2026-03-16 | Musketeer / evolution | Sniping Crown Towers | Possible | Disabled | mechanic | Level-independent |
| 2026-04-06 | Goblins / hero | Respawn Placement | Previous placement | 1 tile further back | mechanic | Lv11 / level-independent |
| 2026-04-06 | Ice Golem / hero | Knockback | Present | Removed | mechanic | Lv11 / level-independent |
| 2026-04-06 | Knight / hero | Taunt Window | 0.7 | 0.1 | seconds | Lv11 / level-independent |
| 2026-04-06 | Magic Archer / hero | Ability Cost | 1 | 2 | elixir | Lv11 / level-independent |
| 2026-04-06 | Mega Minion / hero | Ability Delay on Spawn | 0 | 1.5 | seconds | Lv11 / level-independent |
| 2026-04-06 | Royal Ghost / evolution | Souldier Spawn Damage | 204 | 81 | damage | Lv11 / level-independent |
| 2026-04-06 | Royal Ghost / evolution | Souldier Damage | 102 | 81 | damage | Lv11 / level-independent |
| 2026-04-06 | Skeleton Barrel / evolution | Death Damage | 220 | 192 | damage | Lv11 / level-independent |
| 2026-04-06 | Wall Breakers / evolution | Area Damage to Troops | 258 | 192 | damage | Lv11 / level-independent |
| 2026-04-06 | Cannon / base | Damage | 212 | 202 | damage | Lv11 / level-independent |
| 2026-04-06 | Fisherman / base | Slowdown Duration | 1.5 | 0 | seconds | Lv11 / level-independent |
| 2026-04-06 | Goblin Hut / base | Spawn Speed | 2.1 | 2.2 | seconds | Lv11 / level-independent |
| 2026-04-06 | Suspicious Bush / base | Bush Range | 0.5 | 1.6 | tiles | Lv11 / level-independent |
| 2026-04-06 | Spear Goblins / base | Spawn Radius | Previous radius | Increased (amount unspecified) | mechanic | Lv11 / level-independent |
| 2026-04-06 | Firecracker / base | Projectile Speed | 400 | 500 | source units | Lv11 / level-independent |
| 2026-04-06 | Skeleton Dragons / base | Splash Radius | 0.8 | 1.5 | tiles | Lv11 / level-independent |
| 2026-04-06 | Skeleton Dragons / base | Hit Time | 1.9 | 2 | seconds | Lv11 / level-independent |
| 2026-04-06 | Rune Giant / base | Enchantment on Hero Magic Archer Triple Shot | Bonus applied | Bonus no longer applies | mechanic | Lv11 / level-independent |
| 2026-05-04 | Barbarian Barrel / hero | Reroll Range | 4 | 3 | tiles | Lv11 / level-independent |
| 2026-05-04 | Mega Minion / hero | Warp Damage | 412 | 373 | damage | Lv11 / level-independent |
| 2026-05-04 | Goblin Drill / evolution | Goblins Spawned on Second Submerge | 2 | 1 | count | Lv11 / level-independent |
| 2026-05-04 | Royal Hogs / evolution | Landing Damage | 84 | 43 | damage | Lv11 / level-independent |
| 2026-05-04 | Giant Snowball / evolution | Slowdown Duration | 4 | 3 | seconds | Lv11 / level-independent |
| 2026-05-04 | Tesla / evolution | Pulse Damage | 174 | 148 | damage | Lv11 / level-independent |
| 2026-05-04 | Dark Prince / base | Hit Time | 1.3 | 1.4 | seconds | Lv11 / level-independent |
| 2026-05-04 | Skeleton Dragons / base | Damage | 161 | 151 | damage | Lv11 / level-independent |
| 2026-05-04 | Spirit Empress / base | Ground · Hit Time | 1.1 | 1.2 | seconds | Lv11 / level-independent |
| 2026-05-04 | Spirit Empress / base | Ground · Hitpoints | 1152 | 1121 | hp | Lv11 / level-independent |
| 2026-05-04 | Spirit Empress / base | Air · Hitpoints | 1177 | 1121 | hp | Lv11 / level-independent |
| 2026-05-04 | Electro Giant / base | Hit Time | 2.1 | 1.8 | seconds | Lv11 / level-independent |
| 2026-05-04 | Electro Giant / base | First Hit Time | 1.5 | 1 | seconds | Lv11 / level-independent |
| 2026-05-04 | Electro Giant / base | Reflected Tower Damage | 128 | 97 | damage | Lv11 / level-independent |
| 2026-05-04 | Giant Skeleton / base | Hitpoints | 3617 | 3361 | hp | Conflict recorded; Lv11 / level-independent |
| 2026-05-04 | Giant Skeleton / base | Collision Radius | 1 | 0.75 | tiles | Lv11 / level-independent |
| 2026-05-04 | Giant Skeleton / base | Death Bomb Damage | 535 | 688 | damage | Conflict recorded; Lv11 / level-independent |
| 2026-05-04 | Giant Skeleton / base | Death Bomb Tower Damage | 1070 | 688 | damage | Conflict recorded; Lv11 / level-independent |
| 2026-06-01 | Balloon / hero | Skeletrooper Landing Damage | 307 | 263 | damage | Lv11 / level-independent |
| 2026-06-01 | Bowler / hero | Ability Duration | 9 | 7.3 | seconds | Lv11 / level-independent |
| 2026-06-01 | Dark Prince / hero | Deploy Time | 2 | 1 | seconds | Lv11 / level-independent |
| 2026-06-01 | Dark Prince / hero | Tiles Needed for First Charge | 0 | 2.5 | tiles | Lv11 / level-independent |
| 2026-06-01 | Dark Prince / hero | Rhino Crown Tower Spawn Damage | 307 | 0 | damage | Lv11 / level-independent |
| 2026-06-01 | Inferno Dragon / evolution | Charge Duration | 9 | 7 | seconds | Lv11 / level-independent |
| 2026-06-01 | Lumberjack / evolution | Ghost · Crown Tower Damage | 256 | 128 | damage | Lv11 / level-independent |
| 2026-06-01 | Mortar / evolution | Launched Goblin · Deploy Time | 0.2 | 0.5 | seconds | Lv11 / level-independent |
| 2026-06-01 | Mega Knight / evolution | Heavy Troop Knockback | 4 | 2.5 | tiles | Lv11 / level-independent |
| 2026-06-01 | Furnace / base | Range | 6 | 5.5 | tiles | Lv11 / level-independent |
| 2026-06-01 | Graveyard / base | Skeleton Count | 13 | 12 | count | Lv11 / level-independent |
| 2026-06-01 | Rascals / base | Boy · Hitpoints | 1940 | 1832 | hp | Lv11 / level-independent |
| 2026-06-01 | Tesla / base | Lifetime | 30 | 25 | seconds | Lv11 / level-independent |
| 2026-06-01 | Tesla / base | Hitpoints | 1152 | 1182 | hp | Lv11 / level-independent |
| 2026-06-01 | Arrows / base | Crown Tower Damage (all waves) | 93 | 75 | damage | Lv11 / level-independent |
| 2026-06-01 | Earthquake / base | Crown Tower Damage (total) | 159 | 147 | damage | Lv11 / level-independent |
| 2026-06-01 | Fireball / base | Crown Tower Damage | 207 | 172 | damage | Lv11 / level-independent |
| 2026-06-01 | Freeze / base | Crown Tower Damage | 45 | 37 | damage | Lv11 / level-independent |
| 2026-06-01 | Giant Snowball / base | Crown Tower Damage | 54 | 45 | damage | Lv11 / level-independent |
| 2026-06-01 | Lightning / base | Crown Tower Damage | 286 | 265 | damage | Lv11 / level-independent |
| 2026-06-01 | Poison / base | Crown Tower Damage (total) | 184 | 168 | damage | Lv11 / level-independent |
| 2026-06-01 | Rage / base | Crown Tower Damage | 54 | 45 | damage | Lv11 / level-independent |
| 2026-06-01 | Rocket / base | Crown Tower Damage | 371 | 342 | damage | Conflict recorded; Lv11 / level-independent |
| 2026-06-01 | The Log / base | Crown Tower Damage | 41 | 35 | damage | Lv11 / level-independent |
| 2026-06-01 | Vines / base | Crown Tower Damage (total) | 76 | 70 | damage | Lv11 / level-independent |
| 2026-06-01 | Zap / base | Crown Tower Damage | 58 | 48 | damage | Lv11 / level-independent |
| 2026-06-01 | Dart Goblin / evolution | Poison Damage · Stage 1 | 51 | 64 | dps | Lv11 / level-independent |
| 2026-06-01 | Dart Goblin / evolution | Poison Damage · Stage 2 | 115 | 128 | dps | Lv11 / level-independent |
| 2026-06-01 | Electro Dragon / base | Hitpoints | 998 | 1049 | hp | Lv11 / level-independent |
| 2026-06-01 | Goblin Giant / base | Hitpoints | 3020 | 3110 | hp | Lv11 / level-independent |
| 2026-06-01 | Rune Giant / base | Damage | 120 | 153 | damage | Lv11 / level-independent |
| 2026-07-06 | Balloon / hero | Skeletrooper Damage | 256 | 204 | damage | Lv11 / level-independent |
| 2026-07-06 | Balloon / hero | Skeletrooper Hit Time | 0.9 | 1.1 | seconds | Lv11 / level-independent |
| 2026-07-06 | Goblins / hero | Deploy Time | 1 | 1.3 | seconds | Lv11 / level-independent |
| 2026-07-06 | Knight / hero | Shield Hitpoints | 768 | 512 | hp | Lv11 / level-independent |
| 2026-07-06 | Magic Archer / hero | Dummy Hitpoints | 627 | 271 | hp | Lv11 / level-independent |
| 2026-07-06 | Magic Archer / hero | Teleport Range | 5 | 3.5 | tiles | Lv11 / level-independent |
| 2026-07-06 | Magic Archer / hero | Triple Shot Range | 15.5 | 13.5 | tiles | Lv11 / level-independent |
| 2026-07-06 | Executioner / evolution | Close Quarters Damage | 268 | 240 | damage | Lv11 / level-independent |
| 2026-07-06 | Executioner / evolution | Close Quarters Range | 3.5 | 2.5 | tiles | Lv11 / level-independent |
| 2026-07-06 | Miner / base | Crown Tower Damage | 49 | 39 | damage | Conflict recorded; Lv11 / level-independent |
| 2026-07-06 | Tombstone / hero | Ability Cost | 6 | 5 | elixir | Lv11 / level-independent |
| 2026-07-06 | Tombstone / hero | Continuously Spawned Skeletons | 2 | 0 | count | Lv11 / level-independent |
| 2026-07-06 | Tombstone / hero | Tomb Queen · Hitpoints | 3379 | 4044 | hp | Lv11 / level-independent |
| 2026-07-06 | Baby Dragon / base | Damage | 161 | 168 | damage | Lv11 / level-independent |
| 2026-07-06 | Electro Giant / base | Hitpoints | 3855 | 3952 | hp | Lv11 / level-independent |
| 2026-07-06 | P.E.K.K.A / base | Damage | 816 | 842 | damage | Lv11 / level-independent |
| 2026-07-06 | Ram Rider / base | Hitpoints | 1697 | 1766 | hp | Lv11 / level-independent |
| 2026-08-04 | Fire Spirit / base | Hitpoints | 230 | 215 | hp | Conflict recorded; Lv11 / level-independent |
| 2026-08-04 | Ice Spirit / base | Hitpoints | 230 | 215 | hp | Grouped duplicate; Conflict recorded; Lv11 / level-independent |
| 2026-08-04 | Heal Spirit / base | Hitpoints | 230 | 215 | hp | Grouped duplicate; Conflict recorded; Lv11 / level-independent |
| 2026-08-04 | Electro Spirit / base | Hitpoints | 230 | 215 | hp | Grouped duplicate; Conflict recorded; Lv11 / level-independent |
| 2026-08-04 | Goblinstein / base | Doctor Damage | 92 | 135 | damage | Lv11 / level-independent |
| 2026-08-04 | Goblinstein / base | Ability Damage per Second | 214 | 188 | dps | Lv11 / level-independent |
| 2026-08-04 | Little Prince / base | Hit Speed Conservation | 0 | 0.3 | seconds | Level-independent |
| 2026-08-04 | Little Prince / base | Guardienne Damage | 217 | 232 | damage | Lv11 / level-independent |
| 2026-08-04 | Mighty Miner / base | Base Damage | 40 | 43 | damage | Lv11 / level-independent |
| 2026-08-04 | Ronin / base | First Hit Time | 0.3 | 0.4 | seconds | Level-independent |
| 2026-08-04 | Ronin / base | Parry vs Golden Knight Dash | Cancels dash | No longer cancels dash | mechanic | Level-independent |
| 2026-08-04 | Ronin / base | Parry and Melee Timing | Could damage in same tick | Timing corrected | mechanic | Level-independent |
| 2026-08-04 | X-Bow / base | Hit Time | 0.3 | 0.4 | seconds | Level-independent |
| 2026-08-04 | X-Bow / base | Damage | 43 | 58 | damage | Lv11 / level-independent |
| 2026-08-04 | X-Bow / base | Projectile Speed | 1400 | 1600 | source units | Level-independent |
| 2026-08-04 | Ice Golem / hero | 3rd Blast | Freeze Effect | Slow Effect | mechanic | Level-independent |
| 2026-08-04 | Ice Golem / hero | Third Blast Damage | 38 | 69 | damage | Lv11 / level-independent |
| 2026-08-04 | Witch / evolution | Heal per Skeleton | 53 | 153 | healing | Lv11 / level-independent |
| 2026-08-04 | Witch / evolution | Max Hitpoints | 1040 | 1451 | hp | Lv11 / level-independent |
| 2026-08-04 | Witch / evolution | Healing Source | Multiple Skeleton waves | First Skeleton wave only | mechanic | Level-independent |
| 2026-08-04 | Battle Healer / base | Damage | 148 | 268 | damage | Lv11 / level-independent |
| 2026-08-04 | Battle Healer / base | Hit Time | 1.5 | 2 | seconds | Level-independent |
| 2026-08-04 | Battle Healer / base | Hitpoints | 1717 | 1920 | hp | Lv11 / level-independent |
| 2026-08-04 | Battle Healer / base | Heal Radius | 4 | 3 | tiles | Level-independent |
| 2026-08-04 | Battle Healer / base | Self Healing | Enabled | Removed | mechanic | Level-independent |
| 2026-08-04 | Goblin Curse / base | Enemy Slowdown | 0 | 15 | percent | Level-independent |
| 2026-08-04 | Goblin Machine / base | Rocket Travel Speed | 250 | 350 | source units | Level-independent |
| 2026-08-04 | Goblin Machine / base | Rocket Hit Time | 3.5 | 5 | seconds | Level-independent |
| 2026-08-04 | Goblin Machine / base | Melee Damage | 212 | 232 | damage | Lv11 / level-independent |
| 2026-08-04 | Goblin Machine / base | Hitpoints | 2150 | 2265 | hp | Lv11 / level-independent |
| 2026-08-04 | Rune Giant / base | Hitpoints | 2662 | 2816 | hp | Lv11 / level-independent |
| 2026-08-04 | Rune Giant / base | Enchantment Cast Time | 1 | 0 | seconds | Level-independent |
| 2026-08-04 | Rune Giant / base | Enchanting Self-destructing Troops | Enabled | Removed | mechanic | Level-independent |
| 2026-08-04 | Void / base | Elixir Cost | 3 | 5 | elixir | Level-independent |
| 2026-08-04 | Void / base | Hit Frequency | 1 | 1.2 | seconds | Level-independent |
| 2026-08-04 | Void / base | 1 Target Damage | 340 | 696 | damage | Lv11 / level-independent |
| 2026-08-04 | Void / base | 2–4 Target Damage | 161 | 294 | damage | Lv11 / level-independent |
| 2026-08-04 | Void / base | 5+ Target Damage | 76 | 153 | damage | Lv11 / level-independent |
| 2026-08-04 | Void / base | 1 Target Crown Tower Damage | 48 | 97 | damage | Lv11 / level-independent |
| 2026-08-04 | Void / base | 2–4 Target Crown Tower Damage | 25 | 51 | damage | Lv11 / level-independent |
| 2026-08-04 | Void / base | 5+ Target Crown Tower Damage | 17 | 35 | damage | Lv11 / level-independent |
| 2026-08-04 | Mega Minion / hero | Tower Damage Reduction | 50 | 75 | percent | Level-independent |
| 2026-08-04 | Mega Minion / hero | Tower Damage Reduction Duration | 5 seconds | Permanent | duration | Level-independent |
| 2026-08-04 | Mega Minion / hero | Warp Damage | 373 | 399 | damage | Lv11 / level-independent |
| 2026-08-04 | Mortar / base | Hit Time | 5 | 4.7 | seconds | Level-independent |
| 2026-08-04 | Mortar / evolution | Hit Time | 4 | 4.7 | seconds | Level-independent |
| 2026-08-04 | Barbarians / base | Hitpoints | 691 | 716 | hp | Lv11 / level-independent |
| 2026-08-04 | Barbarians / evolution | Hitpoint Bonus | 10 | 0 | percent | Level-independent |
| 2026-08-04 | Barbarians / evolution | Rage Duration | 3 | 5 | seconds | Level-independent |
| 2026-08-04 | Goblins / hero | Banner Brigade Goblin Count | 3 | 2 | count | Level-independent |
| 2026-08-04 | Goblins / hero | Banner Brigade Deploy Time | 1.3 | 1 | seconds | Level-independent |
| 2026-08-04 | Goblins / base | Damage | 120 | 125 | damage | Lv11 / level-independent |
| 2026-08-04 | Archers / evolution | Power Shot Damage | 168 | 140 | damage | Lv11 / level-independent |
| 2026-08-04 | Giant Snowball / evolution | Roll Range | 4.5 | 4 | tiles | Level-independent |
| 2026-08-04 | Goblin Barrel / evolution | Decoy Goblin Damage | 89 | 66 | damage | Lv11 / level-independent |
| 2026-08-04 | Goblin Cage / evolution | Cycles | 1 | 2 | count | Level-independent |
| 2026-08-04 | Goblin Cage / evolution | Damage per Second | 337 | 366 | dps | Lv11 / level-independent |
| 2026-08-04 | Goblin Cage / evolution | Capture Cooldown | 0.5 | 0.3 | seconds | Level-independent |
| 2026-08-04 | Mega Knight / evolution | Uppercut | Every attack | Every other attack | mechanic | Level-independent |
| 2026-08-04 | Mega Knight / evolution | Heavy Troop Knockback | 2.5 | 4 | tiles | Level-independent |
| 2026-08-04 | Valkyrie / evolution | Tornado Damage | 84 | 42 | damage | Lv11 / level-independent |
| 2026-08-04 | Bowler / base | Projectile Range | 7.5 | 7 | tiles | Level-independent |
| 2026-08-04 | Executioner / base | Projectile Range | 7.5 | 7 | tiles | Level-independent |
| 2026-08-04 | Goblin Drill / base | Crown Tower Spawn Damage | 26 | 0 | damage | Lv11 / level-independent |
| 2026-08-04 | Wall Breakers / base | Damage | 350 | 281 | damage | Lv11 / level-independent |
| 2026-08-04 | Magic Archer / base | Damage | 143 | 135 | damage | Lv11 / level-independent |
| 2026-08-04 | Royal Delivery / base | Damage | 437 | 384 | damage | Lv11 / level-independent |
| 2026-08-04 | Zappies / base | Hit Time | 2.1 | 2.2 | seconds | Level-independent |
| 2026-08-04 | Tombstone / hero | Tomb Queen · Damage | 320 | 422 | damage | Lv11 / level-independent |
| 2026-08-04 | Tombstone / hero | Tomb Queen · Sight Range | 5.5 | 7 | tiles | Level-independent |
| 2026-08-04 | Tombstone / hero | Tomb Queen · Hitpoints | 4044 | 4224 | hp | Lv11 / level-independent |
| 2026-08-04 | Minion Horde / evolution | Attack Speed while Invisible | 0.5 | 0.67 | multiplier | Level-independent |
| 2026-08-04 | Princess / evolution | Slow Frequency | Every 3 attacks | Every other attack | mechanic | Level-independent |
| 2026-08-04 | Princess / evolution | Slow Duration | 7 | 5.5 | seconds | Level-independent |
| 2026-08-04 | Spear Goblins / base | Hit Time | 1.7 | 1.6 | seconds | Level-independent |
| 2026-08-04 | Battle Healer / base | Damage per Second | 99 | 134 | dps | Lv11 / level-independent |
| 2026-08-04 | Battle Healer / base | Healing per Second | 67 | 50 | healing per second | Lv11 / level-independent |
| 2026-08-04 | Battle Healer / base | Heal Area | 50.3 | 28.3 | square tiles | Level-independent |
| 2026-08-04 | Goblin Machine / base | Rocket Damage per Second | 87 | 61 | dps | Hidden from BC; Lv11 / level-independent |
| 2026-08-04 | X-Bow / base | Damage per Second | 143 | 145 | dps | Lv11 / level-independent |
| 2026-08-04 | Witch / evolution | Overheal Limit | 124 | 173 | percent | Level-independent |
| 2026-08-04 | Valkyrie / evolution | Tornado Crown Tower Damage | 25 | 12 | damage | Lv11 / level-independent |
| 2026-08-04 | Suspicious Bush / base | Bush Goblin Hitpoints | 304 | 337 | hp | Lv11 / level-independent |
| 2026-08-04 | Furnace / base | Spawn Interval | 7 | 5 | seconds | Level-independent |
| 2026-08-04 | Goblin Giant / base | Backpack Spear Goblin · Hit Time | 1.7 | 1.6 | seconds | Grouped duplicate; Level-independent |
| 2026-08-04 | Furnace / base | Spawned Fire Spirit · Hitpoints | 230 | 215 | hp | Conflict recorded; Lv11 / level-independent |
| 2026-08-26 | Berserker / hero | Ability Duration | 4 | 3.5 | seconds | Level-independent |
| 2026-08-26 | Elite Barbarians / evolution | Spear Damage | 284 | 220 | damage | Lv11 / level-independent |
| 2026-08-26 | Elite Barbarians / evolution | Rage Duration | 3.5 | 2.5 | seconds | Level-independent |
| 2026-08-26 | Goblinstein / base | Monster Hitpoints | 2385 | 2240 | hp | Lv11 / level-independent |
| 2026-08-26 | Electro Spirit / base | Chain Range | 4 | 3 | tiles | Level-independent |
| 2026-08-26 | Archer Queen / base | Damage | 225 | 232 | damage | Lv11 / level-independent |
| 2026-08-26 | Little Prince / base | Charge Damage | 256 | 320 | damage | Lv11 / level-independent |
| 2026-08-26 | Electro Giant / base | Damage | 163 | 184 | damage | Lv11 / level-independent |
| 2026-08-26 | Void / base | Hit Frequency | 1.2 | 1 | seconds | Level-independent |
| 2026-08-26 | Poison / base | Crown Tower Damage Correction | Incorrect (value unspecified) | Corrected (value unspecified) | mechanic | Level-independent |
| 2026-08-26 | Magic Archer / hero | Triple Shot Damage Correction | Incorrect (value unspecified) | Corrected (value unspecified) | mechanic | Level-independent |
| 2026-08-26 | Wall Breakers / evolution | Explosion Crown Tower Damage Correction | Incorrect (value unspecified) | Corrected (value unspecified) | mechanic | Level-independent |
| 2026-09-08 | Balloon / hero | Skeletrooper Landing Damage | 263 | 230 | damage | Lv11 / level-independent |
| 2026-09-08 | Battle Ram / evolution | Knockback | 2.5 | 2 | tiles | Lv11 / level-independent |
| 2026-09-08 | Elite Barbarians / evolution | Spear Range | 3.5–5 | 3–4.5 | tiles | Lv11 / level-independent |
| 2026-09-08 | Elite Barbarians / evolution | Rage Duration | 2.5 | 2 | seconds | Lv11 / level-independent |
| 2026-09-08 | Freeze / base | Duration | 4 | 3.5 | seconds | Lv11 / level-independent |
| 2026-09-08 | Fireball / base | Crown Tower Damage | 172 | 159 | damage | Lv11 / level-independent |
| 2026-09-08 | Ice Golem / base | Hitpoints | 1315 | 1228 | hp | Lv11 / level-independent |
| 2026-09-08 | Ice Golem / base | Slow Duration | 2 | 2.5 | seconds | Lv11 / level-independent |
| 2026-09-08 | Zappies / base | Hit Time | 2.2 | 2.3 | seconds | Lv11 / level-independent |
| 2026-09-08 | Ronin / base | Hit Time | 1.4 | 1.3 | seconds | Lv11 / level-independent |
| 2026-09-08 | Spirit Empress / base | Ground & Air · Damage | 309 | 320 | damage | Lv11 / level-independent |
| 2026-09-08 | Goblin Cage / base | Brawler Hitpoints | 1080 | 1121 | hp | Lv11 / level-independent |
| 2026-09-08 | Mega Minion / hero | Warp Return | Did not return to original position | Returns after target defeat or 3.5 seconds | mechanic | Lv11 / level-independent |
| 2026-09-08 | Mega Minion / hero | Warp Damage | 399 | 422 | damage | Lv11 / level-independent |
| 2026-09-08 | Mega Minion / hero | Crown Tower Damage Reduction | 75 | 0 | percent | Lv11 / level-independent |
| 2026-09-08 | Wizard / hero | Ability Duration | 5 | 3.5 | seconds | Lv11 / level-independent |
| 2026-09-08 | Wizard / evolution | Shield Hitpoints | 192 | 176 | hp | Lv11 / level-independent |
| 2026-09-08 | Wizard / base | Damage | 281 | 304 | damage | Lv11 / level-independent |
| 2026-09-08 | Wizard / base | First Hit Time | 0.4 | 0.5 | seconds | Lv11 / level-independent |
| 2026-09-08 | Bomber / evolution | Bomb Bounce Distance | 2.5 | 3 | tiles | Lv11 / level-independent |
| 2026-09-08 | Bomber / base | Damage | 225 | 212 | damage | Lv11 / level-independent |
| 2026-09-08 | Battle Ram / base | Sight Range | 5.5 | 6.5 | tiles | Lv11 / level-independent |
| 2026-09-08 | Golem / base | Sight Range | 7 | 7.5 | tiles | Lv11 / level-independent |
| 2026-09-08 | Wizard / evolution | Damage | 281 | 304 | damage | Lv11 / level-independent |
| 2026-09-08 | Wizard / hero | Damage | 281 | 304 | damage | Lv11 / level-independent |
| 2026-09-08 | Wizard / evolution | First Hit Time | 0.4 | 0.5 | seconds | Lv11 / level-independent |
| 2026-09-08 | Wizard / hero | First Hit Time | 0.4 | 0.5 | seconds | Lv11 / level-independent |
| 2026-09-08 | Battle Ram / evolution | Sight Range | 5.5 | 6.5 | tiles | Lv11 / level-independent |
| 2026-09-08 | Bomber / evolution | Damage | 225 | 212 | damage | Lv11 / level-independent |
| 2026-09-16 | Ice Wizard / hero | Freeze Duration | 7 | 5 | seconds | Lv11 / level-independent |
| 2026-09-16 | Goblinstein / base | Ability Duration | 4 | 3.5 | seconds | Lv11 / level-independent |
| 2026-09-16 | Minion Giant / base | Damage | 189 | 168 | damage | Lv11 / level-independent |
| 2026-09-16 | Fire Spirit / base | Damage | 207 | 215 | damage | Lv11 / level-independent |
| 2026-10-06 | Ice Wizard / hero | Freeze Damage | 89 | 46 | damage | Lv11 / level-independent |
| 2026-10-06 | Cannon / evolution | Barrage Damage | 281 | 261 | damage | Lv11 / level-independent |
| 2026-10-06 | Barbarian Barrel / base | Damage | 232 | 215 | damage | Lv11 / level-independent |
| 2026-10-06 | Elixir Collector / base | Lifetime | 93 | 110 | seconds | Lv11 / level-independent |
| 2026-10-06 | Elixir Collector / base | Production Speed | 13 | 15 | seconds | Lv11 / level-independent |
| 2026-10-06 | Minion Giant / base | Hit Time | 1.5 | 1.7 | seconds | Lv11 / level-independent |
| 2026-10-06 | Royal Ghost / base | Hitpoints | 1210 | 1152 | hp | Lv11 / level-independent |
| 2026-10-06 | Skeletons / base | Spawn Radius | 0.74 | 0.53 | tiles | Lv11 / level-independent |
| 2026-10-06 | Goblin Barrel / base | First Hit Time | 0.4 | 0.3 | seconds | Lv11 / level-independent |
| 2026-10-06 | Goblin Drill / base | Crown Tower Spawn Damage | 0 | 20 | damage | Lv11 / level-independent |
| 2026-10-06 | Lava Hound / base | Damage | 53 | 71 | damage | Lv11 / level-independent |
| 2026-10-06 | Lava Hound / base | Hit Time | 1.3 | 1.5 | seconds | Lv11 / level-independent |
| 2026-10-06 | Ram Rider / base | Damage | 250 | 271 | damage | Lv11 / level-independent |
| 2026-10-06 | Wall Breakers / base | Damage | 281 | 302 | damage | Lv11 / level-independent |
| 2026-10-06 | X-Bow / base | Damage | 58 | 61 | damage | Lv11 / level-independent |
| 2026-10-06 | Monk / base | Ability Cast Time | 0.93 | 0.7 | seconds | Lv11 / level-independent |
| 2026-10-06 | Three Musketeers / base | Hitpoints | 883 | 906 | hp | Lv11 / level-independent |
| 2026-10-06 | Golden Knight / base | Damage | 161 | 168 | damage | Lv11 / level-independent |
| 2026-10-06 | Golden Knight / base | Dash Range | 5.5 | 5 | tiles | Lv11 / level-independent |
| 2026-10-06 | Elite Barbarians / evolution | Spear Attack Sight Range | 4.5 | 6 | tiles | Lv11 / level-independent |
| 2026-10-06 | Royal Ghost / base | Damage | 261 | 263 | damage | Lv11 / level-independent |
| 2026-10-19 | Cannon Cart / base | Damage | 212 | 202 | damage | Lv11 / level-independent |
| 2026-10-19 | Cannon Cart / base | Mass | 3 | 6 | mass | Lv11 / level-independent |
| 2026-10-19 | Dart Goblin / base | Damage | 151 | 143 | damage | Lv11 / level-independent |
| 2026-10-19 | Minion Giant / base | Damage | 168 | 153 | damage | Lv11 / level-independent |
| 2026-10-19 | Rune Giant / base | Enchantment Linger Duration | 5 | 0.5 | seconds | Lv11 / level-independent |
| 2026-10-19 | Electro Wizard / hero | Attack Delay after Ability | 0.5 | 0 | seconds | Lv11 / level-independent |
| 2026-10-19 | Electro Dragon / base | First Hit Time | 0.7 | 0.5 | seconds | Lv11 / level-independent |
| 2026-10-19 | Flying Machine / base | Damage | 171 | 179 | damage | Lv11 / level-independent |
| 2026-10-19 | Void / base | 2–4 Target Damage | 296 | 307 | damage | Lv11 / level-independent |
| 2026-10-19 | Skeleton Barrel / evolution | Death Damage | 192 | 163 | damage | Lv11 / level-independent |
| 2026-10-19 | Skeleton Barrel / base | Death Damage | 145 | 163 | damage | Lv11 / level-independent |
| 2026-10-19 | Skeletons / base | Spawn Spread | 0.4 | 0.5 | tiles | Conflict recorded; Lv11 / level-independent |

## Retrieved references

| Source | Retrieved (UTC) | SHA256 |
| --- | --- | --- |
| [royaleapi S88](https://royaleapi.com/blog/season-88-balance-mid-season-october-2026) | 2026-11-22T21:59:56.261100+00:00 | ef571cd800fc190c14b18b8467eeaf7c18a6b103c195af3e88f96364d4529cb9 |
| [royaleapi S88](https://royaleapi.com/blog/season-88-balance-final-october-2026) | 2026-11-22T21:59:56.260672+00:00 | 623d2c4fe7bc789f79193488ff05040aef8a07687b2a2860191d2c7baad96105 |
| [royaleapi S87](https://royaleapi.com/blog/season-87-balance-mid-season-september-2026) | 2026-11-22T21:59:56.277421+00:00 | b4f9a0eb24bc4cf22d32d3bee2cfd4a2a9acc30e9d353ed1bf48508c0ec9ea0c |
| [royaleapi S87](https://royaleapi.com/blog/season-87-balance-final-september-2026) | 2026-11-22T21:59:56.286180+00:00 | 78c8ebe43412e171c9a3fd6898a40a8dc9b7dace98509bb05c1daea596eaad11 |
| [royaleapi S86](https://royaleapi.com/blog/season-86-balance-mid-season-august-2026) | 2026-11-22T21:59:56.293946+00:00 | 532c92e8ccc905b41a29522bb3d62a14b9fea845fa69172c46154a4750c2383b |
| [royaleapi S86](https://royaleapi.com/blog/season-86-balance-final-august-2026) | 2026-11-22T21:59:56.292999+00:00 | 35417f4df9f5d1eb0340421dec6d2fc5d3debc3cf9e1a54514ecc553a07bc217 |
| [royaleapi S85](https://royaleapi.com/blog/season-85-balance-final-july-2026) | 2026-11-22T21:59:56.311528+00:00 | c3867a9d425ec021b0b0c8179abc32314128524ae3ec2dfc89c7262487f14617 |
| [royaleapi S84](https://royaleapi.com/blog/season-84-balance-final-june-2026) | 2026-11-22T21:59:56.310951+00:00 | c0ffde90d972fc49a9d7142bb27b313edc90527a6736cd4dfb7bd0fa5720de69 |
| [royaleapi S83](https://royaleapi.com/blog/season-83-balance-final-may-2026) | 2026-11-22T21:59:56.330926+00:00 | 18099402787112961006da19c12b20828b68a1176fde1b5014e236d629bd96c5 |
| [royaleapi S82](https://royaleapi.com/blog/season-82-balance-final-april-2026) | 2026-11-22T21:59:56.342221+00:00 | fb697c14dd9eda8f612e309a3e38081a58a5fcefa37ffc860942496b85398255 |
| [royaleapi S81](https://royaleapi.com/blog/season-81-balance-final-march-2026) | 2026-11-22T21:59:56.343234+00:00 | 8dd0cbad616e7b046710bf18ad7a586ee162ad12b5c93031b0fc5c008be34198 |
| [royaleapi S80](https://royaleapi.com/blog/season-80-balance-final-february-2026) | 2026-11-22T21:59:56.342792+00:00 | eb1608d0972224ad3a19f3c618dfceb88880a79e97444c43992ed148462da5d4 |
| [royaleapi S79](https://royaleapi.com/blog/season-79-balance-final-january-2026) | 2026-11-22T21:59:56.363532+00:00 | 2ab953038efe1987da3893a9da0d802e1be356d2c9d086ca714dc3c60e99d674 |
| [royaleapi S78](https://royaleapi.com/blog/season-78-balance-final-december-2025) | 2026-11-22T21:59:56.363957+00:00 | 774b764dade0c6c71b61adf16008eb6571a859b89be6fa9aed6b245b2dcbcbfb |
| [royaleapi S77](https://royaleapi.com/blog/season-77-balance-final-november-2025) | 2026-11-22T21:59:56.372485+00:00 | 760d01a2924777201ebf38d957a6e75afc7c2135383ca2a7696a5284f34e1c3d |
| [royaleapi S76](https://royaleapi.com/blog/season-76-balance-final-october-2025) | 2026-11-22T21:59:56.379609+00:00 | 09d92aad1da17be4ce40761d8c2962fe39aece9c12cbf6ca6ce9b13ddf468d8f |
| [royaleapi S75](https://royaleapi.com/blog/season-75-balance-final-september-2025) | 2026-11-22T21:59:56.390173+00:00 | 56960ce37ec4cbdd38cc9eaa54d4467acec4249eb98f560aac5328130818183c |
| [royaleapi S74](https://royaleapi.com/blog/season-74-balance-final-august-2025) | 2026-11-22T21:59:56.400892+00:00 | 481289c8cb3022e48d32dbdd0512a480b6421fe99e633dfe1627ebd831cd6623 |
| [royaleapi S73](https://royaleapi.com/blog/season-73-balance-bonus-july-2025) | 2026-11-22T21:59:56.398204+00:00 | ea3f3f8ea95a6bec6f87d3aec0eae2d5601bca4d24608e6f29126c8c89a4920a |
| [royaleapi S73](https://royaleapi.com/blog/season-73-balance-final-july-2025) | 2026-11-22T21:59:56.400502+00:00 | c173aea21a04f0d6bc4c0d1bcd764a552b59e2419a7115cc45cc105f289afd2f |
| [royaleapi S72](https://royaleapi.com/blog/season-72-balance-june-2025) | 2026-11-22T21:59:56.415736+00:00 | 5f83d8dc96b2ca1ac1f76367591ccb4424f9319486d7f84ba4d5bb9ae92f279e |
| [royaleapi S71](https://royaleapi.com/blog/season-71-balance-2025-may) | 2026-11-22T21:59:56.416150+00:00 | 99a1cd5488475f564f8d762502abf74dd9abe12b306d24fad80228cb886b4c4f |
| [royaleapi S70](https://royaleapi.com/blog/season-70-balance-final-april-2025) | 2026-11-22T21:59:56.441327+00:00 | dd0560e625ea2576e7157e87a05921a4be88bd58bdf7d1ad655ec9df66771cbc |
| [royaleapi S69](https://royaleapi.com/blog/season-69-balance-final-march-2025) | 2026-11-22T21:59:56.435864+00:00 | 013091fc4145f190bbf6b606d8d45706500fa550d4935057cb504d4de998c048 |
| [royaleapi S68](https://royaleapi.com/blog/season-68-balance-final-february-2025) | 2026-11-22T21:59:56.445444+00:00 | 91f14bd7694219ba9bd57e4ff83016e772ee7b90201a088118e022594e38dc35 |
| [royaleapi S67](https://royaleapi.com/blog/season-67-balance-final-january-2025) | 2026-11-22T21:59:56.452359+00:00 | 9a8ba0e2135ac9dd45b10259c1e60bb98045ba1511decac4dd501b8a93b3b8ce |
| [supercell](https://supercell.com/en/games/clashroyale/blog/release-notes/october-balance-changes-2026/) | 2026-11-22T21:59:56.452937+00:00 | 0f0a06f8a2e3219f8bb70fbfda53aca5026194a8ad8071175a4523ff5ea7811e |
| [supercell](https://supercell.com/en/games/clashroyale/blog/release-notes/september-balance-changes-2027/) | 2026-11-22T21:59:56.477077+00:00 | aa72fc42b9245f3782c6f8992102f4b0873aabc69951dffc3704dd17677772c0 |
| [supercell](https://supercell.com/en/games/clashroyale/blog/news/final-august-balance-changes-826/) | 2026-11-22T21:59:56.473645+00:00 | 0cf4ac6b44b03655b83287081534d1bf6d3ff851385d66b7a27219ef71589225 |
| [supercell](https://supercell.com/en/games/clashroyale/blog/release-notes/july-balance-changes-2026/) | 2026-11-22T21:59:56.482394+00:00 | 19eac913b772252733abed1fde758ee614de04cb84a8ab2c08589933d01ddb92 |
| [supercell](https://supercell.com/en/games/clashroyale/blog/release-notes/june-balance-changes-2026/) | 2026-11-22T21:59:56.482750+00:00 | 43b2505dfb084789c2cbdd7c4a02c2dbae4d86a20195e3bf177b3f2a540dd662 |
| [supercell](https://supercell.com/en/games/clashroyale/blog/release-notes/may-balance-changes-2026/) | 2026-11-22T21:59:56.502534+00:00 | 8654be29ee7aced5da33267a45d930d881c2ff7e4aefc3a00d9ca2678831a684 |
| [supercell](https://supercell.com/en/games/clashroyale/blog/release-notes/april26-balance-changes/) | 2026-11-22T21:59:56.503368+00:00 | aeed4d8033b0f018790e89dd69a0289f3fd8e650012834e4c6304cb9dfa3cc15 |
| [supercell](https://supercell.com/en/games/clashroyale/blog/news/mid-march-update/) | 2026-11-22T21:59:56.503263+00:00 | 0b96d02933b4043a99e16701d88ae5529eae41fee2fe3f3d7f4cb0b2c4d762dd |
| [supercell](https://supercell.com/en/games/clashroyale/blog/release-notes/march-balance-changes-2026/) | 2026-11-22T21:59:56.503118+00:00 | 66051cda123a0db24e897524b6745e9a30d6a5b8957daba4bfcb1800c7603f11 |
| [supercell](https://supercell.com/en/games/clashroyale/blog/release-notes/march-update-2026/) | 2026-11-22T21:59:56.518277+00:00 | c08edde2d45f9b8be88aee7ddedd56111315e4fe1fdf18365040d657a2b5f031 |
| [supercell](https://supercell.com/en/games/clashroyale/blog/news/february-balance-changes-26/) | 2026-11-22T21:59:56.518432+00:00 | d7b73e3b8ce2d4b43e9f2c9919a2568d7c315864b8b1dde78290958b0af0f7f5 |
| [supercell](https://supercell.com/en/games/clashroyale/blog/release-notes/january-balance-changes-26/) | 2026-11-22T21:59:56.522459+00:00 | 8dd83a193e7a6138a31929972e534d0917ad1c1fb56d295ac066563128d9d8ce |
| [supercell](https://supercell.com/en/games/clashroyale/blog/release-notes/december-balance-changes/) | 2026-11-22T21:59:56.522793+00:00 | 9435d09294cf2d8bc64e7fe4b9fdcc6033bfd87ca2b9556f05f1938fe9961e2b |
| [supercell](https://supercell.com/en/games/clashroyale/blog/news/new-season-when-hogs-fly/) | 2026-11-22T21:59:56.535913+00:00 | f125c6ec313d3cfb9eed2a6740850a95a236ba71530b7ea1ad4b6a8ad3c3cc41 |
| [supercell](https://supercell.com/en/games/clashroyale/blog/release-notes/december-update-2025/) | 2026-11-22T21:59:56.545694+00:00 | 2ccbc9672b94c523d3a6c5c88229b2e098e2b6d349ff95b7b71b8dfcbbed13c6 |
| [supercell](https://supercell.com/en/games/clashroyale/blog/release-notes/november-balance-changes-2/) | 2026-11-22T21:59:56.545622+00:00 | 5917045315f661d6d8320aed4aa324a7a96c4b21435ec46ee5cce99a5da138f1 |
| [supercell](https://supercell.com/en/games/clashroyale/blog/release-notes/october-balance-changes-2/) | 2026-11-22T21:59:56.545860+00:00 | 3b1948a2a67f748da7c6dee878bdf393c05c68a97fdc021c751c8eff9e0a7ea1 |
| [supercell](https://supercell.com/en/games/clashroyale/blog/release-notes/october-update-2025/) | 2026-11-22T21:59:56.548571+00:00 | e2ac613592105d0a4dbadea9648cb79128e9fdafa957dad34183c381eaf57056 |
| [supercell](https://supercell.com/en/games/clashroyale/blog/release-notes/vines-and-goblin-giant-evolution-nerfs/) | 2026-11-22T21:59:56.557099+00:00 | 71299a5793d69784dc912addcaea23084d8db5980163b15e106aa79dd72936c6 |
| [supercell](https://supercell.com/en/games/clashroyale/blog/release-notes/september-balance-changes/) | 2026-11-22T21:59:56.557393+00:00 | ade28305bb617cc6a7947115dfb99e2481f1523c04ab2e8d6ef75fb60e4eac83 |
| [supercell](https://supercell.com/en/games/clashroyale/blog/release-notes/august-balance-changes-2/) | 2026-11-22T21:59:56.560356+00:00 | e2838fcdb3fe7ea6b983c4c4f868d338caa19d09a3b44fe873f916140aa98019 |
| [supercell](https://supercell.com/en/games/clashroyale/blog/release-notes/new-season-fired-up/) | 2026-11-22T21:59:56.560805+00:00 | af4359804dff40a8e1249d072ab672a66eae1f15b1a906fc78c22fb8db2d6e72 |
| [supercell](https://supercell.com/en/games/clashroyale/blog/release-notes/july-balance-changes-2/) | 2026-11-22T21:59:56.568586+00:00 | fd35c8a476601c72c748a55f57cbce2f3f0ec33cb8dab00543c43d6d78af17f7 |
| [supercell](https://supercell.com/en/games/clashroyale/blog/release-notes/june-update-2025/) | 2026-11-22T21:59:56.580624+00:00 | be93991cc5c55c93f86aeea4a7c4b76bb5ad32590d46661392c02653075edbe0 |
| [supercell](https://supercell.com/en/games/clashroyale/blog/release-notes/june-balance-changes-2/) | 2026-11-22T21:59:56.580302+00:00 | 0d78b637f4acb89e594d5599da6040c7614291ba9e9accb06928d492faaa0f0b |
| [supercell](https://supercell.com/en/games/clashroyale/blog/release-notes/may-balance-changes-2/) | 2026-11-22T21:59:56.580529+00:00 | 6e9388705667d96ba7413727f1ae9a16c5269305351387616570e0cfdd276ad3 |
| [supercell](https://supercell.com/en/games/clashroyale/blog/release-notes/april-balance-changes/) | 2026-11-22T21:59:56.584944+00:00 | c1e3090925d5b6a76431ec7aaa21bd11033c08709cab6f9a8eb875c8b6fe5237 |
| [supercell](https://supercell.com/en/games/clashroyale/blog/release-notes/april-update/) | 2026-11-22T21:59:56.594484+00:00 | 46cfefb113410aea098fba6026cbc887c595ee68c9ab61e6b8982949140906c9 |
| [supercell](https://supercell.com/en/games/clashroyale/blog/release-notes/march-balance-changes/) | 2026-11-22T21:59:56.594880+00:00 | 3864f329eef149d75291cb48ed9fad55a0041937da7608ed8194e338da3daf77 |
| [supercell](https://supercell.com/en/games/clashroyale/blog/release-notes/balance-changes-and-2v2-ladder-bug-fix/) | 2026-11-22T21:59:56.594984+00:00 | 371e540894411974f44035eb138aa852315c9d4f833671b0c89d44df4dddc094 |
| [supercell](https://supercell.com/en/games/clashroyale/blog/release-notes/february-balance-changes/) | 2026-11-22T21:59:56.601777+00:00 | 344e13a9cc11b95be1a89dff1e22e94b9ce46258a2da6af9935820620aa3ceeb |
| [supercell](https://supercell.com/en/games/clashroyale/blog/release-notes/rune-giant-balance-change-and-p-e-k-k-a-evolution-fix/) | 2026-11-22T21:59:56.604595+00:00 | 6efdee9c531363e1e31972aa3ead0410658a7f5a31dda47dfb450fd224afe379 |
| [supercell](https://supercell.com/en/games/clashroyale/blog/release-notes/balance-change-rune-giant/) | 2026-11-22T21:59:56.604705+00:00 | 9c780d94209bc79123fbb7e2ed3273526e7bbcf0f181d1edf9b3e2fbcf93eba9 |
| [supercell](https://supercell.com/en/games/clashroyale/blog/release-notes/january-balance-changes-2/) | 2026-11-22T21:59:56.610780+00:00 | 160f30bf947677c847edfbe8c76916567a97bd3eabb885d9bd9845ca7e22e399 |
| [royaleapi S71](https://royaleapi.com/blog/card-reworks-2025-may) | 2026-11-22T22:05:41.839484+00:00 | 5f6257ba1d47a295d4144459913f162d041659c1dad32569d85147fd0d373d2f |
| [royaleapi S74](https://royaleapi.com/blog/furnace-rework-2025-august) | 2026-11-22T22:15:30.419444+00:00 | 65ead66588aa8b616d8a459bd75d1b011b9a0f6f929524ad3ae65778935e0b75 |
| [rework S77](https://royaleapi.com/blog/three-musketeers-rework-november-2025) | 2026-11-30T20:13:14.780021+00:00 | 8459e7b7b2487e23fcc074400fcac0dbb7e0034a597accdfadb65fbc1905099d |

### Follow-up source snapshots (2026-11-23)

| Source | Retrieved (UTC) | SHA256 |
| --- | --- | --- |
| [s67](https://royaleapi.com/blog/season-67-balance-final-january-2025) | 2026-11-23T12:59:15.699822+00:00 | 5dd613d2e527f81e47cd44c0cb7587489e116db3410233dcdaee49cfd6d0bc0e |
| [s68](https://royaleapi.com/blog/season-68-balance-final-february-2025) | 2026-11-23T12:59:15.635810+00:00 | d72a3f196ae6ead014f2b71d834699584b56f4bde5816fdf6a5e29a6f4d2c8ff |
| [rune-primary](https://supercell.com/en/games/clashroyale/blog/release-notes/rune-giant-balance-change-and-p-e-k-k-a-evolution-fix/) | 2026-11-23T12:59:16.177502+00:00 | 70c98fdc2adc80eede9fe5e2c6a50e54f34a6540a4ba03b89f52b37b47337033 |

### S81 follow-up

BE Edit: an independent Base buff plus an Evolution rework repeating the verified shared buff. Electro Dragon and Executioner use this layout. Barbarian scope includes its Evolution and spawned units in Barbarian Barrel (Base/Hero), Battle Ram (Base/Evolution), and Barbarian Hut. Ground/Air Spirit Empress sections use distinct artwork without creating new forms. Arrows stats-page display is hidden. See HISTORY.md for scope and comparison limits.

| Source | Retrieved (UTC) | SHA256 |
| --- | --- | --- |
| [final](https://royaleapi.com/blog/season-81-balance-final-march-2026) | 2026-11-30T21:09:07.308542+00:00 | be89bc77a5ab9feeecce2c1ab0433b90faeb3e12442139255d4376978a42357c |
| [wip](https://royaleapi.com/blog/season-81-balance-wip-march-2026) | 2026-11-30T21:09:07.815612+00:00 | ca6a0d6a076c6b57b0fd54d4a624cffdc71d137afc02f4153a4e0eeb25a2114c |
| [official](https://supercell.com/en/games/clashroyale/blog/release-notes/march-balance-changes-2026/) | 2026-11-30T21:09:07.794387+00:00 | 0a76a4f243a0769aef6e22fda170bb5f80995b84e7a72186b6d3c40e8cb3355c |
| [update](https://supercell.com/en/games/clashroyale/blog/release-notes/march-update-2026/) | 2026-11-30T21:09:08.060830+00:00 | 10f3bced59735226e532a32adefed69bf75b038a60782fd2fd87a598e6b6d277 |
| [barrel-guide](https://royaleapi.com/blog/hero-barbarian-barrel-march-2026) | 2026-11-30T21:09:07.368499+00:00 | 859f469409bb55ac8731d787fdf9c146acf6f009ff7eb50eb61631f017381a59 |
| [creator](https://note.com/kabutom/n/n77d1fd99a589) | 2026-11-30T21:09:08.564757+00:00 | c59e5b0f825bce1339b42c1ce89e04833a717850a096e4212ce9111f69b72065 |
| [ram-guide](https://royaleapi.com/blog/battle-ram-evolution-2024-april) | 2026-11-30T21:11:48.174455+00:00 | e0f4269d3a7ced4680b1c360bf3625d2a431b63f03f50f2171f5af8be414f0cf |

### S82–S84 follow-up

Cannon ordinary damage and Tesla HP/lifetime explicitly include Evolution. S83 Spirit Empress uses Ground/Air artwork sections. Giant Skeleton retains the corroborated Level11 final-table values; specific official/secondary pairs and2.56× floor arithmetic now explain the source discrepancy. See HISTORY.md for evidence and limits.

| Source | Retrieved (UTC) | SHA256 |
| --- | --- | --- |
| [s82](https://royaleapi.com/blog/season-82-balance-final-april-2026) | 2026-11-30T21:23:42.612781+00:00 | c829e75812e4ad1374260052325181470c7fbf32cfa9d17522eb91068e7c0a2d |
| [s83](https://royaleapi.com/blog/season-83-balance-final-may-2026) | 2026-11-30T21:23:42.627208+00:00 | b2286eaa2952b8b5b374736aaa2432b3ccb2c6ed5093595c02e91dcc83f44efe |
| [s84](https://royaleapi.com/blog/season-84-balance-final-june-2026) | 2026-11-30T21:23:42.595912+00:00 | 2a3a0c68aec3f1e550bb41aee6d5a1d98f96466a13d0e7ba4a29a6f05b276905 |
| [may-official](https://supercell.com/en/games/clashroyale/blog/release-notes/may-balance-changes-2026/) | 2026-11-30T21:23:43.141709+00:00 | 90075125299716acaf7f795d7e14f4ce7ab9c2a72486018d609c2da4c9fd9ef7 |
| [june-official](https://supercell.com/en/games/clashroyale/blog/release-notes/june-balance-changes-2026/) | 2026-11-30T21:23:42.854756+00:00 | 034e52e7695f77b7166db71c409dacfa45623acb997f1d8d215c469c732b4f1b |
| [cannon-guide](https://royaleapi.com/blog/cannon-evolution-new-card-2024-november) | 2026-11-30T21:23:42.832700+00:00 | 04c6231aa07365544e9c1bc8c9b9dbb24668a441109ac8e03fe50b390ee983ee |
| [dark-prince](https://royaleapi.com/blog/hero-dark-prince-may-2026) | 2026-11-30T21:23:42.626521+00:00 | 397546d6b5bf3e8cb5dd0b387ecec16d2144ec11246234300f74ed4b76a74f23 |
| [tesla-2024-official](https://supercell.com/en/games/clashroyale/blog/release-notes/may-balance-changes/) | 2026-11-30T21:24:32.158062+00:00 | 34047362609793036dab46e00d9fe5715d352fbbedddd9ce6553bbac3f0d9c6a |

### Global combat and S86 follow-up (2026-12-01)

Qualitative fixes use source-backed prose. Timing uses one reversible clock row; multiple forms/components use distinct surfaces. Combat outcomes compare both patch endpoints through three hits, with conditional small-squad volleys and documented tower interactions. Horizontal card/stat/opponent tabs and old/new ranking positions keep reports compact. Battle Healer, Goblin Machine and Void span two tracks; Rocket DPS is hidden; Minion Horde shows50%→33%; Furnace includes spawned Spirit HP and is a rework. See HISTORY.md for the calculation contract, dated baselines and limits.

| Source | Retrieved (UTC) | SHA256 |
| --- | --- | --- |
| [s86](https://supercell.com/en/games/clashroyale/blog/news/final-august-balance-changes-826/) | 2026-12-01T11:02:05.372878+00:00 | ab834ddb24e58cf3dcf9f0e1ba7df51e0279f4e33ace5b609ec99488ca27bd37 |
| [s86-royal](https://royaleapi.com/blog/season-86-balance-final-august-2026) | 2026-12-01T11:02:05.326374+00:00 | a9316bbecf6575eb326fc5a85371f38ebbe4dae8a7e72965bb486e5ae391e72a |
| [chef](https://royaleapi.com/blog/royal-chef-new-card-2024-december) | 2026-12-01T11:02:05.107324+00:00 | 748ed6bb1955b5c7fd8394594d58ec3bff58300f9b25e29c4289fcdc293450df |
| [barrel](https://royaleapi.com/blog/season-36-balance) | 2026-12-01T11:02:05.208933+00:00 | 3851855171067a060080ab6f65dd9e25698035219b418d623effeb77a20c6b5f |

### S86–S88 and comparison refinement (2026-12-01)

S86 Barbarians/Goblins are wide with separate form surfaces. S87 Wizard, Battle Ram and Bomber use independent BE form cards with shared stats repeated; Wizard retains its published first-hit delay nerf in all three forms. S88 Cart mass is a nerf. Skeleton Barrel Base and Evolution are separate; Evolution is a nerf with its bonus death damage removed. First-hit rates are removed from BC presentation; production time/rate uses one toggle with stable height. Limited effects cannot become repeated casts/charges, and current ranking cards show ties explicitly. See HISTORY.md for the exact behavior.

| Source | Retrieved (UTC) | SHA256 |
| --- | --- | --- |
| [s87-final](https://royaleapi.com/blog/season-87-balance-final-september-2026) | 2026-12-01T13:04:15.867946+00:00 | aa3764aff3252fe9cac136bf9861d0ad16d999bdd6f26eba7557bf57c09418b1 |
| [s87-official](https://supercell.com/en/games/clashroyale/blog/release-notes/september-balance-changes-2027/) | 2026-12-01T13:04:15.954106+00:00 | ce835a91e83cf8329682eb408cd8e839f28e5d40bb0bedfae08b8bad3afe72df |
| [s88-mid](https://royaleapi.com/blog/season-88-balance-mid-season-october-2026) | 2026-12-01T13:04:15.865645+00:00 | 82affd8e9aa55c264decd868aa6ccc3436dfbf3ca0ed0bd8d4553bfdb473f722 |
| [s88-official](https://supercell.com/en/games/clashroyale/blog/release-notes/october-balance-changes-2026/) | 2026-12-01T13:04:16.078897+00:00 | f92989a1118a4690baf1a4e470fe1d44d1bb6a09072875ee3b56d6c7feff574a |

### Compact outcomes and full rank movement (2026-12-01)

Skeleton Barrel Evolution is a nerf:192→163death damage, removing its damage bonus over Base. The comparison panel is removed. Ranking cards retain starting/current ranks and show every crossed entry immediately, including new ties. Combat outcomes use compact counts and a single tower summary. All numerical history and per-use attack limits remain unchanged.
