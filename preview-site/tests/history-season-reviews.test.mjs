import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import '../history-data.js';
import '../history-verifications.js';
import '../history-season-reviews.js';
import '../one-shot-model.js';
import '../history-model.js';
const raw=HISTORY_DATA.updates.filter(u=>u.effectiveDate>='2025-01-01');
const reviewed=raw.map(HistoryModel.verifiedUpdate);
const patch=(date,name,stat,form)=>{const u=reviewed.filter(u=>(u.originalEffectiveDate||u.effectiveDate)===date).find(u=>u.changes.some(c=>c.cardName===name&&(!stat||c.stat===stat)&&(!form||c.formType===form)));assert.ok(u,`${date} ${name} ${stat}`);return [u,u.changes.find(c=>c.cardName===name&&(!stat||c.stat===stat)&&(!form||c.formType===form))];};
const cards=JSON.parse(readFileSync(new URL('../index.html',import.meta.url),'utf8').match(/<script id="catalog-data" type="application\/json">(.*?)<\/script>/s)[1]).cards;
const rows=OneShot.build(cards).rows;
test('all 40 original updates / 570 deltas have guarded reviews and all 22 final reports are linked',()=>{
 assert.equal(raw.length,40);assert.equal(raw.reduce((n,u)=>n+u.changes.length,0),570);
 assert.equal(Object.keys(HISTORY_SEASON_REVIEWS.updates).length,40);
 assert.deepEqual([...new Set(reviewed.map(u=>u.seasonReview.season))].sort((a,b)=>a-b),Array.from({length:22},(_,i)=>67+i));
 for(const u of raw){const before=JSON.stringify(u),v=HistoryModel.verifiedUpdate(u);assert.equal(v.seasonReview.reviewedChanges,u.changes.length);assert.equal(JSON.stringify(u),before);assert.deepEqual(HistoryModel.verifiedUpdate(v),v);for(const c of u.changes){const r=HISTORY_SEASON_REVIEWS.updates[u.id].changes[c.id];assert.deepEqual(r.expected,[c.cardFormId,c.stat,c.before,c.after,c.unit]);assert.equal(r.patch.primaryEvidence.quote,c.quote);assert.match(r.patch.primaryEvidence.sourceHash,/^[a-f0-9]{64}$/);}}
 for(let season=67;season<=88;season++)assert.ok(reviewed.some(u=>u.seasonReview.season===season&&u.reviewSources.some(url=>url.includes(`/season-${season}-balance`))));
});
test('guards refuse revised identities, values, units, stats, sources or dates',()=>{
 for(const u of raw){const c=u.changes[0];for(const key of ['cardFormId','stat','before','after','unit']){const altered={...c,[key]:typeof c[key]==='number'?c[key]+1:String(c[key])+' changed'};const v=HistoryModel.verifiedUpdate({...u,changes:[altered]});assert.deepEqual(v.changes.find(x=>x.id===c.id),altered);}
  assert.equal(HistoryModel.verifiedUpdate({...u,effectiveDate:'2020-01-01'}).seasonReview,undefined);
  assert.equal(HistoryModel.verifiedUpdate({...u,sourceUrl:'https://example.com/'}).seasonReview,undefined);
 }
});
test('stat-specific percentages and time/rate units agree across the complete review',()=>{
 for(const u of reviewed)for(const c of u.changes){const p=HistoryModel.changePresentation(u,c);assert.ok(!JSON.stringify(p).includes('NaN'));if(c.presentationPercent!==undefined)assert.equal(p.percent,c.presentationPercent);if(c.presentationRate)assert.deepEqual(p.rate,c.presentationRate);if(c.unit==='seconds'&&c.presentationRate?.unit==='hits/sec'){assert.ok(c.before>0&&c.after>0);assert.ok(Math.abs(Number(p.rate.before)-1/c.before)<.001);assert.ok(Math.abs(Number(p.rate.after)-1/c.after)<.001);}}
 const [u,c]=patch('2025-01-07','Spear Goblins','First Hit Time');assert.deepEqual([c.before,c.after],[.3,.4]);assert.equal(HistoryModel.changeCategory(u,c),'nerf');
 const [ru,rc]=patch('2026-08-04','Rune Giant','Hitpoints');assert.equal(HistoryModel.changePresentation(ru,rc).percent,'+5.8%');assert.equal(HistoryModel.changeCategory(ru,rc),'buff');assert.match(rc.presentationNote,/-30%/);
 const [cu,cc]=patch('2026-10-06','Elixir Collector','Production Speed');assert.deepEqual([cc.before,cc.after],[13,15]);assert.equal(HistoryModel.changePresentation(cu,cc).percent,'+15%');assert.equal(cc.presentationRate.percent,'-13.3%');
});
test('conflicts retain primary endpoints and expose both sources instead of silently choosing a secondary value',()=>{
 for(const [date,name,stat,a,b] of [['2025-01-07','Royal Recruits','Charge Damage',273,266],['2025-07-07','Boss Bandit','Ability Cooldown',0,3],['2025-08-04','Witch','Heal per Skeleton',56,76],['2026-06-01','Rocket','Crown Tower Damage',371,342],['2026-08-04','Fire Spirit','Hitpoints',230,215]]){const [u,c]=patch(date,name,stat);assert.deepEqual([c.before,c.after],[a,b]);assert.ok(c.sourceConflict);assert.match(c.presentationNote,/RoyaleAPI/);assert.ok(u.reviewSources.includes(c.sourceConflict.sourceUrl));}
 const [,c]=patch('2026-10-19','Skeletons','Spawn Spread');assert.deepEqual([c.before,c.after],[.4,.5]);assert.match(c.presentationNote,/radius0.53/);assert.ok(c.sourceConflict);
});
test('raw-value normalization is explicit; unexplained levels stay hidden',()=>{
 for(const [date,name,stat,a,b] of [['2026-02-02','P.E.K.K.A','Heal Small',160,168],['2026-05-04','Giant Skeleton','Hitpoints',3617,3361],['2026-05-04','Giant Skeleton','Death Bomb Tower Damage',1070,688],['2026-05-04','Electro Giant','Reflected Tower Damage',128,97]]){const [u,c]=patch(date,name,stat);assert.deepEqual([c.before,c.after],[a,b]);assert.equal(c.levelReference,11);assert.ok(c.levelVerification);assert.ok(HistoryModel.level11Values(u,c));}
 for(const [date,name,stat] of [['2026-02-23','Wizard','Tornado Crown Tower Damage']]){const [u,c]=patch(date,name,stat);assert.equal(HistoryModel.level11Values(u,c),false);assert.match(c.presentationNote,/unverified/);}
 const [,h]=patch('2026-08-04','Battle Healer','Heal Radius');assert.deepEqual([h.before,h.after,h.unit],[4,3,'tiles']);
 const [,f]=patch('2025-08-06','Furnace','Hitpoints');assert.match(f.levelVerification.imageSha256,/^[a-f0-9]{64}$/);
});
test('missing bonus/rework rows are supplied with conservative dates and preview exclusions',()=>{
 const bonus=HISTORY_SEASON_REVIEWS.supplementalUpdates;assert.equal(bonus.length,1);assert.equal(bonus[0].effectiveDate,'2025-07-10');assert.equal(bonus[0].effectiveDateKnown,false);assert.equal(bonus[0].changes.length,4);assert.deepEqual(HistoryModel.historicalReferences(bonus[0],rows),[]);
 assert.equal(Object.values(HISTORY_SEASON_REVIEWS.updates).reduce((n,u)=>n+u.additions.length,0)+bonus[0].changes.length,42);
 for(const u of reviewed)for(const c of u.changes.filter(c=>c.reviewStatus==='preview')){assert.equal(HistoryModel.changeKind(c),null);assert.ok(!HistoryModel.damageChanges(u).some(x=>x.id===c.id));assert.equal(HistoryModel.referenceForChange(c,rows),null);}
 const [april]=patch('2025-04-09','Executioner');for(const c of april.changes.filter(c=>c.cardName==='Executioner')){assert.equal(c.reviewStatus,'preview');assert.equal(c.cardSource.url,'https://royaleapi.com/blog/season-70-balance-final-april-2025#evolved-executioner-nerf');}
 const [may]=patch('2025-05-05','Goblin Hut','Spawn Interval');assert.ok(may.changes.some(c=>c.cardName==='Goblin Hut'&&c.stat==='Hitpoints'&&c.after===1305));
 const [aug]=patch('2026-08-04','Battle Healer');assert.ok(!aug.changes.some(c=>c.cardName==='Battle Healer'&&c.unit==='damage'&&c.after===204));assert.ok(aug.changes.some(c=>c.cardName==='Battle Healer'&&c.unit==='damage'&&c.after===268));
});
test('confirmed deployment dates replace publication placement; conflicting dates remain qualified',()=>{
 for(const [date,effective] of [['2025-06-02','2025-06-03'],['2025-07-07','2025-07-08']]){const u=reviewed.find(u=>u.originalEffectiveDate===date);assert.equal(u.effectiveDate,effective);assert.equal(u.effectiveDateKnown,true);}
 for(const date of ['2025-01-07','2025-04-09']){const u=reviewed.find(u=>u.originalEffectiveDate===date);assert.equal(u.effectiveDateKnown,false);assert.match(u.effectiveDateBasis,/tentatively|incorrectly/);}
 for(const [date,season] of [['2025-03-31',70],['2025-06-28',73],['2025-09-25',76],['2025-11-21',78],['2025-11-26',78]]){const u=reviewed.find(u=>u.originalEffectiveDate===date);assert.equal(u.seasonReview.season,season);assert.equal(u.effectiveDate,date);}
 for(const date of ['2025-09-02','2026-04-06','2026-08-04','2026-10-06']){const u=reviewed.find(u=>u.originalEffectiveDate===date);assert.equal(u.effectiveDate,date);assert.equal(u.effectiveDateKnown,true);}
});
test('shared forms use explicit relationships and do not project differing Mortar timing or child stats into parents',()=>{
 const [u,c]=patch('2026-08-04','Goblins','Damage','base');assert.equal(HistoryModel.relatedCards(u,c).length,10);assert.equal(HistoryModel.affectedForms(u,c,rows).length,2);
 const [mu,mc]=patch('2026-08-04','Mortar','Hit Time','base');assert.deepEqual(HistoryModel.affectedForms(mu,mc,rows),[mc.cardFormId]);assert.equal(mu.changes.find(c=>c.cardName==='Mortar'&&c.formType==='evolution').before,4);
 const [,bc]=patch('2026-08-04','Suspicious Bush','Bush Goblin Hitpoints');assert.equal(HistoryModel.referenceForChange(bc,rows),null);
 const [du]=patch('2025-08-04','Dart Goblin','Damage','base');const visible=HistoryModel.displayChanges(du.changes);assert.equal(visible.filter(c=>c.cardName==='Dart Goblin'&&c.stat==='Damage').length,2);assert.ok(visible.some(c=>c.cardName==='Dart Goblin'&&c.stat==='Poison Cloud Duration'));
 const [au]=patch('2026-08-04','Fire Spirit');assert.equal(HistoryModel.displayChanges(au.changes).filter(c=>['Fire Spirit','Ice Spirit','Heal Spirit','Electro Spirit'].includes(c.cardName)&&c.stat==='Hitpoints').length,1);
});
test('cast totals, ongoing DPS, and preview stats cannot become ordinary one-hit attacks',()=>{
 for(const u of reviewed)for(const c of u.changes){if(c.damageScope==='cast'||c.unit==='dps'||c.reviewStatus==='preview')assert.equal(HistoryModel.changeKind(c),null);}
 const [,c]=patch('2025-04-09','Tornado','Damage');assert.deepEqual([c.before,c.after,c.damageScope],[168,84,'cast']);
});

