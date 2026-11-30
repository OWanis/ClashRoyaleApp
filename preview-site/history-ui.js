(function(){
'use strict';
const allUpdates=[...HISTORY_DATA.updates,...(globalThis.HISTORY_SEASON_REVIEWS?.supplementalUpdates||[]),...(globalThis.RELEASE_DATA?.updates||[])].map(HistoryModel.verifiedUpdate).filter(HistoryModel.timelineVisible).sort((a,b)=>b.effectiveDate.localeCompare(a.effectiveDate)||a.id.localeCompare(b.id));let updates=allUpdates,update=updates[0],groupMode='date',groupKey=null,referenceMode='historical',seasonLayout='type';const referenceRows=OneShot.build(DATA.cards).rows,hpRows=referenceRows.filter(r=>r.kind==='hp').sort((a,b)=>a.card.name.localeCompare(b.card.name)||a.form.formType.localeCompare(b.form.formType)||a.label.localeCompare(b.label));
function historyArtwork(card,form,at){
 if(form.id==='6e8f98f6-29e6-4adc-ae85-0c6274f82de0')return 'historical-art/skeleton-army-evolution.png';
 if(form.formType!=='base'||!at)return null;
 const old={'Furnace':['2025-08-04','furnace'],'Goblin Hut':['2025-05-05','goblin-hut']}[card.name];
 return old&&at.effectiveDate<old[0]?'historical-art/'+old[1]+'.png':null;
}
function historyImage(card,form,at=update){const img=imageFor(card,form),old=historyArtwork(card,form,at);if(old){img.src=old;img.alt=card.name+' · pre-rework artwork';}return img;}
function date(s){return new Intl.DateTimeFormat('en-GB',{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'}).format(new Date(s+'T00:00:00Z'));}
const picker=el('select');picker.id='history-update';picker.hidden=true;picker.setAttribute('aria-label','Balance update');
for(const item of updates){const option=el('option','',item.title);option.value=item.id;picker.append(option);}
const nav=el('nav','history-nav');nav.setAttribute('aria-label','Balance update navigation');
function iconButton(id,symbol,label){const button=el('button','history-nav-button',symbol);button.id=id;button.type='button';button.title=label;button.setAttribute('aria-label',label);return button;}
const older=iconButton('history-older','‹','Previous update'),newer=iconButton('history-newer','›','Next update'),browse=iconButton('history-browse','☷','Browse updates'),navDate=el('span','history-nav-date');navDate.setAttribute('aria-live','polite');nav.append(older,navDate,newer,browse);$('history-date').before(nav,picker);
const banner=el('section','history-banner');banner.setAttribute('aria-label','Selected update');nav.before(banner);
function renderBanner(label,items){
 banner.replaceChildren();const grouped=groupMode!=='date',first=items[0];
 const heading=grouped?(groupMode==='season'?(/· Q3$/.test(label||'')?'Quarter recap':'Season recap'):'Monthly recap'):first.id==='08fc975e-b81d-5767-a1e3-83e716be6662'?'Champion balance':first.eventType==='release'?'New releases':first.eventType==='mechanic'?'Game update':'Balance update';
 const copy=el('div','history-banner-copy');copy.append(el('p','history-banner-eyebrow','Clash Royale · Level 11'),el('h1','',heading));
 const meta=el('div','history-banner-meta');if(!grouped){const time=el('time','history-banner-date',new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(first.effectiveDate+'T00:00:00Z')));time.dateTime=first.effectiveDate;meta.append(time);}
 const season=label?.match(/Season\s+\d+|Q[1-4]/i)?.[0];meta.append(el('span','history-banner-season',grouped?label:(first.effectiveDateKnown===false?'Reported':'Update')+(season?' · '+season:'')));copy.append(meta);banner.append(copy);
 const art=el('div','history-banner-art');art.setAttribute('aria-hidden','true');const seen=new Set();for(const item of items){for(const c of item.releases||item.changes){if(seen.has(c.cardName))continue;const card=DATA.cards.find(card=>card.forms.some(f=>f.id===c.cardFormId));const img=historyImage(card,card.forms.find(f=>f.id===c.cardFormId),item);img.alt='';img.loading='eager';art.append(img);seen.add(c.cardName);if(seen.size===2)break;}if(seen.size===2)break;}banner.append(art);
}
const dialog=el('dialog','history-picker');dialog.id='history-picker';dialog.setAttribute('aria-labelledby','history-picker-title');
const dialogHead=el('div','history-picker-heading'),dialogTitle=el('h2','','Updates');dialogTitle.id='history-picker-title';const close=iconButton('history-picker-close','×','Close update picker');dialogHead.append(dialogTitle,close);dialog.append(dialogHead);
const list=el('div','history-picker-list');dialog.append(list);document.body.append(dialog);
const groups=new Map();for(const item of updates){const month=item.effectiveDate.slice(0,7);if(!groups.has(month))groups.set(month,[]);groups.get(month).push(item);}
for(const [month,items] of groups){const group=el('details','history-picker-group');group.dataset.month=month;const summary=el('summary','',new Intl.DateTimeFormat('en-GB',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(month+'-01T00:00:00Z')));group.append(summary);
 for(const item of items){const button=el('button','history-picker-item');button.type='button';button.dataset.update=item.id;button.append(el('span','',new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(item.effectiveDate+'T00:00:00Z'))));const previews=el('span','history-picker-previews'),seen=new Set();for(const change of (item.releases||item.changes)){if(seen.has(change.cardName))continue;seen.add(change.cardName);const card=DATA.cards.find(c=>c.forms.some(f=>f.id===change.cardFormId));previews.append(historyImage(card,card.forms.find(f=>f.id===change.cardFormId),item));if(seen.size===3)break;}button.append(previews,el('span','history-picker-kind',item.eventType?'✦ New':/fix/i.test(item.title)?'⚒':'⟳'));button.title=item.title;button.setAttribute('aria-label',item.title);button.addEventListener('click',()=>{choose(item.id);dialog.close();browse.focus();});group.append(button);}list.append(group);}
function choose(id){const from=updates.findIndex(u=>u.id===update.id),to=updates.findIndex(u=>u.id===id);$('history-panel').style.setProperty('--history-slide',to>from?'-24px':'24px');picker.value=id;selectUpdate();$('history-panel').scrollIntoView({block:'start',behavior:'auto'});}
function step(delta){if(groupMode!=='date'){const groups=HistoryModel.timelineGroups(updates,groupMode,allUpdates),index=groups.findIndex(g=>g.key===groupKey)+delta;if(index>=0&&index<groups.length){groupKey=groups[index].key;renderGrouped();}return;}const index=updates.findIndex(u=>u.id===update.id)+delta;if(index>=0&&index<updates.length)choose(updates[index].id);}
older.addEventListener('click',()=>step(1));newer.addEventListener('click',()=>step(-1));
nav.addEventListener('keydown',event=>{if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();step(event.key==='ArrowLeft'?1:-1);}});
browse.addEventListener('click',()=>{if(groupMode!=='date'){groupSelect.focus();if(groupSelect.showPicker)groupSelect.showPicker();return;}for(const group of list.children)group.open=group.dataset.month===update.effectiveDate.slice(0,7);for(const button of list.querySelectorAll('[data-update]'))button.setAttribute('aria-current',String(button.dataset.update===update.id));dialog.showModal();list.querySelector('[aria-current="true"]')?.focus();});
close.addEventListener('click',()=>dialog.close());dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();}});
function sourceLabel(url){const host=new URL(url).hostname.replace(/^www\./,'');return host==='supercell.com'?'Supercell source':host==='royaleapi.com'?'RoyaleAPI source':host+' source';}
function renderMetadata(){
referenceControl.hidden=!!update.eventType;
$('history-source').replaceChildren();$('history-evidence').replaceChildren();document.querySelector('.history-season')?.remove();document.querySelector('.history-global-rules')?.remove();
for(const url of new Set([update.sourceUrl,...(update.reviewSources||[]),...update.changes.map(c=>c.sourceUrl)].filter(Boolean))){const label=sourceLabel(url),source=el('a','history-source',label);source.href=url;source.title=label;source.setAttribute('aria-label',label+' for '+date(update.effectiveDate));source.target='_blank';source.rel='noopener noreferrer';$('history-source').append(source);}
const season=HistoryModel.updatePresentation(update).seasonLabel;renderBanner(season,[update]);
$('history-date').textContent='';navDate.textContent=(update.eventType?(update.releaseDate?(update.availability||'Released')+' · ':'Announced · '):'')+date(update.effectiveDate);navDate.title=update.effectiveDateKnown===false?'Article publication date; exact effective date unspecified':'Effective date';older.disabled=update.id===updates.at(-1).id;newer.disabled=update.id===updates[0].id;
$('history-coverage').hidden=true;$('history-coverage').textContent=update.coverage.replace('October 6 changes are not yet imported. ','')+' '+(update.level===null?'Source level unspecified; automatic Level 11 comparisons are disabled.':'Source values are Level '+update.level+'.');const notices=HistoryModel.editorialNotices(update);if(notices.length){const rules=el('section','history-global-rules');rules.append(el('h3','','Source notes'));for(const notice of notices)rules.append(el('p','notice',notice));$('history-coverage').after(rules);}
if(update.seasonReview)$('history-evidence').append(el('p','breakpoint-evidence','Reviewed against final Season '+update.seasonReview.season+' reports. '+(update.effectiveDateBasis||'')));
const verificationSources=new Set();for(const c of update.changes)for(const proof of c.levelVerification?.evidence||[])for(const key of [proof.source,proof.scalingSource])verificationSources.add(key);
for(const key of verificationSources){const proof=HISTORY_VERIFICATIONS.sources[key],link=el('a','history-source','Level 11 game-table evidence ↗');link.href=proof.url;link.target='_blank';link.rel='noopener noreferrer';$('history-evidence').append(link,el('p','breakpoint-evidence','Archived '+proof.commitDate+' · SHA-256 '+proof.sha256));}
for(const proof of update.dateEvidence||[]){const link=el('a','history-source','Release date evidence ↗');link.href=proof.sourceUrl;link.target='_blank';link.rel='noopener noreferrer';$('history-evidence').append(link,el('p','breakpoint-evidence',proof.quote));}
$('history-evidence').append(el('p','',(update.effectiveDateKnown===false?'Publication-date placement: ':'Effective: ')+date(update.effectiveDate)+' · Published '+date(update.publishedDate)),el('p','',update.coverage),el('p','',update.levelQuote),el('p','breakpoint-evidence','Source section: '+update.sourceSection+' · Retained source SHA-256: '+update.sourceHash),el('p','breakpoint-evidence','Retrieved '+update.retrievedAt+'. Publication, effective and retrieval dates are kept separate.'));
}

