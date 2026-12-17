# Balance history rules

This is the maintained implementation and review reference for the owner's revision requests. Apply it to every season and every new patch. **The most recent instruction wins.** Keep source evidence and regression tests with exceptions; update this file whenever the owner changes a rule. Includes the latest S90 form-grouping and absolute-DPS revision.

## Sources, dates and values

- Import the latest **final, live** Classic/1v1 balance changes, including mid-season patches and separately stated global mechanics. WIP proposals, Merge Tactics and temporary C.H.A.O.S. modifiers do not become live Classic changes.
- Review primary notes and final reports/graphics together. Graphics often identify a component that the table calls “Other.” Do not mistake copied WIP introductions, source title typos or stale snippets for the final status.
- Preserve publication, retrieval and deployment dates separately. Record a sourced exact deployment day when available. A user-confirmed live-by date is valid evidence of availability **by** that day; label it Live by, retain the user's confirmation, and do not present it as an independently verified exact deployment date.
- If a pre-release adjustment was not itemized, retain the documented baseline with its provenance; do not invent a before/after pair or label a preview as a live balance event. A later live patch does not verify every earlier preview stat.
- Preserve source URLs, hashes, quotations, raw imported values and discrepancies. Guard corrections by update identity, source/date and exact original form/stat/endpoints/unit. Corrections must be idempotent and must refuse source drift.
- Display and compare absolute combat values at **Level 11 only**. Keep unknown levels unknown. Level-independent time/range/count/mechanic changes may still be shown. Explain independently corroborated Level 11 identification in evidence; do not claim the source explicitly labels a level when it does not.
- Prefer absolute HP/damage to percentage-only Evolution bonuses when reproducibly derivable. Use the actual raw base stat, Evolution multiplier and rarity-level multiplier, preserving integer rounding order. Do not multiply already rounded Level 11 HP/damage. Retain the bonus-removal context separately.
- Use both sides of the selected patch for attacker and defender. Dated reference observations may carry forward until a relevant edit invalidates them. Unknown-level, ambiguous, unconfirmed-date and conflicting changes invalidate affected references. Same-day snapshot observations cannot establish a pre-patch state.
- Never backdate current screenshots, future stats or unconfirmed developer previews into historical outcomes. Do not invent missing baselines or exact launch dates. Published new-card previews must be labeled and kept separate from confirmed kills and original approved screenshot observations.
- Check new cards/forms and newer patches. Bind original artwork to the correct form; keep scheduled releases distinct from observed availability. Do not recolor or generate substitute icons.

## Cards, forms and components

- Identical complete change sets for Base, Evolution or Hero appear once with the other forms’ artwork under **Also applies to**, across all seasons. A **BE edit** separates Base, Evolution and Hero cards only when their changes/categories differ. Compare complete edit sets before applying search; a shared row alone does not justify merging forms with different ability/shield edits. Preserve every original form/change ID and independent combat report. Repeat an explicitly shared buff in the relevant form cards; include each form's own nerf/buff. Do not let a Base buff hide an Evolution nerf.
- Classify each stat by its actual benefit, and preserve an explicit whole-card source classification when requested. Mixed form edits are Reworks. Lower recurring hit time is a buff; higher hit frequency is a buff. Longer Little Prince **Hit Speed Conservation** is a buff, not an attack interval.
- Compare one physical troop once when it is genuinely identical: Furnace Fire Spirit, Ram Barbarians, Giant Spear Goblins, Drill Goblins and similar spawned troops. Use explicit identity/component bindings plus equal level/scope/both endpoints; equal numbers alone do not prove identity. Preserve differing variants and all contributing source/change IDs.
- Shared troop buffs must appear on all explicitly affected host cards and versions, including Evolution hosts. Related-card captions must say Evo/Hero when appropriate.
- Component stats must bind to the actual component/attack. Never substitute parent damage for an unknown ability, spawn attack, rider, projectile, shield or alternate deployment.
- Keep Ground and Air Spirit Empress stats and artwork distinct everywhere, including reports and ranking rows. Keep summons and parent attacks distinct; never sum squad HP.

## Time, speed, rates and DPS

