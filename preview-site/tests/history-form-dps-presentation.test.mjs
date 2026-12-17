import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import '../catalog-expansion.js';import '../one-shot-model.js';import '../shared-units-data.js';import '../shared-units.js';import '../history-data.js';import '../history-live-data.js';import '../history-verifications.js';import '../history-season-reviews.js';import '../release-data.js';import '../history-combat-data.js';import '../history-evolution-data.js';import '../history-combat-review-data.js';import '../history-model.js';import '../history-combat.js';import '../history-dps-data.js';import '../history-dps.js';
const cards=CatalogExpansion.apply(JSON.parse(readFileSync(new URL('../index.html',import.meta.url),'utf8').match(/<script id="catalog-data" type="application\/json">(.*?)<\/script>/s)[1])).cards,t=HistoryCombat.referenceTemplates(OneShot.build(cards).rows,cards),live=HISTORY_LIVE_DATA.updates[0],all=[...HISTORY_DATA.updates,...HISTORY_SEASON_REVIEWS.supplementalUpdates,...HISTORY_LIVE_DATA.updates].map(HistoryModel.verifiedUpdate),groups=u=>HistoryModel.formChangeGroups(u,HistoryModel.displayChanges(u.changes),cards);

test('identical S90 edits share one card while retaining every independent form/change identity',()=>{
 const saved=JSON.stringify(live),g=groups(live);
 for(const [name,rows]of [['Furnace',1],['P.E.K.K.A',3],['Executioner',1]]){const matches=g.filter(g=>g.card.name===name);assert.equal(matches.length,1);const shared=matches[0];assert.equal(shared.formIds.length,2);assert.equal(shared.changes.length,rows);assert.ok(shared.changes.every(c=>c.formType==='base'&&c.sharedChangeIds.length===2));assert.deepEqual(shared.changes.flatMap(c=>c.sharedChangeIds).sort(),live.changes.filter(c=>c.cardName===name).map(c=>c.id).sort());}
 assert.equal(JSON.stringify(live),saved);
 // Bowler shares movement but Hero also changes an ability: preserve two complete cards.
 assert.equal(g.filter(g=>g.card.name==='Bowler').length,2);
});

test('a shared row never collapses forms with different extra ability or shield edits',()=>{
 const card=cards.find(c=>c.name==='Wizard'),base=card.forms.find(f=>f.formType==='base'),evo=card.forms.find(f=>f.formType==='evolution'),row={stat:'Hitpoints',before:500,after:550,unit:'hp',cardName:card.name},a={...row,id:'fixture-base',formType:'base',cardFormId:base.id},b={...row,id:'fixture-evo',formType:'evolution',cardFormId:evo.id},shield={...b,id:'fixture-shield',stat:'Shield Hitpoints',before:200,after:150},u={id:'fixture-form-edits',level:11,changes:[a,b,shield]},g=HistoryModel.formChangeGroups(u,u.changes,cards);assert.equal(g.length,2);assert.deepEqual(g.map(g=>g.changes.length),[1,2]);
 const same={...u,changes:[a,b]};assert.equal(HistoryModel.formChangeGroups(same,same.changes,cards).length,1);
});

test('archive form projections preserve all visible records once without mutating evidence or mixing parents',()=>{
 for(const u of all.filter(HistoryModel.inScope)){const saved=JSON.stringify(u),rows=HistoryModel.displayChanges(u.changes),g=groups(u),ids=g.flatMap(g=>g.changes.flatMap(c=>c.sharedChangeIds));assert.deepEqual(ids.sort(),rows.map(c=>c.id).sort(),u.id);assert.equal(new Set(ids).size,ids.length);for(const group of g)for(const c of group.changes)for(const member of c.sharedChanges)assert.ok(group.card.forms.some(f=>f.id===member.cardFormId));assert.equal(JSON.stringify(u),saved);}
});

