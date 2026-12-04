// usage: node render.js <page.html> <outDir> <shard> <nShards> <fps> <seconds> [onlyTimes comma list]
const {chromium}=require('/opt/node-tools/node_modules/playwright');
const path=require('path'),fs=require('fs');
const [,,page,out,shard,nsh,fps,secs,only]=process.argv;
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const b=await chromium.launch({args:['--no-sandbox','--allow-file-access-from-files']});
 const pg=await b.newPage({viewport:{width:540,height:960},deviceScaleFactor:2});
 await pg.goto('file://'+path.resolve(page));await pg.waitForFunction('window.__ready===true',{timeout:60000});
 const frames=only?only.split(',').map(s=>Math.round(parseFloat(s)*fps)):null;
 const total=Math.round(secs*fps);
 const list=frames||Array.from({length:Math.ceil((total-Number(shard))/Number(nsh))},(_,i)=>Number(shard)+i*Number(nsh));
 for(const f of list){await pg.evaluate(t=>render(t),f/fps);
  await pg.screenshot({path:`${out}/f${String(f).padStart(4,'0')}.jpg`,type:'jpeg',quality:93});}
 await b.close();})();