- Default recurring attacks to **Hit Time** in seconds. A reversible clock toggle shows reciprocal **Hit Speed** in hits/sec. Reserve the larger label/value layout's height so switching never shifts subsequent cards.
- Show **First Hit Time only**. Never derive “First Hit Speed” or hits/sec from a one-time first-hit delay. Remove duplicate first-hit rows, including Hunter. Do not treat deploy delays, conservation, charge accumulation or first spawn delays as recurring attacks.
- Bundle production time/rate, spawn time/rate and Void strike interval/rate into one toggle. Cooking intervals use pancakes/sec, Elixir production uses elixir/sec, and spawning uses spawns/sec. Their first delays remain separate.
- Space range dashes: `3.5 – 5`, `3 – 4.5`. Retain source radii in consistent tile units; do not add redundant square-area conversions or source-measuring commentary.
- **Latest DPS request supersedes earlier requests to hide DPS repetition.** Add a DPS metric alongside every relevant damage or recurring hit-time/speed change. Calculate from the matching attack, component and form: `damage × hits in one weapon attack ÷ recurring interval` (or `damage × hits/sec`). Use all simultaneous damage/timing changes at both endpoints.
- Show one DPS result per changed attack state in a card. When damage and its interval both change, calculate their combined result once. Reuse a matching source-reported numeric DPS pair rather than display it twice. Original symbolic `DMG / interval` rows remain raw evidence, not visible numeric substitutes.
- Preserve distinct ramp states, volleys, tower damage and ability phases. DPS from a full volley requires its independent projectiles/passes to connect; label that condition. Do not turn coordinated troop groups into combined HP or silently multiply ordinary per-unit DPS by army count.
- Prefer reliable dated damage and clocks for absolute DPS. Round **only the displayed calculated result**, normally to one decimal; retain full precision and evidence in the model. Preserve source rounding when reusing reported DPS.
- Visible DPS requires established **absolute before/after numbers**. Omit relative-only, unknown and unavailable rows entirely; never fill them with current/future screenshots. Retain estimates in audit data only. Name an attack when needed (for example **Bola DPS**, Rocket DPS); use plain DPS when unambiguous. Little Prince ordinary attack DPS must show all three established attack-speed states or be omitted; his Guardienne remains independent.
- One-use spells, charges, death/spawn impacts and suiciding troops have **no recurring DPS**. Omit the entire DPS row, including N/A and “one impact” placeholders. An explicitly recurring effect within one finite ability/cast may show numeric DPS during that window; do not extrapolate beyond it. Void uses **DPS during cast** at its explicitly named target-count tier, with a tooltip explaining that the tier must remain constant during the cast (at most three strikes). Do not append a vague “conditional” label.
- First-hit delays and hit-speed conservation do not change sustained DPS and do not acquire a fabricated recurring-rate/DPS row. HP, movement, radius and non-attack production changes do not acquire attack DPS.

## Combat arithmetic and targeting

- Include all changed eligible one-, two- and three-hit thresholds in both damage and HP directions. Use integer hit arithmetic and correct targeting, not general one-shot damage/HP division alone.
- Sort changed outcomes by the smallest affected threshold: **1↔2 first**, **2↔3 next**, **3↔4+ last**. Unchanged layer/pair context comes last. Reset a newly opened matchup browser to the first sorted result; stale saved choices must not mask this order.
- Every result needs a short concrete attacker→target sentence, with the correct Evo/Hero and attack name: “Mega Minion now defeats Furnace in 3 hits” or “Skeleton Dragon now survives 3 hits from Evo Archers Power Shot.” Do not repeat the same outcome in a separate long explanation.
- Normal repeatable attacks may show `4+`; single-use effects may not be cast repeatedly to reach a threshold. Prince charge is one charge; Fireball/Rocket/Lightning are one cast per comparison.
- Void has **one report per target-count tier**, not separate one/two/three-strike categories. Evaluate up to three strikes within the cast. Name the single-target tier **1-target Damage** consistently. Use `3 → survives` when the target survives the finite window, not `3 → 4+` or a duplicated full-cast “survives” report.
- Hero Ice Golem has three damaging blasts. Use per-blast damage, count the finite one/two/three-blast thresholds and include Goblins when the full sequence becomes lethal. Apply the same finite-window principle to other explicitly limited multi-hit abilities.
- Keep individual and valid paired attacks for Souldiers, Evolution Skeleton Barrel explosions, Evolution Wall Breaker/Runner impacts, Skeleton Dragons and Elite Barbarian spears. Both attacks must connect with the same target. Souldier **spawn damage is one shared burst**, not two bursts.
- Preserve known complete weapon attacks (Electro Wizard bolts, Executioner passes, Hunter pellets) separately from a single hit. Preserve individual/three-troop Musketeer volleys on both sides of their Elite rework. Do not combine large/swarming armies indiscriminately.
- Hero Mega Minion performs **one Warp impact then normal swipes**, not repeated Warps. Extra-swipe nerfs must be evaluated using both stages. Do not target Crown Towers with Warp.
- Honor air/ground restrictions. Royal Hog landings, Ghost spawn bursts and Skeleton Barrel explosions do not hit flying troops. Phoenix Egg is grounded; Phoenix is flying. Battle Ram/Ram Rider charges target buildings/Crown Towers, excluding troop dummies.
- A source statement that an interaction **still** works can be retained concisely as unchanged context when explicitly requested. Do not invent unrelated unchanged outcomes or conditionals to fill an otherwise empty patch.

