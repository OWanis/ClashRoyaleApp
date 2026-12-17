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
 const interval=change.unit==='seconds',frequency=change.unit==='hits per second',cooking=interval&&/attack cook time/i.test(p.label),production=interval&&/production (?:speed|time|interval)/i.test(p.label),spawn=/spawn.*(?:speed|time|interval)/i.test(p.label),strike=/strike interval/i.test(p.label);
 if((!interval&&!frequency)||(!cooking&&!production&&!spawn&&!strike&&!/(?:hit|attack)\s*(?:time|speed|frequency|interval)/i.test(p.label)))return null;
 const timeLabel=cooking?p.label:production?p.label:spawn?p.label.replace(/Spawn Speed/i,'Spawn Time'):strike?'Strike Interval':p.label.replace(/Hit Speed|Hit Frequency|Attack Speed|Attack Interval|Attack Time/ig,'Hit Time'),speedLabel=cooking?'Attack Cook Rate':production?'Production Rate':spawn?'Spawn Rate':strike?'Hit Speed':timeLabel.replace(/Hit Time/ig,'Hit Speed'),rateUnit=cooking?'pancakes/sec':production?'elixir/sec':spawn?'spawns/sec':'hits/sec';
 const ta=interval?a:a?1/a:null,tb=interval?b:b?1/b:null,fa=frequency?a:a?1/a:null,fb=frequency?b:b?1/b:null;
 return {kind:cooking?'cooking':production?'production':spawn?'spawn':strike?'strike':'attack',time:{label:timeLabel,before:ta===null?'Never':rounded(ta)+' s',after:tb===null?'Never':rounded(tb)+' s',percent:interval?p.percent:percent(ta,tb)},speed:{label:cooking?'Attack Cook Rate':production?'Production Rate':spawn?'Spawn Rate':p.rate?.unit==='hits/sec'?p.rate.label:speedLabel,before:fa===null?'Instant':rounded(fa)+' '+rateUnit,after:fb===null?'Instant':rounded(fb)+' '+rateUnit,percent:interval&&p.rate?.unit===rateUnit?p.rate.percent:percent(fa,fb)}};
}
const isFirstHit=change=>/first.*(?:hit|attack)/i.test(change.stat);
function timing(update,change){return change.noTiming||/conservation/i.test(change.stat)||isFirstHit(change)||/first.*spawn|initial.*spawn|death.*spawn|spawn.*death/i.test(change.stat)?null:timingPair(update,change);}
function firstHit(update,change){
 if(!isFirstHit(change))return null;
 const p=root.HistoryModel.changePresentation(update,change),pair=timingPair(update,change),label=p.label.replace(/First (?:Hit(?: (?:Speed|Delay|Time))?|Attack)/ig,'First Hit Time');
 if(pair)return {...p,...pair.time,label,rate:null};
 const delay=value=>{const match=String(value).match(/^1\/(\d+(?:\.\d+)?)(?:\s*sec(?:\s*[-⁻][1¹])?)?$/);return match?match[1]+' s':clean(value);};
 return {...p,label,before:delay(p.before),after:delay(p.after),rate:null};
}
function referenceTemplates(rows,cards){
 const result=rows.map(r=>{if(r.card.name==='Void'&&r.aggregate){const single=rows.find(a=>sameBody(a,r)&&a.field===r.field&&!a.aggregate),n=single?r.value/single.value:0;if(n===2||n===3)return {...r,...voidSequence(single,n)};}if(r.card.name==='Arrows'&&r.aggregate&&r.scope==='cast')return {...r,spellTicks:3};if(r.aggregate&&['volley','direct','sequence'].includes(r.scope)&&!r.unverified){const single=rows.find(a=>sameBody(a,r)&&a.field===r.field&&!a.aggregate),n=single?r.value/single.value:0;if(Number.isInteger(n)&&n>1&&n<=10)return {...r,attackParts:n};}return r;}),poison=cards.find(c=>c.name==='Poison');
 if(poison)for(const form of poison.forms){const observation=poison.observations.find(o=>o.cardFormId===form.id&&o.displayedLevel===11);if(!observation)continue;const fields=observation.fieldsDisplayed,duration=parseFloat(fields.Duration);if(!Number.isFinite(duration)||duration<=0)continue;
  for(const [rawField,field,towerDamage] of [['Damage/Sec','Full Cast Damage',false],['Crown Tower Damage/Sec','Full Cast Crown Tower Damage',true]]){const damage=Number(fields[rawField]);if(!(damage>0))continue;result.push({id:form.id+':'+field,card:poison,form,observation,context:'Card',panelKind:'main',field,label:field,raw:String(damage*duration),value:damage*duration,kind:'damage',scope:'cast',aggregate:true,spellTicks:duration,fields,targets:'Air & Ground',towerDamage,conditional:true,mechanicNote:'Full Poison duration on the same target.',formula:damage+' × '+duration,sourceImageHash:null,image:poison.assets.find(a=>a.cardFormId===form.id)?.data});}
 }
 for(const profile of [...(root.HISTORY_COMBAT_REVIEW_DATA?.profiles||[]),...(root.HISTORY_LIVE_DATA?.profiles||[])]){
  const card=cards.find(c=>c.name===profile.cardName),form=card?.forms.find(f=>f.id===profile.formId),observation=card?.observations.find(o=>o.cardFormId===form?.id&&o.displayedLevel===11);if(!observation)continue;
  const existing=result.findIndex(r=>r.form.id===form.id&&r.panelKind===profile.panelKind&&r.context===profile.context&&r.field===profile.field);
  // A live, sourced stat may replace its preview template, but never imports
  // the preview value: only a dated balance endpoint can anchor this profile.
  if(existing>=0){if(!profile.replacesPreview||!result[existing].preview||!/^\d{4}-\d{2}-\d{2}$/.test(profile.confirmedFrom||'')||!profile.evidence?.some(e=>e.levelReference===11&&/^[a-f0-9]{64}$/.test(e.sourceHash||'')))continue;result.splice(existing,1);}
  result.push({...profile,id:form.id+':historical:'+profile.context+':'+profile.field,card,form,observation,value:0,raw:'',label:profile.field,scope:profile.scope||'single',aggregate:!!profile.aggregate,historicalOnly:true,conditional:true,fields:{Targets:profile.targets},image:card.assets.find(a=>a.cardFormId===form.id)?.data});
 }
 return result.filter(r=>!(r.card.name==='Void'&&r.aggregate)).map(r=>r.card.name==='Spirit Empress'&&r.panelKind==='deployment_variant_stats'?{...r,image:'historical-art/spirit-empress-ground.png'}:r.card.name==='Lightning'?{...r,mechanicNote:'One strike per target per cast. A shield and its troop are the same target; another bolt cannot hit the exposed body.'}:r);
}
const sameBody=(a,b)=>a.form.id===b.form.id&&a.panelKind===b.panelKind&&a.context===b.context;
function layerRow(row,templates){
 if(row.kind!=='hp')return row;
 const shield=templates.find(r=>sameBody(r,row)&&/^Shield Hitpoints$/i.test(r.field));
 if(!shield)return row;if(Object.keys(row.fields||{}).some(k=>/damage reduction/i.test(k)))return {...row,protected:true};
 if(row.field==='Hitpoints')return {...row,protected:false,layer:'body',conditional:true,label:'Hitpoints · without shield'};
 if(row.field==='Shield Hitpoints')return {...row,shield:false,protected:false,layer:'shield',label:'Shield Hitpoints'};
 return row;
}
function layeredRows(rows,templates){
 const result=rows.map(r=>layerRow(r,templates));
 for(const body of result.filter(r=>r.layer==='body')){const shield=result.find(r=>sameBody(r,body)&&r.layer==='shield');if(!shield)continue;result.push({...body,id:body.id+':with-shield',field:'Hitpoints + Shield',label:'Hitpoints + Shield',layer:'combined',value:body.value+shield.value,beforeValue:(body.beforeValue??body.value)+(shield.beforeValue??shield.value),phaseBreaksAttack:body.context==='Cart stages',hpLayers:{before:[shield.beforeValue??shield.value,body.beforeValue??body.value],after:[shield.value,body.value]},conditional:true,mechanicNote:'Shield damage does not overflow into body HP.'});}
 return result;
}
function damageChange(change){
 if(change.cardName==='Poison'&&change.unit==='dps'&&/Damage per Second/i.test(change.stat))return {...change,stat:/Crown Tower/i.test(change.stat)?'Full Cast Crown Tower Damage':'Full Cast Damage',unit:'damage',before:change.before*8,after:change.after*8,comparisonKey:/Crown Tower/i.test(change.stat)?'Full Cast Crown Tower Damage':'Full Cast Damage'};
 return change;
}
function hitsAgainst(hp,damage,endpoint,hpValue,damageValue){
 if(damage.followup){const layers=[...(hp.hpLayers?.[endpoint]||[hpValue])],remaining=Math.max(0,layers[0]-damageValue);layers[0]=remaining;return Math.min(4,layers.reduce((n,v)=>n+Math.ceil(v/damage.followup[endpoint]),0));}
 const ticks=damage.spellTicks||damage.strikeCount||damage.attackParts||1,perHit=damageValue/ticks,layers=hp.hpLayers?.[endpoint];
 const count=layers?layers.reduce((n,value)=>n+Math.ceil(value/perHit),0):Math.ceil(hpValue/perHit);
 if(damage.attackParts&&layers&&(hp.phaseBreaksAttack===true||hp.phaseBreaksAttack?.[endpoint]))return Math.min(4,layers.reduce((n,value)=>n+Math.ceil(Math.ceil(value/perHit)/ticks),0));
 return damage.attackParts?Math.min(4,Math.ceil(count/ticks)):ticks>1?(count<=ticks?1:4):Math.min(4,count);
}
function hasMusketeerSquad(row,date){return !!date&&row.kind==='damage'&&row.panelKind==='main'&&(root.SHARED_UNITS_DATA?.relations||[]).some(r=>r.targetFormId===row.form.id&&(!r.until||date<r.until)&&Object.values(r.fields).includes(row.field)&&root.HISTORY_COMBAT_DATA?.troopLabels?.[r.hostFormId]?.singular==='Musketeer');}
function squadSize(row){
 const pair=(root.HISTORY_COMBAT_REVIEW_DATA?.combatRules?.pairs||[]).find(p=>p.card===row.card.name&&(!p.formType||p.formType===row.form.formType)&&(!p.context||p.context===row.context)&&p.field===row.field);if(pair&&!row.aggregate)return pair.count;
 const parent=row.card?.forms?.find(f=>f.formType==='base')?.id,count=root.HISTORY_COMBAT_DATA?.squads?.[parent];
 if(row.musketeerSquad&&!row.aggregate)return 3;
 if(row.kind==='damage'&&row.panelKind==='main'&&!row.aggregate&&row.sharedMembers?.some(m=>m.card.name==='Three Musketeers'))return 3;
 if(!count||row.kind!=='damage'||row.panelKind!=='main'||row.aggregate||!/^(Damage|Ranged Damage|Area Damage|Melee Damage|Power Shot Damage)$/.test(row.field))return 1;
 if(row.card.name==='Skeletons'&&row.form.formType==='evolution')return 1;
 return row.card.name==='Three Musketeers'||Number(row.fields?.Count)===count?count:1;
}
function warpFollowup(row,rows){if(row.card.name!=='Mega Minion'||row.form.formType!=='hero'||row.field!=='Warp Damage'||row.followup)return null;const ordinary=rows.find(r=>r.form.id===row.form.id&&r.panelKind==='main'&&r.kind==='damage'&&!r.aggregate);return ordinary?{...row,id:row.id+':followup',followup:{before:ordinary.beforeValue??ordinary.value,after:ordinary.value},label:'Warp + normal swipes'}:null;}
function squadRow(row,count=squadSize(row)){
 return {...row,id:row.id+':squad-'+count,value:row.value*count,...(Number.isFinite(row.beforeValue)?{beforeValue:row.beforeValue*count}:{}),aggregate:true,scope:'squad',groupSize:count,attackParts:count,label:row.field+' · '+count+'-unit volley',conditional:true,mechanicNote:count===2?'Both troops must hit the same target.':'All '+count+' troops must hit the same target.'};
}
function troopLabels(row,date){const pair=(root.HISTORY_COMBAT_REVIEW_DATA?.combatRules?.pairs||[]).find(p=>p.card===row.card.name&&(!p.formType||p.formType===row.form.formType)&&(!p.context||p.context===row.context)&&p.field===row.field);if(pair?.singular)return {singular:pair.singular,plural:pair.label};if(row.musketeerSquad||row.sharedMembers?.some(m=>m.card.name==='Three Musketeers'))return {singular:'Musketeer',plural:'Musketeers'};const parent=row.card?.forms?.find(f=>f.formType==='base')?.id,label=root.HISTORY_COMBAT_DATA?.troopLabels?.[parent];if(!label)return null;return label.since&&date>=label.since?{singular:label.afterSingular,plural:label.afterPlural}:label;}
function voidSequence(row,n){return {...row,id:row.id+':strikes-'+n,value:row.value*n,...(Number.isFinite(row.beforeValue)?{beforeValue:row.beforeValue*n}:{}),strikeCount:n,scope:'cast',aggregate:true,label:row.label.replace(/ · 1 hit\b/,' · '+n+' strikes / cast'),formula:row.value+' × '+n+' = '+row.value*n};}
function fullAttack(row,templates){
 if(row.kind!=='damage'||row.aggregate||['Void','Arrows','Poison','Lightning'].includes(row.card.name))return null;
 const single=templates.find(r=>r.id===row.id),total=templates.find(r=>sameBody(r,row)&&r.field===row.field&&r.aggregate&&!r.unverified&&['volley','direct','sequence'].includes(r.scope));
 if(!single||!total)return null;const n=total.value/single.value;if(!Number.isInteger(n)||n<2||n>10)return null;
 return {...row,id:total.id,value:row.value*n,...(Number.isFinite(row.beforeValue)?{beforeValue:row.beforeValue*n}:{}),aggregate:true,scope:total.scope,attackParts:n,label:total.label,conditional:true,mechanicNote:total.mechanicNote,profileLabel:total.label.split(' · ').slice(1).join(' · ')};
}
function expandRows(rows,date,templates=rows){return rows.flatMap(input=>{const row={...input,musketeerSquad:hasMusketeerSquad(input,date)},labels=troopLabels(row,date),unit=labels?{...row,troopLabel:labels.singular,label:row.label+' · one '+labels.singular}:row,full=fullAttack(unit,templates),followup=warpFollowup(unit,rows),variants=[unit];if(followup)variants.push(followup);if(full&&!rows.some(r=>r.id===full.id))variants.push(full);if(squadSize(row)>1){const group=squadRow(row);if(labels)group.label=row.field+' · all '+group.groupSize+' '+labels.plural;variants.push(group);}return variants;});}
function sourceFor(change,templates){
 const model=root.HistoryModel,kind=damageChange(change).unit==='damage'?'damage':['hp','hitpoints'].includes(change.unit)?'hp':null;if(!kind)return null;
 const tier=/^(1|2[–-]4|5\+) Target (Crown Tower )?Damage$/.exec(change.stat.replace(/^Single Target /,'1 Target ')),voidKey=change.cardName==='Void'&&tier?(tier[2]?'Crown Tower: ':'Damage: ')+(tier[1]==='1'?'1 Target':tier[1].startsWith('2')?'2 - 4 Targets':'5+ Targets'):null;
 const ordinary={...damageChange(change),...(voidKey?{comparisonKey:voidKey}:{}),damageScope:null};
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
 return row.card.name==='Poison'?{...row,spellTicks:8,scope:'cast',aggregate:true}:row;
}
function safeLayer(row){return !!row&&(row.shield||row.protected||row.unverified||root.HISTORY_COMBAT_DATA?.protectedFormIds?.includes(row.form.id));}
function airborne(row){if(row.context==='Phoenix Egg')return false;if((/ground/i.test(row.context)||row.card.name==='Spirit Empress'&&row.panelKind==='deployment_variant_stats')&&row.panelKind!=='main')return false;return row.card.name==='Phoenix'||root.HISTORY_COMBAT_DATA?.airFormIds?.includes(row.form.id)||/^(Bats?|Lava Pups?)$/i.test(row.context);}
function eligibility(d,h){
 if((d.card.name==='Battle Ram'&&d.field==='Charge Damage')&&!(h.towerHP||h.card.cardType==='building'&&h.panelKind==='main'))return 'Battle Ram charge targets buildings and Crown Towers.';
 if(d.card.name==='Mega Minion'&&d.field==='Warp Damage'&&h.towerHP)return 'Warp cannot target Crown Towers.';
 const blocked=root.OneShot.targetEligibility(d,h);if(blocked)return blocked;
 const ground=(root.HISTORY_COMBAT_REVIEW_DATA?.combatRules?.groundEffects||[]).some(p=>p.card===d.card.name&&p.field===d.field);
 if((ground||d.targets==='Ground')&&airborne(h))return 'Ground-only damage cannot hit this flying troop.';
 return null;
}
function attackWindow(row){
 if(row.card.name==='Bowler'&&row.form.formType==='hero'&&row.context==='Stone Swish')return {max:3,unit:'shot',context:'one ability'};
 if(row.followup)return {max:3,unit:'swipe',context:'after Warp'};
 if(row.card.name==='Ice Golem'&&row.form.formType==='hero'&&row.field==='Damage per Blast')return {max:3,unit:'blast',context:'one ability'};
 if(row.groupSize>1&&/death|spawn|landing|explosion|jump|dash|warp|barrage|Spear Attack/i.test(row.field+' '+row.context))return {max:1,unit:'combined burst'};
 if(/pulse|shockwave/i.test(row.field))return {max:1,unit:'pulse'};
 if(row.singleUse||row.context==='Spear Attack')return {max:1,unit:'impact'};
 const spell=row.card?.cardType==='spell'&&row.panelKind==='main';
 if(spell&&row.card.name==='Void'&&!row.aggregate)return {max:3,unit:'strike',context:'one cast'};
 if(spell&&row.card.name==='Arrows'&&!row.aggregate)return {max:3,unit:'wave',context:'one cast'};
 if(spell)return {max:1,unit:'cast'};
 if(/charge/i.test(row.field))return {max:1,unit:'charge'};
 if(/death|spawn|landing|explosion|jump|dash|warp|sniper|barrage|knockback|recoil/i.test(row.field))return {max:1,unit:'impact'};
 if(root.SHARED_UNITS_DATA?.singleUseFormIds?.includes((root.SharedUnits?.physicalForm(row)||row.form.id)))return {max:1,unit:'hit'};
 // A summoned unit with an attack interval can attack repeatedly; an activated effect cannot be re-cast here.
 if(row.panelKind==='ability'&&!row.fields?.['Hit Speed'])return {max:1,unit:'ability use'};
 return {max:3,unit:row.scope==='squad'||row.attackParts?'volley':row.scope==='cast'?'cast':/one bolt/i.test(row.label)?'bolt':/one pellet/i.test(row.label)?'pellet':'hit'};
}
function comparableAttack(row){return row.kind==='damage'&&!row.unverified&&!/minimum|maximum/i.test(row.label||'');}
const boundedHits=(hp,damage)=>Math.min(4,Math.ceil(hp/damage));
function hitPair(hpBefore,hpAfter,damageBefore,damageAfter){
 if(![hpBefore,hpAfter,damageBefore,damageAfter].every(n=>Number.isFinite(n)&&n>0))return null;
 return {beforeHits:boundedHits(hpBefore,damageBefore),afterHits:boundedHits(hpAfter,damageAfter)};
}
function facts(update,change){return [...(root.HISTORY_COMBAT_DATA?.interactions||[]),...(root.HISTORY_COMBAT_REVIEW_DATA?.interactions||[])].filter(f=>f.updateId===update.id&&f.changeIds.includes(change.id));}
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
// The August2025 rework explicitly changed Furnace from a building to a troop.
// Project this known old identity without mutating the current catalog card.
function datedIdentity(row,date){
 if(row?.healthTransition&&date>=row.healthTransition.date)return {...row,protected:false,layer:'combined',hpLayers:{before:date===row.healthTransition.date?row.healthTransition.beforeLayers:null,after:null},phaseBreaksAttack:{before:date===row.healthTransition.date,after:false},mechanicNote:'Before: separate moving and stationary health pools. After: one shared health pool; damage carries through the transformation.'};
 if(row?.card.name==='Cannon Cart'&&row.context==='Cart stages'&&row.layer==='body')return {...row,card:{...row.card,cardType:'building'}};return row&&row.card.name==='Furnace'&&date<'2025-08-04'&&row.panelKind==='main'?{...row,card:{...row.card,cardType:'building'},identityEvidence:{sourceUrl:'https://royaleapi.com/blog/furnace-rework-2025-august',quote:'Unlike the Goblin Hut, Furnace isn’t turning into a reactive building, it’s becoming a troop!'}}:row;
}
function outcomePriority(item){if(item.contextOnly)return 4;return Math.min(item.beforeHits??4,item.afterHits??4)-1;}
function sortOutcomes(items){return items.sort((a,b)=>outcomePriority(a)-outcomePriority(b)||a.other.card.name.localeCompare(b.other.card.name)||a.other.form.formType.localeCompare(b.other.form.formType)||a.other.label.localeCompare(b.other.label)||a.other.id.localeCompare(b.other.id));}
function reports(input,referenceRows,templates=referenceRows){
 referenceRows=referenceRows.filter(r=>(!r.historicalOnly||r.historical)&&!(r.card.name==='Void'&&r.aggregate));
 const update=root.HistoryModel.verifiedUpdate(input),unique=root.SharedUnits?root.SharedUnits.collapse(referenceRows,templates,{date:update.effectiveDate}):referenceRows,rows=expandRows(layeredRows(unique,templates),update.effectiveDate,templates).map(row=>row.historical?datedIdentity(row,update.effectiveDate):row),result=[];
 for(const original of root.HistoryModel.displayChanges(update.changes)){
  const documented=facts(update,original),rawSource=datedIdentity(sourceFor(original,templates),update.effectiveDate),resolved=rawSource&&root.SharedUnits?root.SharedUnits.resolve(rawSource,unique,templates,{date:update.effectiveDate}):rawSource,source=resolved&&{...layerRow(datedIdentity(['cast','strike'].includes(rawSource.scope)?{...resolved,scope:rawSource.scope,mechanicNote:rawSource.mechanicNote,spellTicks:rawSource.spellTicks}:resolved,update.effectiveDate),templates),musketeerSquad:hasMusketeerSquad(resolved,update.effectiveDate)},kind=source?.kind;
  if(original.reviewStatus==='preview'||original.excludedFromCombat||!Number.isFinite(original.before)||!Number.isFinite(original.after)||(original.levelReference??update.level)!==11){if(documented.length)result.push({id:original.id,change:original,kind:'mechanic',outcomes:[],towers:[],facts:documented,rank:null,affectedFormIds:[original.cardFormId]});continue;}
  if(!source){if(documented.length)result.push({id:original.id,change:original,kind:'mechanic',outcomes:[],towers:[],facts:documented,rank:null,affectedFormIds:[original.cardFormId]});continue;}
  const labels=troopLabels(source,update.effectiveDate),variants=[{change:damageChange(original),source,id:original.id,groupSize:1,troopLabel:labels?.singular}];
  const followup=warpFollowup(source,rows);if(followup)variants.push({id:original.id+':followup',change:original,source:followup,groupSize:1,profileLabel:'Warp + normal swipes'});
  if(kind==='hp'&&['body','shield'].includes(source.layer)){const combined=rows.find(r=>sameBody(r,source)&&r.layer==='combined');if(combined)variants.push({id:original.id+':with-shield',change:{...original,before:combined.beforeValue,after:combined.value},source:combined,groupSize:1,profileLabel:'HP + Shield'});}
  const full=kind==='damage'&&fullAttack(source,templates);if(full)variants.push({id:original.id+':full-attack',change:{...original,before:original.before*full.attackParts,after:original.after*full.attackParts},source:full,groupSize:1,profileLabel:full.profileLabel});
  if(kind==='damage'&&squadSize(source)>1){const n=squadSize(source);variants.push({id:original.id+':squad',change:{...original,before:original.before*n,after:original.after*n},source:squadRow(source,n),groupSize:n,troopLabel:labels?.plural});}
  for(const variant of variants){
   const {change,source}=variant,affectedFormIds=root.HistoryModel.affectedForms(update,original,templates).filter(id=>source.card.forms.some(f=>f.id===id)),outcomes=[],towers=[],unchangedLayers=[],pairContext=[];let excluded=0;
   for(const row of rows){
    if(row.kind===kind||row.observation.displayedLevel!==11||row.unverified)continue;
    const d=kind==='damage'?source:row,h=kind==='hp'?source:row;
    if(safeLayer(h)||!comparableAttack(d)||eligibility(d,h)){excluded++;continue;}
    const damageBefore=kind==='damage'?change.before:(row.beforeValue??row.value),damageAfter=kind==='damage'?change.after:row.value,hpBefore=kind==='hp'?change.before:(row.beforeValue??row.value),hpAfter=kind==='hp'?change.after:row.value;
    const pair=hitPair(hpBefore,hpAfter,damageBefore,damageAfter);if(!pair)continue;pair.beforeHits=hitsAgainst(h,d,'before',hpBefore,damageBefore);pair.afterHits=hitsAgainst(h,d,'after',hpAfter,damageAfter);
    const window=attackWindow(d),limited=window.max===1||!!window.context;if(limited){if(pair.beforeHits>window.max)pair.beforeHits=null;if(pair.afterHits>window.max)pair.afterHits=null;}
    const improves=kind==='hp'?(pair.afterHits??Infinity)>(pair.beforeHits??Infinity):(pair.afterHits??Infinity)<(pair.beforeHits??Infinity);
    const item={other:row,...pair,window,limited,improves,damageBefore,damageAfter,hpBefore,hpAfter,targetLayer:h.layer,groupSize:d.groupSize||1,scope:d.scope,conditional:!!(d.conditional||h.conditional||d.aggregate),note:[d.mechanicNote,h.mechanicNote].filter(Boolean).join(' ')||null};
    if(kind==='hp'&&source.layer!=='shield'&&row.card?.cardType==='tower_troop'&&row.panelKind==='main'&&pair.beforeHits!==pair.afterHits&&Math.min(pair.beforeHits,pair.afterHits)<=3)towers.push({...item,connection:documented.find(f=>f.id==='spirits-tower-connection'&&row.card.name==='Tower Princess')||null});
    if(pair.beforeHits!==pair.afterHits)outcomes.push(item);else{if(kind==='damage'&&row.layer)unchangedLayers.push({...item,contextOnly:true});if(variant.groupSize>1)pairContext.push({...item,contextOnly:true});}
   }
   for(const item of unchangedLayers)if(outcomes.some(o=>o.other.layer&&sameBody(o.other,item.other)))outcomes.push(item);
   sortOutcomes(outcomes);
   const rank=rankSummary(change,source,rows,affectedFormIds);
   result.push({...variant,change:original,values:{before:change.before,after:change.after},kind,outcomes,pairContext,towers,facts:variant.groupSize===1?documented:[],rank,excluded,affectedFormIds});
  }
 }
 for(const report of result)if(report.groupSize>1&&!report.outcomes.length){const single=result.find(r=>r.change.id===report.change.id&&r.groupSize===1&&!r.source?.followup);report.outcomes=report.pairContext.filter(o=>single?.outcomes.some(s=>s.other.id===o.other.id));}for(const report of result)delete report.pairContext;
 const merged=new Map();for(const report of result){const s=report.source;if(!s){merged.set(report.id,{...report,changeIds:[report.change.id]});continue;}const key=JSON.stringify([s.form.id,s.panelKind,s.context,s.field,s.scope,report.groupSize,report.values.before,report.values.after]),prior=merged.get(key),canonical=report.change.cardFormId===s.form.id&&report.change.stat===s.field;if(!prior)merged.set(key,{...report,changeIds:[report.change.id]});else{const winner=canonical?report:prior;merged.set(key,{...winner,changeIds:[...new Set([...prior.changeIds,report.change.id])],facts:[...new Map([...prior.facts,...report.facts].map(f=>[f.id,f])).values()]});}}
 return [...merged.values()];
}
const singular={Barbarians:'Barbarian',Goblins:'Goblin','Spear Goblins':'Spear Goblin',Minions:'Minion','Minion Horde':'Minion',Skeletons:'Skeleton',Archers:'Archer','Elite Barbarians':'Elite Barbarian',Bats:'Bat',Guards:'Guard','Royal Recruits':'Royal Recruit','Royal Hogs':'Royal Hog','Skeleton Dragons':'Skeleton Dragon',Zappies:'Zappy','Wall Breakers':'Wall Breaker'};
const statLabel=(name,label)=>name==='Void'?label.replace(/\b(?:Single Target|1 Target)\b/gi,'1-target'):label;
const formPrefix=row=>row.form.formType==='evolution'?'Evo ':row.form.formType==='hero'?'Hero ':'';
function unitName(row,{label,groupSize=1}={}){
 if(row.card.name==='Ice Wizard'&&row.field==='Snowman Hitpoints')return 'Hero Ice Wizard’s Snowman';
 if(row.healthTransition)return 'Cannon Cart (full HP)';
 if(row.card.name==='Tower Princess')return 'Princess Tower';
 if(row.card.name==='Spirit Empress')return (row.panelKind==='deployment_variant_stats'?'Ground':'Air')+' Spirit Empress';
 const prefix=formPrefix(row);if(row.context==='Cart stages')return row.layer==='combined'?'Cannon Cart (both stages)':row.layer==='shield'?'Cannon Cart’s moving cannon':'Cannon Cart’s stationary cannon';if(row.card.name==='Goblinstein'&&row.panelKind==='main')return 'Goblinstein’s Doctor';if(row.layer==='shield')return prefix+row.card.name+'’s shield';if(row.layer==='combined')return prefix+row.card.name+' (HP + shield)';if(row.layer==='body')return 'Unshielded '+prefix+(singular[row.card.name]||row.card.name);if(groupSize>1)return groupSize+' '+prefix+(label||row.card.name)+' together';if(label)return prefix+label;
 if(row.panelKind!=='main'&&row.context!=='Card'){
  if(row.card.name==='Little Prince'&&row.context==='Royal Rescue')return prefix+'Guardienne';const named={'Lava Pups':'Lava Pup',Skeletroopers:'Skeletrooper',Souldiers:'Souldier','Reborn Phoenix':'Reborn Phoenix',"Lumberjack's Ghost":'Lumberjack’s Ghost','Bush Goblin':'Bush Goblin'};if(named[row.context])return prefix+named[row.context];
  if(/Goblin Brawler|Rascal Boy|Rascal Girl|Golemite|Elixir Blob|Decoy Goblin|Skeleton General|Runner|Cursed Hog|Phoenix Egg/.test(row.context))return prefix+row.context;return prefix+row.card.name+'’s '+row.context;
 }
 return prefix+(singular[row.card.name]||row.card.name);
}
function attackName(row,options){
 const name=unitName(row,options),field=row.field;if(row.card.name==='Poison')return 'Poison (full duration)';if(row.strikeCount)return row.strikeCount+' Void strikes';
 if(/^Power Shot Damage$/i.test(field))return formPrefix(row)+row.card.name+' Power Shot';
 if(/^(Damage|Ranged Damage|Area Damage|Melee Damage)$/i.test(field))return name;
 if(/^Death Damage$/i.test(field))return name+' Death Damage';
 const effect=field.replace(/\s*(?:Crown Tower )?Damage$/i,'').replace(/^(?:Crown Tower|Reflected Tower)$/i,'');return effect&&effect!==name&&!name.endsWith(effect)?name+' '+effect:name;
}
function description(report,item){
 const ownOptions={label:report.troopLabel,groupSize:report.groupSize},otherOptions={label:item.other.troopLabel,groupSize:item.other.groupSize||1},attacker=report.kind==='hp'?attackName(item.other,otherOptions):attackName(report.source,ownOptions),target=report.kind==='hp'?unitName(report.source,ownOptions):unitName(item.other,otherOptions),plural=(report.kind==='hp'?item.other.groupSize:report.groupSize)>1||attacker==='Arrows'||(report.source?.strikeCount||0)>1,verb=(report.kind==='hp'?report.source:item.other).layer==='shield'?(plural?'break':'breaks'):(plural?'defeat':'defeats'),n=item.afterHits,unit=item.window.unit;
 if((report.kind==='hp'?item.other:report.source).followup)return n===null?target+' survives Warp and 3 normal swipes.':n===0?'Hero Mega Minion '+verb+' '+target+' with Warp alone.':'Hero Mega Minion now needs '+n+' normal swipe'+(n===1?'':'s')+' after Warp to defeat '+target+'.';
 if(n===null||n>3||(Number.isFinite(item.beforeHits)&&n>item.beforeHits)){const count=n===null?item.window.max:Math.min(3,n-1);return target+(item.contextOnly?' survives ':' now survives ')+count+' '+unit+(count===1?'':'s')+' from '+attacker+'.';}
 return attacker+(item.contextOnly?' ':' now ')+verb+' '+target+' in '+n+' '+unit+(n===1?'':'s')+(item.window.context?' / cast':'')+'.';
}
root.HistoryCombat={sourceForChange:sourceFor,referenceTemplates,layeredRows,statLabel,sortOutcomes,clean,statement,timing,firstHit,attackWindow,squadSize,expandRows,hitPair,rankSummary,reports,eligibility,description};
})(globalThis);