function relatedStrip(items,at=update){
 const box=el('div','history-related'),icons=el('div','history-related-icons');box.append(el('div','history-related-label','Also applies to'));
 for(const item of items){const target=DATA.cards.find(c=>c.name===item.name);if(!target)continue;const form=target.forms.find(f=>f.formType===(item.formType||'base'));if(!form)continue;const chip=el('figure','history-related-card');chip.dataset.formId=form.id;chip.title=item.name+' · '+title(form.formType)+(item.component?' · '+item.component:'');chip.append(historyImage(target,form,at),el('figcaption','',item.label||(item.formType&&item.formType!=='base'?item.name+' · '+title(item.formType):item.name)));icons.append(chip);}
 box.append(icons);return box;
}
function ruleIcon(kind){
 const icon=el('span','history-rule-icon');icon.setAttribute('aria-hidden','true');
 const paths={cycle:'<path d="M20 7a8 8 0 0 0-14-2L3 8m0-5v5h5M4 17a8 8 0 0 0 14 2l3-3m0 5v-5h-5"/>',charge:'<path d="m4 6 7 6-7 6m9-12 7 6-7 6"/>',paths:'<path d="M4 20V9a5 5 0 0 1 5-5h11m-5-3 5 3-5 3M9 15h6v6H9z"/>',shield:'<path d="m12 2 8 4v6c0 5-8 10-8 10S4 17 4 12V6z"/>',ability:'<path d="m13 2-9 12h7l-1 8 10-13h-8z"/>'};
 icon.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+(paths[kind]||paths.ability)+'</svg>';return icon;
}
function renderRuleCards(query){
 let count=0;for(const rule of HistoryModel.gameplayRules(update,globalThis.RELEASE_DATA?.updates||[])){
  if(!(rule.title+' '+rule.description+' '+(rule.relatedCards||[]).map(c=>c.name).join(' ')).toLowerCase().includes(query))continue;
  const box=el('article','history-change history-rule-card balance-'+rule.category),head=el('div','history-card-heading');box.dataset.category=rule.category;box.dataset.ruleId=rule.id;head.append(ruleIcon(rule.icon),el('h3','',rule.title));box.append(head,categoryBadge(rule.category),el('p','history-rule-description',rule.description));
  if(rule.scopeNote)box.append(el('p','history-stat-note',rule.scopeNote));if(rule.relatedCards?.length){box.classList.add('history-change-wide');box.append(relatedStrip(rule.relatedCards));}
  if(rule.sourceUrls?.length){const sources=el('div','history-rule-sources');for(const url of new Set(rule.sourceUrls)){const link=el('a','history-source',sourceLabel(url));link.href=url;link.target='_blank';link.rel='noopener noreferrer';sources.append(link);}box.append(sources);}
  $('history-changes').append(box);count++;
 }return count;
}
function sourceActions(item){
 const actions=el('div','history-group-event-actions');for(const url of new Set([item.sourceUrl,...(item.reviewSources||[]),...item.changes.map(c=>c.sourceUrl)].filter(Boolean))){const link=el('a','history-source history-group-source',sourceLabel(url));link.href=url;link.target='_blank';link.rel='noopener noreferrer';link.setAttribute('aria-label',link.textContent+' for '+date(item.effectiveDate));actions.append(link);}
 const open=el('button','history-effects','Open date');open.addEventListener('click',()=>{setGrouping('date');choose(item.id);});actions.append(open);return actions;
}

