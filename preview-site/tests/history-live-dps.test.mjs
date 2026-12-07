import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';
import '../one-shot-model.js';import '../shared-units-data.js';import '../shared-units.js';import '../history-data.js';import '../history-live-data.js';import '../history-verifications.js';import '../history-season-reviews.js';import '../release-data.js';import '../history-combat-data.js';import '../history-evolution-data.js';import '../history-combat-review-data.js';import '../history-model.js';import '../history-combat.js';import '../history-dps-data.js';import '../history-dps.js';
const cards=JSON.parse(readFileSync(new URL('../index.html',import.meta.url),'utf8').match(/<script id="catalog-data" type="application\/json">(.*?)<\/script>/s)[1]).cards,t=HistoryCombat.referenceTemplates(OneShot.build(cards).rows,cards),live=HISTORY_LIVE_DATA.updates[0],all=[...HISTORY_DATA.updates,...HISTORY_SEASON_REVIEWS.supplementalUpdates,live].map(HistoryModel.verifiedUpdate),patch=day=>all.find(u=>u.effectiveDate===day),reports=u=>HistoryCombat.reports(u,HistoryModel.historicalReferences(u,t),t),find=(n,stat,f='base')=>live.changes.find(c=>c.cardName===n&&c.stat===stat&&c.formType===f),metric=(u,c)=>HistoryDps.build(u,t).get(c.id)?.[0],close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);

