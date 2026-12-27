import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import './catalog-expansion.js';
const assets=JSON.parse(await readFile(new URL('./assets.json',import.meta.url),'utf8'));
const historicalArt=JSON.parse(await readFile(new URL('./historical-art.json',import.meta.url),'utf8'));

function historicalArtworkPath(asset) {
 if(!/^[a-z-]+\.png$/.test(asset.filename))throw Error('Invalid historical artwork path');
 return 'historical-art/'+asset.filename;
}
const tierListFiles = [
 'tier-list.html', 'tier-list.css', 'tier-list.js', 'tier-list-model.js', 'tier-list-data.js',
 'tier-list-export.js', 'tier-list-archive.js', 'tier-list-archive.css', 'tier-list-config.js', 'tier-list-config.css',
 'tier-list-availability.js', 'tier-list-availability-data.js', 'tier-list-seasons.js',
 'tier-list-date-picker.js', 'tier-list-date-picker.css', 'tier-list-themes.js', 'tier-list-themes.css', 'tier-list-theme-model.js',
 'tier-list-official.js', 'tier-list-official.css', 'tier-list-official-model.js', 'tier-list-official-compare.js', 'tier-list-official-compare.css',
 'tier-list-card-rank.js',
];

function tierListCatalog(html) {
 const catalog = html.match(/<script id="catalog-data" type="application\/json">([\s\S]*?)<\/script>/);
 if (!catalog) throw new Error('Missing card explorer catalog for tier list');

 const { cards } = CatalogExpansion.apply(JSON.parse(catalog[1]));
 const assetPaths = new Set([...assets.map(asset => 'assets/' + asset.filename),...CATALOG_EXPANSION.assets.map(asset=>'catalog-refresh-art/'+asset.filename)]);
 const slugs = new Set();
 const formIds = new Set();

 return { cards: cards.map(card => {
  // The older catalog snapshots omit slugs. Use the canonical importer's normalization.
  const slug = card.slug ?? card.name.toLowerCase().replace(/[^a-z0-9 ]/g, '').trim().replace(/ +/g, '-');
  if (!slug || slugs.has(slug)) throw new Error('Tier list requires unique card slugs');
  slugs.add(slug);

  const forms = card.forms.map(form => {
   if (formIds.has(form.id)) throw new Error('Duplicate form in tier list catalog: ' + form.id);
   formIds.add(form.id);
   const image = card.assets.find(asset => asset.cardFormId === form.id)?.data;
   if (!assetPaths.has(image)) throw new Error('Tier list artwork missing from manifest: ' + form.name);
   const observations = card.observations.filter(observation => observation.cardFormId === form.id);
   const observation = observations.find(entry => entry.capturedOn === null) ?? observations[0];
   return { id: form.id, name: form.name, type: form.formType, image, elixir: observation?.elixir ?? null };
  });
  return { slug, name: card.name, type: card.cardType, rarity: card.rarity, forms };
 }) };
}