function renderRelease(){
 const box=$('history-changes');box.replaceChildren();const query=$('history-search').value.trim().toLowerCase();const items=update.releases.filter(r=>(r.cardName+' '+r.formType).toLowerCase().includes(query));$('history-count').textContent=items.length+' new forms';
 if(update.mechanic&&(!query||items.length||update.mechanic.toLowerCase().includes(query))){const intro=el('article','history-change release-mechanic');intro.dataset.category='release';intro.append(el('span','badge','✦ New mechanic'),el('h2','',update.mechanic));if(update.mechanicDescription)intro.append(el('p','',update.mechanicDescription));box.append(intro);}
 for(const release of items){const card=DATA.cards.find(c=>c.forms.some(f=>f.id===release.cardFormId)),form=card.forms.find(f=>f.id===release.cardFormId),entry=el('article','history-change release-card'),head=el('div','history-card-heading');head.append(historyImage(card,form),el('h3','',card.name));entry.dataset.category='release';entry.dataset.formId=release.cardFormId;entry.append(head,el('span','badge '+form.formType,'✦ New '+(form.formType==='base'?(card.cardType==='tower_troop'?'Tower Troop':'Card'):title(form.formType))),el('p','',release.description));
 if(update.seasonGroupingNote)entry.append(el('p','history-stat-note',update.seasonGroupingNote));
 if(update.generalAvailabilityDate)entry.append(el('p','','General availability · '+date(update.generalAvailabilityDate)));
 const visibleStats=(release.launchStats||[]).filter(stat=>HistoryModel.level11Values({level:stat.level},{stat:stat.label,unit:stat.unit}));if(visibleStats.length){const details=el('details','release-launch-stats');details.append(el('summary','','Preview stats · '+visibleStats.length));for(const stat of visibleStats){const line=el('p','',((stat.component&&stat.component!=='Card')?stat.component+' · ':'')+stat.label+' · '+stat.value+(stat.unit?' '+stat.unit:'')+(stat.level?' · Lv.'+stat.level:''));line.title=stat.level?'Pre-release report; not assumed to be the final launch value.':'Source level unspecified; not used in normalized comparisons.';details.append(line);}entry.append(details);}
 const button=el('button','history-effects','View current card');button.addEventListener('click',()=>openCard(card,form.id));entry.append(button);box.append(entry);}
}
const filters=el('div','history-timeline-filters');filters.setAttribute('aria-label','Timeline type');
for(const [kind,label] of [['all','All'],['balance','⟳ Balance'],['release','✦ Releases'],['mechanic','◇ Mechanics']]){const b=el('button','chip',label);b.type='button';b.dataset.kind=kind;b.setAttribute('aria-pressed',String(kind==='all'));b.addEventListener('click',()=>{updates=allUpdates.filter(u=>kind==='all'||(kind==='balance'?!u.eventType:kind==='release'?!!u.eventType:u.eventType==='mechanic'));for(const button of filters.children)button.setAttribute('aria-pressed',String(button===b));for(const option of picker.options)option.hidden=!updates.some(u=>u.id===option.value);for(const group of list.children){for(const item of group.querySelectorAll('[data-update]'))item.hidden=!updates.some(u=>u.id===item.dataset.update);group.hidden=![...group.querySelectorAll('[data-update]')].some(x=>!x.hidden);}if(!updates.some(u=>u.id===update.id))choose(updates[0].id);else renderMetadata();if(groupMode!=='date')renderGrouped();});filters.append(b);}nav.before(filters);



