const {chromium}=require('/opt/node-tools/node_modules/playwright');
(async()=>{const b=await chromium.launch({args:['--no-sandbox']});
const pg=await b.newPage({viewport:{width:430,height:932},deviceScaleFactor:2});
await pg.goto('https://exzmoto.us',{waitUntil:'networkidle',timeout:45000}).catch(e=>console.log(e.message));
const H=await pg.evaluate(()=>document.documentElement.scrollHeight);
for(let y=0;y<H;y+=400){await pg.evaluate(y=>window.scrollTo(0,y),y);await pg.waitForTimeout(350);}
await pg.waitForTimeout(2000);await pg.evaluate(()=>window.scrollTo(0,0));await pg.waitForTimeout(800);
const pos=await pg.evaluate(()=>{const o={};for(const h of document.querySelectorAll('h1,h2,h3')){const t=h.textContent.trim().replace(/\s+/g,' ');if(t&&h.getBoundingClientRect().height)o[t.slice(0,40)]=Math.round(h.getBoundingClientRect().top+scrollY)}return o});
console.log(JSON.stringify(pos,null,1),H);
await pg.screenshot({path:'site_strip.jpg',type:'jpeg',quality:90,fullPage:true});
await b.close()})();
