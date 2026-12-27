# New Cards Ideas — Master Catalog

**Project:** Omar's Clash Royale analysis and custom-card design website  
**Catalog date:** 2026-12-26  
**Scope:** All original card, Evolution, Hero, Champion, rework and status-effect concepts discussed in the "New Cards Ideas v2 + Execution Thoughts" conversation, including rejected alternatives and later refinements. No artwork, image files or asset references are included.

## 1. How Codex should use this document

- Import these as **unofficial design concepts**, not as official live-game cards or balance data. Keep them isolated from competitive statistics, deck analytics and official card versions.
- Preserve the historical concept numbers. Some entries contain multiple forms, alternatives or related concepts; numbers are conversation identifiers, not distinct card IDs. A few concepts were discussed without a number and have stable editorial keys in this document.
- Retain the author's original idea alongside alternatives and suggested balance improvements. A suggestion is not an approved change unless explicitly marked as accepted.
- Treat all tentative numbers as prototype parameters. Do not invent final stats, rarities, costs, durations, cycles or target rules to fill missing data. Store unknowns as null/TBD.
- Use separate records for base cards, Evolutions, Heroes, Champions, reworks, and shared mechanics. Link forms to the applicable base card. Multiple alternatives must be supported; a card does not need to have only one candidate Evolution or Hero.
- Keep official and custom forms as parallel records. An official release must never overwrite or retire an existing custom design. Official comparisons in this document describe historical discussions; independently verify current game data when needed.
- Parked/obsolete means inactive, not deleted. Preserve ideas and history, but hide them from active catalog and implementation priorities by default.
- Begin with concept records and isolated demonstrations; use the separate workflow document for application infrastructure. Demos should be original, independently implemented illustrative battle scenarios using original or authorized assets, not a recreation of the proprietary game, its proprietary interface, or an attempt to inject custom cards into the live game.
- No card is assumed production-balanced just because its concept is active.

### Status vocabulary

| Status | Meaning |
| --- | --- |
| Active | An idea retained for development; not necessarily balanced or implementation-ready |
| Exploratory | Multiple candidate directions or unresolved core mechanics |
| Parked | Do not implement now; retain for later reconsideration |
| Rejected alternative | Historical option preserved for comparison, not preferred for implementation |

### Proposed record fields

`concept_key`, `conversation_id`, `base_card_key`, `name`, `kind`, `source`, `status`, `author_original`, `current_mechanic`, `alternatives[]`, `accepted_refinements[]`, `design_intent`, `weaknesses_and_counters[]`, `balance_risks[]`, `parameters`, `open_questions[]`, `revision_history[]`, `shared_mechanic_keys[]`, `demo_scenarios[]`.

Recommended `kind` values: original_card, evolution, hero, champion, rework, status_effect. Recommended `source` values: custom, official. Do not assume an original Champion is a Hero variant of a different base card.

## 2. Original cards at a glance

There are 14 original base-card concepts, 11 active and 3 parked. The original Champions are counted as original cards, not duplicated as Hero variants.