const referenceControl=el('label','history-reference-control','Compare using '),referenceSelect=el('select');referenceSelect.id='history-reference-mode';referenceSelect.setAttribute('aria-label','Comparison reference');
for(const [value,label]of [['historical','Recorded historical stats'],['screenshots','Current screenshot stats']]){const option=el('option','',label);option.value=value;referenceSelect.append(option);}referenceControl.append(referenceSelect);filters.after(referenceControl);
const referenceCache=new Map();function activeReferenceRows(){if(referenceMode==='screenshots')return referenceRows;if(!referenceCache.has(update.id))referenceCache.set(update.id,HistoryModel.historicalReferences(update,referenceRows));return referenceCache.get(update.id);}
referenceSelect.addEventListener('change',()=>{referenceMode=referenceSelect.value;render();renderAutomatic();if(groupMode!=='date')renderGrouped();});

const grouping=el('div','history-grouping');grouping.setAttribute('role','group');grouping.setAttribute('aria-label','Group timeline');grouping.append(el('span','','View by'));
for(const [mode,label]of [['date','Date'],['month','Month'],['season','Season']]){const button=el('button','chip',label);button.type='button';button.dataset.grouping=mode;button.setAttribute('aria-pressed',String(mode==='date'));button.addEventListener('click',()=>setGrouping(mode));grouping.append(button);}
const groupSelect=el('select');groupSelect.id='history-group-select';groupSelect.setAttribute('aria-label','Choose timeline group');groupSelect.hidden=true;groupSelect.addEventListener('change',()=>{groupKey=groupSelect.value;renderGrouped();});grouping.append(groupSelect);filters.after(grouping);
const seasonLayoutControl=el('div','history-season-layout');seasonLayoutControl.hidden=true;seasonLayoutControl.setAttribute('role','group');seasonLayoutControl.setAttribute('aria-label','Group season cards');seasonLayoutControl.append(el('span','','Group season by'));
for(const [value,label]of [['type','Balance type'],['date','Date']]){const button=el('button','chip',label);button.type='button';button.dataset.layout=value;button.setAttribute('aria-pressed',String(value===seasonLayout));button.addEventListener('click',()=>{seasonLayout=value;renderGrouped();});seasonLayoutControl.append(button);}grouping.after(seasonLayoutControl);
const groupedContent=el('div','history-grouped-content');groupedContent.id='history-grouped-content';groupedContent.hidden=true;$('history-changes').after(groupedContent);
function setGrouping(mode){groupMode=mode;seasonLayoutControl.hidden=mode!=='season';groupKey=null;for(const button of grouping.querySelectorAll('[data-grouping]'))button.setAttribute('aria-pressed',String(button.dataset.grouping===mode));groupSelect.hidden=mode==='date';groupedContent.hidden=mode==='date';$('history-changes').hidden=mode!=='date';$('history-manual').hidden=mode!=='date';$('history-source').hidden=mode!=='date';$('history-evidence').closest('details').hidden=mode!=='date';if(mode==='date')selectUpdate();else renderGrouped();}
function renderGrouped(){
 const groups=HistoryModel.timelineGroups(updates,groupMode,allUpdates);if(!groups.some(g=>g.key===groupKey)){groupKey=groups.find(g=>g.items.some(i=>i.id===update.id))?.key||groups[0]?.key;}
 groupSelect.replaceChildren();for(const group of groups){const option=el('option','',group.label+' · '+group.items.length+' updates');option.value=group.key;groupSelect.append(option);}groupSelect.value=groupKey;
 const group=groups.find(g=>g.key===groupKey);if(!group)return;referenceControl.hidden=!group.items.some(i=>!i.eventType);
 seasonLayoutControl.hidden=groupMode!=='season';for(const button of seasonLayoutControl.querySelectorAll('button'))button.setAttribute('aria-pressed',String(button.dataset.layout===seasonLayout));
 renderBanner(group.label,group.items);navDate.textContent=group.label;navDate.title=groupMode==='season'?'Recorded season attribution; missing season names remain unspecified':'Calendar month';older.disabled=groupKey===groups.at(-1).key;newer.disabled=groupKey===groups[0].key;
 document.querySelector('.history-season')?.remove();document.querySelector('.history-global-rules')?.remove();$('history-auto').hidden=true;$('history-comparison').hidden=true;groupedContent.replaceChildren();
 const previous=update,typed=groupMode==='season'&&seasonLayout==='type',buckets=new Map(),references=new Map();let count=0,cardCount=0;
 for(const item of group.items){update=item;render();const cards=[...$('history-changes').children].filter(n=>!n.classList.contains('empty'));const query=$('history-search').value.trim().toLowerCase(),notices=HistoryModel.editorialNotices(item).filter(n=>!query||n.toLowerCase().includes(query));if(!cards.length&&!notices.length)continue;count++;
  if(typed){for(const card of cards){const kind=card.dataset.category||'unclassified';if(!buckets.has(kind))buckets.set(kind,[]);if(!references.has(kind))references.set(kind,new Map());references.get(kind).set(item.id,item);buckets.get(kind).push(card);cardCount++;}for(const notice of notices){const note=el('p','notice',date(item.effectiveDate)+' · '+notice);if(!buckets.has('notes'))buckets.set('notes',[]);buckets.get('notes').push(note);}continue;}
  const section=el('section','history-group-event'),head=el('div','history-group-event-heading');head.append(el('h3','',(item.eventType?(item.releaseDate?'✦ '+(item.availability||'Released')+' · ':'✦ Announced · '):'⟳ Balance · ')+date(item.effectiveDate)),sourceActions(item));section.append(head);for(const notice of notices)section.append(el('p','notice',notice));const content=el('div','history-changes');content.append(...cards);section.append(content);groupedContent.append(section);
 }
 if(typed)for(const [kind,label]of [['release','Releases'],['nerf','Nerfs'],['buff','Buffs'],['rework','Reworks'],['fix','Bug fixes'],['unclassified','Other changes'],['notes','Source notes']]){const cards=buckets.get(kind);if(!cards?.length)continue;const section=el('section','history-group-type');section.dataset.balanceType=kind;section.append(el('h2','',label+' · '+cards.length));const content=el('div','history-changes');content.append(...cards);section.append(content);if(references.has(kind)){const refs=el('div','history-type-references');refs.setAttribute('aria-label',label+' dates and sources');for(const item of references.get(kind).values()){const row=el('div','history-type-reference'),stamp=el('time','',date(item.effectiveDate)+(item.effectiveDateKnown===false?' · Reported date':''));row.dataset.updateId=item.id;stamp.dateTime=item.effectiveDate;row.append(stamp,sourceActions(item));refs.append(row);}section.append(refs);}groupedContent.append(section);}
 update=previous;$('history-changes').replaceChildren();$('history-count').textContent=typed?cardCount+' cards · '+count+' updates':count+' updates';
 if(!count)groupedContent.append(el('p','empty','No matching changes.'));
}

