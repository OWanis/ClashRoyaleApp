/* Calculated recurring damage; independent of hit-count outcomes and raw observations. */
(function(root){
'use strict';
const ordinary=/^(Damage|Ranged Damage|Area Damage|Melee Damage)$/i;
const key=r=>JSON.stringify([r.form.id,r.panelKind,r.context,r.field]);
const norm=s=>String(s).toLowerCase().replace(/[^a-z0-9]/g,'');
const positive=n=>Number.isFinite(n)&&n>0;
const percentage=(a,b)=>positive(a)?(b>a?'+':'')+Number(((b/a-1)*100).toFixed(1))+'%':null;
const history=()=>[...(root.HISTORY_DATA?.updates||[]),...(root.HISTORY_SEASON_REVIEWS?.supplementalUpdates||[]),...(root.HISTORY_LIVE_DATA?.updates||[])].map(root.HistoryModel.verifiedUpdate);
const isFirst=c=>/first.*(?:hit|attack)|conservation/i.test(c.stat);
const isClock=c=>!isFirst(c)&&!c.noTiming&&/(?:hit|attack)\s*(?:time|speed|frequency|interval)|strike interval/i.test(c.stat)&&!/(?:boost|bonus|invisible)/i.test(c.stat)&&['seconds','hits per second'].includes(c.unit);
const isModifier=c=>!isFirst(c)&&/(?:hit|attack)\s*speed/i.test(c.stat)&&/(?:boost|bonus|invisible)/i.test(c.stat);
const isDamage=c=>c.unit==='damage'||/damage/i.test(c.stat)&&['percent','relative','multiplier'].includes(c.unit)&&!/reduction|radius|range|knockback/i.test(c.stat);
function clockValues(c){
 if(!positive(c.before)||!positive(c.after))return null;
 return c.unit==='seconds'?{before:c.before,after:c.after}:{before:1/c.before,after:1/c.after};
}
function targets(c,templates){
 const rows=templates.filter(r=>r.form.id===c.cardFormId&&r.kind==='damage'&&!r.aggregate&&!r.unverified);
 if(c.attackReference){const p=c.attackReference;return rows.filter(r=>r.panelKind===p.panelKind&&r.context===p.context&&r.field===p.field);}
 if(c.componentReference){const p=c.componentReference;return rows.filter(r=>r.context===p.context&&r.field===p.field);}
 if(c.cardName==='Void')return rows.filter(r=>r.panelKind==='main');
 const prefix=norm(c.stat.replace(/(?:hit|attack)\s*(?:time|speed|frequency|interval)|strike interval|(?:boost|bonus|while invisible)/ig,''));
 if(!prefix||['ram','melee','burst','depleted',norm(c.cardName)].includes(prefix))return rows.filter(r=>r.panelKind==='main'&&ordinary.test(r.field));
 if(/bola|rider/.test(prefix)&&c.cardName==='Ram Rider')return rows.filter(r=>r.context==='Rider'&&r.field==='Damage');
 if(/backpack|spear/.test(prefix))return rows.filter(r=>/Spear Goblin/i.test(r.context)&&ordinary.test(r.field));
 const named=rows.filter(r=>norm(r.context)===prefix||norm(r.field.replace(/damage/i,''))===prefix);
 return named.length?named:rows.filter(r=>norm(r.context).includes(prefix)&&r.panelKind!=='main'&&ordinary.test(r.field));
}
function createResolver(templates,updates){
 const events=new Map(),push=(k,e)=>{if(!events.has(k))events.set(k,[]);events.get(k).push(e);};
 for(const b of root.HISTORY_DPS_DATA?.observations||[]){const k=JSON.stringify([b.formId,b.panelKind,b.context,b.field]);push(k,{date:b.date,seconds:b.seconds,baseline:true,evidence:b.evidence});}
 for(const p of updates)for(const c of p.changes)if(isClock(c)){
  const pair=clockValues(c),ids=root.HistoryModel.affectedForms(p,c,templates);
  for(const row of targets(c,templates))for(const id of ids){const mapped=templates.find(r=>r.form.id===id&&r.panelKind===row.panelKind&&r.context===row.context&&r.field===row.field)||row;push(key(mapped),{date:p.effectiveDate,patch:p.id,before:pair?[pair.before]:null,seconds:pair?[pair.after]:null,reliable:p.effectiveDateKnown!==false&&c.effectiveDateKnown!==false&&c.reviewStatus!=='preview',evidence:{sourceUrl:c.sourceUrl||p.sourceUrl,changeId:c.id}});}
 }
 for(const list of events.values())list.sort((a,b)=>a.date.localeCompare(b.date)||Number(a.baseline)-Number(b.baseline));
 const resolve=(source,selected,endpoint,seen=new Set())=>{
  if(seen.has(key(source)))return null;seen.add(key(source));
  const list=events.get(key(source))||[],current=list.filter(e=>e.date===selected.effectiveDate&&!e.baseline&&e.patch===selected.id);
  if(current.length){if(current.some(e=>!e.reliable)||new Set(current.map(e=>JSON.stringify(e.seconds))).size>1)return null;return {seconds:endpoint==='before'?current[0].before:current[0].seconds,evidence:current[0].evidence};}
  const earlier=list.filter(e=>e.date<selected.effectiveDate),latest=earlier.at(-1);
  if(!latest){const alias=(root.HISTORY_DPS_DATA?.aliases||[]).find(a=>a.formId===source.form.id&&a.since<=selected.effectiveDate&&a.panelKind===source.panelKind&&ordinary.test(source.field)),base=alias&&templates.find(r=>r.form.id===alias.baseFormId&&r.panelKind===source.panelKind&&r.context===source.context&&r.field===source.field&&!r.aggregate);return base?resolve(base,selected,endpoint,seen):null;}
  const unitSince=root.HISTORY_COMBAT_DATA?.troopLabels?.[source.form.id]?.since;if(latest.reliable===false||unitSince&&selected.effectiveDate>=unitSince&&latest.date<unitSince)return null;
  const same=earlier.filter(e=>e.date===latest.date&&!e.baseline);if(new Set(same.map(e=>JSON.stringify(e.seconds))).size>1&&!latest.baseline)return null;
  return {seconds:latest.seconds,evidence:latest.evidence};
 };return resolve;
}
function referenceDamage(source,refs,endpoint,selected,updates,templates){
 const r=refs.find(r=>r.id===source.id||r.sharedMembers?.some(m=>m.id===source.id));if(r)return endpoint==='before'?(r.beforeValue??r.value):r.value;
 const baseline=(root.HISTORY_DPS_DATA?.observations||[]).filter(b=>b.formId===source.form.id&&b.panelKind===source.panelKind&&b.context===source.context&&b.field===source.field&&positive(b.damage)&&b.date<selected.effectiveDate).sort((a,b)=>a.date.localeCompare(b.date)).at(-1);
 if(!baseline)return null;
 let value=baseline.damage;const patches=updates.filter(p=>p.effectiveDate>baseline.date&&p.effectiveDate<=selected.effectiveDate).sort((a,b)=>a.effectiveDate.localeCompare(b.effectiveDate));
 for(const p of patches)for(const c of p.changes){if(c.cardFormId!==source.form.id||!isDamage(c))continue;const mapped=root.HistoryCombat.sourceForChange(c,templates);if(mapped&&key(mapped)===key(source)){value=p.effectiveDateKnown!==false&&c.reviewStatus!=='preview'&&(c.levelReference??p.level)===11&&Number.isFinite(c.after)?p.id===selected.id&&endpoint==='before'?c.before:c.after:null;}else if(!mapped&&norm(c.stat).includes(norm(source.context)))value=null;}
 return value;
}
function reportedDps(source,selected){
 const prefix=source.panelKind==='main'&&ordinary.test(source.field)?'':norm(source.field.replace(/damage/i,''))||norm(source.context);
 const rows=selected.changes.filter(c=>c.cardFormId===source.form.id&&c.unit==='dps'&&Number.isFinite(c.before)&&Number.isFinite(c.after)&&(c.levelReference??selected.level)===11&&norm(c.stat.replace(/damage per second|dps/ig,''))===prefix);
 return rows.length===1?rows[0]:null;
}
function parts(source,templates){
 const full=templates.filter(r=>r.form.id===source.form.id&&r.panelKind===source.panelKind&&r.context===source.context&&r.field===source.field&&r.aggregate&&!r.unverified&&['volley','direct','sequence'].includes(r.scope));
 const single=templates.find(r=>key(r)===key(source)&&!r.aggregate);const n=full.length===1&&single?full[0].value/single.value:1;return Number.isInteger(n)&&n>0&&n<=10?n:1;
}
function modifierRatio(c){
 const number=v=>typeof v==='number'?v:parseFloat(v);const a=number(c.before),b=number(c.after);
 if(!Number.isFinite(a)||!Number.isFinite(b))return null;
 if(c.unit==='multiplier')return positive(a)?b/a:null;
 if(c.unit==='percent'&&/boost|bonus/i.test(c.stat))return (1+b/100)/(1+a/100);
 if(c.unit==='relative')return 1+b/100;
 return null;
}
function relative(c,kind,clock){
 if(kind==='clock'&&clock)return clock.before/clock.after;
 if(kind==='modifier')return modifierRatio(c);
 if(c.unit==='percent'&&/bonus|boost|increase/i.test(c.stat)&&Number.isFinite(c.before)&&Number.isFinite(c.after))return (1+c.after/100)/(1+c.before/100);
 if(positive(c.before)&&Number.isFinite(c.after))return c.after/c.before;
 if(['relative','percent'].includes(c.unit)){const n=parseFloat(c.after);return Number.isFinite(n)?1+n/100:null;}
 if(c.unit==='multiplier'&&positive(c.before))return c.after/c.before;
 return null;
}
function metricLabel(change,source,multiple,count=1){
 if(source.card.name==='Void'){const tier=multiple?root.HistoryCombat.statLabel('Void',source.field).replace(/^Damage:\s*/,'')+' ':'';return tier+'DPS during cast';}
 if(change.cardName==='Ram Rider'&&source.context==='Rider')return 'Bola DPS';
 if(source.panelKind!=='main'&&source.context!=='Card')return source.context+' DPS';
 const state=change.stat.replace(/(?:Hit Time|Hit Speed|Hit Frequency|Damage)/ig,'').trim();
 if(/^(?:Melee|Ram|Doctor|Monster)$/i.test(state))return state+' DPS';
 if(count>1)return source.card.name==='Executioner'?'DPS (both passes)':source.card.name==='Electro Wizard'?'DPS (both bolts)':source.card.name==='Hunter'?'DPS (all pellets)':'DPS (full attack)';
 return 'DPS';
}
// Relative estimates, unknown values and one-use placeholders remain audit data.
// The product shows only established numeric endpoints.
function visibleMetrics(metrics){
 return (metrics||[]).flatMap(m=>{
  if(m.status!=='absolute'||!m.before?.length||!m.after?.length||![...m.before,...m.after].every(n=>Number.isFinite(n)&&n>=0))return [];
  if(m.attack?.cardName==='Little Prince'&&m.attack.panelKind==='main'){
   if(m.states?.length!==3||m.before.length!==3||m.after.length!==3)return [];
   return m.states.map((state,i)=>({...m,label:state+' DPS',before:[m.before[i]],after:[m.after[i]],percent:percentage(m.before[i],m.after[i])}));
  }
  return [m];
 });
}
function build(input,templates,updates=history()){
 const selected=root.HistoryModel.verifiedUpdate(input),result=new Map();result.reportedIds=new Set();if(selected.eventType)return result;
 const visible=root.HistoryModel.displayChanges(selected.changes),refs=root.HistoryModel.historicalReferences(selected,templates,updates),rate=createResolver(templates,updates),claimed=new Set();
 const candidates=visible.filter(c=>c.reviewStatus!=='preview'&&!isFirst(c)&&(isDamage(c)||isClock(c)||isModifier(c))).sort((a,b)=>Number(!isDamage(a))-Number(!isDamage(b)));
 for(const c of candidates){
  const kind=isDamage(c)?'damage':isModifier(c)?'modifier':'clock',clock=kind==='clock'?clockValues(c):null,sources=kind==='damage'?[root.HistoryCombat.sourceForChange(c,templates)].filter(Boolean):targets(c,templates),metrics=[];
  if(!sources.length){const ratio=relative(c,kind,clock);metrics.push({label:'DPS',status:positive(ratio)?'relative':'unknown',percent:positive(ratio)?percentage(1,ratio):null,note:'Absolute DPS needs the matching historical damage and recurring interval.'});}
  for(const originalSource of sources){
   const identity=key(originalSource);if(claimed.has(identity))continue;claimed.add(identity);
   const source=root.SharedUnits?root.SharedUnits.resolve(originalSource,refs,templates,{date:selected.effectiveDate}):originalSource;
   const window=root.HistoryCombat.attackWindow(source),finite=window.max===1||source.card.cardType==='spell'&&source.card.name!=='Void',count=parts(source,templates),label=metricLabel(c,originalSource,sources.length>1,count),basis=[],attack={cardName:source.card.name,panelKind:source.panelKind,context:source.context,field:source.field};
   if(finite){metrics.push({label,status:'single',attack,note:'One '+window.unit+'; no recurring attack interval. Damage per second does not imply repeated casts, charges or impacts.'});continue;}
   const supplied=reportedDps(source,selected);if(supplied){result.reportedIds.add(supplied.id);metrics.push({label,status:'absolute',attack,before:[supplied.before],after:[supplied.after],percent:percentage(supplied.before,supplied.after),reportedChangeId:supplied.id,note:'Reported DPS for this attack; source rounding is retained.',basis:[{sourceUrl:supplied.sourceUrl||selected.sourceUrl,changeId:supplied.id}]});continue;}
   const beforeRate=rate(source,selected,'before'),afterRate=rate(source,selected,'after'),a=kind==='damage'?c.before:referenceDamage(source,refs,'before',selected,updates,templates),b=kind==='damage'?c.after:referenceDamage(source,refs,'after',selected,updates,templates),mod=kind==='modifier'?modifierRatio(c):1;
   const secondsA=beforeRate?.seconds,secondsB=afterRate?.seconds,valid=Number.isFinite(a)&&a>=0&&Number.isFinite(b)&&b>=0&&secondsA?.every(positive)&&secondsB?.every(positive)&&selected.effectiveDateKnown!==false&&(kind!=='damage'||(c.levelReference??selected.level)===11)&&kind!=='modifier';
   if(valid){
    const before=secondsA.map(t=>a*count/t).sort((x,y)=>x-y),after=secondsB.map(t=>b*count/t).sort((x,y)=>x-y);basis.push(beforeRate.evidence,afterRate.evidence);
    metrics.push({label,status:'absolute',attack,before,after,percent:before.length===1&&after.length===1?percentage(before[0],after[0]):null,conditional:count>1||!!window.context,note:(source.card.name==='Void'?'For the listed target-count tier while strikes land within one cast; target count must remain in that tier. ':'')+(count>1?'Full '+count+'-hit attack; every projectile must connect. ':'')+(window.context?'Within '+window.context+'. ':'')+'Calculated from the dated attack damage ÷ recurring interval. First-hit delays are excluded.',basis,formula:{damageBefore:a,damageAfter:b,parts:count,secondsBefore:secondsA,secondsAfter:secondsB}});
   }else{
    let ratio=relative(c,kind,clock);if(kind==='damage'&&secondsA?.length===1&&secondsB?.length===1&&positive(ratio))ratio*=secondsA[0]/secondsB[0];if(kind==='modifier')ratio=mod;
    metrics.push({label,status:positive(ratio)?'relative':'unknown',conditional:!!window.context,percent:positive(ratio)?percentage(1,ratio):null,note:(window.context?'Within '+window.context+'. ':'')+'Relative DPS change for this attack state; absolute historical damage or interval is not established. No current or future screenshot value is substituted.'});
   }
  }
  if(metrics.length)result.set(c.id,metrics);
 }
 return result;
}
root.HistoryDps={visibleMetrics,build,targets,isClock,isDamage};
})(globalThis);