test('bug-fix provenance stays on card badges while relative-only buffs remain visible',()=>{
 const [u,c]=patch('2026-02-02','Balloon','Hitpoints');assert.equal(HistoryModel.cardCategory(u,[c]),'fix');assert.equal(HistoryModel.changeCategory(u,c),'nerf');
 const [b,d]=patch('2025-02-11','Berserker','Damage per Second');assert.equal(HistoryModel.level11Values(b,d),true);assert.match(HistoryModel.changePresentation(b,d).after,/\+20%/);
});

test('S67 shows one PEKKA rework with inclusive defeated-troop HP tiers, and omits the later repeat',()=>{
 const [january]=patch('2025-01-07','P.E.K.K.A');
 const tiers=january.changes.filter(c=>c.defeatedTroopTier).map(c=>c.defeatedTroopTier);
 assert.deepEqual(tiers,[{name:'Small',minHP:0,maxHP:990,level:11},{name:'Medium',minHP:991,maxHP:1989,level:11},{name:'Large',minHP:1990,maxHP:null,level:11}]);
 const later=reviewed.find(u=>u.originalEffectiveDate==='2025-01-30');
 assert.equal(HistoryModel.displayChanges(later.changes).length,0);assert.equal(HistoryModel.timelineVisible(later),false);
 assert.equal(HistoryModel.timelineVisible(january),true);assert.equal(later.changes.length,5,'original provenance is retained');
});
test('S68 Rune Giant describes the projectile and attached-component nerfs once, with original provenance',()=>{
 const [february]=patch('2025-02-04','Rune Giant');
 const rune=HistoryModel.displayChanges(february.changes).filter(c=>c.cardName==='Rune Giant');assert.equal(rune.length,2);
 const projectiles=rune.find(c=>c.stat==='Enchantment Projectile Damage');assert.deepEqual([...new Set(projectiles.relatedCards.map(c=>c.name))],['Firecracker','Hunter']);
 assert.ok(projectiles.relatedCards.some(c=>c.name==='Firecracker'&&c.formType==='evolution'));
 const attached=rune.find(c=>c.stat==='Enchantment on Attached Troops');assert.deepEqual([...new Set(attached.relatedCards.map(c=>c.name))],['Ram Rider','Goblin Machine','Goblin Giant']);
 assert.match(attached.presentationNote,/Rider.*Rocket.*Spear Goblins/);
 for(const c of rune){assert.equal(c.cardLayout,'wide');assert.equal(c.relocatedFrom.effectiveDate,'2025-01-30');assert.match(c.sourceUrl,/season-68-balance-final-february-2025/);assert.equal(HistoryModel.referenceForChange(c,rows),null);assert.equal(c.classification,'nerf');}
});
test('S68 keeps two separate Chef cooking nerfs together and groups component buffs under their unit',()=>{
 const [february]=patch('2025-02-04','Royal Chef');const visible=HistoryModel.displayChanges(february.changes);
 const cooking=visible.filter(c=>c.cardName==='Royal Chef'&&/^(Minimum|Maximum) Cooking Time$/.test(c.stat)).sort((a,b)=>a.displayOrder-b.displayOrder);
 assert.deepEqual(cooking.map(c=>[c.stat,c.before,c.after,HistoryModel.changeCategory(february,c)]),[['Minimum Cooking Time',18,24,'nerf'],['Maximum Cooking Time',30,40,'nerf']]);
 for(const c of cooking)assert.equal(HistoryModel.changePresentation(february,c).rate,null,'only cooking time shown, no reciprocal Cook Rate row');
 for(const u of reviewed)for(const c of u.changes.filter(c=>c.cardName==='Royal Chef'&&/Cooking Time/.test(c.stat)))assert.equal(HistoryModel.changePresentation(u,c).rate,null,'Chef cooking BC keeps intervals without Cook Rate');
 for(const [leader,duplicate] of [['Fire Spirit','Furnace'],['Musketeer','Three Musketeers']]){const c=visible.find(c=>c.cardName===leader);assert.ok(c);assert.deepEqual(c.relatedCards.map(c=>c.name),[duplicate]);assert.equal(c.relatedCardsLabel,'Also applies to');assert.ok(!visible.some(c=>c.cardName===duplicate));assert.ok(february.changes.some(c=>c.cardName===duplicate),'raw child-form observation retained');}
});