function categoryBadge(category){return el('span','balance-category '+category,({buff:'↑ Buff',nerf:'↓ Nerf',rework:'⟳ Rework',unclassified:'Unclassified',fix:'⟳ Bug fix'})[category]);}

function formStrip(card,ids){const strip=el('span','history-affected-forms');for(const id of ids){const form=card.forms.find(f=>f.id===id),badge=el('span','badge '+form.formType);badge.title=title(form.formType)+' · shared base stat';badge.append(historyImage(card,form),el('span','',title(form.formType)));strip.append(badge);}return strip;}
function render(){
 const renderedUpdate=update;
 if(update.eventType){renderRelease();return;}
 const query=$('history-search').value.trim().toLowerCase(),families=new Map();
 for(const c of HistoryModel.displayChanges(update.changes)){if(!(c.cardName+' '+c.formType+' '+c.stat+' '+HistoryModel.relatedCards(update,c).map(r=>[r.name,r.component,r.label].filter(Boolean).join(' ')).join(' ')).toLowerCase().includes(query))continue;const card=DATA.cards.find(card=>card.forms.some(f=>f.id===c.cardFormId)),key=c.separateFormCard?c.cardFormId:baseForm(card).id;if(!families.has(key))families.set(key,{card,changes:[]});families.get(key).changes.push(c);}
 const matched=[...families.values()].reduce((n,f)=>n+f.changes.length,0);$('history-count').textContent=families.size+' cards · '+matched+' changes';$('history-changes').replaceChildren();
 const orderedFamilies=[...families.values()],familyOrder=new Map();for(const [index,family]of orderedFamilies.entries())if(!familyOrder.has(family.card))familyOrder.set(family.card,index);
 orderedFamilies.sort((a,b)=>familyOrder.get(a.card)-familyOrder.get(b.card)||({base:0,evolution:1,hero:2}[a.changes[0].formType]-{base:0,evolution:1,hero:2}[b.changes[0].formType]));
 for(const {card,changes}of orderedFamilies){
  const category=HistoryModel.cardCategory(update,changes),box=el('article','history-change balance-'+category),head=el('div','history-card-heading');const firstForm=card.forms.find(f=>f.id===changes[0].cardFormId);head.append(historyImage(card,firstForm),el('h3','',card.name));box.dataset.category=category;box.append(head,categoryBadge(category));if(changes.some(c=>c.cardLayout)){box.classList.add('history-change-wide');if(changes.some(c=>c.cardLayout==='tiers'))box.classList.add('history-change-tiers');}
  const cardSource=changes.find(c=>c.cardSource)?.cardSource;if(cardSource){const link=el('a','history-source history-card-source',cardSource.label);link.href=cardSource.url;link.target='_blank';link.rel='noopener noreferrer';box.append(link);}
  const formIds=[...new Set(changes.map(c=>c.cardFormId))];
  for(const formId of formIds){const form=card.forms.find(f=>f.id===formId),section=el('section','history-form-changes'),heading=el('div','history-form-heading');if(formIds.length>1)heading.append(historyImage(card,form));heading.append(el('span','badge '+form.formType,title(form.formType)));section.append(heading);
   for(const c of changes.filter(c=>c.cardFormId===formId).sort((a,b)=>(a.displayOrder??0)-(b.displayOrder??0))){const stat=el('div','history-stat-change balance-'+HistoryModel.changeCategory(update,c)),name=el('div','history-stat-name');stat.dataset.changeId=c.id;if(c.cardIntro)stat.classList.add('history-stat-intro');name.append(statIcon(c.stat.replace(/hit points/ig,'Hitpoints')),el('strong','',HistoryModel.changePresentation(update,c).label));const values=el('div','history-values');const display=HistoryModel.changePresentation(update,c);if(HistoryModel.level11Values(update,c)||display.symbolic){if(!display.single)values.append(el('span','',display.before),el('span','history-arrow',HistoryModel.changeSymbol(update,c)));else values.classList.add('history-values-single');values.append(el('strong','',display.after));}else{if(!display.percent){values.append(el('span','badge','Lv.11 —'));values.title='Level 11 values are not established by this source.';}}if(display.percent)values.append(el('span','history-percent',display.percent));stat.append(name,values);if(display.rate){const rate=el('div','history-rate'),rateName=el('div','history-stat-name');rateName.append(statIcon(/HP/.test(display.rate.label)?'Hitpoints':/damage|Power Shot/i.test(display.rate.label)?'Damage':'Hit Speed'),el('strong','',display.rate.label),el('span','history-rate-unit',display.rate.unit??'hits/sec'));const rateValues=el('div','history-values');if(!display.rate.single)rateValues.append(el('span','',display.rate.before),el('span','history-arrow',HistoryModel.changeSymbol(update,c)));rateValues.append(el('strong','',display.rate.after));if(display.rate.percent)rateValues.append(el('span','history-percent',display.rate.percent));rate.append(rateName,rateValues);stat.append(rate);}if(display.note)stat.append(el('p','history-stat-note',display.note));const related=HistoryModel.additionalCards(update,c,referenceRows,formIds);if(related.length)stat.append(relatedStrip(related,renderedUpdate));if(HistoryModel.detectCrossings({...update,changes:[c]},activeReferenceRows()).some(r=>oneHitOutcomes(r).length||r.rankings.length)){const b=el('button','history-effects history-combat-button','View combat changes');b.title='View combat changes';b.setAttribute('aria-label','View combat changes for '+c.stat);b.addEventListener('click',()=>{if(groupMode!=='date'){setGrouping('date');choose(renderedUpdate.id);}openEffects(c);});stat.append(b);}section.append(stat);}box.append(section);
  }
  const stages=HistoryModel.elixirStages(update,changes);
  if(stages.length){box.classList.add('history-staged');box.querySelector('.history-stat-name strong').textContent='Opponent elixir';const section=box.querySelector('.history-form-changes'),stageGrid=el('div','history-stage-grid');
   for(const stage of stages){const tile=el('section','history-stage');tile.append(el('h4','',stage.name+' ×'+stage.count));
    for(const [c,label]of [[stage.release,'Elixir each'],[stage.total,'Stage total']]){box.querySelector('[data-change-id="'+c.id+'"]').remove();const row=el('div','history-stage-line balance-'+(parseFloat(c.after)>parseFloat(c.before)?'nerf':'buff'));row.append(statIcon('Elixir'),el('span','',label),el('span','',String(c.before).split(' ')[0]),el('span','history-arrow',parseFloat(c.after)>parseFloat(c.before)?'↓':'↑'),el('strong','',String(c.after).split(' ')[0]));tile.append(row);}
    if(stage.hp){const hp=box.querySelector('[data-change-id="'+stage.hp.id+'"]');hp.querySelector('.history-stat-name strong').textContent='Hitpoints';tile.append(hp);}stageGrid.append(tile);
   }section.append(stageGrid);
  }
  $('history-changes').append(box);
 }
 const ruleCount=renderRuleCards(query);if(ruleCount)$('history-count').textContent+=' · '+ruleCount+' shared rules';
 if(!families.size&&!ruleCount)$('history-changes').append(el('p','empty','No matching changes.'));
}

