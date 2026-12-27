import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';
import '../catalog-expansion.js';import '../one-shot-model.js';import '../release-data.js';
import {CLASSIC_AVAILABILITY} from '../tier-list-availability-data.js';import {availabilityAt} from '../tier-list-availability.js';
const raw=JSON.parse(readFileSync(new URL('../index.html',import.meta.url),'utf8').match(/<script id="catalog-data" type="application\/json">(.*?)<\/script>/s)[1]);
test('catalog expansion is pure and idempotent; the approved screenshot catalog stays intact',()=>{
 const saved=JSON.stringify(raw),merged=CatalogExpansion.apply(raw);assert.equal(JSON.stringify(raw),saved);assert.equal(raw.cards.length,127);assert.equal(raw.cards.flatMap(c=>c.forms).length,188);assert.equal(merged.cards.length,128);assert.equal(merged.cards.flatMap(c=>c.forms).length,192);assert.equal(merged.cards.flatMap(c=>c.observations).length,206);assert.deepEqual(CatalogExpansion.apply(merged),merged);
});
test('four new forms have original integrity-checked artwork and explicit source-preview provenance',()=>{
 assert.equal(CATALOG_EXPANSION.entries.length,4);for(const e of CATALOG_EXPANSION.entries){assert.equal(e.observation.displayedLevel,11);assert.equal(e.observation.capturedOn,null);assert.equal(e.observation.sourcePreview,true);assert.equal(e.observation.verificationStatus,'preview');assert.match(e.source.sha256,/^[a-f0-9]{64}$/);assert.match(e.source.url,/^https:\/\/royaleapi.com\/blog\//);const a=CATALOG_EXPANSION.assets.find(a=>e.asset.data.endsWith(a.filename)),bytes=readFileSync(new URL('../catalog-refresh-art/'+a.filename,import.meta.url));assert.equal(bytes.length,a.bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),a.sha256);assert.ok(RELEASE_DATA.updates.some(u=>u.releases.some(r=>r.cardFormId===e.form.id)));}
});
test('December 7 forms stay scheduled and unavailable at the December 6 cutoff',()=>{
 for(const e of CATALOG_EXPANSION.entries){const future=['Archer Queen','Barbarian King'].includes(e.cardName),date=future?'2026-12-07':'2026-11-02';assert.equal(e.form.availableFrom,date);assert.equal(e.form.catalogStatus,future?'scheduled':'released');assert.equal(availabilityAt(CLASSIC_AVAILABILITY[e.form.id],'2026-12-06'),future?'unavailable':'available');assert.equal(availabilityAt(CLASSIC_AVAILABILITY[e.form.id],date),'available');const u=RELEASE_DATA.updates.find(u=>u.releases.some(r=>r.cardFormId===e.form.id));assert.equal(u.scheduled,future);}
});
test('source-preview rows never become confirmed one-shot claims',()=>{
 const rows=OneShot.build(CatalogExpansion.apply(raw).cards).rows,preview=rows.filter(r=>r.preview),verified=rows.find(r=>r.kind==='hp'&&!r.preview&&!r.protected);assert.ok(preview.length>5);for(const d of preview.filter(r=>r.kind==='damage'))assert.ok(['mechanic','inapplicable'].includes(OneShot.compare(d,verified).group));
 const king=CATALOG_EXPANSION.entries.find(e=>e.cardName==='Barbarian King').observation;assert.equal(king.fieldsDisplayed.Hitpoints,'3520');const grab=king.supplementalPanels.find(p=>p.fieldsDisplayed.Ability==='Gauntlet Grab').fieldsDisplayed;assert.deepEqual([grab['Pull Radius'],grab['Damage Radius']],['5.5','2']);
});

test('current Bandit artwork replaces only the matched Base asset while preserving original evidence and stats',()=>{
 const saved=JSON.stringify(raw),before=raw.cards.find(c=>c.name==='Bandit'),override=CATALOG_EXPANSION.artworkOverrides.find(a=>a.cardFormId===before.forms[0].id),merged=CatalogExpansion.apply(raw),after=merged.cards.find(c=>c.name==='Bandit');
 assert.equal(before.assets[0].data,override.expectedOriginalData);assert.equal(after.assets[0].data,override.data);assert.deepEqual(after.observations,before.observations);assert.deepEqual(after.forms,before.forms);assert.equal(JSON.stringify(raw),saved);assert.deepEqual(CatalogExpansion.apply(merged),merged);
 const artifact=CATALOG_EXPANSION.assets.find(a=>override.data.endsWith(a.filename)),bytes=readFileSync(new URL('../'+override.data,import.meta.url));assert.equal(bytes.length,artifact.bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),artifact.sha256);assert.equal(override.source.providerId,26000046);
 const drift=structuredClone(raw);drift.cards.find(c=>c.name==='Bandit').assets[0].data='assets/fixture-other-art.png';assert.equal(CatalogExpansion.apply(drift).cards.find(c=>c.name==='Bandit').assets[0].data,'assets/fixture-other-art.png');
});