test('S72 Hunter exception preserves the Base buff and all three separate Evolution rework stats',()=>{
 const [u]=patch('2025-06-02','Hunter');const hunter=HistoryModel.displayChanges(u.changes).filter(c=>c.cardName==='Hunter');
 const base=hunter.filter(c=>c.formType==='base'),evo=hunter.filter(c=>c.formType==='evolution');assert.equal(base.length,1);assert.equal(evo.length,3);
 assert.deepEqual(evo.map(c=>c.stat).sort(),['First Hit Time','Net Cooldown','Net Duration']);assert.equal(HistoryModel.cardCategory(u,base),'buff');assert.equal(HistoryModel.cardCategory(u,evo),'rework');
 for(const c of hunter){assert.equal(c.separateFormCard,true);assert.deepEqual(HistoryModel.relatedCards(u,c),[]);assert.deepEqual(HistoryModel.affectedForms(u,c,rows),[c.cardFormId]);}
 assert.deepEqual(evo.find(c=>c.stat==='First Hit Time').before,base[0].before);assert.deepEqual(evo.find(c=>c.stat==='First Hit Time').after,base[0].after);
});
test('S73 freeze nerf has source-backed Evolution scope without inventing a second imported delta',()=>{
 const [u,c]=patch('2025-07-07','Ice Spirit','Freeze Duration');assert.deepEqual([c.before,c.after],[1.2,1.1]);assert.equal(c.relatedCardsLabel,'Also applies to');assert.deepEqual(c.relatedCards.map(r=>[r.name,r.formType]),[['Ice Spirit','evolution']]);assert.equal(HistoryModel.affectedForms(u,c,rows).length,2);assert.ok(c.scopeVerification.sourceUrls.some(url=>url.includes('Ice_Spirit/Evolution')));
 const [may]=patch('2025-05-05','Goblin Hut');assert.ok(may.changes.filter(c=>c.cardName==='Goblin Hut').every(c=>c.cardLayout==='wide'));
});