function renderAttackOptions(){
$('history-attack').replaceChildren();for(const c of HistoryModel.damageChanges(update)){const option=el('option','',c.cardName+' · '+title(c.formType)+' · '+c.stat);option.value=c.id;$('history-attack').append(option);}const preferred=HistoryModel.damageChanges(update).find(c=>c.cardName==='Void')||HistoryModel.damageChanges(update)[0];if(preferred)$('history-attack').value=preferred.id;$('history-comparison').hidden=!preferred||update.level===null;
}
for(const hp of hpRows){const option=el('option','',hp.card.name+' · '+title(hp.form.formType)+' · '+hp.context+' · '+hp.label+' · '+hp.value+' HP');option.value=hp.id;$('history-hp').append(option);}const archers=hpRows.find(h=>h.card.name==='Archers'&&h.form.formType==='base'&&h.field==='Hitpoints');$('history-hp').value=archers.id;
function compare(){if($('history-comparison').hidden)return;const c=update.changes.find(c=>c.id===$('history-attack').value),hp=hpRows.find(h=>h.id===$('history-hp').value),result=HistoryModel.compare(c,hp),box=$('history-comparison-result');box.replaceChildren();const attack=HistoryModel.referenceForChange(c,referenceRows),blocked=attack?OneShot.targetEligibility(attack,hp):'No unambiguous attack component is mapped to this source stat.';if(blocked){box.append(el('p','notice','Not an applicable target: '+blocked));$('history-comparison-note').textContent='No matchup result is calculated for an incompatible target.';$('history-reference').textContent='Targeting uses the recorded screenshot rules.';return;}const targetCard=el('div','history-reference-image');targetCard.append(historyImage(hp.card,hp.form,null),statIcon(hp.field),el('span','',hp.card.name+' · '+title(hp.form.formType)+' · '+hp.value+' HP'));box.append(targetCard);for(const [key,label]of [['before','Before update'],['after','After update']]){const r=result[key],n=el('div','history-outcome '+(r.reaches?'reached':'survives'));n.append(el('h3','',label),statIcon('Damage'),el('strong','',r.damage+' damage'),el('p','',r.reaches?'HP threshold reached':r.remaining+' HP remains'),el('p','breakpoint-hint',r.damage+' '+(r.reaches?'≥':'<')+' '+hp.value+' HP'));box.append(n);}$('history-comparison-note').textContent=(result.mechanicCheck?'Shield / reduction requires a mechanic check. ':'')+(result.changed?'This change crosses the selected reference HP threshold.':'This change does not cross the selected reference HP threshold.')+' This is damage arithmetic against a fixed screenshot HP reference, not a verified historical matchup. Targeting and active mechanics are not simulated.';
 $('history-reference').textContent='Reference: '+hp.card.name+' · '+title(hp.form.formType)+' · '+hp.label+' = '+hp.value+' · '+(hp.observation.capturedOn?'Captured '+hp.observation.capturedOn:'Screenshot capture date unknown')+'. Historical HP on '+update.effectiveDate+' is not established by this screenshot.';
}
function eventText(item,kind,ranking){
 if(item.beforeHits!==undefined)return item.beforeHits+' hits before / '+item.afterHits+' hits after';
 if(ranking)return (item.afterRelation>item.beforeRelation?'↑':'↓')+(item.afterRelation===0?' =':'');
 if(item.needsCheck||item.other.shield||item.other.protected)return item.after?'Now breaks this HP layer':'No longer breaks this HP layer';
 return kind==='damage'?(item.after?'Now kills in 1 hit':'No longer kills in 1 hit'):(item.after?'Now survives 1 hit':'Now dies in 1 hit');
}
function eventLabel(item,kind,ranking){
 const up=item.beforeHits!==undefined?item.afterHits<item.beforeHits:ranking?item.afterRelation>item.beforeRelation:item.after;
 const label=el('p','crossing-direction '+(up?'effect-up':'effect-down'),eventText(item,kind,ranking));
 if(ranking&&item.beforeHits===undefined){label.title=item.afterRelation===0?'Now equal':item.afterRelation>0?'Now higher':'Now lower';label.setAttribute('aria-label',label.title);}
 return label;
}
function eventSection(items,kind,ranking){
 const groups=new Map();for(const item of items){const r=item.other,key=JSON.stringify([baseForm(r.card).id,r.context,r.label,eventText(item,kind,ranking)]);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(item);}
 const grid=el('div','matchup-icon-grid');for(const values of groups.values()){values.sort((a,b)=>({base:0,evolution:1,hero:2})[a.other.form.formType]-({base:0,evolution:1,hero:2})[b.other.form.formType]);const first=values[0],family=el('section','matchup-family'+(values.length>=3?' three-versions':''));family.append(el('h3','',first.other.card.name),el('p','matchup-stat-label',(first.other.context==='Card'?'':first.other.context+' · ')+first.other.label),eventLabel(first,kind,ranking));const strip=el('div','matchup-icon-strip');for(const item of values){const r=item.other,b=el('button','matchup-icon '+r.form.formType);b.title=r.card.name+' · '+title(r.form.formType)+' · '+r.label+' · '+r.value;b.setAttribute('aria-label',b.title+' · '+eventText(item,kind,ranking));const image=el('img');image.src=historyArtwork(r.card,r.form,referenceMode==='historical'?update:null)||r.image;image.alt='';image.loading='lazy';b.append(image,el('span','matchup-form',title(r.form.formType)),statIcon(r.kind==='hp'?'Hitpoints':'Damage'),el('strong','',r.value.toLocaleString('en-US')));if(item.needsCheck)b.append(el('span','matchup-condition','Mechanic check'));else if(r.conditional)b.append(el('span','matchup-condition','Conditional'));b.addEventListener('click',()=>openCard(r.card,r.form.id));strip.append(b);}family.append(strip);grid.append(family);}return grid;
}
function oneHitOutcomes(report){return report.thresholds.filter(item=>!item.needsCheck&&!item.other.shield&&!item.other.protected&&!item.other.unverified&&!item.other.aggregate);}
let effectMode='combat';
const effectTabs=el('div','history-effect-tabs');effectTabs.setAttribute('role','group');effectTabs.setAttribute('aria-label','Comparison type');
for(const [mode,label]of [['combat','Combat outcomes'],['ranking','Stat rankings']]){const button=el('button','',label);button.type='button';button.dataset.mode=mode;button.addEventListener('click',()=>{effectMode=mode;renderAutomatic();});effectTabs.append(button);}$('history-auto-results').before(effectTabs);
function openEffects(change){const report=HistoryModel.detectCrossings({...update,changes:[change]},activeReferenceRows())[0];effectMode=report&&oneHitOutcomes(report).length?'combat':'ranking';renderAutomatic();document.getElementById('crossing-'+change.id)?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});}
function renderAutomatic(){
 const container=$('history-auto-results');container.replaceChildren();const hint=$('history-auto').querySelector('.breakpoint-hint');hint.textContent=referenceMode==='historical'?'Recorded historical stats · ⓘ':'Current screenshot stats · ⓘ';hint.title=referenceMode==='historical'?'Only dated, level-matched balance observations. Unknown or unparsed changes invalidate earlier values; preview stats are excluded. This is not a complete historical battle simulation.':'Compared with current screenshot stats, not historical defender stats.';$('history-auto-count').textContent='';
 const detected=HistoryModel.detectCrossings(update,activeReferenceRows()).filter(r=>oneHitOutcomes(r).length||r.rankings.length);
 $('history-auto').hidden=!detected.length;
 for(const button of effectTabs.children)button.setAttribute('aria-pressed',String(button.dataset.mode===effectMode));
 for(const report of detected){
  if(effectMode==='combat'&&!oneHitOutcomes(report).length)continue;
  if(effectMode==='ranking'&&!report.rankings.length)continue;
  const c=report.change,card=DATA.cards.find(card=>card.forms.some(f=>f.id===c.cardFormId)),form=card.forms.find(f=>f.id===c.cardFormId),block=el('article','crossing-report balance-'+HistoryModel.changeCategory(update,c));block.id='crossing-'+c.id;
  const head=el('div','history-card-heading');head.append(historyImage(card,form));const text=el('div');text.append(el('h3','',c.cardName+(report.affectedFormIds.length>1?'':' · '+title(c.formType))),el('p','',HistoryModel.referenceForChange(c,referenceRows)?.label||c.stat));if(report.affectedFormIds.length>1)text.append(formStrip(card,report.affectedFormIds));const value=el('div','history-values');value.append(statIcon(report.kind==='hp'?'Hitpoints':'Damage'),el('span','',String(c.before)),el('span','history-arrow',HistoryModel.changeSymbol(update,c)),el('strong','',String(c.after)));text.append(value);head.append(text);block.append(head);
  if(effectMode==='combat'){
   block.append(eventSection(oneHitOutcomes(report),report.kind,false));
  }else{
   for(const relation of [-1,0,1]){const items=report.rankings.filter(item=>item.afterRelation===relation);if(!items.length)continue;const label=report.kind==='damage'?(relation<0?'Now deals less damage than':relation>0?'Now deals more damage than':'Now deals the same damage as'):(relation<0?'Now has less HP than':relation>0?'Now has more HP than':'Now has the same HP as');block.append(el('h4','ranking-explanation',label),eventSection(items,report.kind,true));}
  }
  container.append(block);
 }
}
function selectUpdate(){effectMode='combat';update=updates.find(u=>u.id===picker.value)||updates[0];renderMetadata();renderAttackOptions();render();renderAutomatic();compare();if(groupMode!=='date')renderGrouped();for(const [i,node]of Array.from($('history-panel').querySelectorAll('.history-change,.crossing-report')).entries())node.style.setProperty('--history-delay',Math.min(i,6)*35+'ms');}
picker.addEventListener('change',selectUpdate);$('history-search').addEventListener('input',()=>groupMode==='date'?render():renderGrouped());for(const id of ['history-attack','history-hp'])$(id).addEventListener('change',compare);selectUpdate();
})();