test('absolute-only presentation omits one-impact, relative, unknown and invalid endpoint metrics',()=>{
 const absolute={label:'DPS',status:'absolute',before:[100],after:[110]};assert.deepEqual(HistoryDps.visibleMetrics([absolute,{status:'single'},{status:'relative',percent:'+10%'},{status:'unknown'},{...absolute,before:[NaN]},{...absolute,after:[]}]),[absolute]);
 for(const u of all.filter(HistoryModel.inScope))for(const metrics of HistoryDps.build(u,t).values())for(const m of HistoryDps.visibleMetrics(metrics)){assert.equal(m.status,'absolute');assert.ok(m.before.length&&m.after.length);assert.ok([...m.before,...m.after].every(Number.isFinite));}
});

test('S90 Bola is named, simple attacks remain plain DPS, and finite impacts have no visible DPS',()=>{
 const m=HistoryDps.build(live,t),find=(name,stat)=>live.changes.find(c=>c.cardName===name&&c.stat===stat),visible=(name,stat)=>HistoryDps.visibleMetrics(m.get(find(name,stat).id));assert.equal(visible('Ram Rider','Bola Hit Time')[0].label,'Bola DPS');assert.equal(visible('P.E.K.K.A','Damage')[0].label,'DPS');
 for(const [name,stat]of [['Elite Barbarians','Spear Damage'],['Battle Ram','Subsequent Charge Damage'],['Golden Knight','Ability Damage']])assert.deepEqual(visible(name,stat),[]);
 assert.deepEqual(visible('Little Prince','Damage'),[]);assert.deepEqual(visible('Executioner','Damage'),[]);
});

test('Little Prince needs all three explicit attack-speed states; Guardienne stays independent',()=>{
 const m={label:'DPS',status:'absolute',attack:{cardName:'Little Prince',panelKind:'main'},before:[100],after:[110]};assert.deepEqual(HistoryDps.visibleMetrics([m]),[]);assert.deepEqual(HistoryDps.visibleMetrics([{...m,before:[100,150,200],after:[110,165,220]}]),[]);
 const states={...m,states:['Slow','Medium','Fast'],before:[100,150,200],after:[110,165,220]},shown=HistoryDps.visibleMetrics([states]);assert.deepEqual(shown.map(m=>m.label),['Slow DPS','Medium DPS','Fast DPS']);assert.deepEqual(shown.map(m=>m.after),[[110],[165],[220]]);assert.equal(HistoryDps.visibleMetrics([{...m,attack:{cardName:'Little Prince',panelKind:'ability'}}]).length,1);
});

test('Void numeric DPS is scoped to one cast and the listed fixed target-count tier',()=>{
 const m=HistoryDps.build(live,t),rows=live.changes.filter(c=>c.cardName==='Void'&&/Target Damage/.test(c.stat));assert.equal(rows.length,2);for(const c of rows){const [r]=HistoryDps.visibleMetrics(m.get(c.id));assert.equal(r.label,'DPS during cast');assert.deepEqual(r.before,[c.before]);assert.deepEqual(r.after,[c.after]);assert.match(r.note,/target-count tier.*one cast/);assert.match(r.note,/target count must remain/);assert.doesNotMatch(r.label,/conditional/i);}
 assert.equal(m.has(live.changes.find(c=>c.cardName==='Void'&&c.stat==='First Hit Time').id),false);
});

test('S87 Wizard, Battle Ram and Bomber retain BE splits for their differing ability edits',()=>{
 const u=all.find(u=>u.id==='21dd96f9-776a-52d2-a760-b50acdee0711'),g=groups(u);
 for(const [name,count]of [['Wizard',3],['Battle Ram',2],['Bomber',2]]){const forms=g.filter(g=>g.card.name===name);assert.equal(forms.length,count);assert.ok(forms.every(g=>g.formIds.length===1));}
 const wizard=g.filter(g=>g.card.name==='Wizard');assert.ok(wizard.find(g=>g.changes[0].formType==='evolution').changes.some(c=>c.stat==='Shield Hitpoints'));assert.ok(wizard.find(g=>g.changes[0].formType==='hero').changes.some(c=>c.stat==='Ability Duration'));
});
