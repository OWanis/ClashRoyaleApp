/* Shared physical troops: compare one unit, retain every source observation. */
(function(root){
'use strict';
function relation(row,date){return [...(root.SHARED_UNITS_DATA?.relations||[]),...(root.HISTORY_COMBAT_REVIEW_DATA?.sharedRelations||[])].find(r=>r.hostFormId===row.form.id&&r.panelKind===row.panelKind&&r.context===row.context&&r.fields[row.field]&&(!r.until||date&&date<r.until));}
const before=row=>row.beforeValue??row.value;
function same(a,b){return a.kind===b.kind&&a.scope===b.scope&&!!a.aggregate===!!b.aggregate&&!!a.shield===!!b.shield&&a.value===b.value&&before(a)===before(b)&&a.observation.displayedLevel===b.observation.displayedLevel;}
function members(row){return row.sharedMembers||[row];}
function physicalForm(row,date){return relation(row,date)?.targetFormId||row.form.id;}
function includes(row,id){return row.id===id||members(row).some(m=>m.id===id);}
function collapse(input,templates=input,{date}={}){
 const rows=[...new Map(input.flatMap(members).map(r=>[r.id,r])).values()],groups=new Map();
 for(const row of rows){const link=relation(row,date),field=link?.fields[row.field],target=link&&templates.find(t=>t.form.id===link.targetFormId&&t.panelKind==='main'&&t.field===field&&t.kind===row.kind&&t.scope===row.scope&&!!t.aggregate===!!row.aggregate);
  let display=row,key=row.id;
  if(target){const canonical=rows.find(r=>r.form.id===target.form.id&&r.panelKind==='main'&&r.field===target.field&&r.kind===target.kind&&r.scope===target.scope&&!!r.aggregate===!!target.aggregate);
   const conflicting=!canonical&&rows.some(other=>{const r=relation(other,date);return r?.targetFormId===link.targetFormId&&r.fields[other.field]===field&&other.kind===row.kind&&!same(row,other);});
   if(!conflicting&&(!canonical||same(row,canonical))){const base=canonical||target;display={...base,value:row.value,...(Number.isFinite(row.beforeValue)?{beforeValue:row.beforeValue}:{}),observation:(canonical||row).observation,fields:(canonical||row).fields,raw:(canonical||row).raw,historical:row.historical,referenceDate:row.referenceDate,referenceSource:row.referenceSource};key=JSON.stringify([base.form.id,base.panelKind,base.context,base.field,base.scope,base.aggregate,row.observation.displayedLevel,before(row),row.value]);}
  }else if(row.panelKind==='main'){key=JSON.stringify([row.form.id,row.panelKind,row.context,row.field,row.scope,row.aggregate,row.observation.displayedLevel,before(row),row.value]);}
  if(!groups.has(key))groups.set(key,{row:display,items:[]});groups.get(key).items.push(row);
 }
 const result=[];for(const {row,items}of groups.values()){const canonical=items.find(r=>r.id===row.id),chosen=canonical||row;result.push({...chosen,sharedMembers:items,sharedHosts:[...new Set(items.filter(r=>r.card!==chosen.card).map(r=>r.card.name))]});}
 result.sort((a,b)=>b.value-a.value||(a.kind===b.kind?0:a.kind==='damage'?-1:1)||a.card.name.localeCompare(b.card.name)||a.form.formType.localeCompare(b.form.formType)||a.label.localeCompare(b.label)||a.id.localeCompare(b.id));return result;
}
function resolve(source,rows,templates,options){const existing=rows.find(r=>includes(r,source.id));return existing||collapse([source],templates,options)[0];}
root.SharedUnits={collapse,resolve,includes,same,physicalForm};
})(globalThis);