// Enrich card details from persisted deltas without changing screenshot observations.
globalThis.appendBalanceStats=function(body,form,observation){
 const displayed={...observation.fieldsDisplayed,...observation.metadataDisplayed};
 for(const panel of observation.supplementalPanels)Object.assign(displayed,panel.fieldsDisplayed);
 for(const ability of observation.abilities)Object.assign(displayed,ability.fieldsDisplayed);
 const facts=HistoryModel.additionalStats([...HISTORY_DATA.updates,...(globalThis.HISTORY_SEASON_REVIEWS?.supplementalUpdates||[])],form.id,displayed);
 if(!facts.length)return;
 const section=statSection('Additional stats from balance notes','','Latest documented values in the imported balance notes. Dates apply to the notes, not the selected screenshot. Later unimported updates may change these values.');section.classList.add('balance-extra-stats');
 for(const fact of facts){const {change,update}=fact,box=el('article','balance-extra-stat');
  box.append(el('h4','',change.stat));
  const value=el('div','balance-extra-value');value.append(statIcon(change.stat),el('strong','',fact.conflict?'Conflicting source values':String(change.after)+(change.unit==='seconds'?' s':change.unit==='tiles'?' tiles':change.unit==='percent'?'%':change.unit==='elixir'?' elixir':'')));box.append(value);
  box.append(el('p','breakpoint-hint','Previously: '+String(change.before)+' · Effective '+update.effectiveDate+((change.levelReference??update.level)===null?' · Source level unspecified':' · Level '+(change.levelReference??update.level))));
  const source=el('a','history-source',update.sourceTitle+' ↗');source.href=update.sourceUrl;source.target='_blank';source.rel='noopener noreferrer';box.append(source);
  const history=el('details','balance-extra-history');history.append(el('summary','','Recorded changes ('+fact.history.length+')'));
  for(const entry of fact.history){const line=el('p','breakpoint-evidence',entry.update.effectiveDate+' · '+String(entry.change.before)+' '+HistoryModel.changeSymbol(entry.update,entry.change)+' '+String(entry.change.after)+' · '+entry.change.unit+' · ');const link=el('a','history-source','Source');link.href=entry.update.sourceUrl;link.target='_blank';link.rel='noopener noreferrer';line.append(link);history.append(line);}box.append(history);section.append(box);
 }
 body.append(section);
};