| Concept # | Card | Type | Status | Custom Evolution |
| --- | --- | --- | --- | --- |
| 1 | Waterfall / Water Spell | Spell | Active | None yet |
| 2 | Water Spirit | Troop | Active | None yet |
| 3 | Water Toad | Troop | Parked | None yet |
| 4 | Ice Hut | Building | Active | Active |
| 5 | Crow Witch | Troop | Active | Active |
| 26 | Skeleton Archers | Troops | Parked | Parked; multiple elemental variants |
| 28 | Mirage | Spell | Active | Active |
| 41 | Dragon | Flying troop | Active | None yet |
| 42 | Lightmaid (working name) | Champion | Active | None yet |
| 43 | Darkmaid (working name) | Champion | Active | None yet |
| 44 | Wind Wizard | Troop | Active | None yet |
| 49 | Pyromancers | Paired troop | Active | None yet |
| 50 | The Squad | Formation troop | Active | None yet |
| 73 | Angel of Death (AoD) | Troop | Parked | Parked (#74) |

## 3. Shared status effects and design systems

### Bleed — accepted shared mechanic
Used by Evo Arrows (#16) and Evo Goblins (#61). Applying Bleed to a non-Bleeding enemy immediately deals one Bleed damage tick. Subsequent movement/distance traveled causes additional ticks. Reapplying while already Bleeding refreshes the timer, but does not cause a new initial application tick. No independently stacking Bleeds are currently intended. Unlike ordinary damage over time, standing still does not continue generating movement-based ticks. Duration, damage per tick, distance threshold, forced movement eligibility, and tower/building eligibility remain TBD. Intended value: pressure on moving counterpushes and kited targets, not blanket damage to static fights.

### Pressure — accepted shared mechanic
Introduced by Wind Wizard (#44); Evo Tornado (#45) applies one stack per cast to each affected enemy. Timed, maximum three stacks:
1. Pressure I: modest movement-speed reduction.
2. Pressure II: the same movement slow plus modest attack-speed reduction.
3. Pressure III: both previous effects at unchanged strength plus increased damage received (vulnerability, not an undefined armor stat).

Each application refreshes a shared timer. At three stacks, further applications only refresh duration. After a period without application, all stacks expire. No stacking of the slow magnitudes, no Pressure IV, and no permanent debuff. Pressure should remain rare, associated with a small number of cards. Individual debuff magnitudes and duration TBD.

### Golding — proposed new status
Introduced by Evo Miner (#39). A target is frozen until the status expires (initial proposal ~5 seconds) or a damaging attack shatters the gold, ending the freeze and causing flat bonus damage. A hit that applies Golding must not shatter its own mark. Test shorter duration if needed. Define target eligibility, shatter damage and whether building/tower effects are permitted.

### Sticky and Burn — proposed shared fire synergy
Introduced by Pyromancers (#49). Sticky is a temporary flammable status, capped at three stacks; subsequent applications add a stack and refresh duration, including at cap. Qualifying fire damage ignites the target, producing a burning damage-over-time effect whose strength can depend on Sticky stack count. The user intends multiple fire-based cards to benefit, not just the Pyromancers themselves. Prefer a refreshed burn rather than independently stacking a new burn on every continuous fire tick; exact fire-source taxonomy, effect magnitudes, and eligibility remain open.

### Reusable mechanic families
Other concepts use knockback, directional line and cone damage, pull, net/capture, stun/reset, disarm, resurrection, invulnerability, delayed projectiles, temporary damage marks, channeling, health thresholds, fixed-life charges, formation protection, transformation, and activated follow-up spell effects. A common implementation is preferable, but do not merge distinct effects just because they look similar. E.g., Golding ends on a hit, whereas hard Freeze does not; the final Mirage knockback is directional, not Tornado-like suction.

## 4. Full concept catalog (original conversation IDs)

### #01 — Waterfall / Water Spell
**Kind:** Original spell · **Status:** Active

Choose either bridge and release a surge of water across that bridge, dealing damage and slowing troops caught there. Intended damage exceeds Fireball because placement is strongly restricted to a bridge. Provisional 4-elixir candidate discussed during presentation work, not a finalized stat. Its purpose is bridge defense/control and punishing concentrated pushes at a chokepoint without being an all-purpose ranged-unit or tower sniper. Preserve the restricted placement as the meaningful tradeoff. Decide exact legal area, width, duration, slow magnitude, damage delivery, tower/building eligibility and cost.

### #02 — Water Spirit
**Kind:** Original troop · **Status:** Active

A Spirit jumps onto a target, then releases a directional wave behind the impact, damaging enemies in its path and pushing them back. A 1-elixir Spirit is the provisional design direction. The initial hit can be modest; the distinguishing mechanic is manipulating the spacing of the backline behind the front target. Avoid excessive displacement from a cheap cycle card. Define wave geometry, damage, knockback, targeting, air eligibility and cost.

### #03 — Water Toad
**Kind:** Original ranged troop · **Status:** Parked

Slow, tanky ranged unit firing water-bubble projectiles. Every third attack creates a small explosion that deals area damage. An optional tiny knockback or splash behind the target was suggested to sharpen its identity, but not accepted as a core rule. The user parked the whole card; do not implement yet. Keep the tankiness/range/attack cadence and possible variants for later.

### #04 — Ice Hut (base and Evolution)
**Kind:** Original building + custom Evolution · **Status:** Active

**Base:** Long-range ice waves slow enemy movement; they do no damage. The building periodically spawns Ice Spirits. Defensive identity is delaying troops and buying time for other defenders, including against ranged building-targeters. Movement-only slowing was recommended as safer than slowing attack speed too; exact debuff behavior remains open. Avoid repeated freeze-chain stalling.

**Evolution:** On deployment, the Hut itself releases a damage burst that freezes nearby enemies for approximately one second, then spawns Ice Spirits at an increased rate. Do not mistake the deployment burst for the normal Hut pulses. Cost, lifetime, wave radius, wave cadence, spirit spawn rate and Evolution cycle TBD.

### #05 — Crow Witch (base and Evolution)
**Kind:** Original summoner + custom Evolution · **Status:** Active

**Base:** She cannot attack directly. When an enemy enters her effective range she slowly summons Crows individually. The Crows attack and are sturdier than ordinary Skeletons/Bats. All active Crows are tied to the Witch: they disappear when she dies. Witch survives Fireball but dies to Lightning at the chosen level benchmark. A maximum of roughly 4–6 active Crows was suggested, not fixed.

**Evolution:** On the Witch's death, surviving Crows become invincible and continue attacking for approximately two seconds, then vanish. This explicitly modifies the original death-link weakness without making her invulnerable. Summon interval, cap, crow stats, lifetime, range, targeting and Evolution cycle TBD.

### #06 — Battle Healer (Hero and Evolution)
**Kind:** Custom Hero + custom Evolution · **Status:** Active

**Hero:** An activated circular knockback pushes nearby enemies away. The Healer then rapidly heals nearby allied troops for a few seconds, explicitly excluding herself. The amount should be finite so that damage to a push still matters. Ability cost, duration, heal rate and knockback TBD.

**Evolution:** First three attacks of each deployment are special ranged piercing attacks (roughly 400–500 range in the original wording; exact units/range TBD). They damage enemies in a line and heal allied units around the locations of the damaged enemies. After the three attacks, she returns to entirely normal behavior. A slightly shorter range was suggested for counterplay.

### #07 — Evo Electro Spirit
**Kind:** Custom Evolution · **Status:** Active

Enemies damaged by the initial spirit receive a temporary electrical mark. When an allied troop subsequently hits a marked enemy, the mark triggers a mini Electro Spirit-style chain zap, dealing the same intended damage as its normal zap. Whether a mark is consumed after one trigger or can fire repeatedly is unresolved; define duration, chain range/count, bonus damage and cycle. Avoid recursive mark-triggered chains.

### #08 — Evo Fire Spirit
**Kind:** Custom Evolution · **Status:** Active

Enemies damaged by the Fire Spirit become heat radiators for about 2–3 waves. Each wave damages that enemy's nearby allies, but not the heat source itself. Turns a tank into a temporary source of pressure against its clustered backline. Define wave timing, radius, damage, duration and whether overlapping radiators multiply or cap damage.

### #09 — Evo Heal Spirit
**Kind:** Custom Evolution · **Status:** Active

Friendly troops healed by the Spirit gain lifesteal on their next attack. This is a one-attack benefit, not permanent lifesteal. Determine healing percentage/flat amount, expiry and treatment of splash/multihit attacks.

### #10 — Evo The Log
**Kind:** Custom Evolution · **Status:** Active

Log begins at its ordinary damage and progressively breaks apart as it rolls; damage increases with distance traveled, reaching maximum damage toward the end of its path. Position along the path matters rather than a uniform damage buff. Determine ramp formula, maximum damage, tower modifier and cycle.

### #11 — Evo Barbarian Barrel
**Kind:** Custom Evolution · **Status:** Active

Can be thrown to any legal arena location similar to a throwable deployment spell. On landing it deals circular AoE equivalent to ordinary Barbarian Barrel damage, then spawns a Barbarian. The user recognizes this removes the placement/range weakness and proposes a two-cycle Evolution. Landing radius, travel behavior and tower interactions remain unresolved.

### #12 — Barbarian Hut rework
**Kind:** Custom base-card rework (not an Evolution) · **Status:** Exploratory

A dormant investment building: it produces nothing while alive, then spawns troops on death based on how long it survived. Early destruction gives a weaker troop package; full natural lifetime gives the strongest. Original candidate progression: 2 Barbarians → 1 Elite Barbarian + 1 Barbarian → 1 Elite Barbarian + 2 Barbarians → 2 Elite Barbarians. Suggested alternative: 2 Barbarians → 3 Barbarians → 1 Elite Barbarian + 2 Barbarians → 2 Elite Barbarians.

Maturation based on time alive rather than remaining HP is preferred conceptually; HP influences when the Hut dies, not its maturation directly. Defensive use can still provide value by absorbing attacks even when it yields only the low-tier release. Spells can prevent maturation, but cost elixir. Avoid simple mass-Barbarian scaling because grouped troops are vulnerable to splash. Cost, life/HP, tier thresholds and final contents TBD.

### #13 — Evo Bandit
**Kind:** Custom Evolution · **Status:** Active

On each successful dash, Bandit throws a shuriken at the next-nearest enemy (intended to reach a vulnerable unit behind a blocker) for roughly her dash damage. A tank protecting a ranged unit may absorb the dash but not save the backline. Retain weaknesses to swarms, high-DPS assassins and tanks. Define target selection, next-target range and whether buildings/towers qualify.

### #14 — Hero Royal Giant
**Kind:** Custom Hero · **Status:** Active

Activated ability launches approximately five or six rapid artillery-like projectiles toward the nearest enemy building. They land scattered in a small area around that building, each proposed to deal normal Royal Giant shot damage in a small AoE. Helps overcome defensive buildings and clustered defenders, but not a tank-killer attacking him away from the target building. Full five/six-shot damage may be excessive; tune shot count, spread, damage, ability cost and tower modifiers.

### #15 — Evo Graveyard
**Kind:** Custom Evolution · **Status:** Active

Replace roughly 2–3 of the normal Graveyard Skeletons with larger, tougher Skeletons that take two Princess Tower shots rather than one. They occupy tower targeting longer and allow ordinary Skeletons to accumulate. Do not unnecessarily improve their damage. Preserve normal splash/spell counters such as Poison, Log, Executioner and Valkyrie; verify breakpoints when finalizing HP. Timing and number of special spawns TBD.

### #16 — Evo Arrows
**Kind:** Custom Evolution · **Status:** Active

Normal Arrows plus shared Bleed on affected enemies. Retains its ranged-unit sniping role; surviving troops that move into a counterpush take additional movement-based damage. Static fights gain little beyond the initial Bleed tick. Later accepted update: first fresh Bleed application deals one immediate tick; reapplications only refresh. See shared Bleed rules. Do not replace with generic extra volleys.

### #17 — Evo Guards
**Kind:** Custom Evolution · **Status:** Exploratory

Preferred design: one of the three Guards becomes a heavy Protector Guard with a modestly stronger shield. While intact, the shield mitigates around 50% of relevant projectile damage and protects nearby Guards/allies from projectile splash. Once its shield breaks, protection disappears and it functions as ordinary Guard. Alternative (less favored): all three have smaller versions of the effect. Suggested implementation is a positional interception radius rather than uniform global reduction; flanking and breaking the shield provide counterplay. Decide projectile interception vs ally mitigation, splash accounting, shield HP and radius. Do not stack excessive shield HP with large mitigation.

### #18 — Hero Archers
**Kind:** Custom Hero · **Status:** Exploratory

**Preferred mounting option:** Ability can only activate while both Archers are close together, not when split. They mount beasts and become substantially tougher; each Archer independently attacks the enemy nearest to herself. Additional elixir buys survivability and coverage, not Evo Archers-level damage efficiency. A possible slow ranged attack by the beasts is undecided and may be unnecessary.

**Alternative:** Both draw their bows with a visible wind-up and release a limited-range piercing arrow each. Lower-cost offensive option, but mechanically more familiar. Keep both alternatives; prefer the mounting concept because split-lane flexibility versus joint activation creates a decision.

### #19 — Evo Prince
**Kind:** Custom Evolution · **Status:** Active

A charged impact also deals damage along a line beyond the initial target. Enhances anti-tank/assassination by threatening vulnerable backline support through a blocker. Not intended to completely kill swarms or substantially amplify damage to the tank itself. No special effect without a charge. Line length/width, secondary damage and cycle TBD.

### #20 — Hero Prince
**Kind:** Custom Hero · **Status:** Exploratory

**Option A — Super Charge:** After approximately one-second wind-up, Prince makes an unstoppable/unresettable super charge. On impact, his charge damage is applied in a cone. His horse then disappears and he fights on foot with normal-ish attack damage but no further charging. Permanent dismount can be an advantage for staying within a push; preserves decision of whether to spend the ability.

**Option B — Runaway Horse:** Prince dismounts and the horse independently charges/tramples forward, dealing area damage for a limited distance/time. Horse HP decreases as it travels, limiting its range. Potentially no tower damage. Prince remains on foot without charge. More novel but unfinalized. Determine both options' cost, impact effects, interruption and horse targeting rules.

### #21 — Hero Mega Knight
**Kind:** Custom Hero · **Status:** Active

Creates two floating mechanical fists beside the armored troop. Normal punches are followed by two additional single-target punches, increasing single-target damage. On jumps the fists reinforce area impact. Helps his weaker single-target matchup without turning him into a combined tank-killer and splash tank. Time limit, hit timing, damage, cost and interaction with the fists TBD.

### #22 — Evo Fireball
**Kind:** Custom Evolution · **Status:** Active

Hit targets are marked for roughly 2–3 seconds. Subsequent allied attacks on a marked enemy trigger additional flat damage (not a percentage). Crown Tower bonus damage is heavily reduced, consistent with spell tower modifiers. Retain normal Fireball sniping; the mark supports attacks/defenses against surviving large pushes and rewards fast-hit troops. Possible cycle archetype built around fast attackers. Define trigger limit/internal cooldown to prevent excessive repeated procs, mark duration and bonus damage.

### #23 — Hero Fireball (activated spell)
**Kind:** Custom Hero-style spell · **Status:** Active

After normal Fireball lands, a short optional activation window (approximately five seconds proposed) allows the player to spend additional elixir to create a smaller fire ring/zone at its impact location. Deals roughly three waves of area damage. Pay only after seeing the first spell's outcome. Radius, cost, wave values, duration and tower scaling TBD.

### #24 — Evo Lightning
**Kind:** Custom Evolution · **Status:** Active

After its normal three strikes, Lightning waits approximately 1–2 seconds and performs a fourth strike in the same area, targeting the highest current HP eligible enemy at that time. It can hit a previously struck target again. Proposed fourth strike deals 50–70% of ordinary Lightning damage, with normal reduced tower scaling. Suggested starting point 50%. Radius, exact delay, targeting and cycle TBD.

### #25 — Hero Lightning (activated spell)
**Kind:** Custom Hero-style spell · **Status:** Active

After normal Lightning resolves, the player can spend extra elixir during a short window to activate additional area damage and inward troop pull in the original or smaller spell area. Enables positional combos with splash troops without freely removing Lightning's swarm weakness, since the player is paying extra elixir instead of a separate small spell. Define cost, pull strength, duration, damage and eligible units.

### #26 — Skeleton Archers (base and selectable Evolutions)
**Kind:** Original troops + multiple candidate Evolutions · **Status:** Parked

Three ranged Skeleton Archers for 2 elixir, with respectable damage. Evo variant system: player selects an elemental Evolution; one of the three becomes slightly larger and sturdier (possibly survives Log but not Arrows), and gains a special mark. Candidate elements/effects include Fire burn, Ice slow/freeze, lightning mini-stuns/chain effects, Water displacement, and Poison damage over time. Element-to-effect assignments were exploratory, not fixed.

Central unresolved question: who exploits the special Archer's mark? Everyone could make the two ordinary Archers irrelevant; only the ordinary Archers might make the Evo worthless when they die. Possible restrictions include skeleton allies or low-cost units. Suggested preferred structure: all three form the engine; special Archer marks, the other two trigger, and the special Archer can self-trigger at reduced effectiveness. Keep alternatives. User parked the base and all Evo variants; exclude from current work.

### #27 — Hero Cannon
**Kind:** Custom Hero · **Status:** Active

A single heavy shot deals substantially increased damage and strong knockback. Use against building-targeting attackers approaching Cannon, resetting their approach and granting additional defensive time. Heavy-unit knockback and target eligibility need tuning. No repeated ability shots implied; exact damage, distance, cost and cooldown TBD.

### #28 — Mirage (base and Evolution)
**Kind:** Original spell + custom Evolution · **Status:** Active

**Base:** Four-elixir spell. A circular, ghostly illusion/mirage zone resembling thin watery-looking fog (not actual water). Small untargetable spectral elementals arise at varying locations when enemies approach, each performs exactly one single-target strike and immediately sinks back into the mist. Fixed count/duration of strikes; not a persistent swarm. Unlike Graveyard, the entities do not accumulate and cannot be directly attacked. Epic was used as a provisional rarity. Define targeting rules, hit schedule, radius, damage and tower eligibility.

**Earlier Evo (superseded):** Periodic inward suction pulses, separated by gaps in which units move freely. Rejected because inward pull can bring enemies toward the friendly tower.

**Current accepted Evo:** Periodic **one-direction knockback** pulses send affected enemies toward the opponent's towers, away from the caster's side. Not radial repulsion from the circle center, not suction, and not continuous pull. The direction is fixed relative to the caster's side, similar in principle to a directional pushing spell. Keep normal single-target apparition strikes; the Evo does not gain splash. Define impulse cadence (earlier prototype ~1–2 seconds), strength, weight rules and cycle. A conceptual two-cycle label was used, not fixed.

### Unnumbered — Evo Electro Wizard
**Key:** evo-electro-wizard · **Kind:** Custom Evolution · **Status:** Active/exploratory

Preferred candidate: a Zeus-like electrical avatar appears above Electro Wizard and attacks independently, with its own damage, target, cadence and possibly tiny splash. Keep the dual-target troop's normal attacks. A slower heavy single-target avatar is the recommended simpler interpretation. Do not give it chain lightning (would overlap Electro Dragon). Enhanced spawn damage or extra spawn effect was considered, but a spawn-only Evo risks being useful mostly defensively; possible alternative only. Also considered electrical area pulses. No final avatar stats, splash or cycle.

### Unnumbered — Hero Electro Wizard
**Key:** hero-electro-wizard · **Kind:** Custom Hero · **Status:** Active

Ability sends a storm cloud toward the nearest opponent at range, outside the normal attack range if eligible. Cloud delivers electrical attacks/pulses for a few seconds, potentially small AoE. Suggested balancing rule: first pulse stuns/resets; subsequent pulses damage without repeat stun. This avoids remote stun locks. The official Hero later discussed uses a different dual-target continuous damage/stun ability; retain both.

### Unnumbered — Hero Skeletons
**Key:** hero-skeletons · **Kind:** Custom Hero · **Status:** Exploratory

The three normal 1-elixir Skeletons can activate a roughly 2-elixir ability for a limited period. Each time one dies, it re-emerges at its death location with a short emergence animation and resumes fighting, giving temporary recurring distraction. The user proposed a 0.5–1 second grace window after initial death so cheap spells do not remove the ability before activation.

Major concern: repeated offensive use in Hog/cycle decks, especially tower tanking. The user does not want tiny duration adjustments to be the only balance lever. Suggested alternatives: resurrected Skeletons lose/reduce Crown Tower damage; towers ignore spectral resurrected Skeletons (prevents repeated tower tanking); progressive damage loss on each revival; or a fixed number of additional lives. Recommended exploratory version combines a fixed global ability window with spectral revivals that towers ignore. No alternative confirmed; do not finalize targeting or tower damage prematurely.

### #29 — Evo Balloon
**Kind:** Custom Evolution · **Status:** Active

Only the first attack of each deployment is ranged: Balloon throws a bomb without directly flying above the building. Same range against buildings/towers, but full normal damage to ordinary buildings and around 70% less damage to Crown Towers (30% of normal hit damage). Then returns to its normal close-range attacks. Improves initial value and consistency without removing anti-air or building kiting. Watch the interaction of destroying a building from afar then retargeting a tower. Opening range and tower modifier TBD.

### #30 — Hero P.E.K.K.A
**Kind:** Custom Hero · **Status:** Active

Low-cost activated ability (roughly 1–2 elixir because the troop is expensive) empowers a single sword swing to approximately 1.5–2x normal damage. Preferred suggested execution: next attack rather than guaranteed instant damage, so cheap distractions can waste the empowered hit. No splash, mobility, immunity or swarm protection. Enhances the big single-target hit only. Multiplier, timing, cost and cooldown TBD.

### #31 — Hero Royal Ghost (Phase Shift)
**Kind:** Custom Hero · **Status:** Exploratory

Launch a faster spectral projection forward, then teleport/swap Ghost into its position. Original option uses a second press; preferred alternative automatically shifts after fixed travel distance/time for predictable counterplay. Reappears invisible with a deliberate delay before first attack, potentially 10–20% bonus first-hit damage (testing without bonus recommended). Goal is bypassing frontline blockers to threaten backline or towers. Define travel limits, crossing river, destination, cost and interaction with targeting. Do not make it an instant unreactable tower hit.

### #32 — Evo Minions
**Kind:** Custom Evolution · **Status:** Active

The three original Minions behave normally. When they are killed, spawn one reinforcement Minion that is briefly invulnerable/untargetable (~1 second), then normal. Preferred trigger to test is when all three die, at last Minion's death position. Ranged defenders and persistent area spells should still answer it after protection expires. Define spawn trigger, position, stats and protected-state semantics.

### #33 — Evo Ram Rider
**Kind:** Custom Evolution · **Status:** Active

The rider's periodic ranged attack throws a net/capture that temporarily disables its target. First proc should not be the very first attack; candidates are second/third attack, repeating every third/fourth or other defined count. Helps against single-target tank killers, not swarms or building kiting. Define whether capture blocks attack, movement or both, duration, target eligibility and cadence.

### #34 — Hero Executioner
**Kind:** Custom Hero · **Status:** Active

Throws his axe to maximum distance, where it remains suspended and spins, repeatedly damaging enemies in the fixed zone. During this entire period Executioner cannot attack **or walk**. The user's later correction explicitly rejects moving while disarmed: he must remain stationary until axe returns. Primary role is offensive, counterpush and bridge control; trading normal mobile ranged attack for a fixed remote threat can make poor defensive use punishing. Define ability cost, radius, tick damage, duration, retrieval and tower interactions.

### #35 — Hero Furnace
**Kind:** Custom Hero · **Status:** Active

Ability gives the Furnace three temporary orbiting Fire Spirits, representing charges. A valid incoming attack from an enemy within a specified range triggers one Spirit to jump at that attacker, dealing normal Fire Spirit damage and AoE. Short internal delay/lockout (around <0.5 sec proposed) prevents several near-simultaneous hits from consuming all charges on the same cluster.

Use attack events, not HP percentage thresholds. Heavy assassins can destroy Furnace before it uses every charge. User confirmed unused Spirits expire when ability ends and disappear if Furnace dies. A valid fatal hit can still trigger exactly one Spirit; that Spirit completes its launch, while all other remaining charges vanish. No death dump. Define range, duration, lockout and costs.

### #36 — Evo Ronin
**Kind:** Custom Evolution · **Status:** Active

A successful normal counterattack also sends a fast linear wind gust/small tornado in its direction, damaging enemies in the path. No counter opportunity means no special Evo benefit, preserving Ronin's normal weakness. Extra knockback is not preferred because Hero Ronin already occupies that role. Range, width, damage, tower handling and cycle TBD.

### #37 — Hero Ronin
**Kind:** Custom Hero · **Status:** Active

Ability releases a big cone-shaped slash. First/primary target takes heavy damage; other enemies in the cone behind/around it take much less damage and are pushed backward. A paid burst of limited AoE and displacement for a primarily single-target troop. Define cone geometry, damage ratios, knockback and cost.

### #38 — Evo Baby Dragon
**Kind:** Custom Evolution · **Status:** Exploratory

A larger empowered fire breath/shot deals more damage in a wider splash area. Candidates: every second, third or fourth attack, or only the first two hits if recurring blasts prove too strong. Recommended starting prototype every third hit, prioritizing increased splash radius over enormous damage. Simple extension of base identity. Exact cadence, damage, radius and cycle TBD.

### #39 — Evo Miner (Golding)
**Kind:** Custom Evolution · **Status:** Active

Every third consecutive attack on the same target applies Golding, immobilizing it until expiry (~5 sec initially) or the next damaging attack shatters the effect and applies flat bonus damage. Miner or other allied troops can shatter it. Rewards staying on one target and creates a control-versus-burst tradeoff. See shared Golding rules. Test shorter duration and specify tower/building eligibility, target-change reset and shatter damage.

### #40 — Mirror rework
**Kind:** Custom base-card rework (not a final custom Evolution) · **Status:** Exploratory

Mirror copies the previous card at the same elixir cost and level, and the mirrored play counts toward that card's Evolution cycle. The original idea potentially allowed a mirrored deployment to be the evolved version once the cycle was ready; e.g. normal one-cycle card → Mirror produces Evo. For longer cycles, a mirrored normal copy progresses the counter toward a later Evo. User judged it likely broken. Suggested safer alternative: Mirror only copies a normal version and advances the counter; the next natural card play can be Evo.

Keep both options, do not silently replace with the safer one. Resolve equipped Evo eligibility, cycles, duplicate deployments, and cost/level tradeoff. The officially discussed Evo Mirror creates an evolved copy directly, even without equipped/owned Evo in the user's description; official and custom records remain separate.

### #41 — Dragon
**Kind:** Original flying troop · **Status:** Active

6–7 elixir flying Dragon, moderate damage and moderately tanky, but deliberately not an extreme air tank. Attacks troops. On death it leaves destructible skeletal remains. If these survive for a few seconds, the first remains produce one Skeleton Dragon and the second produce another, for up to two. Opponent may destroy either/both remains to deny delayed value. Define attack/range, HP, timing, corpse targeting/HP, spawn stats and cost.

### #42 — Lightmaid (working name)
**Kind:** Original Champion · **Status:** Exploratory

Roughly 4–5 elixir ranged troop with Witch-like HP and weak/modest ranged damage. Around 2-elixir ability revives highest-elixir eligible allied troop within its vicinity that died in the preceding X seconds. Scale restored HP or impose a cap so powerful expensive cards do not return at full strength; example high-cost units at half HP. Suggested cleaner alternative: fixed maximum restored HP, so inexpensive units can return fully and tanks only partially. Preserve both possibilities. Eligibility of Heroes/Evos/Champions, choosing individual units from swarms, death window, revive timing and HP formula TBD.

### #43 — Darkmaid (working name)
**Kind:** Original Champion · **Status:** Exploratory

Counterpart to Lightmaid: modestly greater ranged damage and less HP. Proposed 4-elixir base plus 2-elixir Possession ability. Sacrifices herself and takes over a nearby enemy troop from a moderate (few tiles) range. Candidate targeting is closest eligible unit, enabling cheap-body bait. User wants to preserve captured card's native stats and Hero/Evo/Champion identity, and considers restoring HP because capturing an almost-dead unit for 6 elixir can be worthless. Full heal could be excessive; suggested alternative preserves current HP with a minimum HP floor. No choice confirmed. Define eligibility, permanent/temporary ownership, HP, targeting and cost; strongest balance risk is converting existing enemy value into friendly value.

### #44 — Wind Wizard
**Kind:** Original ranged troop · **Status:** Active

Attacks up to two targets at once with gusts, relatively slow hit speed and less raw damage than Electro Wizard. Each hit applies one Pressure stack to the corresponding target. Sustained focus progressively worsens their movement, attack speed and damage vulnerability. See accepted shared Pressure rules. Effect capped, timed, refreshing, nonincreasing slow magnitudes. Exact cost, HP, range, stats and Pressure values TBD.

### #45 — Evo Tornado
**Kind:** Custom Evolution · **Status:** Active

Normal displacement plus exactly one Pressure stack per cast to every affected enemy, not per damage tick. Standalone benefit: modest movement slow persists after pull ends. Synergy: Wind Wizard can progress chosen targets from Pressure I to II/III, but neither card requires the other. Preserve accepted Pressure cap, refresh and expiry rules.

### #46 — Evo Earthquake
**Kind:** Custom Evolution · **Status:** Active

After the normal three ticks resolve, the spell area remains a latent seismic zone for X seconds. A qualifying card deployed into that area by **either player** triggers one additional heavier earthquake tick. Opponents pay a placement tax, while a friendly Miner or Goblin Barrel can deliberately trigger the zone. Multiple deployments potentially generate more ticks; exact trigger limit/cooldown remains unresolved. Define what counts as placement, special deliveries, coverage, bonus tick damage and tower/building modifiers.

### #47 — Evo X-Bow
**Kind:** Custom Evolution · **Status:** Exploratory

Candidate A: apply a knockback on acquiring/switching targets, useful as defensive/support displacement, less direct win-condition value. Candidate B: during setup charge a large opening arrow that damages the target and surrounding area, then return to normal. Candidate C: first X attacks deal AoE. Candidate D: first X attacks are straight-line piercing arrows. Opening giant arrow and piercing shots were recommended for first tests; no candidate selected by the user. Avoid accidentally making prolonged tower lock oppressive.

### #48 — Hero Cannon Cart
**Kind:** Custom Hero · **Status:** Exploratory

On activation, temporarily siege/anchor the Cart at its current position for X seconds. While stationary it attacks in its relevant local range using a special flak cannon attack, possibly AoE smoke/shrapnel damage or single-target. Then resumes mobile behavior. Flak AoE was suggested; no finalized choice. Delaying the Cart can let friendly troops catch up, but a bad position wastes time/elixir. Explicitly avoid long-range remote artillery that duplicates the discussed Hero Bowler approach. Define attack mode, targeting (including air), duration, cost and interaction with loss of mobile shield/HP.

### #49 — Pyromancers
**Kind:** Original paired troop · **Status:** Active

Two complementary fire-themed troops. Front unit is bulkier, uses a continuous close-/medium-range flame stream with steady damage (no Inferno-style ramping). Back unit is squishier, longer ranged and throws a single-target sticky substance at relatively high cadence. Sticky stacks up to three on one enemy, adding stacks/refreshing duration on repeat hits. Any eligible fire damage, whether from partner or another fire source, ignites the Sticky target and causes burn damage over time. Exact stack scaling and burn triggering TBD; see shared Sticky/Burn rules. Deliberately poor against swarms, useful as sustained single-target focus and fire-archetype support. Do not add broad flame splash just to fix this weakness.

### #50 — The Squad
**Kind:** Original formation troops · **Status:** Active

Five members: three new bulky low-damage helmet/shield frontliners and two ordinary Archers. March in loose formation, relatively slowly, with some spacing. During first three qualifying projectile attacks against formation, it receives approximately 50% projectile damage; melee/regular non-projectile damage is full. Once charges are spent, shields break, formation ends and all five move/target individually. All units attack normally throughout. Suggested cleaner accounting: 3 shared formation-block charges, one consumed per projectile event, mitigation for all affected members (rather than each splash victim consuming a charge). Resolve splash, spell targeting, individual shield HP, speeds, cost and charge semantics.

### #51 — Evo Freeze
**Kind:** Custom Evolution · **Status:** Exploratory

Normal Freeze creates a temporary attackable spooky ice creature. While it survives, it supplies ONE candidate lingering effect: A, friendly troops entering its area gain move/attack speed; B, enemies initially frozen remain slowed after hard Freeze ends. User considered both, assistant preferred B for coherent thawing and counterplay. Destroying the creature should end its secondary effect and leave effectively normal Freeze. Do not automatically combine both effects. Define radius, duration, creature HP and exact boost/slow. The seasonal concept is snowy/Halloween-themed; no sound or art assets included here.

### #52 — Hero Freeze (activated spell)
**Kind:** Custom Hero-style spell · **Status:** Active

Unlike Fireball/Lightning, its **initial cast changes**: a Blizzard slows enemies and showers an area with repeated damaging icicles instead of immediately hard-freezing them. Optional extra-elixir activation then freezes enemies damaged/marked during the previous X seconds. Hard freeze must be significantly shorter than normal Freeze's ~4 seconds, because targets have already taken damage and been slowed. Suggested 1.5–2 sec starting test. Define whether victims must remain in area; duration, damage, cost and eligibility TBD.

### #53 — Evo Giant
**Kind:** Custom Evolution · **Status:** Exploratory

A: Giant starts carrying a rock. When a ground enemy enters range, he throws it once, dealing meaningful damage and Snowball-like strong knockback. Rock consumed; Giant reverts to ordinary building-targeter. Opponent could bait the throw with a cheap unit. B: First building/Crown Tower punch deals approximately +100% damage (double), then normal Giant. The former helps one interaction on approach; latter only rewards connection. No option selected. Official rage-based Giant design was subsequently discussed; retain both custom candidates alongside it.

### #54 — Hero Electro Giant
**Kind:** Custom Hero · **Status:** Active

Ability places a stationary lightning rod at Electro Giant's current position, lasting roughly 10 seconds; Giant continues moving. A dynamic lightning line forms between rod and Giant. When enemies cross/enter it, the rod discharges one bolt damaging enemies along the line, potentially briefly stunning/resetting. Repeatable after internal cooldown around 2–3 seconds (user leans 2). Rewards geometry, punishes certain kites/surrounds and naturally combos with displacement such as Tornado. Suggested: attackable rod, disappears if Giant dies, trigger on new crossings rather than automatic hits on enemies standing in line. Not finalized. Cost, width, range limits, duration, rod HP and damage TBD.

### #55 — Evo Goblin Machine
**Kind:** Custom Evolution · **Status:** Active

After its first death, remains downed for a few seconds, then repairs and revives once with approximately 50% maximum HP. User explicitly rejects an attackable repair object (too similar to Phoenix Egg) and full HP resurrection. Repair downtime and partial health are the intended tradeoffs. Exact duration, potential interrupts and targeting/charge reset rules TBD.

### #56 — Hero Goblin Machine
**Kind:** Custom Hero · **Status:** Active

Fires a grapple forward; if it strikes an eligible opponent, it pulls the Machine itself rapidly to the opponent, not vice versa. Landing deals AoE damage and AoE stun. Dive has risk; suggested no immunity/damage reduction and no Crown Tower grappling to preserve counterplay. Determine aim, first-hit targeting, range, collision, interruption, stun and damage.

### #57 — Hero Bomber
**Kind:** Custom Hero · **Status:** Active

Throws a trap forward. When an enemy enters/passes over trigger area it detonates with good splash radius and modest knockback. Delayed area denial rather than a normal stronger bomb. Finite lifetime suggested. Define visibility, trigger rules, range, cost, trap limits and tower/building damage.

### #58 — Evo Goblin Demolisher
**Kind:** Custom Evolution · **Status:** Active

Every second (or every X) attack drops an additional ground dynamite that detonates roughly a second later. Delayed extra AoE becomes less reliable against fast-moving targets. Original periodic miniature bomber spawns were rejected for the Evo on thematic grounds. Define placement, delay, damage, radius, timing and cycle.

### #59 — Hero Goblin Demolisher
**Kind:** Custom Hero · **Status:** Exploratory

**Preferred:** Miniature suicide bombers emerge forward from his carried barrel/body for a limited duration/count. Each is Skeleton-fragile (one hit kills), runs toward a target and explodes for AoE if it connects. User prefers Demolisher continuing normal movement and attacks while releasing them.

**Shelved alternative:** Stop normal behavior, charge forward like death-run and self-destruct on first target for a much larger explosion. Base 4 plus ability 2 elixir would effectively sacrifice a 6-elixir investment; enormous explosion required to justify it, creating hard balance problem. Retain alternative, do not prioritize. Define bomber count, spawn rate, HP, speeds, targeting, damage and cost.

### #60 — Hero Dart Goblin
**Kind:** Custom Hero · **Status:** Active

**Preferred — Voodoo Tower:** Short post-death activation window lets player spend ability elixir to spawn a temporary stationary voodoo structure at/near Dart Goblin's death location. Same long range (important if he died already within tower range) and similar/same attack speed, lower damage, roughly Dart Goblin HP, finite lifetime. Opponents can destroy it or wait it out. Tower targeting and duration TBD.

**Rejected/secondary invisibility:** Activated invisibility until timer expires or first instance of damage reveals him; spells and splash remain answers. Too close to Archer Queen in the user's view. Preserve as historical alternative only.

### #61 — Evo Goblins
**Kind:** Custom Evolution · **Status:** Active

Stabs apply and maintain shared movement-dependent Bleed (see #16 and shared system). First fresh application causes one immediate Bleed tick. Subsequent stabs refresh the timer without repeating the initial tick. Stronger against moving tanks being kited/surrounded, less added damage against static targets. Define Bleed timing, values and cycle jointly with Evo Arrows.

### #62 — Evo Spear Goblins
**Kind:** Custom Evolution · **Status:** Active

Each member's first attack is a larger spear with extended maximum range. Damage scales with distance at impact (user's intended fast-target interaction), so slower approaching units remain far away and take more damage, whereas rapid gap-closers reduce bonus before projectile lands. After first throw, each Goblin returns to normal. No splash/pierce needed. Decide exact origin for distance measure (spawn/launch point versus moving attacker), projectile speed, minimum/max damage, tower modifier and range.

### #63 — Evo Goblin Gang
**Kind:** Custom Evolution · **Status:** Active

Add a non-attacking masked Tribe Leader/Shaman to the Gang's existing members (original concept says five). When any member dies, he stops moving and channels a resurrection. The link is global for the members of his own deployment, irrespective of where they died. Revived unit appears near him in a formation resembling the original Gang. While any member is dead, he stays stationary and keeps reviving until everyone is alive, then resumes walking. Repeated deaths may keep him pinned. Survives Log but dies to Arrows. Main intended counterplay: kill Shaman rather than repeatedly killing members; splash can hit formation. Unlimited repeated resurrection while he lives is the intended exploration; define per-unit channel, ordering, interruption, revived HP, group tracking and exact roster size.

### Parked, unnumbered — Hero Firecracker
**Key:** hero-firecracker · **Kind:** Custom Hero · **Status:** Parked

Fires a rocket into the air, raining fixed damage continuously onto an area for a duration. User requested shelving if overlapping previous ideas; we parked it because of similarity to persistent remote zone effects (e.g., custom Hero Electro Wizard storm cloud). Not active, no implementation priority. Preserve for differentiation later.

### #64 — Evo Mini P.E.K.K.A
**Kind:** Custom Evolution · **Status:** Active

Below roughly half max HP, enters Rage-like state granting increased movement and attack speed. Mini P.E.K.K.A is a fast single-target assassin, distinct from the heavy P.E.K.K.A tank. No splash or protection from swarms. Suggested once-triggered state lasts through remaining life even if healed. Original kill-stacking speed buff rejected because the assassin is not supposed to chain many kills. Threshold, boosts, healing interaction and cycle TBD.

### #65 — Evo Sparky
**Kind:** Custom Evolution · **Status:** Exploratory

Two dormant flying spheres, Operators, accompany Sparky. On otherwise fatal hit they activate and supply electricity, keeping Sparky operational. Each is fragile and can be destroyed in one qualifying hit. Single-target attacks remove Operators separately, while splash can remove both together. They are intended as emergency life-support layers rather than a generic HP increase. User leans toward Sparky continuing to move and attack rather than becoming stationary; recommended to preserve normal behavior, but revisit. Define active HP/targetability, loss of Operators, handling of fatal hit, whether Operators themselves are targetable, how ground-only attacks/spells interact with their flying appearance, charge/reset and final death. Explicitly unresolved.

### #66 — Hero Bats
**Kind:** Custom Hero · **Status:** Active/exploratory

Track damage Bats deal to each enemy during a short window. Activation immediately applies additional damage to each affected surviving target based on the accumulated damage. User wants activation while attacking or potentially after Bats die. Use timed marks, maximum damage/stack cap and separate target-specific accumulation. Exact multiplier, ability cost, expiration, post-death grace and tower modifier TBD. Rewards fast attacks, does not improve survivability.

### #67 — Hero Tesla
**Kind:** Custom Hero · **Status:** Exploratory

A: charges and delivers one massive single-target electrical hit, simple burst. B: temporary increased attack speed; each Tesla attack gives a charge buff to a friendly unit (user proposed newest unit; nearby/newly deployed selection needs definition). That ally's next attack discharges extra damage, possibly stun. Preferred richer support concept, rewards nearby push. Suggested maximum one held charge per troop and initial testing without stun to prevent lockouts. Duration, recipient selection, charge cooldown, cost and damage TBD.

### #68 — Evo Fisherman
**Kind:** Custom Evolution · **Status:** Active

Hook does not immediately bring target to Fisherman. Instead pulls them toward him over discrete stages (example four ticks), during which the victim cannot move/attack independently but can be damaged. Can cross river/bridge as normal; normal arrival slow remains. Creates vulnerable traversal time. Avoid prolonged hard crowd control; suggested short total duration around 1–1.5 seconds. Clarify interruptions, dead targets, charge resets and exact tick timing.

### #69 — Hero Mother Witch
**Kind:** Custom Hero · **Status:** Active

Cone ahead applies slow and disarm for a few seconds (roughly three proposed). Enemies cannot attack and walk slowly forward. Unresolved whether they retain ordinary movement/targeting or are forced to march; ordinary movement is the recommended safer starting model, possibly ~2 seconds. Do not automatically transform enemies into pigs. Cone, target type, cost and duration TBD.

### #70 — Evo Cannon Cart
**Kind:** Custom Evolution · **Status:** Active

Mobile Cart carries an oversized cannonball on top. When first/mobile HP bar is depleted and Cart transforms into stationary cannon/building, ball drops from the Cart and rolls forward a defined distance, damaging and knocking back enemies in its path. One-time transformation trigger. **Not fired from the cannon barrel; no extra mini-cannon.** Original cannon remains stationary after transformation. Suggested 3–4 tile roll and substantial knockback with modest damage; tower damage, direction, range, width and cycle TBD. Opponent controls timing by destroying the mobile form; melee and ranged counters can interact differently.

### #71 — Evo Goblin Curse
**Kind:** Custom Evolution · **Status:** Exploratory

A: initial immediate burst before normal per-second damage ticks. User worries threshold strong enough to kill Goblins makes swarm transformation excessive, weaker burst does little against heavy targets. Shelving suggested.
B (preferred for testing): transformed Goblins receive brief invulnerability (~0.5 seconds), allowing them to approach/attack before death. Spell gains no extra killing ability, just better payoff for successful transformations. Suggested protection ends on first attack or duration expiry, whichever comes first. Exact duration, health/targeting, spell interactions and cycle TBD.

### #72 — Evo Goblin Hut
**Kind:** Custom Evolution · **Status:** Active/exploratory

Four Spear Goblins mounted atop Hut; they are not independently attackable and attack approaching enemies while Hut spawns normally. Optional: roof Goblins join its usual death-spawn pool. Suggested initial tests with three roof Goblins or no additional death-spawn to avoid huge continuous DPS plus final swarm. Those are balance suggestions, not replacements for user's four-Goblin proposal. Destroying Hut removes mounted attackers. Define mounted targeting, damage, range, death-spawn choice, cost/lifetime and cycle.

### #73 — Angel of Death (AoD)
**Kind:** Original melee troop · **Status:** Parked/obsolete for now

Original 4-elixir offensive counterpart to Battle Healer: more melee damage, much squishier. On deployment targets one important enemy within an area, with highest current HP preferred over highest elixir so a tank in a swarm can be struck. Original tier idea: execute 1–3 elixir troop; approximately 50% HP damage for 4–6; approximately 30% for 7–9. Could use individual higher-cost tiers. Do NOT target multiple low-cost units by default.

User later chose to explore hybrid HP-threshold/percentage model. Prototype: execute at or below 400 current HP; otherwise 50% current HP damage capped at 900. This hard threshold produces a discontinuity (400 dies, 401 takes ~200). Suggested continuous hybrid formula: min(remaining HP, 900, max(400, 0.5 * current HP)). One target, local deployment radius suggested 2–2.5 tiles, troops only, controlled landing location. Suggested lower cap 600–750 after comparing with Lightning. Highest HP versus prioritizing executable enemies remains unresolved. All values provisional, not accepted balance. The user subsequently explicitly parked AoD and its Evo. Do not implement or include in active counts.

### #74 — Evo Angel of Death
**Kind:** Custom Evolution of original card · **Status:** Parked/obsolete for now

Original A: upgrade execution one tier, kills up to 4 elixir and shifts higher damage tiers. B: empower the Angel's sword/post-deployment combat, exact extra effect unspecified. Alternatives suggested during hybrid exploration: Death Sentence mark on landing target to improve the Angel's follow-up damage; Soul Harvest, first two successful melee attacks restore a modest amount of own HP. None finalized. Preserve both original and suggested directions. Entire concept is parked with #73.

## 5. Official versus custom comparison notes

These are the official designs **as described in our historical discussions**, not a verified current roster or current patch specification. The official implementations are benchmarks, not additional custom concepts to import. When integrating current official information, keep separate source/version identifiers and independently verify it.

| Card/form | Official design discussed | Our custom design retained | Design lesson |
| --- | --- | --- | --- |
| Hero Electro Wizard | Locks onto two targets, dealing damage and repeatedly stunning them for a brief activated duration | Sends a remote storm cloud to attack at range | Official version is simpler and more directly amplifies his dual-target reset identity; custom cloud extends his threat geometry and risks remote stun-lock if poorly constrained. |
| Evo Electro Giant | Periodic large-area pulse reduces affected units' level | No custom Evo was settled; our custom **Hero** is the lightning rod (#54) | Level reduction affects damage/HP breakpoints and may snowball in beatdown, depending on stacking, uptime and radius. Our Hero has a distinct positional role. Do not confuse its type with Evo. |
| Evo Giant | Enraged attacks and Rage left behind for supporting troops, as described by Omar | Opening rock or doubled first punch (#53) | Official version is intuitive and encourages coordinated ground pushes; our rock has a baiting/interaction dimension, while double punch preserves the normal path to connection. |
| Evo Mirror | Mirrors an evolved form, potentially even without owning/equipping that Evo; user described mirroring a Hero as producing its Evo | Same-cost, same-level Evolution-cycle-advancing base-card rework (#40) | Official concept emphasizes immediate enhanced copying; custom rework emphasizes future cycle acceleration. Both may be meta-defining. Do not collapse these into one mechanic or classify our rework as an approved custom Evo. |

The user especially wanted official-versus-custom comparison to survive future releases. Never remove a custom form from the catalog merely because an official form now exists.

### Gap tracker rules

For each official or original base card, separately track Evolution and Hero availability:
- 🟢 Official exists
- 🔵 Our active concept exists
- 🟢🔵 Both official and custom concepts exist (both records retained)
- ❌ Neither exists
- ⚪ Parked concept (does not fill an active gap)

An original Champion is not an official Hero and should be tracked separately. Reworks do not automatically fill an Evolution/Hero gap. A card with two covered columns can be hidden from the remaining-gap view, but never deleted from the full catalog. Original cards are included; parked original cards can be filtered out by default. Do not use the historical official gap tables as authoritative current roster data, because prior tables contained inconsistencies and the official roster changes.

## 6. Design and balancing principles

These principles summarize recurring decisions made during the conversation:

1. **Identity first, novelty second.** An effect can be excellent without a new status or mechanic. Some cards simply want a more powerful version of their main action (e.g., a critical hit), while others benefit from a distinct interaction.
2. **Preserve meaningful counterplay.** Decide which matchups a form should improve and which weaknesses it should deliberately retain. A high-DPS assassin should not automatically receive splash, a win condition should not automatically gain immunity to defensive structures, and a summoner should offer a clear way to stop its summons.
3. **Use spatial and timing decisions.** Bait an opening attack, attack from a different angle, avoid lining up support troops, time an optional activation, or position around a temporary zone. Readable decisions are more valuable than an indiscriminate stat buff.
4. **Swarm survivability often matters more than raw DPS.** A fragile swarm rarely benefits from extra offense if one cheap answer removes all members. Protection can help, but it should not invalidate every splash counter. Shared charges, one special leader, a temporary reinforcement, or a conditional revival create stronger counterplay than universal immunity.
5. **Limit compounding effects.** Explicit caps, internal cooldowns, shared durations, and nonrecursive triggers are important for per-hit damage, revival loops, chain effects, and effects that refresh.
6. **Account for total elixir and tempo.** Hero cost is incremental, but a sacrifice or temporary loss of base attacks also has an opportunity cost. Do not equate a nominal cost advantage with a balanced interaction; possession, resurrection and free additional units can remove enemy value and create friendly value simultaneously.
7. **Prefer understandable activation requirements.** One-time opening attacks, limited charges, fixed cooldowns and visible marking can be communicated clearly. Distinguish user-triggered abilities, deployment triggers, periodic triggers, death effects, and successful-hit conditions.
8. **Preserve base behavior when special effect ends.** A limited charge, projectile or opening attack should return to normal combat unless transformation or permanent dismount is explicitly part of the concept.
9. **Test cycle/control, beatdown, bridge spam and split-lane scenarios.** Cycle decks magnify effects on cheap cards and access to forms. Beatdown magnifies scaling and support synergies. Bridge spam can exploit delayed area control and momentum. Split-lane interactions should remain deliberate, not accidental.
10. **Treat official designs and custom designs as separate experiments.** Compare them on clarity, identity, skill expression, counterplay, balance risk and affected archetypes; do not compare on originality alone.

## 7. Custom concept demonstration and validation

This is the design-specific companion to the separately prepared application workflow document. It does not include implementation code or game assets. The website should offer a concept page with mechanics, provisional stats, design notes, alternatives, and a demonstration entry point.

Use an independently implemented, visually distinct illustrative arena: readable opposing sides, objectives, chokepoints and movement lanes; original or authorized visual assets; no copying proprietary game levels, UI or characters. Label all custom demonstrations as unofficial concept simulations. Do not claim the demo is actual live-game footage or modify the live game to implement these concepts.

### Practical stages

1. **Scripted visualization:** Short deterministic scenarios showing exact trigger and effect. Play, pause, reset, slow playback and optional ability button. Show active status indicators and health changes clearly.
2. **Reusable scenario definitions:** Store initial entities, positions, scripted events, trigger conditions, expected outcomes, playback duration and parameters. Avoid custom-renderer code for each concept.
3. **Constrained interactive sandbox:** Let an editor change positions, timing or prototype parameters and re-run the interaction. Separate combat rules from presentation. Keep deterministic replay and versioned parameters.
4. **Optional deeper simulation:** Only after validating the simpler demo pipeline, add automatic movement, target selection, projectile flight, attacks and scenario rules. Do not require an entire competitive-game recreation to demonstrate one mechanic.

### Representative acceptance scenarios

These are specifications for the behavior to demonstrate, not new card designs. Use generic test entities or original equivalents where official characters are not authorized.

| Concept | Positive scenario | Counterplay / negative scenario |
| --- | --- | --- |
| Waterfall | Two targets cross the selected bridge and receive damage/slow | Placement elsewhere rejected; troops outside the allowed area unaffected |
| Water Spirit | Landing on frontline sends wave through enemies behind it | Targets outside line unaffected |
| Ice Hut / Evo | Pulses slow without harm; Evo deployment performs one freeze/damage burst plus faster spirit spawns | No continuous damage attributed to normal slow pulses |
| Crow Witch / Evo | Crow count grows while enemy in range; all disappear on base Witch death; Evo survivors attack briefly then vanish | No direct Witch attack and no permanent invulnerable Crows |
| Mirage / Evo | Small untargetable apparitions strike once and disappear; Evo pulses push every eligible enemy toward opposing side | No radial push, no inward pull, no continuous displacement or persistent apparition troop |
| Cannon Cart Evo | Mobile form breaks; mounted ball drops and rolls; cannon remains stationary | No ball launch from barrel; no second trigger or additional cannon |
| Battle Healer Evo | Three special piercing hits create remote heal events | Fourth hit is ordinary |
| Goblin Machine Evo | Fatal damage → repair delay → one 50%-HP revival | No attackable egg or second revival |
| Furnace Hero | Incoming hit triggers one orbiting charge; lockout prevents simultaneous charge waste | Fatal hit launches at most one charge; unused charges disappear |
| Executioner Hero | Axe remains at fixed point and deals repeated damage | Executioner neither moves nor attacks until return |
| Pressure | I → II → III, additional hits only refresh; expiry clears effects | One Evo Tornado cast never creates multiple stacks per target |
| Bleed | One immediate tick on fresh application; distance produces additional ticks | Stationary marked troop only takes initial tick; refresh does not cause another |
| Golding | Third same-target hit freezes; later hit shatters for bonus damage | No freeze if hit condition not met; cannot repeatedly shatter same status |
| Goblin Hut Evo | Roof defenders attack while normal troops spawn | Mounted attackers cannot be separately targeted; death-spawn alternative remains configurable |
| Goblin Gang Evo | Member dies far away and respawns near Shaman, who remains stationary during channel | Shaman death ends future resurrection |
| Spear Goblins Evo | Slow-approaching target takes greater opening spear damage at impact distance | Fast gap-closer reduces distance-based bonus; later spears ordinary |
| Electro Giant Hero | Enemy crosses line between moving Giant and fixed rod, triggering discharge | Cooldown prevents immediate repeat; rod expiry ends interaction |
| Earthquake Evo | Deployment by either side during residual window triggers one bonus tick | No tick from ordinary movement or deployment after expiry |

All demonstrations should distinguish **illustrative scripted results** from tested combat outcomes. Use explicit parameters for experimental options rather than treating a speculative number as a shipped rule.

## 8. Handoff checklist

- [ ] All numbered entries #01–#74 preserved.
- [ ] Unnumbered Electro Wizard Evolution, Electro Wizard Hero, Skeletons Hero, and parked Firecracker Hero retained.
- [ ] Original cards, custom variants, Champions, reworks and shared statuses distinguished.
- [ ] Parked Water Toad, Skeleton Archers (and all its Evo variants), Angel of Death (and its Evo), and Hero Firecracker excluded from active implementation.
- [ ] Current Mirage Evolution uses one-direction knockback toward the opposing towers; obsolete suction preserved only as history.
- [ ] Latest accepted Furnace, Executioner, Bleed and Pressure refinements take precedence over earlier exploratory descriptions.
- [ ] Official releases never overwrite custom ideas; historical comparisons flagged as unverified against current game versions.
- [ ] Tentative balancing parameters and unresolved alternatives remain explicit.
- [ ] No artwork or asset references included.