test('S74 repeats shared stats in independent Base and Evolution rework cards',()=>{
 const [u]=patch('2025-08-04','Dart Goblin');const visible=HistoryModel.displayChanges(u.changes);
 for(const [name,baseCount,evoCount]of [['Dart Goblin',2,3],['Archers',1,3]]){const own=visible.filter(c=>c.cardName===name),base=own.filter(c=>c.formType==='base'),evo=own.filter(c=>c.formType==='evolution');assert.equal(base.length,baseCount);assert.equal(evo.length,evoCount);assert.equal(HistoryModel.cardCategory(u,evo),'rework');for(const c of own){assert.equal(c.separateFormCard,true);assert.deepEqual(HistoryModel.additionalCards(u,c,rows),[]);}for(const c of base){const shared=evo.find(e=>e.stat===c.stat);assert.ok(shared);assert.deepEqual([shared.before,shared.after],[c.before,c.after]);}}
 const spear=visible.filter(c=>c.cardName==='Spear Goblins');for(const c of spear){assert.equal(c.cardLayout,'wide');const related=HistoryModel.additionalCards(u,c,rows);assert.equal(related.length,4);assert.deepEqual(related.filter(r=>r.name==='Goblin Giant').map(r=>r.formType),['base','evolution']);assert.match(c.presentationNote,/Backpack Spear Goblins are unaffected/);}
 const [fu,fc]=patch('2025-09-02','Furnace');assert.equal(fc.stat,'Hot Spawn Interval');assert.deepEqual([fc.before,fc.after],[1.8,2.4]);assert.equal(HistoryModel.changePresentation(fu,fc).rate.label,'Hot Spawn Rate');assert.equal(fc.presentationRate.percent,'-25%');assert.match(fc.presentationNote,/regular spawn interval is unchanged/);
});
test('display-only Also applies to removes represented forms without changing semantic relationships',()=>{
 for(const raw of HISTORY_DATA.updates){const u=HistoryModel.verifiedUpdate(raw);for(const c of HistoryModel.displayChanges(u.changes)){const before=JSON.stringify(c),items=HistoryModel.additionalCards(u,c,rows);assert.ok(!items.some(r=>r.cardFormId===c.cardFormId));assert.equal(new Set(items.map(r=>r.cardFormId)).size,items.length);assert.equal(JSON.stringify(c),before);}}
 const [u,c]=patch('2025-07-07','Ice Spirit');assert.deepEqual(HistoryModel.additionalCards(u,c,rows).map(r=>r.formType),['evolution']);
});
test('shared rules use period-specific Champion and charging-form rosters',()=>{
 const u=reviewed.find(u=>u.id==='02760334-b8e3-5e70-9e30-3b6ff2b2a1f9'),rules=HistoryModel.gameplayRules(u);assert.equal(rules.length,3);const champion=rules.find(r=>r.id==='champion-cycle'),charge=rules.find(r=>r.id==='charge-reset');assert.equal(champion.relatedCards.length,8);assert.ok(champion.relatedCards.every(r=>r.formType==='base'&&cards.find(c=>c.name===r.name).rarity==='champion'));assert.equal(charge.relatedCards.length,6);assert.deepEqual(charge.relatedCards.filter(r=>r.formType==='evolution').map(r=>r.name),['Battle Ram','Royal Recruits']);assert.ok(!charge.relatedCards.some(r=>r.formType==='hero'));assert.deepEqual(HistoryModel.editorialNotices(u),[]);assert.ok(rules.every(r=>r.icon));
 const future={...u,id:'future-rule',presentation:{ruleCards:[{id:'new',title:'New shared rule',category:'rework',relatedCards:[]}]}};assert.deepEqual(HistoryModel.gameplayRules(future),future.presentation.ruleCards);
});

