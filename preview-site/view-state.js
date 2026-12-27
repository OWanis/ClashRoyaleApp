(function(){
'use strict';
// Save public explorer preferences only; card and balance data stay untouched.
const key='clashroyale-explorer-view-v1',controlIds=['bp-card','bp-search','bp-version','bp-numbering','history-update','history-group-select','history-reference-mode','history-search','history-attack','history-hp'];
const buttons={page:'[data-page]',timeline:'.history-timeline-filters [data-kind]',grouping:'[data-grouping]',layout:'[data-layout]',stat:'[data-bp-kind]',effects:'.history-effect-tabs [data-mode]'};
const attributes={page:'page',timeline:'kind',grouping:'grouping',layout:'layout',stat:'bpKind',effects:'mode'};
const get=id=>document.getElementById(id);
function click(name,value){if(typeof value!=='string')return;const button=[...document.querySelectorAll(buttons[name])].find(b=>b.dataset[attributes[name]]===value);button?.click();}
function linkedPage(){
 const name=window.location.hash.slice(1);
 if(name==='history-chaos')return 'history';
 return [...document.querySelectorAll(buttons.page)].find(button=>button.dataset.page===name)?.dataset.page;
}
function set(id,value){const input=get(id);if(!input||typeof value!=='string')return;if(input.tagName==='SELECT'&&![...input.options].some(o=>o.value===value&&!o.hidden))return;input.value=value;input.dispatchEvent(new Event(input.tagName==='SELECT'?'change':'input',{bubbles:true}));}
function snapshot(){
 const controls=Object.fromEntries(controlIds.map(id=>[id,get(id)?.value]));
 const selected=Object.fromEntries(Object.entries(buttons).map(([name,selector])=>[name,[...document.querySelectorAll(selector)].find(b=>b.getAttribute(name==='page'?'aria-selected':'aria-pressed')==='true')?.dataset[attributes[name]]]));
 return {version:1,controls,selected,catalog:globalThis.CatalogUIPreferences?.get(),details:globalThis.HistoryUIPreferences?.get(),scrollY:window.scrollY};
}
let saved;try{saved=JSON.parse(localStorage.getItem(key));}catch{/* Storage may be unavailable or contain an older invalid value. */}
if(saved?.version!==1||!saved.controls||!saved.selected)saved=null;
const explicitPage=linkedPage();
if(saved){
 const c=saved.controls,s=saved.selected;globalThis.HistoryUIPreferences?.restore(saved.details);
 globalThis.CatalogUIPreferences?.restore(saved.catalog,c);
 for(const id of ['bp-card','bp-search','bp-version','bp-numbering'])set(id,c[id]);
 click('stat',s.stat);click('timeline',s.timeline);set('history-update',c['history-update']);
 // Restore the season layout even when the last active view was Date or Month.
 click('grouping','season');click('layout',s.layout);click('grouping',s.grouping);set('history-group-select',c['history-group-select']);
 for(const id of ['history-reference-mode','history-search','history-attack','history-hp'])set(id,c[id]);
 if(globalThis.HistoryUIPreferences?.restoreEffects!==false)click('effects',s.effects);globalThis.HistoryUIPreferences?.resume();
}
click('page',explicitPage??saved?.selected.page);
for(const tab of document.querySelectorAll(buttons.page))tab.addEventListener('click',()=>{
 const current=linkedPage();
 if(current&&current!==tab.dataset.page)history.replaceState(history.state,'','#'+tab.dataset.page);
});
window.addEventListener('hashchange',()=>{
 const page=linkedPage()??(window.location.hash?'':'catalog');
 if(page){click('page',page);window.scrollTo(0,0);}
});
let timer,restoringScroll=!!saved&&!explicitPage,interacted=false;
function save(){clearTimeout(timer);try{localStorage.setItem(key,JSON.stringify(snapshot()));}catch{/* Explorer controls still work without browser storage. */}}
function schedule(){clearTimeout(timer);timer=setTimeout(save,100);}
for(const event of ['input','change','click'])document.addEventListener(event,schedule);
for(const event of ['pointerdown','wheel','keydown'])window.addEventListener(event,()=>{interacted=true;},{passive:true});
window.addEventListener('scroll',()=>{if(!restoringScroll)schedule();},{passive:true});
window.addEventListener('pagehide',save);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')save();});
if(restoringScroll){
 if('scrollRestoration'in history)history.scrollRestoration='manual';
 Promise.all([document.fonts?.ready,document.readyState==='complete'?null:new Promise(resolve=>window.addEventListener('load',resolve,{once:true}))]).then(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
  if(!interacted&&Number.isFinite(saved.scrollY)&&saved.scrollY>=0)window.scrollTo(0,saved.scrollY);
  restoringScroll=false;
 })));
}
})();
