/* Bounded damage arithmetic. Source observations and screenshots remain immutable. */
(function(root){
'use strict';
const clean=text=>String(text??'').replace(/\s*\((?:values?|details?) unspecified\)/gi,'').replace(/\b(?:values?|details?) unspecified\b/gi,'').replace(/Unspecified issues/gi,'gameplay issues').trim().replace(/^(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)(\s*(?:tiles?|s|sec|%))?$/,'$1 – $2$3');
const rounded=value=>Number(value.toFixed(3)).toString();
const percent=(a,b)=>a>0&&a!==b?(b>a?'+':'')+Number(((b-a)/a*100).toFixed(1))+'%':null;
function statement(update,change){
 if(root.HistoryModel.changeCategory(update,change)!=='fix'||(Number.isFinite(change.before)&&Number.isFinite(change.after)))return null;
 return clean(root.HISTORY_COMBAT_DATA?.fixes?.[change.id]?.text||('Fixed an issue with '+change.cardName+'’s '+change.stat.toLowerCase()+'.'));
}
function timingPair(update,change){
 const p=root.HistoryModel.changePresentation(update,change),a=Number(change.before),b=Number(change.after);
 if(!Number.isFinite(a)||!Number.isFinite(b)||a<0||b<0||change.before===null||change.after===null)return null;
 const interval=change.unit==='seconds',frequency=change.unit==='hits per second',production=interval&&/production (?:speed|time|interval)/i.test(p.label);
 if((!interval&&!frequency)||(!production&&!/(?:hit|attack)\s*(?:time|speed|frequency|interval)/i.test(p.label)))return null;
 const timeLabel=production?p.label:p.label.replace(/Hit Speed|Hit Frequency|Attack Speed|Attack Interval|Attack Time/ig,'Hit Time'),speedLabel=production?'Production Rate':timeLabel.replace(/Hit Time/ig,'Hit Speed'),rateUnit=production?'elixir/sec':'hits/sec';
 const ta=interval?a:a?1/a:null,tb=interval?b:b?1/b:null,fa=frequency?a:a?1/a:null,fb=frequency?b:b?1/b:null;
 return {kind:production?'production':'attack',time:{label:timeLabel,before:ta===null?'Never':rounded(ta)+' s',after:tb===null?'Never':rounded(tb)+' s',percent:interval?p.percent:percent(ta,tb)},speed:{label:production?'Production Rate':p.rate?.unit==='hits/sec'?p.rate.label:speedLabel,before:fa===null?'Instant':rounded(fa)+' '+rateUnit,after:fb===null?'Instant':rounded(fb)+' '+rateUnit,percent:interval&&p.rate?.unit===rateUnit?p.rate.percent:percent(fa,fb)}};
}
const isFirstHit=change=>/first.*(?:hit|attack)/i.test(change.stat);
function timing(update,change){return isFirstHit(change)?null:timingPair(update,change);}
function firstHit(update,change){
 if(!isFirstHit(change))return null;
 const p=root.HistoryModel.changePresentation(update,change),pair=timingPair(update,change),label=p.label.replace(/First (?:Hit(?: (?:Speed|Delay|Time))?|Attack)/ig,'First Hit Time');
 if(pair)return {...p,...pair.time,label,rate:null};
 const delay=value=>{const match=String(value).match(/^1\/(\d+(?:\.\d+)?)(?:\s*sec(?:\s*[-⁻][1¹])?)?$/);return match?match[1]+' s':clean(value);};
 return {...p,label,before:delay(p.before),after:delay(p.after),rate:null};
}
function squadSize(row){
 const parent=row.card?.forms?.find(f=>f.formType==='base')?.id,count=root.HISTORY_COMBAT_DATA?.squads?.[parent];
 if(!count||row.kind!=='damage'||row.panelKind!=='main'||row.aggregate||!/^(Damage|Ranged Damage|Area Damage|Melee Damage)$/.test(row.field))return 1;
 if(row.card.name==='Skeletons'&&row.form.formType==='evolution')return 1;
 return Number(row.fields?.Count)===count?count:1;
}
function squadRow(row,count=squadSize(row)){
 return {...row,id:row.id+':squad-'+count,value:row.value*count,...(Number.isFinite(row.beforeValue)?{beforeValue:row.beforeValue*count}:{}),aggregate:true,scope:'squad',groupSize:count,label:row.field+' · '+count+'-unit volley',conditional:true,mechanicNote:count===2?'Both troops must hit the same target.':'All '+count+' troops must hit the same target.'};
}
function troopLabels(row,date){const parent=row.card?.forms?.find(f=>f.formType==='base')?.id,label=root.HISTORY_COMBAT_DATA?.troopLabels?.[parent];if(!label)return null;return label.since&&date>=label.since?{singular:label.afterSingular,plural:label.afterPlural}:label;}
function expandRows(rows,date){return rows.flatMap(row=>{const labels=troopLabels(row,date),unit=labels?{...row,troopLabel:labels.singular,label:row.label+' · one '+labels.singular}:row;if(squadSize(row)>1){const group=squadRow(row);if(labels)group.label=row.field+' · all '+group.groupSize+' '+labels.plural;return [unit,group];}return [unit];});}
function sourceFor(change,templates){
 const model=root.HistoryModel,kind=change.unit==='damage'?'damage':['hp','hitpoints'].includes(change.unit)?'hp':null;if(!kind)return null;
 const tier=/^(1|2[–-]4|5\+) Target (Crown Tower )?Damage$/.exec(change.stat),voidKey=change.cardName==='Void'&&tier?(tier[2]?'Crown Tower: ':'Damage: ')+(tier[1]==='1'?'1 Target':tier[1].startsWith('2')?'2 - 4 Targets':'5+ Targets'):null;
 const ordinary={...change,...(voidKey?{comparisonKey:voidKey}:{}),damageScope:null};
 let row=model.referenceForChange(ordinary,templates);
 if(change.componentReference){const {context,field}=change.componentReference;row=templates.find(r=>r.form.id===change.cardFormId&&r.kind===kind&&r.panelKind!=='main'&&r.context===context&&r.field===field&&!r.aggregate);}
 if(!row)return null;
 if(change.cardName==='Void')return {...row,scope:'strike',aggregate:false,conditional:true,mechanicNote:'Each hit is one Void strike at the listed target-count tier. The target count must stay in that tier.'};
 if(change.damageScope==='cast'){
  if(change.cardName==='Void')return {...row,scope:'strike',aggregate:false};
  const totals=templates.filter(r=>r.form.id===row.form.id&&r.panelKind===row.panelKind&&r.context===row.context&&r.field===row.field&&r.aggregate&&r.scope==='cast');
  if(totals.length===1)row=totals[0];
  return {...row,scope:'cast',conditional:true,mechanicNote:'Full listed cast / explosion damage must connect. This is not a single projectile.'};
 }
 return row;
}
function safeLayer(row){return !!row&&(row.shield||row.protected||row.unverified||root.HISTORY_COMBAT_DATA?.protectedFormIds?.includes(row.form.id));}
function airborne(row){if((/ground/i.test(row.context)||row.card.name==='Spirit Empress'&&row.panelKind==='deployment_variant_stats')&&row.panelKind!=='main')return false;return root.HISTORY_COMBAT_DATA?.airFormIds?.includes(row.form.id)||/^(Bats?|Lava Pups?)$/i.test(row.context);}
function eligibility(d,h){
 const blocked=root.OneShot.targetEligibility(d,h);if(blocked)return blocked;
 if(d.targets==='Ground'&&airborne(h))return 'Ground-only damage cannot hit this flying troop.';
 return null;
}
function attackWindow(row){
 const spell=row.card?.cardType==='spell'&&row.panelKind==='main';
 if(spell&&row.card.name==='Void'&&!row.aggregate)return {max:3,unit:'strike',context:'one cast'};
 if(spell&&row.card.name==='Arrows'&&!row.aggregate)return {max:3,unit:'wave',context:'one cast'};
 if(spell)return {max:1,unit:'cast'};
 if(/charge/i.test(row.field))return {max:1,unit:'charge'};
 if(/death|spawn|landing|explosion|jump|dash|warp|sniper|barrage|knockback|recoil/i.test(row.field))return {max:1,unit:'impact'};
 // A summoned unit with an attack interval can attack repeatedly; an activated effect cannot be re-cast here.
 if(row.panelKind==='ability'&&!row.fields?.['Hit Speed'])return {max:1,unit:'ability use'};
 return {max:3,unit:row.scope==='squad'?'volley':row.scope==='cast'?'cast':'hit'};
}
function comparableAttack(row){return row.kind==='damage'&&!row.unverified&&!/minimum|maximum/i.test(row.label||'');}
const boundedHits=(hp,damage)=>Math.min(4,Math.ceil(hp/damage));
function hitPair(hpBefore,hpAfter,damageBefore,damageAfter){
 if(![hpBefore,hpAfter,damageBefore,damageAfter].every(n=>Number.isFinite(n)&&n>0))return null;
 return {beforeHits:boundedHits(hpBefore,damageBefore),afterHits:boundedHits(hpAfter,damageAfter)};
}
function facts(update,change){return (root.HISTORY_COMBAT_DATA?.interactions||[]).filter(f=>f.updateId===update.id&&f.changeIds.includes(change.id));}
function rankSummary(change,source,rows,affectedIds){
 const pool=rows.filter(r=>r.kind===source.kind&&r.observation.displayedLevel===11&&!r.unverified&&!(source.kind==='damage'&&!!r.towerDamage!==!!source.towerDamage)).filter(r=>r.id!==source.id&&!(affectedIds.includes(r.form.id)&&r.panelKind===source.panelKind&&r.field===source.field&&r.scope===source.scope));
 if(!pool.length)return null;
 const entries=[...pool.map(other=>({other,value:other.value,beforeValue:other.beforeValue??other.value,selected:false})),{other:{...source,value:change.after},value:change.after,beforeValue:change.before,selected:true}].sort((a,b)=>b.value-a.value||a.other.card.name.localeCompare(b.other.card.name)||a.other.form.formType.localeCompare(b.other.form.formType));
 for(const [i,entry] of entries.entries()){entry.rank=i&&entries[i-1].value===entry.value?entries[i-1].rank:i+1;entry.tied=entries[i-1]?.value===entry.value||entries[i+1]?.value===entry.value;}
 const beforeOrder=[...entries].sort((a,b)=>b.beforeValue-a.beforeValue);for(const [i,entry] of beforeOrder.entries())entry.beforeRank=i&&beforeOrder[i-1].beforeValue===entry.beforeValue?beforeOrder[i-1].beforeRank:i+1;
 const before=1+pool.filter(r=>(r.beforeValue??r.value)>change.before).length,after=1+pool.filter(r=>r.value>change.after).length;
 const crossings=pool.flatMap(r=>{const a=Math.sign(change.before-(r.beforeValue??r.value)),b=Math.sign(change.after-r.value);return a===b?[]:[{other:r,beforeRelation:a,afterRelation:b,needsCheck:false}];});
 return {entries,before,after,total:pool.length+1,tiedBefore:pool.filter(r=>(r.beforeValue??r.value)===change.before).length,tiedAfter:pool.filter(r=>r.value===change.after).length,crossings};
}
function reports(input,referenceRows,templates=referenceRows){
 const update=root.HistoryModel.verifiedUpdate(input),rows=expandRows(referenceRows,update.effectiveDate),result=[];
 for(const original of root.HistoryModel.displayChanges(update.changes)){
  const documented=facts(update,original),source=sourceFor(original,templates),kind=source?.kind;
  if(original.reviewStatus==='preview'||original.excludedFromCombat||!Number.isFinite(original.before)||!Number.isFinite(original.after)||(original.levelReference??update.level)!==11){if(documented.length)result.push({id:original.id,change:original,kind:'mechanic',outcomes:[],towers:[],facts:documented,rank:null,affectedFormIds:[original.cardFormId]});continue;}
  if(!source){if(documented.length)result.push({id:original.id,change:original,kind:'mechanic',outcomes:[],towers:[],facts:documented,rank:null,affectedFormIds:[original.cardFormId]});continue;}
  const labels=troopLabels(source,update.effectiveDate),variants=[{change:original,source,id:original.id,groupSize:1,troopLabel:labels?.singular}];
  if(kind==='damage'&&squadSize(source)>1){const n=squadSize(source);variants.push({id:original.id+':squad',change:{...original,before:original.before*n,after:original.after*n},source:squadRow(source,n),groupSize:n,troopLabel:labels?.plural});}
  for(const variant of variants){
   const {change,source}=variant,affectedFormIds=root.HistoryModel.affectedForms(update,original,templates),outcomes=[],towers=[];let excluded=0;
   for(const row of rows){
    if(row.kind===kind||row.observation.displayedLevel!==11||row.unverified)continue;
    const d=kind==='damage'?source:row,h=kind==='hp'?source:row;
    if(safeLayer(h)||!comparableAttack(d)||eligibility(d,h)){excluded++;continue;}
    const damageBefore=kind==='damage'?change.before:(row.beforeValue??row.value),damageAfter=kind==='damage'?change.after:row.value,hpBefore=kind==='hp'?change.before:(row.beforeValue??row.value),hpAfter=kind==='hp'?change.after:row.value;
    const pair=hitPair(hpBefore,hpAfter,damageBefore,damageAfter);if(!pair)continue;
    const window=attackWindow(d),limited=window.max===1||!!window.context;if(limited){if(pair.beforeHits>window.max)pair.beforeHits=null;if(pair.afterHits>window.max)pair.afterHits=null;}
    const improves=kind==='hp'?(pair.afterHits??Infinity)>(pair.beforeHits??Infinity):(pair.afterHits??Infinity)<(pair.beforeHits??Infinity);
    const item={other:row,...pair,window,limited,improves,damageBefore,damageAfter,hpBefore,hpAfter,groupSize:d.groupSize||1,scope:d.scope,conditional:!!(d.conditional||h.conditional||d.aggregate),note:d.mechanicNote||null};
    if(kind==='hp'&&row.card?.cardType==='tower_troop'&&row.panelKind==='main'&&Math.min(pair.beforeHits,pair.afterHits)<=3)towers.push({...item,connection:documented.find(f=>f.id==='spirits-tower-connection'&&row.card.name==='Tower Princess')||null});
    if(pair.beforeHits!==pair.afterHits)outcomes.push(item);
   }
   const rank=rankSummary(change,source,rows,affectedFormIds);
   result.push({...variant,change:original,values:{before:change.before,after:change.after},kind,outcomes,towers,facts:variant.groupSize===1?documented:[],rank,excluded,affectedFormIds});
  }
 }
 return result;
}
root.HistoryCombat={clean,statement,timing,firstHit,attackWindow,squadSize,expandRows,hitPair,rankSummary,reports,eligibility};
})(globalThis);