test('S76 distinguishes first-spawn delay, tick counts and removed Evolution HP bonuses',()=>{
 const [u,drill]=patch('2025-10-06','Goblin Drill');assert.equal(drill.stat,'First Goblin Spawn Delay');assert.deepEqual([drill.before,drill.after],[.8,1]);assert.equal(HistoryModel.changePresentation(u,drill).rate,null);assert.match(drill.presentationNote,/not the ongoing spawn rate/);
 const ticks=u.changes.find(c=>c.cardName==='Vines'&&c.stat==='Damage Ticks');assert.deepEqual([ticks.before,ticks.after,ticks.unit],[5,2,'count']);assert.equal(HistoryModel.level11Values({level:null},ticks),true);assert.equal(HistoryModel.changeKind(ticks),null);assert.deepEqual([HistoryModel.changePresentation(u,ticks).before,HistoryModel.changePresentation(u,ticks).after],['5','2']);assert.equal(u.changes.find(c=>c.cardName==='Vines'&&c.stat==='Total Damage').damageScope,'cast');
 assert.ok(u.changes.filter(c=>c.cardName==='Goblin Giant').every(c=>c.cardLayout==='wide'));for(const name of ['Goblin Cage','Valkyrie'])assert.match(u.changes.find(c=>c.cardName===name&&c.formType==='evolution').presentationNote,/bonus.*HP is removed/);
 for(const c of u.changes.filter(c=>/Slowdown Effect|Rage Boost|^Boost$/.test(c.stat)))if(c.presentationNote)assert.ok(!/from35%|to30%/.test(c.presentationNote));
 const combat={...ticks,unit:'damage'};assert.equal(HistoryModel.level11Values({level:null},combat),false,'count exemption must not establish unknown-level damage');
});

