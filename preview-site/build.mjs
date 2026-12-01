import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const assets=JSON.parse(await readFile(new URL('./assets.json',import.meta.url),'utf8'));
await mkdir('public/assets',{recursive:true});
await copyFile('index.html','public/index.html');
await writeFile('public/robots.txt','User-agent: *\nDisallow: /\n');
let next=0,completed=0;
async function download(a){
 if(!/^[a-f0-9]{64}\.png$/.test(a.filename)||new URL(a.url).origin!=='https://api-assets.clashroyale.com')throw new Error('Invalid artwork manifest');
 // Some CDN URLs now serve different artwork. Keep the approved originals,
 // with the same manifest checks, when an exact archived copy is available.
 let pinned;
 try{pinned=await readFile('pinned-assets/'+a.filename);}catch(error){if(error.code!=='ENOENT')throw error;}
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
for(const file of ['one-shot-model.js','one-shot-ui.js','one-shot.css'])await copyFile(file,'public/'+file);
for(const file of ['history-data.js','history-verifications.js','history-season-reviews.js','release-data.js','history-combat-data.js','history-model.js','history-combat.js','history-ui.js','view-state.js','history.css'])await copyFile(file,'public/'+file);

const historicalArt=JSON.parse(await readFile('historical-art.json','utf8'));
await mkdir('public/historical-art',{recursive:true});
for(const a of historicalArt){
 if(!/^[a-z-]+\.png$/.test(a.filename))throw Error('Invalid historical artwork path');
 const bytes=await readFile('historical-art/'+a.filename);
 if(bytes.length!==a.bytes||createHash('sha256').update(bytes).digest('hex')!==a.sha256)throw Error('Historical artwork checksum mismatch');
 await writeFile('public/historical-art/'+a.filename,bytes);
}

await mkdir('public/fonts',{recursive:true});
for(const file of ['BarlowCondensed-ExtraBold.ttf','BarlowCondensed-SemiBold.ttf','OFL.txt'])await copyFile('fonts/'+file,'public/fonts/'+file);
