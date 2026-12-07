const {chromium}=require('/opt/node-tools/node_modules/playwright');const path=require('path');
(async()=>{const b=await chromium.launch({args:['--no-sandbox','--allow-file-access-from-files','--use-gl=angle','--use-angle=swiftshader','--ignore-gpu-blocklist']});
const pg=await b.newPage({viewport:{width:1600,height:1200}});pg.on('console',m=>{if(m.type()==='error')console.log('ERR',m.text())});pg.on('pageerror',e=>console.log('PAGEERR',e.message));
await pg.goto('file://'+path.resolve('debug.html')+(process.argv[3]||''));await pg.waitForFunction("document.title==='done'",{timeout:120000});
await pg.screenshot({path:process.argv[2]});await b.close()})();