test('S77 contains the Elite Musketeer rework, with per-troop stats and unchanged Collector output',()=>{
 const [u]=patch('2025-11-03','Elixir Collector');const three=HistoryModel.displayChanges(u.changes).filter(c=>c.cardName==='Three Musketeers');assert.equal(three.length,8);assert.equal(HistoryModel.cardCategory(u,three),'rework');for(const [stat,a,b]of [['Hitpoints per Troop',721,883],['Ranged Damage',217,204],['Ranged DPS',217,170],['Hit Time',1,1.2]]){const c=three.find(c=>c.stat===stat);assert.deepEqual([c.before,c.after],[a,b]);assert.equal(c.levelReference,11);assert.ok(c.levelVerification.imageSha256);}
 const melee=three.find(c=>c.stat==='Bayonet Damage'),dps=three.find(c=>c.stat==='Bayonet DPS');assert.equal(melee.before,null);assert.equal(melee.after,314);assert.equal(dps.after,Math.round(melee.after/1.2));assert.equal(HistoryModel.changeKind(dps),null);assert.ok(three.every(c=>c.cardLayout==='wide'));
 const old=reviewed.find(u=>u.originalEffectiveDate==='2025-11-26');assert.ok(!HistoryModel.displayChanges(old.changes).some(c=>c.cardName==='Three Musketeers'));
 const collector=u.changes.find(c=>c.cardName==='Elixir Collector'&&c.stat==='Lifetime');for(const state of Object.values(collector.productionVerification).filter(s=>s?.regularCollections!==undefined)){assert.equal(Math.floor(state.lifetime/state.interval),state.regularCollections);assert.equal(state.regularCollections+state.deathElixir,8);assert.equal(state.total,8);}assert.match(collector.presentationNote,/stays 8 Elixir/);assert.ok(u.changes.filter(c=>c.cardName==='Phoenix').every(c=>/same stats.*HP and damage/.test(c.presentationNote)));assert.equal(u.changes.find(c=>c.cardName==='Spirit Empress').artwork,'spirit-empress-ground');
});
test('S78 retains one smarter-targeting fix and represents Lava Pup rounding only at Level16',()=>{
 const targeting=reviewed.filter(u=>u.seasonReview.season===78).flatMap(u=>HistoryModel.displayChanges(u.changes)).filter(c=>c.cardName==='Three Musketeers'&&c.stat==='Target Selection');assert.equal(targeting.length,1);
 const [u,c]=patch('2025-12-01','Lava Hound');assert.equal(c.unit,'mechanic');assert.equal(HistoryModel.changeKind(c),null);assert.ok(!HistoryModel.damageChanges(u).some(d=>d.id===c.id));const shown=HistoryModel.changePresentation(u,c);assert.match(c.stat,/Level 16 only/);assert.match(shown.note,/Other levels are unchanged/);assert.ok(!/Level\s*11|Lv\.?\s*11/i.test([c.stat,shown.before,shown.after,shown.note].join(' ')));assert.equal(shown.percent,null);
});