test('final S90 supplement accounts for all 19 form entries and preserves final evidence/live-by semantics',()=>{
 assert.equal(live.changes.length,36);assert.equal(new Set(live.changes.map(c=>c.cardFormId)).size,22);assert.equal(new Set(live.changes.map(c=>c.id)).size,36);assert.equal(live.publishedDate,'2026-12-06');assert.equal(live.liveByDate,'2026-12-07');assert.equal(live.effectiveDate,live.liveByDate);assert.equal(live.liveDateEvidence.kind,'owner-confirmed');assert.match(live.effectiveDateBasis,/not an independently established exact/);assert.equal(live.level,11);
 for(const c of live.changes){assert.ok(live.excerpt.includes(c.quote));assert.equal(c.primaryEvidence.sourceHash,live.sourceHash);assert.match(c.primaryEvidence.graphic.sha256,/^[a-f0-9]{64}$/);assert.ok(cards.some(p=>p.forms.some(f=>f.id===c.cardFormId&&f.formType===c.formType)));}
 assert.ok(live.sourceConflicts.some(c=>c.field==='introduction'));assert.ok(live.sourceConflicts.some(c=>c.field==='Furnace percentage'));
});
test('S90 identifies Snowman, Bola, subsequent Ram charges and exact Void tiers without altering first charges',()=>{
 assert.deepEqual(find('Ice Wizard','Snowman Hitpoints','hero').componentReference,{context:'Frosty Fella',field:'Snowman Hitpoints'});assert.deepEqual([find('Ram Rider','Bola Hit Time').before,find('Ram Rider','Bola Hit Time').after],[1.1,1]);assert.equal(find('Ram Rider','Bola Hit Time').attackReference.context,'Rider');assert.ok(!live.changes.some(c=>c.stat==='Ram Hit Time'));
 const ram=find('Battle Ram','Subsequent Charge Damage','evolution');assert.deepEqual([ram.before,ram.after],[573,286]);assert.equal(ram.componentReference.context,'Subsequent Charges');assert.ok(!live.changes.some(c=>c.cardName==='Battle Ram'&&c.stat==='Charge Damage'));
 assert.deepEqual(live.changes.filter(c=>c.cardName==='Void').map(c=>c.stat),['2–4 Target Damage','5+ Target Damage','First Hit Time']);
});
test('converted source rates show correct time percentages and one reversible spawn/cook/bola clock',()=>{
 for(const [n,s,b,a,timePct,ratePct]of [['Furnace','Spawn Interval','5 s','6 s','+20%','-16.7%'],['Goblin Hut','Spawn Interval','2.2 s','2.4 s','+9.1%','-8.3%'],['Royal Chef','Attack Cook Time','38 s','76 s','+100%','-50%'],['Ram Rider','Bola Hit Time','1.1 s','1 s','-9.1%','+10%']]){const x=HistoryCombat.timing(live,find(n,s));assert.deepEqual([x.time.before,x.time.after,x.time.percent,x.speed.percent],[b,a,timePct,ratePct]);}
 assert.equal(HistoryCombat.timing(live,find('Royal Chef','First Cook Delay')),null);assert.equal(HistoryCombat.timing(live,find('Void','First Hit Time')),null);assert.equal(HistoryCombat.timing(live,find('Royal Chef','Attack Cook Time')).speed.after,'0.013 pancakes/sec');
});
test('latest combat includes every affected Spirit for a single spear, pair context, Snowman and finite Bowler shots',()=>{
 const rs=reports(live),spear=rs.find(r=>r.change.stat==='Spear Damage'&&r.groupSize===1),pair=rs.find(r=>r.change.stat==='Spear Damage'&&r.groupSize===2);assert.ok(pair&&pair.outcomes.length);for(const n of ['Electro Spirit','Fire Spirit','Ice Spirit','Heal Spirit']){const o=spear.outcomes.find(o=>o.other.card.name===n&&o.other.form.formType==='base');assert.deepEqual([o.beforeHits,o.afterHits],[1,null],n);}
 const snow=rs.find(r=>r.change.stat==='Snowman Hitpoints');assert.ok(snow.outcomes.length);assert.ok(snow.outcomes.some(o=>HistoryCombat.description(snow,o).includes('Snowman')));const ram=rs.find(r=>r.change.stat==='Subsequent Charge Damage');assert.ok(ram.outcomes.every(o=>o.other.towerHP||o.other.card.cardType==='building'&&o.other.panelKind==='main'));
 const bowler=rs.find(r=>r.change.cardName==='Bowler');assert.equal(HistoryCombat.attackWindow(bowler.source).context,'one ability');assert.ok(bowler.outcomes.every(o=>[1,2,3,null].includes(o.afterHits)));for(const r of rs){const p=o=>o.contextOnly?4:Math.min(o.beforeHits??4,o.afterHits??4)-1;assert.deepEqual(r.outcomes.map(p),r.outcomes.map(p).sort((a,b)=>a-b));}
 assert.ok(rs.some(r=>r.change.cardName==='Golden Knight'&&r.change.stat==='Ability Damage'));
});
test('DPS uses separate Bola clocks, shared sourced Pekka clocks and Void recurring strike intervals',()=>{
 const bola=metric(live,find('Ram Rider','Bola Hit Time'));assert.equal(bola.status,'absolute');close(bola.before[0],104/1.1);close(bola.after[0],104);assert.equal(bola.percent,'+10%');
 for(const f of ['base','evolution']){const m=metric(live,find('P.E.K.K.A','Damage',f));assert.equal(m.status,'absolute');close(m.before[0],842/1.8);close(m.after[0],867/1.8);}
 for(const [s,b,a]of [['2–4 Target Damage',307,335],['5+ Target Damage',153,168]]){const m=metric(live,find('Void',s));assert.deepEqual([m.before,m.after],[[b],[a]]);assert.equal(m.conditional,true);assert.match(m.note,/one cast/);}
});
test('finite impacts have no repeated-cast DPS and first-hit/conservation have no fake DPS',()=>{
 for(const [n,s,f]of [['Golden Knight','Ability Damage','base'],['Elite Barbarians','Spear Damage','evolution'],['Battle Ram','Subsequent Charge Damage','evolution']])assert.equal(metric(live,find(n,s,f)).status,'single');assert.equal(metric(live,find('Void','First Hit Time')),undefined);
 const u=patch('2026-08-04'),lp=u.changes.find(c=>c.cardName==='Little Prince'&&/Conservation/.test(c.stat));assert.equal(metric(u,lp),undefined);
 const blast=u.changes.find(c=>c.stat==='Damage per Blast');assert.notEqual(metric(u,blast)?.status,'single');
});
test('simultaneous damage/time edits calculate the combined DPS once and reuse matching reported rounding',()=>{
 const u=patch('2026-08-04'),damage=u.changes.find(c=>c.cardName==='Battle Healer'&&c.stat==='Damage'),time=u.changes.find(c=>c.cardName==='Battle Healer'&&c.stat==='Hit Time'),m=HistoryDps.build(u,t),r=m.get(damage.id)[0];assert.equal(r.status,'absolute');assert.deepEqual([r.before,r.after],[[99],[134]]);assert.equal(m.has(time.id),false);assert.ok(m.reportedIds.has(r.reportedChangeId));
});
test('old symbolic DMG/interval rows remain hidden while dated clocks produce real DPS',()=>{
 const u=patch('2023-02-07'),c=u.changes.find(c=>c.cardName==='Archers'&&c.unit==='seconds'),m=metric(u,c);assert.equal(m.status,'absolute');assert.ok(m.after[0]>m.before[0]);assert.ok(!HistoryModel.displayChanges(u.changes).some(c=>/^DMG\s*\//.test(String(c.before))));assert.ok(!JSON.stringify(m).includes('DMG /'));
});
test('unknown clocks retain valid relative DPS; no current Executioner or Little Prince screenshot rate is backdated',()=>{
 for(const [n,p]of [['Executioner','+3.9%'],['Little Prince','+5.8%']]){const m=metric(live,find(n,'Damage'));assert.equal(m.status,'relative');assert.equal(m.percent,p);assert.equal(m.before,undefined);}
});
test('dated DPS rejects future and ambiguous rates, and input evidence remains immutable',()=>{
 const form=cards.find(c=>c.name==='Golden Knight').forms[0],change={id:'fixture-dps-damage',cardName:'Golden Knight',cardFormId:form.id,formType:'base',stat:'Damage',before:100,after:200,unit:'damage'},u={id:'fixture-dps',effectiveDate:'2021-11-04',effectiveDateKnown:true,level:11,changes:[change]},saved=JSON.stringify([u,t]);const m=HistoryDps.build(u,t,[]).get(change.id)[0];assert.equal(m.status,'relative');assert.equal(m.percent,'+100%');assert.equal(JSON.stringify([u,t]),saved);
 const clock={...change,id:'clock',stat:'Hit Time',before:1,after:2,unit:'seconds'},p={...u,id:'earlier',effectiveDate:'2021-11-01',changes:[clock]},q={...p,id:'other',changes:[{...clock,id:'other-clock',after:3}]};assert.equal(HistoryDps.build(u,t,[p,q]).get(change.id)[0].status,'relative');
});
test('DPS evidence has explicit pinned identities/units and excludes premature release snapshots',()=>{
 assert.ok(HISTORY_DPS_DATA.observations.length>200);for(const b of HISTORY_DPS_DATA.observations){assert.ok(b.seconds.every(n=>n>0));assert.ok(HISTORY_DPS_DATA.sources[b.evidence.source]);}assert.ok(!HISTORY_DPS_DATA.observations.some(b=>b.formId===cards.find(c=>c.name==='Executioner').forms[0].id));
 const text=readFileSync(new URL('../BALANCE_RULES.md',import.meta.url),'utf8');for(const rule of ['First Hit Time','Hit Speed Conservation','same Wizard','one shared burst','What changes?','Latest DPS request supersedes','live-by','Cannon Cart'])assert.ok(text.includes(rule),rule);assert.equal(createHash('sha256').update(text).digest('hex').length,64);
});

test('combined unsourced damage/time edits use both endpoints once; speed bonuses use total multipliers',()=>{
 const f=cards.find(c=>c.name==='Golden Knight').forms[0],base={cardName:'Golden Knight',cardFormId:f.id,formType:'base',comparisonKey:null},damage={...base,id:'combined-damage',stat:'Damage',before:100,after:200,unit:'damage'},clock={...base,id:'combined-clock',stat:'Hit Time',before:1,after:2,unit:'seconds'},u={id:'combined-patch',effectiveDate:'2026-01-01',effectiveDateKnown:true,level:11,changes:[damage,clock]},m=HistoryDps.build(u,t,[u]);assert.deepEqual([m.get(damage.id)[0].before,m.get(damage.id)[0].after],[[100],[100]]);assert.equal(m.has(clock.id),false);
 const boost={...base,id:'speed-bonus',stat:'Hit Speed Boost',before:200,after:180,unit:'percent'},b={...u,id:'speed-boost-patch',changes:[boost]};assert.equal(HistoryDps.build(b,t,[b]).get(boost.id)[0].percent,'-6.7%');
});
test('every archive DPS result is finite and first-hit/conservation rows remain excluded',()=>{
 let metrics=0,absolute=0;for(const p of all.filter(HistoryModel.inScope)){const list=HistoryDps.build(p,t);for(const c of p.changes)if(/first.*(?:hit|attack)|conservation/i.test(c.stat))assert.equal(list.has(c.id),false,p.effectiveDate+' '+c.stat);for(const row of list.values())for(const m of row){assert.ok(!JSON.stringify(m).match(/NaN|Infinity/));for(const n of [...(m.before||[]),...(m.after||[])])assert.ok(Number.isFinite(n)&&n>=0);metrics++;if(m.status==='absolute')absolute++;}}assert.ok(metrics>300);assert.ok(absolute>100);
});