## Shields, staged health and finite spells

- Treat body HP, shield HP and full **HP + shield** survival independently for every relevant unit/season. Unshielded Evolution HP may also be listed separately from Base HP. Do not label a shield break as a whole-unit kill.
- Excess damage from one hit does **not** overflow a protective shield into body HP. A P.E.K.K.A hit that breaks a shield needs another hit to kill the body. Separate volley projectiles and sequential Poison ticks can damage different layers.
- Lightning hits a given entity **once per cast**. Its three-target count does not allow hitting the same Wizard again after breaking his shield.
- Evaluate full Poison as its independently timed ticks within **one** cast. Include full-duration outcomes where dated damage supports them; never repeat the cast.
- Arrows has three independent waves in one cast. Guards shields surviving two waves is a shield interaction, not surviving two Arrows casts.
- Before the Cannon Cart shared-health rework, moving/stationary stages need separate damage and a new target/volley for the stationary cannon. After the rework, damage can carry through one continuous pool. Evaluate both phases under their actual rules, including potential nerfs to combined survival.
- Keep damage reduction, unknown projectile overlap and unverified protection qualified or excluded from definitive kills. Do not flatten protected units to raw HP.

## Towers and rankings

- Format tower results like troop results: icon tabs and the same result-card style. Keep Princess Tower, Cannoneer, Dagger Duchess, Royal Chef and King Tower separate. Use the Princess Tower icon for a source-specific Princess Tower interaction.
- “Crown Towers” does not automatically mean Princess Tower. If the source leaves the tower type unspecified, retain a generic labeled tower result instead of inventing named-tower outcomes. King Tower has its own result/icon when explicitly involved.
- HP/shot arithmetic alone does not prove a tower connection. Require source evidence or a validated timing/placement model. Include source-explicit tower-reaching interactions, such as unsupported Spirits, Phoenix Egg hatching, Barbarian Barrel attacks if unanswered and turret reach.
- Do not display unchanged `2 → 2` tower arithmetic as a mysterious conditional result. Explain genuine timing/placement conditions briefly.
- Show rankings as vertically stacked card entries. Show the selected stat's **old and new ranks**, highlight its current place, include the current neighborhood and **every crossed entry**, and allow vertical scrolling without hiding crossings behind an extra disclosure.
- Use competition ranking: ties share a rank and the next rank skips tied entries. Show entering/leaving ties clearly; do not equate the number of crossed named cards with ordinal rank movement. Recompute over the same deduplicated population at both endpoints.

## Layout and navigation

- Use 125% default display scale for Card Explorer, One-shot Explorer and Timeline. Preserve the separate Tier List route, sizing, data, exports, themes and saved rankings.
- Keep cards compact: use available width for long Barbarian/Goblin/Hut/Rage sections, avoid unnecessary nested panels and repeated prose, and remove redundant first-hit, effective-DPS and “0.1s faster” commentary. The new DPS rule permits real DPS metrics, not these verbose/symbolic notes.
- **What changes?** remains visibly present. Its Combat outcomes and Stat rankings buttons start unselected/collapsed; either opens details, and clicking the active button again collapses/deselects it.
- A card's View combat changes opens the correct report without changing Date/Month/Season grouping. Grouped reports cover every update in the selected period, including mid-season changes.
- A top jump icon reaches What changes. Clicking the large report-card icon returns to the **exact source stat/button most recently clicked**. Preserve keyboard focus and honor reduced motion.
- Navigating to another period returns to the page top, rather than preserving a deep scroll position. Timing toggles must not shift the layout. Check narrow widths down to 320px without page overflow.
- The shared single-use Hero/Champion ability rule spans the full grid width. Keep sourced exceptions and related-card icons.