test('S81 BE Edits repeat verified shared buffs only within independent Evolution reworks',()=>{
 const [u]=patch('2026-03-02','Electro Dragon');const visible=HistoryModel.displayChanges(u.changes);
 for(const [name,shared,nerf,pair]of [['Electro Dragon','Hitpoints','Extra Chain Damage',[949,998]],['Executioner','Damage','Knockback',[168,179]]]){
  const own=visible.filter(c=>c.cardName===name),base=own.filter(c=>c.formType==='base'),evo=own.filter(c=>c.formType==='evolution');assert.equal(base.length,1);assert.equal(evo.length,2);assert.equal(HistoryModel.cardCategory(u,base),'buff');assert.equal(HistoryModel.cardCategory(u,evo),'rework');
  const repeat=evo.find(c=>c.stat===shared);assert.deepEqual([repeat.before,repeat.after],pair);assert.equal(repeat.sharedBaseChangeId,base[0].id);assert.equal(HistoryModel.changePresentation(u,repeat).percent,HistoryModel.changePresentation(u,base[0]).percent);assert.equal(HistoryModel.changeCategory(u,evo.find(c=>c.stat===nerf)),'nerf');assert.ok(repeat.scopeVerification.sourceUrl.includes('wip'));
  for(const c of own){assert.equal(c.separateFormCard,true);assert.deepEqual(HistoryModel.additionalCards(u,c,rows),[]);assert.deepEqual(HistoryModel.affectedForms(u,c,rows),[c.cardFormId]);}
 }
});
test('S81 scopes Barbarian troops, keeps Evolution HP unknown, and separates Spirit Empress artwork components',()=>{
 const [u]=patch('2026-03-02','Barbarians');const barbs=u.changes.filter(c=>c.cardName==='Barbarians'),expected=['Barbarians/evolution','Barbarian Barrel/base','Barbarian Barrel/hero','Battle Ram/base','Battle Ram/evolution','Barbarian Hut/base'];
 for(const c of barbs){assert.equal(c.cardLayout,'wide');assert.deepEqual(HistoryModel.additionalCards(u,c,rows).map(r=>r.name+'/'+r.formType),expected);assert.ok(c.scopeVerification.sourceUrls.some(url=>url.startsWith('https://note.com/')));}
 const hp=barbs.find(c=>c.stat==='Hitpoints');assert.deepEqual(HistoryModel.affectedForms(u,hp,rows),[hp.cardFormId]);assert.match(hp.presentationNote,/retain their bonus HP/);
 const spirit=u.changes.filter(c=>c.cardName==='Spirit Empress');assert.equal(spirit.filter(c=>c.componentVariant.id==='ground').length,2);assert.equal(spirit.filter(c=>c.componentVariant.id==='air').length,1);assert.ok(spirit.filter(c=>c.componentVariant.id==='ground').every(c=>c.componentVariant.artwork==='spirit-empress-ground'));assert.ok(spirit.every(c=>!c.artwork),'main artwork remains Air');
 const [,k]=patch('2026-02-23','Knight','Taunt Targets','hero');assert.match(k.after,/Goblin Giant’s Spear Goblins/);assert.ok(k.primaryEvidence.quote.includes('Goblin Giant’s Spear Goblins'));
 const [mid]=patch('2026-03-16','Arrows');assert.ok(mid.changes.some(c=>c.cardName==='Arrows'));assert.ok(!HistoryModel.displayChanges(mid.changes).some(c=>c.cardName==='Arrows'));
});


