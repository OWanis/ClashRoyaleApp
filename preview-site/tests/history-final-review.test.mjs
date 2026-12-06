import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import '../one-shot-model.js';import '../shared-units-data.js';import '../shared-units.js';import '../history-data.js';import '../history-verifications.js';import '../history-season-reviews.js';import '../release-data.js';import '../history-combat-data.js';import '../history-evolution-data.js';import '../history-combat-review-data.js';import '../history-model.js';import '../history-combat.js';
const raw=JSON.parse(readFileSync(new URL('../index.html',import.meta.url),'utf8').match(/<script id="catalog-data" type="application\/json">(.*?)<\/script>/s)[1]),t=HistoryCombat.referenceTemplates(OneShot.build(raw.cards).rows,raw.cards),all=[...HISTORY_DATA.updates,...HISTORY_SEASON_REVIEWS.supplementalUpdates].map(HistoryModel.verifiedUpdate),patch=day=>all.find(u=>u.effectiveDate===day),reports=u=>HistoryCombat.reports(u,HistoryModel.historicalReferences(u,t),t);
const outcome=(r,name)=>r.outcomes.find(o=>o.other.card.name===name&&o.other.form.formType==='base'&&!o.other.layer);

test('Hero Mega Minion uses one Warp followed by ordinary swipes in both nerfs',()=>{
 for(const [day,target,before,after]of [['2026-03-02','Wizard',468,412],['2026-05-04','Musketeer',412,373]]){
  const r=reports(patch(day)).find(r=>r.change.cardName==='Mega Minion'),o=outcome(r,target);
  assert.ok(r.source.followup);assert.deepEqual(r.source.followup,{before:312,after:312});assert.deepEqual(r.values,{before,after});assert.deepEqual([o.beforeHits,o.afterHits],[1,2]);assert.match(HistoryCombat.description(r,o),/2 normal swipes after Warp/);assert.ok(r.outcomes.every(o=>!o.other.towerHP));
 }
});
test('Phoenix Egg is grounded and survives The Log after the S81 HP buff',()=>{
 const r=reports(patch('2026-03-02')).find(r=>r.change.stat==='Egg Hitpoints'),o=outcome(r,'The Log');assert.deepEqual(r.values,{before:240,after:317});assert.deepEqual([o.damageAfter,o.beforeHits,o.afterHits,o.window.max],[268,1,null,1]);assert.match(HistoryCombat.description(r,o),/Phoenix Egg now survives 1 cast from The Log/);
});
test('Souldier attacks, two barrels, Wall Breaker runners, Dragons and spears have single and paired reports',()=>{
 for(const [day,name,field]of [['2026-04-06','Royal Ghost','Area Damage'],['2026-04-06','Skeleton Barrel','Death Damage'],['2026-04-06','Wall Breakers','Death Damage'],['2026-05-04','Skeleton Dragons','Area Damage'],['2026-08-26','Elite Barbarians','Ranged Damage']]){
  const list=reports(patch(day)).filter(r=>r.change.cardName===name&&r.source.field===field),one=list.find(r=>r.groupSize===1),two=list.find(r=>r.groupSize===2);assert.ok(one&&two,name);assert.equal(two.values.before,one.values.before*2);assert.equal(two.values.after,one.values.after*2);assert.ok(two.outcomes.length,name+' pair remains inspectable');
 }
 const burst=reports(patch('2026-04-06')).filter(r=>r.change.stat==='Souldier Spawn Damage');assert.equal(burst.length,1);assert.equal(burst[0].groupSize,1);assert.match(HistoryModel.changePresentation(patch('2026-04-06'),burst[0].change).note,/One shared burst/);
});
test('all historical Hog landings exclude flying targets and Ram charges exclude troop dummies',()=>{
 let landings=0,charges=0;for(const p of all.filter(HistoryModel.inScope))for(const r of reports(p)){
  if(r.source?.card.name==='Royal Hogs'&&r.source.field==='Landing Damage'){landings++;assert.ok(r.outcomes.every(o=>!['Bats','Minions','Minion Horde','Phoenix','Skeleton Dragons'].includes(o.other.card.name)));}
  if(r.source?.card.name==='Battle Ram'&&r.source.field==='Charge Damage'){charges++;assert.ok(r.outcomes.every(o=>o.other.towerHP||o.other.card.cardType==='building'&&o.other.panelKind==='main'));}
 }assert.ok(landings&&charges);
});
test('Ice Golem uses three finite blasts and includes the newly lethal Goblin interaction',()=>{
 const r=reports(patch('2026-08-04')).find(r=>r.change.stat==='Damage per Blast'),o=outcome(r,'Goblins');assert.deepEqual(r.values,{before:38,after:69});assert.deepEqual([o.beforeHits,o.afterHits,o.window.max],[null,3,3]);assert.ok(r.outcomes.every(o=>[1,2,3,null].includes(o.beforeHits)&&[1,2,3,null].includes(o.afterHits)));assert.match(HistoryCombat.description(r,o),/3 blasts/);
});
test('S86 BE cards separate their categories and preserve independent Base and Evolution HP',()=>{
 const p=patch('2026-08-04'),cs=HistoryModel.displayChanges(p.changes),get=(n,f)=>cs.filter(c=>c.cardName===n&&c.formType===f);
 for(const [n,f,category]of [['Mortar','base','buff'],['Mortar','evolution','nerf'],['Barbarians','base','buff'],['Barbarians','evolution','rework'],['Goblins','base','buff'],['Goblins','hero','rework'],['Goblin Drill','base','rework']])assert.equal(HistoryModel.cardCategory(p,get(n,f)),category,n+' '+f);
 assert.deepEqual(get('Barbarians','base').filter(c=>c.stat==='Hitpoints').map(c=>[c.before,c.after]),[[691,716]]);assert.deepEqual(get('Barbarians','evolution').filter(c=>c.stat==='Hitpoints').map(c=>[c.before,c.after]),[[760,716]]);assert.ok(get('Goblins','hero').some(c=>c.stat==='Damage'&&c.before===120&&c.after===125));
 const conservation=cs.find(c=>c.cardName==='Little Prince');assert.equal(conservation.stat,'Hit Speed Conservation');assert.equal(HistoryModel.changeCategory(p,conservation),'buff');assert.equal(HistoryCombat.timing(p,conservation),null);assert.deepEqual([conservation.before,conservation.after],[0,.3]);assert.ok(!cs.some(c=>c.cardName==='Battle Healer'&&c.stat==='Heal Area'));
});
test('spawned Goblin and Fire Spirit buffs remain linked to canonical troop reports',()=>{
 const drill=reports(patch('2026-08-04')).find(r=>r.changeIds.includes('s86-drill-base-goblin-damage'));assert.equal(drill.source.card.name,'Goblins');assert.ok(drill.changeIds.includes('s86-drill-evolution-goblin-damage'));assert.deepEqual(drill.values,{before:120,after:125});
 const furnace=reports(patch('2026-09-16')).find(r=>r.changeIds.includes('s87-furnace-base-spirit-damage'));assert.equal(furnace.source.card.name,'Fire Spirit');assert.ok(furnace.changeIds.includes('s87-furnace-evolution-spirit-damage'));assert.deepEqual(furnace.values,{before:207,after:215});
});
test('line-level Tombstone nerf retains the sourced whole-card Buff and concise ability notes',()=>{
 const p=patch('2026-07-06'),cs=p.changes.filter(c=>c.cardName==='Tombstone'),c=cs.find(c=>c.stat==='Continuously Spawned Skeletons');assert.equal(HistoryModel.changeCategory(p,c),'nerf');assert.equal(HistoryModel.cardCategory(p,cs),'buff');
 for(const [day,name,text]of [['2026-06-01','Bowler',/3 shots instead of 4/],['2026-09-08','Wizard',/2 Tornadoes instead of 3/]]){const u=patch(day),c=u.changes.find(c=>c.cardName===name&&c.stat==='Ability Duration');assert.match(HistoryModel.changePresentation(u,c).note,text);}
});
