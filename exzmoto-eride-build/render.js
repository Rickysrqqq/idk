// usage: node render.js <outDir> <shard> <nShards> <fps> <seconds> [times]
const {chromium}=require('/opt/node-tools/node_modules/playwright');const path=require('path'),fs=require('fs');
const [,,out,shard,nsh,fps,secs,only]=process.argv;
(async()=>{fs.mkdirSync(out,{recursive:true});
 const b=await chromium.launch({args:['--no-sandbox','--allow-file-access-from-files','--use-gl=angle','--use-angle=swiftshader','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});
 const pg=await b.newPage({viewport:{width:540,height:960},deviceScaleFactor:1});
 pg.on('pageerror',e=>{console.log('PAGEERR',e.message);process.exit(1);});pg.on('console',m=>{if(m.type()==='error'||/^sakura/.test(m.text()))console.log(m.type(),m.text())});
 await pg.goto('file://'+path.resolve('ad.html'));await pg.waitForFunction('window.__ready===true',null,{timeout:300000});
 const total=Math.round(secs*fps);
 const list=only?only.split(',').map(s=>Math.round(parseFloat(s)*fps)):Array.from({length:Math.ceil((total-+shard)/+nsh)},(_,i)=>+shard+i*+nsh);
 for(const f of list){const t0=Date.now();await pg.evaluate(t=>render(t),f/fps);
  // composite GL + overlay canvases at full res
  const data=await pg.evaluate(()=>{const c=document.createElement('canvas');c.width=1080;c.height=1920;const x=c.getContext('2d');
    x.drawImage(document.getElementById('gl'),0,0,1080,1920);x.drawImage(document.getElementById('ov'),0,0,1080,1920);return c.toDataURL('image/jpeg',.93);});
  fs.writeFileSync(`${out}/f${String(f).padStart(4,'0')}.jpg`,Buffer.from(data.split(',')[1],'base64'));
  if(only)console.log(f,(Date.now()-t0)+'ms');}
 await b.close();})();