await mkdir('public/assets',{recursive:true});
const catalogHtml = await readFile('index.html', 'utf8');
const catalog = tierListCatalog(catalogHtml);
await writeFile('public/index.html', catalogHtml);
await copyFile('brand.css', 'public/brand.css');
await copyFile('brand.js', 'public/brand.js');
await mkdir('public/brand', {recursive:true});
const brand = JSON.parse(await readFile('brand/assets.json', 'utf8'));
for (const asset of brand.assets) {
 if (!/^[a-z-]+\.(png|svg|webmanifest)$/.test(asset.file)) throw Error('Invalid brand asset path');
 const bytes = await readFile('brand/' + asset.file);
 if (bytes.length !== asset.bytes || createHash('sha256').update(bytes).digest('hex') !== asset.sha256) throw Error('Brand artwork integrity failed');
 await writeFile('public/brand/' + asset.file, bytes);
}
await writeFile('public/tier-list-catalog.json', JSON.stringify(catalog));
await copyFile('catalog-expansion.js','public/catalog-expansion.js');
for (const file of ['catalog-model.js', 'catalog-ui.js', 'catalog.css']) await copyFile(file, 'public/' + file);
await mkdir('public/catalog-refresh-art',{recursive:true});
for(const asset of CATALOG_EXPANSION.assets){const bytes=await readFile('catalog-refresh-art/'+asset.filename);if(createHash('sha256').update(bytes).digest('hex')!==asset.sha256||bytes.length!==asset.bytes)throw Error('Catalog addition artwork integrity failed');await copyFile('catalog-refresh-art/'+asset.filename,'public/catalog-refresh-art/'+asset.filename);}
for (const file of tierListFiles) await copyFile(file, 'public/' + file);
await mkdir('public/custom-card-lab', { recursive: true });
for (const file of ['index.html', 'arena.css', 'arena-board.js', 'arena-ui.js']) {
 await copyFile('custom-card-lab/' + file, 'public/custom-card-lab/' + file);
}
await copyFile('arena-model.js', 'public/custom-card-lab/arena-model.js');
await copyFile('BALANCE_RULES.md','public/BALANCE_RULES.md');
await writeFile('public/robots.txt','User-agent: *\nDisallow: /\n');
let next=0,completed=0;
async function download(a){
 if(!/^[a-f0-9]{64}\.png$/.test(a.filename)||new URL(a.url).origin!=='https://api-assets.clashroyale.com')throw new Error('Invalid artwork manifest');
 // Some CDN URLs now serve different artwork. Keep the approved originals,
 // with the same manifest checks, when an exact archived copy is available.
 const retained=historicalArt.find(art=>art.sha256===a.sha256&&art.bytes===a.bytes&&art.sourceUrl===a.url);
 let pinned;
 if(retained)pinned=await readFile(historicalArtworkPath(retained));
 else {
  try{pinned=await readFile('pinned-assets/'+a.filename);}catch(error){if(error.code!=='ENOENT')throw error;}
 }
 if(pinned){
  if(pinned.length!==a.bytes||createHash('sha256').update(pinned).digest('hex')!==a.sha256)throw new Error('Pinned artwork hash mismatch');
  await writeFile('public/assets/'+a.filename,pinned);completed++;return;
 }
 for(let attempt=0;attempt<3;attempt++){
  try{
   const response=await fetch(a.url,{signal:AbortSignal.timeout(30000)});
   if(!response.ok)throw new Error('Artwork HTTP '+response.status);
   const bytes=Buffer.from(await response.arrayBuffer());
   if(bytes.length!==a.bytes||createHash('sha256').update(bytes).digest('hex')!==a.sha256)throw new Error('Artwork hash mismatch; refusing changed source');
   await writeFile('public/assets/'+a.filename,bytes);completed++;return;
  }catch(error){if(attempt===2)throw error;await new Promise(r=>setTimeout(r,500*(attempt+1)));}
 }
}
await Promise.all(Array.from({length:6},async()=>{while(next<assets.length){const asset=assets[next++];await download(asset);}}));
console.log('Built card explorer with '+completed+' verified original icons.');
const abilityIcons=JSON.parse(await readFile('ability-icons.json','utf8'));
await mkdir('public/ability-icons',{recursive:true});
for(const a of abilityIcons){
 if(!/^[a-f0-9]{64}\.png$/.test(a.filename))throw new Error('Invalid ability icon filename');
 const bytes=await readFile('ability-icons/'+a.filename);
 if(bytes.length!==a.bytes||createHash('sha256').update(bytes).digest('hex')!==a.sha256)throw new Error('Ability icon checksum mismatch');
 await writeFile('public/ability-icons/'+a.filename,bytes);
}
console.log('Copied '+abilityIcons.length+' verified screenshot ability icons.');
for(const file of ['one-shot-model.js','shared-units-data.js','shared-units.js','one-shot-ui.js','one-shot.css','display.css','chaos-card-history.js','chaos-season-4-data.js','chaos-card-view.js','chaos-card-view.css'])await copyFile(file,'public/'+file);
for(const file of ['history-data.js','history-live-data.js','history-verifications.js','history-season-reviews.js','release-data.js','history-combat-data.js','history-evolution-data.js','history-combat-review-data.js','history-model.js','history-combat.js','history-dps-data.js','history-dps.js','history-ui.js','view-state.js','history.css'])await copyFile(file,'public/'+file);
for (const file of ['chaos-timeline.js', 'chaos-timeline.css', 'explorer-polish.css']) await copyFile(file, 'public/' + file);

await mkdir('public/historical-art',{recursive:true});
for(const a of historicalArt){
 const bytes=await readFile(historicalArtworkPath(a));
 if(bytes.length!==a.bytes||createHash('sha256').update(bytes).digest('hex')!==a.sha256)throw Error('Historical artwork checksum mismatch');
 await writeFile('public/historical-art/'+a.filename,bytes);
}

await mkdir('public/fonts',{recursive:true});
for(const file of ['BarlowCondensed-ExtraBold.ttf','BarlowCondensed-SemiBold.ttf','OFL.txt'])await copyFile('fonts/'+file,'public/fonts/'+file);