test('S82 Cannon damage and both S84 Tesla changes explicitly include only the additional Evolution form',()=>{
 for(const [date,name,stat,pair]of [['2026-04-06','Cannon','Damage',[212,202]],['2026-06-01','Tesla','Hitpoints',[1152,1182]],['2026-06-01','Tesla','Lifetime',[30,25]]]){const [u,c]=patch(date,name,stat);assert.deepEqual([c.before,c.after],pair);assert.deepEqual(HistoryModel.additionalCards(u,c,rows).map(r=>[r.name,r.formType]),[[name,'evolution']]);assert.equal(HistoryModel.affectedForms(u,c,rows).length,2);assert.ok(c.scopeVerification.sourceUrls.length>=2);}
 const [,c]=patch('2026-04-06','Cannon','Damage');assert.match(c.presentationNote,/barrage damage is unchanged/);
});
test('S83 component split and Giant Skeleton source discrepancy retain original and normalized pairs',()=>{
 const [u]=patch('2026-05-04','Spirit Empress');const spirit=u.changes.filter(c=>c.cardName==='Spirit Empress');assert.deepEqual(spirit.map(c=>c.componentVariant.id),['ground','ground','air']);assert.ok(spirit.filter(c=>c.componentVariant.id==='ground').every(c=>c.componentVariant.artwork==='spirit-empress-ground'));assert.ok(spirit.every(c=>!c.artwork));
 const time=spirit.find(c=>c.stat==='Ground · Hit Time');assert.deepEqual([time.before,time.after],[1.1,1.2]);assert.equal(time.presentationRate.label,'Hit Speed');
 for(const [stat,rawPair,pair]of [['Hitpoints',[1413,1313],[3617,3361]],['Death Bomb Damage',[209,269],[535,688]],['Death Bomb Tower Damage',[418,269],[1070,688]]]){const c=u.changes.find(c=>c.cardName==='Giant Skeleton'&&c.stat===stat);assert.deepEqual([c.before,c.after],pair);assert.deepEqual(c.normalizationEvidence.sourcePair,rawPair);assert.deepEqual(c.normalizationEvidence.displayPair,pair);assert.equal(c.normalizationEvidence.scaleFactor,2.56);assert.ok(c.sourceConflict.sourceUrl.includes('supercell.com'));assert.ok(c.sourceUrl.includes('royaleapi.com'));assert.ok(HistoryModel.level11Values(u,c));assert.ok(c.presentationNote.includes(rawPair.join(' → ')));assert.ok(c.presentationNote.includes(pair.join(' → ')));}
});