## Accepted archive corrections to preserve

- S30: equivalent Furnace/Hut HP has equivalent eligible Hog thresholds. S32: one Hunter First Hit Time. S34: one absolute Giant Skeleton HP row; Ram Rider Bola Snare explicitly means the slow effect.
- S36: Barbarian's unanswered attacks versus Princess Tower are 2→1 with the tower icon. S38/S40 and all other seasons expose every supported combat outcome; no result is fabricated where dated evidence is absent. Compact Barbarian Hut.
- S41: November2 Phoenix Egg lifetime changes the undefended Princess Tower/hatching interaction. S42: December22 Mighty Miner emergency is documented in an S43 preview but belongs to its actual live date. Compact Rage/Goblin Hut.
- S44/S46/S48/S50: source formula-only DPS repetition stays out; the **new** calculated DPS rule now supplies real metrics. S48 Goblin deploy-delay rate and Ice Wizard Spawn Attack Area remain removed; their actual delay/radius stay.
- S52–S60: preserve derived absolute Evolution Knight/Barbarian/Recruit/Valkyrie/Archer/Firecracker/Mortar/Royal Giant/Tesla stats, exact integer rounding and independent Base/Evolution scopes. Show Hit Time defaults for Knight/Giant Spear Goblins. Keep Guards' Arrows-wave interaction and explicit Evo Battle Ram related captions.
- S61: Duchess dagger charge and burst attack interval are different metrics. Spirit HP differences require historical evidence: Heal Spirit was231 while Fire/Ice/Electro were230 in the relevant earlier period. Include every actually affected Spirit; do not group merely by equal numbers.
- S62–S70: preserve Wizard body/shield/combined reports, all changed Void tiers, full Poison versus Doctor, Machine versus Goblins and Mini P.E.K.K.A versus Wizard. Preserve verified deployment-day corrections and source-bound tower facts. Remove the withdrawn S68 Dart Goblin/Spear Goblin note and redundant Berserker DPS commentary; new real DPS metrics remain allowed.
- S73/S74: separate Spirit Empress artwork. S74's generic Crown Tower wording stays generic. S78: Base and Evolution Archers both survive the changed Cannon barrage. S79: Boss Bandit's lost one-hit kills precede Guards'2→3 and Cage3→4+.
- S81/S83: include Mega Minion extra-swipe changes. S81: Egg now survives The Log. S82/S83: preserve singles/pairs and ground-only landings. Remove Spear Goblin “amount unspecified.”
- S84: Hero Bowler fires3 shots instead of4; remove the extra percentage commentary and Rocket note. S85: Hero Tombstone continuous spawns2→0 is individually a nerf while its whole-card Buff badge remains; Ram charge does not hit Hero Magic Archer's troop dummy.
- S86: conservation0→0.3seconds is a buff, no reciprocal; spirit217-vs215 commentary removed. Keep source heal radius4→3tiles, not square areas. Separate Mortar Base buff/Evo nerf, Barbarians Base buff/Evo rework (Evo760→716HP), Goblins Base buff/Hero rework, and Drill rework with spawned-Goblin buff.
- S87: Fire Spirit buff applies to Base/Evolution Furnace. Hero Wizard gets2 Tornadoes instead of3. Preserve Wizard/Bomber/Battle Ram BE splits and shield/ability differences.
- S88: Cart mass is a nerf; note that Goblins can no longer push it. Barbarian Barrel no longer fully counters Wall Breakers. Evolution Skeleton Barrel is a nerf, with no unnecessary Base-comparison panel. Remove source-measuring wording from Skeleton spawn radius.

## Completion checks

- Test the actual new mechanics and regressions, not just duplicated implementation formulas. Recheck global priority, valid targeting, finite windows, shield layers, source guards, form scopes, dated DPS, simultaneous changes and missing-evidence behavior.
- Build and integrity-check original artwork; exercise dates, grouped seasons, modes/toggles, return/jump/top navigation and desktop/mobile layouts in a browser.
- Keep original approved data/evidence intact; publish only explicitly intended `preview-site/` files through the established GitHub main→Vercel workflow. Preserve concurrent work, use normal pushes, and verify the live built files. Private source archives, credentials and the root application must not be staged.
